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

          {/* Sculpted Studio Three-Point + Raking Rim Lighting */}
          <ambientLight intensity={0.28} color="#ded7c9" />
          <directionalLight position={[6.5, 5.5, 4.5]} intensity={2.05} color="#f2e1c7" />
          <directionalLight position={[-6.5, 4.4, -4.4]} intensity={1.85} color="#c5d0dd" />
          <directionalLight position={[1.5, -5, 4.5]} intensity={0.92} color="#c49a5d" />

          {/* Procedural Studio Softbox Environment Map (Soft Warm Diffusion, No Harsh Specular Blowout) */}
          <Environment resolution={128} frames={1}>
            <group rotation={[-Math.PI / 4, 0, 0]}>
              <Lightformer
                form="rect"
                intensity={1.75}
                color="#ecdcc5"
                position={[0, 6, 2]}
                scale={[12, 3.2, 1]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="rect"
                intensity={2.25}
                color="#cfa161"
                position={[7.5, 1.8, 3]}
                scale={[4.5, 9, 1]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="rect"
                intensity={1.25}
                color="#adb7c4"
                position={[-7.5, 2.5, -2]}
                scale={[5, 9.5, 1]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="ring"
                intensity={0.85}
                color="#d8d0c1"
                position={[0, -5, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                scale={9}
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
                luminanceThreshold={1.18}
                luminanceSmoothing={0.28}
                intensity={0.42}
              />
              <Noise opacity={0.024} />
              <Vignette eskil={false} offset={0.2} darkness={0.62} />
            </EffectComposer>
          )}
        </Canvas>
      </div>
    </StageErrorBoundary>
  );
}
