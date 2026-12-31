import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { palette } from '../palette';

export interface OptiTriageScene3DProps {
  noisy: boolean;
  activeStage: number;
  onReady?: () => void;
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

/**
 * Generates a stylized 3D architectural 468-landmark facial topography lattice
 * with distinct forehead & cheek microvascular ROI clusters for OptiTriage.
 */
function buildFacialMeshData() {
  const positions: number[] = [];
  const baseColors: number[] = [];
  const roiFlags: number[] = [];
  const linePositions: number[] = [];

  const stone = new THREE.Color(palette.stone);
  const dimStone = new THREE.Color('#665d50');
  const brass = new THREE.Color('#e0b16a');

  const cols = 20;
  const rows = 24;
  const grid: Array<Array<THREE.Vector3 | null>> = [];

  for (let r = 0; r < rows; r++) {
    const rowArr: Array<THREE.Vector3 | null> = [];
    const v = 1 - (r / (rows - 1)) * 2; // 1 top -> -1 chin
    for (let c = 0; c < cols; c++) {
      const u = (c / (cols - 1)) * 2 - 1; // -1 left -> 1 right

      // Tapered cranial + jaw oval contour
      const widthAtV = v > 0 ? 0.78 - v * 0.16 : 0.78 + v * 0.34;
      const nx = u / Math.max(0.24, widthAtV);
      const ny = v / 0.96;
      const oval = nx * nx + ny * ny;

      if (oval > 1.0) {
        rowArr.push(null);
        continue;
      }

      // Sculpted 3D facial relief: cranial dome + brow ridge + nose bridge + cheek contours + chin
      const baseDome = Math.sqrt(Math.max(0, 1 - oval)) * 0.72;
      const nose = Math.exp(-((u / 0.13) ** 2 + ((v + 0.04) / 0.28) ** 2)) * 0.26;
      const eyeL = Math.exp(-(((u + 0.26) / 0.13) ** 2 + ((v - 0.18) / 0.09) ** 2)) * -0.11;
      const eyeR = Math.exp(-(((u - 0.26) / 0.13) ** 2 + ((v - 0.18) / 0.09) ** 2)) * -0.11;
      const cheekL = Math.exp(-(((u + 0.32) / 0.22) ** 2 + ((v + 0.12) / 0.22) ** 2)) * 0.09;
      const cheekR = Math.exp(-(((u - 0.32) / 0.22) ** 2 + ((v + 0.12) / 0.22) ** 2)) * 0.09;
      const mouth = Math.exp(-((u / 0.2) ** 2 + ((v + 0.44) / 0.08) ** 2)) * 0.07;

      const x = u * 1.18;
      const y = v * 1.42;
      const z = baseDome + nose + eyeL + eyeR + cheekL + cheekR + mouth - 0.22;

      const pt = new THREE.Vector3(x, y, z);
      rowArr.push(pt);

      // Classify optical rPPG Regions of Interest (forehead + left/right cheeks)
      const isForeheadROI = Math.abs(u) < 0.38 && v > 0.34 && v < 0.68;
      const isCheekROI = Math.abs(Math.abs(u) - 0.34) < 0.18 && v > -0.26 && v < 0.05;
      const isROI = isForeheadROI || isCheekROI;

      positions.push(x, y, z);
      roiFlags.push(isROI ? 1 : 0);

      const col = isROI ? brass : oval > 0.72 ? dimStone : stone;
      baseColors.push(col.r, col.g, col.b);
    }
    grid.push(rowArr);
  }

  // Build crisp topological wireframe lattice connecting neighboring landmarks
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const curr = grid[r][c];
      if (!curr) continue;
      if (c + 1 < cols && grid[r][c + 1]) {
        const next = grid[r][c + 1]!;
        linePositions.push(curr.x, curr.y, curr.z, next.x, next.y, next.z);
      }
      if (r + 1 < rows && grid[r + 1][c]) {
        const down = grid[r + 1][c]!;
        linePositions.push(curr.x, curr.y, curr.z, down.x, down.y, down.z);
      }
    }
  }

  return {
    positions: new Float32Array(positions),
    basePositions: new Float32Array(positions),
    colors: new Float32Array(baseColors),
    roiFlags: new Float32Array(roiFlags),
    linePositions: new Float32Array(linePositions),
    count: positions.length / 3,
  };
}

