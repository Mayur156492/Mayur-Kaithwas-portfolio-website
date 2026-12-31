import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

export interface PbrTextureSet {
  brassRoughness: THREE.Texture;
  basaltBump: THREE.Texture;
  frostedRoughness: THREE.Texture;
}

function configureTexture(texture: THREE.Texture, repeatX: number, repeatY: number) {
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Loads the portfolio's shared PBR micro-surface maps (brushed brass roughness,
 * honed basalt bump, and sandblasted frosted glass roughness) with proper
 * non-color linear wrapping and cleanup.
 */
export function usePbrTextures(repeat: [number, number] = [2, 2]): PbrTextureSet {
  const [rx, ry] = repeat;

  const textures = useMemo<PbrTextureSet>(() => {
    const loader = new THREE.TextureLoader();
    const brassRoughness = configureTexture(
      loader.load('/textures/brushed-brass-roughness.jpg'),
      rx,
      ry,
    );
    const basaltBump = configureTexture(
      loader.load('/textures/basalt-bump.jpg'),
      rx * 1.4,
      ry * 1.4,
    );
    const frostedRoughness = configureTexture(
      loader.load('/textures/frosted-glass-roughness.jpg'),
      rx,
      ry,
    );
    return { brassRoughness, basaltBump, frostedRoughness };
  }, [rx, ry]);

  useEffect(() => {
    return () => {
      textures.brassRoughness.dispose();
      textures.basaltBump.dispose();
      textures.frostedRoughness.dispose();
    };
  }, [textures]);

  return textures;
}
