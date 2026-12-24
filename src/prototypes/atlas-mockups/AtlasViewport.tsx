import React, { useEffect, useRef, useState } from 'react';
import { evaluateAtlasCapabilities } from '../../components/Hero/atlas/atlasCapabilities';
import type { AtlasNodeId } from '../atlas-spike/atlasTypes';
import type { CityFlowDemoState } from './cityFlowDemo';
import type { ExhibitionAtlasController } from './ExhibitionAtlasController';
import { StaticAtlasPreview } from './StaticAtlasPreview';

interface AtlasViewportProps {
  selectedNode: AtlasNodeId;
  onSelectNode: (id: AtlasNodeId) => void;
  className?: string;
  cityFlowDemo?: CityFlowDemoState;
  fallback?: React.ReactNode;
}

/**
 * Isolated exploration viewport that mounts the illuminated ExhibitionAtlasController
 * on eligible desktops (>=1024px, fine pointer, WebGL2, motion enabled) and falls
 * back to StaticAtlasPreview on tablet, mobile, or reduced motion.
 */
export const AtlasViewport: React.FC<AtlasViewportProps> = ({
  selectedNode,
  onSelectNode,
  className = 'w-full h-full',
  cityFlowDemo,
  fallback,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<ExhibitionAtlasController | null>(null);
  const [eligible, setEligible] = useState(() => evaluateAtlasCapabilities().eligible);
  const [contextLost, setContextLost] = useState(false);
  const selection = useRef({ selectedNode, onSelectNode, cityFlowDemo });

  useEffect(() => {
    selection.current = { selectedNode, onSelectNode, cityFlowDemo };
    controllerRef.current?.focusNode(selectedNode);
    controllerRef.current?.setCityFlowDemo(cityFlowDemo);
  }, [selectedNode, onSelectNode, cityFlowDemo]);

  useEffect(() => {
    const sync = () => {
      const caps = evaluateAtlasCapabilities();
      setEligible(caps.eligible);
      if (!caps.eligible && controllerRef.current) {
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
  }, []);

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
