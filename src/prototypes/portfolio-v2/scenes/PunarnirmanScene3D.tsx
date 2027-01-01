import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Html, Lightformer, RoundedBox } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { palette } from '../palette';
import { usePbrTextures } from '../stage/usePbrTextures';
import {
  isParcelDeferred,
  PARCELS,
  type CostShockLevel,
  type LightingMode,
} from '../planningData';

export interface PunarnirmanScene3DProps {
  delayed?: boolean;
  costShock?: CostShockLevel;
  angle: number;
  chapterProgress?: number;
  selectedParcel?: string | null;
  lightingMode?: LightingMode;
  interactive?: boolean;
  closeUp?: boolean;
  paused?: boolean;
  onSelectParcel?: (id: string) => void;
  onReady?: () => void;
  fallback?: ReactNode;
}

const SCALE = 5.4 / 160;

const hatchedVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const hatchedFragment = /* glsl */ `
  uniform float uReveal;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    float diag = fract((vUv.x + vUv.y) * 8.0 - uTime * 0.14);
    float stripe = smoothstep(0.32, 0.38, diag) - smoothstep(0.72, 0.78, diag);
    float borderX = step(vUv.x, 0.08) + step(0.92, vUv.x);
    float borderY = step(vUv.y, 0.08) + step(0.92, vUv.y);
    float border = clamp(borderX + borderY, 0.0, 1.0);

    vec3 basePad = vec3(0.42, 0.29, 0.12);
    vec3 glowBrass = vec3(1.55, 1.18, 0.62);
    vec3 col = mix(basePad, glowBrass, clamp(stripe * 0.88 + border, 0.0, 1.0));
    float alpha = (0.45 + 0.55 * clamp(stripe + border, 0.0, 1.0)) * uReveal;
    gl_FragColor = vec4(col, alpha);
  }
`;

class CanvasErrorBoundary extends Component<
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

interface InternalProps {
  costShock: CostShockLevel;
  angle: number;
  chapterProgress: number;
  selectedParcel: string | null;
  lightingMode: LightingMode;
  interactive: boolean;
  closeUp: boolean;
  lightweight?: boolean;
  dragOrbit: React.MutableRefObject<{ yaw: number; pitch: number }>;
  onSelectParcel?: (id: string) => void;
  onReady?: () => void;
}