function FacialPulseMesh({
  noisy,
  activeStage,
  dragOrbit,
  onReady,
}: {
  noisy: boolean;
  activeStage: number;
  dragOrbit: React.MutableRefObject<{ yaw: number; pitch: number }>;
  onReady?: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const scanRingRef = useRef<THREE.Mesh>(null);
  const roiGlowMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const readySent = useRef(false);

  const meshData = useMemo(() => buildFacialMeshData(), []);

  const { pointsGeo, lineGeo } = useMemo(() => {
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(meshData.positions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(meshData.colors, 3));
    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute('position', new THREE.BufferAttribute(meshData.linePositions, 3));
    return { pointsGeo: pGeo, lineGeo: lGeo };
  }, [meshData]);

  useEffect(() => {
    return () => {
      pointsGeo.dispose();
      lineGeo.dispose();
    };
  }, [pointsGeo, lineGeo]);

  const smoothYaw = useRef(0);
  const smoothPitch = useRef(0);
  const smoothNoisy = useRef(noisy ? 1 : 0);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();

    if (!readySent.current) {
      readySent.current = true;
      onReady?.();
    }

    smoothNoisy.current = THREE.MathUtils.damp(smoothNoisy.current, noisy ? 1 : 0, 5.5, delta);
    smoothYaw.current = THREE.MathUtils.damp(smoothYaw.current, dragOrbit.current.yaw, 5.5, delta);
    smoothPitch.current = THREE.MathUtils.damp(smoothPitch.current, dragOrbit.current.pitch, 5.5, delta);

    // 72 BPM = 1.2 Hz cardiac pulse beat
    const phase = (t * 1.2) * Math.PI * 2;
    const beat =
      Math.exp(-((Math.sin(phase * 0.5) ** 2) * 18)) +
      Math.exp(-((Math.sin((phase - 0.9) * 0.5) ** 2) * 28)) * 0.42;

    // Subtle jitter on the landmark coordinates when motion noise is injected
    const posAttr = pointsGeo.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const base = meshData.basePositions;
    const nAmt = smoothNoisy.current;

    for (let i = 0; i < meshData.count; i++) {
      const idx = i * 3;
      const isRoi = meshData.roiFlags[i] > 0.5;
      const pulseLift = isRoi ? beat * 0.055 * (1 - nAmt * 0.7) : beat * 0.012;
      const jitterX = nAmt > 0.01 ? Math.sin(t * 24 + i * 1.7) * 0.065 * nAmt : 0;
      const jitterY = nAmt > 0.01 ? Math.cos(t * 21 + i * 2.3) * 0.055 * nAmt : 0;
      arr[idx] = base[idx] + jitterX;
      arr[idx + 1] = base[idx + 1] + jitterY;
      arr[idx + 2] = base[idx + 2] + pulseLift;
    }
    posAttr.needsUpdate = true;

    if (groupRef.current) {
      const noiseShake = nAmt * Math.sin(t * 16) * 0.09;
      groupRef.current.rotation.y = smoothYaw.current + Math.sin(t * 0.5) * 0.16 + noiseShake;
      groupRef.current.rotation.x = smoothPitch.current + Math.cos(t * 0.4) * 0.05;
    }

    if (scanRingRef.current) {
      scanRingRef.current.position.y = Math.sin(t * 1.1) * 1.05;
      scanRingRef.current.rotation.z = t * 0.4;
    }

    if (roiGlowMatRef.current) {
      roiGlowMatRef.current.opacity = noisy ? 0.18 + Math.sin(t * 14) * 0.12 : 0.42 + beat * 0.42;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Topological Facial Wireframe Lattice */}
      <lineSegments geometry={lineGeo}>
        <lineBasicMaterial
          color={noisy ? '#7c7366' : '#a69b88'}
          transparent
          opacity={noisy ? 0.22 : 0.3}
        />
      </lineSegments>

      {/* Glowing 468-Style Facial Landmarks & Highlighted Forehead/Cheek ROIs */}
      <points geometry={pointsGeo}>
        <pointsMaterial
          size={0.055}
          vertexColors
          transparent
          opacity={0.95}
          sizeAttenuation
          toneMapped={false}
        />
      </points>

      {/* Highlighted Optical Forehead ROI Patch */}
      <mesh position={[0, 0.72, 0.56]}>
        <planeGeometry args={[0.74, 0.32]} />
        <meshBasicMaterial
          ref={roiGlowMatRef}
          color={noisy ? '#a69b88' : palette.brass}
          transparent
          opacity={0.5}
          side={THREE.DoubleSide}
          wireframe
          toneMapped={false}
        />
      </mesh>

      {/* Horizontal Optical Calibration Scan Ring */}
      <mesh ref={scanRingRef} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.32, 1.345, 64]} />
        <meshBasicMaterial
          color={noisy ? '#8e8474' : palette.brass}
          transparent
          opacity={0.42}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      {/* 3D-Projected ROI Telemetry Callout */}
      <Html position={[0.92, 0.76, 0.4]} center distanceFactor={6.2} style={{ pointerEvents: 'none' }}>
        <div
          style={{
            padding: '3px 7px',
            background: 'rgba(12, 12, 11, 0.9)',
            border: `1px solid ${noisy ? 'rgba(222,215,201,0.35)' : '#c49a5d'}`,
            color: noisy ? '#a69b88' : '#ded7c9',
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: '9.5px',
            letterSpacing: '0.09em',
            whiteSpace: 'nowrap',
          }}
        >
          {noisy
            ? 'ROI LOCK // UNSTABLE'
            : activeStage === 0
              ? '468-PT MESH // LOCKED'
              : 'ROI FOREHEAD // 72 BPM'}
        </div>
      </Html>
    </group>
  );
}

