import React, { useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import gsap from 'gsap';
import { TextDecode } from '../ui/TextDecode';
import {
  ATLAS_NODES,
  ATLAS_NODE_ORDER,
  EngineeringAtlasViewport,
  type AtlasNodeId,
} from './atlas';

interface HeroSectionProps {
  onExploreWork: () => void;
  onSelectProject: (slug: string) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onExploreWork,
  onSelectProject,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const [selectedNode, setSelectedNode] = useState<AtlasNodeId>('cityflow');

  // Coordinated GSAP Hero Entrance Choreography (left editorial column + scroll indicator only)
  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
      });

      tl.from(
        '.hero-identity',
        {
          y: 14,
          opacity: 0,
          duration: 0.65,
          clearProps: 'transform,opacity',
        },
        0.05
      )
        .from(
          '.hero-line',
          {
            yPercent: 108,
            duration: 0.92,
            stagger: 0.1,
            ease: 'power4.out',
            clearProps: 'transform',
          },
          0.12
        )
        .from(
          '.hero-copy',
          {
            y: 18,
            opacity: 0,
            duration: 0.72,
            clearProps: 'transform,opacity',
          },
          0.42
        )
        .from(
          '.hero-cta',
          {
            y: 14,
            opacity: 0,
            duration: 0.65,
            clearProps: 'transform,opacity',
          },
          0.54
        )
        .from(
          '.hero-scroll-indicator',
          {
            y: 8,
            opacity: 0,
            duration: 0.55,
            clearProps: 'transform,opacity',
          },
          0.66
        );
    }, section);

    return () => {
      ctx.revert();
    };
  }, []);

  const activeNode = ATLAS_NODES[selectedNode];

  return (
    <section
      ref={sectionRef}
      id="hero-section"
      className="relative min-h-screen flex flex-col justify-between px-5 sm:px-6 md:px-10 lg:px-12 pt-20 md:pt-24 pb-6 overflow-x-clip border-b border-[#222428] bg-[var(--color-bg-obsidian)]"
    >
      {/* Subtle architectural ambient spotlight (replaces retired #shader-canvas-hero WebGL context) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 58% 48% at 18% 28%, rgba(108, 140, 255, 0.075), transparent 72%)',
        }}
      />

      {/* Main 12-Column Asymmetric Editorial + Engineering Atlas Composition */}
      <div className="max-w-[1440px] w-full mx-auto flex-1 flex items-center relative z-10 py-4 lg:py-6">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column (5 cols): Editorial Identity, Display Headline & Actions */}
          <div className="lg:col-span-5 flex flex-col justify-center">
            <div className="hero-identity flex flex-wrap items-center gap-x-3 gap-y-2 font-telemetry text-[11px] text-[#A1A8B8] uppercase tracking-[0.14em] mb-6">
              <span className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#0E1015]/90 border border-[#222428] text-[#F4F5F8]">
                <span className="w-1.5 h-1.5 bg-[#6C8CFF]" aria-hidden="true" />
                <TextDecode text="00 // MAYUR KAITHWAS" className="font-medium" />
              </span>
              <span className="text-[#444653]" aria-hidden="true">/</span>
              <span>SYSTEMS ARCHITECT &amp; AI ENGINEER</span>
            </div>

            <h1 className="font-display font-bold text-[#F4F5F8] text-[clamp(2.65rem,5.2vw,4.9rem)] tracking-[-0.045em] mb-6 leading-[0.9]">
              <span className="block overflow-hidden pb-1">
                <span className="hero-line block">I BUILD</span>
              </span>
              <span className="block overflow-hidden pb-1">
                <span className="hero-line block text-[#6C8CFF]">INTELLIGENT</span>
              </span>
              <span className="block overflow-hidden pb-1">
                <span className="hero-line block text-[#F4F5F8]">
                  SYSTEMS<span className="text-[#6C8CFF]">.</span>
                </span>
              </span>
            </h1>

            <p className="hero-copy font-sans text-sm sm:text-base md:text-[17px] text-[#A1A8B8] max-w-lg leading-[1.65] mb-7 font-normal">
              Developer with a systems-oriented mindset, exploring the intersection of artificial intelligence, embedded hardware, and rigorous engineering to solve complex, real-world problems.
            </p>

            <div className="hero-cta flex flex-wrap items-center gap-3.5">
              <button
                id="hero-explore-work-btn"
                type="button"
                onClick={onExploreWork}
                className="button-solid font-mono text-xs px-6 py-3.5 uppercase tracking-[0.14em] inline-flex items-center gap-2.5 group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C8CFF]"
              >
                <span>EXPLORE WORK</span>
                <ArrowDown
                  className="w-3.5 h-3.5 text-[#07080B] group-hover:translate-y-0.5 transition-transform"
                  aria-hidden="true"
                />
              </button>

              <a
                id="hero-github-link"
                href="https://github.com/Mayur156492"
                target="_blank"
                rel="noopener noreferrer"
                className="button-outline font-mono text-xs px-5 py-3.5 uppercase tracking-[0.14em] inline-flex items-center gap-2 text-[#e2e2e5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C8CFF]"
              >
                <span>GITHUB</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#6C8CFF]" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Right Column (7 cols): Interactive Engineering Atlas + Synchronized DOM Controls */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            {/* Viewport-Height-Responsive Exhibition Stage (single WebGL2 context on eligible desktops) */}
            <div className="relative w-full lg:h-[clamp(360px,50vh,580px)] border border-[#2B3344] bg-[#0B0F18] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 left-2.5 z-20 w-4 h-4 border-t border-l border-[#6C8CFF]/75"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 right-2.5 z-20 w-4 h-4 border-t border-r border-[#6C8CFF]/75"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2.5 left-2.5 z-20 w-4 h-4 border-b border-l border-[#6C8CFF]/75"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2.5 right-2.5 z-20 w-4 h-4 border-b border-r border-[#6C8CFF]/75"
              />

              {/* Desktop Stage Coordinate HUD */}
              <div className="hidden lg:flex pointer-events-none absolute top-3.5 left-5 z-20 items-center font-mono text-[10px] uppercase tracking-[0.14em] text-[#A1A8B8]">
                <span className="inline-flex items-center gap-2 bg-[#07080B]/85 px-2.5 py-1 border border-[#222428]">
                  <span
                    className="w-1.5 h-1.5"
                    style={{ backgroundColor: activeNode.accentHex }}
                    aria-hidden="true"
                  />
                  <span>ENGINEERING ATLAS // {activeNode.shortLabel}</span>
                </span>
              </div>
              <div className="hidden lg:flex pointer-events-none absolute bottom-3.5 right-5 z-20 items-center font-mono text-[9px] uppercase tracking-[0.12em] text-[#8e909f]">
                <span className="bg-[#07080B]/80 px-2 py-0.5 border border-[#222428]">
                  CLICK EXHIBIT OR SELECT BELOW
                </span>
              </div>

              <EngineeringAtlasViewport
                selectedNode={selectedNode}
                onSelectNode={setSelectedNode}
                className="w-full h-full"
              />
            </div>

            {/* Synchronized Semantic Project Selector Dock */}
            <nav
              aria-label="Engineering Atlas systems"
              className="grid grid-cols-2 sm:grid-cols-4 gap-2"
            >
              {ATLAS_NODE_ORDER.map((nodeId) => {
                const node = ATLAS_NODES[nodeId];
                const isSelected = selectedNode === nodeId;

                return (
                  <button
                    key={node.id}
                    type="button"
                    id={`hero-atlas-node-${node.id}`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedNode(node.id)}
                    className={`text-left px-2.5 xl:px-3 py-2 xl:py-2.5 border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C8CFF] ${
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
                    <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-[#8e909f] mb-0.5">
                      <span>{node.code}</span>
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5"
                        style={{
                          backgroundColor: isSelected ? node.accentHex : `${node.accentHex}66`,
                        }}
                      />
                    </div>
                    <div className="font-mono text-[10px] xl:text-[11px] uppercase tracking-[0.03em] xl:tracking-[0.08em] whitespace-nowrap">
                      {node.shortLabel}
                    </div>
                  </button>
                );
              })}
            </nav>

            {/* Contextual Active System Readout & Canonical Case Study CTA */}
            <div className="border border-[#222428] bg-[#0B0D12] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <div
                  className="font-mono text-[10px] uppercase tracking-[0.14em]"
                  style={{ color: activeNode.accentHex }}
                >
                  {activeNode.category}
                </div>
                <p className="font-sans text-xs sm:text-[13px] text-[#A1A8B8] leading-snug line-clamp-2">
                  {activeNode.summary}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeNode.slug ? (
                  <button
                    type="button"
                    id="hero-atlas-case-study-btn"
                    onClick={() => onSelectProject(activeNode.slug!)}
                    aria-label={`Open ${activeNode.label} case study`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#2A303D] bg-[#0E1015] hover:border-[#6C8CFF] font-mono text-[11px] uppercase tracking-[0.12em] text-[#F4F5F8] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C8CFF]"
                  >
                    <span>Case Study</span>
                    <ArrowUpRight
                      className="w-3.5 h-3.5"
                      style={{ color: activeNode.accentHex }}
                      aria-hidden="true"
                    />
                  </button>
                ) : (
                  <button
                    type="button"
                    id="hero-atlas-view-systems-btn"
                    onClick={onExploreWork}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#2A303D] bg-[#0E1015] hover:border-[#6C8CFF] font-mono text-[11px] uppercase tracking-[0.12em] text-[#F4F5F8] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C8CFF]"
                  >
                    <span>View Systems</span>
                    <ArrowDown className="w-3.5 h-3.5 text-[#6C8CFF]" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Scroll Indicator */}
      <div className="hero-scroll-indicator max-w-[1440px] w-full mx-auto relative z-10 pt-3.5 border-t border-[#222428]/70 flex items-center justify-between gap-4 font-telemetry text-[10px] uppercase tracking-[0.14em] text-[#8e909f]">
        <div className="flex items-center gap-3">
          <span className="w-4 h-[1px] bg-[#6C8CFF]" aria-hidden="true" />
          <span>SCROLL TO EXPLORE ARCHITECTURE &amp; LIVE SIMULATIONS</span>
        </div>
      </div>
    </section>
  );
};
