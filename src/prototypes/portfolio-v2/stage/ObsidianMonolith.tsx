import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { palette } from '../palette';
import { scrollStore } from '../scrollStore';
import { usePbrTextures } from './usePbrTextures';

interface StratumSpec {
  id: string;
  kind: 'obsidian' | 'glass' | 'brass';
  width: number;
  height: number;
  depth: number;
  baseY: number;
  twist: number;
  explodeFactor: number;
}

const STRATA: StratumSpec[] = [
  { id: 'base', kind: 'obsidian', width: 2.35, height: 0.34, depth: 2.35, baseY: -1.48, twist: 0.08, explodeFactor: -1.55 },
  { id: 'glass-low', kind: 'glass', width: 2.72, height: 0.14, depth: 2.72, baseY: -0.96, twist: -0.14, explodeFactor: -0.95 },
  { id: 'brass-low', kind: 'brass', width: 1.88, height: 0.09, depth: 1.88, baseY: -0.58, twist: 0.24, explodeFactor: -0.55 },
  { id: 'core-mid', kind: 'obsidian', width: 2.15, height: 0.44, depth: 2.15, baseY: 0.0, twist: 0.0, explodeFactor: 0.0 },
  { id: 'glass-mid', kind: 'glass', width: 2.86, height: 0.15, depth: 2.86, baseY: 0.62, twist: 0.18, explodeFactor: 0.68 },
  { id: 'brass-high', kind: 'brass', width: 1.72, height: 0.08, depth: 1.72, baseY: 1.02, twist: -0.22, explodeFactor: 1.1 },
  { id: 'crown', kind: 'obsidian', width: 1.92, height: 0.3, depth: 1.92, baseY: 1.5, twist: 0.12, explodeFactor: 1.62 },
];

const DUST_COUNT = 760;

/**
 * Floating atmospheric micro-dust rendered via a single InstancedMesh draw call.
 */
function DustField() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    const items: Array<{
      x: number;
      y: number;
      z: number;
      scale: number;
      speed: number;
      phase: number;
      isBrass: boolean;
    }> = [];
    // Deterministic seeded PRNG so dust field feels composed every load
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < DUST_COUNT; i++) {
      const radius = 1.6 + rand() * 9.5;
      const angle = rand() * Math.PI * 2;
      items.push({
        x: Math.cos(angle) * radius,
        y: (rand() - 0.5) * 9.5,
        z: Math.sin(angle) * radius - 1.2,
        scale: 0.008 + rand() * 0.022,
        speed: 0.18 + rand() * 0.42,
        phase: rand() * Math.PI * 2,
        isBrass: rand() < 0.24,
      });
    }
    return items;
  }, []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const stoneColor = new THREE.Color(palette.stone);
    const brassColor = new THREE.Color(palette.brass);
    for (let i = 0; i < DUST_COUNT; i++) {
      mesh.setColorAt(i, particles[i].isBrass ? brassColor : stoneColor);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [particles]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = clock.getElapsedTime();
    const velDrift = scrollStore.smoothVelocity * 1.4;

    for (let i = 0; i < DUST_COUNT; i++) {
      const p = particles[i];
      const y = ((p.y + t * p.speed * 0.18 + velDrift * 0.25 + 5) % 10) - 5;
      const x = p.x + Math.sin(t * p.speed * 0.5 + p.phase) * 0.16;
      const z = p.z + Math.cos(t * p.speed * 0.42 + p.phase) * 0.16;
      dummy.position.set(x, y, z);
      const pulse = 0.78 + 0.22 * Math.sin(t * 1.4 + p.phase);
      dummy.scale.setScalar(p.scale * pulse);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, DUST_COUNT]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial transparent opacity={0.58} depthWrite={false} toneMapped={false} />
    </instancedMesh>
  );
}

/**
 * Igloo-inspired precision orbital telemetry ring with instanced micro-ticks.
 */
