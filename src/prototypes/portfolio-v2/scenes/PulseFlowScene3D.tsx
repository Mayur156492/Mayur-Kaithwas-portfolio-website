import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Html, Lightformer, RoundedBox } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { palette } from '../palette';
import { usePbrTextures } from '../stage/usePbrTextures';
import {
  PIPELINE_STAGES,
  WORKLOAD_PROFILES,
  type PipelineStageSpec,
  type WorkloadProfileId,
} from '../pulseFlowData';

export interface PulseFlowScene3DProps {
  workload?: WorkloadProfileId;
  chapterProgress?: number | React.RefObject<number>;
  selectedStage?: PipelineStageSpec['id'] | null;
  interactive?: boolean;
  closeUp?: boolean;
  paused?: boolean;
  onSelectStage?: (id: PipelineStageSpec['id']) => void;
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

const LANE_ITEM_COUNT = 12;

export function PulseFlowRig({
  workload,
  chapterProgress,
  selectedStage,
  interactive,
  closeUp,
  lightweight = false,
  visibleRef,
  dragOrbit,
  onSelectStage,
  onReady,
}: {
  workload: WorkloadProfileId;
  chapterProgress: number | React.RefObject<number>;
  selectedStage: PipelineStageSpec['id'] | null;
  interactive: boolean;
  closeUp: boolean;
  lightweight?: boolean;
  visibleRef?: React.RefObject<boolean>;
  dragOrbit: React.MutableRefObject<{ yaw: number; pitch: number }>;
  onSelectStage?: (id: PipelineStageSpec['id']) => void;
  onReady?: () => void;
}) {
  const { camera } = useThree();
  const { basaltBump, brassRoughness, frostedRoughness } = usePbrTextures([3, 2]);
  const [hoveredId, setHoveredId] = useState<PipelineStageSpec['id'] | null>(null);
  const readySent = useRef(false);

  const rigRef = useRef<THREE.Group>(null);
  const fifoMeshRef = useRef<THREE.InstancedMesh>(null);
  const adaptMeshRef = useRef<THREE.InstancedMesh>(null);
  const gateRotorRef = useRef<THREE.Mesh>(null);
  const fifoGateMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const adaptWorkerMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpPos = useMemo(() => new THREE.Vector3(), []);

  const profile = useMemo(
    () => WORKLOAD_PROFILES.find((p) => p.id === workload) ?? WORKLOAD_PROFILES[1],
    [workload],
  );

  const { plinthEdges, expressCurve, expressRailL, expressRailR, ingressSplitA, ingressSplitB } = useMemo(() => {
    const box = new THREE.BoxGeometry(6.54, 0.24, 4.14);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();

    // Elevated express bypass rail above Adaptive Lane B (z = +1.06)
    const expCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.55, 0.36, 1.06),
      new THREE.Vector3(-0.75, 0.96, 1.06),
      new THREE.Vector3(0.35, 1.06, 1.06),
      new THREE.Vector3(1.38, 0.92, 1.06),
      new THREE.Vector3(1.98, 0.38, 1.06),
    ]);
    const expCurveL = new THREE.CatmullRomCurve3(
      expCurve.getPoints(12).map((p) => new THREE.Vector3(p.x, p.y - 0.08, p.z - 0.16)),
    );
    const expCurveR = new THREE.CatmullRomCurve3(
      expCurve.getPoints(12).map((p) => new THREE.Vector3(p.x, p.y - 0.08, p.z + 0.16)),
    );

