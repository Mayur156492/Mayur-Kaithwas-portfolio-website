import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

export interface PbrTextureSet {
  brassRoughness: THREE.Texture;
  basaltBump: THREE.Texture;
  frostedRoughness: THREE.Texture;
}

const PBR_URLS = {
  brass: '/textures/brushed-brass-roughness.jpg',
  basalt: '/textures/basalt-bump.jpg',
  frosted: '/textures/frosted-glass-roughness.jpg',
} as const;

type CachedEntry = {
  image: HTMLImageElement;
  loaded: boolean;
  listeners: Set<() => void>;
};

const imageCache = new Map<string, CachedEntry>();

function getCachedImage(url: string): CachedEntry {
  const existing = imageCache.get(url);
  if (existing) return existing;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  const entry: CachedEntry = { image: img, loaded: false, listeners: new Set() };
  img.onload = () => {
    entry.loaded = true;
    entry.listeners.forEach((fn) => fn());
    entry.listeners.clear();
  };
  img.src = url;
  imageCache.set(url, entry);
  return entry;
}

/**
 * Eagerly decodes the 3 shared 512px PBR maps into RAM once so every 3D card
 * binds textures synchronously on frame 0 with zero network or decode latency.
 */
export function preloadPbrTextures() {
  getCachedImage(PBR_URLS.brass);
  getCachedImage(PBR_URLS.basalt);
  getCachedImage(PBR_URLS.frosted);
}

function createTextureFromCache(url: string, repeatX: number, repeatY: number): {
  texture: THREE.Texture;
  unsubscribe: () => void;
} {
  const entry = getCachedImage(url);
  const texture = new THREE.Texture(entry.image);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = 4;

  let unsubscribe = () => {};
  if (entry.loaded) {
    texture.needsUpdate = true;
  } else {
    const onLoad = () => {
      texture.needsUpdate = true;
    };
    entry.listeners.add(onLoad);
    unsubscribe = () => entry.listeners.delete(onLoad);
  }

  return { texture, unsubscribe };
}

/**
 * Loads the portfolio's shared PBR micro-surface maps (brushed brass roughness,
 * honed basalt bump, and sandblasted frosted glass roughness) from a shared
 * in-memory image cache with proper non-color linear wrapping and cleanup.
 */
export function usePbrTextures(repeat: [number, number] = [2, 2]): PbrTextureSet {
  const [rx, ry] = repeat;

  const bundle = useMemo(() => {
    const brass = createTextureFromCache(PBR_URLS.brass, rx, ry);
    const basalt = createTextureFromCache(PBR_URLS.basalt, rx * 1.4, ry * 1.4);
    const frosted = createTextureFromCache(PBR_URLS.frosted, rx, ry);
    return {
      textures: {
        brassRoughness: brass.texture,
        basaltBump: basalt.texture,
        frostedRoughness: frosted.texture,
      },
      cleanup: () => {
        brass.unsubscribe();
        basalt.unsubscribe();
        frosted.unsubscribe();
        brass.texture.dispose();
        basalt.texture.dispose();
        frosted.texture.dispose();
      },
    };
  }, [rx, ry]);

  useEffect(() => bundle.cleanup, [bundle]);

  return bundle.textures;
}
