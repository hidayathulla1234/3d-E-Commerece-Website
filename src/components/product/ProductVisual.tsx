import { Armchair, Box, Camera, Footprints, LampFloor } from 'lucide-react';
import { optimizeImageUrl } from '@/lib/cloudinary';
import { cn } from '@/lib/utils';

interface ProductVisualProps {
  name: string;
  categorySlug?: string | null;
  imageUrl?: string | null;
  alt?: string;
  width?: number;
  className?: string;
  imgClassName?: string;
}

function getCategoryIcon(categorySlug?: string | null) {
  switch (categorySlug) {
    case 'seating':
      return Armchair;
    case 'lighting':
      return LampFloor;
    case 'footwear':
      return Footprints;
    case 'studio-objects':
      return Camera;
    default:
      return Box;
  }
}

export function ProductVisual({
  name,
  categorySlug,
  imageUrl,
  alt,
  width = 800,
  className,
  imgClassName,
}: ProductVisualProps) {
  const optimized = optimizeImageUrl(imageUrl, width);
  const Icon = getCategoryIcon(categorySlug);

  if (optimized) {
    return (
      <div
        className={cn(
          'relative overflow-hidden bg-surface-subtle',
          className,
        )}
      >
        <img
          src={optimized}
          alt={alt || name}
          loading="lazy"
          decoding="async"
          className={cn('h-full w-full object-cover', imgClassName)}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'relative flex items-center justify-center overflow-hidden bg-surface-subtle',
        className,
      )}
    >
      <div className="studio-backdrop pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative flex flex-col items-center gap-2 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-border-strong/70 bg-surface/90 text-foreground shadow-card transition-transform duration-300 group-hover:scale-105">
          <Icon className="h-7 w-7" strokeWidth={1.3} />
        </div>
      </div>
    </div>
  );
}
