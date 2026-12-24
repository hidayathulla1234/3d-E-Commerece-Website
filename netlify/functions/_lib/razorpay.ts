import crypto from 'node:crypto';

export type PaymentMode = 'mock' | 'razorpay';

export class PaymentConfigError extends Error {
  readonly status = 503;
  readonly code = 'PAYMENT_NOT_CONFIGURED';
  constructor(message: string) {
    super(message);
    this.name = 'PaymentConfigError';
  }
}

export function getPaymentMode(): PaymentMode {
  const raw = (Netlify.env.get('PAYMENT_MODE') || 'mock').trim().toLowerCase();
  return raw === 'razorpay' ? 'razorpay' : 'mock';
}

/**
 * Returns true only on Netlify production deployments (CONTEXT=production).
 * Mock payments are permitted strictly in local dev or deploy previews.
 */
export function isProductionDeploy(): boolean {
  const context = (Netlify.env.get('CONTEXT') || '').trim().toLowerCase();
  return context === 'production';
}

export function isPlaceholderSecret(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  const lower = trimmed.toLowerCase();
  return lower.includes('your_') || lower.includes('placeholder');
}

function assertMockAllowedInCurrentContext(): void {
  if (isProductionDeploy()) {
    throw new PaymentConfigError(
      'Payments are not configured yet for production. Please contact the store administrator.',
    );
  }
}

export function signHmacSha256Hex(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  const cleanA = a.trim().toLowerCase();
  const cleanB = b.trim().toLowerCase();
  if (!cleanA || cleanA.length !== cleanB.length) return false;
  const bufA = Buffer.from(cleanA, 'utf8');
  const bufB = Buffer.from(cleanB, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getMockSigningSecret(): string {
  const secret =
    Netlify.env.get('MOCK_PAYMENT_SECRET') || Netlify.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!secret) {
    throw new PaymentConfigError('Server configuration missing for mock payment signing.');
  }
  return secret;
}

export interface CreatedProviderOrder {
  paymentMode: PaymentMode;
  providerOrderId: string;
  keyId: string | null;
  mockPaymentToken?: {
    providerPaymentId: string;
    signature: string;
  };
}

export async function createProviderOrder(params: {
  amountPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<CreatedProviderOrder> {
  const mode = getPaymentMode();

  if (mode === 'mock') {
    assertMockAllowedInCurrentContext();
    const providerOrderId = `mock_order_${crypto.randomUUID().replace(/-/g, '').slice(0, 18)}`;
    const providerPaymentId = `mock_pay_${crypto.randomUUID().replace(/-/g, '').slice(0, 18)}`;
    const signature = signHmacSha256Hex(
      `${providerOrderId}|${providerPaymentId}`,
      getMockSigningSecret(),
    );

    return {
      paymentMode: 'mock',
      providerOrderId,
      keyId: null,
      mockPaymentToken: {
        providerPaymentId,
        signature,
      },
    };
  }

  const keyId = Netlify.env.get('RAZORPAY_KEY_ID')?.trim() || '';
  const keySecret = Netlify.env.get('RAZORPAY_KEY_SECRET')?.trim() || '';

  if (isPlaceholderSecret(keyId) || isPlaceholderSecret(keySecret)) {
    throw new PaymentConfigError(
      'Razorpay mode is enabled, but RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET is not configured on the server.',
    );
  }

  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: 'INR',
      receipt: params.receipt,
      notes: params.notes ?? {},
    }),
  });

  if (!res.ok) {
    throw new Error(`Razorpay order creation failed with status ${res.status}.`);
  }

  const json = (await res.json()) as { id?: string };
  if (!json.id) {
    throw new Error('Razorpay did not return an order ID.');
  }

  return {
    paymentMode: 'razorpay',
    providerOrderId: json.id,
    keyId,
  };
}

export function verifyCheckoutSignature(params: {
  providerOrderId: string;
  providerPaymentId: string;
  signature: string;
}): { valid: boolean; mode: PaymentMode } {
  const mode = getPaymentMode();
  const payload = `${params.providerOrderId}|${params.providerPaymentId}`;

  if (mode === 'mock') {
    assertMockAllowedInCurrentContext();
    const expected = signHmacSha256Hex(payload, getMockSigningSecret());
    return {
      valid: timingSafeEqualHex(expected, params.signature),
      mode,
    };
  }

  const keySecret = Netlify.env.get('RAZORPAY_KEY_SECRET')?.trim() || '';
  if (isPlaceholderSecret(keySecret)) {
    throw new PaymentConfigError(
      'Razorpay mode is enabled, but RAZORPAY_KEY_SECRET is not configured on the server.',
    );
  }

  const expected = signHmacSha256Hex(payload, keySecret);
  return {
    valid: timingSafeEqualHex(expected, params.signature),
    mode,
  };
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string,
): boolean {
  const webhookSecret = Netlify.env.get('RAZORPAY_WEBHOOK_SECRET')?.trim() || '';
  if (isPlaceholderSecret(webhookSecret)) {
    throw new PaymentConfigError('RAZORPAY_WEBHOOK_SECRET is not configured on the server.');
  }
  const expected = signHmacSha256Hex(rawBody, webhookSecret);
  return timingSafeEqualHex(expected, signatureHeader);
}
