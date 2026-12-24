import type { Config } from '@netlify/functions';
import { errorResponse, jsonResponse } from './_lib/headers';
import { getSupabaseAdmin } from './_lib/supabaseAdmin';
import { computeServerOrderPreview, PricingError } from './_lib/pricing';
import { couponValidateSchema } from './_lib/validation';

export const config: Config = {
  path: '/api/coupon/validate',
  rateLimit: {
    windowSize: 60,
    windowLimit: 25,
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

  const parsed = couponValidateSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(
      parsed.error.issues[0]?.message || 'Invalid coupon request.',
      400,
      'VALIDATION_ERROR',
    );
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();

    // Optionally resolve userId from Bearer JWT so per_user_limit is checked accurately
    let userId: string | null = null;
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) {
      const { data } = await supabaseAdmin.auth.getUser(token);
      userId = data.user?.id ?? null;
    }

    const preview = await computeServerOrderPreview({
      supabaseAdmin,
      items: parsed.data.items,
      couponCode: parsed.data.code,
      userId,
    });

    return jsonResponse({
      valid: true,
      coupon: preview.appliedCoupon,
      subtotalPaise: preview.subtotalPaise,
      discountPaise: preview.discountPaise,
      taxPaise: preview.taxPaise,
      shippingPaise: preview.shippingPaise,
      totalPaise: preview.totalPaise,
    });
  } catch (err) {
    if (err instanceof PricingError) {
      return errorResponse(err.message, err.status, err.code);
    }
    return errorResponse('Unable to validate coupon right now.', 500, 'SERVER_ERROR');
  }
}
