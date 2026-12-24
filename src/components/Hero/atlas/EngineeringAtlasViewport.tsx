import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import { evaluateAtlasCapabilities } from './atlasCapabilities';
import type { AtlasNodeId, AtlasRuntimeMetrics } from './atlasTypes';
import type { EngineeringAtlasController } from './EngineeringAtlasController';
import { StaticAtlasPreview } from './StaticAtlasPreview';

interface EngineeringAtlasViewportProps {
  selectedNode: AtlasNodeId;
  onSelectNode: (id: AtlasNodeId) => void;
  className?: string;
  onControllerReady?: (getMetrics: (() => AtlasRuntimeMetrics) | null) => void;
}

/**
 * Capability-gated lazy viewport for the production Engineering Atlas.
 * - Evaluates desktop width, fine pointer, reduced motion, and WebGL2 BEFORE
 *   dynamically importing EngineeringAtlasController (and Three.js).
 * - Reacts cleanly to runtime capability changes (reduced motion, viewport
 *   resizing, pointer changes) and WebGL init failure / context loss.
 */
export const EngineeringAtlasViewport: React.FC<EngineeringAtlasViewportProps> = ({
  selectedNode,
  onSelectNode,
  className = 'w-full h-full',
  onControllerReady,
}) => {
  const isReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<EngineeringAtlasController | null>(null);

  const [eligible, setEligible] = useState<boolean>(
    () => evaluateAtlasCapabilities(isReducedMotion).eligible
  );
  const [useFallback, setUseFallback] = useState<boolean>(false);

  // Sync runtime eligibility on reduced-motion, resize, or pointer-capability change
  useEffect(() => {
    const syncEligibility = () => {
      const nextEligible = evaluateAtlasCapabilities(isReducedMotion).eligible;
      setEligible(nextEligible);
      if (!nextEligible && controllerRef.current) {
        controllerRef.current.dispose();
        controllerRef.current = null;
        onControllerReady?.(null);
      }
    };

    syncEligibility();
    const pointerMq =
      typeof window.matchMedia === 'function' ? window.matchMedia('(pointer: fine)') : null;

    window.addEventListener('resize', syncEligibility, { passive: true });
    pointerMq?.addEventListener('change', syncEligibility);

    return () => {
      window.removeEventListener('resize', syncEligibility);
      pointerMq?.removeEventListener('change', syncEligibility);
    };
  }, [isReducedMotion, onControllerReady]);

  // Dynamically load Three.js controller ONLY when eligible
  useEffect(() => {
    if (!eligible) {
      setUseFallback(false);
      return;
    }

    let cancelled = false;

    const mountAtlas = async () => {
      const host = containerRef.current;
      if (!host) return;

      try {
        const mod = await import('./EngineeringAtlasController');
        if (cancelled || !containerRef.current) return;

        const ctrl = new mod.EngineeringAtlasController(containerRef.current, selectedNode, {
          onSelectNode: (nodeId) => onSelectNode(nodeId),
          onFallbackChange: (fallbackActive) => {
            if (!cancelled) setUseFallback(fallbackActive);
          },
        });

        controllerRef.current = ctrl;
        onControllerReady?.(() => ctrl.getMetrics());
        if (import.meta.env.DEV) {
          (window as unknown as { __ATLAS_METRICS__?: () => AtlasRuntimeMetrics }).__ATLAS_METRICS__ =
            () => ctrl.getMetrics();
        }
      } catch {
        if (!cancelled) {
          setUseFallback(true);
          onControllerReady?.(null);
        }
      }
    };

    void mountAtlas();

    return () => {
      cancelled = true;
      if (controllerRef.current) {
        controllerRef.current.dispose();
        controllerRef.current = null;
      }
      onControllerReady?.(null);
    };
    // Intentionally keyed only on eligibility so project selection never recreates WebGLRenderer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eligible]);

  useEffect(() => {
    if (!controllerRef.current) return;
    controllerRef.current.focusNode(selectedNode);
  }, [selectedNode]);

  const showStaticFallback = !eligible || useFallback;

  return (
    <div className={`relative ${className}`}>
      {eligible && (
        <div
          ref={containerRef}
          className={`w-full h-full ${
            showStaticFallback ? 'absolute inset-0 opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        />
      )}
      {showStaticFallback && (
        <div className="relative z-10 w-full h-full">
          <StaticAtlasPreview selectedNode={selectedNode} onSelectNode={onSelectNode} />
        </div>
      )}
    </div>
  );
};
