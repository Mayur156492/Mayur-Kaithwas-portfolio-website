import { Component, memo, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas, createPortal, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { StratumWorld } from './StratumScene3D';
import { MaquetteWorld } from './PunarnirmanScene3D';
import { FacialSensorWorld } from './OptiTriageScene3D';
import { CityFlowWorld } from './CityFlowScene3D';
import { SmartClassroomBench } from './SmartClassroomScene3D';
import { PulseFlowRig } from './PulseFlowScene3D';
import { CppDiagnosticPrism } from './CppDiagnosticScene3D';

export type ExhibitId =
  | 'stratum'
  | 'punarnirman'
  | 'optitriage'
  | 'cityflow'
  | 'smart-classroom'
  | 'pulseflow'
  | 'cpp-diagnostic';

export interface ExhibitReelCanvasProps {
  trackMapRef: React.MutableRefObject<Partial<Record<ExhibitId, HTMLDivElement | null>>>;
  hoverOrbitsRef: React.MutableRefObject<Record<ExhibitId, { yaw: number; pitch: number }>>;
  stratumScrollRef: React.RefObject<number>;
  active?: boolean;
  isMobile?: boolean;
  onReady?: () => void;
  onFallback?: () => void;
}

class ReelErrorBoundary extends Component<
  { children: ReactNode; onError?: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError?.();
  }
  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

const BG_COLOR = new THREE.Color('#11100e');

/**
 * Priority 1 pass: clears the shared transparent canvas once per frame before
 * individual visible scissor viewports draw into their exact card bounds.
 */
function ClearFrame({ onFirstFrame }: { onFirstFrame?: () => void }) {
  const sent = useRef(false);

  useFrame(({ gl, size }) => {
    gl.autoClear = false;
    gl.setScissorTest(false);
    gl.setViewport(0, 0, size.width, size.height);
    gl.setClearColor(0x000000, 0);
    gl.clear(true, true, false);
    if (!sent.current) {
      sent.current = true;
      onFirstFrame?.();
    }
  }, 1);

  return null;
}

interface ReelViewportProps {
  id: ExhibitId;
  compileDelayMs: number;
  isMobile: boolean;
  trackMapRef: React.MutableRefObject<Partial<Record<ExhibitId, HTMLDivElement | null>>>;
  visibleRef?: React.MutableRefObject<boolean>;
  cameraPosition: [number, number, number];
  fov: number;
  fogDensity?: number;
  children: ReactNode;
}

/**
 * Portals a dedicated virtual THREE.Scene + PerspectiveCamera inside the single
 * shared WebGL2 context, precompiles its shaders in staggered idle slots so
 * scrolling never triggers mid-swipe shader stalls, and renders strictly inside
 * its card's scissor rect only when visible.
 */
function ReelViewport({
  id,
  compileDelayMs,
  isMobile,
  trackMapRef,
  visibleRef,
  cameraPosition,
  fov,
  fogDensity = 0.044,
  children,
}: ReelViewportProps) {
  const { gl, scene: rootScene } = useThree();

  const [virtualScene] = useState(() => {
    const s = new THREE.Scene();
    s.background = BG_COLOR;
    s.fog = new THREE.FogExp2('#11100e', fogDensity);
    return s;
  });

  const [virtualCamera] = useState(() => {
    const cam = new THREE.PerspectiveCamera(fov, 16 / 9.6, 0.1, 48);
    cam.position.set(cameraPosition[0], cameraPosition[1], cameraPosition[2]);
    cam.lookAt(0, 0, 0);
    return cam;
  });

  // Precompile GLSL shaders in staggered slots after boot to eliminate mid-swipe 500–900ms shader stalls on mobile GPUs
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (rootScene.environment && virtualScene.environment !== rootScene.environment) {
        virtualScene.environment = rootScene.environment;
      }
      try {
        gl.compile(virtualScene, virtualCamera);
      } catch {
        // Ignore if context was disposed before compile timer fired
      }
    }, compileDelayMs);
    return () => window.clearTimeout(timer);
  }, [gl, rootScene, virtualScene, virtualCamera, compileDelayMs]);

  useFrame(({ gl: renderer, size }) => {
    const el = trackMapRef.current[id];
    if (!el) {
      if (visibleRef) visibleRef.current = false;
      return;
    }

    const rect = el.getBoundingClientRect();
    const canvasRect = renderer.domElement.getBoundingClientRect();
    const vw = size.width;
    const vh = window.innerHeight || size.height;

    // On mobile, skip tiny edge slivers (< 24px overlap) to keep GPU capped at 1-2 scenes per frame
    const edgePad = isMobile ? -20 : 24;
    const isOnScreen =
      rect.width >= 4 &&
      rect.height >= 4 &&
      rect.bottom > -edgePad &&
      rect.top < vh + edgePad;

    if (visibleRef) visibleRef.current = isOnScreen;
    if (!isOnScreen) return;

    // Share the single baked studio IBL cubemap across all 7 virtual scenes
    if (rootScene.environment && virtualScene.environment !== rootScene.environment) {
      virtualScene.environment = rootScene.environment;
    }

    const aspect = rect.width / rect.height;
    if (Math.abs(virtualCamera.aspect - aspect) > 0.001) {
      virtualCamera.aspect = aspect;
      virtualCamera.updateProjectionMatrix();
    }

    const left = rect.left - canvasRect.left;
    const bottom = canvasRect.bottom - rect.bottom;

    if (left + rect.width <= 0 || left >= vw || bottom + rect.height <= 0 || bottom >= size.height) {
      return;
    }

    renderer.autoClear = false;
    renderer.setScissorTest(true);
    renderer.setViewport(left, bottom, rect.width, rect.height);
    renderer.setScissor(left, bottom, rect.width, rect.height);
    renderer.setClearColor(0x11100e, 1);
    renderer.clear(true, true, false);
    renderer.render(virtualScene, virtualCamera);
    renderer.setScissorTest(false);
  }, 2);

  return createPortal(children, virtualScene, { camera: virtualCamera });
}

