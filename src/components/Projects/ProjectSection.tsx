import React, { useState, useRef, useEffect, useCallback, useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getFeaturedProjects } from '../../data/projects';
import { ProjectEntry } from '../../types/index';
import { ProjectVisualizationRenderer } from './visualizationRegistry';
import { OdometerNumber } from '../ui/OdometerNumber';
import { ArrowUpRight } from 'lucide-react';
import { useScrollProgress } from '../../hooks/useScrollProgress';
import { useMagnetic } from '../../hooks/useMagnetic';
import { getScrollBehavior, useReducedMotion } from '../../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

interface ProjectSectionProps {
  onSelectProject: (slug: string) => void;
}

export const ProjectSection: React.FC<ProjectSectionProps> = ({ onSelectProject }) => {
  const featuredProjects = getFeaturedProjects();
  const isReducedMotion = useReducedMotion();
  const headerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.from('.work-header-reveal', {
        y: 20,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: header,
          start: 'top 84%',
          once: true,
        },
      });
    }, header);

    return () => ctx.revert();
  }, []);

  const handleJumpToProject = (slug: string) => {
    const target = document.getElementById(`project-${slug}`);
    if (target) {
      target.scrollIntoView({ behavior: getScrollBehavior(isReducedMotion) });
    }
  };

  return (
    <section id="work" className="border-t border-[#222428] bg-[var(--color-bg-obsidian)]">
      {/* Editorial Section Header */}
      <div
        ref={headerRef}
        className="border-b border-[#222428] bg-[var(--color-bg-obsidian)]"
      >
        <div className="max-w-[1440px] w-full mx-auto px-6 md:px-12 py-16 md:py-24 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div>
            <div className="work-header-reveal font-telemetry text-xs text-[#6C8CFF] uppercase tracking-[0.14em] mb-3">
              03 // TECHNICAL IMPLEMENTATIONS
            </div>
            <h2 className="work-header-reveal font-display text-4xl md:text-5xl lg:text-6xl font-bold text-[#F4F5F8] tracking-[-0.035em] leading-[0.98]">
              SELECTED SYSTEMS
            </h2>
          </div>

          <div className="work-header-reveal flex flex-col items-start lg:items-end gap-4">
            <p className="font-mono text-xs text-[#A1A8B8] max-w-md lg:text-right uppercase tracking-wider leading-relaxed">
              SCROLL-DRIVEN ARCHITECTURES &amp; CONTINUOUS PIPELINE SIMULATIONS
            </p>

            {/* Chromatic Chapter Quick-Jump Strip */}
            <div
              className="flex flex-wrap items-center gap-2"
              role="navigation"
              aria-label="Featured system chapters"
            >
              {featuredProjects.map((project, idx) => {
                const accent = project.accentColor || '#6C8CFF';
                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => handleJumpToProject(project.slug)}
                    className="inline-flex items-center gap-2 px-3 py-1.5 border border-[#222428] bg-[#0E1015] hover:border-[#444653] transition-colors font-telemetry text-[10px] uppercase tracking-[0.12em] text-[#e2e2e5]"
                  >
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: accent }}
                    />
                    <span style={{ color: accent }}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="truncate max-w-[140px]">
                      {project.title.split(' ').slice(0, 2).join(' ')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Sequential Chromatic Project Chapters */}
      <div className="divide-y divide-[#222428]">
        {featuredProjects.map((project, idx) => (
          <ProjectChapter
            key={project.id}
            project={project}
            index={idx + 1}
            onSelectProject={onSelectProject}
          />
        ))}
      </div>
    </section>
  );
};

interface ProjectChapterProps {
  project: ProjectEntry;
  index: number;
  onSelectProject: (slug: string) => void;
}

