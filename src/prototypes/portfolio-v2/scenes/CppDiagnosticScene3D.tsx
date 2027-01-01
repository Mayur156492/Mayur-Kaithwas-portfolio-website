import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Html, Lightformer, RoundedBox } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { palette } from '../palette';
import { usePbrTextures } from '../stage/usePbrTextures';
import {
  AST_NODES,
  DIAGNOSTIC_CASES,
  type AstNodeSpec,
  type DiagnosticCaseId,
} from '../cppDiagnosticData';

export interface CppDiagnosticScene3DProps {
  diagnosticCase?: DiagnosticCaseId;
  chapterProgress?: number | React.RefObject<number>;
  selectedNode?: AstNodeSpec['id'] | null;
  interactive?: boolean;
  closeUp?: boolean;
  paused?: boolean;
  onSelectNode?: (id: AstNodeSpec['id']) => void;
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

export function CppDiagnosticPrism({
  diagnosticCase,
  chapterProgress,
  selectedNode,
  interactive,
  closeUp,
  lightweight = false,
  dragOrbit,
  onSelectNode,
  onReady,
}: {
  diagnosticCase: DiagnosticCaseId;
  chapterProgress: number | React.RefObject<number>;
  selectedNode: AstNodeSpec['id'] | null;
  interactive: boolean;
  closeUp: boolean;
  lightweight?: boolean;
  dragOrbit: React.MutableRefObject<{ yaw: number; pitch: number }>;
  onSelectNode?: (id: AstNodeSpec['id']) => void;
  onReady?: () => void;
}) {
  const { camera } = useThree();
  const { basaltBump, brassRoughness, frostedRoughness } = usePbrTextures([3, 2]);
  const [hoveredId, setHoveredId] = useState<AstNodeSpec['id'] | null>(null);
  const readySent = useRef(false);

  const sceneGroupRef = useRef<THREE.Group>(null);
  const scanPlaneRef = useRef<THREE.Group>(null);
  const argShardLeftRef = useRef<THREE.Mesh>(null);
  const argShardRightRef = useRef<THREE.Mesh>(null);
  const candidatePrismRef = useRef<THREE.Mesh>(null);
  const diagnosticPulseRef = useRef<THREE.Mesh>(null);
  const fixPulseRef = useRef<THREE.Mesh>(null);

  const tmpPos = useMemo(() => new THREE.Vector3(), []);

  const activeCase = useMemo(
    () => DIAGNOSTIC_CASES.find((c) => c.id === diagnosticCase) ?? DIAGNOSTIC_CASES[0],
    [diagnosticCase],
  );

  const {
    plinthEdges,
    astBranchA,
    astBranchB,
    astLeafL,
    astLeafR,
    diagCurve,
    diagTube,
    fixDropCurve,
    fixDropTube,
  } = useMemo(() => {
    const box = new THREE.BoxGeometry(6.24, 0.24, 3.84);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();

    const mkTube = (pts: THREE.Vector3[], radius = 0.022) =>
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, radius, 8, false);

    const bA = mkTube([
      new THREE.Vector3(-1.25, 1.56, 0),
      new THREE.Vector3(-1.72, 1.26, -0.18),
      new THREE.Vector3(-2.02, 0.96, -0.3),
    ]);
    const bB = mkTube([
      new THREE.Vector3(-1.25, 1.56, 0),
      new THREE.Vector3(-0.92, 1.26, 0.14),
      new THREE.Vector3(-0.68, 0.96, 0.22),
    ]);
    const lL = mkTube([
      new THREE.Vector3(-2.02, 0.96, -0.3),
      new THREE.Vector3(-2.14, 0.68, -0.36),
      new THREE.Vector3(-2.2, 0.42, -0.4),
    ]);
    const lR = mkTube([
      new THREE.Vector3(-0.68, 0.96, 0.22),
      new THREE.Vector3(-0.58, 0.7, 0.34),
      new THREE.Vector3(-0.52, 0.42, 0.42),
    ]);

    const dCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, 0.48, 0.38),
      new THREE.Vector3(0.42, 1.38, 0.22),
      new THREE.Vector3(1.12, 1.48, 0.08),
      new THREE.Vector3(1.52, 1.2, 0),
    ]);
    const dTube = new THREE.TubeGeometry(dCurve, 44, 0.028, 10, false);

    const fCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.72, 0.94, 0),
      new THREE.Vector3(1.72, 0.62, 0),
      new THREE.Vector3(1.72, 0.34, 0),
    ]);
    const fTube = new THREE.TubeGeometry(fCurve, 16, 0.022, 8, false);

    return {
      plinthEdges: edges,
      astBranchA: bA,
      astBranchB: bB,
      astLeafL: lL,
      astLeafR: lR,
      diagCurve: dCurve,
      diagTube: dTube,
      fixDropCurve: fCurve,
      fixDropTube: fTube,
    };
  }, []);

  useEffect(() => {
    return () => {
      plinthEdges.dispose();
      astBranchA.dispose();
      astBranchB.dispose();
      astLeafL.dispose();
      astLeafR.dispose();
      diagTube.dispose();
      fixDropTube.dispose();
      document.body.style.cursor = '';
    };
  }, [plinthEdges, astBranchA, astBranchB, astLeafL, astLeafR, diagTube, fixDropTube]);

  useEffect(() => {
    if (!interactive) return;
    document.body.style.cursor = hoveredId ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hoveredId, interactive]);

  const smoothYaw = useRef(0);
  const smoothPitch = useRef(0);
  const smoothChapter = useRef(0);
  const smoothFracture = useRef(activeCase.fractureShift);

  const activeId = hoveredId ?? selectedNode;
  const activeNode = useMemo(
    () => AST_NODES.find((n) => n.id === activeId) ?? null,
    [activeId],
  );

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();

    if (!readySent.current) {
      readySent.current = true;
      onReady?.();
    }

    const targetChapter = typeof chapterProgress === 'number' ? chapterProgress : (chapterProgress.current ?? 0);
    smoothChapter.current = THREE.MathUtils.damp(smoothChapter.current, targetChapter, 4.8, delta);
    smoothFracture.current = THREE.MathUtils.damp(smoothFracture.current, activeCase.fractureShift, 5, delta);
    smoothYaw.current = THREE.MathUtils.damp(smoothYaw.current, dragOrbit.current.yaw, 5.5, delta);
    smoothPitch.current = THREE.MathUtils.damp(smoothPitch.current, dragOrbit.current.pitch, 5.5, delta);

    const frac = smoothFracture.current;

    // Sweeping vertical brushed-brass AST parser scan plane
    if (scanPlaneRef.current) {
      scanPlaneRef.current.position.y = 0.98 + Math.sin(t * 0.95) * 0.72;
    }

    // Fractured Offending Argument node halves oscillate gently by active error severity
    const jitter = Math.sin(t * 3.6) * 0.025;
    if (argShardLeftRef.current) {
      argShardLeftRef.current.position.x = -frac * 0.55 - jitter;
      argShardLeftRef.current.rotation.z = frac * 0.48;
    }
    if (argShardRightRef.current) {
      argShardRightRef.current.position.x = frac * 0.55 + jitter;
      argShardRightRef.current.rotation.z = -frac * 0.48;
    }

    // Slowly rotating Candidate Signature Prism
    if (candidatePrismRef.current) {
      candidatePrismRef.current.rotation.y = t * 0.45;
      candidatePrismRef.current.position.y = 0.04 * Math.sin(t * 1.4);
    }

    // Luminous diagnostic pulse travelling from mismatched arg -> candidate signature -> fix pedestal
    if (diagnosticPulseRef.current) {
      const u = (t * 0.56) % 1;
      diagCurve.getPointAt(u, tmpPos);
      diagnosticPulseRef.current.position.copy(tmpPos);
      diagnosticPulseRef.current.scale.setScalar(0.06 + 0.022 * Math.sin(u * Math.PI));
    }
    if (fixPulseRef.current) {
      const u = (t * 0.56 + 0.48) % 1;
      fixDropCurve.getPointAt(u, tmpPos);
      fixPulseRef.current.position.copy(tmpPos);
      fixPulseRef.current.scale.setScalar(0.048 + 0.014 * Math.sin(u * Math.PI));
    }

    // Camera choreography + drag orbit
    const cp = smoothChapter.current;
    const dist = closeUp ? 7.8 : THREE.MathUtils.lerp(8.9, 7.9, Math.sin(cp * Math.PI));
    const theta = THREE.MathUtils.lerp(-0.36, 0.46, cp) + smoothYaw.current;
    const phi = THREE.MathUtils.clamp(THREE.MathUtils.lerp(1.02, 0.72, cp) + smoothPitch.current, 0.36, 1.24);
    camera.position.set(
      Math.sin(theta) * Math.sin(phi) * dist,
      Math.cos(phi) * dist + 0.78,
      Math.cos(theta) * Math.sin(phi) * dist,
    );
    camera.lookAt(0.18, 0.82, 0);

    if (sceneGroupRef.current) {
      sceneGroupRef.current.position.y = Math.sin(t * 0.68) * 0.02;
    }
  });

  const makeHandlers = (id: AstNodeSpec['id']) =>
    interactive
      ? {
          onPointerOver: (e: { stopPropagation: () => void }) => {
            e.stopPropagation();
            setHoveredId(id);
          },
          onPointerOut: () => setHoveredId((prev) => (prev === id ? null : prev)),
          onClick: (e: { stopPropagation: () => void }) => {
            e.stopPropagation();
            onSelectNode?.(id);
          },
        }
      : {};

  return (
    <group>
      <group ref={sceneGroupRef}>
        {/* Honed Dark Basalt Compiler Workbench Plinth */}
        <RoundedBox args={[6.2, 0.22, 3.8]} radius={0.035} smoothness={3} position={[0, 0, 0]} receiveShadow>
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

        {/* AST Hierarchy Metallic Connecting Tubes */}
        {[astBranchA, astBranchB, astLeafL, astLeafR].map((geo, idx) => (
          <mesh key={idx} geometry={geo}>
            <meshStandardMaterial color="#8f8576" metalness={0.78} roughness={0.32} />
          </mesh>
        ))}

        {/* 1. CallExpr Root Prism (Top Left) */}
        <group position={[-1.25, 1.56, 0]} {...makeHandlers('call')}>
          <mesh castShadow>
            <cylinderGeometry args={[0.32, 0.36, 0.3, 8]} />
            <meshStandardMaterial
              color={activeId === 'call' ? '#584831' : '#292520'}
              bumpMap={basaltBump}
              bumpScale={0.01}
              roughness={0.52}
              metalness={0.36}
            />
          </mesh>
          <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.28, 0.024, 10, 28]} />
            <meshStandardMaterial
              color={palette.brass}
              emissive={palette.brass}
              emissiveIntensity={activeId === 'call' ? 1.8 : 0.75}
              metalness={0.9}
              roughness={0.22}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Secondary Structural AST Nodes (FunctionId + ArgList + Healthy Leaf) */}
        <mesh position={[-2.02, 0.96, -0.3]} castShadow>
          <octahedronGeometry args={[0.22, 0]} />
          {lightweight ? (
            <meshStandardMaterial color="#463f36" roughnessMap={frostedRoughness} roughness={0.28} metalness={0.35} transparent opacity={0.78} />
          ) : (
            <meshPhysicalMaterial
              color="#35302a"
              roughnessMap={frostedRoughness}
              roughness={0.2}
              metalness={0.14}
              transmission={0.58}
              thickness={0.28}
              transparent
              opacity={0.8}
            />
          )}
        </mesh>
        <mesh position={[-0.68, 0.96, 0.22]} castShadow>
          <octahedronGeometry args={[0.22, 0]} />
          {lightweight ? (
            <meshStandardMaterial color="#4c4338" roughnessMap={frostedRoughness} roughness={0.26} metalness={0.38} transparent opacity={0.8} />
          ) : (
            <meshPhysicalMaterial
              color="#3c352d"
              roughnessMap={frostedRoughness}
              roughness={0.2}
              metalness={0.18}
              transmission={0.58}
              thickness={0.28}
              transparent
              opacity={0.82}
            />
          )}
        </mesh>
        <mesh position={[-2.2, 0.42, -0.4]} castShadow>
          <boxGeometry args={[0.28, 0.24, 0.28]} />
          <meshStandardMaterial color="#464037" roughness={0.62} metalness={0.32} />
        </mesh>

        {/* 2. Offending Mismatched Argument Node (Fractured Split Prism + Glowing Core) */}
        <group position={[-0.52, 0.42, 0.42]} {...makeHandlers('arg')}>
          <mesh ref={argShardLeftRef} position={[-0.08, 0, 0]} castShadow>
            <boxGeometry args={[0.18, 0.34, 0.28]} />
            <meshStandardMaterial
              color={activeId === 'arg' ? palette.brass : '#524433'}
              roughnessMap={brassRoughness}
              metalness={0.72}
              roughness={0.32}
            />
          </mesh>
          <mesh ref={argShardRightRef} position={[0.08, 0, 0]} castShadow>
            <boxGeometry args={[0.18, 0.34, 0.28]} />
            <meshStandardMaterial
              color={activeId === 'arg' ? palette.brass : '#524433'}
              roughnessMap={brassRoughness}
              metalness={0.72}
              roughness={0.32}
            />
          </mesh>
          {/* Glowing Diagnostic Fault Core */}
          <mesh>
            <octahedronGeometry args={[0.13, 0]} />
            <meshStandardMaterial
              color="#f3c578"
              emissive={palette.brass}
              emissiveIntensity={activeId === 'arg' ? 2.4 : 1.75}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, -0.26, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.3, 0.36, 28]} />
            <meshBasicMaterial color={palette.brass} transparent opacity={activeId === 'arg' ? 0.92 : 0.45} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
        </group>

        {/* Sweeping Brushed-Brass AST Parser Scan Plane */}
        <group ref={scanPlaneRef} position={[-1.32, 0.98, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.55, 1.85]} />
            <meshBasicMaterial color={palette.brass} transparent opacity={0.075} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0, 0.925]}>
            <boxGeometry args={[2.55, 0.018, 0.018]} />
            <meshBasicMaterial color={palette.brass} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, -0.925]}>
            <boxGeometry args={[2.55, 0.018, 0.018]} />
            <meshBasicMaterial color={palette.brass} toneMapped={false} />
          </mesh>
        </group>

        {/* 3. Candidate Signature Smoked-Glass Crystal Prism (Upper Right) */}
        <group position={[1.72, 1.18, 0]} {...makeHandlers('candidate')}>
          <mesh ref={candidatePrismRef} castShadow>
            <octahedronGeometry args={[0.42, 0]} />
            {lightweight ? (
              <meshStandardMaterial
                color={activeId === 'candidate' ? '#8c6e44' : '#4d4438'}
                roughnessMap={frostedRoughness}
                roughness={0.24}
                metalness={0.48}
                transparent
                opacity={0.84}
              />
            ) : (
              <meshPhysicalMaterial
                color={activeId === 'candidate' ? '#7c623d' : '#3a342c'}
                roughnessMap={frostedRoughness}
                roughness={0.18}
                metalness={0.28}
                transmission={0.62}
                thickness={0.4}
                transparent
                opacity={0.86}
              />
            )}
          </mesh>
          {/* Floating Brass Equatorial Verification Ring */}
          <mesh rotation={[Math.PI / 2.2, 0.25, 0]}>
            <torusGeometry args={[0.54, 0.022, 12, 36]} />
            <meshStandardMaterial
              color={palette.brass}
              emissive={palette.brass}
              emissiveIntensity={activeId === 'candidate' ? 2.0 : 1.15}
              metalness={0.9}
              roughness={0.22}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* 4. Diagnostic Fix Synthesizer Pedestal (Lower Right) */}
        <group position={[1.72, 0.26, 0]} {...makeHandlers('fix')}>
          <RoundedBox args={[0.92, 0.26, 0.92]} radius={0.03} smoothness={2} castShadow receiveShadow>
            <meshStandardMaterial
              color={activeId === 'fix' ? '#4f402b' : '#26231e'}
              bumpMap={basaltBump}
              bumpScale={0.012}
              roughness={0.58}
              metalness={0.34}
            />
          </RoundedBox>
          <mesh position={[0, 0.145, 0]}>
            <boxGeometry args={[0.62, 0.03, 0.62]} />
            <meshStandardMaterial
              color={palette.brass}
              emissive={palette.brass}
              emissiveIntensity={activeId === 'fix' ? 2.1 : 1.05}
              roughnessMap={brassRoughness}
              metalness={0.9}
              roughness={0.22}
              toneMapped={false}
            />
          </mesh>
          {activeId === 'fix' && (
            <mesh position={[0, -0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.68, 0.74, 32]} />
              <meshBasicMaterial color={palette.brass} transparent opacity={0.85} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
          )}
        </group>

        {/* Luminous Curved Diagnostic Arc & Fix Drop Conduit */}
        <mesh geometry={diagTube}>
          <meshStandardMaterial
            color={palette.brass}
            emissive={palette.brass}
            emissiveIntensity={1.35}
            transparent
            opacity={0.9}
            toneMapped={false}
          />
        </mesh>
        <mesh geometry={fixDropTube}>
          <meshStandardMaterial
            color={palette.brass}
            emissive={palette.brass}
            emissiveIntensity={0.85}
            transparent
            opacity={0.8}
            toneMapped={false}
          />
        </mesh>

        {/* Travelling Verification Pulses */}
        <mesh ref={diagnosticPulseRef}>
          <sphereGeometry args={[1, 14, 14]} />
          <meshBasicMaterial color="#ffe2aa" toneMapped={false} />
        </mesh>
        <mesh ref={fixPulseRef}>
          <sphereGeometry args={[1, 12, 12]} />
          <meshBasicMaterial color="#ffe2aa" toneMapped={false} />
        </mesh>

        {/* 3D-Projected Telemetry Pill */}
        {interactive && activeNode && (
          <Html
            position={[
              activeNode.position[0],
              activeNode.position[1] + activeNode.pillOffsetY,
              activeNode.position[2],
            ]}
            center
            distanceFactor={8.0}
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
              <span>{activeNode.name}</span>
              <span style={{ color: '#c49a5d' }}>
                // {activeNode.id === 'arg' ? activeCase.shortDiff : activeNode.role}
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
      <gridHelper args={[26, 26, '#463f35', '#1d1a16']} position={[0, -0.82, 0]} />
    </group>
  );
}

