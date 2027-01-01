import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { palette } from '../palette';
import { scrollStore } from '../scrollStore';
import { soundEngine } from '../audio/soundEngine';

export const EXTERIOR_GLB_URL = '/models/obsidian_tower_exterior.glb';
export const INTERIOR_GLB_URL = '/models/obsidian_tower_interior.glb';

useGLTF.preload(EXTERIOR_GLB_URL);
useGLTF.preload(INTERIOR_GLB_URL);

/** Scroll threshold (in viewport heights) at the climax of the dedicated Crown-Dive runway */
export const CROWN_DIVE_THRESHOLD_VH = 1.06;

/**
 * Computes normalized interior descent progress [0..1] once below the Crown Dive threshold.
 */
export function computeTowerPhase(scrollY: number, progress: number) {
  const vh = Math.max(620, typeof window !== 'undefined' ? window.innerHeight : 900);
  const scrollVh = scrollY / vh;
  const inside = scrollVh >= CROWN_DIVE_THRESHOLD_VH;
  // Exterior dive curve 0..1 across the full Hero + Crown-Dive runway
  const diveT = THREE.MathUtils.clamp(scrollVh / CROWN_DIVE_THRESHOLD_VH, 0, 1);
  // Atmospheric fog threshold pulse peaking right as the camera plunges through the brass Crown Oculus
  const thresholdPulse = Math.exp(-Math.pow((scrollVh - CROWN_DIVE_THRESHOLD_VH) / 0.14, 2));
  // Interior progress remapped cleanly from threshold -> bottom of document
  const thresholdProgress = Math.min(
    0.26,
    (CROWN_DIVE_THRESHOLD_VH * vh) /
      Math.max(1, typeof document !== 'undefined' ? document.documentElement.scrollHeight - vh : 6500),
  );
  const interiorT = THREE.MathUtils.clamp(
    (progress - thresholdProgress) / Math.max(0.01, 1 - thresholdProgress),
    0,
    1,
  );
  return { scrollVh, inside, diveT, thresholdPulse, interiorT };
}

/**
 * Lightweight custom GLSL drifting volcanic ground mist sheets hugging the mountain
 * slopes and stepped Tower plinth (Igloo-style cold terrain atmosphere at ~2-3 draws).
 */
