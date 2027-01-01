import { Component, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { CameraRig } from './CameraRig';
import { ObsidianTower } from './ObsidianTower';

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
 * Hosts the Colab Cycles-baked Obsidian Monolith Tower exterior + volcanic terrain
 * and the 22m Interior Brutalist Cathedral Shaft + Ground Exit Vault.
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
          camera={{ position: [3.4, 3.1, 15.8], fov: 36, near: 0.1, far: 95 }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setDisabled(true);
            });
          }}
        >
          <color attach="background" args={['#0c0c0b']} />
          <fogExp2 attach="fog" args={['#0c0c0b', 0.038]} />

          {/* Architectural Moon/Studio Key + Cool Volcanic Rim + Subtle Warm Bounce */}
          <ambientLight intensity={0.32} color="#ded7c9" />
          <directionalLight position={[12, 14, 10]} intensity={2.25} color="#f3e2c8" />
          <directionalLight position={[-14, 10, -10]} intensity={1.95} color="#b8c6d8" />
          <directionalLight position={[2, -8, 6]} intensity={0.72} color="#c49a5d" />

          {/* Soft Studio Softbox Environment Reflections (Brushed Brass & Grazing Stone Edges) */}
          <Environment resolution={128} frames={1}>
            <group rotation={[-Math.PI / 4, 0, 0]}>
              <Lightformer
                form="rect"
                intensity={1.7}
                color="#ecdcc5"
                position={[0, 8, 2]}
                scale={[14, 4, 1]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="rect"
                intensity={2.2}
                color="#cfa161"
                position={[9, 3, 4]}
                scale={[5, 10, 1]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="rect"
                intensity={1.35}
                color="#a9b7c9"
                position={[-9, 4, -3]}
                scale={[6, 10, 1]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="ring"
                intensity={0.8}
                color="#d8d0c1"
                position={[0, -6, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                scale={10}
              />
            </group>
          </Environment>

          <CameraRig />

          <Suspense fallback={null}>
            <ObsidianTower lightweight={isMobile} />
          </Suspense>

          {!isMobile && (
            <EffectComposer multisampling={0}>
              <Bloom
                mipmapBlur
                luminanceThreshold={1.15}
                luminanceSmoothing={0.28}
                intensity={0.44}
              />
              <Noise opacity={0.022} />
              <Vignette eskil={false} offset={0.22} darkness={0.58} />
            </EffectComposer>
          )}
        </Canvas>
      </div>
    </StageErrorBoundary>
  );
}
