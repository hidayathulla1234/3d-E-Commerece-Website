import { publicEnv } from '@/lib/env';

/**
 * Optimizes Cloudinary image URLs with f_auto,q_auto and target width.
 * Safely passes through non-Cloudinary URLs or relative studio paths.
 */
export function optimizeImageUrl(
  url: string | null | undefined,
  width = 800,
): string | null {
  if (!url) return null;
  if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
    if (url.includes('/upload/f_auto')) return url;
    return url.replace('/upload/', `/upload/f_auto,q_auto,w_${width},c_limit/`);
  }
  return url;
}

export function buildCloudinaryUrl(
  publicId: string | null | undefined,
  width = 800,
): string | null {
  if (!publicId || !publicEnv.cloudinaryCloudName) return null;
  return `https://res.cloudinary.com/${publicEnv.cloudinaryCloudName}/image/upload/f_auto,q_auto,w_${width},c_limit/${publicId}`;
}