function VolcanicGroundMist({ lightweight = false }: { lightweight?: boolean }) {
  const matRefs = useRef<Array<THREE.ShaderMaterial | null>>([]);

  const layers = useMemo(
    () =>
      lightweight
        ? [
            { y: -0.35, size: 34, speed: 0.045, opacity: 0.22, tint: '#7a7266', seed: 1.2 },
            { y: 0.45, size: 30, speed: -0.032, opacity: 0.14, tint: '#b69058', seed: 4.7 },
          ]
        : [
            { y: -0.55, size: 38, speed: 0.048, opacity: 0.26, tint: '#6f695f', seed: 1.2 },
            { y: 0.15, size: 33, speed: -0.036, opacity: 0.18, tint: '#948977', seed: 3.9 },
            { y: 0.85, size: 28, speed: 0.026, opacity: 0.12, tint: '#c49a5d', seed: 7.4 },
          ],
    [lightweight],
  );

  const uniformsList = useMemo(
    () =>
      layers.map((layer) => ({
        uTime: { value: 0 },
        uSpeed: { value: layer.speed },
        uOpacity: { value: layer.opacity },
        uColor: { value: new THREE.Color(layer.tint) },
        uSeed: { value: layer.seed },
      })),
    [layers],
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    for (let i = 0; i < matRefs.current.length; i++) {
      const m = matRefs.current[i];
      if (m) m.uniforms.uTime.value = t;
    }
  });

  return (
    <group>
      {layers.map((layer, idx) => (
        <mesh
          key={idx}
          position={[0, layer.y, 1.2]}
          rotation={[-Math.PI / 2, 0, idx * 0.4]}
          renderOrder={1}
        >
          <planeGeometry args={[layer.size, layer.size, 1, 1]} />
          <shaderMaterial
            ref={(el) => {
              matRefs.current[idx] = el;
            }}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            uniforms={uniformsList[idx]}
            vertexShader={`
              varying vec2 vUv;
              void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `}
            fragmentShader={`
              uniform float uTime;
              uniform float uSpeed;
              uniform float uOpacity;
              uniform vec3 uColor;
              uniform float uSeed;
              varying vec2 vUv;

              float hash(vec2 p) {
                return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
              }

              float vnoise(vec2 p) {
                vec2 i = floor(p);
                vec2 f = fract(p);
                vec2 u = f * f * (3.0 - 2.0 * f);
                return mix(
                  mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
                  mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
                  u.y
                );
              }

              float fbm(vec2 p) {
                float v = 0.0;
                float a = 0.55;
                for (int i = 0; i < 3; i++) {
                  v += a * vnoise(p);
                  p = p * 2.08 + vec2(13.4, 7.1);
                  a *= 0.5;
                }
                return v;
              }

              void main() {
                vec2 centered = vUv - 0.5;
                float dist = length(centered);
                // Fade cleanly at outer horizon and gently clear right around the tower core
                float outerMask = smoothstep(0.50, 0.16, dist);
                float innerClear = smoothstep(0.04, 0.15, dist);
                vec2 windUv = vUv * 4.2 + vec2(uTime * uSpeed, uTime * uSpeed * 0.42) + vec2(uSeed);
                float wisp1 = fbm(windUv);
                float wisp2 = fbm(windUv * 1.85 - vec2(uTime * uSpeed * 0.7, 0.0));
                float density = smoothstep(0.32, 0.78, wisp1 * 0.65 + wisp2 * 0.45);
                float alpha = density * outerMask * (0.45 + 0.55 * innerClear) * uOpacity;
                gl_FragColor = vec4(uColor, alpha);
              }
            `}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Custom soft-Fresnel additive GLSL volumetric light shaft (zero shadows/FBO cost).
 * Used for both the Crown Oculus skylight beam (#about) and Ground Exit doorway glow (#contact).
 */
function VolumetricBeam({
  position,
  rotation = [0, 0, 0],
  topRadius,
  bottomRadius,
  height,
  color = '#e6b76c',
  opacity = 0.16,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  topRadius: number;
  bottomRadius: number;
  height: number;
  color?: string;
  opacity?: number;
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
    }),
    [color, opacity],
  );

  useFrame(({ clock }) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = clock.getElapsedTime();
    }
  });

  return (
    <mesh position={position} rotation={rotation} renderOrder={2}>
      <cylinderGeometry args={[topRadius, bottomRadius, height, 32, 1, true]} />
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
        uniforms={uniforms}
        vertexShader={`
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            vUv = uv;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalize(normalMatrix * normal);
            vViewDir = normalize(-mvPosition.xyz);
            gl_Position = projectionMatrix * mvPosition;
          }
        `}
        fragmentShader={`
          uniform vec3 uColor;
          uniform float uOpacity;
          uniform float uTime;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            float fresnel = pow(abs(dot(vNormal, vViewDir)), 1.75);
            float verticalFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
            float drift = 0.86 + 0.14 * sin(vUv.x * 18.84 + uTime * 0.45) * cos(vUv.y * 6.0 - uTime * 0.3);
            float alpha = fresnel * verticalFade * drift * uOpacity;
            gl_FragColor = vec4(uColor, alpha);
          }
        `}
      />
    </mesh>
  );
}

/**
 * Drifting volcanic ash & warm mineral dust particles spanning the Exterior mountain
 * air and the Interior vertical shaft (single lightweight InstancedMesh).
 */
function VolcanicAtmosphereParticles({ count = 420 }: { count?: number }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    const items: Array<{
      x: number;
      y: number;
      z: number;
      scale: number;
      speed: number;
      drift: number;
      phase: number;
      isBrass: boolean;
    }> = [];
    let seed = 6421;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < count; i++) {
      const interiorParticle = i >= Math.floor(count * 0.55);
      if (!interiorParticle) {
        // Exterior volcanic terrain wind motes around the Tower
        const r = 2.6 + rand() * 14.5;
        const ang = rand() * Math.PI * 2;
        items.push({
          x: Math.cos(ang) * r,
          y: -0.6 + rand() * 11.5,
          z: Math.sin(ang) * r,
          scale: 0.012 + rand() * 0.026,
          speed: 0.22 + rand() * 0.45,
          drift: 0.35 + rand() * 0.55,
          phase: rand() * Math.PI * 2,
          isBrass: rand() < 0.26,
        });
      } else {
        // Interior cathedral shaft slow-falling illuminated dust motes (y = -21..0)
        const r = 0.4 + rand() * 3.8;
        const ang = rand() * Math.PI * 2;
        items.push({
          x: Math.cos(ang) * r,
          y: -21.5 + rand() * 21.5,
          z: Math.sin(ang) * r,
          scale: 0.008 + rand() * 0.016,
          speed: 0.14 + rand() * 0.26,
          drift: 0.15 + rand() * 0.25,
          phase: rand() * Math.PI * 2,
          isBrass: rand() < 0.42,
        });
      }
    }
    return items;
  }, [count]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const ash = new THREE.Color('#cfc7b8');
    const brass = new THREE.Color(palette.brass);
    for (let i = 0; i < count; i++) {
      mesh.setColorAt(i, particles[i].isBrass ? brass : ash);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [particles, count]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = clock.getElapsedTime();
    const vel = scrollStore.smoothVelocity * 0.45;
    const splitIdx = Math.floor(count * 0.55);

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      if (i < splitIdx) {
        const y = ((p.y + t * p.speed * 0.22 + 1.0) % 12.0) - 1.0;
        const x = p.x + Math.sin(t * p.drift + p.phase) * 0.45;
        const z = p.z + Math.cos(t * p.drift * 0.7 + p.phase) * 0.35;
        dummy.position.set(x, y, z);
      } else {
        const y = -(((-p.y + t * p.speed * 0.24 - vel * 0.6) % 21.5 + 21.5) % 21.5);
        const x = p.x + Math.sin(t * p.drift + p.phase) * 0.18;
        const z = p.z + Math.cos(t * p.drift + p.phase) * 0.18;
        dummy.position.set(x, y, z);
      }
      const twinkle = 0.72 + 0.28 * Math.sin(t * 1.5 + p.phase);
      dummy.scale.setScalar(p.scale * twinkle);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial transparent opacity={0.48} depthWrite={false} toneMapped={false} />
    </instancedMesh>
  );
}

