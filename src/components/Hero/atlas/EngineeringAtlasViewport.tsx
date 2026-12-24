import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import { evaluateAtlasCapabilities, supportsWebGL2 } from './atlasCapabilities';
import type { AtlasNodeId, AtlasRuntimeMetrics } from './atlasTypes';
import type { EngineeringAtlasController } from './EngineeringAtlasController';
import type { ExhibitDemos } from './exhibitDemos';
import { StaticAtlasPreview } from './StaticAtlasPreview';

interface EngineeringAtlasViewportProps {
  selectedNode: AtlasNodeId;
  onSelectNode: (id: AtlasNodeId) => void;
  className?: string;
  allowMobile3D?: boolean;
  /** Optional delay (ms) before probing WebGL2 and importing Three.js so initial Hero CSS/GSAP choreography runs uncontested. */
  bootDelayMs?: number;
  demos?: ExhibitDemos;
  fallback?: React.ReactNode;
  onControllerReady?: (getMetrics: (() => AtlasRuntimeMetrics) | null) => void;
}

function canRenderAtlas(allowMobile3D: boolean, prefersReducedMotion: boolean): boolean {
  if (allowMobile3D) {
    return !prefersReducedMotion && supportsWebGL2();
  }
  return evaluateAtlasCapabilities(prefersReducedMotion).eligible;
}

/**
 * Capability-gated lazy viewport for the production Variant C Engineering Atlas.
 * - Evaluates reduced motion and WebGL2 (and desktop constraints when allowMobile3D is false)
 *   BEFORE dynamically importing EngineeringAtlasController (and Three.js).
 * - Reacts cleanly to runtime capability changes and WebGL init failure / context loss.
 */
export const EngineeringAtlasViewport: React.FC<EngineeringAtlasViewportProps> = ({
  selectedNode,
  onSelectNode,
  className = 'w-full h-full',
  allowMobile3D = true,
  bootDelayMs = 0,
  demos,
  fallback,
  onControllerReady,
}) => {
  const isReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<EngineeringAtlasController | null>(null);
  const selectionRef = useRef({ selectedNode, onSelectNode, demos });

  const [eligibilityState, setEligibilityState] = useState<'checking' | 'eligible' | 'fallback'>(
    () => (isReducedMotion ? 'fallback' : 'checking')
  );
  const [useFallback, setUseFallback] = useState<boolean>(false);
  const eligible = eligibilityState === 'eligible';

  useEffect(() => {
    selectionRef.current = { selectedNode, onSelectNode, demos };
    controllerRef.current?.focusNode(selectedNode);
    controllerRef.current?.setDemos(demos);
  }, [selectedNode, onSelectNode, demos]);

  useEffect(() => {
    const syncEligibility = () => {
      const nextEligible = canRenderAtlas(allowMobile3D, isReducedMotion);
      setEligibilityState(nextEligible ? 'eligible' : 'fallback');
      if (!nextEligible && controllerRef.current) {
        controllerRef.current.dispose();
        controllerRef.current = null;
        onControllerReady?.(null);
      }
    };

    // Defer initial WebGL2 probe + Three.js bootstrap until Hero entrance choreography settles
    // so JS parse/eval and WebGL context creation never stall the headline animation.
    let rafId: number | null = null;
    let timerId: number | null = null;

    if (isReducedMotion || bootDelayMs <= 0) {
      rafId = requestAnimationFrame(syncEligibility);
    } else {
      timerId = window.setTimeout(() => {
        rafId = requestAnimationFrame(syncEligibility);
      }, bootDelayMs);
    }

    const pointerMq =
      typeof window.matchMedia === 'function' ? window.matchMedia('(pointer: fine)') : null;

    window.addEventListener('resize', syncEligibility, { passive: true });
    pointerMq?.addEventListener('change', syncEligibility);

    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncEligibility);
      pointerMq?.removeEventListener('change', syncEligibility);
    };
  }, [allowMobile3D, bootDelayMs, isReducedMotion, onControllerReady]);

  useEffect(() => {
    if (!eligible) {
      setUseFallback(false);
      return;
    }

    let cancelled = false;
    setUseFallback(false);

    const mountAtlas = async () => {
      const host = containerRef.current;
      if (!host) return;

      try {
        const mod = await import('./EngineeringAtlasController');
        if (cancelled || !containerRef.current) return;

        const ctrl = new mod.EngineeringAtlasController(
          containerRef.current,
          selectionRef.current.selectedNode,
          {
            onSelectNode: (nodeId) => selectionRef.current.onSelectNode(nodeId),
            onFallbackChange: (fallbackActive) => {
              if (!cancelled) setUseFallback(fallbackActive);
            },
          },
          selectionRef.current.demos
        );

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
  }, [eligible, onControllerReady]);

  const showStaticFallback = eligibilityState === 'fallback' || useFallback;

  return (
    <>
      {eligible && (
        <div
          ref={containerRef}
          className={
            showStaticFallback
              ? `${className} absolute inset-0 opacity-0 pointer-events-none`
              : className
          }
        />
      )}
      {showStaticFallback &&
        (fallback ?? <StaticAtlasPreview selectedNode={selectedNode} onSelectNode={onSelectNode} />)}
    </>
  );
};
