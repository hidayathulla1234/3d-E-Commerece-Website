import { z } from 'zod';

const envSchema = z.object({
  VITE_SITE_URL: z.string().url().optional().or(z.literal('')),
  VITE_SUPABASE_URL: z.string().url().optional().or(z.literal('')),
  VITE_SUPABASE_ANON_KEY: z.string().optional().or(z.literal('')),
  VITE_CLOUDINARY_CLOUD_NAME: z.string().optional().or(z.literal('')),
  VITE_RAZORPAY_KEY_ID: z.string().optional().or(z.literal('')),
  VITE_PAYMENT_MODE: z.enum(['mock', 'razorpay']).optional().or(z.literal('')),
});

const parsed = envSchema.safeParse({
  VITE_SITE_URL: import.meta.env.VITE_SITE_URL,
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
  VITE_CLOUDINARY_CLOUD_NAME: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME,
  VITE_RAZORPAY_KEY_ID: import.meta.env.VITE_RAZORPAY_KEY_ID,
  VITE_PAYMENT_MODE: import.meta.env.VITE_PAYMENT_MODE,
});

const values = parsed.success ? parsed.data : {};

export const publicEnv = {
  siteUrl: values.VITE_SITE_URL || 'http://localhost:8888',
  supabaseUrl: values.VITE_SUPABASE_URL || '',
  supabaseAnonKey: values.VITE_SUPABASE_ANON_KEY || '',
  cloudinaryCloudName: values.VITE_CLOUDINARY_CLOUD_NAME || '',
  razorpayKeyId: values.VITE_RAZORPAY_KEY_ID || '',
  paymentMode: (values.VITE_PAYMENT_MODE || 'mock') as 'mock' | 'razorpay',
} as const;

export const isSupabaseConfigured = Boolean(
  publicEnv.supabaseUrl && publicEnv.supabaseAnonKey,
);
export const isCloudinaryConfigured = Boolean(publicEnv.cloudinaryCloudName);
export const isRazorpayConfigured = Boolean(publicEnv.razorpayKeyId);
