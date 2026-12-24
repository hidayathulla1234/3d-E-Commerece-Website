import type { Config } from '@netlify/functions';
import { errorResponse, jsonResponse } from './_lib/headers';
import { getPaymentMode } from './_lib/razorpay';

export const config: Config = {
  path: '/api/checkout/config',
};

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET') {
    return errorResponse('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
  }

  const paymentMode = getPaymentMode();
  const keyId = Netlify.env.get('RAZORPAY_KEY_ID')?.trim() || '';
  const keySecret = Netlify.env.get('RAZORPAY_KEY_SECRET')?.trim() || '';
  const razorpayConfigured = Boolean(
    keyId && keySecret && !keyId.includes('YOUR_') && !keySecret.includes('YOUR_'),
  );

  return jsonResponse({
    paymentMode,
    razorpayConfigured,
    keyId: paymentMode === 'razorpay' && razorpayConfigured ? keyId : null,
  });
}
