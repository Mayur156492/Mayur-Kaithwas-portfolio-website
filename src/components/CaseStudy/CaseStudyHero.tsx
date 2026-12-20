import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowLeft, ExternalLink, Github } from 'lucide-react';
import { ProjectEntry } from '../../types/index';

interface CaseStudyHeroProps {
  project: ProjectEntry;
  onNavigate: (route: string, hash?: string) => void;
}

export const CaseStudyHero: React.FC<CaseStudyHeroProps> = ({ project, onNavigate }) => {
  const headerRef = useRef<HTMLElement>(null);
  const accent = project.accentColor || '#6C8CFF';
  const wash = project.ambientWash || '#07080B';
  const projectNumber = project.number || String(project.displayOrder).padStart(2, '0');
  const stageCount = project.simulationStates.length;

  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.from('.cs-hero-reveal', {
        y: 16,
        opacity: 0,
        duration: 0.6,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, header);

    return () => ctx.revert();
  }, [project.slug]);

  return (
    <header
      ref={headerRef}
      style={{
        background: `linear-gradient(158deg, ${wash} 0%, #07080B 72%)`,
      }}
      className="relative border-b border-[#222428] pt-28 md:pt-32 pb-12 md:pb-16 px-6 md:px-12 overflow-hidden"
    >
      {/* Top Chromatic Hairline Bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 right-0 h-[1px]"
        style={{
          background: `linear-gradient(90deg, ${accent} 0%, ${accent}44 42%, transparent 85%)`,
        }}
      />

      {/* Restrained Atmospheric Corner Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 52% 46% at 86% 18%, ${accent}14, transparent 70%)`,
        }}
      />

      {/* Architectural Ghost Number */}
      <span
        aria-hidden="true"
        className="pointer-events-none select-none hidden md:block absolute top-20 right-12 font-display font-bold leading-none tracking-tighter opacity-[0.05]"
        style={{ color: accent, fontSize: 'clamp(7rem, 12vw, 12rem)' }}
      >
        {projectNumber}
      </span>

      <div className="max-w-[1440px] w-full mx-auto relative z-10">
        {/* Breadcrumb & System Document Identifier */}
        <div className="cs-hero-reveal flex flex-wrap items-center justify-between gap-4 mb-8">
          <nav aria-label="Breadcrumb">
            <button
              type="button"
              onClick={() => onNavigate('/', 'work')}
              className="inline-flex items-center gap-2 font-telemetry text-xs text-[#A1A8B8] hover:text-[#F4F5F8] transition-colors uppercase tracking-[0.14em]"
            >
              <ArrowLeft className="w-3.5 h-3.5" style={{ color: accent }} aria-hidden="true" />
              <span>SELECTED SYSTEMS</span>
              <span className="text-[#444653]" aria-hidden="true">/</span>
              <span style={{ color: accent }}>CASE STUDY {projectNumber}</span>
            </button>
          </nav>

          <div className="flex flex-wrap items-center gap-2.5 font-telemetry text-[11px] text-[#A1A8B8]">
            <span
              className="inline-flex items-center gap-2 px-2.5 py-1 border bg-[#07080B]/75 uppercase tracking-[0.14em]"
              style={{ borderColor: `${accent}55`, color: accent }}
            >
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: accent }}
              />
              <span>SYS.DOC // {projectNumber}</span>
            </span>
            <span className="px-2.5 py-1 border border-[#222428] bg-[#0E1015] text-[#e2e2e5] uppercase tracking-wider text-[10px]">
              {project.year}
            </span>
          </div>
        </div>

        {/* Editorial Title & Premise */}
        <div className="max-w-5xl">
          <h1
            className="cs-hero-reveal font-display font-bold text-[#F4F5F8] text-4xl sm:text-5xl md:text-6xl lg:text-7xl tracking-tighter leading-[0.94] mb-5"
          >
            {project.title}
          </h1>

          <p
            className="cs-hero-reveal font-mono text-xs md:text-sm font-medium uppercase tracking-[0.1em] mb-6"
            style={{ color: accent }}
          >
            {project.subtitle}
          </p>

          <p className="cs-hero-reveal font-sans text-base md:text-[19px] text-[#A1A8B8] leading-[1.68] max-w-3xl mb-8 font-normal">
            {project.shortDescription}
          </p>
        </div>

        {/* Verified External Links (rendered only when present in registry) */}
        {(project.githubUrl || project.liveDemoUrl) && (
          <div className="cs-hero-reveal flex flex-wrap gap-3 mb-8">
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ borderColor: `${accent}55` }}
                className="inline-flex items-center gap-2 font-mono text-xs px-4 py-2.5 border bg-[#07080B]/90 text-[#F4F5F8] hover:bg-[#0E1015] transition-colors uppercase tracking-[0.12em]"
              >
                <Github className="w-3.5 h-3.5" style={{ color: accent }} aria-hidden="true" />
                <span>SOURCE REPOSITORY</span>
              </a>
            )}
            {project.liveDemoUrl && (
              <a
                href={project.liveDemoUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ borderColor: `${accent}55` }}
                className="inline-flex items-center gap-2 font-mono text-xs px-4 py-2.5 border bg-[#07080B]/90 text-[#F4F5F8] hover:bg-[#0E1015] transition-colors uppercase tracking-[0.12em]"
              >
                <ExternalLink className="w-3.5 h-3.5" style={{ color: accent }} aria-hidden="true" />
                <span>LIVE DEPLOYMENT</span>
              </a>
            )}
          </div>
        )}

        {/* Technology Stack Ribbon */}
        {project.keyTechnologies.length > 0 && (
          <div className="cs-hero-reveal mb-8" aria-label="Technologies used">
            <div className="font-telemetry text-[10px] text-[#858999] uppercase tracking-[0.14em] mb-2.5">
              TECHNOLOGY STACK
            </div>
            <div className="flex flex-wrap gap-2">
              {project.keyTechnologies.map((tech) => (
                <span
                  key={tech}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#222428] bg-[#07080B]/80 font-mono text-[11px] text-[#e2e2e5]"
                >
                  <span
                    aria-hidden="true"
                    className="w-1 h-1 rounded-full shrink-0"
                    style={{ backgroundColor: accent }}
                  />
                  <span>{tech}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Architectural 4-Column Metadata Spec Strip */}
        <dl className="cs-hero-reveal grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 border border-[#222428] bg-[#07080B]/85 backdrop-blur-sm divide-y sm:divide-y-0 sm:divide-x divide-[#222428] font-mono text-xs">
          <div className="p-4">
            <dt className="font-telemetry text-[10px] text-[#858999] uppercase tracking-[0.14em]">
              ROLE
            </dt>
            <dd className="text-[#F4F5F8] font-medium mt-1.5">
              {project.role || 'Systems Engineer'}
            </dd>
          </div>

          <div className="p-4">
            <dt className="font-telemetry text-[10px] text-[#858999] uppercase tracking-[0.14em]">
              DISCIPLINE
            </dt>
            <dd className="text-[#F4F5F8] font-medium mt-1.5">{project.category}</dd>
          </div>

          <div className="p-4">
            <dt className="font-telemetry text-[10px] text-[#858999] uppercase tracking-[0.14em]">
              TIMELINE
            </dt>
            <dd className="text-[#F4F5F8] font-medium mt-1.5">
              {project.timeline || project.year}
            </dd>
          </div>

          <div className="p-4">
            <dt className="font-telemetry text-[10px] text-[#858999] uppercase tracking-[0.14em]">
              {stageCount > 0 ? 'SIMULATION PIPELINE' : 'ARTIFACT STATUS'}
            </dt>
            <dd className="font-medium mt-1.5 flex items-center gap-2" style={{ color: accent }}>
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: accent }}
                aria-hidden="true"
              />
              <span>
                {stageCount > 0
                  ? `${String(stageCount).padStart(2, '0')} INTERACTIVE STAGES`
                  : 'DOCUMENTED SYSTEM'}
              </span>
            </dd>
          </div>
        </dl>
      </div>
    </header>
  );
};