export function MaquetteWorld({
  costShock,
  angle,
  chapterProgress,
  selectedParcel,
  lightingMode,
  interactive,
  closeUp,
  lightweight = false,
  dragOrbit,
  onSelectParcel,
  onReady,
}: InternalProps) {
  const { camera } = useThree();
  const { brassRoughness, basaltBump } = usePbrTextures([3, 3]);
  const [hoveredLot, setHoveredLot] = useState<string | null>(null);
  const readySent = useRef(false);

  const boardRef = useRef<THREE.Group>(null);
  const sunLightRef = useRef<THREE.DirectionalLight>(null);
  const towerRefs = useRef<Record<string, THREE.Group | null>>({});

  // Independent spring animation state for each Phase-1 addition (B2 & C2)
  const springStates = useRef<Record<string, { val: number; vel: number }>>({
    b2: { val: isParcelDeferred(PARCELS[4], costShock) ? 1 : 0, vel: 0 },
    c2: { val: isParcelDeferred(PARCELS[7], costShock) ? 1 : 0, vel: 0 },
  });

  const hatchUniforms = useMemo<Record<string, { uReveal: { value: number }; uTime: { value: number } }>>(
    () => ({
      b2: { uReveal: { value: 0 }, uTime: { value: 0 } },
      c2: { uReveal: { value: 0 }, uTime: { value: 0 } },
    }),
    [],
  );

  const smoothYaw = useRef(THREE.MathUtils.degToRad(angle));
  const smoothPitch = useRef(0);
  const smoothChapter = useRef(chapterProgress);
  const smoothSun = useRef(lightingMode === 'low-sun' ? 1 : 0);

  const mappedLots = useMemo(
    () =>
      PARCELS.map((lot) => {
        const w = lot.w * SCALE;
        const d = lot.d * SCALE;
        const h = lot.h * SCALE * 1.18;
        const cx = (lot.x + lot.w / 2 - 80) * SCALE;
        const cz = (lot.y + lot.d / 2 - 80) * SCALE;
        const floors = Math.max(2, Math.round(lot.h / 7));
        return { ...lot, w, d, h, cx, cz, floors };
      }),
    [],
  );

  const plinthEdgeGeo = useMemo(() => {
    const box = new THREE.BoxGeometry(5.68, 0.28, 5.68);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    return edges;
  }, []);

  useEffect(() => {
    return () => {
      plinthEdgeGeo.dispose();
      document.body.style.cursor = '';
    };
  }, [plinthEdgeGeo]);

  useEffect(() => {
    if (!interactive) return;
    document.body.style.cursor = hoveredLot ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hoveredLot, interactive]);

  const activeParcelId = hoveredLot ?? selectedParcel;
  const activeParcel = useMemo(
    () => mappedLots.find((l) => l.id === activeParcelId) ?? null,
    [activeParcelId, mappedLots],
  );

  const studioSunColor = useMemo(() => new THREE.Color('#f6e7ce'), []);
  const lowSunColor = useMemo(() => new THREE.Color('#f4b466'), []);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();

    if (!readySent.current) {
      readySent.current = true;
      onReady?.();
    }

    // Independent spring-damper physics per addition tower
    const stiffness = 140;
    const damping = 16.5;
    let totalDeferred = 0;

    mappedLots.forEach((lot) => {
      if (lot.kind !== 'addition') return;
      const target = isParcelDeferred(lot, costShock) ? 1 : 0;
      const st = springStates.current[lot.id];
      const force = (target - st.val) * stiffness;
      st.vel += (force - st.vel * damping) * delta;
      st.val = THREE.MathUtils.clamp(st.val + st.vel * delta, -0.06, 1.06);
      const clamped = THREE.MathUtils.clamp(st.val, 0, 1);
      totalDeferred += clamped * 0.5;

      const u = hatchUniforms[lot.id];
      if (u) {
        u.uReveal.value = THREE.MathUtils.smoothstep(clamped, 0.2, 0.92);
        u.uTime.value = t;
      }

      const grp = towerRefs.current[lot.id];
      if (grp) {
        const rise = Math.max(0.001, 1 - clamped);
        const focusLift = activeParcelId === lot.id && rise > 0.5 ? 0.06 : 0;
        grp.scale.y = rise;
        grp.position.y = 0.14 + focusLift;
        grp.visible = rise > 0.015;
      }
    });

    // Subtle lift on hovered/selected existing buildings too
    mappedLots.forEach((lot) => {
      if (lot.kind === 'addition') return;
      const grp = towerRefs.current[lot.id];
      if (!grp) return;
      const focusLift = activeParcelId === lot.id ? 0.065 : 0;
      grp.position.y = THREE.MathUtils.damp(grp.position.y, 0.14 + focusLift, 10, delta);
    });

    // Smooth sun-angle sweep between Studio & dramatic Low Sun shadows
    smoothSun.current = THREE.MathUtils.damp(
      smoothSun.current,
      lightingMode === 'low-sun' ? 1 : 0,
      4.2,
      delta,
    );
    if (sunLightRef.current) {
      const s = smoothSun.current;
      sunLightRef.current.position.set(
        THREE.MathUtils.lerp(6.5, 10.5, s),
        THREE.MathUtils.lerp(9.5, 3.8, s),
        THREE.MathUtils.lerp(5.5, -2.8, s),
      );
      sunLightRef.current.intensity = THREE.MathUtils.lerp(2.4, 3.2, s);
      sunLightRef.current.color.copy(studioSunColor).lerp(lowSunColor, s);
    }

    // Chapter-synced camera choreography + drag-orbit inertia
    smoothChapter.current = THREE.MathUtils.damp(smoothChapter.current, chapterProgress, 4.8, delta);
    const chapterYawOffset = smoothChapter.current * 0.55;
    const targetYaw = THREE.MathUtils.degToRad(angle) + chapterYawOffset + dragOrbit.current.yaw;
    smoothYaw.current = THREE.MathUtils.damp(smoothYaw.current, targetYaw, 6.2, delta);
    smoothPitch.current = THREE.MathUtils.damp(smoothPitch.current, dragOrbit.current.pitch, 6.2, delta);

    if (boardRef.current) {
      boardRef.current.rotation.y = smoothYaw.current + (interactive ? 0 : Math.sin(t * 0.42) * 0.045);
      boardRef.current.position.y = Math.sin(t * 0.72) * 0.028;
    }

    const baseDist = closeUp ? 8.8 : THREE.MathUtils.lerp(10.5, 9.6, Math.sin(smoothChapter.current * Math.PI));
    const dist = THREE.MathUtils.lerp(baseDist, baseDist - 0.35, totalDeferred);
    const elevation = THREE.MathUtils.clamp(
      THREE.MathUtils.lerp(0.72, 0.62, smoothChapter.current) + smoothPitch.current,
      0.34,
      1.15,
    );
    camera.position.set(0, Math.sin(elevation) * dist, Math.cos(elevation) * dist);
    camera.lookAt(0, THREE.MathUtils.lerp(0.24, 0.08, totalDeferred), THREE.MathUtils.lerp(0.04, 0.16, totalDeferred));
  });

  return (
    <group>
      <directionalLight
        ref={sunLightRef}
        position={[6.5, 9.5, 5.5]}
        intensity={2.4}
        color="#f6e7ce"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={26}
        shadow-camera-left={-4.8}
        shadow-camera-right={4.8}
        shadow-camera-top={4.8}
        shadow-camera-bottom={-4.8}
        shadow-bias={-0.0005}
      />

      <group ref={boardRef}>
        {/* Chamfered Dark Basalt Architectural Plinth */}
        <RoundedBox args={[5.64, 0.26, 5.64]} radius={0.035} smoothness={3} position={[0, 0, 0]} receiveShadow>
          <meshStandardMaterial
            color="#1c1a17"
            bumpMap={basaltBump}
            bumpScale={0.016}
            roughnessMap={basaltBump}
            roughness={0.78}
            metalness={0.18}
          />
        </RoundedBox>

        <lineSegments geometry={plinthEdgeGeo} position={[0, 0, 0]}>
          <lineBasicMaterial color={palette.brass} transparent opacity={0.42} />
        </lineSegments>

        {/* Recessed Architectural Street Channels */}
        {[-0.92, 0.92].map((offset, idx) => (
          <group key={idx}>
            <mesh position={[offset, 0.132, 0]} receiveShadow>
              <boxGeometry args={[0.24, 0.008, 5.25]} />
              <meshStandardMaterial color="#12110f" roughness={0.9} metalness={0.1} />
            </mesh>
            <mesh position={[0, 0.132, offset]} receiveShadow>
              <boxGeometry args={[5.25, 0.008, 0.24]} />
              <meshStandardMaterial color="#12110f" roughness={0.9} metalness={0.1} />
            </mesh>
          </group>
        ))}

        {/* South-East Recessed Architectural Park Quadrant */}
        <group position={[1.76, 0.136, 1.76]}>
          <RoundedBox args={[1.28, 0.024, 1.28]} radius={0.012} smoothness={2} receiveShadow>
            <meshStandardMaterial color="#2b2822" bumpMap={basaltBump} bumpScale={0.01} roughness={0.86} />
          </RoundedBox>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 0]}>
            <ringGeometry args={[0.34, 0.37, 32]} />
            <meshStandardMaterial color={palette.metal} roughness={0.65} />
          </mesh>
          {[
            [-0.28, -0.22, 0.14],
            [0.24, -0.26, 0.11],
            [0.18, 0.26, 0.13],
          ].map(([tx, tz, tr], tIdx) => (
            <mesh key={tIdx} position={[tx, 0.12, tz]} castShadow>
              <icosahedronGeometry args={[tr, 1]} />
              <meshStandardMaterial color="#5b5447" roughness={0.88} metalness={0.08} />
            </mesh>
          ))}
        </group>

        {/* All 8 Interactive Neighborhood Parcels */}
        {mappedLots.map((lot) => {
          const isAddition = lot.kind === 'addition';
          const deferred = isParcelDeferred(lot, costShock);
          const isSelected = activeParcelId === lot.id;

          return (
            <group key={lot.id}>
              {/* Selection Perimeter Highlight Under Active Parcel */}
              {interactive && isSelected && !deferred && (
                <mesh position={[lot.cx, 0.141, lot.cz]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[Math.max(lot.w, lot.d) * 0.62, Math.max(lot.w, lot.d) * 0.68, 4]} />
                  <meshBasicMaterial color={palette.brass} transparent opacity={0.75} side={THREE.DoubleSide} toneMapped={false} />
                </mesh>
              )}

              {/* Glowing Recessed Hatched Footprint + Physical Diagonal Brass Ribs Beneath Deferred Additions */}
              {isAddition && (
                <group position={[lot.cx, 0.146, lot.cz]}>
                  <mesh
                    rotation={[-Math.PI / 2, 0, 0]}
                    onPointerOver={interactive ? (e) => { e.stopPropagation(); setHoveredLot(lot.id); } : undefined}
                    onPointerOut={interactive ? () => setHoveredLot((p) => (p === lot.id ? null : p)) : undefined}
                    onClick={interactive ? (e) => { e.stopPropagation(); onSelectParcel?.(lot.id); } : undefined}
                  >
                    <planeGeometry args={[lot.w * 1.04, lot.d * 1.04]} />
                    <shaderMaterial
                      vertexShader={hatchedVertex}
                      fragmentShader={hatchedFragment}
                      uniforms={hatchUniforms[lot.id]}
                      transparent
                      side={THREE.DoubleSide}
                      depthWrite={false}
                      toneMapped={false}
                    />
                  </mesh>
                  {deferred && (
                    <group position={[0, 0.012, 0]}>
                      <mesh position={[0, 0, lot.d * 0.52]}>
                        <boxGeometry args={[lot.w * 1.06, 0.026, 0.032]} />
                        <meshStandardMaterial color={palette.brass} emissive={palette.brass} emissiveIntensity={1.35} toneMapped={false} />
                      </mesh>
                      <mesh position={[0, 0, -lot.d * 0.52]}>
                        <boxGeometry args={[lot.w * 1.06, 0.026, 0.032]} />
                        <meshStandardMaterial color={palette.brass} emissive={palette.brass} emissiveIntensity={1.35} toneMapped={false} />
                      </mesh>
                      <mesh position={[lot.w * 0.52, 0, 0]}>
                        <boxGeometry args={[0.032, 0.026, lot.d * 1.06]} />
                        <meshStandardMaterial color={palette.brass} emissive={palette.brass} emissiveIntensity={1.35} toneMapped={false} />
                      </mesh>
                      <mesh position={[-lot.w * 0.52, 0, 0]}>
                        <boxGeometry args={[0.032, 0.026, lot.d * 1.06]} />
                        <meshStandardMaterial color={palette.brass} emissive={palette.brass} emissiveIntensity={1.35} toneMapped={false} />
                      </mesh>
                      {[-0.28, -0.09, 0.09, 0.28].map((offset, hIdx) => (
                        <mesh key={hIdx} position={[offset * lot.w, 0.002, 0]} rotation={[0, Math.PI / 4, 0]}>
                          <boxGeometry args={[0.024, 0.014, Math.min(lot.w, lot.d) * (1 - Math.abs(offset) * 1.25)]} />
                          <meshStandardMaterial color={palette.brass} emissive={palette.brass} emissiveIntensity={0.95} toneMapped={false} />
                        </mesh>
                      ))}
                    </group>
                  )}
                </group>
              )}

              {/* Building Volume (All 8 Clickable & Hoverable in Interactive Mode) */}
              <group
                ref={(el) => {
                  towerRefs.current[lot.id] = el;
                }}
                position={[lot.cx, 0.14, lot.cz]}
                onPointerOver={
                  interactive
                    ? (e) => {
                        e.stopPropagation();
                        setHoveredLot(lot.id);
                      }
                    : undefined
                }
                onPointerOut={
                  interactive
                    ? () => setHoveredLot((prev) => (prev === lot.id ? null : prev))
                    : undefined
                }
                onClick={
                  interactive
                    ? (e) => {
                        e.stopPropagation();
                        onSelectParcel?.(lot.id);
                      }
                    : undefined
                }
              >
                <RoundedBox
                  args={[lot.w, lot.h, lot.d]}
                  radius={0.022}
                  smoothness={2}
                  position={[0, lot.h / 2, 0]}
                  castShadow
                  receiveShadow
                >
                  {isAddition ? (
                    <meshStandardMaterial
                      color={palette.brass}
                      emissive={palette.brass}
                      emissiveIntensity={isSelected ? 0.65 : 0.18}
                      roughnessMap={brassRoughness}
                      bumpMap={brassRoughness}
                      bumpScale={0.005}
                      metalness={0.86}
                      roughness={0.3}
                      envMapIntensity={1.55}
                    />
                  ) : (
                    <meshStandardMaterial
                      color={isSelected ? '#807667' : '#5e574c'}
                      emissive={isSelected ? '#ded7c9' : '#000000'}
                      emissiveIntensity={isSelected ? 0.16 : 0}
                      bumpMap={basaltBump}
                      bumpScale={0.012}
                      roughness={0.78}
                      metalness={0.14}
                    />
                  )}
                </RoundedBox>

                {Array.from({ length: lot.floors - 1 }).map((_, fIdx) => {
                  const yPos = ((fIdx + 1) / lot.floors) * lot.h;
                  return (
                    <mesh key={fIdx} position={[0, yPos, 0]}>
                      <boxGeometry args={[lot.w + 0.014, 0.012, lot.d + 0.014]} />
                      <meshStandardMaterial
                        color={isAddition ? '#3b2b12' : '#2a2621'}
                        roughness={0.6}
                        metalness={isAddition ? 0.7 : 0.25}
                      />
                    </mesh>
                  );
                })}

                <RoundedBox
                  args={[lot.w * 0.88, 0.028, lot.d * 0.88]}
                  radius={0.008}
                  smoothness={2}
                  position={[0, lot.h + 0.012, 0]}
                  castShadow
                >
                  <meshStandardMaterial
                    color={isAddition ? '#e7c285' : isSelected ? '#f4ecde' : palette.stone}
                    emissive={isAddition ? palette.brass : isSelected ? '#ded7c9' : '#000000'}
                    emissiveIntensity={isAddition ? (isSelected ? 0.8 : 0.22) : isSelected ? 0.22 : 0}
                    roughness={isAddition ? 0.26 : 0.65}
                    metalness={isAddition ? 0.88 : 0.12}
                  />
                </RoundedBox>
              </group>
            </group>
          );
        })}

        {/* 3D-Projected Telemetry Tag for Any Hovered or Selected Parcel */}
        {interactive && activeParcel && (
          <Html
            position={[
              activeParcel.cx,
              isParcelDeferred(activeParcel, costShock) ? 0.48 : Math.min(activeParcel.h + 0.34, 1.32),
              activeParcel.cz,
            ]}
            center
            distanceFactor={7.8}
            style={{ pointerEvents: 'none' }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '3px 8px',
                background: 'rgba(12, 12, 11, 0.92)',
                border: `1px solid ${activeParcel.kind === 'addition' ? '#c49a5d' : 'rgba(222,215,201,0.42)'}`,
                color: '#ded7c9',
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: '10px',
                letterSpacing: '0.08em',
                whiteSpace: 'nowrap',
                backdropFilter: 'blur(6px)',
                boxShadow: '0 8px 22px rgba(0,0,0,0.6)',
              }}
            >
              <span
                style={{
                  width: '5px',
                  height: '5px',
                  background: activeParcel.kind === 'addition' ? '#c49a5d' : '#ded7c9',
                }}
              />
              <span>PARCEL {activeParcel.code} · {activeParcel.stories}F</span>
              <span style={{ color: activeParcel.kind === 'addition' ? '#c49a5d' : 'rgba(222,215,201,0.65)' }}>
                {isParcelDeferred(activeParcel, costShock)
                  ? '// DEFERRED PH.02'
                  : activeParcel.kind === 'addition'
                    ? '// PHASE 01'
                    : '// EXISTING'}
              </span>
            </div>
          </Html>
        )}
      </group>

      {!lightweight ? (
        <ContactShadows
          frames={1}
          resolution={256}
          position={[0, -0.15, 0]}
          opacity={0.62}
          scale={10.5}
          blur={2.2}
          far={3.2}
          color="#050504"
        />
      ) : (
        <mesh position={[0, -0.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[4.1, 28]} />
          <meshBasicMaterial color="#050504" transparent opacity={0.46} depthWrite={false} />
        </mesh>
      )}

      <gridHelper args={[28, 28, '#463f35', '#1d1a16']} position={[0, -0.85, 0]} />
    </group>
  );
}

