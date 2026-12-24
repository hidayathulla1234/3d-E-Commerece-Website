import { z } from 'zod';

export const checkoutItemSchema = z.object({
  productId: z.string().uuid('Invalid product ID'),
  variantId: z.string().uuid('Invalid variant ID').nullable().default(null),
  quantity: z.number().int().min(1, 'Minimum quantity is 1').max(25, 'Maximum 25 per item'),
});

export const shippingAddressSnapshotSchema = z.object({
  label: z.string().trim().min(1).max(40).default('Home'),
  full_name: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^[+]?[0-9\s-]{7,20}$/, 'Enter a valid phone number'),
  line1: z.string().trim().min(3).max(160),
  line2: z.string().trim().max(160).nullable().optional().default(null),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  postal_code: z.string().trim().regex(/^[0-9]{6}$/, 'Enter a valid 6-digit Indian PIN code'),
  country: z.string().trim().length(2).default('IN'),
});

export const couponValidateSchema = z.object({
  code: z.string().trim().min(3, 'Enter a valid coupon code').max(32),
  items: z.array(checkoutItemSchema).min(1, 'Your bag is empty').max(30),
});

export const createOrderSchema = z.object({
  addressId: z.string().uuid('Select a valid shipping address'),
  items: z.array(checkoutItemSchema).min(1, 'Your bag is empty').max(30),
  couponCode: z.string().trim().max(32).nullable().optional().default(null),
  idempotencyKey: z.string().trim().min(8).max(120),
});

export const verifyPaymentSchema = z.object({
  orderId: z.string().uuid('Invalid order ID'),
  providerOrderId: z.string().trim().min(4).max(120),
  providerPaymentId: z.string().trim().min(4).max(120),
  signature: z.string().trim().min(16).max(256),
});

export const cancelOrderSchema = z.object({
  orderId: z.string().uuid('Invalid order ID'),
  reason: z.enum(['cancelled', 'failed']),
  note: z.string().trim().max(240).optional(),
});

export const orderTrackSchema = z.object({
  orderNumber: z.string().trim().min(4, 'Enter your order number').max(40),
  email: z.string().trim().email('Enter a valid email address').optional().or(z.literal('')),
});

export const contactSubmitSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Enter a valid email address'),
  subject: z.string().trim().min(2, 'Subject is required').max(140),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(3000),
});