function OrbitalRing({
  radius,
  tilt,
  speed,
  tickCount,
  accent = false,
}: {
  radius: number;
  tilt: [number, number, number];
  speed: number;
  tickCount: number;
  accent?: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ticksRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const mesh = ticksRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < tickCount; i++) {
      const angle = (i / tickCount) * Math.PI * 2;
      const major = i % 6 === 0;
      dummy.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
      dummy.rotation.set(0, 0, angle);
      dummy.scale.set(major ? 0.11 : 0.045, 0.009, 0.009);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [radius, tickCount]);

  useFrame((_state, rawDelta) => {
    const group = groupRef.current;
    if (!group) return;
    const delta = Math.min(rawDelta, 0.05);
    const boost = 1 + Math.abs(scrollStore.smoothVelocity) * 3.5;
    group.rotation.z += delta * speed * boost;
  });

  return (
    <group rotation={tilt}>
      <group ref={groupRef}>
        <mesh>
          <torusGeometry args={[radius, 0.0045, 8, 128]} />
          <meshStandardMaterial
            color={accent ? palette.brass : palette.metal}
            emissive={accent ? palette.brass : '#000000'}
            emissiveIntensity={accent ? 0.45 : 0}
            metalness={0.85}
            roughness={0.32}
            transparent
            opacity={accent ? 0.62 : 0.28}
          />
        </mesh>
        <instancedMesh ref={ticksRef} args={[undefined, undefined, tickCount]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial
            color={accent ? palette.brass : palette.stone}
            transparent
            opacity={accent ? 0.65 : 0.32}
          />
        </instancedMesh>
      </group>
    </group>
  );
}

/**
 * Architectural Obsidian & Smoked-Glass Monolith with brushed-brass structural core.
 * Reacts continuously to scroll progress, scroll velocity, and pointer proximity.
 */
export function ObsidianMonolith({ lightweight = false }: { lightweight?: boolean }) {
  const rootRef = useRef<THREE.Group>(null);
  const strataRefs = useRef<Array<THREE.Group | null>>([]);
  const coreGlowRef = useRef<THREE.MeshStandardMaterial>(null);
  const coreLightRef = useRef<THREE.PointLight>(null);

  const { brassRoughness, basaltBump, frostedRoughness } = usePbrTextures([2, 2]);

  const edgeGeometries = useMemo(() => {
    return STRATA.map((s) => new THREE.EdgesGeometry(new THREE.BoxGeometry(s.width + 0.015, s.height + 0.015, s.depth + 0.015)));
  }, []);

  useEffect(() => {
    return () => {
      edgeGeometries.forEach((g) => g.dispose());
    };
  }, [edgeGeometries]);

  const smoothScroll = useRef(0);
  const smoothExplode = useRef(0);
  const smoothHover = useRef(0);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();
    const progress = THREE.MathUtils.clamp(scrollStore.progress, 0, 1);
    smoothScroll.current = THREE.MathUtils.damp(smoothScroll.current, progress, 4.5, delta);

    // Stay compact in the Hero, then smoothly explode wide open right as you pass the Hero
    // threshold (0.32..0.95 vh) into About, before gently settling back through Work & Contact.
    const vh = Math.max(600, window.innerHeight);
    const scrollVh = scrollStore.scrollY / vh;
    const openAtHeroExit = THREE.MathUtils.smoothstep(scrollVh, 0.32, 0.95);
    const settleAfterAbout = 1 - THREE.MathUtils.smoothstep(scrollVh, 2.0, 3.6);
    const scrollExplode = openAtHeroExit * (0.28 + 0.72 * settleAfterAbout);
    const targetExplode = scrollExplode * 0.88 + scrollStore.pointerEnergy * 0.14;
    smoothExplode.current = THREE.MathUtils.damp(smoothExplode.current, targetExplode, 3.4, delta);

    const projectBoost = scrollStore.hoveredProject ? 1 : 0;
    smoothHover.current = THREE.MathUtils.damp(smoothHover.current, projectBoost, 5, delta);

    const root = rootRef.current;
    if (root) {
      // Gentle monumental rotation driven by time + scroll progression + direct hero drag-orbit
      const targetRotY =
        t * 0.11 +
        smoothScroll.current * Math.PI * 1.65 +
        scrollStore.pointerX * 0.28 +
        scrollStore.heroOrbitYaw;
      const targetRotX =
        0.26 +
        Math.sin(t * 0.35) * 0.045 -
        scrollStore.pointerY * 0.18 +
        scrollStore.smoothVelocity * 0.14 +
        scrollStore.heroOrbitPitch;
      const targetRotZ = -0.14 + smoothScroll.current * 0.22;

      root.rotation.y = THREE.MathUtils.damp(root.rotation.y, targetRotY, 4.5, delta);
      root.rotation.x = THREE.MathUtils.damp(root.rotation.x, targetRotX, 4.5, delta);
      root.rotation.z = THREE.MathUtils.damp(root.rotation.z, targetRotZ, 4.5, delta);

      // Gentle vertical levitation
      root.position.y = Math.sin(t * 0.65) * 0.09 - smoothScroll.current * 0.28;

      // Keep monolith prominent across Hero & About; recede gently during dense Work & Index bands
      const midRecede = Math.sin(THREE.MathUtils.clamp((smoothScroll.current - 0.38) / 0.52, 0, 1) * Math.PI);
      const targetScale = 1.0 - midRecede * 0.24;
      const targetZ = -midRecede * 1.5;
      root.scale.setScalar(THREE.MathUtils.damp(root.scale.x, targetScale, 4.5, delta));
      root.position.z = THREE.MathUtils.damp(root.position.z, targetZ, 4.5, delta);
    }

    // Animate each stratum independently for layered parallax depth
    STRATA.forEach((spec, idx) => {
      const group = strataRefs.current[idx];
      if (!group) return;
      const floatWave = Math.sin(t * 0.9 + idx * 0.75) * 0.032;
      const y = spec.baseY + spec.explodeFactor * smoothExplode.current + floatWave;
      group.position.y = THREE.MathUtils.damp(group.position.y, y, 6.0, delta);

      const twistTarget = spec.twist * (1 + smoothExplode.current * 1.45) + (idx % 2 === 0 ? 1 : -1) * smoothScroll.current * 0.35;
      group.rotation.y = THREE.MathUtils.damp(group.rotation.y, twistTarget, 5.0, delta);
    });

    // Subtle breathing on internal glowing brass spine (dims only during Work/Index text bands)
    const midDim = Math.sin(THREE.MathUtils.clamp((smoothScroll.current - 0.38) / 0.5, 0, 1) * Math.PI);
    const emissiveLevel = (1.62 + Math.sin(t * 1.3) * 0.2 + smoothExplode.current * 0.55 + smoothHover.current * 0.55) * (1 - midDim * 0.34);
    if (coreGlowRef.current) {
      coreGlowRef.current.emissiveIntensity = emissiveLevel;
    }
    if (coreLightRef.current) {
      coreLightRef.current.intensity = (3.5 + smoothExplode.current * 2.0 + smoothHover.current * 1.4) * (1 - midDim * 0.36);
    }
  });

  return (
    <group>
      <group ref={rootRef} position={[0, 0, 0]}>
        {/* Internal Glowing Brass Architectural Spine */}
        <mesh>
          <cylinderGeometry args={[0.085, 0.085, 3.65, 24]} />
          <meshStandardMaterial
            ref={coreGlowRef}
            color={palette.brass}
            emissive={palette.brass}
            emissiveIntensity={1.65}
            metalness={0.9}
            roughness={0.22}
            toneMapped={false}
          />
        </mesh>

        {/* Four Razor-Thin Brass Structural Tension Rods */}
        {[
          [0.72, 0.72],
          [-0.72, 0.72],
          [0.72, -0.72],
          [-0.72, -0.72],
        ].map(([x, z], idx) => (
          <mesh key={idx} position={[x, 0, z]}>
            <cylinderGeometry args={[0.014, 0.014, 3.35, 12]} />
            <meshStandardMaterial
              color={palette.brass}
              roughnessMap={brassRoughness}
              metalness={0.94}
              roughness={0.28}
            />
          </mesh>
        ))}

        {/* Warm Internal Core Point Light Illuminating Smoked Glass From Inside */}
        <pointLight
          ref={coreLightRef}
          position={[0, 0.15, 0]}
          color="#e8b872"
          intensity={3.5}
          distance={6.5}
          decay={2}
        />

        {/* Seven Architectural Strata (Basalt Obsidian + Refractive Smoked Glass + Brushed Brass) */}
        {STRATA.map((spec, idx) => (
          <group
            key={spec.id}
            ref={(el) => {
              strataRefs.current[idx] = el;
            }}
            position={[0, spec.baseY, 0]}
          >
            {spec.kind === 'obsidian' && (
              <RoundedBox args={[spec.width, spec.height, spec.depth]} radius={0.045} smoothness={4}>
                <meshStandardMaterial
                  color="#1d1b18"
                  bumpMap={basaltBump}
                  bumpScale={0.018}
                  roughnessMap={basaltBump}
                  roughness={0.72}
                  metalness={0.22}
                  envMapIntensity={1.25}
                />
              </RoundedBox>
            )}

            {spec.kind === 'glass' && (
              <RoundedBox args={[spec.width, spec.height, spec.depth]} radius={0.025} smoothness={3}>
                {lightweight ? (
                  <meshStandardMaterial
                    color="#3a3329"
                    roughness={0.22}
                    roughnessMap={frostedRoughness}
                    metalness={0.32}
                    transparent
                    opacity={0.54}
                    envMapIntensity={1.5}
                  />
                ) : (
                  <meshPhysicalMaterial
                    color="#2e2922"
                    transmission={0.68}
                    thickness={0.75}
                    ior={1.48}
                    roughness={0.18}
                    roughnessMap={frostedRoughness}
                    metalness={0.08}
                    attenuationColor="#c49a5d"
                    attenuationDistance={2.8}
                    clearcoat={0.75}
                    clearcoatRoughness={0.16}
                    envMapIntensity={1.6}
                  />
                )}
              </RoundedBox>
            )}

            {spec.kind === 'brass' && (
              <RoundedBox args={[spec.width, spec.height, spec.depth]} radius={0.018} smoothness={3}>
                <meshStandardMaterial
                  color={palette.brass}
                  roughnessMap={brassRoughness}
                  bumpMap={brassRoughness}
                  bumpScale={0.006}
                  metalness={0.94}
                  roughness={0.34}
                  envMapIntensity={1.7}
                />
              </RoundedBox>
            )}

            {/* Precision Architectural Perimeter Hairline */}
            <lineSegments geometry={edgeGeometries[idx]}>
              <lineBasicMaterial
                color={spec.kind === 'glass' ? palette.brass : palette.inset}
                transparent
                opacity={spec.kind === 'glass' ? 0.42 : 0.16}
              />
            </lineSegments>
          </group>
        ))}

        {/* Igloo-Style Precision Orbital Coordinate Rings */}
        <OrbitalRing radius={2.65} tilt={[1.18, 0.25, 0]} speed={0.075} tickCount={72} accent />
        <OrbitalRing radius={3.25} tilt={[1.42, -0.45, 0.2]} speed={-0.045} tickCount={96} />
      </group>

      {/* Deep Architectural Datum Floor Grid Fading Into Obsidian Fog */}
      <gridHelper
        args={[54, 54, '#5b5144', '#24211d']}
        position={[0, -3.75, 0]}
      />

      {/* Atmospheric Micro-Dust Field */}
      <DustField />
    </group>
  );
}
