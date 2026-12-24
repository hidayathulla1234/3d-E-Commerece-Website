import { useCallback, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useDeviceCapabilities } from '@/hooks/useDeviceCapabilities';

interface ProductCard3DProps {
  children: ReactNode;
  className?: string;
  /** Maximum rotation angle in degrees (capped subtle for Apple-minimal feel) */
  maxTilt?: number;
}

/**
 * Pure CSS 3D tilt wrapper for catalog & category cards.
 * Intentionally avoids WebGL per card to stay well below browser context limits
 * and hold a steady 60 FPS while scrolling. Automatically disables tilt for
 * `prefers-reduced-motion: reduce`.
 */
export function ProductCard3D({
  children,
  className,
  maxTilt = 5.5,
}: ProductCard3DProps) {
  const { prefersReducedMotion } = useDeviceCapabilities();
  const cardRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState('perspective(1000px) rotateX(0deg) rotateY(0deg)');
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

  const handleMouseMove = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (prefersReducedMotion || !cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const normX = (event.clientX - rect.left) / rect.width;
      const normY = (event.clientY - rect.top) / rect.height;

      const rotateY = (normX - 0.5) * 2 * maxTilt;
      const rotateX = (0.5 - normY) * 2 * maxTilt;

      setTransform(
        `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(0)`,
      );
      setGlare({ x: normX * 100, y: normY * 100, opacity: 0.14 });
    },
    [maxTilt, prefersReducedMotion],
  );

  const handleMouseLeave = useCallback(() => {
    setTransform('perspective(1000px) rotateX(0deg) rotateY(0deg)');
    setGlare((prev) => ({ ...prev, opacity: 0 }));
  }, []);

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: prefersReducedMotion ? undefined : transform,
        transformStyle: 'preserve-3d',
        transition: glare.opacity === 0 ? 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)' : 'transform 90ms ease-out',
      }}
      className={cn(
        'relative rounded-2xl will-change-transform',
        className,
      )}
    >
      {children}
      {!prefersReducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
          style={{
            opacity: glare.opacity,
            background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.65), transparent 62%)`,
          }}
        />
      )}
    </div>
  );
}
