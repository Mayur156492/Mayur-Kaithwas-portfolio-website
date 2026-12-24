import React, { useEffect, useRef, useState } from 'react';
import { evaluateAtlasCapabilities } from '../atlas-spike/atlasCapabilities';
import type { AtlasNodeId } from '../atlas-spike/atlasTypes';
import type { ExhibitionAtlasController } from './ExhibitionAtlasController';
import { StaticAtlasPreview } from './StaticAtlasPreview';

interface AtlasViewportProps {
  selectedNode: AtlasNodeId;
  onSelectNode: (id: AtlasNodeId) => void;
  className?: string;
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
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<ExhibitionAtlasController | null>(null);
  const [eligible, setEligible] = useState(() => evaluateAtlasCapabilities().eligible);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const sync = () => {
      const caps = evaluateAtlasCapabilities();
      setEligible(caps.eligible);
      if (!caps.eligible && controllerRef.current) {
        controllerRef.current.dispose();
        controllerRef.current = null;
      }
    };
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    window.addEventListener('resize', sync, { passive: true });
    mq.addEventListener('change', sync);
    return () => {
      window.removeEventListener('resize', sync);
      mq.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    if (!eligible) return;
    let cancelled = false;

    const boot = async () => {
      const el = containerRef.current;
      if (!el) return;
      const mod = await import('./ExhibitionAtlasController');
      if (cancelled || !containerRef.current) return;

      const ctrl = new mod.ExhibitionAtlasController(containerRef.current, selectedNode, {
        onSelectNode: (nodeId) => onSelectNode(nodeId),
        onContextLossChange: (lost) => {
          if (!cancelled) setContextLost(lost);
        },
      });
      controllerRef.current = ctrl;
    };

    void boot();

    return () => {
      cancelled = true;
      if (controllerRef.current) {
        controllerRef.current.dispose();
        controllerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eligible]);

  useEffect(() => {
    if (!controllerRef.current) return;
    controllerRef.current.focusNode(selectedNode);
  }, [selectedNode]);

  if (!eligible || contextLost) {
    return (
      <StaticAtlasPreview
        selectedNode={selectedNode}
        onSelectNode={onSelectNode}
      />
    );
  }

  return <div ref={containerRef} className={className} />;
};
