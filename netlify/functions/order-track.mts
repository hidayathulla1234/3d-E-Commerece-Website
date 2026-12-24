import type { Config } from '@netlify/functions';
import { errorResponse, jsonResponse } from './_lib/headers';
import { getSupabaseAdmin } from './_lib/supabaseAdmin';
import { orderTrackSchema } from './_lib/validation';

export const config: Config = {
  path: '/api/order/track',
  rateLimit: {
    windowSize: 60,
    windowLimit: 30,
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

  const parsed = orderTrackSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(
      parsed.error.issues[0]?.message || 'Invalid tracking lookup.',
      400,
      'VALIDATION_ERROR',
    );
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();

    // Check optional Bearer JWT for direct owner/admin lookup
    let callerUserId: string | null = null;
    let callerIsAdmin = false;
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (token) {
      const { data: userRes } = await supabaseAdmin.auth.getUser(token);
      if (userRes.user) {
        callerUserId = userRes.user.id;
        const { data: prof } = await supabaseAdmin
          .from('profiles')
          .select('role')
          .eq('id', callerUserId)
          .maybeSingle();
        callerIsAdmin = prof?.role === 'admin';
      }
    }

    const orderNumber = parsed.data.orderNumber.trim().toUpperCase();
    const { data: order, error: orderErr } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('order_number', orderNumber)
      .maybeSingle();

    if (orderErr || !order) {
      return errorResponse(
        'No order found matching those details.',
        404,
        'ORDER_NOT_FOUND',
      );
    }

    const isOwner = Boolean(callerUserId && order.user_id === callerUserId);
    const emailMatches = Boolean(
      parsed.data.email &&
        parsed.data.email.trim().toLowerCase() ===
          order.customer_email_snapshot.trim().toLowerCase(),
    );

    if (!isOwner && !callerIsAdmin && !emailMatches) {
      if (!parsed.data.email) {
        return errorResponse(
          'Enter the checkout email address to track this order.',
          401,
          'EMAIL_REQUIRED',
        );
      }
      return errorResponse(
        'No order found matching those details.',
        404,
        'ORDER_NOT_FOUND',
      );
    }

    const [{ data: items }, { data: history }] = await Promise.all([
      supabaseAdmin
        .from('order_items')
        .select(
          'id, product_name_snapshot, variant_name_snapshot, sku_snapshot, image_url_snapshot, unit_price_paise, quantity, line_total_paise',
        )
        .eq('order_id', order.id)
        .order('created_at', { ascending: true }),
      supabaseAdmin
        .from('order_status_history')
        .select('id, status, note, created_at')
        .eq('order_id', order.id)
        .order('created_at', { ascending: true }),
    ]);

    const addr = (order.shipping_address_snapshot as Record<string, unknown> | null) ?? {};

    return jsonResponse({
      order: {
        order_number: order.order_number,
        status: order.status,
        payment_status: order.payment_status,
        currency: order.currency,
        subtotal_paise: order.subtotal_paise,
        discount_paise: order.discount_paise,
        tax_paise: order.tax_paise,
        shipping_paise: order.shipping_paise,
        total_paise: order.total_paise,
        coupon_code_snapshot: order.coupon_code_snapshot,
        tracking_carrier: order.tracking_carrier,
        tracking_number: order.tracking_number,
        estimated_delivery_at: order.estimated_delivery_at,
        created_at: order.created_at,
        shipping_summary: {
          city: typeof addr.city === 'string' ? addr.city : '',
          state: typeof addr.state === 'string' ? addr.state : '',
          postal_code: typeof addr.postal_code === 'string' ? addr.postal_code : '',
        },
      },
      items: items ?? [],
      history: history ?? [],
    });
  } catch {
    return errorResponse('Unable to look up order tracking right now.', 500, 'SERVER_ERROR');
  }
}
