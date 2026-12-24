import { ContactShadows, Environment, Lightformer } from '@react-three/drei';

interface StudioLightingProps {
  isDark: boolean;
  contactShadowScale?: number;
}

/**
 * Procedural cyclorama studio lighting using Lightformers — zero external .hdr
 * network requests, fully compatible with strict CSP (`connect-src 'self'`).
 * Contact shadows bake once (`frames={1}`) for steady 60 FPS performance.
 */
export function StudioLighting({
  isDark,
  contactShadowScale = 5.5,
}: StudioLightingProps) {
  return (
    <>
      <hemisphereLight
        args={[
          isDark ? '#d8dce8' : '#ffffff',
          isDark ? '#18181f' : '#e4e4e8',
          isDark ? 0.55 : 0.75,
        ]}
      />
      <directionalLight
        position={[4.2, 6.2, 4.8]}
        intensity={isDark ? 1.55 : 1.75}
        color={isDark ? '#f2f4fa' : '#fffdf9'}
      />
      <directionalLight
        position={[-4.5, 3.0, -3.5]}
        intensity={isDark ? 0.75 : 0.55}
        color={isDark ? '#9ec0ff' : '#e6eefb'}
      />

      <Environment resolution={256} frames={1} environmentIntensity={isDark ? 0.72 : 0.85}>
        {/* Overhead studio softbox */}
        <Lightformer
          form="rect"
          intensity={isDark ? 2.4 : 2.8}
          color="#ffffff"
          scale={[8, 8, 1]}
          position={[0, 6, 1]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        {/* Warm key side panel */}
        <Lightformer
          form="rect"
          intensity={isDark ? 1.4 : 1.6}
          color="#fff4e6"
          scale={[5, 4, 1]}
          position={[6, 2.5, 4]}
          target={[0, 1, 0]}
        />
        {/* Cool architectural rim */}
        <Lightformer
          form="ring"
          intensity={isDark ? 1.6 : 1.2}
          color="#dce8ff"
          scale={5}
          position={[-5.5, 3.5, -4]}
          target={[0, 1, 0]}
        />
        {/* Subtle ground bounce */}
        <Lightformer
          form="rect"
          intensity={isDark ? 0.4 : 0.7}
          color={isDark ? '#2b2b33' : '#f1f1f4'}
          scale={[12, 12, 1]}
          position={[0, -2, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>

      <ContactShadows
        position={[0, 0.002, 0]}
        opacity={isDark ? 0.56 : 0.36}
        scale={contactShadowScale}
        blur={2.4}
        far={3.8}
        frames={1}
        color={isDark ? '#000000' : '#18181b'}
      />
    </>
  );
}
