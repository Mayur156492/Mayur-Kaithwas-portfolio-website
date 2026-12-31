import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Html, Lightformer, RoundedBox } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { palette } from '../palette';
import { usePbrTextures } from '../stage/usePbrTextures';

export interface PunarnirmanScene3DProps {
  delayed: boolean;
  angle: number;
  interactive?: boolean;
  closeUp?: boolean;
  onReady?: () => void;
  fallback?: ReactNode;
}

interface LotSpec {
  id: string;
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  addition?: boolean;
  label?: string;
}

// Preserves the exact parcel proportions from PlanningSite.tsx
const LOTS: LotSpec[] = [
  { id: 'n1', x: 13, y: 13, w: 36, d: 24, h: 24 },
  { id: 'n2', x: 64, y: 14, w: 26, d: 23, h: 34 },
  { id: 'n3', x: 114, y: 13, w: 33, d: 25, h: 17 },
  { id: 'm1', x: 14, y: 65, w: 32, d: 26, h: 16 },
  { id: 'add-a', x: 64, y: 64, w: 29, d: 25, h: 29, addition: true, label: 'PARCEL B2' },
  { id: 'm3', x: 116, y: 65, w: 26, d: 28, h: 20 },
  { id: 's1', x: 14, y: 116, w: 33, d: 24, h: 22 },
  { id: 'add-b', x: 65, y: 115, w: 29, d: 25, h: 21, addition: true, label: 'PARCEL B3' },
];

const SCALE = 5.4 / 160; // Maps 0..160 site units onto a 5.4-unit architectural plinth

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
  delayed: boolean;
  angle: number;
  interactive: boolean;
  closeUp: boolean;
  dragOrbit: React.MutableRefObject<{ yaw: number; pitch: number }>;
  onReady?: () => void;
}

