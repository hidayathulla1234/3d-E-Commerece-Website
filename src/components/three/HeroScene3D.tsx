import { Suspense, useEffect, useRef, useState, type PointerEvent } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Box } from 'lucide-react';
import type { ModelAssetConfig, ModelVariantOption } from '@/data/models';
import { useTheme } from '@/components/providers/ThemeProvider';
import { useDeviceCapabilities } from '@/hooks/useDeviceCapabilities';
import { ErrorBoundary3D } from './ErrorBoundary3D';
import { StudioLighting } from './StudioLighting';
import { ModelAsset } from './ModelAsset';

interface HeroRigProps {
  asset: ModelAssetConfig;
  activeVariant: ModelVariantOption;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  scrollRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}

function HeroModelRig({
  asset,
  activeVariant,
  pointerRef,
  scrollRef,
  reducedMotion,
}: HeroRigProps) {
  const groupRef = useRef<THREE.Group>(null);
  const floatClock = useRef(0);
  const { size, camera } = useThree();

  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    // Pull camera back smoothly on narrow portrait cards (e.g. 390px mobile)
    const baseZ = 4.35;
    camera.position.z = aspect < 1 ? baseZ / Math.max(aspect, 0.74) : baseZ;
    camera.position.y = 0.32;
    camera.updateProjectionMatrix();
  }, [size.width, size.height, camera]);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const dt = Math.min(delta, 0.05);

    if (reducedMotion) {
      group.rotation.y = asset.initialRotationY;
      group.rotation.x = 0.04;
      group.position.y = -asset.orbitTargetY + 0.08;
      return;
    }

    floatClock.current += dt;
    const scrollProgress = Math.min(1, Math.max(0, scrollRef.current / 650));

    const targetRotY =
      asset.initialRotationY + pointerRef.current.x * 0.42 + scrollProgress * 0.58;
    const targetRotX = 0.05 + pointerRef.current.y * 0.14 - scrollProgress * 0.1;
    const targetPosY =
      -asset.orbitTargetY + 0.08 + Math.sin(floatClock.current * 1.15) * 0.035 - scrollProgress * 0.12;

    group.rotation.y = THREE.MathUtils.damp(group.rotation.y, targetRotY, 4.2, dt);
    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, targetRotX, 4.2, dt);
    group.position.y = THREE.MathUtils.damp(group.position.y, targetPosY, 4.5, dt);
  });

  return (
    <group
      ref={groupRef}
      position={[0, -asset.orbitTargetY, 0]}
      rotation={[0.05, asset.initialRotationY, 0]}
    >
      <ModelAsset
        url={asset.glbUrl}
        targetSize={asset.targetSize}
        activeVariant={activeVariant}
      />
    </group>
  );
}

interface HeroScene3DProps {
  asset: ModelAssetConfig;
  activeVariant: ModelVariantOption;
}

function HeroPosterFallback({ asset }: { asset: ModelAssetConfig }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 flex h-24 w-24 items-center justify-center rounded-3xl border border-border-strong bg-surface shadow-studio">
        <Box className="h-9 w-9 text-foreground" strokeWidth={1.25} />
      </div>
      <p className="text-sm font-medium text-foreground">{asset.name}</p>
      <p className="mt-1 max-w-xs text-xs text-muted-foreground">{asset.subtitle}</p>
    </div>
  );
}

export default function HeroScene3D({ asset, activeVariant }: HeroScene3DProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const caps = useDeviceCapabilities();
  const pointerRef = useRef({ x: 0, y: 0 });
  const scrollRef = useRef(0);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      scrollRef.current = window.scrollY;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (caps.prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    pointerRef.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    pointerRef.current.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  };

  const handlePointerLeave = () => {
    pointerRef.current.x = 0;
    pointerRef.current.y = 0;
  };

  if (!caps.webglSupported || contextLost) {
    return <HeroPosterFallback asset={asset} />;
  }

  return (
    <ErrorBoundary3D title={asset.name} fallbackLabel={`${asset.name} 3D stage unavailable`}>
      <div
        className="h-full w-full"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        role="img"
        aria-label={`Interactive 3D hero showcase of ${asset.name} in ${activeVariant.label}`}
      >
        <Canvas
          dpr={caps.dpr}
          camera={{ position: [0, 0.32, 4.35], fov: 35, near: 0.1, far: 40 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: isDark ? 1.05 : 1.0,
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
          <StudioLighting isDark={isDark} contactShadowScale={4.8} />
          <Suspense fallback={null}>
            <HeroModelRig
              asset={asset}
              activeVariant={activeVariant}
              pointerRef={pointerRef}
              scrollRef={scrollRef}
              reducedMotion={caps.prefersReducedMotion}
            />
          </Suspense>
        </Canvas>
      </div>
    </ErrorBoundary3D>
  );
}
