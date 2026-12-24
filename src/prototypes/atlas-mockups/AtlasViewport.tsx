import React, { useEffect, useRef, useState } from 'react';
import {
  evaluateAtlasCapabilities,
  supportsWebGL2,
} from '../../components/Hero/atlas/atlasCapabilities';
import { getPrefersReducedMotion } from '../../hooks/useReducedMotion';
import type { AtlasNodeId } from '../atlas-spike/atlasTypes';
import type { CityFlowDemoState } from './cityFlowDemo';
import type { ExhibitionAtlasController } from './ExhibitionAtlasController';
import { StaticAtlasPreview } from './StaticAtlasPreview';

interface AtlasViewportProps {
  selectedNode: AtlasNodeId;
  onSelectNode: (id: AtlasNodeId) => void;
  className?: string;
  allowMobile3D?: boolean;
  cityFlowDemo?: CityFlowDemoState;
  optiTriageNoisy?: boolean;
  fallback?: React.ReactNode;
}

function canRenderAtlas(allowMobile3D: boolean) {
  return allowMobile3D
    ? !getPrefersReducedMotion() && supportsWebGL2()
    : evaluateAtlasCapabilities().eligible;
}

export const AtlasViewport: React.FC<AtlasViewportProps> = ({
  selectedNode,
  onSelectNode,
  className = 'w-full h-full',
  allowMobile3D = false,
  cityFlowDemo,
  optiTriageNoisy = false,
  fallback,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<ExhibitionAtlasController | null>(null);
  const [eligible, setEligible] = useState(() => canRenderAtlas(allowMobile3D));
  const [contextLost, setContextLost] = useState(false);
  const selection = useRef({ selectedNode, onSelectNode, cityFlowDemo, optiTriageNoisy });

  useEffect(() => {
    selection.current = { selectedNode, onSelectNode, cityFlowDemo, optiTriageNoisy };
    controllerRef.current?.focusNode(selectedNode);
    controllerRef.current?.setCityFlowDemo(cityFlowDemo);
    controllerRef.current?.setOptiTriageNoise(optiTriageNoisy);
  }, [selectedNode, onSelectNode, cityFlowDemo, optiTriageNoisy]);

  useEffect(() => {
    const sync = () => {
      const nextEligible = canRenderAtlas(allowMobile3D);
      setEligible(nextEligible);
      if (!nextEligible && controllerRef.current) {
        controllerRef.current.dispose();
        controllerRef.current = null;
      }
    };
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointer = window.matchMedia('(pointer: fine)');
    window.addEventListener('resize', sync, { passive: true });
    motion.addEventListener('change', sync);
    pointer.addEventListener('change', sync);
    return () => {
      window.removeEventListener('resize', sync);
      motion.removeEventListener('change', sync);
      pointer.removeEventListener('change', sync);
    };
  }, [allowMobile3D]);

  useEffect(() => {
    if (!eligible) return;
    let cancelled = false;
    setContextLost(false);

    const boot = async () => {
      const el = containerRef.current;
      if (!el) return;
      try {
        const mod = await import('./ExhibitionAtlasController');
        if (cancelled || !containerRef.current) return;
        controllerRef.current = new mod.ExhibitionAtlasController(
          containerRef.current,
          selection.current.selectedNode,
          {
            onSelectNode: (nodeId) => selection.current.onSelectNode(nodeId),
            onContextLossChange: (lost) => {
              if (!cancelled) setContextLost(lost);
            },
          },
          selection.current.cityFlowDemo
        );
        controllerRef.current.setOptiTriageNoise(selection.current.optiTriageNoisy);
      } catch {
        if (!cancelled) setContextLost(true);
      }
    };

    void boot();

    return () => {
      cancelled = true;
      if (controllerRef.current) {
        controllerRef.current.dispose();
        controllerRef.current = null;
      }
    };
  }, [eligible]);

  return (
    <>
      {eligible && (
        <div
          ref={containerRef}
          className={contextLost ? `${className} absolute inset-0 opacity-0 pointer-events-none` : className}
        />
      )}
      {(!eligible || contextLost) && (
        fallback ?? <StaticAtlasPreview selectedNode={selectedNode} onSelectNode={onSelectNode} />
      )}
    </>
  );
};
