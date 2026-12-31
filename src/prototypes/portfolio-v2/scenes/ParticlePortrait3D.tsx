import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';

export interface ParticlePortrait3DProps {
  src?: string;
  onReady?: () => void;
}

class PortraitErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

const portraitVertex = /* glsl */ `
  attribute vec3 aScatter;
  attribute vec3 aColor;
  attribute vec3 aWarmColor;
  attribute float aSize;
  attribute float aSeed;
  attribute float aMask;

  uniform float uTime;
  uniform float uAssemble;
  uniform vec2 uPointer;
  uniform float uPointerActive;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vGlow;

  void main() {
    // GPU-safe cubic ease-out (zero pow(0.0, x) risk on D3D11/ANGLE)
    float delay = aSeed * 0.22;
    float localT = clamp((uAssemble - delay) / max(0.001, 1.0 - delay), 0.0, 1.0);
    float inv = 1.0 - localT;
    float ease = 1.0 - inv * inv * inv;

    vec3 pos = mix(aScatter, position, ease);

    // Gentle living micro-breathing along Z relief
    float breath = sin(uTime * 1.1 + pos.y * 2.2 + pos.x * 1.4) * 0.012;
    pos.z += breath * ease;

    // Interactive 3D fluid cursor displacement & warm brass rim spotlight
    vec2 toCursor = pos.xy - uPointer;
    float dist = length(toCursor);
    float radius = 0.62;
    float influence = (1.0 - smoothstep(0.0, radius, dist)) * uPointerActive * ease;

    if (influence > 0.001) {
      vec2 dir = dist > 0.0001 ? toCursor / dist : vec2(0.0, 1.0);
      float swirl = sin(uTime * 3.0 + aSeed * 10.0) * 0.22;
      vec2 perp = vec2(-dir.y, dir.x);
      float push = influence * influence;
      pos.xy += (dir * 0.22 + perp * swirl * 0.1) * push;
      pos.z += influence * 0.42;
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Fine architectural point size (1.5px..3.1px CSS px) so eyes, brows, smile & collar stay razor-sharp
    float depthScale = 4.5 / max(1.6, -mvPosition.z);
    gl_PointSize = clamp(aSize * uPixelRatio * depthScale * (1.0 + influence * 0.35), 1.4, 5.2);

    // Blend subtle sculptural chiaroscuro toward warm illuminated likeness under cursor
    vec3 brassRim = vec3(1.18, 0.88, 0.48);
    vec3 lit = mix(aColor, aWarmColor, influence * 0.72);
    vColor = mix(lit, brassRim, influence * 0.26);
    vGlow = influence;
    vAlpha = aMask * smoothstep(0.0, 0.18, localT) * (0.94 + 0.06 * influence);
  }
`;

const portraitFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vGlow;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float r = length(centered);
    if (r > 0.5) discard;

    float disc = 1.0 - smoothstep(0.32, 0.5, r);
    vec3 finalCol = vColor * (1.0 + vGlow * 0.28);

    gl_FragColor = vec4(finalCol, disc * vAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

interface SampledPortraitData {
  positions: Float32Array;
  scatters: Float32Array;
  colors: Float32Array;
  warmColors: Float32Array;
  sizes: Float32Array;
  seeds: Float32Array;
  masks: Float32Array;
  count: number;
}

/**
 * Samples `/portrait.jpg` on an ordered high-resolution grid, cleanly carves out
 * Mayur's head/collar/shoulders bust silhouette from the studio background,
 * computes smooth volumetric 3D relief, and preserves crisp photographic chiaroscuro.
 */
function samplePortraitImage(img: HTMLImageElement): SampledPortraitData {
  const cols = 152;
  const rows = 176;
  const canvas = document.createElement('canvas');
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return {
      positions: new Float32Array(0),
      scatters: new Float32Array(0),
      colors: new Float32Array(0),
      warmColors: new Float32Array(0),
      sizes: new Float32Array(0),
      seeds: new Float32Array(0),
      masks: new Float32Array(0),
      count: 0,
    };
  }

  // Center-crop portrait cleanly around head, white shirt collar, and blazer shoulders
  const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const targetAspect = cols / rows;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (imgAspect > targetAspect) {
    sw = img.naturalHeight * targetAspect;
    sx = (img.naturalWidth - sw) * 0.5;
  } else {
    sh = img.naturalWidth / targetAspect;
    sy = (img.naturalHeight - sh) * 0.14;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);

  const pixels = ctx.getImageData(0, 0, cols, rows).data;

  const posList: number[] = [];
  const scatterList: number[] = [];
  const colList: number[] = [];
  const warmList: number[] = [];
  const sizeList: number[] = [];
  const seedList: number[] = [];
  const maskList: number[] = [];

  let seed = 9187;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Sculptural palette in linear space — deep darks stay dark so eyes/hair/brows carve crisply!
  const shadowInk = new THREE.Color('#13110f');
  const midBronze = new THREE.Color('#9f7c4a');
  const warmStone = new THREE.Color('#ebe2d3');
  const tmpCol = new THREE.Color();
  const tmpWarm = new THREE.Color();

  // Balanced scale so the bust floats cleanly inside the dual orbital framing rings
  const worldW = 2.26;
  const worldH = 2.62;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const idx = (y * cols + x) * 4;
      const r = pixels[idx] / 255;
      const g = pixels[idx + 1] / 255;
      const b = pixels[idx + 2] / 255;

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      const u = (x / (cols - 1)) * 2 - 1;
      const v = 1 - (y / (rows - 1)) * 2;

      // Precise anatomical bust envelope matching portrait.jpg (head + neck/collar + blazer shoulders)
      // Head & hair oval centered at (0, 0.28)
      const headD = Math.hypot((u - 0.01) / 0.43, (v - 0.27) / 0.49);
      // Neck & white collar bridge
      const neckD = Math.hypot(u / 0.28, (v + 0.14) / 0.28);
      // Blazer shoulders & chest tapering cleanly toward bottom
      const shoulderD = Math.hypot(u / 0.86, (v + 0.78) / 0.62);

      const subjectField = Math.min(headD, neckD, shoulderD);

      // Cleanly carve out the bright studio wall outside the bust silhouette!
      // Inside head/neck/shoulders (subjectField < 1.0): keep all subject detail.
      // Outside the head oval in the upper half: hard-cull the studio wall pillars.
      if (subjectField > 1.04) continue;
      // Extra guard for upper-side studio wall sliver between hair and shoulders
      if (v > -0.22 && headD > 0.96 && neckD > 0.96 && lum > 0.26) continue;

      // Smooth feathering around the very edge of the bust and bottom edge
      const bustFeather = 1 - THREE.MathUtils.smoothstep(subjectField, 0.88, 1.04);
      const bottomFeather = THREE.MathUtils.smoothstep(v, -0.98, -0.66);
      const mask = bustFeather * bottomFeather;
      if (mask < 0.04) continue;

      // True photographic contrast curve (preserves dark hair, eyebrows, pupils, and blazer folds!)
      const contrastLum = THREE.MathUtils.clamp((lum - 0.07) / 0.86, 0, 1);
      // Keep deep darks subtly dark instead of lifting them to bright noise
      const shaped = Math.pow(contrastLum, 1.15);

      // Smooth volumetric 3D anatomical bust dome (prevents per-pixel Z-tearing across eyes & smile!)
      const headDome = Math.sqrt(Math.max(0, 1 - Math.min(1, headD * headD))) * 0.56;
      const noseRidge = Math.exp(-(((u - 0.01) / 0.11) ** 2 + ((v - 0.24) / 0.2) ** 2)) * 0.14;
      const chestDome = Math.sqrt(Math.max(0, 1 - Math.min(1, shoulderD * shoulderD))) * 0.34;
      const zRelief = Math.max(headDome + noseRidge, chestDome) + shaped * 0.055 - 0.16;

      const px = u * (worldW * 0.5);
      const py = v * (worldH * 0.5) - 0.04;
      const pz = zRelief;

      posList.push(px, py, pz);

      const angle = rand() * Math.PI * 2;
      const spread = 0.7 + rand() * 1.15;
      scatterList.push(
        px + Math.cos(angle) * spread,
        py + Math.sin(angle) * spread * 0.72,
        pz + (rand() - 0.5) * 1.4,
      );

      // 3-stop architectural chiaroscuro: deep obsidian shadow -> sculpted warm bronze -> crisp ivory
      if (shaped < 0.42) {
        tmpCol.copy(shadowInk).lerp(midBronze, shaped / 0.42);
      } else {
        tmpCol.copy(midBronze).lerp(warmStone, (shaped - 0.42) / 0.58);
      }
      if (headD < 0.92) {
        tmpCol.multiplyScalar(1.16);
      }

      // Natural warm hover tone in linear space
      tmpWarm.setRGB(r, g, b, THREE.SRGBColorSpace);
      tmpWarm.multiplyScalar(1.12);

      colList.push(tmpCol.r, tmpCol.g, tmpCol.b);
      warmList.push(tmpWarm.r, tmpWarm.g, tmpWarm.b);

      // Crisp micro-point sizing: 1.95px in shadows up to 3.05px on facial/collar highlights
      const ptSize = 1.95 + shaped * 1.1;
      sizeList.push(ptSize);
      seedList.push(rand());
      maskList.push(mask);
    }
  }

  return {
    positions: new Float32Array(posList),
    scatters: new Float32Array(scatterList),
    colors: new Float32Array(colList),
    warmColors: new Float32Array(warmList),
    sizes: new Float32Array(sizeList),
    seeds: new Float32Array(seedList),
    masks: new Float32Array(maskList),
    count: posList.length / 3,
  };
}

