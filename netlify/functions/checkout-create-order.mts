import type { Config } from '@netlify/functions';
import { AuthError, requireAuth } from './_lib/auth';
import { errorResponse, jsonResponse } from './_lib/headers';
import { computeServerOrderPreview, PricingError } from './_lib/pricing';
import {
  createProviderOrder,
  getPaymentMode,
  PaymentConfigError,
} from './_lib/razorpay';
import { getSupabaseAdmin } from './_lib/supabaseAdmin';
import { createOrderSchema, shippingAddressSnapshotSchema } from './_lib/validation';
import type { Json } from '../../src/types/database';

export const config: Config = {
  path: '/api/checkout/create-order',
  rateLimit: {
    windowSize: 60,
    windowLimit: 15,
    action: 'rate_limit',
    aggregateBy: ['ip'],
  },
};

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return errorResponse('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorResponse('Invalid JSON payload.', 400, 'INVALID_JSON');
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(
      parsed.error.issues[0]?.message || 'Invalid checkout payload.',
      400,
      'VALIDATION_ERROR',
    );
  }

  try {
    const auth = await requireAuth(req);
    const supabaseAdmin = getSupabaseAdmin();

    // 1. Release any expired 20-minute checkout reservations first
    await supabaseAdmin.rpc('release_expired_reservations');

    // 2. Check idempotency key for this user before creating a provider order
    const { data: existingOrder } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('idempotency_key', parsed.data.idempotencyKey)
      .eq('user_id', auth.userId)
      .maybeSingle();

    if (existingOrder && existingOrder.status === 'pending_payment' && existingOrder.razorpay_order_id) {
      const mode = getPaymentMode();
      return jsonResponse({
        paymentMode: mode,
        orderId: existingOrder.id,
        orderNumber: existingOrder.order_number,
        providerOrderId: existingOrder.razorpay_order_id,
        keyId: mode === 'razorpay' ? Netlify.env.get('RAZORPAY_KEY_ID') || null : null,
        amountPaise: existingOrder.total_paise,
        currency: existingOrder.currency,
        subtotalPaise: existingOrder.subtotal_paise,
        discountPaise: existingOrder.discount_paise,
        taxPaise: existingOrder.tax_paise,
        shippingPaise: existingOrder.shipping_paise,
        totalPaise: existingOrder.total_paise,
      });
    }

    // 3. Load and verify ownership of the selected shipping address
    const { data: address, error: addrErr } = await supabaseAdmin
      .from('addresses')
      .select('*')
      .eq('id', parsed.data.addressId)
      .eq('user_id', auth.userId)
      .maybeSingle();

    if (addrErr || !address) {
      return errorResponse('Selected shipping address was not found.', 404, 'ADDRESS_NOT_FOUND');
    }

    const addressSnapshot = shippingAddressSnapshotSchema.parse({
      label: address.label,
      full_name: address.full_name,
      phone: address.phone,
      line1: address.line1,
      line2: address.line2,
      city: address.city,
      state: address.state,
      postal_code: address.postal_code,
      country: address.country,
    });

    // 4. Authoritative server-side DB pricing, GST, shipping & coupon calculation
    const preview = await computeServerOrderPreview({
      supabaseAdmin,
      items: parsed.data.items,
      couponCode: parsed.data.couponCode,
      userId: auth.userId,
    });

    // 5. Create provider order (Mock or Razorpay)
    const providerOrder = await createProviderOrder({
      amountPaise: preview.totalPaise,
      receipt: `rcpt_${parsed.data.idempotencyKey.slice(0, 30)}`,
      notes: {
        user_id: auth.userId,
        coupon: preview.appliedCoupon?.code || '',
      },
    });

    // 6. Atomically reserve stock, redeem coupon, and persist pending order
    const rpcItems = preview.items.map((item) => ({
      product_id: item.product_id,
      variant_id: item.variant_id,
      quantity: item.quantity,
    }));

    const { data: createdOrder, error: rpcErr } = await supabaseAdmin.rpc(
      'create_pending_order_with_reservation',
      {
        p_user_id: auth.userId,
        p_shipping_address_snapshot: addressSnapshot as unknown as Json,
        p_customer_email: auth.email,
        p_items: rpcItems as unknown as Json,
        p_coupon_code: preview.appliedCoupon?.code ?? null,
        p_razorpay_order_id: providerOrder.providerOrderId,
        p_idempotency_key: parsed.data.idempotencyKey,
        p_shipping_paise: preview.shippingPaise,
        p_ttl_minutes: 20,
      },
    );

    if (rpcErr || !createdOrder) {
      return errorResponse(
        rpcErr?.message || 'Unable to reserve inventory for your order.',
        409,
        'RESERVATION_FAILED',
      );
    }

    return jsonResponse({
      paymentMode: providerOrder.paymentMode,
      orderId: createdOrder.id,
      orderNumber: createdOrder.order_number,
      providerOrderId: providerOrder.providerOrderId,
      keyId: providerOrder.keyId,
      amountPaise: createdOrder.total_paise,
      currency: createdOrder.currency,
      subtotalPaise: createdOrder.subtotal_paise,
      discountPaise: createdOrder.discount_paise,
      taxPaise: createdOrder.tax_paise,
      shippingPaise: createdOrder.shipping_paise,
      totalPaise: createdOrder.total_paise,
      ...(providerOrder.mockPaymentToken
        ? { mockPaymentToken: providerOrder.mockPaymentToken }
        : {}),
    });
  } catch (err) {
    if (err instanceof AuthError || err instanceof PricingError || err instanceof PaymentConfigError) {
      return errorResponse(err.message, err.status, err instanceof AuthError ? 'AUTH_ERROR' : err.code);
    }
    return errorResponse('Unable to create checkout order.', 500, 'SERVER_ERROR');
  }
}
