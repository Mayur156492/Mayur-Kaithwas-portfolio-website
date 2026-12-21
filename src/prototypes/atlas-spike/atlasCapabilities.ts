import type { AtlasCapabilities } from './atlasTypes';

export const ATLAS_MIN_DESKTOP_WIDTH = 1024;

let cachedWebGL2Support: boolean | null = null;

/**
 * Probes WebGL2 availability once and releases the temporary probe context
 * immediately so it never consumes a persistent browser WebGL context slot.
 */
export function supportsWebGL2(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  if (cachedWebGL2Support !== null) {
    return cachedWebGL2Support;
  }

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      powerPreference: 'default',
    });
    if (!gl) {
      cachedWebGL2Support = false;
      return false;
    }
    const loseExt = gl.getExtension('WEBGL_lose_context');
    loseExt?.loseContext();
    cachedWebGL2Support = true;
    return true;
  } catch {
    cachedWebGL2Support = false;
    return false;
  }
}

export function evaluateAtlasCapabilities(options?: {
  forceWebGLUnavailable?: boolean;
}): AtlasCapabilities {
  if (typeof window === 'undefined') {
    return {
      viewportWidth: 0,
      viewportHeight: 0,
      pointerIsFine: false,
      prefersReducedMotion: true,
      supportsWebGL2: false,
      isDocumentVisible: false,
      eligible: false,
      fallbackReason: 'Non-browser environment',
    };
  }

  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const pointerIsFine = window.matchMedia('(pointer: fine)').matches;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const webgl2Available = options?.forceWebGLUnavailable ? false : supportsWebGL2();
  const isDocumentVisible = document.visibilityState === 'visible';

  let fallbackReason: string | null = null;
  if (prefersReducedMotion) {
    fallbackReason = 'Reduced motion preference active';
  } else if (!webgl2Available) {
    fallbackReason = 'WebGL2 unavailable';
  } else if (viewportWidth < ATLAS_MIN_DESKTOP_WIDTH) {
    fallbackReason = `Viewport ${viewportWidth}px below ${ATLAS_MIN_DESKTOP_WIDTH}px desktop threshold`;
  } else if (!pointerIsFine) {
    fallbackReason = 'Coarse pointer device detected';
  }

  const eligible =
    viewportWidth >= ATLAS_MIN_DESKTOP_WIDTH &&
    pointerIsFine &&
    !prefersReducedMotion &&
    webgl2Available;

  return {
    viewportWidth,
    viewportHeight,
    pointerIsFine,
    prefersReducedMotion,
    supportsWebGL2: webgl2Available,
    isDocumentVisible,
    eligible,
    fallbackReason,
  };
}
