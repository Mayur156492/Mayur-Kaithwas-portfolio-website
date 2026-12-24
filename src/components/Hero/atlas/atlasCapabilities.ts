import { getPrefersReducedMotion } from '../../../hooks/useReducedMotion';
import type { AtlasCapabilities } from './atlasTypes';

export const ATLAS_MIN_DESKTOP_WIDTH = 1024;

let cachedWebGL2Support: boolean | null = null;

/**
 * Probes WebGL2 availability once and explicitly releases the temporary probe
 * context via WEBGL_lose_context so no browser WebGL context slot is leaked.
 */
export function supportsWebGL2(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  if (cachedWebGL2Support !== null) {
    return cachedWebGL2Support;
  }

  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2', {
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

export function evaluateAtlasCapabilities(prefersReducedMotionOverride?: boolean): AtlasCapabilities {
  if (typeof window === 'undefined') {
    return {
      viewportWidth: 0,
      viewportHeight: 0,
      pointerIsFine: false,
      prefersReducedMotion: true,
      supportsWebGL2: false,
      eligible: false,
      fallbackReason: 'Non-browser environment',
    };
  }

  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const pointerIsFine =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: fine)').matches
      : false;
  const prefersReducedMotion =
    typeof prefersReducedMotionOverride === 'boolean'
      ? prefersReducedMotionOverride
      : getPrefersReducedMotion();
  const webgl2 = supportsWebGL2();

  let fallbackReason: string | null = null;
  if (prefersReducedMotion) {
    fallbackReason = 'Reduced motion preference active';
  } else if (!webgl2) {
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
    webgl2;

  return {
    viewportWidth,
    viewportHeight,
    pointerIsFine,
    prefersReducedMotion,
    supportsWebGL2: webgl2,
    eligible,
    fallbackReason,
  };
}
