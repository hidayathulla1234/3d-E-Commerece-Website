import type { Config } from '@netlify/functions';
import { AuthError, requireAuth } from './_lib/auth';
import { errorResponse, jsonResponse } from './_lib/headers';
import { getSupabaseAdmin } from './_lib/supabaseAdmin';
import { cancelOrderSchema } from './_lib/validation';

export const config: Config = {
  path: '/api/checkout/cancel-order',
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

  const parsed = cancelOrderSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(
      parsed.error.issues[0]?.message || 'Invalid cancellation request.',
      400,
      'VALIDATION_ERROR',
    );
  }

  try {
    const auth = await requireAuth(req);
    const supabaseAdmin = getSupabaseAdmin();

    const { data: order, error: orderErr } = await supabaseAdmin
      .from('orders')
      .select('id, user_id, order_number, status')
      .eq('id', parsed.data.orderId)
      .eq('user_id', auth.userId)
      .maybeSingle();

    if (orderErr || !order) {
      return errorResponse('Order not found.', 404, 'ORDER_NOT_FOUND');
    }

    const nextStatus =
      parsed.data.reason === 'failed' ? 'payment_failed' : 'cancelled';
    const note =
      parsed.data.note ||
      (parsed.data.reason === 'failed'
        ? 'Payment failed during checkout'
        : 'Customer cancelled payment');

    const { data: released, error: rpcErr } = await supabaseAdmin.rpc(
      'release_order_reservation_atomic',
      {
        p_order_id: order.id,
        p_new_status: nextStatus,
        p_note: note,
      },
    );

    if (rpcErr || !released) {
      return errorResponse('Unable to release order reservation.', 500, 'RELEASE_FAILED');
    }

    return jsonResponse({
      orderNumber: released.order_number,
      status: released.status,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status, 'AUTH_ERROR');
    }
    return errorResponse('Unable to cancel order.', 500, 'SERVER_ERROR');
  }
}