function MaquetteWorld({
  delayed,
  angle,
  interactive,
  closeUp,
  dragOrbit,
  onReady,
}: InternalProps) {
  const { camera } = useThree();
  const { brassRoughness, basaltBump } = usePbrTextures([3, 3]);
  const [hoveredLot, setHoveredLot] = useState<string | null>(null);
  const readySent = useRef(false);

  const boardRef = useRef<THREE.Group>(null);
  const additionTowerRefs = useRef<Record<string, THREE.Group | null>>({});
  const hatchedUniforms = useMemo(
    () => ({
      uReveal: { value: delayed ? 1 : 0 },
      uTime: { value: 0 },
    }),
    [],
  );

  // Spring/damped animation values
  const smoothYaw = useRef(THREE.MathUtils.degToRad(angle));
  const smoothPitch = useRef(0);
  const smoothDelay = useRef(delayed ? 1 : 0);
  const delayVel = useRef(0);

  const mappedLots = useMemo(
    () =>
      LOTS.map((lot) => {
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

  const hoveredParcel = useMemo(
    () => mappedLots.find((l) => l.id === hoveredLot) ?? null,
    [hoveredLot, mappedLots],
  );

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();

    if (!readySent.current) {
      readySent.current = true;
      onReady?.();
    }

    // Spring-damper physics for building extrusion/retraction on phase toggle
    const targetDelay = delayed ? 1 : 0;
    const stiffness = 135;
    const damping = 16;
    const force = (targetDelay - smoothDelay.current) * stiffness;
    delayVel.current += (force - delayVel.current * damping) * delta;
    smoothDelay.current = THREE.MathUtils.clamp(smoothDelay.current + delayVel.current * delta, -0.08, 1.08);
    const clampedDelay = THREE.MathUtils.clamp(smoothDelay.current, 0, 1);

    hatchedUniforms.uReveal.value = THREE.MathUtils.smoothstep(clampedDelay, 0.25, 0.95);
    hatchedUniforms.uTime.value = t;

    // Smooth board rotation (combines button angle + pointer drag inertia)
    const targetYaw = THREE.MathUtils.degToRad(angle) + dragOrbit.current.yaw;
    smoothYaw.current = THREE.MathUtils.damp(smoothYaw.current, targetYaw, 6.2, delta);
    smoothPitch.current = THREE.MathUtils.damp(smoothPitch.current, dragOrbit.current.pitch, 6.2, delta);

    if (boardRef.current) {
      boardRef.current.rotation.y = smoothYaw.current + (interactive ? 0 : Math.sin(t * 0.42) * 0.045);
      boardRef.current.position.y = Math.sin(t * 0.72) * 0.03;
    }

    // Subtle camera focus shift toward the deferred parcels with generous top headroom
    const baseDist = closeUp ? 8.8 : 9.8;
    const dist = THREE.MathUtils.lerp(baseDist, baseDist - 0.55, clampedDelay);
    const elevation = THREE.MathUtils.clamp(0.72 + smoothPitch.current, 0.36, 1.15);
    camera.position.set(
      0,
      Math.sin(elevation) * dist,
      Math.cos(elevation) * dist,
    );
    camera.lookAt(0, THREE.MathUtils.lerp(0.12, -0.02, clampedDelay), THREE.MathUtils.lerp(0.08, 0.28, clampedDelay));

    // Animate the two Phase-One brass towers retracting smoothly into the basalt plinth
    const riseFactor = Math.max(0.001, 1 - clampedDelay);
    mappedLots.forEach((lot) => {
      if (!lot.addition) return;
      const grp = additionTowerRefs.current[lot.id];
      if (!grp) return;
      const hoverLift = hoveredLot === lot.id && !delayed ? 0.05 : 0;
      grp.scale.y = riseFactor;
      grp.position.y = 0.14 + hoverLift;
      grp.visible = riseFactor > 0.015;
    });
  });

  return (
    <group>
      <group ref={boardRef}>
        {/* Chamfered Dark Basalt Architectural Plinth */}
        <RoundedBox args={[5.64, 0.26, 5.64]} radius={0.035} smoothness={3} position={[0, 0.0, 0]} receiveShadow>
          <meshStandardMaterial
            color="#1c1a17"
            bumpMap={basaltBump}
            bumpScale={0.016}
            roughnessMap={basaltBump}
            roughness={0.78}
            metalness={0.18}
          />
        </RoundedBox>

        {/* Precision Brass Trim Perimeter */}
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
          {/* Minimalist Architectural Tree Canopies */}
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

        {/* Neighborhood Buildings */}
        {mappedLots.map((lot) => {
          const isAddition = Boolean(lot.addition);
          const isHovered = hoveredLot === lot.id;

          return (
            <group key={lot.id}>
              {/* Glowing Recessed Hatched Footprint + Architectural Brass Curb Beneath Phase-One Additions */}
              {isAddition && (
                <group position={[lot.cx, 0.146, lot.cz]}>
                  <mesh
                    rotation={[-Math.PI / 2, 0, 0]}
                    onPointerOver={interactive ? (e) => { e.stopPropagation(); setHoveredLot(lot.id); } : undefined}
                    onPointerOut={interactive ? () => setHoveredLot((p) => (p === lot.id ? null : p)) : undefined}
                  >
                    <planeGeometry args={[lot.w * 1.04, lot.d * 1.04]} />
                    <shaderMaterial
                      vertexShader={hatchedVertex}
                      fragmentShader={hatchedFragment}
                      uniforms={hatchedUniforms}
                      transparent
                      side={THREE.DoubleSide}
                      depthWrite={false}
                      toneMapped={false}
                    />
                  </mesh>
                  {delayed && (
                    <group position={[0, 0.012, 0]}>
                      {/* Raised glowing brass perimeter foundation curb */}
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
                      {/* Crisp physical diagonal architectural hatch bars inside the deferred footprint */}
                      {[-0.28, -0.09, 0.09, 0.28].map((offset, hIdx) => (
                        <mesh
                          key={hIdx}
                          position={[offset * lot.w, 0.002, 0]}
                          rotation={[0, Math.PI / 4, 0]}
                        >
                          <boxGeometry args={[0.024, 0.014, Math.min(lot.w, lot.d) * (1 - Math.abs(offset) * 1.25)]} />
                          <meshStandardMaterial color={palette.brass} emissive={palette.brass} emissiveIntensity={0.95} toneMapped={false} />
                        </mesh>
                      ))}
                    </group>
                  )}
                </group>
              )}

              {/* Building Volume (Phase-One Additions Pivot From Base For Spring Extrusion) */}
              <group
                ref={(el) => {
                  if (isAddition) additionTowerRefs.current[lot.id] = el;
                }}
                position={[lot.cx, 0.14, lot.cz]}
                onPointerOver={
                  interactive && isAddition
                    ? (e) => {
                        e.stopPropagation();
                        setHoveredLot(lot.id);
                      }
                    : undefined
                }
                onPointerOut={
                  interactive && isAddition
                    ? () => setHoveredLot((prev) => (prev === lot.id ? null : prev))
                    : undefined
                }
              >
                {/* Main Massing Tower */}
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
                      emissiveIntensity={isHovered ? 0.55 : 0.16}
                      roughnessMap={brassRoughness}
                      bumpMap={brassRoughness}
                      bumpScale={0.005}
                      metalness={0.86}
                      roughness={0.3}
                      envMapIntensity={1.55}
                    />
                  ) : (
                    <meshStandardMaterial
                      color="#5e574c"
                      bumpMap={basaltBump}
                      bumpScale={0.012}
                      roughness={0.78}
                      metalness={0.14}
                    />
                  )}
                </RoundedBox>

                {/* Architectural Floor-Slab Grooves / Brass Cornice Bands */}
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

                {/* Recessed Architectural Roof Parapet Cap */}
                <RoundedBox
                  args={[lot.w * 0.88, 0.028, lot.d * 0.88]}
                  radius={0.008}
                  smoothness={2}
                  position={[0, lot.h + 0.012, 0]}
                  castShadow
                >
                  <meshStandardMaterial
                    color={isAddition ? '#e7c285' : palette.stone}
                    emissive={isAddition ? palette.brass : '#000000'}
                    emissiveIntensity={isAddition ? (isHovered ? 0.75 : 0.22) : 0}
                    roughness={isAddition ? 0.26 : 0.65}
                    metalness={isAddition ? 0.88 : 0.12}
                  />
                </RoundedBox>
              </group>
            </group>
          );
        })}

        {/* 3D-Projected Telemetry Tag on Hover (Interactive Mode) */}
        {interactive && hoveredParcel && (
          <Html
            position={[
              hoveredParcel.cx,
              delayed ? 0.45 : hoveredParcel.h + 0.48,
              hoveredParcel.cz,
            ]}
            center
            distanceFactor={8.5}
            style={{ pointerEvents: 'none' }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '4px 9px',
                background: 'rgba(12, 12, 11, 0.9)',
                border: '1px solid #c49a5d',
                color: '#ded7c9',
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: '11px',
                letterSpacing: '0.09em',
                whiteSpace: 'nowrap',
                backdropFilter: 'blur(6px)',
                boxShadow: '0 8px 22px rgba(0,0,0,0.55)',
              }}
            >
              <span style={{ width: '6px', height: '6px', background: '#c49a5d' }} />
              <span>{hoveredParcel.label}</span>
              <span style={{ color: '#c49a5d' }}>
                {delayed ? '// DEFERRED PH.02' : '// PHASE 01'}
              </span>
            </div>
          </Html>
        )}
      </group>

      {/* Soft Contact Shadows Grounding the Architectural Plinth */}
      <ContactShadows
        position={[0, -0.15, 0]}
        opacity={0.62}
        scale={10.5}
        blur={2.2}
        far={3.2}
        color="#050504"
      />

      {/* Subtle Datum Grid Beneath Plinth */}
      <gridHelper args={[28, 28, '#463f35', '#1d1a16']} position={[0, -0.85, 0]} />
    </group>
  );
}