interface PortraitPointsProps {
  data: SampledPortraitData;
  assembled: boolean;
  dragOrbit: React.MutableRefObject<{ yaw: number; pitch: number }>;
  onReady?: () => void;
}

function PortraitPoints({ data, assembled, dragOrbit, onReady }: PortraitPointsProps) {
  const { gl } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const readySent = useRef(false);

  const pointerTarget = useRef(new THREE.Vector2(99, 99));
  const pointerActiveTarget = useRef(0);
  const smoothYaw = useRef(0);
  const smoothPitch = useRef(0);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
    geo.setAttribute('aScatter', new THREE.BufferAttribute(data.scatters, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(data.colors, 3));
    geo.setAttribute('aWarmColor', new THREE.BufferAttribute(data.warmColors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(data.sizes, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(data.seeds, 1));
    geo.setAttribute('aMask', new THREE.BufferAttribute(data.masks, 1));
    geo.computeBoundingSphere();
    return geo;
  }, [data]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAssemble: { value: 0.72 },
      uPointer: { value: new THREE.Vector2(99, 99) },
      uPointerActive: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
    }),
    [],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();

    if (!readySent.current) {
      readySent.current = true;
      onReady?.();
    }

    uniforms.uTime.value = t;
    uniforms.uPixelRatio.value = gl.getPixelRatio();
    uniforms.uAssemble.value = THREE.MathUtils.damp(
      uniforms.uAssemble.value,
      assembled ? 1 : 0.78,
      6.2,
      delta,
    );
    if (assembled && uniforms.uAssemble.value > 0.992) {
      uniforms.uAssemble.value = 1;
    }
    uniforms.uPointer.value.x = THREE.MathUtils.damp(uniforms.uPointer.value.x, pointerTarget.current.x, 9, delta);
    uniforms.uPointer.value.y = THREE.MathUtils.damp(uniforms.uPointer.value.y, pointerTarget.current.y, 9, delta);
    uniforms.uPointerActive.value = THREE.MathUtils.damp(
      uniforms.uPointerActive.value,
      pointerActiveTarget.current,
      6.5,
      delta,
    );

    smoothYaw.current = THREE.MathUtils.damp(smoothYaw.current, dragOrbit.current.yaw, 5.5, delta);
    smoothPitch.current = THREE.MathUtils.damp(smoothPitch.current, dragOrbit.current.pitch, 5.5, delta);

    if (groupRef.current) {
      groupRef.current.rotation.y = smoothYaw.current + Math.sin(t * 0.45) * 0.065;
      groupRef.current.rotation.x = smoothPitch.current + Math.cos(t * 0.34) * 0.02;
      groupRef.current.position.y = Math.sin(t * 0.7) * 0.025;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Invisible raycast hit plane aligned to the portrait for pinpoint cursor fluid displacement */}
      <mesh
        position={[0, 0, 0.3]}
        onPointerMove={(e) => {
          e.stopPropagation();
          const local = groupRef.current ? groupRef.current.worldToLocal(e.point.clone()) : e.point;
          pointerTarget.current.set(local.x, local.y);
          pointerActiveTarget.current = 1;
        }}
        onPointerOut={() => {
          pointerActiveTarget.current = 0;
        }}
      >
        <planeGeometry args={[2.8, 3.2]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* GPU Volumetric Particle Portrait */}
      <points geometry={geometry} frustumCulled={false}>
        <shaderMaterial
          vertexShader={portraitVertex}
          fragmentShader={portraitFragment}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.NormalBlending}
        />
      </points>

      {/* Precision Igloo-style Orbital Framing Rings Behind the Portrait Bust */}
      <mesh position={[0, 0.04, -0.42]} rotation={[0.14, 0.1, 0]}>
        <ringGeometry args={[1.38, 1.392, 96]} />
        <meshBasicMaterial color="#c49a5d" transparent opacity={0.34} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.04, -0.6]} rotation={[-0.2, -0.16, 0]}>
        <ringGeometry args={[1.54, 1.549, 96]} />
        <meshBasicMaterial color="#ded7c9" transparent opacity={0.14} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function PortraitStaticFallback({ src }: { src: string }) {
  return (
    <img
      src={src}
      alt="Mayur Kaithwas"
      loading="lazy"
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        objectPosition: '50% 25%',
        filter: 'grayscale(1) contrast(1.18) brightness(0.84) sepia(0.22)',
        display: 'block',
      }}
    />
  );
}

