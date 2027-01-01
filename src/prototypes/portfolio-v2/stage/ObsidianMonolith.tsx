import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { palette } from '../palette';
import { scrollStore } from '../scrollStore';
import { getMonolithMaterialMaps, type MonolithMaterialMaps } from './monolithTextures';
import { createMicroShardGeometry } from './fracturedCoreGeometry';

const BASALT_GLB_URL = '/models/fractured_basalt_shell.glb';
useGLTF.preload(BASALT_GLB_URL);

const SHARD_COUNT = 58;
const DUST_COUNT = 540;

/**
 * 7 spatial graph nodes inside the basalt fracture cavity — one machined brass
 * node for each of Mayur's 7 exhibits (Stratum, Punarnirman, OptiTriage,
 * CityFlow, Smart Classroom, PulseFlow, C++ Diagnostic).
 */
const SIGNAL_NODES: ReadonlyArray<{ id: string; pos: [number, number, number] }> = [
  { id: 'stratum', pos: [0.0, 0.62, 0.14] },
  { id: 'punarnirman', pos: [0.56, 0.24, 0.26] },
  { id: 'optitriage', pos: [0.46, -0.4, 0.28] },
  { id: 'cityflow', pos: [-0.14, -0.62, -0.1] },
  { id: 'smart-classroom', pos: [-0.58, -0.18, 0.24] },
  { id: 'pulseflow', pos: [-0.46, 0.38, -0.26] },
  { id: 'cpp-diagnostic', pos: [0.22, 0.08, -0.58] },
];

const SIGNAL_EDGES: ReadonlyArray<[number, number]> = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 0],
  [0, 6],
  [1, 6],
  [2, 6],
  [3, 6],
  [4, 6],
  [5, 6],
  [0, 2],
  [1, 4],
  [3, 5],
];

/** Realistic double-peak human resting cardiac pulse (~64 BPM) for the quartz heart */
function cardiacPulse(timeSec: number): number {
  const bpm = 64;
  const phase = (timeSec * (bpm / 60)) % 1;
  // Systolic primary peak (lub) + dicrotic secondary notch (dub)
  const lub = Math.exp(-Math.pow((phase - 0.14) / 0.048, 2));
  const dub = 0.58 * Math.exp(-Math.pow((phase - 0.29) / 0.056, 2));
  return lub + dub;
}

/**
 * Tumbling angular volcanic basalt micro-shards hovering near the fracture seams.
 */
