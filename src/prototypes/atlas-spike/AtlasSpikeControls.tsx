import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ATLAS_NODES, ATLAS_NODE_ORDER, type AtlasNodeId } from './atlasTypes';

interface AtlasSpikeControlsProps {
  selectedNode: AtlasNodeId;
  onSelectNode: (nodeId: AtlasNodeId) => void;
  onOpenCaseStudy: (slug: string) => void;
}

export const AtlasSpikeControls: React.FC<AtlasSpikeControlsProps> = ({
  selectedNode,
  onSelectNode,
  onOpenCaseStudy,
}) => {
  const activeConfig = ATLAS_NODES[selectedNode];

  return (
    <div className="flex flex-col gap-5">
      <nav
        aria-label="Engineering Atlas nodes"
        className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
      >
        {ATLAS_NODE_ORDER.map((nodeId) => {
          const node = ATLAS_NODES[nodeId];
          const isSelected = selectedNode === nodeId;

          return (
            <button
              key={node.id}
              type="button"
              id={`atlas-node-btn-${node.id}`}
              aria-pressed={isSelected}
              onClick={() => onSelectNode(node.id)}
              className={`group text-left px-3.5 py-3 border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C8CFF] ${
                isSelected
                  ? 'bg-[#12151E] border-[#394154] text-[#F4F5F8]'
                  : 'bg-[#0B0D12]/90 border-[#222428] text-[#A1A8B8] hover:border-[#343946] hover:text-[#F4F5F8]'
              }`}
              style={
                isSelected
                  ? {
                      borderColor: `${node.accentHex}88`,
                      boxShadow: `inset 0 2px 0 0 ${node.accentHex}`,
                    }
                  : undefined
              }
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#8e909f]">
                  {node.code}
                </span>
                <span
                  aria-hidden="true"
                  className="w-2 h-2 transition-transform group-hover:scale-110"
                  style={{
                    backgroundColor: isSelected ? node.accentHex : `${node.accentHex}66`,
                  }}
                />
              </div>
              <div className="font-mono text-xs uppercase tracking-[0.08em] truncate">
                {node.shortLabel}
              </div>
            </button>
          );
        })}
      </nav>

      {/* Active Node Architectural Readout */}
      <div className="border border-[#222428] bg-[#0B0D12]/95 px-5 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.14em]">
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5"
              style={{ backgroundColor: activeConfig.accentHex }}
            />
            <span style={{ color: activeConfig.accentHex }}>{activeConfig.telemetryTag}</span>
          </div>
          <h2 className="font-display text-lg md:text-xl font-semibold text-[#F4F5F8] tracking-tight">
            {activeConfig.label}
          </h2>
          <p className="font-sans text-sm text-[#A1A8B8] max-w-2xl leading-relaxed">
            {activeConfig.summary}
          </p>
        </div>

        {activeConfig.slug && (
          <button
            type="button"
            onClick={() => onOpenCaseStudy(activeConfig.slug!)}
            aria-label={`Open ${activeConfig.label} case study`}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#2A303D] bg-[#0E1015] hover:border-[#6C8CFF] text-[#F4F5F8] font-mono text-xs uppercase tracking-[0.12em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C8CFF]"
          >
            <span>Open Case Study</span>
            <ArrowUpRight className="w-3.5 h-3.5" style={{ color: activeConfig.accentHex }} />
          </button>
        )}
      </div>
    </div>
  );
};
