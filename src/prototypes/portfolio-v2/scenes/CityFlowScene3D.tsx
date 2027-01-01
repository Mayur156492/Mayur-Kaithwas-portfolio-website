import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Html, Lightformer, RoundedBox } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { palette } from '../palette';
import { usePbrTextures } from '../stage/usePbrTextures';
import { JUNCTIONS, type CityFlowScenario } from '../cityFlowData';

export interface CityFlowScene3DProps {
  scenario?: CityFlowScenario;
  chapterProgress?: number | React.RefObject<number>;
  selectedJunction?: string | null;
  interactive?: boolean;
  closeUp?: boolean;
  paused?: boolean;
  onSelectJunction?: (id: string) => void;
  onReady?: () => void;
  fallback?: ReactNode;
}

class SceneErrorBoundary extends Component<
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

// Low-rise architectural city blocks nested cleanly between the 3x3 arterial grid
const CITY_BLOCKS: Array<[number, number, number, number, number]> = [
  [-0.95, -0.95, 1.12, 0.42, 1.12],
  [0.95, -0.95, 1.16, 0.62, 1.08],
  [-0.95, 0.95, 1.14, 0.54, 1.12],
  [0.95, 0.95, 1.1, 0.36, 1.14],
];

const VEHICLE_COUNT = 36;