/**
 * Unified Obsidian Monolith Tower Stage:
 * - Exterior: Cycles OptiX 2K-baked Brutalist Basalt & Brass Tower rising from volcanic mountains
 * - Interior: Cycles OptiX 2K-baked 22m Brutalist Cathedral Shaft with Crown Oculus skylight,
 *   gallery mezzanine ledges, and illuminated Ground Exit Archway.
 */
export function ObsidianTower({ lightweight = false }: { lightweight?: boolean }) {
  const exteriorGltf = useGLTF(EXTERIOR_GLB_URL);
  const interiorGltf = useGLTF(INTERIOR_GLB_URL);

  const exteriorRef = useRef<THREE.Group>(null);
  const interiorRef = useRef<THREE.Group>(null);
  const crownLightRef = useRef<THREE.PointLight>(null);
  const exitLightRef = useRef<THREE.PointLight>(null);
  const elevatorLightRef = useRef<THREE.PointLight>(null);

  // Calibrate baked Cycles PBR materials for rich matte volcanic stone + crisp AO + warm brass
  useEffect(() => {
    const tune = (root: THREE.Object3D, aoIntensity: number) => {
      root.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const mat of mats) {
          if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
          const lower = mat.name.toLowerCase();
          if (lower.includes('brass')) {
            mat.envMapIntensity = 1.35;
            mat.roughness = 0.34;
            mat.metalness = 0.9;
          } else if (lower.includes('glow')) {
            mat.emissive = new THREE.Color('#e6a850');
            mat.emissiveIntensity = 1.95;
            mat.toneMapped = false;
          } else {
            // Baked volcanic basalt masonry & mountain terrain
            mat.aoMapIntensity = aoIntensity;
            mat.envMapIntensity = 0.52;
            mat.normalScale.set(1.3, 1.3);
            mat.roughness = 1.0;
          }
          mat.needsUpdate = true;
        }
      });
    };
    tune(exteriorGltf.scene, 1.25);
    tune(interiorGltf.scene, 1.15);
  }, [exteriorGltf.scene, interiorGltf.scene]);

  useFrame(({ camera, clock, scene }) => {
    const t = clock.getElapsedTime();
    const { inside, thresholdPulse } = computeTowerPhase(scrollStore.scrollY, scrollStore.progress);

    soundEngine.setTowerZone(inside ? 'interior' : 'exterior');

    if (exteriorRef.current) {
      exteriorRef.current.visible = !inside;
    }
    if (interiorRef.current) {
      interiorRef.current.visible = inside;
    }

    // Dynamic atmospheric fog spike right at the Crown Oculus doorway for a seamless dive handoff!
    if (scene.fog instanceof THREE.FogExp2) {
      const baseFog = inside ? 0.044 : 0.038;
      scene.fog.density = baseFog + thresholdPulse * 0.16;
    }

    // Gentle living shimmer on crown beacon & ground exit threshold lights
    const breathe = Math.sin(t * 1.25) * 0.12;
    if (crownLightRef.current) {
      crownLightRef.current.intensity = 14.0 + breathe * 2.5;
    }
    if (exitLightRef.current) {
      exitLightRef.current.intensity = 28.0 + Math.sin(t * 1.1) * 2.5;
    }
    // Subtle roving warm fill following camera elevation inside the 22m shaft so fluted stone pillars always read crisply
    if (elevatorLightRef.current && inside) {
      elevatorLightRef.current.position.set(1.4, camera.position.y + 1.2, 1.6);
    }
  });

  return (
    <group>
      {/* EXTERIOR: Brutalist Basalt Monolith Tower + Volcanic Mountain Terrain */}
      <group ref={exteriorRef} position={[0, 0, 0]}>
        <primitive object={exteriorGltf.scene} />

        {/* Warm Golden Beacon Radiating Out of the Open Crown Oculus */}
        <pointLight
          ref={crownLightRef}
          position={[0, 7.25, 0]}
          color="#f0b65c"
          intensity={14}
          distance={14}
          decay={1.6}
        />

        {/* Subtle Upward Volumetric Crown Skylight Plume */}
        <VolumetricBeam
          position={[0, 9.6, 0]}
          topRadius={2.35}
          bottomRadius={0.98}
          height={5.2}
          color="#e5b366"
          opacity={0.12}
        />

        {/* Drifting Low-Lying Volcanic Mountain Ground Mist */}
        <VolcanicGroundMist lightweight={lightweight} />

        {/* Distant Dark Volcanic Horizon Floor Extension (blends cleanly into obsidian fog) */}
        <mesh position={[0, -1.7, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[75, 48]} />
          <meshBasicMaterial color="#0c0c0b" />
        </mesh>
      </group>

      {/* INTERIOR: 22m Brutalist Cathedral Shaft + Crown Oculus + Ground Exit Vault */}
      <group ref={interiorRef} visible={false} position={[0, 0, 0]}>
        <primitive object={interiorGltf.scene} />

        {/* Top Crown Oculus Warm Skylight Pouring Into Floor 03 (#about) */}
        <pointLight
          position={[0, 0.2, 0]}
          color="#f7e2c1"
          intensity={34}
          distance={19}
          decay={1.45}
        />
        <VolumetricBeam
          position={[0, -3.4, -0.2]}
          rotation={[0.06, 0, 0]}
          topRadius={1.68}
          bottomRadius={3.55}
          height={8.2}
          color="#f0d5a4"
          opacity={0.22}
        />

        {/* Gentle Roving Architectural Fill Following Camera Elevation Inside Shaft */}
        <pointLight
          ref={elevatorLightRef}
          position={[1.4, -4.0, 1.6]}
          color="#e2c9a6"
          intensity={14}
          distance={16}
          decay={1.65}
        />

        {/* Ground Floor Exit Vault — Warm Horizon Glow Spilling Out of the Brass Doorway (#contact) */}
        <pointLight
          ref={exitLightRef}
          position={[0, -19.6, -4.1]}
          color="#f5be66"
          intensity={28}
          distance={18}
          decay={1.45}
        />
        <VolumetricBeam
          position={[0, -19.75, -2.4]}
          rotation={[Math.PI / 2, 0, 0]}
          topRadius={2.35}
          bottomRadius={1.0}
          height={4.8}
          color="#f4c271"
          opacity={0.24}
        />
      </group>

      {/* Atmospheric Volcanic Ash & Illuminated Shaft Dust Motes */}
      <VolcanicAtmosphereParticles count={lightweight ? 180 : 420} />
    </group>
  );
}