function BasaltShardField({
  maps,
  normalScale,
  fractureRef,
}: {
  maps: MonolithMaterialMaps;
  normalScale: THREE.Vector2;
  fractureRef: React.MutableRefObject<number>;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const shardGeo = useMemo(() => createMicroShardGeometry(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => () => shardGeo.dispose(), [shardGeo]);

  const shards = useMemo(() => {
    const items: Array<{
      dirX: number;
      dirY: number;
      dirZ: number;
      baseRadius: number;
      sx: number;
      sy: number;
      sz: number;
      rx: number;
      ry: number;
      rz: number;
      spinX: number;
      spinY: number;
      spinZ: number;
      orbitSpeed: number;
      phase: number;
      innerWeight: number;
    }> = [];

    let seed = 8137;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < SHARD_COUNT; i++) {
      const u = rand() * 2 - 1;
      const theta = rand() * Math.PI * 2;
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      const dirX = Math.cos(theta) * s;
      const dirY = u * 0.86;
      const dirZ = Math.sin(theta) * s;
      const len = Math.hypot(dirX, dirY, dirZ) || 1;

      const near = i < 34;
      const baseRadius = near ? 1.72 + rand() * 0.92 : 2.6 + rand() * 1.45;
      const baseSize = near ? 0.036 + rand() * 0.084 : 0.026 + rand() * 0.064;

      items.push({
        dirX: dirX / len,
        dirY: dirY / len,
        dirZ: dirZ / len,
        baseRadius,
        sx: baseSize * (0.72 + rand() * 0.72),
        sy: baseSize * (0.52 + rand() * 0.78),
        sz: baseSize * (0.68 + rand() * 0.72),
        rx: rand() * Math.PI * 2,
        ry: rand() * Math.PI * 2,
        rz: rand() * Math.PI * 2,
        spinX: (rand() - 0.5) * 0.32,
        spinY: (rand() - 0.5) * 0.36,
        spinZ: (rand() - 0.5) * 0.26,
        orbitSpeed: (rand() < 0.5 ? -1 : 1) * (0.04 + rand() * 0.075),
        phase: rand() * Math.PI * 2,
        innerWeight: near ? 0.65 : 0.28,
      });
    }
    return items;
  }, []);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = clock.getElapsedTime();
    const fracture = fractureRef.current;
    const velOffset = scrollStore.smoothVelocity * 0.16;

    for (let i = 0; i < SHARD_COUNT; i++) {
      const sh = shards[i];
      const orbitAngle = t * sh.orbitSpeed;
      const cosA = Math.cos(orbitAngle);
      const sinA = Math.sin(orbitAngle);

      const rxDir = sh.dirX * cosA - sh.dirZ * sinA;
      const rzDir = sh.dirX * sinA + sh.dirZ * cosA;

      const radius =
        sh.baseRadius +
        fracture * sh.innerWeight +
        Math.sin(t * 0.7 + sh.phase) * 0.055;

      dummy.position.set(
        rxDir * radius,
        sh.dirY * radius + Math.cos(t * 0.55 + sh.phase) * 0.07 - velOffset,
        rzDir * radius,
      );
      dummy.rotation.set(
        sh.rx + t * sh.spinX + fracture * 0.45,
        sh.ry + t * sh.spinY,
        sh.rz + t * sh.spinZ,
      );
      dummy.scale.set(sh.sx, sh.sy, sh.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[shardGeo, undefined, SHARD_COUNT]}
      frustumCulled={false}
    >
      <meshStandardMaterial
        map={maps.basaltColor}
        normalMap={maps.basaltNormal}
        normalScale={normalScale}
        roughnessMap={maps.basaltRoughness}
        roughness={1.0}
        metalness={0.05}
        envMapIntensity={0.5}
      />
    </instancedMesh>
  );
}

/**
 * Fine atmospheric volcanic ash & warm brass mineral dust drifting across the obsidian void.
 */
function MineralDustField() {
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
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < DUST_COUNT; i++) {
      const radius = 1.85 + rand() * 8.8;
      const angle = rand() * Math.PI * 2;
      items.push({
        x: Math.cos(angle) * radius,
        y: (rand() - 0.5) * 9.2,
        z: Math.sin(angle) * radius - 1.1,
        scale: 0.0055 + rand() * 0.0145,
        speed: 0.14 + rand() * 0.34,
        phase: rand() * Math.PI * 2,
        isBrass: rand() < 0.28,
      });
    }
    return items;
  }, []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const ashColor = new THREE.Color('#c8c0b2');
    const brassColor = new THREE.Color(palette.brass);
    for (let i = 0; i < DUST_COUNT; i++) {
      mesh.setColorAt(i, particles[i].isBrass ? brassColor : ashColor);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [particles]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = clock.getElapsedTime();
    const velDrift = scrollStore.smoothVelocity * 1.35;

    for (let i = 0; i < DUST_COUNT; i++) {
      const p = particles[i];
      const y = ((p.y + t * p.speed * 0.16 + velDrift * 0.25 + 4.8) % 9.6) - 4.8;
      const x = p.x + Math.sin(t * p.speed * 0.48 + p.phase) * 0.14;
      const z = p.z + Math.cos(t * p.speed * 0.4 + p.phase) * 0.14;
      dummy.position.set(x, y, z);
      const pulse = 0.72 + 0.28 * Math.sin(t * 1.3 + p.phase);
      dummy.scale.setScalar(p.scale * pulse);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, DUST_COUNT]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial transparent opacity={0.44} depthWrite={false} toneMapped={false} />
    </instancedMesh>
  );
}

/**
 * Engraved satin-brass orbital coordinate ring surrounding the fractured basalt core.
 */