export default function PunarnirmanScene3D({
  delayed,
  angle,
  interactive = false,
  closeUp = false,
  onReady,
  fallback = null,
}: PunarnirmanScene3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [contextLost, setContextLost] = useState(false);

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
          frameloop={visible ? 'always' : 'never'}
          shadows="percentage"
          dpr={[1, 1.75]}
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
          <fogExp2 attach="fog" args={['#11100e', 0.045]} />

          <ambientLight intensity={0.26} color="#ded7c9" />
          <directionalLight
            position={[6.5, 9.5, 5.5]}
            intensity={2.4}
            color="#f6e7ce"
            castShadow
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-near={1}
            shadow-camera-far={24}
            shadow-camera-left={-4.5}
            shadow-camera-right={4.5}
            shadow-camera-top={4.5}
            shadow-camera-bottom={-4.5}
            shadow-bias={-0.0005}
          />
          <directionalLight position={[-6, 4, -5]} intensity={0.95} color="#a8b4c4" />

          <Environment resolution={256} frames={1}>
            <Lightformer form="rect" intensity={2.2} color="#f5e6cf" position={[0, 7, 2]} scale={[9, 2.5, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={2.8} color="#d8a863" position={[6, 2.5, 3]} scale={[3, 7, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={1.3} color="#c2cbd6" position={[-6, 2, -2]} scale={[3.5, 6, 1]} target={[0, 0, 0]} />
          </Environment>

          <Suspense fallback={null}>
            <MaquetteWorld
              delayed={delayed}
              angle={angle}
              interactive={interactive}
              closeUp={closeUp}
              dragOrbit={dragOrbit}
              onReady={onReady}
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