export default function PunarnirmanScene3D({
  delayed = false,
  costShock,
  angle,
  chapterProgress = 0,
  selectedParcel = null,
  lightingMode = 'studio',
  interactive = false,
  closeUp = false,
  paused = false,
  onSelectParcel,
  onReady,
  fallback = null,
}: PunarnirmanScene3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [settled, setSettled] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const handleReady = () => {
    onReady?.();
    window.setTimeout(() => setSettled(true), 160);
  };

  const effectiveShock: CostShockLevel = costShock ?? (delayed ? 25 : 0);

  const dragOrbit = useRef({ yaw: 0, pitch: 0 });
  const dragging = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: '120px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (contextLost) {
    return <>{fallback}</>;
  }

  return (
    <CanvasErrorBoundary fallback={fallback}>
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
            dragOrbit.current.yaw += dx * 0.008;
            dragOrbit.current.pitch = THREE.MathUtils.clamp(dragOrbit.current.pitch + dy * 0.005, -0.32, 0.36);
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
          camera={{ position: [0, 5.5, 6.8], fov: 33, near: 0.1, far: 45 }}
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

          <ambientLight intensity={0.25} color="#ded7c9" />
          <directionalLight position={[-6, 4, -5]} intensity={0.95} color="#a8b4c4" />

          <Environment resolution={interactive ? 256 : 128} frames={1}>
            <Lightformer form="rect" intensity={2.2} color="#f5e6cf" position={[0, 7, 2]} scale={[9, 2.5, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={2.8} color="#d8a863" position={[6, 2.5, 3]} scale={[3, 7, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={1.3} color="#c2cbd6" position={[-6, 2, -2]} scale={[3.5, 6, 1]} target={[0, 0, 0]} />
          </Environment>

          <Suspense fallback={null}>
            <MaquetteWorld
              costShock={effectiveShock}
              angle={angle}
              chapterProgress={chapterProgress}
              selectedParcel={selectedParcel}
              lightingMode={lightingMode}
              interactive={interactive}
              closeUp={closeUp}
              dragOrbit={dragOrbit}
              onSelectParcel={onSelectParcel}
              onReady={handleReady}
            />
          </Suspense>

          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={1.08} luminanceSmoothing={0.26} intensity={0.5} />
            <Noise opacity={0.022} />
            <Vignette eskil={false} offset={0.22} darkness={0.54} />
          </EffectComposer>
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
