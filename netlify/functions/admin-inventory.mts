import type { Config } from '@netlify/functions';
import { z } from 'zod';
import { AuthError, requireAdmin } from './_lib/auth';
import { errorResponse, jsonResponse } from './_lib/headers';
import { getSupabaseAdmin } from './_lib/supabaseAdmin';

export const config: Config = {
  path: '/api/admin/inventory',
};

const adjustSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().nullable().default(null),
  deltaQty: z.number().int().refine((n) => n !== 0 && Math.abs(n) <= 5000, {
    message: 'Adjustment must be non-zero and within ±5000 units',
  }),
  note: z.string().trim().min(2, 'Audit note is required').max(240),
});

export default async function handler(req: Request): Promise<Response> {
  try {
    const admin = await requireAdmin(req);
    const supabaseAdmin = getSupabaseAdmin();

    if (req.method === 'GET') {
      const [{ data: products }, { data: movements }] = await Promise.all([
        supabaseAdmin
          .from('products')
          .select('id, sku, name, stock_qty, reserved_qty, low_stock_threshold, product_variants(id, sku, name, stock_qty, reserved_qty)')
          .order('name', { ascending: true }),
        supabaseAdmin
          .from('inventory_movements')
          .select('id, product_id, variant_id, delta_qty, reason, order_id, note, created_at')
          .order('created_at', { ascending: false })
          .limit(50),
      ]);

      return jsonResponse({
        products: products ?? [],
        movements: movements ?? [],
      });
    }

    if (req.method !== 'POST') {
      return errorResponse('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return errorResponse('Invalid JSON payload.', 400, 'INVALID_JSON');
    }

    const parsed = adjustSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues[0]?.message || 'Invalid adjustment payload.',
        400,
        'VALIDATION_ERROR',
      );
    }

    const { data: newQty, error: rpcErr } = await supabaseAdmin.rpc(
      'adjust_inventory_atomic',
      {
        p_product_id: parsed.data.productId,
        p_variant_id: parsed.data.variantId,
        p_delta_qty: parsed.data.deltaQty,
        p_actor_id: admin.userId,
        p_note: parsed.data.note,
      },
    );

    if (rpcErr) {
      return errorResponse(rpcErr.message, 409, 'ADJUSTMENT_FAILED');
    }

    return jsonResponse({ adjusted: true, newStockQty: newQty });
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status, 'AUTH_ERROR');
    }
    return errorResponse('Unable to process inventory request.', 500, 'SERVER_ERROR');
  }
}