export function CityFlowWorld({
  scenario,
  chapterProgress,
  selectedJunction,
  interactive,
  closeUp,
  lightweight = false,
  visibleRef,
  dragOrbit,
  onSelectJunction,
  onReady,
}: {
  scenario: CityFlowScenario;
  chapterProgress: number | React.RefObject<number>;
  selectedJunction: string | null;
  interactive: boolean;
  closeUp: boolean;
  lightweight?: boolean;
  visibleRef?: React.RefObject<boolean>;
  dragOrbit: React.MutableRefObject<{ yaw: number; pitch: number }>;
  onSelectJunction?: (id: string) => void;
  onReady?: () => void;
}) {
  const { camera } = useThree();
  const { basaltBump, brassRoughness } = usePbrTextures([3, 3]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const readySent = useRef(false);

  const boardRef = useRef<THREE.Group>(null);
  const vehiclesRef = useRef<THREE.InstancedMesh>(null);
  const sonarARef = useRef<THREE.Mesh>(null);
  const sonarBRef = useRef<THREE.Mesh>(null);
  const priorityArcMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const dispatchPulseRef = useRef<THREE.Mesh>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const pulsePos = useMemo(() => new THREE.Vector3(), []);

  const { plinthEdgeGeo, priorityCurve, priorityTubeGeo, bypassTubeGeo } = useMemo(() => {
    const box = new THREE.BoxGeometry(5.94, 0.24, 5.94);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();

    const pCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.9, 0.28, -1.9),
      new THREE.Vector3(0.0, 0.62, -1.9),
      new THREE.Vector3(1.9, 0.28, -1.9),
    ]);
    const pTube = new THREE.TubeGeometry(pCurve, 36, 0.036, 10, false);

    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.9, 0.22, 0.0),
      new THREE.Vector3(-1.9, 0.24, 1.9),
      new THREE.Vector3(0.0, 0.26, 1.9),
      new THREE.Vector3(1.9, 0.24, 1.9),
      new THREE.Vector3(1.9, 0.22, 0.0),
    ]);
    const bTube = new THREE.TubeGeometry(bCurve, 44, 0.022, 8, false);

    return { plinthEdgeGeo: edges, priorityCurve: pCurve, priorityTubeGeo: pTube, bypassTubeGeo: bTube };
  }, []);

  useEffect(() => {
    return () => {
      plinthEdgeGeo.dispose();
      priorityTubeGeo.dispose();
      bypassTubeGeo.dispose();
      document.body.style.cursor = '';
    };
  }, [plinthEdgeGeo, priorityTubeGeo, bypassTubeGeo]);

  useEffect(() => {
    if (!interactive) return;
    document.body.style.cursor = hoveredId ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hoveredId, interactive]);

  // Precompute deterministic vehicle corridors
  const vehicles = useMemo(() => {
    const items: Array<{ lane: number; axis: 'x' | 'z'; offset: number; speed: number; isPriority: boolean }> = [];
    const lanes = [-1.9, 0, 1.9];
    for (let i = 0; i < VEHICLE_COUNT; i++) {
      const axis = i % 2 === 0 ? 'x' : 'z';
      const lane = lanes[i % 3];
      items.push({
        lane,
        axis,
        offset: (i / VEHICLE_COUNT) * 3.1,
        speed: 0.22 + (i % 5) * 0.045,
        isPriority: axis === 'x' && lane === -1.9 && i % 4 === 0,
      });
    }
    return items;
  }, []);

  useEffect(() => {
    const mesh = vehiclesRef.current;
    if (!mesh) return;
    const stoneCol = new THREE.Color('#cfc6b6');
    const brassCol = new THREE.Color('#e8b86d');
    for (let i = 0; i < VEHICLE_COUNT; i++) {
      mesh.setColorAt(i, vehicles[i].isPriority || vehicles[i].lane === 1.9 ? brassCol : stoneCol);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [vehicles]);

  const smoothYaw = useRef(0);
  const smoothPitch = useRef(0);
  const smoothChapter = useRef(0);
  const smoothAnomaly = useRef(scenario === 'baseline' ? 0 : 1);
  const smoothPriority = useRef(scenario === 'priority' ? 1 : 0);

  const activeId = hoveredId ?? selectedJunction;
  const activeJunction = useMemo(
    () => JUNCTIONS.find((j) => j.id === activeId) ?? null,
    [activeId],
  );

  useFrame(({ clock }, rawDelta) => {
    if (visibleRef && !visibleRef.current && readySent.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();

    if (!readySent.current) {
      readySent.current = true;
      onReady?.();
    }

    const targetChapter = typeof chapterProgress === 'number' ? chapterProgress : (chapterProgress.current ?? 0);
    smoothChapter.current = THREE.MathUtils.damp(smoothChapter.current, targetChapter, 4.8, delta);
    smoothAnomaly.current = THREE.MathUtils.damp(smoothAnomaly.current, scenario === 'baseline' ? 0 : 1, 5, delta);
    smoothPriority.current = THREE.MathUtils.damp(smoothPriority.current, scenario === 'priority' ? 1 : 0, 5, delta);
    smoothYaw.current = THREE.MathUtils.damp(smoothYaw.current, dragOrbit.current.yaw, 5.5, delta);
    smoothPitch.current = THREE.MathUtils.damp(smoothPitch.current, dragOrbit.current.pitch, 5.5, delta);

    const anom = smoothAnomaly.current;
    const prio = smoothPriority.current;

    // Update instanced vehicle traffic streams
    const mesh = vehiclesRef.current;
    if (mesh) {
      for (let i = 0; i < VEHICLE_COUNT; i++) {
        const v = vehicles[i];
        // Slow central corridor vehicles during J-05 anomaly
        const onCongested = v.lane === 0;
        const speedMult = onCongested ? 1 - anom * 0.78 : v.isPriority ? 1 + prio * 0.9 : 1 + prio * 0.22;
        const u = ((t * v.speed * speedMult + v.offset) % 1) * 4.4 - 2.2;
        const laneShift = (i % 2 === 0 ? 1 : -1) * 0.06;

        if (v.axis === 'x') {
          dummy.position.set(u, 0.165, v.lane + laneShift);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(v.isPriority && prio > 0.4 ? 0.24 : 0.14, 0.032, 0.048);
        } else {
          dummy.position.set(v.lane + laneShift, 0.165, u);
          dummy.rotation.set(0, Math.PI / 2, 0);
          dummy.scale.set(0.14, 0.032, 0.048);
        }
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }

    // Isolation Forest pulsing sonar rings above J-05 Core
    [sonarARef.current, sonarBRef.current].forEach((ring, idx) => {
      if (!ring) return;
      ring.visible = anom > 0.04;
      const cycle = (t * 0.75 + idx * 0.5) % 1;
      const rScale = 0.25 + cycle * 1.15;
      ring.scale.setScalar(rScale);
      const mat = ring.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - cycle) * 0.78 * anom;
    });

    // Priority A* arc & fast dispatch pulse
    if (priorityArcMatRef.current) {
      priorityArcMatRef.current.opacity = prio * 0.95;
      priorityArcMatRef.current.emissiveIntensity = prio * 1.8;
    }
    if (dispatchPulseRef.current) {
      dispatchPulseRef.current.visible = prio > 0.08;
      const pu = (t * 0.65) % 1;
      priorityCurve.getPointAt(pu, pulsePos);
      dispatchPulseRef.current.position.copy(pulsePos);
      dispatchPulseRef.current.scale.setScalar((0.065 + 0.025 * Math.sin(pu * Math.PI)) * prio);
    }

    // Camera choreography + drag orbit
    const cp = smoothChapter.current;
    const dist = closeUp ? 8.6 : THREE.MathUtils.lerp(9.9, 8.8, Math.sin(cp * Math.PI));
    const theta = THREE.MathUtils.lerp(-0.56, 0.42, cp) + smoothYaw.current;
    const phi = THREE.MathUtils.clamp(THREE.MathUtils.lerp(0.84, 0.52, cp) + smoothPitch.current, 0.3, 1.18);
    camera.position.set(
      Math.sin(theta) * Math.sin(phi) * dist,
      Math.cos(phi) * dist + 0.35,
      Math.cos(theta) * Math.sin(phi) * dist,
    );
    camera.lookAt(0, 0.08, 0);

    if (boardRef.current) {
      boardRef.current.position.y = Math.sin(t * 0.72) * 0.025;
    }
  });

  return (
    <group>
      <group ref={boardRef}>
        {/* Honed Dark Basalt Metropolitan Plinth */}
        <RoundedBox args={[5.9, 0.22, 5.9]} radius={0.035} smoothness={3} position={[0, 0, 0]} receiveShadow>
          <meshStandardMaterial
            color="#1a1815"
            bumpMap={basaltBump}
            bumpScale={0.015}
            roughnessMap={basaltBump}
            roughness={0.8}
            metalness={0.18}
          />
        </RoundedBox>
        <lineSegments geometry={plinthEdgeGeo}>
          <lineBasicMaterial color={palette.brass} transparent opacity={0.4} />
        </lineSegments>

        {/* Recessed 3x3 Arterial Roadways */}
        {[-1.9, 0, 1.9].map((coord, idx) => (
          <group key={idx}>
            <mesh position={[0, 0.114, coord]} receiveShadow>
              <boxGeometry args={[5.4, 0.012, 0.38]} />
              <meshStandardMaterial color="#100f0d" roughness={0.92} metalness={0.08} />
            </mesh>
            <mesh position={[coord, 0.114, 0]} receiveShadow>
              <boxGeometry args={[0.38, 0.012, 5.4]} />
              <meshStandardMaterial color="#100f0d" roughness={0.92} metalness={0.08} />
            </mesh>
          </group>
        ))}

        {/* Architectural Low-Rise City Blocks Framing the Intersections */}
        {CITY_BLOCKS.map(([bx, bz, bw, bh, bd], idx) => (
          <RoundedBox
            key={idx}
            args={[bw, bh, bd]}
            radius={0.02}
            smoothness={2}
            position={[bx, 0.11 + bh / 2, bz]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color="#34302a"
              bumpMap={basaltBump}
              bumpScale={0.012}
              roughness={0.78}
              metalness={0.16}
            />
          </RoundedBox>
        ))}

        {/* 9 Interactive Junction Pylons (J-01 through J-09) */}
        {JUNCTIONS.map((j) => {
          const isCore = j.id === 'j5';
          const isPriorityNode = scenario === 'priority' && (j.id === 'j1' || j.id === 'j2' || j.id === 'j3');
          const isSelected = activeId === j.id;
          const highlightBrass = isSelected || isPriorityNode || (isCore && scenario !== 'baseline');

          return (
            <group
              key={j.id}
              position={[j.x, 0.13, j.z]}
              onPointerOver={interactive ? (e) => { e.stopPropagation(); setHoveredId(j.id); } : undefined}
              onPointerOut={interactive ? () => setHoveredId((prev) => (prev === j.id ? null : prev)) : undefined}
              onClick={interactive ? (e) => { e.stopPropagation(); onSelectJunction?.(j.id); } : undefined}
            >
              <mesh position={[0, 0.09, 0]} castShadow>
                <cylinderGeometry args={[0.14, 0.17, 0.18, 8]} />
                <meshStandardMaterial
                  color={highlightBrass ? palette.brass : '#575046'}
                  roughnessMap={brassRoughness}
                  metalness={highlightBrass ? 0.88 : 0.35}
                  roughness={highlightBrass ? 0.28 : 0.62}
                />
              </mesh>
              <mesh position={[0, 0.2, 0]}>
                <cylinderGeometry args={[0.085, 0.085, 0.05, 16]} />
                <meshStandardMaterial
                  color={highlightBrass ? '#f3cf8c' : palette.stone}
                  emissive={highlightBrass ? palette.brass : palette.stone}
                  emissiveIntensity={isSelected ? 2.1 : highlightBrass ? 1.45 : 0.25}
                  toneMapped={false}
                />
              </mesh>
              {isSelected && (
                <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[0.25, 0.3, 28]} />
                  <meshBasicMaterial color={palette.brass} transparent opacity={0.85} side={THREE.DoubleSide} toneMapped={false} />
                </mesh>
              )}
            </group>
          );
        })}

        {/* Isolation Forest Anomaly Sonar Rings Over J-05 */}
        <mesh ref={sonarARef} position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.42, 0.47, 48]} />
          <meshBasicMaterial color="#e6a84c" transparent opacity={0} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
        <mesh ref={sonarBRef} position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.42, 0.47, 48]} />
          <meshBasicMaterial color="#e6a84c" transparent opacity={0} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>

        {/* Elevated Glowing Brass A* Emergency Priority Corridor Arc (J-01 -> J-02 -> J-03) */}
        <mesh geometry={priorityTubeGeo}>
          <meshStandardMaterial
            ref={priorityArcMatRef}
            color={palette.brass}
            emissive={palette.brass}
            emissiveIntensity={0}
            transparent
            opacity={0}
            toneMapped={false}
          />
        </mesh>
        <mesh ref={dispatchPulseRef} visible={false}>
          <sphereGeometry args={[1, 14, 14]} />
          <meshBasicMaterial color="#ffe0a6" toneMapped={false} />
        </mesh>

        {/* Subtle Diverted Bypass Guide Along Southern Corridor */}
        {scenario === 'priority' && (
          <mesh geometry={bypassTubeGeo}>
            <meshStandardMaterial color="#ded7c9" emissive="#ded7c9" emissiveIntensity={0.45} transparent opacity={0.48} />
          </mesh>
        )}

        {/* Instanced Moving Vehicle Streams */}
        <instancedMesh ref={vehiclesRef} args={[undefined, undefined, VEHICLE_COUNT]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>

        {/* 3D-Projected Telemetry Pill on Hovered/Selected Junction */}
        {interactive && activeJunction && (
          <Html
            position={[activeJunction.x, 0.62, activeJunction.z]}
            center
            distanceFactor={8.2}
            style={{ pointerEvents: 'none' }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '3px 8px',
                background: 'rgba(12, 12, 11, 0.92)',
                border: '1px solid #c49a5d',
                color: '#ded7c9',
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: '10px',
                letterSpacing: '0.08em',
                whiteSpace: 'nowrap',
              }}
            >
              <span>{activeJunction.code}</span>
              <span style={{ color: '#c49a5d' }}>
                // {scenario === 'baseline' ? activeJunction.baselineSpeed : activeJunction.anomalySpeed}
              </span>
            </div>
          </Html>
        )}
      </group>

      {!lightweight ? (
        <ContactShadows frames={1} resolution={256} position={[0, -0.14, 0]} opacity={0.58} scale={11} blur={2.2} far={3} color="#050504" />
      ) : (
        <mesh position={[0, -0.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[4.2, 28]} />
          <meshBasicMaterial color="#050504" transparent opacity={0.46} depthWrite={false} />
        </mesh>
      )}
      <gridHelper args={[28, 28, '#463f35', '#1d1a16']} position={[0, -0.82, 0]} />
    </group>
  );
}

