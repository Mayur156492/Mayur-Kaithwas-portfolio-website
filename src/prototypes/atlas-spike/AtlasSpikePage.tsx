import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUp } from 'lucide-react';
import { evaluateAtlasCapabilities } from './atlasCapabilities';
import { AtlasSpikeControls } from './AtlasSpikeControls';
import { AtlasSpikeDiagnostics } from './AtlasSpikeDiagnostics';
import {
  ATLAS_NODES,
  type AtlasCapabilities,
  type AtlasDiagnostics,
  type AtlasNodeId,
} from './atlasTypes';
import type { AtlasSceneController } from './AtlasSceneController';

interface AtlasSpikePageProps {
  onNavigate: (path: string, hash?: string) => void;
}

const DEFAULT_DIAGNOSTICS: AtlasDiagnostics = {
  rendererStatus: 'idle',
  selectedNode: 'overview',
  hoveredNode: null,
  fps: 0,
  frameTimeMs: 0,
  drawCalls: 0,
  triangles: 0,
  dpr: 0,
  rafActive: false,
  isVisible: true,
  isDocumentVisible: true,
  contextStatus: 'unavailable',
  gpuRenderer: 'Not initialized',
  canSimulateContextLoss: false,
};

export const AtlasSpikePage: React.FC<AtlasSpikePageProps> = ({ onNavigate }) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const offscreenRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<AtlasSceneController | null>(null);

  const [forceWebGLUnavailable, setForceWebGLUnavailable] = useState(false);
  const [capabilities, setCapabilities] = useState<AtlasCapabilities>(() =>
    evaluateAtlasCapabilities()
  );
  const [selectedNode, setSelectedNode] = useState<AtlasNodeId>('overview');
  const [threeLoaded, setThreeLoaded] = useState(false);
  const [diagnostics, setDiagnostics] = useState<AtlasDiagnostics>(DEFAULT_DIAGNOSTICS);

  // Re-evaluate capability gate on viewport resize or dynamic reduced-motion change
  useEffect(() => {
    const syncCapabilities = () => {
      const next = evaluateAtlasCapabilities({ forceWebGLUnavailable });
      setCapabilities(next);

      if (controllerRef.current && next.prefersReducedMotion) {
        controllerRef.current.setReducedMotion(true);
      }
    };

    syncCapabilities();
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointerMq = window.matchMedia('(pointer: fine)');

    window.addEventListener('resize', syncCapabilities, { passive: true });
    motionMq.addEventListener('change', syncCapabilities);
    pointerMq.addEventListener('change', syncCapabilities);

    return () => {
      window.removeEventListener('resize', syncCapabilities);
      motionMq.removeEventListener('change', syncCapabilities);
      pointerMq.removeEventListener('change', syncCapabilities);
    };
  }, [forceWebGLUnavailable]);

  // Dynamically import Three.js controller ONLY when capability gate passes
  useEffect(() => {
    if (!capabilities.eligible) {
      if (controllerRef.current) {
        controllerRef.current.dispose();
        controllerRef.current = null;
      }
      setDiagnostics((prev) => ({
        ...prev,
        rendererStatus: 'fallback',
        rafActive: false,
        contextStatus: capabilities.supportsWebGL2 ? 'ok' : 'unavailable',
      }));
      return;
    }

    let cancelled = false;

    const mountController = async () => {
      const container = stageRef.current;
      if (!container) return;

      setDiagnostics((prev) => ({ ...prev, rendererStatus: 'initializing' }));

      const mod = await import('./AtlasSceneController');
      if (cancelled || !stageRef.current) return;

      setThreeLoaded(true);

      const controller = new mod.AtlasSceneController(stageRef.current, {
        onSelectNode: (nodeId) => {
          setSelectedNode(nodeId);
        },
        onStatusChange: (nextDiag) => {
          if (!cancelled) {
            setDiagnostics(nextDiag);
          }
        },
      });

      controllerRef.current = controller;
      if (selectedNode !== 'overview') {
        controller.focusNode(selectedNode);
      }
      setDiagnostics(controller.getDiagnostics());
    };

    void mountController();

    return () => {
      cancelled = true;
      if (controllerRef.current) {
        controllerRef.current.dispose();
        controllerRef.current = null;
      }
    };
    // Intentionally keyed only on eligibility so node selection does not re-create WebGLRenderer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [capabilities.eligible]);

  // Throttled diagnostics poll (350ms) — zero per-frame React state updates
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (controllerRef.current) {
        setDiagnostics(controllerRef.current.getDiagnostics());
      }
    }, 350);
    return () => window.clearInterval(timer);
  }, []);

  const handleSelectNode = useCallback((nodeId: AtlasNodeId) => {
    setSelectedNode(nodeId);
    if (controllerRef.current) {
      if (nodeId === 'overview') {
        controllerRef.current.setOverview();
      } else {
        controllerRef.current.focusNode(nodeId);
      }
    }
  }, []);

  const handleOpenCaseStudy = useCallback(
    (slug: string) => {
      onNavigate(`/projects/${slug}`);
    },
    [onNavigate]
  );

  const handleSimulateContextLoss = useCallback(() => {
    controllerRef.current?.simulateContextLoss();
  }, []);

  const handleSimulateContextRestore = useCallback(() => {
    controllerRef.current?.simulateContextRestore();
  }, []);

  const handleScrollToOffscreenTest = useCallback(() => {
    offscreenRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const showFallbackOverlay =
    !capabilities.eligible ||
    diagnostics.contextStatus === 'lost' ||
    diagnostics.contextStatus === 'unavailable';

  const activeNodeConfig = ATLAS_NODES[selectedNode];

  return (
    <main
      id="main-content"
      className="min-h-screen bg-[var(--color-bg-obsidian)] text-[#e2e2e5] pt-24 pb-20 px-4 sm:px-6 md:px-10"
    >
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Top Spike Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#222428] pb-4">
          <div className="space-y-1">
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6C8CFF]">
              DEV-ONLY ISOLATED SPIKE // PHASE 0 EVALUATION
            </div>
            <h1 className="font-display text-2xl md:text-3xl font-bold text-[#F4F5F8] tracking-tight">
              The Engineering Atlas — Vanilla Three.js Prototype
            </h1>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 px-4 py-2 border border-[#222428] bg-[#0E1015] hover:border-[#6C8CFF] font-mono text-xs uppercase tracking-[0.12em] text-[#F4F5F8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C8CFF]"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#6C8CFF]" />
            <span>Back to Portfolio</span>
          </button>
        </header>

        {/* Interactive 3D Stage / Editorial Fallback Container */}
        <section
          aria-label="Engineering Atlas interactive stage"
          className={`relative w-full border border-[#222428] bg-[#07080B] overflow-hidden ${
            showFallbackOverlay
              ? 'min-h-[380px]'
              : 'h-[54vh] min-h-[380px] max-h-[620px]'
          }`}
        >
          {/* Architectural corner brackets */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 left-3 z-20 w-4 h-4 border-t border-l border-[#6C8CFF]/70"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-3 z-20 w-4 h-4 border-t border-r border-[#6C8CFF]/70"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-3 z-20 w-4 h-4 border-b border-l border-[#6C8CFF]/70"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 right-3 z-20 w-4 h-4 border-b border-r border-[#6C8CFF]/70"
          />

          {/* Subtle stage coordinate HUD */}
          <div className="pointer-events-none absolute top-4 left-6 z-20 flex items-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#A1A8B8]">
            <span
              className="w-1.5 h-1.5"
              style={{ backgroundColor: activeNodeConfig.accentHex }}
            />
            <span>ATLAS STAGE // {activeNodeConfig.shortLabel}</span>
          </div>

          {/* Dedicated WebGL Mount Point */}
          <div
            ref={stageRef}
            id="atlas-webgl-stage"
            className={`w-full h-full ${
              showFallbackOverlay
                ? 'absolute inset-0 opacity-0 pointer-events-none'
                : 'opacity-100'
            }`}
          />

          {/* Clean Editorial Blueprint Fallback (Mobile, Tablet, Reduced Motion, Context Loss, No WebGL) */}
          {showFallbackOverlay && (
            <div
              id="atlas-editorial-fallback"
              className="relative z-10 min-h-[380px] flex flex-col justify-between p-6 pt-12 md:p-10 md:pt-14 bg-[#07080B]"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(34,36,40,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,36,40,0.35) 1px, transparent 1px)',
                backgroundSize: '40px 40px',
              }}
            >
              <div className="mt-6 max-w-xl space-y-2.5">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6C8CFF]">
                  EDITORIAL BLUEPRINT MODE
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-bold text-[#F4F5F8] tracking-tight">
                  Spatial Systems Index
                </h2>
                <p className="font-sans text-sm text-[#A1A8B8] leading-relaxed">
                  {diagnostics.contextStatus === 'lost'
                    ? 'Interactive WebGL rendering paused after graphics context loss. All project controls remain immediately available below.'
                    : capabilities.fallbackReason
                      ? `Static architectural mode active (${capabilities.fallbackReason}). All project navigation and case studies remain directly accessible.`
                      : 'Static architectural mode active. Select any system node below to inspect its summary or open its case study.'}
                </p>
              </div>

              {/* Static SVG Architectural Topology Diagram */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
                {(['cityflow', 'optitriage', 'smart-classroom'] as const).map((id) => {
                  const node = ATLAS_NODES[id];
                  const isActive = selectedNode === id;
                  return (
                    <div
                      key={id}
                      className="border bg-[#0B0D12]/90 p-3.5"
                      style={{
                        borderColor: isActive ? node.accentHex : '#222428',
                      }}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] mb-1">
                        <span style={{ color: node.accentHex }}>{node.code}</span>
                        <span className="text-[#8e909f]">{node.shortLabel}</span>
                      </div>
                      <div className="font-sans text-xs text-[#A1A8B8] line-clamp-2">
                        {node.summary}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Synchronized Accessible DOM Controls */}
        <AtlasSpikeControls
          selectedNode={selectedNode}
          onSelectNode={handleSelectNode}
          onOpenCaseStudy={handleOpenCaseStudy}
        />

        {/* Throttled Diagnostics Panel */}
        <AtlasSpikeDiagnostics
          capabilities={capabilities}
          diagnostics={diagnostics}
          threeLoaded={threeLoaded}
          forceWebGLUnavailable={forceWebGLUnavailable}
          onSimulateContextLoss={handleSimulateContextLoss}
          onSimulateContextRestore={handleSimulateContextRestore}
          onToggleForceWebGLUnavailable={() => setForceWebGLUnavailable((v) => !v)}
          onScrollToOffscreenTest={handleScrollToOffscreenTest}
        />

        {/* Offscreen Suspension Test Spacer */}
        <section
          ref={offscreenRef}
          id="atlas-offscreen-spacer"
          aria-label="Offscreen rendering suspension test zone"
          className="mt-16 min-h-[115vh] border border-dashed border-[#222428] bg-[#090B10]/70 p-8 flex flex-col justify-between"
        >
          <div className="space-y-2 max-w-xl">
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8e909f]">
              OFFSCREEN INTERSECTION OBSERVER TEST ZONE
            </div>
            <h2 className="font-display text-xl font-semibold text-[#F4F5F8]">
              Scroll Suspension Verification
            </h2>
            <p className="font-sans text-sm text-[#A1A8B8] leading-relaxed">
              When this zone fills the viewport and the Atlas stage above leaves the viewport,
              IntersectionObserver must suspend the WebGL requestAnimationFrame loop immediately.
            </p>
            <div className="pt-3 font-mono text-xs text-[#F4F5F8]">
              Live status: <span className="text-[#00E5FF]">{diagnostics.rendererStatus}</span> |
              RAF: <span className="text-[#34D399]">{diagnostics.rafActive ? 'running' : 'stopped'}</span> |
              Stage visible: <span>{diagnostics.isVisible ? 'yes' : 'no'}</span>
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#2A303D] bg-[#0E1015] hover:border-[#6C8CFF] font-mono text-xs uppercase tracking-[0.12em] text-[#F4F5F8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C8CFF]"
            >
              <ArrowUp className="w-3.5 h-3.5 text-[#6C8CFF]" />
              <span>Return to Atlas Stage</span>
            </button>
          </div>
        </section>
      </div>
    </main>
  );
};

export default AtlasSpikePage;
