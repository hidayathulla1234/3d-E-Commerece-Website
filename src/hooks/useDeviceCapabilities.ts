import { useEffect, useState } from 'react';

export type RenderTier = 'high' | 'constrained' | 'fallback';

export interface DeviceCapabilities {
  tier: RenderTier;
  webglSupported: boolean;
  prefersReducedMotion: boolean;
  isLowEnd: boolean;
  dpr: [number, number];
}

function detectReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function detectWebGLProfile(): { supported: boolean; isSoftware: boolean } {
  if (typeof document === 'undefined') {
    return { supported: true, isSoftware: false };
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { powerPreference: 'default' }) ||
      canvas.getContext('webgl', { powerPreference: 'default' });
    if (!gl) {
      return { supported: false, isSoftware: false };
    }

    let isSoftware = false;
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugInfo) {
      const renderer = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '');
      isSoftware = /swiftshader|llvmpipe|software|mesa offscreen/i.test(renderer);
    }

    // Release temporary probe context so we don't consume browser WebGL slots
    const loseExt = gl.getExtension('WEBGL_lose_context');
    loseExt?.loseContext();

    return { supported: true, isSoftware };
  } catch {
    return { supported: false, isSoftware: false };
  }
}

function evaluateCapabilities(prefersReducedMotion: boolean): DeviceCapabilities {
  const { supported: webglSupported, isSoftware } = detectWebGLProfile();

  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }) : null;
  const deviceMemory = nav?.deviceMemory ?? 8;
  const hardwareConcurrency = nav?.hardwareConcurrency ?? 4;

  const isLowEnd = isSoftware || deviceMemory <= 2 || hardwareConcurrency <= 2;

  if (!webglSupported) {
    return {
      tier: 'fallback',
      webglSupported: false,
      prefersReducedMotion,
      isLowEnd: true,
      dpr: [1, 1],
    };
  }

  if (isLowEnd) {
    return {
      tier: 'constrained',
      webglSupported: true,
      prefersReducedMotion,
      isLowEnd: true,
      dpr: [1, 1.25],
    };
  }

  return {
    tier: 'high',
    webglSupported: true,
    prefersReducedMotion,
    isLowEnd: false,
    dpr: [1, 2],
  };
}

export function useDeviceCapabilities(): DeviceCapabilities {
  const [caps, setCaps] = useState<DeviceCapabilities>(() =>
    evaluateCapabilities(detectReducedMotion()),
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setCaps((prev) => ({
        ...prev,
        prefersReducedMotion: event.matches,
      }));
    };

    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  return caps;
}
