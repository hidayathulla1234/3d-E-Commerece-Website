import type { Config } from '@netlify/functions';
import { AuthError, requireAuth } from './_lib/auth';
import { errorResponse, jsonResponse } from './_lib/headers';
import { PaymentConfigError, verifyCheckoutSignature } from './_lib/razorpay';
import { getSupabaseAdmin } from './_lib/supabaseAdmin';
import { verifyPaymentSchema } from './_lib/validation';

export const config: Config = {
  path: '/api/checkout/verify-payment',
  rateLimit: {
    windowSize: 60,
    windowLimit: 20,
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

  const parsed = verifyPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(
      parsed.error.issues[0]?.message || 'Invalid verification payload.',
      400,
      'VALIDATION_ERROR',
    );
  }

  try {
    const auth = await requireAuth(req);
    const supabaseAdmin = getSupabaseAdmin();

    const { data: order, error: orderErr } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('id', parsed.data.orderId)
      .eq('user_id', auth.userId)
      .maybeSingle();

    if (orderErr || !order) {
      return errorResponse('Order not found.', 404, 'ORDER_NOT_FOUND');
    }

    if (order.razorpay_order_id !== parsed.data.providerOrderId) {
      return errorResponse('Order reference mismatch.', 400, 'ORDER_MISMATCH');
    }

    if (order.status === 'paid' && order.payment_status === 'captured') {
      return jsonResponse({
        verified: true,
        orderNumber: order.order_number,
        status: order.status,
      });
    }

    if (order.status !== 'pending_payment') {
      return errorResponse(
        `Order cannot be verified in status "${order.status}".`,
        409,
        'ORDER_NOT_PENDING',
      );
    }

    const { valid, mode } = verifyCheckoutSignature({
      providerOrderId: parsed.data.providerOrderId,
      providerPaymentId: parsed.data.providerPaymentId,
      signature: parsed.data.signature,
    });

    if (!valid) {
      return errorResponse('Payment signature verification failed.', 400, 'INVALID_SIGNATURE');
    }

    const { data: confirmed, error: rpcErr } = await supabaseAdmin.rpc(
      'confirm_paid_order_atomic',
      {
        p_razorpay_order_id: parsed.data.providerOrderId,
        p_razorpay_payment_id: parsed.data.providerPaymentId,
        p_event_id: null,
        p_method: mode === 'mock' ? 'mock_test' : 'razorpay',
        p_raw_summary: {
          source: 'checkout_verify',
          paymentMode: mode,
        },
      },
    );

    if (rpcErr || !confirmed) {
      return errorResponse(
        rpcErr?.message || 'Unable to confirm order payment.',
        500,
        'CONFIRM_FAILED',
      );
    }

    return jsonResponse({
      verified: true,
      orderNumber: confirmed.order_number,
      status: confirmed.status,
    });
  } catch (err) {
    if (err instanceof AuthError || err instanceof PaymentConfigError) {
      return errorResponse(
        err.message,
        err.status,
        err instanceof AuthError ? 'AUTH_ERROR' : err.code,
      );
    }
    return errorResponse('Unable to verify payment right now.', 500, 'SERVER_ERROR');
  }
}