function OrbitalRing({
  radius,
  tilt,
  speed,
  tickCount,
  maps,
  normalScale,
}: {
  radius: number;
  tilt: [number, number, number];
  speed: number;
  tickCount: number;
  maps: MonolithMaterialMaps;
  normalScale: THREE.Vector2;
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
      dummy.scale.set(major ? 0.068 : 0.03, 0.008, 0.022);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [radius, tickCount]);

  useFrame((_state, rawDelta) => {
    const group = groupRef.current;
    if (!group) return;
    const delta = Math.min(rawDelta, 0.05);
    const boost = 1 + Math.abs(scrollStore.smoothVelocity) * 3.2;
    group.rotation.z += delta * speed * boost;
  });

  return (
    <group rotation={tilt}>
      <group ref={groupRef}>
        <mesh>
          <torusGeometry args={[radius, 0.016, 14, 144]} />
          <meshStandardMaterial
            map={maps.brassColor}
            normalMap={maps.brassNormal}
            normalScale={normalScale}
            roughnessMap={maps.brassRoughness}
            roughness={1.0}
            metalness={0.86}
            envMapIntensity={1.1}
          />
        </mesh>
        <instancedMesh ref={ticksRef} args={[undefined, undefined, tickCount]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#916d3a" roughness={0.52} metalness={0.82} />
        </instancedMesh>
      </group>
    </group>
  );
}

/**
 * The Inspectable Core: A machined satin-brass 7-node spatial signal graph
 * (representing all 7 exhibits) with live deterministic amber signal pulses,
 * dual precision brass containment rings, and a ~64 BPM pulsing smoked-quartz
 * resonator prism at the heart of the fractured volcanic basalt cavity.
 */
function InspectableSignalCore({
  maps,
  normalScale,
  glassNormalScale,
  lightweight,
  fractureRef,
}: {
  maps: MonolithMaterialMaps;
  normalScale: THREE.Vector2;
  glassNormalScale: THREE.Vector2;
  lightweight: boolean;
  fractureRef: React.MutableRefObject<number>;
}) {
  const graphRef = useRef<THREE.Group>(null);
  const ringOuterRef = useRef<THREE.Mesh>(null);
  const ringInnerRef = useRef<THREE.Mesh>(null);
  const quartzRef = useRef<THREE.Mesh>(null);
  const quartzMatRef = useRef<THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial>(null);
  const haloMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const coreLightRef = useRef<THREE.PointLight>(null);
  const pulsesRef = useRef<THREE.InstancedMesh>(null);
  const nodeRingRefs = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const pulseDummy = useMemo(() => new THREE.Object3D(), []);
  const pulsePos = useMemo(() => new THREE.Vector3(), []);

  // Precompute brass conduit transforms between connected graph nodes
  const conduits = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    return SIGNAL_EDGES.map(([aIdx, bIdx]) => {
      const a = new THREE.Vector3(...SIGNAL_NODES[aIdx].pos);
      const b = new THREE.Vector3(...SIGNAL_NODES[bIdx].pos);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const dir = b.clone().sub(a);
      const length = dir.length();
      const quat = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());
      return { a, b, mid, length, quat };
    });
  }, []);

  // Deterministic travelling signal pulses gliding across the brass conduits
  const signalPackets = useMemo(() => {
    return SIGNAL_EDGES.map((_, idx) => ({
      edgeIdx: idx,
      speed: 0.34 + (idx % 4) * 0.11,
      offset: (idx * 0.23) % 1,
      reverse: idx % 2 === 1,
    }));
  }, []);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();
    const fracture = fractureRef.current;
    const hb = cardiacPulse(t);
    const hovered = scrollStore.hoveredProject;

    // Gentle independent gyroscope rotation of the inner signal graph
    if (graphRef.current) {
      graphRef.current.rotation.y += delta * (0.18 + fracture * 0.16);
      graphRef.current.rotation.x = Math.sin(t * 0.42) * 0.18;
    }
    if (ringOuterRef.current) {
      ringOuterRef.current.rotation.z += delta * 0.28;
      ringOuterRef.current.rotation.x += delta * 0.12;
    }
    if (ringInnerRef.current) {
      ringInnerRef.current.rotation.y -= delta * 0.35;
      ringInnerRef.current.rotation.z -= delta * 0.18;
    }

    // Subtle 64 BPM cardiac respiration on the frosted smoked-quartz central prism
    if (quartzRef.current) {
      const s = 1.0 + hb * 0.09;
      quartzRef.current.scale.setScalar(s);
      quartzRef.current.rotation.y = -t * 0.38;
      quartzRef.current.rotation.z = Math.sin(t * 0.5) * 0.24;
    }
    if (quartzMatRef.current) {
      quartzMatRef.current.emissiveIntensity = 0.55 + hb * 0.72 + fracture * 0.28;
    }
    if (haloMatRef.current) {
      haloMatRef.current.emissiveIntensity = 1.35 + hb * 0.55 + fracture * 0.45;
    }
    if (coreLightRef.current) {
      coreLightRef.current.intensity = 6.2 + fracture * 4.2 + hb * 1.4;
    }

    // Illuminate hovered project's corresponding brass node inside the core
    for (let i = 0; i < SIGNAL_NODES.length; i++) {
      const mat = nodeRingRefs.current[i];
      if (!mat) continue;
      const isActive = hovered === SIGNAL_NODES[i].id;
      const baseGlow = 1.05 + hb * 0.45;
      mat.emissiveIntensity = isActive ? 2.6 : baseGlow;
    }

    // Advance travelling amber signal pulses smoothly along the 15 conduits
    const pMesh = pulsesRef.current;
    if (pMesh) {
      for (let i = 0; i < signalPackets.length; i++) {
        const pkt = signalPackets[i];
        const edge = conduits[pkt.edgeIdx];
        let u = (t * pkt.speed + pkt.offset) % 1;
        if (pkt.reverse) u = 1 - u;
        pulsePos.lerpVectors(edge.a, edge.b, u);
        pulseDummy.position.copy(pulsePos);
        const edgeFade = Math.sin(u * Math.PI);
        pulseDummy.scale.setScalar(0.022 + edgeFade * 0.016);
        pulseDummy.updateMatrix();
        pMesh.setMatrixAt(i, pulseDummy.matrix);
      }
      pMesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Warm Internal Amber Core Point Light Illuminating the Cycles-Baked Basalt Fracture Seams */}
      <pointLight
        ref={coreLightRef}
        position={[0, 0, 0]}
        color="#f2b85c"
        intensity={6.8}
        distance={8.8}
        decay={1.45}
      />

      {/* Dual Machined Brass Containment Gimbal Rings */}
      <mesh ref={ringOuterRef} rotation={[0.35, -0.4, 0]}>
        <torusGeometry args={[0.74, 0.026, 16, 72]} />
        <meshStandardMaterial
          map={maps.brassColor}
          normalMap={maps.brassNormal}
          normalScale={normalScale}
          roughnessMap={maps.brassRoughness}
          roughness={1.0}
          metalness={0.88}
          envMapIntensity={1.15}
        />
      </mesh>
      <mesh ref={ringInnerRef} rotation={[1.25, 0.45, 0]}>
        <torusGeometry args={[0.64, 0.018, 14, 64]} />
        <meshStandardMaterial
          ref={haloMatRef}
          color="#f2c474"
          emissive="#de9a3d"
          emissiveIntensity={1.45}
          metalness={0.5}
          roughness={0.34}
          toneMapped={false}
        />
      </mesh>

      {/* 7-Node Spatial Brass Signal Graph & Travelling Amber Packets */}
      <group ref={graphRef}>
        {/* Taut Machined Brass Signal Conduits */}
        {conduits.map((c, idx) => (
          <mesh key={idx} position={c.mid} quaternion={c.quat}>
            <cylinderGeometry args={[0.0085, 0.0085, c.length, 8]} />
            <meshStandardMaterial
              map={maps.brassColor}
              roughnessMap={maps.brassRoughness}
              roughness={1.0}
              metalness={0.88}
              envMapIntensity={1.1}
            />
          </mesh>
        ))}

        {/* Radial Struts Anchoring Each Node to the Central Quartz Heart */}
        {SIGNAL_NODES.map((node) => {
          const end = new THREE.Vector3(...node.pos);
          const mid = end.clone().multiplyScalar(0.5);
          const len = end.length();
          const quat = new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            end.clone().normalize(),
          );
          return (
            <mesh key={`spoke-${node.id}`} position={mid} quaternion={quat}>
              <cylinderGeometry args={[0.006, 0.006, len, 8]} />
              <meshStandardMaterial color="#8f6c3a" metalness={0.86} roughness={0.44} />
            </mesh>
          );
        })}

        {/* 7 Machined Satin-Brass Exhibit Nodes */}
        {SIGNAL_NODES.map((node, idx) => (
          <group key={node.id} position={node.pos}>
            {/* Satin Brass Octahedral Housing */}
            <mesh>
              <octahedronGeometry args={[0.088, 1]} />
              <meshStandardMaterial
                map={maps.brassColor}
                normalMap={maps.brassNormal}
                normalScale={normalScale}
                roughnessMap={maps.brassRoughness}
                roughness={1.0}
                metalness={0.88}
                envMapIntensity={1.2}
              />
            </mesh>
            {/* Glowing Amber Telemetry Collar */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.098, 0.014, 10, 24]} />
              <meshStandardMaterial
                ref={(el) => {
                  nodeRingRefs.current[idx] = el;
                }}
                color="#f4c97a"
                emissive="#e3a043"
                emissiveIntensity={1.25}
                metalness={0.4}
                roughness={0.32}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}

        {/* Instanced Travelling Warm-Amber Signal Pulses */}
        <instancedMesh
          ref={pulsesRef}
          args={[undefined, undefined, signalPackets.length]}
          frustumCulled={false}
        >
          <sphereGeometry args={[1, 10, 10]} />
          <meshStandardMaterial
            color="#fff1cf"
            emissive="#f0ad4e"
            emissiveIntensity={2.1}
            toneMapped={false}
          />
        </instancedMesh>
      </group>

      {/* Central ~64 BPM Pulsing Frosted Smoked-Quartz Resonator Heart */}
      <mesh ref={quartzRef}>
        <octahedronGeometry args={[0.26, 0]} />
        {lightweight ? (
          <meshStandardMaterial
            ref={quartzMatRef as React.RefObject<THREE.MeshStandardMaterial>}
            color="#d8ac66"
            emissive="#cf8f39"
            emissiveIntensity={0.75}
            roughness={0.26}
            metalness={0.24}
          />
        ) : (
          <meshPhysicalMaterial
            ref={quartzMatRef as React.RefObject<THREE.MeshPhysicalMaterial>}
            color="#cf9f5d"
            emissive="#c48332"
            emissiveIntensity={0.62}
            transmission={0.78}
            thickness={0.85}
            ior={1.54}
            normalMap={maps.glassNormal}
            normalScale={glassNormalScale}
            roughnessMap={maps.glassRoughness}
            roughness={1.0}
            metalness={0.05}
            attenuationColor="#eeb966"
            attenuationDistance={1.3}
            envMapIntensity={1.35}
          />
        )}
      </mesh>
    </group>
  );
}

