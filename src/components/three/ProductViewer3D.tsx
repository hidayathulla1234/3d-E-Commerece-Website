import { Suspense, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { Box, Move3d, RotateCcw } from 'lucide-react';
import type { ModelAssetConfig, ModelVariantOption } from '@/data/models';
import { useTheme } from '@/components/providers/ThemeProvider';
import { useDeviceCapabilities } from '@/hooks/useDeviceCapabilities';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ErrorBoundary3D } from './ErrorBoundary3D';
import { StudioLighting } from './StudioLighting';
import { ModelAsset } from './ModelAsset';

interface ProductViewer3DProps {
  asset: ModelAssetConfig;
  selectedVariantId?: string;
  onSelectVariant?: (variant: ModelVariantOption) => void;
  className?: string;
  showHeaderMeta?: boolean;
}

export default function ProductViewer3D({
  asset,
  selectedVariantId,
  onSelectVariant,
  className,
  showHeaderMeta = true,
}: ProductViewer3DProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const caps = useDeviceCapabilities();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const [internalVariantId, setInternalVariantId] = useState(asset.variants[0]?.id ?? '');
  const [contextLost, setContextLost] = useState(false);
  const [userForced3D, setUserForced3D] = useState(false);

  const activeId = selectedVariantId ?? internalVariantId;
  const activeVariant =
    asset.variants.find((v) => v.id === activeId) ?? asset.variants[0];

  const handleVariantClick = (variant: ModelVariantOption) => {
    setInternalVariantId(variant.id);
    onSelectVariant?.(variant);
  };

  const handleResetView = () => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.object.position.set(...asset.cameraPosition);
    controls.target.set(0, asset.orbitTargetY, 0);
    controls.update();
  };

  const shouldRenderCanvas =
    caps.webglSupported &&
    !contextLost &&
    (caps.tier === 'high' || userForced3D);

  return (
    <div
      className={cn(
        'relative flex flex-col overflow-hidden rounded-[2rem] border border-border bg-surface shadow-studio',
        className,
      )}
    >
      <div className="studio-backdrop pointer-events-none absolute inset-0" aria-hidden="true" />

      {showHeaderMeta && (
        <div className="relative z-10 flex items-start justify-between gap-4 px-5 pt-5 sm:px-6 sm:pt-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-tertiary">
              {asset.category} · {asset.hasNativeVariants ? 'Native glTF Variants' : 'Studio PBR'}
            </p>
            <h3 className="mt-1 text-lg font-semibold tracking-[-0.02em] text-foreground">
              {asset.name}
            </h3>
          </div>
          {shouldRenderCanvas && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleResetView}
              aria-label="Reset 3D camera view"
              className="glass-surface h-9 w-9 rounded-full"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      )}

      {/* 3D Viewport */}
      <div className="relative h-[320px] w-full flex-1 sm:h-[380px]">
        {shouldRenderCanvas ? (
          <ErrorBoundary3D title={asset.name} fallbackLabel={`${asset.name} 3D view unavailable`}>
            <div
              className="h-full w-full cursor-grab active:cursor-grabbing"
              role="img"
              aria-label={`Interactive 3D viewer for ${asset.name} in ${activeVariant?.label ?? 'default finish'}. Drag to rotate and scroll to zoom.`}
            >
              <Canvas
                dpr={caps.dpr}
                camera={{ position: asset.cameraPosition, fov: 36, near: 0.1, far: 40 }}
                gl={{
                  antialias: true,
                  alpha: true,
                  powerPreference: 'high-performance',
                  toneMapping: THREE.ACESFilmicToneMapping,
                  toneMappingExposure: isDark ? 1.08 : 1.0,
                }}
                onCreated={({ gl }) => {
                  gl.domElement.addEventListener(
                    'webglcontextlost',
                    (event) => {
                      event.preventDefault();
                      setContextLost(true);
                    },
                    false,
                  );
                }}
              >
                <StudioLighting isDark={isDark} contactShadowScale={5.2} />
                <Suspense fallback={null}>
                  <group position={[0, -0.02, 0]} rotation={[0, asset.initialRotationY, 0]}>
                    <ModelAsset
                      url={asset.glbUrl}
                      targetSize={asset.targetSize}
                      activeVariant={activeVariant}
                    />
                  </group>
                </Suspense>
                <OrbitControls
                  ref={controlsRef}
                  target={[0, asset.orbitTargetY, 0]}
                  enableDamping
                  dampingFactor={0.07}
                  enablePan={false}
                  minDistance={1.55}
                  maxDistance={6.2}
                  maxPolarAngle={Math.PI / 2 - 0.03}
                  minPolarAngle={0.18}
                  autoRotate={false}
                />
              </Canvas>
            </div>
          </ErrorBoundary3D>
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-8 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-border-strong bg-surface-subtle text-foreground shadow-card">
              <Box className="h-7 w-7" strokeWidth={1.3} />
            </div>
            <p className="text-sm font-medium text-foreground">
              {!caps.webglSupported
                ? 'Static studio preview'
                : 'Power-saving preview active'}
            </p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
              {!caps.webglSupported
                ? 'WebGL is unavailable in this browser. Switch finishes below to inspect options.'
                : 'Your device appears constrained — launch interactive 3D only when needed.'}
            </p>
            {caps.webglSupported && !contextLost && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-5"
                onClick={() => setUserForced3D(true)}
              >
                <Move3d className="h-3.5 w-3.5" />
                Launch Interactive 3D
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Bottom Glass Control Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-5 pb-5 sm:px-6 sm:pb-6">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={`Finishes for ${asset.name}`}>
          {asset.variants.map((variant) => {
            const isSelected = variant.id === activeVariant?.id;
            return (
              <button
                key={variant.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleVariantClick(variant)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-all',
                  isSelected
                    ? 'border-foreground bg-foreground text-background shadow-sm'
                    : 'glass-surface text-foreground hover:border-border-strong',
                )}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full border border-black/15 dark:border-white/25"
                  style={{ backgroundColor: variant.hex }}
                  aria-hidden="true"
                />
                {variant.label}
              </button>
            );
          })}
        </div>

        <div className="glass-surface inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] text-muted-foreground">
          <Move3d className="h-3.5 w-3.5 text-accent" />
          <span>Drag to rotate · Scroll to zoom</span>
        </div>
      </div>
    </div>
  );
}
