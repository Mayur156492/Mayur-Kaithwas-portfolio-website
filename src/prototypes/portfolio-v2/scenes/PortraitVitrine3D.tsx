import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { Environment, Lightformer, RoundedBox } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { palette } from '../palette';
import { usePbrTextures } from '../stage/usePbrTextures';

export interface PortraitVitrine3DProps {
  src?: string;
  onReady?: () => void;
}

class VitrineErrorBoundary extends Component<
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

const portraitPlateVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Full-HD photographic portrait shader recessed inside the 3D glass vitrine:
 * - Preserves 100% crisp facial sharpness from portrait.jpg
 * - Melts the bright light-grey studio wall outside the subject into deep obsidian
 * - Grades at rest into moody warm stone/obsidian chiaroscuro
 * - Illuminates into rich lifelike natural warmth + grazing brass sheen near the cursor
 */
const portraitPlateFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uPointer;
  uniform float uHover;
  uniform float uTime;

  varying vec2 vUv;

  void main() {
    // Center-crop slightly higher so head & blazer sit with museum framing
    vec2 uv = vec2(vUv.x, mix(0.04, 0.98, vUv.y));
    // Subtle 2.5D parallax UV offset inside the glass chamber
    uv += (uPointer - 0.5) * 0.018 * uHover;
    uv = clamp(uv, 0.002, 0.998);

    vec4 tex = texture2D(uMap, uv);
    vec3 col = tex.rgb;

    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    float maxC = max(col.r, max(col.g, col.b));
    float minC = min(col.r, min(col.g, col.b));
    float sat = maxC > 0.001 ? (maxC - minC) / maxC : 0.0;

    // Anatomical bust envelope (u: -1..1, v: -1..1) to melt bright studio wall into dark obsidian
    vec2 p = vUv * 2.0 - 1.0;
    float headD = length(vec2((p.x - 0.01) / 0.48, (p.y - 0.25) / 0.54));
    float neckD = length(vec2(p.x / 0.34, (p.y + 0.16) / 0.32));
    float torsoD = length(vec2(p.x / 0.94, (p.y + 0.84) / 0.72));
    float subjectD = min(headD, min(neckD, torsoD));

    // Smoothly darken the pale studio wall outside the bust silhouette into deep obsidian
    float outsideWall = smoothstep(0.76, 1.08, subjectD);
    float bgDarken = clamp(outsideWall * 0.94, 0.0, 0.96);

    // Rich gallery vignette anchoring the edges into dark obsidian
    float edgeVignette = smoothstep(1.32, 0.56, length(vec2(p.x * 0.95, (p.y - 0.04) * 0.88)));

    // Editorial chiaroscuro contrast curve (rich obsidian blacks + warm stone highlights)
    float sCurve = smoothstep(0.05, 0.94, lum);
    vec3 obsidian = vec3(0.032, 0.03, 0.027);
    vec3 warmTone = mix(
      vec3(0.075, 0.064, 0.052),
      vec3(0.95, 0.89, 0.80),
      pow(clamp(sCurve, 0.001, 1.0), 0.96)
    );
    // Keep natural warmth & contrast (~48% color blend) so skin & collar look crisp and lifelike
    vec3 contrastedCol = mix(vec3(0.04), col, 1.12);
    vec3 restingGrade = mix(warmTone, contrastedCol * vec3(1.03, 0.99, 0.93), 0.48);

    // Cursor spotlight blooms into richer natural color & subtle warm key illumination
    float spotDist = length((vUv - uPointer) * vec2(0.88, 1.0));
    float spot = (1.0 - smoothstep(0.06, 0.62, spotDist)) * uHover;
    vec3 naturalLit = contrastedCol * vec3(1.08, 1.04, 0.98);
    vec3 graded = mix(restingGrade, naturalLit, spot * 0.84);

    // Melt outer studio wall seamlessly into obsidian chamber
    vec3 finalCol = mix(graded, obsidian, bgDarken);
    finalCol = mix(obsidian, finalCol, 0.22 + 0.78 * edgeVignette);

    // Subtle grazing warm brass light sweep across the recessed portrait surface
    float sweepCoord = vUv.x * 0.85 + vUv.y * 0.52 - (0.68 + (uPointer.x - 0.5) * 0.45 + sin(uTime * 0.55) * 0.06);
    float sheen = exp(-pow(sweepCoord * 5.2, 2.0)) * (0.07 + 0.11 * uHover);
    finalCol += vec3(0.88, 0.69, 0.40) * sheen;

    // Subtle crisp inner hairline border
    float bx = step(vUv.x, 0.008) + step(0.992, vUv.x);
    float by = step(vUv.y, 0.007) + step(0.993, vUv.y);
    float border = clamp(bx + by, 0.0, 1.0);
    finalCol = mix(finalCol, vec3(0.62, 0.49, 0.30), border * 0.35);

    gl_FragColor = vec4(finalCol, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const glassSheenVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

/**
 * Crystal-clear front optical glass surface shader:
 * stays razor-transparent over the portrait while rendering Igloo-style Fresnel rim reflections,
 * subtle micro-frost perimeter edges, and a diagonal specular glass sweep that tracks tilt/pointer.
 */
const glassSheenFragment = /* glsl */ `
  uniform vec2 uPointer;
  uniform float uHover;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float ndotv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
    float fresnel = pow(max(0.001, 1.0 - ndotv), 2.6);

    // Subtle frosted bezel around the outer 6% rim of the glass prism
    vec2 edge = min(vUv, 1.0 - vUv);
    float bevelEdge = 1.0 - smoothstep(0.0, 0.065, min(edge.x, edge.y));

    // Crisp diagonal studio softbox reflection sweeping across the crystal surface
    float diag1 = vUv.x * 0.72 - vUv.y * 0.65 - (uPointer.x - 0.5) * 0.55 - 0.05;
    float glint1 = exp(-pow(diag1 * 7.5, 2.0)) * (0.14 + 0.14 * uHover);

    float diag2 = vUv.x * 0.72 - vUv.y * 0.65 - (uPointer.x - 0.5) * 0.55 + 0.24;
    float glint2 = exp(-pow(diag2 * 16.0, 2.0)) * (0.09 + 0.08 * uHover);

    // Subtle warm brass reflection on edges + crisp ivory softbox reflection across glass
    vec3 warmIvory = vec3(0.95, 0.91, 0.84);
    vec3 brass = vec3(0.84, 0.64, 0.36);

    vec3 col = warmIvory * (glint1 + glint2) + brass * (fresnel * 0.52 + bevelEdge * 0.38);
    float alpha = clamp(glint1 * 0.85 + glint2 * 0.7 + fresnel * 0.34 + bevelEdge * 0.26, 0.0, 0.58);

    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

interface VitrineMeshProps {
  src: string;
  pointerRef: React.MutableRefObject<{ x: number; y: number; active: boolean }>;
  dragOrbit: React.MutableRefObject<{ yaw: number; pitch: number }>;
  onReady?: () => void;
}

function VitrineSculpture({ src, pointerRef, dragOrbit, onReady }: VitrineMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const readySent = useRef(false);

  const portraitTex = useLoader(THREE.TextureLoader, src);
  const { brassRoughness, basaltBump } = usePbrTextures([2, 2]);

  useEffect(() => {
    portraitTex.colorSpace = THREE.SRGBColorSpace;
    portraitTex.anisotropy = 8;
    portraitTex.minFilter = THREE.LinearMipmapLinearFilter;
    portraitTex.magFilter = THREE.LinearFilter;
    portraitTex.needsUpdate = true;
  }, [portraitTex]);

  const plateUniforms = useMemo(
    () => ({
      uMap: { value: portraitTex },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uHover: { value: 0 },
      uTime: { value: 0 },
    }),
    [portraitTex],
  );

  const glassUniforms = useMemo(
    () => ({
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uHover: { value: 0 },
      uTime: { value: 0 },
    }),
    [],
  );

  const slabW = 2.42;
  const slabH = 2.86;
  const slabD = 0.26;

  const glassEdgeGeo = useMemo(() => {
    const box = new THREE.BoxGeometry(slabW + 0.012, slabH + 0.012, slabD + 0.012);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    return edges;
  }, []);

  useEffect(() => {
    return () => {
      glassEdgeGeo.dispose();
    };
  }, [glassEdgeGeo]);

  const smoothYaw = useRef(0);
  const smoothPitch = useRef(0);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();

    if (!readySent.current) {
      readySent.current = true;
      onReady?.();
    }

    const p = pointerRef.current;
    plateUniforms.uTime.value = t;
    plateUniforms.uPointer.value.x = THREE.MathUtils.damp(plateUniforms.uPointer.value.x, p.x, 7.5, delta);
    plateUniforms.uPointer.value.y = THREE.MathUtils.damp(plateUniforms.uPointer.value.y, p.y, 7.5, delta);
    plateUniforms.uHover.value = THREE.MathUtils.damp(plateUniforms.uHover.value, p.active ? 1 : 0, 5.5, delta);

    glassUniforms.uTime.value = t;
    glassUniforms.uPointer.value.copy(plateUniforms.uPointer.value);
    glassUniforms.uHover.value = plateUniforms.uHover.value;

    smoothYaw.current = THREE.MathUtils.damp(smoothYaw.current, dragOrbit.current.yaw, 5.5, delta);
    smoothPitch.current = THREE.MathUtils.damp(smoothPitch.current, dragOrbit.current.pitch, 5.5, delta);

    if (groupRef.current) {
      groupRef.current.rotation.y = smoothYaw.current + Math.sin(t * 0.45) * 0.055;
      groupRef.current.rotation.x = smoothPitch.current + Math.cos(t * 0.38) * 0.022;
      groupRef.current.position.y = Math.sin(t * 0.7) * 0.028;
    }
  });

  // Four machined brushed-brass L-clamps physically gripping the glass prism corners
  const corners: Array<{ x: number; y: number; sx: number; sy: number }> = [
    { x: -slabW / 2, y: slabH / 2, sx: 1, sy: -1 },
    { x: slabW / 2, y: slabH / 2, sx: -1, sy: -1 },
    { x: -slabW / 2, y: -slabH / 2, sx: 1, sy: 1 },
    { x: slabW / 2, y: -slabH / 2, sx: -1, sy: 1 },
  ];

  return (
    <group ref={groupRef}>
      {/* Honed Dark Basalt Architectural Backplate */}
      <RoundedBox args={[slabW, slabH, 0.1]} radius={0.025} smoothness={3} position={[0, 0, -0.09]}>
        <meshStandardMaterial
          color="#191714"
          bumpMap={basaltBump}
          bumpScale={0.015}
          roughnessMap={basaltBump}
          roughness={0.76}
          metalness={0.22}
        />
      </RoundedBox>

      {/* Crisp Full-HD Chiaroscuro Portrait Plate Recessed Inside the Chamber */}
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[slabW - 0.14, slabH - 0.14]} />
        <shaderMaterial
          vertexShader={portraitPlateVertex}
          fragmentShader={portraitPlateFragment}
          uniforms={plateUniforms}
        />
      </mesh>

      {/* Thick Beveled Smoked-Glass Side Prism Walls (Visible 3D Refraction Depth When Tilted) */}
      {/* Top & Bottom glass edges */}
      <mesh position={[0, slabH / 2 - 0.022, 0.045]}>
        <boxGeometry args={[slabW, 0.044, 0.19]} />
        <meshPhysicalMaterial
          color="#3a3329"
          roughness={0.14}
          metalness={0.15}
          clearcoat={1}
          clearcoatRoughness={0.06}
          transparent
          opacity={0.72}
          envMapIntensity={2.0}
        />
      </mesh>
      <mesh position={[0, -slabH / 2 + 0.022, 0.045]}>
        <boxGeometry args={[slabW, 0.044, 0.19]} />
        <meshPhysicalMaterial
          color="#3a3329"
          roughness={0.14}
          metalness={0.15}
          clearcoat={1}
          clearcoatRoughness={0.06}
          transparent
          opacity={0.72}
          envMapIntensity={2.0}
        />
      </mesh>
      {/* Left & Right glass edges */}
      <mesh position={[-slabW / 2 + 0.022, 0, 0.045]}>
        <boxGeometry args={[0.044, slabH - 0.088, 0.19]} />
        <meshPhysicalMaterial
          color="#3a3329"
          roughness={0.14}
          metalness={0.15}
          clearcoat={1}
          clearcoatRoughness={0.06}
          transparent
          opacity={0.72}
          envMapIntensity={2.0}
        />
      </mesh>
      <mesh position={[slabW / 2 - 0.022, 0, 0.045]}>
        <boxGeometry args={[0.044, slabH - 0.088, 0.19]} />
        <meshPhysicalMaterial
          color="#3a3329"
          roughness={0.14}
          metalness={0.15}
          clearcoat={1}
          clearcoatRoughness={0.06}
          transparent
          opacity={0.72}
          envMapIntensity={2.0}
        />
      </mesh>

      {/* Crystal-Clear Front Optical Glass Plane (Parallax Offset +0.14 Ahead of Portrait!) */}
      <mesh position={[0, 0, 0.14]}>
        <planeGeometry args={[slabW, slabH]} />
        <shaderMaterial
          vertexShader={glassSheenVertex}
          fragmentShader={glassSheenFragment}
          uniforms={glassUniforms}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* Precision Hairline Glass Prism Perimeter */}
      <lineSegments geometry={glassEdgeGeo} position={[0, 0, 0.015]}>
        <lineBasicMaterial color={palette.brass} transparent opacity={0.44} />
      </lineSegments>

      {/* Four Machined 3D Brushed-Brass Corner Clamps Gripping the Vitrine */}
      {corners.map((c, idx) => (
        <group key={idx} position={[c.x, c.y, 0.045]}>
          {/* Horizontal brass bracket arm */}
          <RoundedBox
            args={[0.34, 0.055, 0.27]}
            radius={0.01}
            smoothness={2}
            position={[c.sx * 0.14, c.sy * -0.006, 0]}
          >
            <meshStandardMaterial
              color={palette.brass}
              roughnessMap={brassRoughness}
              metalness={0.94}
              roughness={0.28}
              envMapIntensity={1.85}
            />
          </RoundedBox>
          {/* Vertical brass bracket arm */}
          <RoundedBox
            args={[0.055, 0.34, 0.27]}
            radius={0.01}
            smoothness={2}
            position={[c.sx * -0.006, c.sy * 0.14, 0]}
          >
            <meshStandardMaterial
              color={palette.brass}
              roughnessMap={brassRoughness}
              metalness={0.94}
              roughness={0.28}
              envMapIntensity={1.85}
            />
          </RoundedBox>
          {/* Tiny glowing brass alignment pin on front face */}
          <mesh position={[c.sx * 0.045, c.sy * 0.045, 0.142]}>
            <cylinderGeometry args={[0.014, 0.014, 0.016, 12]} />
            <meshStandardMaterial
              color="#f0cb8b"
              emissive={palette.brass}
              emissiveIntensity={1.35}
              metalness={0.9}
              roughness={0.2}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Subtle Rear Precision Orbital Arc (Creates Deep 3D Parallax Behind the Vitrine When Tilted) */}
      <mesh position={[0, 0, -0.42]} rotation={[0.08, 0.06, 0]}>
        <ringGeometry args={[1.64, 1.652, 96]} />
        <meshBasicMaterial color={palette.brass} transparent opacity={0.28} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function PortraitStaticFallback({ src }: { src: string }) {
  return (
    <img
      src={src}
      alt="Mayur Kaithwas"
      loading="lazy"
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        objectPosition: '50% 24%',
        filter: 'contrast(1.08) brightness(0.92) saturate(0.72)',
        display: 'block',
      }}
    />
  );
}

export default function PortraitVitrine3D({
  src = '/portrait.jpg',
  onReady,
}: PortraitVitrine3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [use3D, setUse3D] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  const pointerRef = useRef({ x: 0.5, y: 0.5, active: false });
  const dragOrbit = useRef({ yaw: 0, pitch: 0 });
  const dragging = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const schematic = new URLSearchParams(window.location.search).has('schematic');
    const sync = () => setUse3D(!motion.matches && !schematic);
    sync();
    motion.addEventListener('change', sync);
    return () => motion.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: '180px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (!use3D || contextLost) {
    return (
      <div ref={hostRef} style={{ position: 'relative', width: '100%', height: '100%' }}>
        <PortraitStaticFallback src={src} />
      </div>
    );
  }

  return (
    <VitrineErrorBoundary fallback={<PortraitStaticFallback src={src} />}>
      <div
        ref={hostRef}
        role="img"
        aria-label="Portrait of Mayur Kaithwas inside a 3D smoked-glass architectural vitrine. Hover to illuminate or drag to tilt."
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          cursor: 'grab',
          touchAction: 'pan-y',
          background: '#0d0c0b',
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          dragging.current = { active: true, x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          const bounds = e.currentTarget.getBoundingClientRect();
          if (bounds.width && bounds.height) {
            const ux = THREE.MathUtils.clamp((e.clientX - bounds.left) / bounds.width, 0, 1);
            const uy = THREE.MathUtils.clamp(1 - (e.clientY - bounds.top) / bounds.height, 0, 1);
            pointerRef.current.x = ux;
            pointerRef.current.y = uy;
            pointerRef.current.active = true;

            if (dragging.current.active) {
              const dx = e.clientX - dragging.current.x;
              const dy = e.clientY - dragging.current.y;
              dragging.current.x = e.clientX;
              dragging.current.y = e.clientY;
              dragOrbit.current.yaw = THREE.MathUtils.clamp(dragOrbit.current.yaw + dx * 0.008, -0.62, 0.62);
              dragOrbit.current.pitch = THREE.MathUtils.clamp(dragOrbit.current.pitch + dy * 0.006, -0.32, 0.32);
            } else {
              dragOrbit.current.yaw = (ux * 2 - 1) * 0.24;
              dragOrbit.current.pitch = -(uy * 2 - 1) * 0.14;
            }
          }
        }}
        onPointerUp={() => {
          dragging.current.active = false;
        }}
        onPointerLeave={() => {
          dragging.current.active = false;
          pointerRef.current.active = false;
          pointerRef.current.x = 0.5;
          pointerRef.current.y = 0.5;
          dragOrbit.current.yaw = 0;
          dragOrbit.current.pitch = 0;
        }}
      >
        <Canvas
          frameloop={visible ? 'always' : 'never'}
          dpr={[1, 1.75]}
          camera={{ position: [0, 0, 5.45], fov: 36, near: 0.1, far: 25 }}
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
          <color attach="background" args={['#0d0c0b']} />

          <ambientLight intensity={0.35} color="#ded7c9" />
          <directionalLight position={[4, 5, 5]} intensity={2.2} color="#f5e7cf" />
          <directionalLight position={[-4, -2, 3]} intensity={1.1} color="#c49a5d" />

          <Environment resolution={256} frames={1}>
            <Lightformer form="rect" intensity={2.8} color="#f6ead6" position={[0, 5, 3]} scale={[8, 2, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={3.2} color="#d8a863" position={[6, 1, 3]} scale={[3, 7, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={1.5} color="#c6ced8" position={[-6, 2, 1]} scale={[3, 7, 1]} target={[0, 0, 0]} />
          </Environment>

          <Suspense fallback={null}>
            <VitrineSculpture
              src={src}
              pointerRef={pointerRef}
              dragOrbit={dragOrbit}
              onReady={onReady}
            />
          </Suspense>

          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={1.08} luminanceSmoothing={0.26} intensity={0.45} />
            <Noise opacity={0.018} />
            <Vignette eskil={false} offset={0.26} darkness={0.42} />
          </EffectComposer>
        </Canvas>
      </div>
    </VitrineErrorBoundary>
  );
}
