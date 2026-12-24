import crypto from 'node:crypto';
import type { Config } from '@netlify/functions';
import { z } from 'zod';
import { AuthError, requireAdmin } from './_lib/auth';
import { errorResponse, jsonResponse } from './_lib/headers';

export const config: Config = {
  path: '/api/admin/cloudinary-sign',
};

const signSchema = z.object({
  folder: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9/_-]{1,64}$/, 'Invalid folder path')
    .default('atelier/products'),
});

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return errorResponse('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
  }

  try {
    await requireAdmin(req);

    const cloudName = Netlify.env.get('VITE_CLOUDINARY_CLOUD_NAME')?.trim() || '';
    const apiKey = Netlify.env.get('CLOUDINARY_API_KEY')?.trim() || '';
    const apiSecret = Netlify.env.get('CLOUDINARY_API_SECRET')?.trim() || '';

    if (
      !cloudName ||
      !apiKey ||
      !apiSecret ||
      cloudName.includes('YOUR_') ||
      apiKey.includes('YOUR_') ||
      apiSecret.includes('YOUR_')
    ) {
      return errorResponse(
        'Cloudinary uploads are unavailable until credentials are configured. You can paste an image URL instead.',
        503,
        'CLOUDINARY_NOT_CONFIGURED',
      );
    }

    let body: unknown = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const parsed = signSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('Invalid upload folder.', 400, 'VALIDATION_ERROR');
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = parsed.data.folder;
    const toSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(toSign).digest('hex');

    return jsonResponse({
      cloudName,
      apiKey,
      timestamp,
      folder,
      signature,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status, 'AUTH_ERROR');
    }
    return errorResponse('Unable to sign Cloudinary upload.', 500, 'SERVER_ERROR');
  }
}
