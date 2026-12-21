import React, { useState } from 'react';
import { ArrowUpRight, Minus, Plus } from 'lucide-react';
import { SYSTEM_LAYERS } from '../../data/systemLayers';
import { getFeaturedProjects, getProjectBySlug } from '../../data/projects';
import { ProjectSlug } from '../../types/index';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface SystemsGraphProps {
  onSelectProject?: (slug: string) => void;
}

const SHORT_PROJECT_LABEL: Record<string, string> = {
  'cityflow-command': 'CITYFLOW',
  optitriage: 'OPTITRIAGE',
  'smart-classroom': 'SMART CLASSROOM',
};

function getShortProjectLabel(slug: string, fallbackTitle: string): string {
  return SHORT_PROJECT_LABEL[slug] ?? fallbackTitle;
}

export const SystemsGraph: React.FC<SystemsGraphProps> = ({ onSelectProject }) => {
  const [activeProjectSlug, setActiveProjectSlug] = useState<ProjectSlug | null>(null);
  const [expandedLayerId, setExpandedLayerId] = useState<string | null>(null);
  const isReducedMotion = useReducedMotion();

  const featuredProjects = getFeaturedProjects();
  const activeProject = activeProjectSlug ? getProjectBySlug(activeProjectSlug) : undefined;
  const activeAccent = activeProject?.accentColor || '#6C8CFF';

  const participatingCount = activeProjectSlug
    ? SYSTEM_LAYERS.filter((layer) =>
        layer.projectTraces.some((trace) => trace.projectSlug === activeProjectSlug)
      ).length
    : SYSTEM_LAYERS.length;

  const handleFilterClick = (slug: ProjectSlug | null) => {
    setActiveProjectSlug((prev) => (prev === slug ? null : slug));
  };

  const handleToggleLayer = (layerId: string) => {
    setExpandedLayerId((prev) => (prev === layerId ? null : layerId));
  };

  const transitionClass = isReducedMotion
    ? ''
    : 'transition-[opacity,border-color,background-color,color] duration-200 ease-out';

  return (
    <section
      id="systems"
      aria-labelledby="systems-heading"
      className="py-24 md:py-32 px-6 md:px-12 border-b border-[#222428] bg-[var(--color-bg-obsidian)] relative"
    >
      <div className="max-w-[1440px] w-full mx-auto relative z-10">
        {/* Editorial Section Header + System Trace Filter */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-[#222428]">
          <div className="max-w-2xl">
            <span className="font-telemetry text-xs text-[#6C8CFF] uppercase tracking-[0.14em] block mb-3">
              02 // SYSTEMS &amp; EXPERTISE
            </span>
            <h2
              id="systems-heading"
              className="font-display text-3xl md:text-4xl font-bold text-[#F4F5F8] tracking-[-0.03em] leading-[1.08] mb-3"
            >
              Architectural Stack Strata
            </h2>
            <p className="font-sans text-base text-[#A1A8B8] leading-[1.65] max-w-[60ch]">
              Four engineering layers spanning embedded hardware, signal processing, browser runtimes, and deterministic software foundations. Filter by shipped system to trace how each layer connects.
            </p>
          </div>

          {/* System Trace Filter Bar */}
          <div className="flex flex-col items-start lg:items-end gap-2.5">
            <span className="font-telemetry text-[11px] text-[#858999] uppercase tracking-[0.14em]">
              SYSTEM TRACE FILTER
            </span>
            <div
              role="group"
              aria-label="Filter engineering stack by shipped system"
              className="flex flex-wrap gap-2"
            >
              <button
                type="button"
                onClick={() => handleFilterClick(null)}
                aria-pressed={activeProjectSlug === null}
                className={`min-h-[44px] lg:min-h-[34px] px-3.5 py-2 lg:py-1.5 border font-telemetry text-[11px] uppercase tracking-[0.12em] cursor-pointer ${transitionClass} ${
                  activeProjectSlug === null
                    ? 'border-[#6C8CFF] bg-[#0E1015] text-[#F4F5F8] font-medium'
                    : 'border-[#222428] bg-[#07080B] text-[#A1A8B8] hover:border-[#444653] hover:text-[#F4F5F8]'
                }`}
              >
                ALL ({SYSTEM_LAYERS.length})
              </button>

              {featuredProjects.map((project) => {
                const slug = project.slug as ProjectSlug;
                const isSelected = activeProjectSlug === slug;
                const accent = project.accentColor || '#6C8CFF';
                const label = getShortProjectLabel(project.slug, project.title);

                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => handleFilterClick(slug)}
                    aria-pressed={isSelected}
                    style={
                      isSelected
                        ? {
                            borderColor: accent,
                            backgroundColor: `${accent}14`,
                            color: '#F4F5F8',
                          }
                        : undefined
                    }
                    className={`min-h-[44px] lg:min-h-[34px] px-3.5 py-2 lg:py-1.5 border font-telemetry text-[11px] uppercase tracking-[0.12em] inline-flex items-center gap-2 cursor-pointer ${transitionClass} ${
                      isSelected
                        ? 'font-medium'
                        : 'border-[#222428] bg-[#07080B] text-[#A1A8B8] hover:border-[#444653] hover:text-[#F4F5F8]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: accent }}
                    />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Screen-reader live announcement for filter changes */}
        <div className="sr-only" role="status" aria-live="polite">
          {activeProject
            ? `Filtered stack to ${activeProject.title}: ${participatingCount} of ${SYSTEM_LAYERS.length} layers active.`
            : `Showing all ${SYSTEM_LAYERS.length} engineering stack layers.`}
        </div>

        {/* Architectural Strata List (Full-Width Hairline Bands, L.01 -> L.04) */}
        <div className="divide-y divide-[#222428] border-b border-[#222428]">
          {SYSTEM_LAYERS.map((layer) => {
            const activeTrace = activeProjectSlug
              ? layer.projectTraces.find((t) => t.projectSlug === activeProjectSlug)
              : undefined;
            const isParticipating = !activeProjectSlug || Boolean(activeTrace);
            const isExpanded = expandedLayerId === layer.id;
            const panelId = `system-layer-panel-${layer.id}`;
            const triggerId = `system-layer-trigger-${layer.id}`;

            return (
              <div
                key={layer.id}
                style={
                  activeTrace
                    ? {
                        borderLeftWidth: '2px',
                        borderLeftColor: activeAccent,
                      }
                    : undefined
                }
                className={`relative ${transitionClass} ${
                  isParticipating ? 'opacity-100' : 'opacity-35'
                } ${isExpanded || activeTrace ? 'bg-[#0E1015]/60' : 'bg-transparent'}`}
              >
                {/* Main Stratum Row (Sibling Trigger + Independent Provenance Links) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 py-6 md:py-7 px-3 sm:px-4 md:px-5 items-start">
                  {/* Stratum Toggle Button (Covers Code, Title, Premise, Capabilities & Expand Indicator) */}
                  <button
                    id={triggerId}
                    type="button"
                    onClick={() => handleToggleLayer(layer.id)}
                    aria-expanded={isExpanded}
                    aria-controls={panelId}
                    className="lg:col-span-9 grid grid-cols-1 md:grid-cols-9 gap-3 md:gap-6 text-left cursor-pointer group"
                  >
                    {/* Layer Elevation Code */}
                    <div className="md:col-span-1 flex items-center justify-between md:block">
                      <span
                        className="font-telemetry text-xs font-medium tracking-[0.14em]"
                        style={{ color: activeTrace ? activeAccent : '#6C8CFF' }}
                      >
                        {layer.code}
                      </span>
                      <span
                        className="inline-flex md:hidden items-center gap-1 font-telemetry text-[11px] text-[#A1A8B8] uppercase tracking-wider"
                        aria-hidden="true"
                      >
                        <span>{isExpanded ? 'HIDE' : 'DETAILS'}</span>
                        {isExpanded ? (
                          <Minus className="w-3.5 h-3.5" />
                        ) : (
                          <Plus className="w-3.5 h-3.5" />
                        )}
                      </span>
                    </div>

                    {/* Domain Title & Premise */}
                    <div className="md:col-span-4">
                      <h3 className="font-display text-lg md:text-xl font-semibold text-[#F4F5F8] group-hover:text-white leading-snug mb-1">
                        {layer.title}
                      </h3>
                      <p className="font-sans text-sm text-[#A1A8B8] leading-[1.55]">
                        {layer.premise}
                      </p>
                    </div>

                    {/* Inline Typographic Capabilities */}
                    <div className="md:col-span-4 flex flex-wrap items-start content-start gap-x-2 gap-y-1.5 pt-0.5 font-mono text-xs leading-relaxed">
                      {layer.capabilities.map((cap, idx) => {
                        const isUsedInActiveFilter = activeTrace
                          ? activeTrace.usedCapabilities.includes(cap)
                          : true;
                        return (
                          <React.Fragment key={cap}>
                            <span
                              className={`${transitionClass} ${
                                activeTrace
                                  ? isUsedInActiveFilter
                                    ? 'text-[#F4F5F8] font-medium'
                                    : 'text-[#636877]'
                                  : 'text-[#d4d7e0]'
                              }`}
                            >
                              {cap}
                            </span>
                            {idx < layer.capabilities.length - 1 && (
                              <span className="text-[#444653]" aria-hidden="true">
                                ·
                              </span>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </button>

                  {/* Right Column: Independent Project Provenance Links + Desktop Expand Indicator */}
                  <div className="lg:col-span-3 flex flex-wrap lg:flex-nowrap items-center lg:items-start justify-between lg:justify-end gap-3 pt-1 lg:pt-0">
                    <div className="flex flex-wrap lg:flex-col items-start lg:items-end gap-1.5">
                      {layer.projectTraces.map((trace) => {
                        const project = getProjectBySlug(trace.projectSlug);
                        if (!project) return null;
                        const accent = project.accentColor || '#6C8CFF';
                        const isFocusedProject = activeProjectSlug === trace.projectSlug;
                        const shortName = getShortProjectLabel(project.slug, project.title);

                        return (
                          <button
                            key={trace.projectSlug}
                            type="button"
                            onClick={() => onSelectProject?.(project.slug)}
                            aria-label={`Open ${project.title} technical case study`}
                            style={
                              isFocusedProject
                                ? { borderColor: `${accent}88`, color: '#F4F5F8' }
                                : undefined
                            }
                            className={`min-h-[36px] lg:min-h-[26px] px-2 py-1 border border-transparent hover:border-[#444653] inline-flex items-center gap-1.5 font-telemetry text-[11px] uppercase tracking-[0.11em] cursor-pointer ${transitionClass} ${
                              activeProjectSlug && !isFocusedProject
                                ? 'text-[#636877]'
                                : 'text-[#A1A8B8] hover:text-[#F4F5F8]'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: accent }}
                            />
                            <span>{shortName}</span>
                            <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                          </button>
                        );
                      })}
                    </div>

                    {/* Desktop Expand Indicator Button (Mirrors Row Toggle for Clear Affordance) */}
                    <button
                      type="button"
                      onClick={() => handleToggleLayer(layer.id)}
                      aria-expanded={isExpanded}
                      aria-controls={panelId}
                      aria-label={
                        isExpanded
                          ? `Collapse ${layer.title} details`
                          : `Expand ${layer.title} details`
                      }
                      className={`hidden md:inline-flex items-center justify-center w-8 h-8 border border-[#222428] bg-[#07080B] text-[#A1A8B8] hover:border-[#444653] hover:text-[#F4F5F8] shrink-0 cursor-pointer ${transitionClass}`}
                    >
                      {isExpanded ? (
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Inline Active-Filter Trace Strip (Shown when filtered and row is collapsed) */}
                {activeTrace && !isExpanded && (
                  <div className="px-3 sm:px-4 md:px-5 pb-5 lg:pl-[calc(8.333%+1.25rem)]">
                    <div className="pt-3 border-t border-[#222428]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="font-sans text-xs md:text-sm text-[#d4d7e0] leading-relaxed max-w-[68ch]">
                        <span
                          className="font-telemetry text-[11px] uppercase tracking-wider mr-2 font-medium"
                          style={{ color: activeAccent }}
                        >
                          APPLIED ROLE //
                        </span>
                        {activeTrace.appliedRole}
                      </p>
                      {activeProject && (
                        <button
                          type="button"
                          onClick={() => onSelectProject?.(activeProject.slug)}
                          aria-label={`Open ${activeProject.title} case study`}
                          style={{ borderColor: `${activeAccent}66` }}
                          className={`min-h-[36px] px-3 py-1.5 border bg-[#07080B] font-telemetry text-[11px] uppercase tracking-[0.12em] text-[#F4F5F8] hover:bg-[#0E1015] inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${transitionClass}`}
                        >
                          <span>CASE STUDY</span>
                          <ArrowUpRight
                            className="w-3.5 h-3.5"
                            style={{ color: activeAccent }}
                            aria-hidden="true"
                          />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Restrained Expanded Architectural Specification Panel */}
                {isExpanded && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    className="px-3 sm:px-4 md:px-5 pb-6 lg:pl-[calc(8.333%+1.25rem)]"
                  >
                    <div className="pt-4 border-t border-[#222428] space-y-4">
                      <p className="font-sans text-sm text-[#d4d7e0] leading-[1.65] max-w-[68ch]">
                        {layer.architecturalNote}
                      </p>

                      {/* Verified Applied Project Roles */}
                      <div className="space-y-2">
                        {layer.projectTraces.map((trace) => {
                          const project = getProjectBySlug(trace.projectSlug);
                          if (!project) return null;
                          const accent = project.accentColor || '#6C8CFF';
                          const isDimmedTrace =
                            Boolean(activeProjectSlug) && activeProjectSlug !== trace.projectSlug;

                          return (
                            <div
                              key={trace.projectSlug}
                              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 py-2.5 px-3 border border-[#222428] bg-[#07080B] ${transitionClass} ${
                                isDimmedTrace ? 'opacity-45' : 'opacity-100'
                              }`}
                            >
                              <div className="min-w-0">
                                <span
                                  className="font-telemetry text-[11px] font-medium uppercase tracking-[0.12em] mr-2"
                                  style={{ color: accent }}
                                >
                                  {getShortProjectLabel(project.slug, project.title)} //
                                </span>
                                <span className="font-sans text-xs md:text-sm text-[#A1A8B8]">
                                  {trace.appliedRole}
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={() => onSelectProject?.(project.slug)}
                                aria-label={`Open ${project.title} case study`}
                                className={`min-h-[36px] px-2.5 py-1 border border-[#222428] hover:border-[#444653] font-telemetry text-[11px] uppercase tracking-[0.12em] text-[#F4F5F8] inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${transitionClass}`}
                              >
                                <span>CASE STUDY</span>
                                <ArrowUpRight
                                  className="w-3.5 h-3.5"
                                  style={{ color: accent }}
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
