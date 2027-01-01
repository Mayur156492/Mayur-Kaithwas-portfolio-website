import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Html, Lightformer, RoundedBox } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { changedNodes, connections, newConnection, nodes } from '../network';
import { palette } from '../palette';
import { usePbrTextures } from '../stage/usePbrTextures';

export interface StratumScene3DProps {
  snapshot: number;
  scrollProgress?: number | React.RefObject<number>;
  inspected?: number | null;
  interactive?: boolean;
  closeUp?: boolean;
  paused?: boolean;
  onInspect?: (node: number) => void;
  onReady?: () => void;
  fallback?: ReactNode;
}

const accountName = (index: number) => String.fromCharCode(65 + index);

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

interface InternalSceneProps {
  snapshot: number;
  scrollProgress: number | React.RefObject<number>;
  inspected: number | null;
  interactive: boolean;
  closeUp: boolean;
  lightweight?: boolean;
  dragOrbit: React.MutableRefObject<{ yaw: number; pitch: number }>;
  onInspect?: (node: number) => void;
  onReady?: () => void;
}

export function StratumWorld({
  snapshot,
  scrollProgress,
  inspected,
  interactive,
  closeUp,
  lightweight = false,
  dragOrbit,
  onInspect,
  onReady,
}: InternalSceneProps) {
  const { camera } = useThree();
  const { brassRoughness, basaltBump, frostedRoughness } = usePbrTextures([2.4, 1.8]);
  const [hovered, setHovered] = useState<number | null>(null);
  const readySent = useRef(false);

  const worldRef = useRef<THREE.Group>(null);
  const nodeGroupRefs = useRef<Array<THREE.Group | null>>([]);
  const nodeCoreMats = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const edgeMats = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const pulseMeshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const haloRef = useRef<THREE.Mesh>(null);

  const smoothBlend = useRef(snapshot);
  const smoothScroll = useRef(typeof scrollProgress === 'number' ? scrollProgress : (scrollProgress.current ?? 0));
  const smoothYaw = useRef(0);
  const smoothPitch = useRef(0);

  // Precompute 3D node positions and curved arc splines between connected nodes
  const { points, curves, tubeGeometries, deckEdgeGeo } = useMemo(() => {
    const pts = nodes.map(([x, z, layer]) => new THREE.Vector3(x, layer ? 0.56 : -0.44, z));
    const crvs = connections.map(([a, b], index) => {
      const start = pts[a];
      const end = pts[b];
      const mid = start.clone().lerp(end, 0.5);
      // Elevate arc slightly so transactions visibly arch between strata
      const sameLayer = nodes[a][2] === nodes[b][2];
      mid.y += index === newConnection ? 0.55 : sameLayer ? 0.24 : 0.14;
      return new THREE.CatmullRomCurve3([start, mid, end]);
    });
    const tubes = crvs.map((curve, idx) =>
      new THREE.TubeGeometry(curve, 28, idx === newConnection ? 0.026 : 0.015, 10, false),
    );
    const deckBox = new THREE.BoxGeometry(6.65, 0.08, 4.35);
    const deckEdge = new THREE.EdgesGeometry(deckBox);
    deckBox.dispose();
    return { points: pts, curves: crvs, tubeGeometries: tubes, deckEdgeGeo: deckEdge };
  }, []);

  useEffect(() => {
    return () => {
      tubeGeometries.forEach((g) => g.dispose());
      deckEdgeGeo.dispose();
      document.body.style.cursor = '';
    };
  }, [tubeGeometries, deckEdgeGeo]);

  useEffect(() => {
    if (!interactive) return;
    document.body.style.cursor = hovered !== null ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered, interactive]);

  const activeFocusNode = hovered ?? inspected;

  const focusMetrics = useMemo(() => {
    if (activeFocusNode === null) return null;
    const directCount = connections.filter(
      ([a, b], index) => (a === activeFocusNode || b === activeFocusNode) && (snapshot === 1 || index !== newConnection),
    ).length;
    const isNewEndpoint = snapshot === 1 && (activeFocusNode === 8 || activeFocusNode === 10);
    return {
      index: activeFocusNode,
      label: accountName(activeFocusNode),
      directCount,
      isNewEndpoint,
      position: points[activeFocusNode],
    };
  }, [activeFocusNode, snapshot, points]);

  const neutralColor = useMemo(() => new THREE.Color('#8e8575'), []);
  const brassColor = useMemo(() => new THREE.Color(palette.brass), []);
  const stoneBright = useMemo(() => new THREE.Color('#f3ecdf'), []);
  const tempColor = useMemo(() => new THREE.Color(), []);
  const pulsePos = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();

    if (!readySent.current) {
      readySent.current = true;
      onReady?.();
    }

    smoothBlend.current = THREE.MathUtils.damp(smoothBlend.current, snapshot, 6.5, delta);
    const targetScroll = typeof scrollProgress === 'number' ? scrollProgress : (scrollProgress.current ?? 0);
    smoothScroll.current = THREE.MathUtils.damp(smoothScroll.current, targetScroll, 5.5, delta);
    smoothYaw.current = THREE.MathUtils.damp(smoothYaw.current, dragOrbit.current.yaw, 6.0, delta);
    smoothPitch.current = THREE.MathUtils.damp(smoothPitch.current, dragOrbit.current.pitch, 6.0, delta);

    // Camera choreography + damped drag orbit (framed with breathing room for right-side cluster I <-> K)
    const p = smoothScroll.current;
    const framing = closeUp ? THREE.MathUtils.lerp(0.92, 1.08, THREE.MathUtils.smoothstep(p, 0, 0.65)) : 1.0;
    const baseRadius = THREE.MathUtils.lerp(10.3, 8.7, p) * framing;
    const baseTheta = THREE.MathUtils.lerp(0.42, 0.04, p) + smoothYaw.current;
    const basePhi = THREE.MathUtils.clamp(
      THREE.MathUtils.lerp(0.94, 0.36, p) + smoothPitch.current,
      0.2,
      1.32,
    );

    camera.position.set(
      Math.sin(baseTheta) * Math.sin(basePhi) * baseRadius + 0.18,
      Math.cos(basePhi) * baseRadius + 0.45,
      Math.cos(baseTheta) * Math.sin(basePhi) * baseRadius,
    );
    camera.lookAt(0.22, -0.05, 0.05);

    // Gentle levitation of the entire two-deck slab
    if (worldRef.current) {
      worldRef.current.position.y = Math.sin(t * 0.8) * 0.045;
    }

    // Animate node elevation, scale, and brass emissive cores
    const blend = smoothBlend.current;
    points.forEach((pt, idx) => {
      const grp = nodeGroupRefs.current[idx];
      const mat = nodeCoreMats.current[idx];
      const isFocused = idx === activeFocusNode;
      const isChanged = changedNodes.has(idx);
      const isNewEnd = idx === 8 || idx === 10;

      if (grp) {
        const lift = isFocused ? 0.14 : isChanged ? blend * 0.045 : 0;
        grp.position.y = THREE.MathUtils.damp(grp.position.y, pt.y + lift, 9, delta);
        const s = isFocused ? 1.24 : isNewEnd && blend > 0.2 ? 1.08 : 1.0;
        grp.scale.setScalar(THREE.MathUtils.damp(grp.scale.x, s, 9, delta));
      }

      if (mat) {
        const activeWeight = isFocused ? 1 : isChanged ? blend : 0;
        tempColor.copy(neutralColor).lerp(isFocused ? stoneBright : brassColor, activeWeight);
        mat.color.copy(tempColor);
        mat.emissive.copy(isFocused ? stoneBright : brassColor);
        const pulse = isNewEnd ? 0.25 * Math.sin(t * 3.1 + idx) : 0;
        mat.emissiveIntensity = isFocused
          ? 2.15
          : isNewEnd
            ? blend * (1.75 + pulse)
            : isChanged
              ? blend * 0.95
              : 0.06;
      }
    });

    // Position the crisp circular selection halo beneath the active node
    if (haloRef.current) {
      if (activeFocusNode !== null) {
        const pFocus = points[activeFocusNode];
        haloRef.current.visible = true;
        haloRef.current.position.x = THREE.MathUtils.damp(haloRef.current.position.x, pFocus.x, 12, delta);
        haloRef.current.position.y = THREE.MathUtils.damp(haloRef.current.position.y, pFocus.y - 0.09, 12, delta);
        haloRef.current.position.z = THREE.MathUtils.damp(haloRef.current.position.z, pFocus.z, 12, delta);
        haloRef.current.rotation.z = t * 0.85;
      } else {
        haloRef.current.visible = false;
      }
    }

    // Animate curved links + highlight incident connections
    connections.forEach(([a, b], idx) => {
      const mat = edgeMats.current[idx];
      if (!mat) return;
      const isNewEdge = idx === newConnection;
      const isIncident = activeFocusNode !== null && (a === activeFocusNode || b === activeFocusNode);
      const isCluster = changedNodes.has(a) && changedNodes.has(b);

      if (isNewEdge) {
        mat.opacity = THREE.MathUtils.smoothstep(blend, 0.04, 0.72);
        mat.color.copy(brassColor);
        mat.emissive.copy(brassColor);
        mat.emissiveIntensity = blend * (isIncident ? 2.3 : 1.55);
      } else {
        const weight = isIncident ? 1 : isCluster ? blend * 0.85 : 0;
        mat.opacity = isIncident ? 0.96 : 0.56 + weight * 0.34;
        mat.color.copy(neutralColor).lerp(isIncident ? stoneBright : brassColor, weight);
        mat.emissive.copy(isIncident ? stoneBright : brassColor);
        mat.emissiveIntensity = isIncident ? 1.45 : isCluster ? blend * 0.55 : 0.04;
      }
    });

    // Animated transaction light pulses flowing continuously along the new I <-> K arc
    const newCurve = curves[newConnection];
    for (let pIdx = 0; pIdx < 3; pIdx++) {
      const mesh = pulseMeshRefs.current[pIdx];
      if (!mesh) continue;
      if (blend < 0.08) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      const u = (t * 0.42 + pIdx / 3) % 1;
      newCurve.getPointAt(u, pulsePos);
      mesh.position.copy(pulsePos);
      const edgeFade = Math.sin(u * Math.PI);
      mesh.scale.setScalar((0.055 + 0.03 * edgeFade) * blend);
    }
  });

  return (
    <group ref={worldRef}>
      {/* Two Frosted Smoked-Glass Strata Decks */}
      {[
        { y: 0.34, opacity: 0.54 },
        { y: -0.64, opacity: 0.38 },
      ].map((deck, idx) => (
        <group key={idx} position={[0, deck.y, 0]}>
          <RoundedBox args={[6.6, 0.075, 4.3]} radius={0.02} smoothness={3}>
            {lightweight ? (
              <meshStandardMaterial
                color="#2e2820"
                roughness={0.26}
                roughnessMap={frostedRoughness}
                metalness={0.28}
                transparent
                opacity={0.56}
                envMapIntensity={1.35}
              />
            ) : (
              <meshPhysicalMaterial
                color="#26221c"
                transmission={0.62}
                thickness={0.45}
                ior={1.46}
                roughness={0.22}
                roughnessMap={frostedRoughness}
                metalness={0.08}
                attenuationColor="#c49a5d"
                attenuationDistance={3.4}
                clearcoat={0.65}
                clearcoatRoughness={0.18}
                envMapIntensity={1.45}
              />
            )}
          </RoundedBox>
          <lineSegments geometry={deckEdgeGeo}>
            <lineBasicMaterial color={idx === 0 ? palette.brass : palette.inset} transparent opacity={idx === 0 ? 0.45 : 0.25} />
          </lineSegments>
          {/* Subtle architectural hairline coordinate grid recessed on deck surface */}
          <gridHelper
            args={[4.2, 12, '#695d4d', '#332e27']}
            position={[0, 0.041, 0]}
            scale={[1.52, 1, 0.98]}
          />
        </group>
      ))}

      {/* Precision Architectural Node Pillars */}
      {points.map((pt, idx) => (
        <group
          key={idx}
          ref={(el) => {
            nodeGroupRefs.current[idx] = el;
          }}
          position={[pt.x, pt.y, pt.z]}
          onPointerOver={
            interactive
              ? (e) => {
                  e.stopPropagation();
                  setHovered(idx);
                }
              : undefined
          }
          onPointerOut={
            interactive
              ? (e) => {
                  e.stopPropagation();
                  setHovered((prev) => (prev === idx ? null : prev));
                }
              : undefined
          }
          onClick={
            interactive
              ? (e) => {
                  e.stopPropagation();
                  onInspect?.(idx);
                }
              : undefined
          }
        >
          {/* Honed Dark Basalt Architectural Base */}
          <RoundedBox args={[0.38, 0.14, 0.36]} radius={0.025} smoothness={3} position={[0, -0.04, 0]}>
            <meshStandardMaterial
              color="#221f1b"
              bumpMap={basaltBump}
              bumpScale={0.015}
              roughness={0.68}
              metalness={0.28}
            />
          </RoundedBox>

          {/* Emissive Luminous Brass/Stone Core Collar */}
          <mesh position={[0, 0.055, 0]}>
            <cylinderGeometry args={[0.13, 0.145, 0.085, 8]} />
            <meshStandardMaterial
              ref={(el) => {
                nodeCoreMats.current[idx] = el;
              }}
              color="#8e8575"
              emissive={palette.brass}
              emissiveIntensity={0.08}
              metalness={0.85}
              roughness={0.25}
              toneMapped={false}
            />
          </mesh>

          {/* Brushed Metallic Top Cap */}
          <RoundedBox args={[0.26, 0.055, 0.25]} radius={0.014} smoothness={2} position={[0, 0.115, 0]}>
            <meshStandardMaterial
              color={changedNodes.has(idx) ? palette.brass : palette.stone}
              roughnessMap={brassRoughness}
              metalness={0.88}
              roughness={0.32}
            />
          </RoundedBox>
        </group>
      ))}

      {/* Active Node Selection Halo */}
      <mesh ref={haloRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.29, 0.33, 32]} />
        <meshBasicMaterial color={palette.brass} transparent opacity={0.85} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>

      {/* Curved Network Arcs */}
      {tubeGeometries.map((geo, idx) => (
        <mesh key={idx} geometry={geo}>
          <meshStandardMaterial
            ref={(el) => {
              edgeMats.current[idx] = el;
            }}
            color="#8e8575"
            emissive={palette.brass}
            emissiveIntensity={0.04}
            roughness={0.34}
            metalness={0.72}
            transparent
            opacity={0.6}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Animated Glowing Brass Transaction Pulses Traveling Along I <-> K */}
      {[0, 1, 2].map((pIdx) => (
        <mesh
          key={pIdx}
          ref={(el) => {
            pulseMeshRefs.current[pIdx] = el;
          }}
          visible={false}
        >
          <sphereGeometry args={[1, 14, 14]} />
          <meshBasicMaterial color="#ffd58f" toneMapped={false} />
        </mesh>
      ))}

      {/* 3D-Projected Monospace Telemetry Pin (Interactive Case Study Mode) */}
      {interactive && focusMetrics && (
        <Html
          position={[
            focusMetrics.position.x > 1.7 ? focusMetrics.position.x - 0.52 : focusMetrics.position.x,
            focusMetrics.position.y + 0.46,
            focusMetrics.position.z,
          ]}
          center
          distanceFactor={7.2}
          style={{ pointerEvents: 'none' }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '3px 8px',
              background: 'rgba(12, 12, 11, 0.92)',
              border: `1px solid ${focusMetrics.isNewEndpoint ? '#c49a5d' : 'rgba(222,215,201,0.36)'}`,
              color: '#ded7c9',
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: '10px',
              letterSpacing: '0.08em',
              whiteSpace: 'nowrap',
              backdropFilter: 'blur(6px)',
              boxShadow: '0 8px 20px rgba(0,0,0,0.6)',
            }}
          >
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: focusMetrics.isNewEndpoint ? '#c49a5d' : '#ded7c9',
              }}
            />
            <span>ACC {focusMetrics.label}</span>
            <span style={{ opacity: 0.65 }}>· {focusMetrics.directCount} LINKS</span>
            {focusMetrics.isNewEndpoint && <span style={{ color: '#c49a5d' }}>// I↔K</span>}
          </div>
        </Html>
      )}

      {/* Ground Datum Reference Grid */}
      <gridHelper args={[32, 32, '#4a4237', '#1f1c18']} position={[0, -1.65, 0]} />
    </group>
  );
}

