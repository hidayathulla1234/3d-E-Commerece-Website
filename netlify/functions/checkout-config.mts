import type { Config } from '@netlify/functions';
import { errorResponse, jsonResponse } from './_lib/headers';
import {
  getPaymentMode,
  isPlaceholderSecret,
  isProductionDeploy,
} from './_lib/razorpay';

export const config: Config = {
  path: '/api/checkout/config',
};

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET') {
    return errorResponse('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
  }

  const paymentMode = getPaymentMode();
  const isProduction = isProductionDeploy();
  const mockAllowed = !isProduction;

  const keyId = Netlify.env.get('RAZORPAY_KEY_ID')?.trim() || '';
  const keySecret = Netlify.env.get('RAZORPAY_KEY_SECRET')?.trim() || '';
  const razorpayConfigured =
    !isPlaceholderSecret(keyId) && !isPlaceholderSecret(keySecret);

  const paymentsAvailable =
    paymentMode === 'razorpay' ? razorpayConfigured : mockAllowed;

  return jsonResponse({
    paymentMode,
    razorpayConfigured,
    mockAllowed,
    paymentsAvailable,
    keyId: paymentMode === 'razorpay' && razorpayConfigured ? keyId : null,
  });
}
