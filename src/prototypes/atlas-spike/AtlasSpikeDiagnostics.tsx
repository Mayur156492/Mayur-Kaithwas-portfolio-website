import React from 'react';
import type { AtlasCapabilities, AtlasDiagnostics } from './atlasTypes';

interface AtlasSpikeDiagnosticsProps {
  capabilities: AtlasCapabilities;
  diagnostics: AtlasDiagnostics;
  threeLoaded: boolean;
  forceWebGLUnavailable: boolean;
  onSimulateContextLoss: () => void;
  onSimulateContextRestore: () => void;
  onToggleForceWebGLUnavailable: () => void;
  onScrollToOffscreenTest: () => void;
}

export const AtlasSpikeDiagnostics: React.FC<AtlasSpikeDiagnosticsProps> = ({
  capabilities,
  diagnostics,
  threeLoaded,
  forceWebGLUnavailable,
  onSimulateContextLoss,
  onSimulateContextRestore,
  onToggleForceWebGLUnavailable,
  onScrollToOffscreenTest,
}) => {
  const drawCallsWithinBudget = diagnostics.drawCalls <= 25;

  return (
    <aside
      aria-label="Phase 0 spike diagnostics"
      className="border border-[#222428] bg-[#0A0C11] p-4 md:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222428] pb-3">
        <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4F5F8]">
          PHASE 0 // TELEMETRY &amp; LIFECYCLE DIAGNOSTICS
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            id="diag-simulate-loss"
            onClick={onSimulateContextLoss}
            disabled={!diagnostics.canSimulateContextLoss || diagnostics.contextStatus === 'lost'}
            className="px-2.5 py-1.5 border border-[#2A303D] bg-[#0E1015] font-mono text-[10px] uppercase tracking-[0.1em] text-[#E2E2E5] hover:border-[#F59E0B] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C8CFF]"
          >
            Simulate Context Loss
          </button>
          <button
            type="button"
            id="diag-simulate-restore"
            onClick={onSimulateContextRestore}
            disabled={!diagnostics.canSimulateContextLoss || diagnostics.contextStatus !== 'lost'}
            className="px-2.5 py-1.5 border border-[#2A303D] bg-[#0E1015] font-mono text-[10px] uppercase tracking-[0.1em] text-[#34D399] hover:border-[#34D399] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C8CFF]"
          >
            Restore Context
          </button>
          <button
            type="button"
            id="diag-toggle-webgl-fallback"
            onClick={onToggleForceWebGLUnavailable}
            aria-pressed={forceWebGLUnavailable}
            className="px-2.5 py-1.5 border border-[#2A303D] bg-[#0E1015] font-mono text-[10px] uppercase tracking-[0.1em] text-[#A1A8B8] hover:border-[#6C8CFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C8CFF]"
          >
            {forceWebGLUnavailable ? 'WebGL Fallback: Forced' : 'Test WebGL Unavailable'}
          </button>
          <button
            type="button"
            id="diag-scroll-offscreen"
            onClick={onScrollToOffscreenTest}
            className="px-2.5 py-1.5 border border-[#2A303D] bg-[#0E1015] font-mono text-[10px] uppercase tracking-[0.1em] text-[#00E5FF] hover:border-[#00E5FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C8CFF]"
          >
            Scroll Offscreen
          </button>
        </div>
      </div>

      <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 font-mono text-xs">
        <div className="border border-[#1B1E26] bg-[#0E1015] p-2.5">
          <dt className="text-[10px] uppercase tracking-[0.12em] text-[#8e909f]">Renderer</dt>
          <dd id="diag-renderer-status" className="mt-1 text-[#F4F5F8] truncate">
            {diagnostics.rendererStatus}
          </dd>
        </div>

        <div className="border border-[#1B1E26] bg-[#0E1015] p-2.5">
          <dt className="text-[10px] uppercase tracking-[0.12em] text-[#8e909f]">Three Chunk</dt>
          <dd id="diag-three-loaded" className="mt-1 text-[#F4F5F8]">
            {threeLoaded ? 'loaded' : 'not-fetched'}
          </dd>
        </div>

        <div className="border border-[#1B1E26] bg-[#0E1015] p-2.5">
          <dt className="text-[10px] uppercase tracking-[0.12em] text-[#8e909f]">FPS / Frame</dt>
          <dd id="diag-fps" className="mt-1 text-[#F4F5F8]">
            {diagnostics.fps} fps / {diagnostics.frameTimeMs} ms
          </dd>
        </div>

        <div className="border border-[#1B1E26] bg-[#0E1015] p-2.5">
          <dt className="text-[10px] uppercase tracking-[0.12em] text-[#8e909f]">Draw Calls</dt>
          <dd
            id="diag-draw-calls"
            className={`mt-1 ${drawCallsWithinBudget ? 'text-[#34D399]' : 'text-[#F59E0B]'}`}
          >
            {diagnostics.drawCalls} / 25 max
          </dd>
        </div>

        <div className="border border-[#1B1E26] bg-[#0E1015] p-2.5">
          <dt className="text-[10px] uppercase tracking-[0.12em] text-[#8e909f]">Triangles / DPR</dt>
          <dd id="diag-triangles" className="mt-1 text-[#F4F5F8]">
            {diagnostics.triangles} / {diagnostics.dpr.toFixed(2)}
          </dd>
        </div>

        <div className="border border-[#1B1E26] bg-[#0E1015] p-2.5">
          <dt className="text-[10px] uppercase tracking-[0.12em] text-[#8e909f]">RAF / Context</dt>
          <dd id="diag-raf-context" className="mt-1 text-[#F4F5F8]">
            {diagnostics.rafActive ? 'running' : 'stopped'} / {diagnostics.contextStatus}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 font-mono text-[10px] text-[#8e909f] uppercase tracking-[0.1em]">
        <span>
          Viewport: {capabilities.viewportWidth}×{capabilities.viewportHeight}
        </span>
        <span>Pointer: {capabilities.pointerIsFine ? 'fine' : 'coarse'}</span>
        <span>Reduced Motion: {capabilities.prefersReducedMotion ? 'reduce' : 'no-preference'}</span>
        <span>Visible: {diagnostics.isVisible ? 'yes' : 'no'}</span>
        <span>Tab: {diagnostics.isDocumentVisible ? 'visible' : 'hidden'}</span>
        <span className="truncate max-w-full">GPU: {diagnostics.gpuRenderer}</span>
      </div>
    </aside>
  );
};
