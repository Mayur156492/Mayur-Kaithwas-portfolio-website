import { Component, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { CameraRig } from './CameraRig';
import { ObsidianMonolith } from './ObsidianMonolith';

class StageErrorBoundary extends Component<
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

function StaticObsidianBackdrop() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        background:
          'radial-gradient(ellipse 68% 60% at 72% 38%, rgba(196, 154, 93, 0.14), transparent 65%), radial-gradient(ellipse 52% 48% at 24% 72%, rgba(41, 39, 34, 0.55), transparent 70%), #0c0c0b',
      }}
    />
  );
}

/**
 * Unified persistent full-viewport React Three Fiber stage for the homepage.
 * Provides studio Lightformer IBL reflections, obsidian atmospheric fog,
 * scroll-choreographed CameraRig, the ObsidianMonolith centerpiece, and
 * selective high-threshold Bloom + subtle film grain.
 */
export default function PortfolioStage({ paused = false }: { paused?: boolean }) {
  const [disabled, setDisabled] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarse = window.matchMedia('(pointer: coarse)');
    const schematic = new URLSearchParams(window.location.search).has('schematic');
    const sync = () => {
      setDisabled(motion.matches || schematic);
      setIsMobile(coarse.matches || window.innerWidth <= 820);
    };
    sync();
    motion.addEventListener('change', sync);
    coarse.addEventListener('change', sync);
    window.addEventListener('resize', sync);
    return () => {
      motion.removeEventListener('change', sync);
      coarse.removeEventListener('change', sync);
      window.removeEventListener('resize', sync);
    };
  }, []);

  if (disabled) {
    return <StaticObsidianBackdrop />;
  }

  return (
    <StageErrorBoundary fallback={<StaticObsidianBackdrop />}>
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100lvh',
          zIndex: 0,
          pointerEvents: 'none',
          background: '#0c0c0b',
        }}
      >
        <Canvas
          frameloop={paused ? 'never' : 'always'}
          dpr={isMobile ? 1 : [1, 1.5]}
          camera={{ position: [-0.35, 0.35, 8.3], fov: 34, near: 0.1, far: 60 }}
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
              setDisabled(true);
            });
          }}
        >
          <color attach="background" args={['#0c0c0b']} />
          <fogExp2 attach="fog" args={['#0c0c0b', 0.062]} />

          {/* Sculpted Studio Three-Point Lighting */}
          <ambientLight intensity={0.22} color="#ded7c9" />
          <directionalLight position={[6, 7, 5]} intensity={2.1} color="#f5e6cf" />
          <directionalLight position={[-6, 3, -4]} intensity={1.15} color="#a9b5c4" />
          <directionalLight position={[2, -5, 4]} intensity={0.85} color="#c49a5d" />

          {/* Procedural Studio Softbox Environment Map (Zero External HDR Fetches) */}
          <Environment resolution={128} frames={1}>
            <group rotation={[-Math.PI / 4, 0, 0]}>
              <Lightformer
                form="rect"
                intensity={2.6}
                color="#f4e6d0"
                position={[0, 6, 2]}
                scale={[10, 2.2, 1]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="rect"
                intensity={3.4}
                color="#d8a863"
                position={[7, 1.5, 3]}
                scale={[3.5, 8, 1]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="rect"
                intensity={1.6}
                color="#c7cfd9"
                position={[-7, 2.5, -2]}
                scale={[4, 9, 1]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="ring"
                intensity={1.1}
                color="#ded7c9"
                position={[0, -5, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                scale={8}
              />
            </group>
          </Environment>

          <CameraRig />

          <Suspense fallback={null}>
            <ObsidianMonolith lightweight={isMobile} />
          </Suspense>

          {!isMobile && (
            <EffectComposer multisampling={0}>
              <Bloom
                mipmapBlur
                luminanceThreshold={1.08}
                luminanceSmoothing={0.24}
                intensity={0.58}
              />
              <Noise opacity={0.028} />
              <Vignette eskil={false} offset={0.2} darkness={0.62} />
            </EffectComposer>
          )}
        </Canvas>
      </div>
    </StageErrorBoundary>
  );
}