export default function ParticlePortrait3D({
  src = '/portrait.jpg',
  onReady,
}: ParticlePortrait3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<SampledPortraitData | null>(null);
  const [visible, setVisible] = useState(true);
  const [assembled, setAssembled] = useState(false);
  const [use3D, setUse3D] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  const dragOrbit = useRef({ yaw: 0, pitch: 0 });
  const dragging = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const schematic = new URLSearchParams(window.location.search).has('schematic');
    const sync = () => setUse3D(!motion.matches && !schematic);
    sync();
    motion.addEventListener('change', sync);
    return () => motion.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!use3D) return;
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      setData(samplePortraitImage(img));
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src, use3D]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 1.35) {
      setAssembled(true);
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        if (entry.isIntersecting) setAssembled(true);
      },
      { rootMargin: '240px', threshold: 0.01 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (!use3D || contextLost) {
    return (
      <div ref={hostRef} style={{ position: 'relative', width: '100%', height: '100%' }}>
        <PortraitStaticFallback src={src} />
      </div>
    );
  }

  return (
    <PortraitErrorBoundary fallback={<PortraitStaticFallback src={src} />}>
      <div
        ref={hostRef}
        role="img"
        aria-label="Interactive 3D particle portrait of Mayur Kaithwas. Move pointer to displace particles or drag to orbit."
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          cursor: 'grab',
          touchAction: 'pan-y',
          background: '#0e0d0c',
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          dragging.current = { active: true, x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (dragging.current.active) {
            const dx = e.clientX - dragging.current.x;
            const dy = e.clientY - dragging.current.y;
            dragging.current.x = e.clientX;
            dragging.current.y = e.clientY;
            dragOrbit.current.yaw = THREE.MathUtils.clamp(dragOrbit.current.yaw + dx * 0.0085, -0.78, 0.78);
            dragOrbit.current.pitch = THREE.MathUtils.clamp(dragOrbit.current.pitch + dy * 0.006, -0.35, 0.35);
          } else {
            const bounds = e.currentTarget.getBoundingClientRect();
            if (!bounds.width || !bounds.height) return;
            const nx = ((e.clientX - bounds.left) / bounds.width) * 2 - 1;
            const ny = 1 - ((e.clientY - bounds.top) / bounds.height) * 2;
            dragOrbit.current.yaw = nx * 0.22;
            dragOrbit.current.pitch = -ny * 0.12;
          }
        }}
        onPointerUp={() => {
          dragging.current.active = false;
        }}
        onPointerLeave={() => {
          dragging.current.active = false;
          dragOrbit.current.yaw = 0;
          dragOrbit.current.pitch = 0;
        }}
      >
        {data && (
          <Canvas
            frameloop={visible ? 'always' : 'never'}
            dpr={[1, 1.75]}
            camera={{ position: [0, 0.04, 4.5], fov: 37, near: 0.1, far: 25 }}
            gl={{
              antialias: true,
              alpha: false,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.06,
            }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setContextLost(true);
              });
            }}
          >
            <color attach="background" args={['#0e0d0c']} />

            <Suspense fallback={null}>
              <PortraitPoints
                data={data}
                assembled={assembled}
                dragOrbit={dragOrbit}
                onReady={onReady}
              />
            </Suspense>

            <EffectComposer multisampling={0}>
              <Bloom mipmapBlur luminanceThreshold={1.08} luminanceSmoothing={0.28} intensity={0.38} />
              <Noise opacity={0.018} />
              <Vignette eskil={false} offset={0.28} darkness={0.4} />
            </EffectComposer>
          </Canvas>
        )}
      </div>
    </PortraitErrorBoundary>
  );
}
