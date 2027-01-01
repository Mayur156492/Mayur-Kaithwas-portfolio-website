import * as THREE from 'three';

export interface MonolithMaterialMaps {
  basaltColor: THREE.CanvasTexture;
  basaltNormal: THREE.CanvasTexture;
  basaltRoughness: THREE.CanvasTexture;
  brassColor: THREE.CanvasTexture;
  brassNormal: THREE.CanvasTexture;
  brassRoughness: THREE.CanvasTexture;
  glassNormal: THREE.CanvasTexture;
  glassRoughness: THREE.CanvasTexture;
}

const SIZE = 512;

/** Fast deterministic hash in [0, 1] for repeatable tileable noise */
function hash2(x: number, y: number, period: number, seed: number): number {
  const px = ((x % period) + period) % period;
  const py = ((y % period) + period) % period;
  let h = (px * 374761393 + py * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function tileValueNoise(u: number, v: number, period: number, seed: number): number {
  const fx = u * period;
  const fy = v * period;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);

  const n00 = hash2(x0, y0, period, seed);
  const n10 = hash2(x0 + 1, y0, period, seed);
  const n01 = hash2(x0, y0 + 1, period, seed);
  const n11 = hash2(x0 + 1, y0 + 1, period, seed);

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function tileFbm(
  u: number,
  v: number,
  basePeriod: number,
  octaves: number,
  seed: number,
): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;
  for (let i = 0; i < octaves; i++) {
    sum += tileValueNoise(u, v, period, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.52;
    period *= 2;
  }
  return sum / norm;
}

function makeCanvasTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Computes a seamless tangent-space RGB normal map via 3x3 Sobel filter
 * over a wrapping Float32Array heightfield.
 */
function buildNormalCanvas(height: Float32Array, size: number, strength: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * size + x) * 4;
      d[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

function generateBasaltSet() {
  const height = new Float32Array(SIZE * SIZE);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = SIZE;
  colorCanvas.height = SIZE;
  const colorCtx = colorCanvas.getContext('2d')!;
  const colorImg = colorCtx.createImageData(SIZE, SIZE);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = SIZE;
  roughCanvas.height = SIZE;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(SIZE, SIZE);

  for (let y = 0; y < SIZE; y++) {
    const v = y / SIZE;
    for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE;

      // Broad geological undulation + fine crystalline volcanic grain
      const macro = tileFbm(u, v, 6, 4, 101);
      const grain = tileFbm(u, v, 32, 3, 211);
      // Subtle horizontal sedimentary strata bands warped by macro noise
      const warpV = v + (macro - 0.5) * 0.14;
      const strata = 0.5 + 0.5 * Math.sin(warpV * Math.PI * 2 * 7 + macro * 2.2);
      // Volcanic micro-pitting (crisp porous vesicles characteristic of real fractured basalt)
      const poreRaw = tileValueNoise(u, v, 64, 307);
      const finePore = tileValueNoise(u, v, 128, 353);
      const pore =
        (poreRaw < 0.17 ? (0.17 - poreRaw) / 0.17 : 0) * 0.78 +
        (finePore < 0.12 ? (0.12 - finePore) / 0.12 : 0) * 0.36;

      const h = THREE.MathUtils.clamp(
        macro * 0.48 + grain * 0.36 + strata * 0.16 - pore * 0.38,
        0,
        1,
      );
      height[y * SIZE + x] = h;

      // Honed charcoal-basalt albedo with mineral grain, warm strata veins & deep dark pores
      const base = 32 + h * 36 - pore * 18;
      const warmTint = strata * 4.5;
      const idx = (y * SIZE + x) * 4;
      colorImg.data[idx] = Math.round(THREE.MathUtils.clamp(base + warmTint + 2, 12, 78));
      colorImg.data[idx + 1] = Math.round(THREE.MathUtils.clamp(base + warmTint * 0.65, 11, 73));
      colorImg.data[idx + 2] = Math.round(THREE.MathUtils.clamp(base - 2.0, 10, 66));
      colorImg.data[idx + 3] = 255;

      // Dry matte volcanic basalt roughness strictly in [0.78, 0.97] -> never glossy/plastic!
      const roughVal = THREE.MathUtils.clamp(0.79 + (1 - h) * 0.14 + pore * 0.08, 0.78, 0.98);
      const rByte = Math.round(roughVal * 255);
      roughImg.data[idx] = rByte;
      roughImg.data[idx + 1] = rByte;
      roughImg.data[idx + 2] = rByte;
      roughImg.data[idx + 3] = 255;
    }
  }

  colorCtx.putImageData(colorImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  const normalCanvas = buildNormalCanvas(height, SIZE, 3.6);

  return {
    basaltColor: makeCanvasTexture(colorCanvas, 1.4, 1.4, true),
    basaltNormal: makeCanvasTexture(normalCanvas, 1.4, 1.4, false),
    basaltRoughness: makeCanvasTexture(roughCanvas, 1.4, 1.4, false),
  };
}

function generateBrassSet() {
  const height = new Float32Array(SIZE * SIZE);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = SIZE;
  colorCanvas.height = SIZE;
  const colorCtx = colorCanvas.getContext('2d')!;
  const colorImg = colorCtx.createImageData(SIZE, SIZE);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = SIZE;
  roughCanvas.height = SIZE;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(SIZE, SIZE);

  for (let y = 0; y < SIZE; y++) {
    const v = y / SIZE;
    // Fine horizontal anisotropic brush striations
    const rowStreak = tileValueNoise(0.25, v, 128, 419);
    const fineStreak = tileValueNoise(0.75, v, 256, 521);

    for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE;
      // Gently elongated horizontal brush grain + subtle oxidized patina clouds
      const streak = tileValueNoise(u, v * 16, 8, 613) * 0.45 + rowStreak * 0.35 + fineStreak * 0.2;
      const patina = tileFbm(u, v, 6, 3, 733);

      const h = THREE.MathUtils.clamp(streak * 0.72 + patina * 0.28, 0, 1);
      height[y * SIZE + x] = h;

      // Satin antique brushed brass (#ab8248 .. #d3aa6c)
      const lift = (h - 0.5) * 26 + (patina - 0.5) * 18;
      const idx = (y * SIZE + x) * 4;
      colorImg.data[idx] = Math.round(THREE.MathUtils.clamp(192 + lift, 152, 222));
      colorImg.data[idx + 1] = Math.round(THREE.MathUtils.clamp(150 + lift * 0.84, 114, 182));
      colorImg.data[idx + 2] = Math.round(THREE.MathUtils.clamp(92 + lift * 0.62, 64, 122));
      colorImg.data[idx + 3] = 255;

      // Satin brushed roughness in [0.34, 0.58] -> warm architectural gleam, never chrome-mirror
      const roughVal = THREE.MathUtils.clamp(0.36 + (1 - streak) * 0.16 + patina * 0.08, 0.34, 0.60);
      const rByte = Math.round(roughVal * 255);
      roughImg.data[idx] = rByte;
      roughImg.data[idx + 1] = rByte;
      roughImg.data[idx + 2] = rByte;
      roughImg.data[idx + 3] = 255;
    }
  }

  colorCtx.putImageData(colorImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  const normalCanvas = buildNormalCanvas(height, SIZE, 1.05);

  return {
    brassColor: makeCanvasTexture(colorCanvas, 1.2, 1.2, true),
    brassNormal: makeCanvasTexture(normalCanvas, 1.2, 1.2, false),
    brassRoughness: makeCanvasTexture(roughCanvas, 1.2, 1.2, false),
  };
}

function generateGlassSet() {
  const height = new Float32Array(SIZE * SIZE);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = SIZE;
  roughCanvas.height = SIZE;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(SIZE, SIZE);

  for (let y = 0; y < SIZE; y++) {
    const v = y / SIZE;
    for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE;
      // Sandblasted frosted quartz micro-etch
      const frost = tileFbm(u, v, 24, 3, 829);
      const micro = tileValueNoise(u, v, 128, 941);
      const h = frost * 0.65 + micro * 0.35;
      height[y * SIZE + x] = h;

      // Soft frosted-quartz roughness in [0.16, 0.30] so refraction & subtle glass sheen read cleanly
      const roughVal = THREE.MathUtils.clamp(0.17 + (1 - h) * 0.13, 0.16, 0.31);
      const rByte = Math.round(roughVal * 255);
      const idx = (y * SIZE + x) * 4;
      roughImg.data[idx] = rByte;
      roughImg.data[idx + 1] = rByte;
      roughImg.data[idx + 2] = rByte;
      roughImg.data[idx + 3] = 255;
    }
  }

  roughCtx.putImageData(roughImg, 0, 0);
  const normalCanvas = buildNormalCanvas(height, SIZE, 0.55);

  return {
    glassNormal: makeCanvasTexture(normalCanvas, 1.5, 1.5, false),
    glassRoughness: makeCanvasTexture(roughCanvas, 1.5, 1.5, false),
  };
}

let cachedMaps: MonolithMaterialMaps | null = null;

/**
 * Lazily synthesizes and caches the monolith's high-contrast procedural PBR
 * normal, roughness, and albedo texture sets once per session.
 */
export function getMonolithMaterialMaps(): MonolithMaterialMaps {
  if (cachedMaps) return cachedMaps;
  cachedMaps = {
    ...generateBasaltSet(),
    ...generateBrassSet(),
    ...generateGlassSet(),
  };
  return cachedMaps;
}