export default function OptiTriageScene3D({ noisy, activeStage, onReady }: OptiTriageScene3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  const dragOrbit = useRef({ yaw: 0, pitch: 0 });
  const dragging = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '120px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (contextLost) return null;

  return (
    <SceneErrorBoundary fallback={null}>
      <div
        ref={hostRef}
        data-cursor="drag"
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          cursor: 'grab',
          touchAction: 'none',
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          dragging.current = { active: true, x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!dragging.current.active) return;
          const dx = e.clientX - dragging.current.x;
          const dy = e.clientY - dragging.current.y;
          dragging.current.x = e.clientX;
          dragging.current.y = e.clientY;
          dragOrbit.current.yaw = THREE.MathUtils.clamp(dragOrbit.current.yaw + dx * 0.008, -1.1, 1.1);
          dragOrbit.current.pitch = THREE.MathUtils.clamp(dragOrbit.current.pitch + dy * 0.006, -0.45, 0.45);
        }}
        onPointerUp={() => { dragging.current.active = false; }}
        onPointerLeave={() => { dragging.current.active = false; }}
      >
        <Canvas
          frameloop={visible ? 'always' : 'never'}
          dpr={[1, 1.75]}
          camera={{ position: [0, 0.05, 4.65], fov: 36, near: 0.1, far: 30 }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
          }}
        >
          <color attach="background" args={['#100f0d']} />
          <fogExp2 attach="fog" args={['#100f0d', 0.06]} />

          <Suspense fallback={null}>
            <FacialPulseMesh noisy={noisy} activeStage={activeStage} dragOrbit={dragOrbit} onReady={onReady} />
          </Suspense>

          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={0.95} luminanceSmoothing={0.28} intensity={0.48} />
            <Noise opacity={0.02} />
            <Vignette eskil={false} offset={0.24} darkness={0.5} />
          </EffectComposer>
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
