import React from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import type { AtlasNodeId } from '../atlas-spike/atlasTypes';
import { AtlasViewport } from './AtlasViewport';
import { MOCKUP_ALL_ORDER, MOCKUP_NODES } from './mockupData';

interface MockupProps {
  selectedNode: AtlasNodeId;
  onSelectNode: (id: AtlasNodeId) => void;
  onNavigate: (path: string, hash?: string) => void;
}

/**
 * MOCKUP B — Immersive Atlas (Alternative Direction)
 * Full-bleed 3D Engineering Atlas occupies the entire Hero viewport as the dominant
 * cinematic centerpiece, paired with a calibrated dark obsidian readability scrim
 * for the editorial headline on the left and a bottom-anchored spatial HUD dock.
 */
export const MockupBImmersiveAtlas: React.FC<MockupProps> = ({
  selectedNode,
  onSelectNode,
  onNavigate,
}) => {
  const active = MOCKUP_NODES[selectedNode];

  return (
    <section
      aria-label="Hero — Mockup B: Immersive Engineering Atlas"
      className="relative min-h-screen flex flex-col justify-between bg-[#07080B] border-b border-[#222428] overflow-hidden"
    >
      {/* FULL-BLEED 3D SPATIAL ENVIRONMENT */}
      <div className="absolute inset-0 z-0">
        <AtlasViewport
          selectedNode={selectedNode}
          onSelectNode={onSelectNode}
          className="w-full h-full"
        />
      </div>

      {/* Calibrated Editorial Contrast Scrim (preserves WCAG AA readability on left & bottom) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'linear-gradient(90deg, rgba(7,8,11,0.92) 0%, rgba(7,8,11,0.72) 34%, rgba(7,8,11,0.16) 62%, rgba(7,8,11,0.28) 100%), linear-gradient(180deg, rgba(7,8,11,0.55) 0%, transparent 24%, transparent 68%, rgba(7,8,11,0.92) 100%)',
        }}
      />

      {/* Top Editorial Overlay */}
      <div className="relative z-10 max-w-[1440px] w-full mx-auto px-6 md:px-12 pt-28 md:pt-32 flex-1 flex items-center pointer-events-none">
        <div className="max-w-lg pointer-events-auto">
          <div className="inline-flex items-center gap-2.5 px-2.5 py-1 bg-[#07080B]/85 border border-[#222428] font-mono text-[10px] uppercase tracking-[0.15em] text-[#F4F5F8] mb-5">
            <span className="w-1.5 h-1.5 bg-[#6C8CFF]" aria-hidden="true" />
            <span>00 // MAYUR KAITHWAS — SYSTEMS ARCHITECT</span>
          </div>

          <h1 className="font-display font-bold text-[#F4F5F8] text-[clamp(2.8rem,5.4vw,5.1rem)] tracking-[-0.045em] leading-[0.9] mb-5">
            <span className="block">I BUILD</span>
            <span className="block text-[#6C8CFF]">INTELLIGENT</span>
            <span className="block">
              SYSTEMS<span className="text-[#6C8CFF]">.</span>
            </span>
          </h1>

          <p className="font-sans text-sm md:text-base text-[#C4C9D4] max-w-md leading-[1.6] mb-6">
            AI pipelines, embedded hardware, and deterministic software architectures—indexed live
            in the Engineering Atlas.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/', 'work')}
              className="button-solid font-mono text-xs px-6 py-3.5 uppercase tracking-[0.14em] inline-flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C8CFF]"
            >
              <span>EXPLORE WORK</span>
              <ArrowDown className="w-3.5 h-3.5 text-[#07080B]" aria-hidden="true" />
            </button>
            <a
              href="https://github.com/Mayur156492"
              target="_blank"
              rel="noopener noreferrer"
              className="button-outline bg-[#07080B]/80 font-mono text-xs px-5 py-3.5 uppercase tracking-[0.14em] inline-flex items-center gap-2 text-[#e2e2e5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C8CFF]"
            >
              <span>GITHUB</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#6C8CFF]" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      {/* Bottom-Anchored Spatial HUD Control Dock */}
      <div className="relative z-10 max-w-[1440px] w-full mx-auto px-6 md:px-12 pb-7 space-y-3">
        <div className="border border-[#222428] bg-[#07080B]/92 p-3.5 md:p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          {/* Synchronized Project Selector Buttons (7 cols) */}
          <nav
            aria-label="Immersive Atlas project selector"
            className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2"
          >
            {MOCKUP_ALL_ORDER.map((nodeId) => {
              const node = MOCKUP_NODES[nodeId];
              const isSelected = selectedNode === nodeId;
              return (
                <button
                  key={node.id}
                  type="button"
                  id={`mockup-b-node-${node.id}`}
                  aria-pressed={isSelected}
                  onClick={() => onSelectNode(node.id)}
                  className={`text-left px-3 py-2.5 border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C8CFF] ${
                    isSelected
                      ? 'bg-[#10131C] text-[#F4F5F8]'
                      : 'bg-[#0B0D12] border-[#222428] text-[#A1A8B8] hover:border-[#343946] hover:text-[#F4F5F8]'
                  }`}
                  style={
                    isSelected
                      ? {
                          borderColor: `${node.accentHex}99`,
                          boxShadow: `inset 0 2px 0 0 ${node.accentHex}`,
                        }
                      : undefined
                  }
                >
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[#8e909f]">
                    <span>{node.code}</span>
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5"
                      style={{
                        backgroundColor: isSelected ? node.accentHex : `${node.accentHex}66`,
                      }}
                    />
                  </div>
                  <div className="font-mono text-[11px] uppercase tracking-[0.08em] truncate mt-0.5">
                    {node.shortLabel}
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Active Node Telemetry Readout + Action (5 cols) */}
          <div className="lg:col-span-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 lg:border-l lg:border-[#222428] lg:pl-4">
            <div className="min-w-0">
              <div
                className="font-mono text-[10px] uppercase tracking-[0.14em]"
                style={{ color: active.accentHex }}
              >
                {active.code} // {active.label}
              </div>
              <p className="font-sans text-xs text-[#A1A8B8] line-clamp-2 mt-0.5">
                {active.summary}
              </p>
            </div>
            {active.slug && (
              <button
                type="button"
                onClick={() => onNavigate(`/projects/${active.slug}`)}
                aria-label={`Open ${active.label} case study`}
                className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#2A303D] bg-[#0E1015] hover:border-[#6C8CFF] font-mono text-[11px] uppercase tracking-[0.12em] text-[#F4F5F8] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C8CFF]"
              >
                <span>Inspect</span>
                <ArrowUpRight className="w-3.5 h-3.5" style={{ color: active.accentHex }} />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-[#8e909f]">
          <span className="inline-flex items-center gap-2.5">
            <span className="w-4 h-[1px] bg-[#6C8CFF]" aria-hidden="true" />
            <span>CLICK ANY 3D WORLD OR SCROLL TO EXPLORE</span>
          </span>
          <span className="text-[#6C8CFF]">MOCKUP B // IMMERSIVE ATLAS</span>
        </div>
      </div>
    </section>
  );
};