export default function CppDiagnosticScene3D({
  diagnosticCase = 'ptr-ref',
  chapterProgress = 0,
  selectedNode = null,
  interactive = false,
  closeUp = false,
  paused = false,
  onSelectNode,
  onReady,
  fallback = null,
}: CppDiagnosticScene3DProps) {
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
            dragOrbit.current.pitch = THREE.MathUtils.clamp(dragOrbit.current.pitch - dy * 0.005, -0.32, 0.32);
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
          camera={{ position: [-3.2, 4.9, 7.6], fov: 33, near: 0.1, far: 48 }}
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
          <directionalLight position={[-6, 4, -5]} intensity={1.1} color="#a9b5c4" />

          <Environment resolution={interactive ? 256 : 128} frames={1}>
            <Lightformer form="rect" intensity={2.4} color="#f5e6cf" position={[0, 7, 2]} scale={[9, 2.5, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={2.9} color="#d8a863" position={[6, 2, 3]} scale={[3, 7, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={1.5} color="#c2cbd6" position={[-6, 2, -2]} scale={[3.5, 6, 1]} target={[0, 0, 0]} />
          </Environment>

          <Suspense fallback={null}>
            <CppDiagnosticPrism
              diagnosticCase={diagnosticCase}
              chapterProgress={chapterProgress}
              selectedNode={selectedNode}
              interactive={interactive}
              closeUp={closeUp}
              dragOrbit={dragOrbit}
              onSelectNode={onSelectNode}
              onReady={handleReady}
            />
          </Suspense>

          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={1.06} luminanceSmoothing={0.26} intensity={0.58} />
            <Noise opacity={0.022} />
            <Vignette eskil={false} offset={0.22} darkness={0.54} />
          </EffectComposer>
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