function SharedExhibitWorlds({
  trackMapRef,
  hoverOrbitsRef,
  stratumScrollRef,
  isMobile,
  onReady,
}: {
  trackMapRef: React.MutableRefObject<Partial<Record<ExhibitId, HTMLDivElement | null>>>;
  hoverOrbitsRef: React.MutableRefObject<Record<ExhibitId, { yaw: number; pitch: number }>>;
  stratumScrollRef: React.RefObject<number>;
  isMobile: boolean;
  onReady?: () => void;
}) {
  const stratumOrbit = useRef({ yaw: 0, pitch: 0 });
  const punarnirmanOrbit = useRef({ yaw: 0, pitch: 0 });
  const optitriageOrbit = useRef({ yaw: 0, pitch: 0 });
  const cityflowOrbit = useRef({ yaw: 0, pitch: 0 });
  const classroomOrbit = useRef({ yaw: 0, pitch: 0 });
  const pulseflowOrbit = useRef({ yaw: 0, pitch: 0 });
  const cppOrbit = useRef({ yaw: 0, pitch: 0 });

  const optiVisible = useRef(true);
  const cityVisible = useRef(true);
  const pulseVisible = useRef(true);

  useFrame(() => {
    if (isMobile) return;
    const h = hoverOrbitsRef.current;
    stratumOrbit.current.yaw = h.stratum.yaw;
    stratumOrbit.current.pitch = h.stratum.pitch;
    punarnirmanOrbit.current.yaw = h.punarnirman.yaw;
    punarnirmanOrbit.current.pitch = h.punarnirman.pitch;
    optitriageOrbit.current.yaw = h.optitriage.yaw;
    optitriageOrbit.current.pitch = h.optitriage.pitch;
    cityflowOrbit.current.yaw = h.cityflow.yaw;
    cityflowOrbit.current.pitch = h.cityflow.pitch;
    classroomOrbit.current.yaw = h['smart-classroom'].yaw;
    classroomOrbit.current.pitch = h['smart-classroom'].pitch;
    pulseflowOrbit.current.yaw = h.pulseflow.yaw;
    pulseflowOrbit.current.pitch = h.pulseflow.pitch;
    cppOrbit.current.yaw = h['cpp-diagnostic'].yaw;
    cppOrbit.current.pitch = h['cpp-diagnostic'].pitch;
  });

  return (
    <>
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.4} color="#f5e6cf" position={[0, 7, 2]} scale={[9, 2.5, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={3.1} color="#d8a863" position={[6, 2, 3]} scale={[3, 7, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.5} color="#c2cbd6" position={[-6, 2, -2]} scale={[3.5, 6, 1]} target={[0, 0, 0]} />
      </Environment>

      <ClearFrame onFirstFrame={onReady} />

      {/* 01 // Stratum */}
      <ReelViewport id="stratum" compileDelayMs={180} isMobile={isMobile} trackMapRef={trackMapRef} cameraPosition={[3.8, 5.2, 7.2]} fov={33} fogDensity={0.048}>
        <ambientLight intensity={0.32} color="#ded7c9" />
        <directionalLight position={[-4, 7, 4]} intensity={2.35} color="#f5e6cf" />
        <directionalLight position={[5, 3, -4]} intensity={1.25} color="#c49a5d" />
        <Suspense fallback={null}>
          <StratumWorld
            snapshot={1}
            scrollProgress={stratumScrollRef}
            inspected={null}
            interactive={false}
            closeUp
            lightweight={isMobile}
            dragOrbit={stratumOrbit}
          />
        </Suspense>
      </ReelViewport>

      {/* 02 // Punarnirman */}
      <ReelViewport id="punarnirman" compileDelayMs={320} isMobile={isMobile} trackMapRef={trackMapRef} cameraPosition={[0, 5.5, 6.8]} fov={33}>
        <ambientLight intensity={0.28} color="#ded7c9" />
        <directionalLight position={[-6, 4, -5]} intensity={1.05} color="#a8b4c4" />
        <Suspense fallback={null}>
          <MaquetteWorld
            costShock={0}
            angle={-35}
            chapterProgress={0}
            selectedParcel={null}
            lightingMode="studio"
            interactive={false}
            closeUp
            lightweight={isMobile}
            dragOrbit={punarnirmanOrbit}
          />
        </Suspense>
      </ReelViewport>

      {/* 03 // OptiTriage */}
      <ReelViewport id="optitriage" compileDelayMs={460} isMobile={isMobile} trackMapRef={trackMapRef} visibleRef={optiVisible} cameraPosition={[0, 0.18, 5.2]} fov={35} fogDensity={0.055}>
        <ambientLight intensity={0.3} color="#ded7c9" />
        <directionalLight position={[4.5, 5.5, 5.5]} intensity={2.4} color="#f5e6cf" />
        <directionalLight position={[-5, 2, -3]} intensity={1.35} color="#c49a5d" />
        <directionalLight position={[0, -4, 3]} intensity={0.68} color="#a4b0c0" />
        <Suspense fallback={null}>
          <FacialSensorWorld
            feedMode="clean"
            chapterProgress={0}
            selectedRoi={null}
            interactive={false}
            closeUp
            visibleRef={optiVisible}
            dragOrbit={optitriageOrbit}
          />
        </Suspense>
      </ReelViewport>

      {/* 04 // CityFlow Command */}
      <ReelViewport id="cityflow" compileDelayMs={600} isMobile={isMobile} trackMapRef={trackMapRef} visibleRef={cityVisible} cameraPosition={[-4.5, 6.2, 7.2]} fov={33}>
        <ambientLight intensity={0.3} color="#ded7c9" />
        <directionalLight position={[6, 9, 5]} intensity={2.35} color="#f5e6cf" />
        <directionalLight position={[-6, 4, -5]} intensity={1.05} color="#a9b5c4" />
        <Suspense fallback={null}>
          <CityFlowWorld
            scenario="priority"
            chapterProgress={0}
            selectedJunction={null}
            interactive={false}
            closeUp
            lightweight={isMobile}
            visibleRef={cityVisible}
            dragOrbit={cityflowOrbit}
          />
        </Suspense>
      </ReelViewport>

      {/* 05 // ESP32 Smart Classroom */}
      <ReelViewport id="smart-classroom" compileDelayMs={740} isMobile={isMobile} trackMapRef={trackMapRef} cameraPosition={[-3.8, 5.6, 6.8]} fov={33}>
        <ambientLight intensity={0.3} color="#ded7c9" />
        <directionalLight position={[6, 9, 5]} intensity={2.35} color="#f5e6cf" />
        <directionalLight position={[-6, 4, -5]} intensity={1.1} color="#a9b5c4" />
        <Suspense fallback={null}>
          <SmartClassroomBench
            hardwareState="ventilation"
            darkMode={false}
            chapterProgress={0}
            selectedModule={null}
            interactive={false}
            closeUp
            lightweight={isMobile}
            dragOrbit={classroomOrbit}
          />
        </Suspense>
      </ReelViewport>

      {/* 06 // PulseFlow */}
      <ReelViewport id="pulseflow" compileDelayMs={880} isMobile={isMobile} trackMapRef={trackMapRef} visibleRef={pulseVisible} cameraPosition={[-3.9, 5.7, 7.1]} fov={33}>
        <ambientLight intensity={0.3} color="#ded7c9" />
        <directionalLight position={[6, 9, 5]} intensity={2.35} color="#f5e6cf" />
        <directionalLight position={[-6, 4, -5]} intensity={1.1} color="#a9b5c4" />
        <Suspense fallback={null}>
          <PulseFlowRig
            workload="burst"
            chapterProgress={0}
            selectedStage={null}
            interactive={false}
            closeUp
            lightweight={isMobile}
            visibleRef={pulseVisible}
            dragOrbit={pulseflowOrbit}
          />
        </Suspense>
      </ReelViewport>

      {/* 07 // C++ Diagnostic */}
      <ReelViewport id="cpp-diagnostic" compileDelayMs={1020} isMobile={isMobile} trackMapRef={trackMapRef} cameraPosition={[-3.2, 4.9, 7.6]} fov={33}>
        <ambientLight intensity={0.3} color="#ded7c9" />
        <directionalLight position={[6, 9, 5]} intensity={2.35} color="#f5e6cf" />
        <directionalLight position={[-6, 4, -5]} intensity={1.15} color="#a9b5c4" />
        <Suspense fallback={null}>
          <CppDiagnosticPrism
            diagnosticCase="ptr-ref"
            chapterProgress={0}
            selectedNode={null}
            interactive={false}
            closeUp
            lightweight={isMobile}
            dragOrbit={cppOrbit}
          />
        </Suspense>
      </ReelViewport>
    </>
  );
}

/**
 * Single shared WebGL2 Canvas rendering all 7 homepage exhibit cards inside one
 * context via scissor-clipped virtual viewports. Uses fixed `100lvh` height so
 * mobile browser address-bar bounces never trigger WebGL framebuffer reallocation.
 */
const ExhibitReelCanvas = memo(function ExhibitReelCanvas({
  trackMapRef,
  hoverOrbitsRef,
  stratumScrollRef,
  active = true,
  isMobile = false,
  onReady,
  onFallback,
}: ExhibitReelCanvasProps) {
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    if (contextLost) onFallback?.();
  }, [contextLost, onFallback]);

  if (contextLost) return null;

  return (
    <ReelErrorBoundary onError={onFallback}>
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100lvh',
          zIndex: 1,
          pointerEvents: 'none',
          visibility: active ? 'visible' : 'hidden',
        }}
      >
        <Canvas
          frameloop={active ? 'always' : 'never'}
          dpr={isMobile ? [1, 1.25] : [1, 1.5]}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.1,
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
          }}
        >
          <SharedExhibitWorlds
            trackMapRef={trackMapRef}
            hoverOrbitsRef={hoverOrbitsRef}
            stratumScrollRef={stratumScrollRef}
            isMobile={isMobile}
            onReady={onReady}
          />
        </Canvas>
      </div>
    </ReelErrorBoundary>
  );
});

export default ExhibitReelCanvas;
