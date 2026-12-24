import { requireSupabase, supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';
import type { Category, Product, Review } from '@/types/domain';

export type CouponRow = Database['public']['Tables']['coupons']['Row'];
export type CouponInsert = Database['public']['Tables']['coupons']['Insert'];
export type ContactMessageRow = Database['public']['Tables']['contact_messages']['Row'];
export type ProfileRow = Database['public']['Tables']['profiles']['Row'];

async function adminApiFetch<T>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'PATCH'; body?: unknown } = {},
): Promise<T> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Authentication required.');

  const res = await fetch(path, {
    method: options.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });

  const json = (await res.json()) as { error?: string } & Record<string, unknown>;
  if (!res.ok) throw new Error(json.error || `Admin request failed (${res.status}).`);
  return json as T;
}

export interface AdminAnalyticsResponse {
  kpis: {
    totalRevenuePaise: number;
    paidOrdersCount: number;
    totalOrdersCount: number;
    customerCount: number;
    lowStockCount: number;
  };
  dailySeries: { date: string; revenueRupees: number; orders: number }[];
  lowStockProducts: {
    id: string;
    name: string;
    sku: string;
    stock_qty: number;
    reserved_qty: number;
    low_stock_threshold: number;
  }[];
  topProducts: {
    id: string;
    name: string;
    sku: string;
    popularity_score: number;
    price_paise: number;
  }[];
}

export function fetchAdminAnalytics(): Promise<AdminAnalyticsResponse> {
  return adminApiFetch('/api/admin/analytics');
}

export function fetchAdminInventory(): Promise<{
  products: {
    id: string;
    sku: string;
    name: string;
    stock_qty: number;
    reserved_qty: number;
    low_stock_threshold: number;
    product_variants: {
      id: string;
      sku: string;
      name: string;
      stock_qty: number;
      reserved_qty: number;
    }[];
  }[];
  movements: Database['public']['Tables']['inventory_movements']['Row'][];
}> {
  return adminApiFetch('/api/admin/inventory');
}

export function adjustAdminInventory(input: {
  productId: string;
  variantId: string | null;
  deltaQty: number;
  note: string;
}): Promise<{ adjusted: boolean; newStockQty: number }> {
  return adminApiFetch('/api/admin/inventory', { method: 'POST', body: input });
}

export function fetchAdminOrders(): Promise<{
  orders: (Database['public']['Tables']['orders']['Row'] & {
    order_items: Database['public']['Tables']['order_items']['Row'][];
  })[];
}> {
  return adminApiFetch('/api/admin/orders');
}

export function updateAdminOrder(input: {
  orderId: string;
  status: Database['public']['Tables']['orders']['Row']['status'];
  trackingCarrier?: string | null;
  trackingNumber?: string | null;
  note?: string;
}): Promise<{ order: Database['public']['Tables']['orders']['Row'] }> {
  return adminApiFetch('/api/admin/orders', { method: 'PATCH', body: input });
}

export function signCloudinaryUpload(folder = 'atelier/products'): Promise<{
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
}> {
  return adminApiFetch('/api/admin/cloudinary-sign', {
    method: 'POST',
    body: { folder },
  });
}

// RLS is_admin() direct table queries for catalog/moderation/inbox
export async function fetchAllAdminProducts(): Promise<Product[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data;
}

export async function upsertAdminProduct(
  input: Database['public']['Tables']['products']['Insert'] & { id?: string },
): Promise<Product> {
  const client = requireSupabase();
  if (input.id) {
    const { id, ...rest } = input;
    const { data, error } = await client
      .from('products')
      .update(rest)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data;
  }
  const { data, error } = await client.from('products').insert(input).select('*').single();
  if (error) throw new Error(error.message);
  return data;
}

export async function attachAdminProductImage(input: {
  product_id: string;
  url: string;
  cloudinary_public_id?: string | null;
  alt_text?: string;
  is_primary?: boolean;
}) {
  const client = requireSupabase();
  const { error } = await client.from('product_images').insert({
    product_id: input.product_id,
    url: input.url,
    cloudinary_public_id: input.cloudinary_public_id ?? null,
    alt_text: input.alt_text ?? '',
    is_primary: input.is_primary ?? true,
  });
  if (error) throw new Error(error.message);
}

export async function fetchAllAdminCategories(): Promise<Category[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) throw new Error(error.message);
  return data;
}

export async function upsertAdminCategory(
  input: Database['public']['Tables']['categories']['Insert'] & { id?: string },
): Promise<Category> {
  const client = requireSupabase();
  if (input.id) {
    const { id, ...rest } = input;
    const { data, error } = await client
      .from('categories')
      .update(rest)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data;
  }
  const { data, error } = await client.from('categories').insert(input).select('*').single();
  if (error) throw new Error(error.message);
  return data;
}

export async function fetchAdminCustomers(): Promise<ProfileRow[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data;
}

export async function fetchAdminCoupons(): Promise<CouponRow[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('coupons')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data;
}

export async function createAdminCoupon(input: CouponInsert): Promise<CouponRow> {
  const client = requireSupabase();
  const { data, error } = await client.from('coupons').insert(input).select('*').single();
  if (error) throw new Error(error.message);
  return data;
}

export async function toggleAdminCoupon(id: string, is_active: boolean): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('coupons').update({ is_active }).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function fetchAdminReviews(): Promise<Review[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('reviews')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return data;
}

export async function updateAdminReviewStatus(
  id: string,
  status: 'published' | 'hidden',
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('reviews').update({ status }).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function fetchAdminMessages(): Promise<ContactMessageRow[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return data;
}

export async function updateAdminMessageStatus(
  id: string,
  status: 'new' | 'replied' | 'archived',
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('contact_messages').update({ status }).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function fetchAdminShippingRates(): Promise<
  Database['public']['Tables']['shipping_rates']['Row'][]
> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('shipping_rates')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) throw new Error(error.message);
  return data;
}

export async function updateAdminShippingRate(input: {
  slab: 'under_500g' | '500g_1kg' | '1kg_2kg';
  rate_paise: number;
  free_above_paise: number | null;
}): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('shipping_rates')
    .update({
      rate_paise: input.rate_paise,
      free_above_paise: input.free_above_paise,
    })
    .eq('slab', input.slab);
  if (error) throw new Error(error.message);
}
