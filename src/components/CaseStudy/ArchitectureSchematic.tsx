import React, { useMemo, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { ArrowRight, Cpu, Layers, GitBranch } from 'lucide-react';
import { ArchitectureNode } from '../../types/index';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface ArchitectureSchematicProps {
  projectTitle: string;
  nodes?: ArchitectureNode[];
  pipeline?: {
    step: string;
    label: string;
    description: string;
  }[];
  specifications?: {
    label: string;
    value: string;
  }[];
  accentColor: string;
}

/**
 * Reusable interactive architecture schematic + contextual node inspector.
 * Driven purely by typed project registry data; gracefully adapts legacy `pipeline`
 * arrays if a project does not yet define detailed `nodes`.
 */
export const ArchitectureSchematic: React.FC<ArchitectureSchematicProps> = ({
  projectTitle,
  nodes,
  pipeline,
  specifications,
  accentColor,
}) => {
  const isReducedMotion = useReducedMotion();

  const resolvedNodes = useMemo<ArchitectureNode[]>(() => {
    if (nodes && nodes.length > 0) return nodes;
    if (!pipeline || pipeline.length === 0) return [];
    return pipeline.map((p, idx) => ({
      id: `stage-${p.step}`,
      step: p.step,
      label: p.label,
      layer: `STAGE ${p.step}`,
      summary: p.description,
      responsibility: p.description,
      inputs: idx === 0 ? ['System inputs'] : [`Output from ${pipeline[idx - 1].label}`],
      outputs:
        idx < pipeline.length - 1
          ? [`Feeds ${pipeline[idx + 1].label}`]
          : ['System telemetry & output'],
      connectsTo: idx < pipeline.length - 1 ? [`stage-${pipeline[idx + 1].step}`] : [],
      decision: 'Modular stage decoupled for deterministic state progression.',
    }));
  }, [nodes, pipeline]);

  const [selectedId, setSelectedId] = useState<string>(() => resolvedNodes[0]?.id || '');

  // Keep selection valid if project changes
  const activeNode =
    resolvedNodes.find((n) => n.id === selectedId) || resolvedNodes[0] || null;

  const upstreamIds = useMemo(() => {
    if (!activeNode) return new Set<string>();
    return new Set(
      resolvedNodes
        .filter((n) => n.connectsTo.includes(activeNode.id))
        .map((n) => n.id)
    );
  }, [resolvedNodes, activeNode]);

  const downstreamIds = useMemo(() => {
    if (!activeNode) return new Set<string>();
    return new Set(activeNode.connectsTo);
  }, [activeNode]);

  const handleNodeKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    if (resolvedNodes.length === 0) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      const next = resolvedNodes[(idx + 1) % resolvedNodes.length];
      setSelectedId(next.id);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = resolvedNodes[(idx - 1 + resolvedNodes.length) % resolvedNodes.length];
      setSelectedId(prev.id);
    }
  };

  if (resolvedNodes.length === 0 && (!specifications || specifications.length === 0)) {
    return null;
  }

  return (
    <div className="space-y-8">
      {resolvedNodes.length > 0 && activeNode && (
        <div className="border border-[#222428] bg-[#07080B]">
          {/* Schematic Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#222428] bg-[#0E1015] font-telemetry text-[10px] uppercase tracking-[0.14em]">
            <div className="flex items-center gap-2 text-[#F4F5F8]">
              <Layers className="w-3.5 h-3.5" style={{ color: accentColor }} aria-hidden="true" />
              <span>INTERACTIVE ARCHITECTURE SCHEMATIC</span>
            </div>
            <span className="text-[#858999]">
              SELECT A NODE TO INSPECT DATA FLOW · {resolvedNodes.length} MODULES
            </span>
          </div>

          {/* Interactive Node Grid */}
          <div className="p-4 md:p-6 bg-tech-grid">
            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
              role="group"
              aria-label={`Interactive system architecture nodes for ${projectTitle}`}
            >
              {resolvedNodes.map((node, idx) => {
                const isSelected = node.id === activeNode.id;
                const isUpstream = upstreamIds.has(node.id);
                const isDownstream = downstreamIds.has(node.id);
                const relationBadge = isSelected
                  ? 'SELECTED'
                  : isUpstream
                  ? 'UPSTREAM'
                  : isDownstream
                  ? 'DOWNSTREAM'
                  : null;

                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedId(node.id)}
                    onKeyDown={(e) => handleNodeKeyDown(e, idx)}
                    aria-pressed={isSelected}
                    style={
                      isSelected
                        ? {
                            borderColor: accentColor,
                            backgroundColor: `${accentColor}14`,
                          }
                        : isUpstream || isDownstream
                        ? {
                            borderColor: `${accentColor}55`,
                          }
                        : undefined
                    }
                    className={`relative text-left p-4 border transition-colors flex flex-col justify-between gap-3 ${
                      isSelected
                        ? 'text-[#F4F5F8]'
                        : 'border-[#222428] bg-[#0E1015]/95 text-[#A1A8B8] hover:border-[#444653] hover:text-[#F4F5F8]'
                    }`}
                  >
                    {/* Top Row: Step + Layer + Relation Badge */}
                    <div className="flex items-center justify-between gap-2 w-full font-telemetry text-[10px] uppercase tracking-wider">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="px-1.5 py-0.5 bg-[#07080B] border border-[#222428] font-bold"
                          style={{ color: isSelected || isUpstream || isDownstream ? accentColor : '#A1A8B8' }}
                        >
                          {node.step}
                        </span>
                        <span className="text-[#858999]">{node.layer}</span>
                      </span>

                      {relationBadge && (
                        <span
                          className="px-1.5 py-0.5 border text-[9px] font-bold"
                          style={{
                            borderColor: `${accentColor}55`,
                            color: isSelected ? accentColor : '#F4F5F8',
                            backgroundColor: isSelected ? `${accentColor}18` : '#07080B',
                          }}
                        >
                          {relationBadge}
                        </span>
                      )}
                    </div>

                    {/* Title & Summary */}
                    <div>
                      <div className="font-display text-sm font-bold text-[#F4F5F8] mb-1">
                        {node.label}
                      </div>
                      <p className="font-sans text-xs text-[#A1A8B8] leading-relaxed">
                        {node.summary}
                      </p>
                    </div>

                    {/* Outbound Connection Indicator */}
                    <div className="pt-2 border-t border-[#222428]/80 flex items-center justify-between font-telemetry text-[9px] text-[#858999] uppercase tracking-wider">
                      <span>
                        {node.connectsTo.length > 0
                          ? `FEEDS ${node.connectsTo.length} ${
                              node.connectsTo.length === 1 ? 'NODE' : 'NODES'
                            }`
                          : 'TERMINAL OUTPUT'}
                      </span>
                      {node.connectsTo.length > 0 && (
                        <ArrowRight
                          className="w-3 h-3"
                          style={{ color: isSelected ? accentColor : '#858999' }}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Contextual Selected Node Inspector Panel */}
          <div
            className="border-t border-[#222428] bg-[#0E1015] p-5 md:p-6 overflow-hidden"
            aria-live="polite"
          >
            <AnimatePresence mode="wait" initial={false}>
              <m.div
                key={activeNode.id}
                initial={isReducedMotion ? false : { opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={isReducedMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{
                  duration: isReducedMotion ? 0 : 0.16,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#222428]">
                  <div>
                    <div className="flex items-center gap-2 font-telemetry text-[10px] uppercase tracking-[0.14em] mb-1.5">
                      <Cpu className="w-3.5 h-3.5" style={{ color: accentColor }} aria-hidden="true" />
                      <span style={{ color: accentColor }}>
                        NODE {activeNode.step} // {activeNode.layer}
                      </span>
                    </div>
                    <h3 className="font-display text-lg md:text-xl font-bold text-[#F4F5F8]">
                      {activeNode.label}
                    </h3>
                  </div>

                  {/* Jump chips to connected nodes */}
                  {activeNode.connectsTo.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-telemetry text-[9px] text-[#858999] uppercase tracking-widest mr-1">
                        NEXT:
                      </span>
                      {activeNode.connectsTo.map((targetId) => {
                        const target = resolvedNodes.find((n) => n.id === targetId);
                        if (!target) return null;
                        return (
                          <button
                            key={target.id}
                            type="button"
                            onClick={() => setSelectedId(target.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#222428] bg-[#07080B] hover:border-[#444653] font-telemetry text-[10px] text-[#F4F5F8] uppercase tracking-wider transition-colors"
                          >
                            <span style={{ color: accentColor }}>{target.step}</span>
                            <span>{target.label}</span>
                            <ArrowRight className="w-3 h-3 text-[#858999]" aria-hidden="true" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Responsibility */}
                <p className="font-sans text-sm text-[#e2e2e5] leading-[1.68]">
                  {activeNode.responsibility}
                </p>

                {/* Inputs / Outputs / Engineering Decision Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 border border-[#222428] bg-[#07080B]">
                    <div className="font-telemetry text-[10px] text-[#858999] uppercase tracking-[0.14em] mb-2">
                      INPUTS RECEIVED
                    </div>
                    <ul className="space-y-1.5 font-sans text-xs text-[#A1A8B8]">
                      {activeNode.inputs.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span style={{ color: accentColor }} aria-hidden="true">→</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 border border-[#222428] bg-[#07080B]">
                    <div className="font-telemetry text-[10px] text-[#858999] uppercase tracking-[0.14em] mb-2">
                      OUTPUTS PRODUCED
                    </div>
                    <ul className="space-y-1.5 font-sans text-xs text-[#A1A8B8]">
                      {activeNode.outputs.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span style={{ color: accentColor }} aria-hidden="true">↗</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div
                    className="p-4 border bg-[#07080B]"
                    style={{ borderColor: `${accentColor}44` }}
                  >
                    <div
                      className="font-telemetry text-[10px] uppercase tracking-[0.14em] mb-2 flex items-center gap-1.5"
                      style={{ color: accentColor }}
                    >
                      <GitBranch className="w-3 h-3" aria-hidden="true" />
                      <span>KEY ENGINEERING DECISION</span>
                    </div>
                    <p className="font-sans text-xs text-[#e2e2e5] leading-relaxed">
                      {activeNode.decision}
                    </p>
                  </div>
                </div>
              </m.div>
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* System Specifications Telemetry Grid */}
      {specifications && specifications.length > 0 && (
        <div>
          <div className="font-telemetry text-[11px] text-[#858999] uppercase tracking-[0.14em] mb-3">
            SYSTEM SPECIFICATIONS
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 font-mono text-xs">
            {specifications.map((s, idx) => (
              <div key={idx} className="p-3.5 border border-[#222428] bg-[#0E1015]">
                <div className="font-telemetry text-[10px] text-[#858999] uppercase tracking-wider">
                  {s.label}
                </div>
                <div className="text-[#F4F5F8] font-medium mt-1">{s.value}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