export default function StratumScene3D({
  snapshot,
  scrollProgress = 0,
  inspected = null,
  interactive = false,
  closeUp = false,
  paused = false,
  onInspect,
  onReady,
  fallback = null,
}: StratumScene3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [settled, setSettled] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const handleReady = () => {
    onReady?.();
    window.setTimeout(() => setSettled(true), 160);
  };

  // Damped drag-to-orbit state (smooth pointer drag in interactive mode, gentle hover parallax in preview)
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
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: interactive ? 'none' : 'auto' }}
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
            dragOrbit.current.yaw = THREE.MathUtils.clamp(dragOrbit.current.yaw - dx * 0.007, -1.25, 1.25);
            dragOrbit.current.pitch = THREE.MathUtils.clamp(dragOrbit.current.pitch - dy * 0.005, -0.45, 0.48);
          } else {
            const bounds = e.currentTarget.getBoundingClientRect();
            if (!bounds.width || !bounds.height) return;
            const nx = ((e.clientX - bounds.left) / bounds.width) * 2 - 1;
            const ny = 1 - ((e.clientY - bounds.top) / bounds.height) * 2;
            dragOrbit.current.yaw = nx * 0.24;
            dragOrbit.current.pitch = -ny * 0.14;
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
          dpr={interactive ? [1, 1.75] : [1, 1.5]}
          camera={{ position: [3.8, 5.2, 7.2], fov: 33, near: 0.1, far: 48 }}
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
          <fogExp2 attach="fog" args={['#11100e', 0.048]} />

          <ambientLight intensity={0.28} color="#ded7c9" />
          <directionalLight position={[-4, 7, 4]} intensity={2.2} color="#f5e6cf" />
          <directionalLight position={[5, 3, -4]} intensity={1.1} color="#c49a5d" />

          <Environment resolution={interactive ? 256 : 128} frames={1}>
            <Lightformer form="rect" intensity={2.4} color="#f4e6d0" position={[0, 6, 2]} scale={[10, 2.5, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={3.0} color="#d8a863" position={[6, 2, 3]} scale={[3, 7, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={1.4} color="#c4ccd6" position={[-6, 2, -2]} scale={[3.5, 7, 1]} target={[0, 0, 0]} />
          </Environment>

          <Suspense fallback={null}>
            <StratumWorld
              snapshot={snapshot}
              scrollProgress={scrollProgress}
              inspected={inspected}
              interactive={interactive}
              closeUp={closeUp}
              dragOrbit={dragOrbit}
              onInspect={onInspect}
              onReady={handleReady}
            />
          </Suspense>

          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={1.08} luminanceSmoothing={0.25} intensity={0.58} />
            <Noise opacity={0.022} />
            <Vignette eskil={false} offset={0.22} darkness={0.55} />
          </EffectComposer>
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