/**
 * The Inspectable Core: A Blender Cycles OptiX GPU-sculpted & 2K-baked fractured
 * volcanic basalt shell (`fractured_basalt_shell.glb`) encasing a live 7-node
 * satin-brass signal graph, 64 BPM smoked-quartz resonator heart, dual engraved
 * orbital rings, and a two-tier volcanic shard & mineral dust debris field.
 */
export function ObsidianMonolith({ lightweight = false }: { lightweight?: boolean }) {
  const rootRef = useRef<THREE.Group>(null);
  const chunkRefs = useRef<Array<THREE.Mesh | null>>([]);
  const fractureRef = useRef(0.24);

  const gltf = useGLTF(BASALT_GLB_URL);
  const maps = useMemo(() => getMonolithMaterialMaps(), []);

  const normalScales = useMemo(
    () => ({
      basalt: new THREE.Vector2(1.3, 1.3),
      brass: new THREE.Vector2(0.75, 0.75),
      glass: new THREE.Vector2(0.45, 0.45),
    }),
    [],
  );

  // Extract the 10 Cycles-baked volcanic basalt shards and compute exact Y-up fracture vectors
  const bakedChunks = useMemo(() => {
    const list: Array<{
      name: string;
      geometry: THREE.BufferGeometry;
      material: THREE.Material;
      direction: THREE.Vector3;
      tiltAxis: THREE.Vector3;
      speedBias: number;
      phase: number;
    }> = [];

    let seed = 7021;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    gltf.scene.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const geo = child.geometry;
      geo.computeBoundingBox();
      const center = new THREE.Vector3();
      if (geo.boundingBox) geo.boundingBox.getCenter(center);
      const direction = center.lengthSq() > 1e-4 ? center.normalize() : new THREE.Vector3(0, 1, 0);

      // Calibrate baked Cycles PBR material for crisp dry matte volcanic basalt + deep baked AO
      const mat = Array.isArray(child.material) ? child.material[0] : child.material;
      if (mat instanceof THREE.MeshStandardMaterial) {
        mat.aoMapIntensity = 1.25;
        mat.envMapIntensity = 0.52;
        mat.normalScale.set(1.25, 1.25);
        mat.roughness = 1.0;
        mat.needsUpdate = true;
      }

      const tiltAxis = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
      list.push({
        name: child.name,
        geometry: geo,
        material: mat,
        direction,
        tiltAxis,
        speedBias: 0.88 + rand() * 0.28,
        phase: rand() * Math.PI * 2,
      });
    });

    list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [gltf.scene]);

  const smoothScroll = useRef(0);
  const smoothFracture = useRef(0.22);
  const smoothHover = useRef(0);
  const scratch = useMemo(
    () => ({
      toCam: new THREE.Vector3(),
      wDir: new THREE.Vector3(),
      lateral: new THREE.Vector3(),
      localPart: new THREE.Vector3(),
      invQuat: new THREE.Quaternion(),
      fallbackUp: new THREE.Vector3(0, 1, 0),
    }),
    [],
  );

  useFrame(({ camera, clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();
    const progress = THREE.MathUtils.clamp(scrollStore.progress, 0, 1);
    smoothScroll.current = THREE.MathUtils.damp(smoothScroll.current, progress, 4.5, delta);

    // Hero resting state (0 vh): ~22% cracked open showing warm signal seams.
    // About section (0.35..1.9 vh): fractures wide open in viewport-height units so it
    // opens right on cue regardless of how tall the Selected Work reel is below!
    const vh = Math.max(600, window.innerHeight);
    const scrollVh = scrollStore.scrollY / vh;
    const openUp = THREE.MathUtils.smoothstep(scrollVh, 0.22, 0.92);
    const closeDown = 1 - THREE.MathUtils.smoothstep(scrollVh, 2.0, 3.6);
    const aboutOpen = openUp * closeDown;
    const targetFracture = THREE.MathUtils.clamp(
      0.22 + aboutOpen * 0.88 + scrollStore.pointerEnergy * 0.12 + smoothHover.current * 0.12,
      0.18,
      1.2,
    );
    smoothFracture.current = THREE.MathUtils.damp(smoothFracture.current, targetFracture, 4.5, delta);
    fractureRef.current = smoothFracture.current;

    const projectBoost = scrollStore.hoveredProject ? 1 : 0;
    smoothHover.current = THREE.MathUtils.damp(smoothHover.current, projectBoost, 5, delta);

    const root = rootRef.current;
    if (root) {
      const targetRotY =
        t * 0.095 +
        smoothScroll.current * Math.PI * 1.55 +
        scrollStore.pointerX * 0.3 +
        scrollStore.heroOrbitYaw;
      const targetRotX =
        0.18 +
        Math.sin(t * 0.34) * 0.045 -
        scrollStore.pointerY * 0.2 +
        scrollStore.smoothVelocity * 0.14 +
        scrollStore.heroOrbitPitch;
      const targetRotZ = -0.08 + smoothScroll.current * 0.18;

      root.rotation.y = THREE.MathUtils.damp(root.rotation.y, targetRotY, 4.5, delta);
      root.rotation.x = THREE.MathUtils.damp(root.rotation.x, targetRotX, 4.5, delta);
      root.rotation.z = THREE.MathUtils.damp(root.rotation.z, targetRotZ, 4.5, delta);

      root.position.y = Math.sin(t * 0.62) * 0.08 - smoothScroll.current * 0.22;

      const midRecede = Math.sin(THREE.MathUtils.clamp((smoothScroll.current - 0.38) / 0.52, 0, 1) * Math.PI);
      const targetScale = 1.0 - midRecede * 0.22;
      const targetZ = -midRecede * 1.4;
      root.scale.setScalar(THREE.MathUtils.damp(root.scale.x, targetScale, 4.5, delta));
      root.position.z = THREE.MathUtils.damp(root.position.z, targetZ, 4.5, delta);
    }

    const f = smoothFracture.current;
    // View-aware curtain parting: when the shell fractures open in #about, smoothly glide
    // any front-hemisphere basalt chunk laterally aside (and cancel +Z camera approach) so
    // the 7-node brass signal graph & smoked-quartz heart sit completely unobstructed inside.
    const partStrength = THREE.MathUtils.smoothstep(f, 0.28, 0.88);
    const { toCam, wDir, lateral, localPart, invQuat, fallbackUp } = scratch;
    if (root) {
      toCam.copy(camera.position).sub(root.position).normalize();
      invQuat.copy(root.quaternion).invert();
    } else {
      toCam.set(0, 0, 1);
      invQuat.identity();
    }

    for (let i = 0; i < bakedChunks.length; i++) {
      const mesh = chunkRefs.current[i];
      if (!mesh) continue;
      const chunk = bakedChunks[i];
      const breathe = Math.sin(t * 0.85 + chunk.phase) * 0.025;
      const radialDist = f * 0.94 * chunk.speedBias + breathe;

      let px = chunk.direction.x * radialDist;
      let py = chunk.direction.y * radialDist;
      let pz = chunk.direction.z * radialDist;

      if (partStrength > 0.001 && root) {
        wDir.copy(chunk.direction).applyQuaternion(root.quaternion);
        const facingCam = wDir.dot(toCam);
        const frontMask = THREE.MathUtils.smoothstep(facingCam, 0.12, 0.82);
        if (frontMask > 0.001) {
          lateral.copy(wDir).addScaledVector(toCam, -facingCam);
          if (lateral.lengthSq() < 1e-4) {
            lateral.crossVectors(toCam, fallbackUp);
          }
          lateral.normalize();
          localPart
            .copy(lateral)
            .multiplyScalar(frontMask * partStrength * 1.85)
            .addScaledVector(toCam, -facingCam * frontMask * partStrength * 1.25)
            .applyQuaternion(invQuat);

          px += localPart.x;
          py += localPart.y;
          pz += localPart.z;
        }
      }

      mesh.position.set(px, py, pz);

      const tiltAngle = Math.max(0, f - 0.16) * 0.36 * chunk.speedBias;
      mesh.quaternion.setFromAxisAngle(chunk.tiltAxis, tiltAngle);
    }
  });

  return (
    <group>
      <group ref={rootRef} position={[0, 0, 0]}>
        {/* Personal Signature Core: 7-Node Brass Signal Graph + 64 BPM Smoked-Quartz Heart */}
        <InspectableSignalCore
          maps={maps}
          normalScale={normalScales.brass}
          glassNormalScale={normalScales.glass}
          lightweight={lightweight}
          fractureRef={fractureRef}
        />

        {/* Ten Blender Cycles OptiX 2K-Baked Sculpted Volcanic Basalt Chunks */}
        {bakedChunks.map((chunk, idx) => (
          <mesh
            key={chunk.name}
            ref={(el) => {
              chunkRefs.current[idx] = el;
            }}
            geometry={chunk.geometry}
            material={chunk.material}
          />
        ))}

        {/* Two Intersecting Engraved Satin-Brass Orbital Coordinate Rings */}
        <OrbitalRing
          radius={2.18}
          tilt={[0.92, 0.36, 0.18]}
          speed={0.068}
          tickCount={72}
          maps={maps}
          normalScale={normalScales.brass}
        />
        <OrbitalRing
          radius={2.34}
          tilt={[-0.78, -0.44, 0.28]}
          speed={-0.048}
          tickCount={84}
          maps={maps}
          normalScale={normalScales.brass}
        />
      </group>

      {/* Tier 1 Debris: Tumbling Angular Basalt Micro-Shards Near Fracture Seams */}
      <BasaltShardField
        maps={maps}
        normalScale={normalScales.basalt}
        fractureRef={fractureRef}
      />

      {/* Deep Architectural Datum Floor Grid Fading Into Obsidian Fog */}
      <gridHelper args={[54, 54, '#544b3f', '#221f1b']} position={[0, -3.75, 0]} />

      {/* Tier 2 Debris: Fine Atmospheric Volcanic Ash & Brass Mineral Dust */}
      <MineralDustField />
    </group>
  );
}