    const splitA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.12, 0.34, -0.18),
      new THREE.Vector3(-1.92, 0.34, -0.78),
      new THREE.Vector3(-1.68, 0.34, -1.06),
    ]);
    const splitB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.12, 0.34, 0.18),
      new THREE.Vector3(-1.92, 0.34, 0.78),
      new THREE.Vector3(-1.68, 0.34, 1.06),
    ]);

    return {
      plinthEdges: edges,
      expressCurve: expCurve,
      expressRailL: new THREE.TubeGeometry(expCurveL, 36, 0.02, 8, false),
      expressRailR: new THREE.TubeGeometry(expCurveR, 36, 0.02, 8, false),
      ingressSplitA: new THREE.TubeGeometry(splitA, 18, 0.024, 8, false),
      ingressSplitB: new THREE.TubeGeometry(splitB, 18, 0.024, 8, false),
    };
  }, []);

  useEffect(() => {
    return () => {
      plinthEdges.dispose();
      expressRailL.dispose();
      expressRailR.dispose();
      ingressSplitA.dispose();
      ingressSplitB.dispose();
      document.body.style.cursor = '';
    };
  }, [plinthEdges, expressRailL, expressRailR, ingressSplitA, ingressSplitB]);

  useEffect(() => {
    if (!interactive) return;
    document.body.style.cursor = hoveredId ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hoveredId, interactive]);

  // Deterministic event blocks: mix of heavy batch (stone) & urgent priority (glowing brass)
  const items = useMemo(
    () =>
      Array.from({ length: LANE_ITEM_COUNT }, (_, idx) => ({
        phase: idx / LANE_ITEM_COUNT,
        isPriority: idx % 3 === 1,
        heavy: idx % 3 === 0,
      })),
    [],
  );

  useEffect(() => {
    const stoneCol = new THREE.Color('#6b6358');
    const heavyCol = new THREE.Color('#3b3731');
    const brassCol = new THREE.Color('#f0c175');

    [fifoMeshRef.current, adaptMeshRef.current].forEach((mesh) => {
      if (!mesh) return;
      for (let i = 0; i < LANE_ITEM_COUNT; i++) {
        const it = items[i];
        mesh.setColorAt(i, it.isPriority ? brassCol : it.heavy ? heavyCol : stoneCol);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
  }, [items]);

  const smoothYaw = useRef(0);
  const smoothPitch = useRef(0);
  const smoothChapter = useRef(0);
  const smoothCongestion = useRef(profile.fifoCongestion);
  const smoothExpress = useRef(profile.expressRate);

  const activeId = hoveredId ?? selectedStage;
  const activeStage = useMemo(
    () => PIPELINE_STAGES.find((s) => s.id === activeId) ?? null,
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
    smoothCongestion.current = THREE.MathUtils.damp(smoothCongestion.current, profile.fifoCongestion, 4.5, delta);
    smoothExpress.current = THREE.MathUtils.damp(smoothExpress.current, profile.expressRate, 4.5, delta);
    smoothYaw.current = THREE.MathUtils.damp(smoothYaw.current, dragOrbit.current.yaw, 5.5, delta);
    smoothPitch.current = THREE.MathUtils.damp(smoothPitch.current, dragOrbit.current.pitch, 5.5, delta);

    const cong = smoothCongestion.current;
    const expr = smoothExpress.current;

    // 1. Update FIFO Baseline Chute (z = -1.06): blocks jam and compress toward the exit choke
    const fifoMesh = fifoMeshRef.current;
    if (fifoMesh) {
      const fifoSpeed = THREE.MathUtils.lerp(0.24, 0.065, cong);
      for (let i = 0; i < LANE_ITEM_COUNT; i++) {
        const it = items[i];
        const rawU = (t * fifoSpeed + it.phase) % 1;
        // Nonlinear compression near x = 0.8..1.4 simulates head-of-line queue buildup
        const u = Math.pow(rawU, THREE.MathUtils.lerp(1.0, 0.56, cong));
        const x = THREE.MathUtils.lerp(-1.68, 1.88, u);
        const w = it.heavy ? 0.34 : it.isPriority ? 0.18 : 0.22;
        const h = it.heavy ? 0.28 : 0.2;
        dummy.position.set(x, 0.26 + h / 2, -1.06);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(w, h, it.heavy ? 0.36 : 0.26);
        dummy.updateMatrix();
        fifoMesh.setMatrixAt(i, dummy.matrix);
      }
      fifoMesh.instanceMatrix.needsUpdate = true;
    }

    // 2. Update Adaptive Lane B (z = +1.06): brass priority frames soar cleanly along elevated express rail
    const adaptMesh = adaptMeshRef.current;
    if (adaptMesh) {
      for (let i = 0; i < LANE_ITEM_COUNT; i++) {
        const it = items[i];
        if (it.isPriority) {
          const speed = THREE.MathUtils.lerp(0.32, 0.58, expr);
          const u = (t * speed + it.phase) % 1;
          expressCurve.getPointAt(u, tmpPos);
          dummy.position.set(tmpPos.x, tmpPos.y + 0.05, tmpPos.z);
          dummy.rotation.set(0, 0, -Math.cos(u * Math.PI) * 0.22);
          dummy.scale.set(0.22, 0.18, 0.24);
        } else {
          const speed = 0.22;
          const u = (t * speed + it.phase) % 1;
          const x = THREE.MathUtils.lerp(-1.68, 1.88, u);
          const w = it.heavy ? 0.32 : 0.22;
          const h = it.heavy ? 0.26 : 0.19;
          dummy.position.set(x, 0.26 + h / 2, 1.06);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(w, h, it.heavy ? 0.34 : 0.25);
        }
        dummy.updateMatrix();
        adaptMesh.setMatrixAt(i, dummy.matrix);
      }
      adaptMesh.instanceMatrix.needsUpdate = true;
    }

    // Rotating Brushed-Brass Priority Routing Gate
    if (gateRotorRef.current) {
      gateRotorRef.current.rotation.z = Math.sin(t * (2.2 + expr * 3.4)) * (0.28 + expr * 0.25);
    }

    // Choke indicator & adaptive worker glow
    if (fifoGateMatRef.current) {
      fifoGateMatRef.current.emissiveIntensity = 0.2 + cong * (1.25 + 0.35 * Math.sin(t * 6));
    }
    if (adaptWorkerMatRef.current) {
      adaptWorkerMatRef.current.emissiveIntensity = 0.55 + expr * 1.45;
    }

    // Camera choreography + drag orbit
    const cp = smoothChapter.current;
    const dist = closeUp ? 8.1 : THREE.MathUtils.lerp(9.3, 8.2, Math.sin(cp * Math.PI));
    const theta = THREE.MathUtils.lerp(-0.42, 0.54, cp) + smoothYaw.current;
    const phi = THREE.MathUtils.clamp(THREE.MathUtils.lerp(0.84, 0.54, cp) + smoothPitch.current, 0.3, 1.16);
    camera.position.set(
      Math.sin(theta) * Math.sin(phi) * dist,
      Math.cos(phi) * dist + 0.35,
      Math.cos(theta) * Math.sin(phi) * dist,
    );
    camera.lookAt(0, 0.32, 0);

    if (rigRef.current) {
      rigRef.current.position.y = Math.sin(t * 0.72) * 0.022;
    }
  });

  const makeHandlers = (id: PipelineStageSpec['id']) =>
    interactive
      ? {
          onPointerOver: (e: { stopPropagation: () => void }) => {
            e.stopPropagation();
            setHoveredId(id);
          },
          onPointerOut: () => setHoveredId((prev) => (prev === id ? null : prev)),
          onClick: (e: { stopPropagation: () => void }) => {
            e.stopPropagation();
            onSelectStage?.(id);
          },
        }
      : {};

  return (
    <group>
      <group ref={rigRef}>
        {/* Honed Dark Basalt Instrument Plinth */}
        <RoundedBox args={[6.5, 0.22, 4.1]} radius={0.035} smoothness={3} position={[0, 0, 0]} receiveShadow>
          <meshStandardMaterial
            color="#191714"
            bumpMap={basaltBump}
            bumpScale={0.015}
            roughnessMap={basaltBump}
            roughness={0.82}
            metalness={0.2}
          />
        </RoundedBox>
        <lineSegments geometry={plinthEdges}>
          <lineBasicMaterial color={palette.brass} transparent opacity={0.38} />
        </lineSegments>

        {/* 1. Ingress Classifier Manifold (Left) */}
        <group position={[-2.35, 0.14, 0]} {...makeHandlers('ingress')}>
          <RoundedBox args={[0.72, 0.62, 1.48]} radius={0.03} smoothness={2} position={[0, 0.32, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              color={activeId === 'ingress' ? '#493c2a' : '#26231e'}
              bumpMap={basaltBump}
              bumpScale={0.01}
              roughness={0.62}
              metalness={0.32}
            />
          </RoundedBox>
          <mesh position={[0.37, 0.34, 0]}>
            <boxGeometry args={[0.04, 0.36, 0.96]} />
            <meshStandardMaterial
              color={palette.brass}
              emissive={palette.brass}
              emissiveIntensity={1.15}
              metalness={0.88}
              roughness={0.24}
              toneMapped={false}
            />
          </mesh>
          {activeId === 'ingress' && (
            <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.88, 0.94, 36]} />
              <meshBasicMaterial color={palette.brass} transparent opacity={0.85} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
          )}
        </group>

        {/* Ingress Splitter Conduit Tubes */}
        {[ingressSplitA, ingressSplitB].map((geo, idx) => (
          <mesh key={idx} geometry={geo}>
            <meshStandardMaterial color={palette.brass} metalness={0.82} roughness={0.28} />
          </mesh>
        ))}

        {/* 2. Lane A — FIFO Baseline Smoked-Glass Chute (z = -1.06) */}
        <group position={[0, 0.14, -1.06]} {...makeHandlers('fifo')}>
          {/* Recessed Obsidian Floor */}
          <mesh position={[0.08, 0.06, 0]} receiveShadow>
            <boxGeometry args={[3.72, 0.12, 0.68]} />
            <meshStandardMaterial color="#12110f" roughness={0.88} metalness={0.12} />
          </mesh>
          {/* Smoked-Glass Side Walls */}
          {[-0.35, 0.35].map((wz, i) => (
            <mesh key={i} position={[0.08, 0.28, wz]}>
              <boxGeometry args={[3.72, 0.38, 0.032]} />
              {lightweight ? (
                <meshStandardMaterial
                  color="#302b25"
                  roughnessMap={frostedRoughness}
                  roughness={0.28}
                  metalness={0.25}
                  transparent
                  opacity={0.44}
                />
              ) : (
                <meshPhysicalMaterial
                  color="#26231f"
                  roughnessMap={frostedRoughness}
                  roughness={0.22}
                  metalness={0.08}
                  transmission={0.62}
                  thickness={0.15}
                  transparent
                  opacity={0.58}
                />
              )}
            </mesh>
          ))}
          {/* FIFO Exit Bottleneck Choke Gate */}
          <mesh position={[1.48, 0.32, 0]}>
            <boxGeometry args={[0.08, 0.44, 0.74]} />
            <meshStandardMaterial
              ref={fifoGateMatRef}
              color="#7a6242"
              emissive={palette.brass}
              emissiveIntensity={0.4}
              metalness={0.78}
              roughness={0.3}
              toneMapped={false}
            />
          </mesh>
          {activeId === 'fifo' && (
            <mesh position={[0.08, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[3.9, 0.92]} />
              <meshBasicMaterial color={palette.brass} transparent opacity={0.18} side={THREE.DoubleSide} />
            </mesh>
          )}
        </group>

        {/* 3. Lane B — Adaptive Scheduler Chute + Rotating Brass Gate + Express Bypass Rail (z = +1.06) */}
        <group position={[0, 0.14, 1.06]} {...makeHandlers('adaptive')}>
          <mesh position={[0.08, 0.06, 0]} receiveShadow>
            <boxGeometry args={[3.72, 0.12, 0.68]} />
            <meshStandardMaterial color="#151310" roughness={0.85} metalness={0.16} />
          </mesh>
          {[-0.35, 0.35].map((wz, i) => (
            <mesh key={i} position={[0.08, 0.28, wz]}>
              <boxGeometry args={[3.72, 0.38, 0.032]} />
              {lightweight ? (
                <meshStandardMaterial
                  color="#363026"
                  roughnessMap={frostedRoughness}
                  roughness={0.26}
                  metalness={0.28}
                  transparent
                  opacity={0.48}
                />
              ) : (
                <meshPhysicalMaterial
                  color="#2c2720"
                  roughnessMap={frostedRoughness}
                  roughness={0.2}
                  metalness={0.12}
                  transmission={0.62}
                  thickness={0.15}
                  transparent
                  opacity={0.62}
                />
              )}
            </mesh>
          ))}
          {/* Sculpted Rotating Brushed-Brass Priority Routing Gate */}
          <group position={[-0.95, 0.34, 0]}>
            <mesh position={[0, 0, -0.4]}>
              <cylinderGeometry args={[0.06, 0.07, 0.66, 12]} />
              <meshStandardMaterial color={palette.brass} roughnessMap={brassRoughness} metalness={0.9} roughness={0.24} />
            </mesh>
            <mesh position={[0, 0, 0.4]}>
              <cylinderGeometry args={[0.06, 0.07, 0.66, 12]} />
              <meshStandardMaterial color={palette.brass} roughnessMap={brassRoughness} metalness={0.9} roughness={0.24} />
            </mesh>
            <mesh ref={gateRotorRef} position={[0, 0.16, 0]} castShadow>
              <boxGeometry args={[0.46, 0.06, 0.72]} />
              <meshStandardMaterial
                color={palette.brass}
                emissive={palette.brass}
                emissiveIntensity={0.85}
                roughnessMap={brassRoughness}
                metalness={0.9}
                roughness={0.22}
                toneMapped={false}
              />
            </mesh>
          </group>
          {activeId === 'adaptive' && (
            <mesh position={[0.08, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[3.9, 0.92]} />
              <meshBasicMaterial color={palette.brass} transparent opacity={0.22} side={THREE.DoubleSide} />
            </mesh>
          )}
        </group>

        {/* Elevated Twin Brushed-Brass Express Bypass Rails */}
        {[expressRailL, expressRailR].map((geo, idx) => (
          <mesh key={idx} geometry={geo}>
            <meshStandardMaterial
              color={palette.brass}
              emissive={palette.brass}
              emissiveIntensity={0.75}
              metalness={0.9}
              roughness={0.24}
              toneMapped={false}
            />
          </mesh>
        ))}

        {/* 4. Worker Pool Sink (Right) */}
        <group position={[2.35, 0.14, 0]} {...makeHandlers('workers')}>
          <RoundedBox args={[0.76, 0.56, 2.75]} radius={0.03} smoothness={2} position={[0, 0.28, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              color={activeId === 'workers' ? '#493c2a' : '#26231e'}
              bumpMap={basaltBump}
              bumpScale={0.01}
              roughness={0.62}
              metalness={0.32}
            />
          </RoundedBox>
          {/* Back Worker Node (FIFO) */}
          <mesh position={[0, 0.68, -0.9]} castShadow>
            <cylinderGeometry args={[0.2, 0.22, 0.26, 20]} />
            <meshStandardMaterial color="#585147" roughness={0.5} metalness={0.45} />
          </mesh>
          {/* Front Worker Node (Adaptive) */}
          <mesh position={[0, 0.68, 0.9]} castShadow>
            <cylinderGeometry args={[0.22, 0.24, 0.3, 20]} />
            <meshStandardMaterial
              ref={adaptWorkerMatRef}
              color={palette.brass}
              emissive={palette.brass}
              emissiveIntensity={1.1}
              roughnessMap={brassRoughness}
              metalness={0.88}
              roughness={0.24}
              toneMapped={false}
            />
          </mesh>
          {activeId === 'workers' && (
            <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[1.45, 1.52, 40]} />
              <meshBasicMaterial color={palette.brass} transparent opacity={0.82} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
          )}
        </group>

        {/* Instanced Event Payload Blocks — FIFO Lane A & Adaptive Lane B */}
        <instancedMesh ref={fifoMeshRef} args={[undefined, undefined, LANE_ITEM_COUNT]} castShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.34} metalness={0.48} />
        </instancedMesh>
        <instancedMesh ref={adaptMeshRef} args={[undefined, undefined, LANE_ITEM_COUNT]} castShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.28} metalness={0.62} />
        </instancedMesh>

        {/* 3D-Projected Telemetry Pill */}
        {interactive && activeStage && (
          <Html
            position={[
              activeStage.position[0],
              activeStage.position[1] + activeStage.pillOffsetY,
              activeStage.position[2],
            ]}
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
              <span>{activeStage.name}</span>
              <span style={{ color: '#c49a5d' }}>// {activeStage.metric}</span>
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
      <gridHelper args={[26, 26, '#463f35', '#1d1a16']} position={[0, -0.82, 0]} />
    </group>
  );
}

export default function PulseFlowScene3D({
  workload = 'burst',
  chapterProgress = 0,
  selectedStage = null,
  interactive = false,
  closeUp = false,
  paused = false,
  onSelectStage,
  onReady,
  fallback = null,
}: PulseFlowScene3DProps) {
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
        onPointerUp={() => {
          dragging.current.active = false;
        }}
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
          camera={{ position: [-3.9, 5.7, 7.1], fov: 33, near: 0.1, far: 48 }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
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

          <ambientLight intensity={0.28} color="#ded7c9" />
          <directionalLight position={[6, 9, 5]} intensity={2.25} color="#f5e6cf" castShadow />
          <directionalLight position={[-6, 4, -5]} intensity={1.05} color="#a9b5c4" />

          <Environment resolution={interactive ? 256 : 128} frames={1}>
            <Lightformer form="rect" intensity={2.4} color="#f5e6cf" position={[0, 7, 2]} scale={[9, 2.5, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={2.9} color="#d8a863" position={[6, 2, 3]} scale={[3, 7, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={1.45} color="#c2cbd6" position={[-6, 2, -2]} scale={[3.5, 6, 1]} target={[0, 0, 0]} />
          </Environment>

          <Suspense fallback={null}>
            <PulseFlowRig
              workload={workload}
              chapterProgress={chapterProgress}
              selectedStage={selectedStage}
              interactive={interactive}
              closeUp={closeUp}
              dragOrbit={dragOrbit}
              onSelectStage={onSelectStage}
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