const ProjectChapter: React.FC<ProjectChapterProps> = ({ project, index, onSelectProject }) => {
  const chapterRef = useRef<HTMLDivElement>(null);
  const narrativeRef = useRef<HTMLDivElement>(null);
  const vizContainerRef = useRef<HTMLDivElement>(null);
  const [activeStage, setActiveStage] = useState(1);
  const [hintDismissed, setHintDismissed] = useState(false);

  const accent = project.accentColor || '#6C8CFF';
  const wash = project.ambientWash || '#07080B';
  const totalStages = project.simulationStates.length;
  const chapterNumber = String(index).padStart(2, '0');

  const handleProgressChange = useCallback(
    (prog: number) => {
      if (totalStages <= 0) return;
      const stageIdx = Math.min(
        totalStages,
        Math.floor(prog * (totalStages - 0.001)) + 1
      );
      setActiveStage(stageIdx);
    },
    [totalStages]
  );

  const { progress, isReducedMotion, scrollToStage } = useScrollProgress(chapterRef, {
    totalStages: Math.max(1, totalStages),
    onProgressChange: handleProgressChange,
  });

  const caseStudyMagnetic = useMagnetic<HTMLButtonElement, HTMLSpanElement>({
    outerMax: 3.5,
    innerMax: 2.8,
  });

  const currentStateData =
    project.simulationStates[activeStage - 1] || project.simulationStates[0];

  useEffect(() => {
    if (hintDismissed) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHintDismissed(true);
        }
      },
      { threshold: 0.15 }
    );

    if (vizContainerRef.current) {
      observer.observe(vizContainerRef.current);
    }

    return () => observer.disconnect();
  }, [hintDismissed]);

  // Restrained GSAP chapter title entrance (does not touch sticky viz container)
  useLayoutEffect(() => {
    const narrative = narrativeRef.current;
    if (!narrative) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.from('.chapter-intro-reveal', {
        y: 18,
        opacity: 0,
        duration: 0.65,
        stagger: 0.07,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: narrative,
          start: 'top 80%',
          once: true,
        },
      });
    }, narrative);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={chapterRef}
      id={`project-${project.slug}`}
      style={
        {
          '--chapter-accent': accent,
          '--chapter-wash': wash,
        } as React.CSSProperties
      }
      className="flex flex-col lg:flex-row relative min-h-screen lg:min-h-[240vh] border-b border-[#222428] last:border-b-0 bg-[var(--color-bg-obsidian)]"
    >
      {/* Top Chromatic Hairline Accent Bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 right-0 h-[1px] z-20"
        style={{
          background: `linear-gradient(90deg, ${accent} 0%, ${accent}44 38%, transparent 80%)`,
        }}
      />

      {/* Left Column: Narrative & Stage Telemetry (Sticky on Desktop) */}
      <div
        ref={narrativeRef}
        style={{
          background: `linear-gradient(155deg, ${wash} 0%, #07080B 66%)`,
        }}
        className="relative w-full lg:w-1/2 px-6 md:px-12 lg:px-14 py-12 md:py-16 flex flex-col justify-between z-10 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto"
      >
        {/* Subtle Editorial Watermark Index */}
        <span
          aria-hidden="true"
          className="pointer-events-none select-none hidden sm:block absolute top-6 right-8 font-display text-[7.5rem] font-bold leading-none tracking-tighter opacity-[0.045]"
          style={{ color: accent }}
        >
          {chapterNumber}
        </span>

        <div className="relative z-10">
          {/* Metadata Index */}
          <div className="chapter-intro-reveal font-telemetry text-xs text-[#A1A8B8] uppercase tracking-[0.14em] mb-4 flex flex-wrap items-center gap-3">
            <span
              className="inline-flex items-center gap-2 px-2.5 py-1 border bg-[#07080B]/70 font-bold"
              style={{ borderColor: `${accent}55`, color: accent }}
            >
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: accent }}
              />
              <span>03 // {chapterNumber}</span>
            </span>
            <span className="text-[#858999]" aria-hidden="true">—</span>
            <span>{project.category}</span>
          </div>

          {/* Project Title & Statement */}
          <h3 className="chapter-intro-reveal font-display text-4xl md:text-5xl lg:text-[3.6rem] font-bold text-[#F4F5F8] mb-4 tracking-[-0.035em] leading-[0.94]">
            {project.title}
          </h3>

          <p
            className="chapter-intro-reveal font-mono text-xs md:text-sm font-medium uppercase tracking-[0.09em] mb-6"
            style={{ color: accent }}
          >
            {project.tagline || project.subtitle}
          </p>

          {/* Core Concept */}
          <p className="chapter-intro-reveal font-sans text-base md:text-[17px] text-[#A1A8B8] leading-[1.68] mb-8 max-w-xl font-normal">
            {project.shortDescription}
          </p>

          {/* Interactive Pipeline State Telemetry Card */}
          {totalStages > 0 && currentStateData && (
            <div
              className="p-5 border bg-[#07080B]/85 backdrop-blur-sm mb-7"
              style={{ borderColor: `${accent}33` }}
            >
              <div className="flex items-center justify-between font-telemetry text-[10px] uppercase tracking-[0.12em] mb-3">
                <span className="text-[#A1A8B8]">SCROLL PIPELINE PROGRESS</span>
                <span className="font-bold inline-flex items-baseline gap-1" style={{ color: accent }}>
                  <OdometerNumber value={activeStage} pad={2} />
                  <span>/ {String(totalStages).padStart(2, '0')} · {(progress * 100).toFixed(0)}%</span>
                </span>
              </div>

              {/* Continuous Chromatic Progress Bar */}
              <div className="w-full h-1 bg-[#1a1c1e] mb-4 overflow-hidden">
                <div
                  className="h-full w-full origin-left transition-transform duration-75 ease-out"
                  style={{
                    transform: `scaleX(${progress})`,
                    backgroundColor: accent,
                  }}
                />
              </div>

              <div className="font-display text-base font-bold text-[#F4F5F8] mb-1.5 flex items-center gap-2">
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: accent }}
                />
                <span>{currentStateData.name}</span>
              </div>

              <p className="font-sans text-xs text-[#A1A8B8] leading-relaxed mb-4">
                {currentStateData.description}
              </p>

              {/* Quick Stage Navigation Selectors */}
              <div
                className="flex flex-wrap gap-1.5 pt-3 border-t border-[#222428]"
                role="group"
                aria-label={`Stages for ${project.title}`}
              >
                {project.simulationStates.map((st) => {
                  const isStageActive = st.id === activeStage;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => scrollToStage(st.id)}
                      aria-pressed={isStageActive}
                      aria-label={`Scroll to Stage ${st.id}: ${st.name}`}
                      style={
                        isStageActive
                          ? {
                              borderColor: accent,
                              color: '#F4F5F8',
                              backgroundColor: `${accent}22`,
                            }
                          : undefined
                      }
                      className={`font-telemetry text-[10px] px-2.5 py-1 transition-colors border ${
                        isStageActive
                          ? 'font-bold'
                          : 'border-[#222428] text-[#A1A8B8] hover:border-[#444653] hover:text-[#F4F5F8] bg-[#0E1015]'
                      }`}
                      title={`Scroll to Stage ${st.id}: ${st.name}`}
                    >
                      {String(st.id).padStart(2, '0')}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Technical Chips */}
          <div className="flex flex-wrap gap-2 mb-7">
            {project.tags.map((tag, tIdx) => (
              <span key={tIdx} className="chip text-[11px]">
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* CTA Case Study Button */}
        <div className="relative z-10 pt-5 border-t border-[#222428]/80">
          <button
            ref={caseStudyMagnetic.outerRef}
            type="button"
            onClick={() => onSelectProject(project.slug)}
            style={
              {
                borderColor: `${accent}55`,
                '--cta-accent': accent,
                '--cta-hover-bg': `${accent}1F`,
                '--cta-hover-text':
                  project.slug === 'cityflow-command'
                    ? '#7AEFFF'
                    : project.slug === 'optitriage'
                      ? '#6EE7B7'
                      : project.slug === 'smart-classroom'
                        ? '#FCD34D'
                        : '#A9BCFF',
              } as React.CSSProperties
            }
            className="button-themed-cta inline-flex items-center font-mono text-xs text-[#F4F5F8] uppercase tracking-[0.14em] group py-3.5 px-6 border bg-[#07080B]/90"
          >
            <span
              ref={caseStudyMagnetic.innerRef}
              className="inline-flex items-center gap-3 will-change-transform"
            >
              <span>VIEW TECHNICAL CASE STUDY</span>
              <ArrowUpRight
                className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                style={{ color: accent }}
                aria-hidden="true"
              />
            </span>
          </button>
        </div>

        {/* Mobile Discovery Hint */}
        <div
          className={`lg:hidden pt-10 pb-2 flex justify-center transition-opacity duration-1000 ${
            hintDismissed ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
          aria-hidden="true"
        >
          <div
            className={`font-telemetry text-[10px] tracking-widest flex items-center gap-2 px-3 py-1.5 border border-[#222428] bg-[#0E1015] ${
              isReducedMotion ? '' : 'animate-pulse'
            }`}
          >
            <span className="text-[#A1A8B8]">SCROLL TO SIMULATE</span>
            <span style={{ color: accent }}>↓</span>
          </div>
        </div>
      </div>

      {/* Right Column: Pinned Interactive Technical Visualization Centerpiece */}
      <div
        ref={vizContainerRef}
        style={{
          background: `radial-gradient(circle at 82% 16%, ${accent}10 0%, #07080B 56%)`,
        }}
        className="w-full lg:w-1/2 lg:sticky lg:top-0 min-h-[480px] lg:h-screen border-t lg:border-t-0 lg:border-l border-[#222428] relative overflow-hidden flex items-center justify-center p-3 sm:p-4 md:p-8"
      >
        {/* Subtle Architectural Corner Ticks Framing the Simulation Centerpiece */}
        <span
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute top-4 left-4 w-3.5 h-3.5 border-t border-l"
          style={{ borderColor: `${accent}66` }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute top-4 right-4 w-3.5 h-3.5 border-t border-r"
          style={{ borderColor: `${accent}66` }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute bottom-4 left-4 w-3.5 h-3.5 border-b border-l"
          style={{ borderColor: `${accent}66` }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute bottom-4 right-4 w-3.5 h-3.5 border-b border-r"
          style={{ borderColor: `${accent}66` }}
        />

        <div className="w-full h-full max-h-[85vh] relative flex flex-col">
          <ProjectVisualizationRenderer
            project={project}
            scrollProgress={progress}
            activeStateIndex={activeStage}
            onStateChange={setActiveStage}
            onRequestStage={scrollToStage}
            isReducedMotion={isReducedMotion}
          />
        </div>
      </div>
    </div>
  );
};
