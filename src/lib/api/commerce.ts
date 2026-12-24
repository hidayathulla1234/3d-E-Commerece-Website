import { requireSupabase, supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

export type OrderRow = Database['public']['Tables']['orders']['Row'];
export type OrderItemRow = Database['public']['Tables']['order_items']['Row'];
export type OrderStatusHistoryRow =
  Database['public']['Tables']['order_status_history']['Row'];

export interface OrderWithDetails extends OrderRow {
  order_items: OrderItemRow[];
  order_status_history: OrderStatusHistoryRow[];
}

export interface CheckoutConfigResponse {
  paymentMode: 'mock' | 'razorpay';
  razorpayConfigured: boolean;
  mockAllowed?: boolean;
  paymentsAvailable?: boolean;
  keyId: string | null;
}

export interface CouponValidationResponse {
  valid: true;
  coupon: { id: string; code: string; description: string } | null;
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  shippingPaise: number;
  totalPaise: number;
}

export interface CreateOrderResponse {
  paymentMode: 'mock' | 'razorpay';
  orderId: string;
  orderNumber: string;
  providerOrderId: string;
  keyId: string | null;
  amountPaise: number;
  currency: string;
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  shippingPaise: number;
  totalPaise: number;
  mockPaymentToken?: {
    providerPaymentId: string;
    signature: string;
  };
}

export interface TrackOrderResponse {
  order: {
    order_number: string;
    status: OrderRow['status'];
    payment_status: OrderRow['payment_status'];
    currency: string;
    subtotal_paise: number;
    discount_paise: number;
    tax_paise: number;
    shipping_paise: number;
    total_paise: number;
    coupon_code_snapshot: string | null;
    tracking_carrier: string | null;
    tracking_number: string | null;
    estimated_delivery_at: string | null;
    created_at: string;
    shipping_summary: {
      city: string;
      state: string;
      postal_code: string;
    };
  };
  items: {
    id: string;
    product_name_snapshot: string;
    variant_name_snapshot: string | null;
    sku_snapshot: string;
    image_url_snapshot: string | null;
    unit_price_paise: number;
    quantity: number;
    line_total_paise: number;
  }[];
  history: {
    id: string;
    status: OrderRow['status'];
    note: string;
    created_at: string;
  }[];
}

async function getOptionalAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

async function apiRequest<T>(
  path: string,
  options: { method?: 'GET' | 'POST'; body?: unknown; requireAuth?: boolean } = {},
): Promise<T> {
  const token = await getOptionalAccessToken();
  if (options.requireAuth && !token) {
    throw new Error('Please sign in to continue.');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    method: options.method ?? 'POST',
    headers,
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });

  const text = await res.text();
  let json: { error?: string } & Record<string, unknown> = {};
  try {
    json = text ? (JSON.parse(text) as { error?: string } & Record<string, unknown>) : {};
  } catch {
    throw new Error(
      res.status === 404
        ? 'API endpoint unavailable. Run with `npx netlify dev` to test serverless functions locally.'
        : `Unexpected server response (${res.status}).`,
    );
  }

  if (!res.ok) {
    throw new Error(json.error || `Request failed (${res.status}).`);
  }

  return json as T;
}

export function fetchCheckoutConfig(): Promise<CheckoutConfigResponse> {
  return apiRequest<CheckoutConfigResponse>('/api/checkout/config', { method: 'GET' });
}

export function validateCouponApi(input: {
  code: string;
  items: { productId: string; variantId: string | null; quantity: number }[];
}): Promise<CouponValidationResponse> {
  return apiRequest<CouponValidationResponse>('/api/coupon/validate', { body: input });
}

export function createCheckoutOrderApi(input: {
  addressId: string;
  items: { productId: string; variantId: string | null; quantity: number }[];
  couponCode: string | null;
  idempotencyKey: string;
}): Promise<CreateOrderResponse> {
  return apiRequest<CreateOrderResponse>('/api/checkout/create-order', {
    body: input,
    requireAuth: true,
  });
}

export function verifyCheckoutPaymentApi(input: {
  orderId: string;
  providerOrderId: string;
  providerPaymentId: string;
  signature: string;
}): Promise<{ verified: boolean; orderNumber: string; status: OrderRow['status'] }> {
  return apiRequest('/api/checkout/verify-payment', {
    body: input,
    requireAuth: true,
  });
}

export function cancelCheckoutOrderApi(input: {
  orderId: string;
  reason: 'cancelled' | 'failed';
  note?: string;
}): Promise<{ orderNumber: string; status: OrderRow['status'] }> {
  return apiRequest('/api/checkout/cancel-order', {
    body: input,
    requireAuth: true,
  });
}

export function trackOrderApi(input: {
  orderNumber: string;
  email?: string;
}): Promise<TrackOrderResponse> {
  return apiRequest<TrackOrderResponse>('/api/order/track', { body: input });
}

export function submitContactApi(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<{ submitted: boolean; id: string; createdAt: string }> {
  return apiRequest('/api/contact', { body: input });
}

export async function fetchMyOrders(userId: string): Promise<OrderWithDetails[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('orders')
    .select(
      `
      *,
      order_items(*),
      order_status_history(*)
    `,
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as OrderWithDetails[];
}

export async function fetchOrderByNumber(
  orderNumber: string,
  userId: string,
): Promise<OrderWithDetails | null> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('orders')
    .select(
      `
      *,
      order_items(*),
      order_status_history(*)
    `,
    )
    .eq('order_number', orderNumber)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as unknown as OrderWithDetails | null;
}

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}
