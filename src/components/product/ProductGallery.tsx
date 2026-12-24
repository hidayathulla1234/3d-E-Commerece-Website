import { useState, useRef, type PointerEvent } from 'react';
import { Expand, Pause, Rotate3d } from 'lucide-react';
import type { ProductImage } from '@/types/domain';
import { optimizeImageUrl } from '@/lib/cloudinary';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { ProductVisual } from './ProductVisual';

interface ProductGalleryProps {
  name: string;
  categorySlug?: string | null;
  images: ProductImage[];
  fallbackUrl?: string | null;
}

export function ProductGallery({
  name,
  categorySlug,
  images,
  fallbackUrl,
}: ProductGalleryProps) {
  const sorted = [...images].sort((a, b) => {
    if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
    return a.sort_order - b.sort_order;
  });

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [tilt, setTilt] = useState<{ rx: number; ry: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const activeImage = sorted[activeIndex] ?? null;
  const displayUrl = activeImage?.url ?? fallbackUrl ?? null;

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 18, ry: nx * 24 });
  };

  const handlePointerLeave = () => {
    setTilt(null);
  };

  return (
    <div className="space-y-3">
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{ perspective: '1200px' }}
        className="group relative overflow-hidden rounded-[2rem] border border-border bg-surface shadow-studio"
      >
        <div
          style={{
            transformStyle: 'preserve-3d',
            transform: tilt
              ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) scale(1.03)`
              : undefined,
            transition: tilt ? 'transform 80ms ease-out' : 'transform 450ms ease-out',
          }}
          className={cn(
            'will-change-transform',
            !tilt && autoRotate && 'animate-turntable-3d',
          )}
        >
          <ProductVisual
            name={name}
            categorySlug={categorySlug}
            imageUrl={displayUrl}
            alt={activeImage?.alt_text || name}
            width={1200}
            className="aspect-[4/3] w-full"
          />
        </div>

        {/* Toggle 3D Rotation */}
        <button
          type="button"
          onClick={() => setAutoRotate((prev) => !prev)}
          aria-pressed={autoRotate}
          className="glass-surface absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium text-foreground shadow-sm transition-transform hover:scale-105"
        >
          {autoRotate ? (
            <>
              <Rotate3d className="h-3.5 w-3.5 animate-spin [animation-duration:6s]" />
              3D Rotate
            </>
          ) : (
            <>
              <Pause className="h-3.5 w-3.5" />
              3D Paused
            </>
          )}
        </button>

        {displayUrl && (
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="Open full-size image"
            className="glass-surface absolute bottom-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full border text-foreground shadow-sm transition-transform hover:scale-105"
          >
            <Expand className="h-4 w-4" />
          </button>
        )}
      </div>

      {sorted.length > 1 && (
        <div className="flex flex-wrap gap-2.5">
          {sorted.map((img, index) => {
            const thumb = optimizeImageUrl(img.url, 240) ?? img.url;
            const selected = index === activeIndex;
            return (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`View image ${index + 1}`}
                aria-pressed={selected}
                className={cn(
                  'h-16 w-20 overflow-hidden rounded-xl border bg-surface-subtle transition-all',
                  selected
                    ? 'border-foreground ring-2 ring-ring/40'
                    : 'border-border opacity-75 hover:opacity-100',
                )}
              >
                <img
                  src={thumb}
                  alt={img.alt_text || `${name} view ${index + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{name}</DialogTitle>
            <DialogDescription>{activeImage?.alt_text || 'Studio gallery view'}</DialogDescription>
          </DialogHeader>
          {displayUrl && (
            <div className="overflow-hidden rounded-2xl bg-surface-subtle">
              <img
                src={optimizeImageUrl(displayUrl, 1600) ?? displayUrl}
                alt={activeImage?.alt_text || name}
                className="max-h-[75svh] w-full object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
