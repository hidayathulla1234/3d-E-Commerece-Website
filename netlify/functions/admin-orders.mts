import type { Config } from '@netlify/functions';
import { z } from 'zod';
import { AuthError, requireAdmin } from './_lib/auth';
import { errorResponse, jsonResponse } from './_lib/headers';
import { getSupabaseAdmin } from './_lib/supabaseAdmin';

export const config: Config = {
  path: '/api/admin/orders',
};

const updateOrderSchema = z.object({
  orderId: z.string().uuid(),
  status: z.enum([
    'pending_payment',
    'paid',
    'processing',
    'shipped',
    'out_for_delivery',
    'delivered',
    'cancelled',
    'payment_failed',
    'refunded',
  ]),
  trackingCarrier: z.string().trim().max(80).nullable().optional(),
  trackingNumber: z.string().trim().max(80).nullable().optional(),
  note: z.string().trim().max(240).optional(),
});

export default async function handler(req: Request): Promise<Response> {
  try {
    const admin = await requireAdmin(req);
    const supabaseAdmin = getSupabaseAdmin();

    if (req.method === 'GET') {
      const { data, error } = await supabaseAdmin
        .from('orders')
        .select('*, order_items(*)')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) {
        return errorResponse('Unable to load orders.', 500, 'DB_ERROR');
      }
      return jsonResponse({ orders: data ?? [] });
    }

    if (req.method !== 'PATCH') {
      return errorResponse('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return errorResponse('Invalid JSON payload.', 400, 'INVALID_JSON');
    }

    const parsed = updateOrderSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues[0]?.message || 'Invalid order update.',
        400,
        'VALIDATION_ERROR',
      );
    }

    const { data: updated, error: updErr } = await supabaseAdmin
      .from('orders')
      .update({
        status: parsed.data.status,
        ...(parsed.data.trackingCarrier !== undefined
          ? { tracking_carrier: parsed.data.trackingCarrier || null }
          : {}),
        ...(parsed.data.trackingNumber !== undefined
          ? { tracking_number: parsed.data.trackingNumber || null }
          : {}),
      })
      .eq('id', parsed.data.orderId)
      .select('*')
      .single();

    if (updErr || !updated) {
      return errorResponse('Order not found or unable to update.', 404, 'UPDATE_FAILED');
    }

    await supabaseAdmin.from('order_status_history').insert({
      order_id: updated.id,
      status: parsed.data.status,
      note:
        parsed.data.note?.trim() ||
        `Order marked as ${parsed.data.status.replace(/_/g, ' ')} by admin`,
      changed_by: admin.userId,
    });

    return jsonResponse({ order: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status, 'AUTH_ERROR');
    }
    return errorResponse('Unable to process admin order request.', 500, 'SERVER_ERROR');
  }
}