export default function CityFlowScene3D({
  scenario = 'priority',
  chapterProgress = 0,
  selectedJunction = null,
  interactive = false,
  closeUp = false,
  paused = false,
  onSelectJunction,
  onReady,
  fallback = null,
}: CityFlowScene3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [settled, setSettled] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const handleReady = () => {
    onReady?.();
    window.setTimeout(() => setSettled(true), 160);
  };

  const dragOrbit = useRef({ yaw: 0, pitch: 0 });
  const dragging = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '120px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (contextLost) return <>{fallback}</>;

  return (
    <SceneErrorBoundary fallback={fallback}>
      <div
        ref={hostRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          cursor: interactive ? 'grab' : undefined,
          touchAction: interactive ? 'none' : 'auto',
        }}
        onPointerDown={(e) => {
          if (!interactive || e.button !== 0) return;
          dragging.current = { active: true, x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (interactive) {
            if (!dragging.current.active) return;
            const dx = e.clientX - dragging.current.x;
            const dy = e.clientY - dragging.current.y;
            dragging.current.x = e.clientX;
            dragging.current.y = e.clientY;
            dragOrbit.current.yaw = THREE.MathUtils.clamp(dragOrbit.current.yaw - dx * 0.008, -1.2, 1.2);
            dragOrbit.current.pitch = THREE.MathUtils.clamp(dragOrbit.current.pitch - dy * 0.005, -0.35, 0.38);
          } else {
            const bounds = e.currentTarget.getBoundingClientRect();
            if (!bounds.width || !bounds.height) return;
            const nx = ((e.clientX - bounds.left) / bounds.width) * 2 - 1;
            const ny = 1 - ((e.clientY - bounds.top) / bounds.height) * 2;
            dragOrbit.current.yaw = nx * 0.24;
            dragOrbit.current.pitch = -ny * 0.12;
          }
        }}
        onPointerUp={() => { dragging.current.active = false; }}
        onPointerLeave={() => {
          dragging.current.active = false;
          if (!interactive) {
            dragOrbit.current.yaw = 0;
            dragOrbit.current.pitch = 0;
          }
        }}
      >
        <Canvas
          frameloop={!visible ? 'never' : paused && settled ? 'demand' : 'always'}
          shadows
          dpr={interactive ? [1, 1.75] : [1, 1.5]}
          camera={{ position: [-4.5, 6.2, 7.2], fov: 33, near: 0.1, far: 48 }}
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
          <color attach="background" args={['#11100e']} />
          <fogExp2 attach="fog" args={['#11100e', 0.044]} />

          <ambientLight intensity={0.26} color="#ded7c9" />
          <directionalLight position={[6, 9, 5]} intensity={2.2} color="#f5e6cf" castShadow />
          <directionalLight position={[-6, 4, -5]} intensity={1.0} color="#a9b5c4" />

          <Environment resolution={interactive ? 256 : 128} frames={1}>
            <Lightformer form="rect" intensity={2.3} color="#f5e6cf" position={[0, 7, 2]} scale={[9, 2.5, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={2.9} color="#d8a863" position={[6, 2, 3]} scale={[3, 7, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={1.4} color="#c2cbd6" position={[-6, 2, -2]} scale={[3.5, 6, 1]} target={[0, 0, 0]} />
          </Environment>

          <Suspense fallback={null}>
            <CityFlowWorld
              scenario={scenario}
              chapterProgress={chapterProgress}
              selectedJunction={selectedJunction}
              interactive={interactive}
              closeUp={closeUp}
              dragOrbit={dragOrbit}
              onSelectJunction={onSelectJunction}
              onReady={handleReady}
            />
          </Suspense>

          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={1.06} luminanceSmoothing={0.26} intensity={0.56} />
            <Noise opacity={0.022} />
            <Vignette eskil={false} offset={0.22} darkness={0.54} />
          </EffectComposer>
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
