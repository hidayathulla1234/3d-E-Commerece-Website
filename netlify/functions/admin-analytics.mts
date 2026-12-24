import type { Config } from '@netlify/functions';
import { AuthError, requireAdmin } from './_lib/auth';
import { errorResponse, jsonResponse } from './_lib/headers';
import { getSupabaseAdmin } from './_lib/supabaseAdmin';

export const config: Config = {
  path: '/api/admin/analytics',
};

const PAID_STATUSES = new Set([
  'paid',
  'processing',
  'shipped',
  'out_for_delivery',
  'delivered',
]);

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET') {
    return errorResponse('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
  }

  try {
    await requireAdmin(req);
    const supabaseAdmin = getSupabaseAdmin();

    const [{ data: orders, error: ordErr }, { count: customerCount }, { data: products }] =
      await Promise.all([
        supabaseAdmin
          .from('orders')
          .select('id, order_number, status, total_paise, subtotal_paise, discount_paise, tax_paise, created_at')
          .order('created_at', { ascending: true }),
        supabaseAdmin
          .from('profiles')
          .select('id', { count: 'exact', head: true })
          .eq('role', 'customer'),
        supabaseAdmin
          .from('products')
          .select('id, name, sku, stock_qty, reserved_qty, low_stock_threshold, popularity_score, price_paise')
          .eq('is_active', true)
          .order('popularity_score', { ascending: false }),
      ]);

    if (ordErr) {
      return errorResponse('Unable to load analytics.', 500, 'ANALYTICS_ERROR');
    }

    const allOrders = orders ?? [];
    const paidOrders = allOrders.filter((o) => PAID_STATUSES.has(o.status));
    const totalRevenuePaise = paidOrders.reduce((sum, o) => sum + o.total_paise, 0);

    // Build last 14 days daily revenue & order count series
    const dayMap = new Map<string, { date: string; revenueRupees: number; orders: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - i);
      const key = d.toISOString().slice(0, 10);
      dayMap.set(key, {
        date: key.slice(5),
        revenueRupees: 0,
        orders: 0,
      });
    }

    for (const ord of paidOrders) {
      const key = ord.created_at.slice(0, 10);
      const bucket = dayMap.get(key);
      if (bucket) {
        bucket.revenueRupees += Math.round(ord.total_paise / 100);
        bucket.orders += 1;
      }
    }

    const lowStockProducts = (products ?? [])
      .filter((p) => p.stock_qty - p.reserved_qty <= p.low_stock_threshold)
      .slice(0, 10);

    return jsonResponse({
      kpis: {
        totalRevenuePaise,
        paidOrdersCount: paidOrders.length,
        totalOrdersCount: allOrders.length,
        customerCount: customerCount ?? 0,
        lowStockCount: lowStockProducts.length,
      },
      dailySeries: [...dayMap.values()],
      lowStockProducts,
      topProducts: (products ?? []).slice(0, 6),
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status, 'AUTH_ERROR');
    }
    return errorResponse('Unable to compute analytics.', 500, 'SERVER_ERROR');
  }
}
