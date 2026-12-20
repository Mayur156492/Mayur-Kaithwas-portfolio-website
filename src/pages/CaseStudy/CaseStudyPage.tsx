import React, { useEffect, useState, useRef, useMemo } from 'react';
import { getNextProject, getPrevProject, getProjectBySlug } from '../../data/projects';
import { ProjectVisualizationRenderer } from '../../components/Projects/visualizationRegistry';
import { CaseStudyHero } from '../../components/CaseStudy/CaseStudyHero';
import {
  CaseStudyDesktopIndexRail,
  CaseStudyMobileIndexBar,
  CaseStudySectionItem,
} from '../../components/CaseStudy/CaseStudyIndexRail';
import { CaseStudyPagination } from '../../components/CaseStudy/CaseStudyPagination';
import { Cpu, CheckCircle } from 'lucide-react';
import { getScrollBehavior, useReducedMotion } from '../../hooks/useReducedMotion';

interface CaseStudyPageProps {
  slug: string;
  onNavigate: (route: string, hash?: string) => void;
}

export const CaseStudyPage: React.FC<CaseStudyPageProps> = ({ slug, onNavigate }) => {
  const project = getProjectBySlug(slug);
  const prevProject = getPrevProject(slug);
  const nextProject = getNextProject(slug);
  const isReducedMotion = useReducedMotion();

  const [activeSimulationState, setActiveSimulationState] = useState(1);
  const [activeSection, setActiveSection] = useState<string>('overview');
  const [readingProgress, setReadingProgress] = useState<number>(0);

  const isClickingRef = useRef<boolean>(false);
  const clickTimeoutRef = useRef<number | null>(null);
  const lastProgressRef = useRef<number>(0);

  const sections = useMemo<CaseStudySectionItem[]>(() => {
    if (!project) return [];
    const cs = project.caseStudy;
    const raw: { id: string; label: string }[] = [];

    if (cs?.overview || project.fullDescription) {
      raw.push({ id: 'overview', label: 'Overview' });
    }
    if (cs?.problem && cs.problem.challenges.length > 0) {
      raw.push({ id: 'problem', label: 'The Problem' });
    }
    if (cs?.goals && cs.goals.items.length > 0) {
      raw.push({ id: 'goals', label: 'Engineering Goals' });
    }
    if (cs?.architecture) {
      raw.push({ id: 'architecture', label: 'System Architecture' });
    }
    if (
      project.visualization?.id ||
      project.heroImage ||
      project.thumbnailImage ||
      project.systemPipeline?.length
    ) {
      raw.push({
        id: 'simulation',
        label:
          project.visualization?.id && project.simulationStates.length > 0
            ? 'Live Simulation'
            : 'System Preview',
      });
    }
    if (cs?.technicalApproach && cs.technicalApproach.points.length > 0) {
      raw.push({ id: 'approach', label: 'Technical Approach' });
    }
    if (
      cs?.implementation &&
      (cs.implementation.modules.length > 0 || cs.implementation.codeSnippet)
    ) {
      raw.push({ id: 'implementation', label: 'Implementation' });
    }
    if (cs?.keyFeatures && cs.keyFeatures.items.length > 0) {
      raw.push({ id: 'features', label: 'Key Features' });
    }
    if (cs?.challenges && cs.challenges.items.length > 0) {
      raw.push({ id: 'challenges', label: 'Engineering Challenges' });
    }
    if (cs?.results && (cs.results.metrics?.length || cs.results.outcomes?.length)) {
      raw.push({ id: 'results', label: 'Results & Outcomes' });
    }
    if (cs?.limitations && cs.limitations.length > 0) {
      raw.push({ id: 'limitations', label: 'Limitations' });
    }
    if (cs?.futureImprovements && cs.futureImprovements.length > 0) {
      raw.push({ id: 'future', label: 'Future Directions' });
    }
    if (cs?.keyLearnings && cs.keyLearnings.length > 0) {
      raw.push({ id: 'learnings', label: 'Key Learnings' });
    }

    return raw.map((item, idx) => ({
      ...item,
      code: String(idx + 1).padStart(2, '0'),
    }));
  }, [project]);

  const sectionCodeById = useMemo(() => {
    const map = new Map<string, string>();
    sections.forEach((s) => map.set(s.id, s.code));
    return map;
  }, [sections]);

  useEffect(() => {
    setActiveSimulationState(1);
    setActiveSection(sections[0]?.id || 'overview');
    lastProgressRef.current = 0;
    setReadingProgress(0);
    if (!window.location.hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [slug, sections]);

  // Active section & reading progress tracking via rAF-throttled passive scroll listener
  useEffect(() => {
    if (sections.length === 0) return;

    const handleScroll = () => {
      const scrollY = window.scrollY || window.pageYOffset;
      const windowHeight = window.innerHeight || document.documentElement.clientHeight;
      const documentHeight = document.documentElement.scrollHeight;
      const scrollable = Math.max(1, documentHeight - windowHeight);
      const nextProgress = Math.max(0, Math.min(100, Math.round((scrollY / scrollable) * 100)));

      if (nextProgress !== lastProgressRef.current) {
        lastProgressRef.current = nextProgress;
        setReadingProgress(nextProgress);
      }

      if (isClickingRef.current) return;

      if (scrollY + windowHeight >= documentHeight - 60) {
        setActiveSection(sections[sections.length - 1].id);
        return;
      }

      if (scrollY < 120) {
        setActiveSection(sections[0].id);
        return;
      }

      const threshold = 180;
      let matchedSection = sections[0].id;

      for (let i = 0; i < sections.length; i++) {
        const id = sections[i].id;
        const el = document.getElementById(id);
        if (!el) continue;

        const rect = el.getBoundingClientRect();
        if (rect.top <= threshold && rect.bottom > threshold) {
          matchedSection = id;
          break;
        } else if (rect.top <= threshold) {
          matchedSection = id;
        }
      }

      setActiveSection(matchedSection);
    };

    let rafId: number | null = null;
    const onScrollThrottled = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        handleScroll();
        rafId = null;
      });
    };

    window.addEventListener('scroll', onScrollThrottled, { passive: true });
    window.addEventListener('resize', onScrollThrottled, { passive: true });

    handleScroll();

    return () => {
      window.removeEventListener('scroll', onScrollThrottled);
      window.removeEventListener('resize', onScrollThrottled);
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);
    };
  }, [slug, sections]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;

    setActiveSection(id);
    isClickingRef.current = true;

    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
    }

    const navOffset = 104;
    const elementPosition = el.getBoundingClientRect().top + window.pageYOffset;
    const offsetPosition = elementPosition - navOffset;

    window.scrollTo({
      top: offsetPosition,
      behavior: getScrollBehavior(isReducedMotion),
    });

    window.history.replaceState(null, '', `#${id}`);

    clickTimeoutRef.current = window.setTimeout(() => {
      isClickingRef.current = false;
    }, isReducedMotion ? 100 : 800);
  };

  if (!project) {
    return (
      <main
        id="main-content"
        className="min-h-screen flex flex-col items-center justify-center bg-[var(--color-bg-obsidian)] text-[#F4F5F8] p-6 font-mono"
      >
        <div className="text-xs text-[#6C8CFF] uppercase tracking-[0.14em] mb-3">
          SYS.DOC // 404 NOT FOUND
        </div>
        <h1 className="font-display text-2xl md:text-3xl font-bold mb-4">
          Case Study Not Found
        </h1>
        <p className="font-sans text-sm text-[#A1A8B8] mb-8 text-center max-w-md">
          The requested technical documentation (&ldquo;{slug}&rdquo;) could not be found in the system registry.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/', 'work')}
          className="button-outline font-mono text-xs px-6 py-3 uppercase tracking-widest text-[#6C8CFF]"
        >
          RETURN TO SELECTED SYSTEMS
        </button>
      </main>
    );
  }

  const cs = project.caseStudy;
  const accent = project.accentColor || '#6C8CFF';
  const wash = project.ambientWash || '#07080B';
  const hasSimulation = Boolean(project.visualization?.id && project.simulationStates.length > 0);
  const codeFor = (id: string) => sectionCodeById.get(id) || '00';

  return (
    <div
      style={
        {
          '--chapter-accent': accent,
          '--chapter-wash': wash,
        } as React.CSSProperties
      }
      className="min-h-screen bg-[var(--color-bg-obsidian)] text-[#e2e2e5] pb-20"
    >
      {/* Chromatic Spatial Blueprint Hero */}
      <CaseStudyHero project={project} onNavigate={onNavigate} />

      {/* Main Case Study Content */}
      <main id="main-content" className="max-w-[1440px] w-full mx-auto px-6 md:px-12 py-12 md:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
          {/* Desktop Sticky Index Rail */}
          <CaseStudyDesktopIndexRail
            sections={sections}
            activeSection={activeSection}
            readingProgress={readingProgress}
            accentColor={accent}
            metricsDisclaimer={project.metricsDisclaimer}
            onSelectSection={scrollToSection}
          />

          {/* Narrative Content Column */}
          <article className="lg:col-span-9 space-y-20 font-sans min-w-0">
            {/* Mobile Compact Sticky Section Bar */}
            <CaseStudyMobileIndexBar
              sections={sections}
              activeSection={activeSection}
              readingProgress={readingProgress}
              accentColor={accent}
              onSelectSection={scrollToSection}
            />

            {/* OVERVIEW */}
            {(cs?.overview || project.fullDescription) && (
              <section id="overview" className="scroll-mt-32 border-b border-[#222428] pb-16">
                <div
                  className="font-telemetry text-xs uppercase tracking-[0.14em] mb-3"
                  style={{ color: accent }}
                >
                  {codeFor('overview')} // OVERVIEW
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F4F5F8] mb-6 leading-[1.1]">
                  Executive Summary &amp; Scope
                </h2>
                <p className="font-sans text-lg md:text-[19px] text-[#e2e2e5] leading-[1.68] mb-6 font-normal">
                  {cs?.overview?.summary || project.fullDescription}
                </p>
                {(cs?.overview?.context || cs?.overview?.scope) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 font-sans text-sm text-[#A1A8B8]">
                    {cs.overview.context && (
                      <div className="p-6 border border-[#222428] bg-[#0E1015]">
                        <div className="font-telemetry text-[11px] text-[#F4F5F8] uppercase font-bold tracking-wider mb-2">
                          OPERATIONAL CONTEXT
                        </div>
                        <p className="leading-relaxed">{cs.overview.context}</p>
                      </div>
                    )}
                    {cs.overview.scope && (
                      <div className="p-6 border border-[#222428] bg-[#0E1015]">
                        <div className="font-telemetry text-[11px] text-[#F4F5F8] uppercase font-bold tracking-wider mb-2">
                          ENGINEERING SCOPE
                        </div>
                        <p className="leading-relaxed">{cs.overview.scope}</p>
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* THE PROBLEM */}
            {cs?.problem && cs.problem.challenges.length > 0 && (
              <section id="problem" className="scroll-mt-32 border-b border-[#222428] pb-16">
                <div
                  className="font-telemetry text-xs uppercase tracking-[0.14em] mb-3"
                  style={{ color: accent }}
                >
                  {codeFor('problem')} // THE PROBLEM
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F4F5F8] mb-6 leading-[1.1]">
                  {cs.problem.headline}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {cs.problem.challenges.map((c, idx) => (
                    <div key={idx} className="p-6 border border-[#222428] bg-[#0E1015]">
                      <div
                        className="font-telemetry text-[11px] mb-2 font-bold tracking-wider"
                        style={{ color: accent }}
                      >
                        ISSUE {String(idx + 1).padStart(2, '0')}
                      </div>
                      <h3 className="font-display text-base font-semibold text-[#F4F5F8] mb-2">
                        {c.title}
                      </h3>
                      <p className="font-sans text-xs text-[#A1A8B8] leading-relaxed">
                        {c.description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* GOALS (Optional reusable section) */}
            {cs?.goals && cs.goals.items.length > 0 && (
              <section id="goals" className="scroll-mt-32 border-b border-[#222428] pb-16">
                <div
                  className="font-telemetry text-xs uppercase tracking-[0.14em] mb-3"
                  style={{ color: accent }}
                >
                  {codeFor('goals')} // ENGINEERING GOALS
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F4F5F8] mb-6 leading-[1.1]">
                  {cs.goals.headline || 'Design Objectives & Targets'}
                </h2>
                <div className="space-y-3">
                  {cs.goals.items.map((goal, idx) => (
                    <div
                      key={idx}
                      className="p-4 border border-[#222428] bg-[#0E1015] flex items-start gap-3 font-sans text-sm text-[#e2e2e5]"
                    >
                      <span className="font-telemetry font-bold" style={{ color: accent }}>
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span className="leading-[1.6]">{goal}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* SYSTEM ARCHITECTURE */}
            {cs?.architecture && (
              <section id="architecture" className="scroll-mt-32 border-b border-[#222428] pb-16">
                <div
                  className="font-telemetry text-xs uppercase tracking-[0.14em] mb-3"
                  style={{ color: accent }}
                >
                  {codeFor('architecture')} // SYSTEM ARCHITECTURE
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F4F5F8] mb-6 leading-[1.1]">
                  {cs.architecture.headline}
                </h2>
                <p className="font-sans text-base md:text-[18px] text-[#A1A8B8] leading-[1.68] mb-8 font-normal">
                  {cs.architecture.description}
                </p>

                {cs.architecture.pipeline && cs.architecture.pipeline.length > 0 && (
                  <div className="space-y-3 mb-10">
                    <div className="font-telemetry text-[11px] text-[#858999] uppercase tracking-widest mb-2">
                      DETERMINISTIC PIPELINE STAGES
                    </div>
                    {cs.architecture.pipeline.map((p, idx) => (
                      <div
                        key={idx}
                        className="p-4 border border-[#222428] bg-[#0E1015] flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-mono text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="px-2 py-0.5 bg-[#07080B] border border-[#222428] font-bold"
                            style={{ color: accent }}
                          >
                            {p.step}
                          </span>
                          <span className="font-bold text-[#F4F5F8]">{p.label}</span>
                        </div>
                        <span className="text-[#A1A8B8] sm:text-right font-sans text-xs max-w-md">
                          {p.description}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {cs.architecture.specifications && cs.architecture.specifications.length > 0 && (
                  <div>
                    <div className="font-telemetry text-[11px] text-[#858999] uppercase tracking-widest mb-3">
                      SYSTEM SPECIFICATIONS
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 font-mono text-xs">
                      {cs.architecture.specifications.map((s, idx) => (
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
              </section>
            )}

            {/* LIVE SIMULATION / PREVIEW TESTBED */}
            {(hasSimulation ||
              project.heroImage ||
              project.thumbnailImage ||
              project.systemPipeline?.length) && (
              <section id="simulation" className="scroll-mt-32 border-b border-[#222428] pb-16">
                <div
                  className="font-telemetry text-xs uppercase tracking-[0.14em] mb-3 flex items-center gap-2"
                  style={{ color: accent }}
                >
                  <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {codeFor('simulation')} //{' '}
                    {hasSimulation ? 'INTERACTIVE SYSTEM SIMULATOR' : 'SYSTEM PREVIEW'}
                  </span>
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F4F5F8] mb-6 leading-[1.1]">
                  {hasSimulation ? 'Live State Progression Testbed' : 'Architecture & Media Preview'}
                </h2>
                <p className="font-sans text-sm md:text-base text-[#A1A8B8] mb-6 leading-[1.68]">
                  {hasSimulation
                    ? `Step through each operational state of the ${project.title} pipeline to inspect state machines, signal flows, and telemetry outputs.`
                    : `Visual architecture overview for ${project.title}.`}
                </p>

                <div
                  className="relative min-h-[480px] md:min-h-[560px] border bg-[#07080B]"
                  style={{ borderColor: `${accent}44` }}
                >
                  <ProjectVisualizationRenderer
                    project={project}
                    activeStateIndex={activeSimulationState}
                    onStateChange={setActiveSimulationState}
                    isReducedMotion={isReducedMotion}
                  />
                </div>
              </section>
            )}

            {/* TECHNICAL APPROACH */}
            {cs?.technicalApproach && cs.technicalApproach.points.length > 0 && (
              <section id="approach" className="scroll-mt-32 border-b border-[#222428] pb-16">
                <div
                  className="font-telemetry text-xs uppercase tracking-[0.14em] mb-3"
                  style={{ color: accent }}
                >
                  {codeFor('approach')} // TECHNICAL APPROACH
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F4F5F8] mb-6 leading-[1.1]">
                  {cs.technicalApproach.headline}
                </h2>
                <div className="space-y-5">
                  {cs.technicalApproach.points.map((p, idx) => (
                    <div key={idx} className="p-6 border border-[#222428] bg-[#0E1015]">
                      <h3 className="font-display text-lg font-semibold text-[#F4F5F8] mb-2">
                        {p.title}
                      </h3>
                      <p className="font-sans text-sm text-[#A1A8B8] leading-[1.65]">
                        {p.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* IMPLEMENTATION */}
            {cs?.implementation &&
              (cs.implementation.modules.length > 0 || cs.implementation.codeSnippet) && (
                <section
                  id="implementation"
                  className="scroll-mt-32 border-b border-[#222428] pb-16"
                >
                  <div
                    className="font-telemetry text-xs uppercase tracking-[0.14em] mb-3"
                    style={{ color: accent }}
                  >
                    {codeFor('implementation')} // IMPLEMENTATION
                  </div>
                  <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F4F5F8] mb-6 leading-[1.1]">
                    {cs.implementation.headline}
                  </h2>

                  {cs.implementation.modules.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                      {cs.implementation.modules.map((m, idx) => (
                        <div key={idx} className="p-5 border border-[#222428] bg-[#0E1015]">
                          <div className="flex justify-between items-center mb-2 gap-2">
                            <span className="font-display text-sm font-semibold text-[#F4F5F8]">
                              {m.name}
                            </span>
                            <span className="chip text-[9px]">{m.technology}</span>
                          </div>
                          <p className="font-sans text-xs text-[#A1A8B8] leading-[1.6]">
                            {m.details}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {cs.implementation.codeSnippet && (
                    <div className="border border-[#222428] bg-[#07080B] p-4 font-mono text-xs">
                      <div className="flex justify-between items-center pb-3 border-b border-[#222428] text-[#A1A8B8] text-[11px] mb-3">
                        <span style={{ color: accent }}>
                          // {cs.implementation.codeSnippet.filename}
                        </span>
                        <span>{cs.implementation.codeSnippet.language.toUpperCase()}</span>
                      </div>
                      <pre className="text-[#e2e2e5] overflow-x-auto text-[11px] leading-relaxed py-2">
                        <code>{cs.implementation.codeSnippet.code}</code>
                      </pre>
                    </div>
                  )}
                </section>
              )}

            {/* KEY FEATURES (Optional reusable section) */}
            {cs?.keyFeatures && cs.keyFeatures.items.length > 0 && (
              <section id="features" className="scroll-mt-32 border-b border-[#222428] pb-16">
                <div
                  className="font-telemetry text-xs uppercase tracking-[0.14em] mb-3"
                  style={{ color: accent }}
                >
                  {codeFor('features')} // KEY CAPABILITIES
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F4F5F8] mb-6 leading-[1.1]">
                  {cs.keyFeatures.headline || 'Key System Features'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {cs.keyFeatures.items.map((item, idx) => (
                    <div key={idx} className="p-5 border border-[#222428] bg-[#0E1015]">
                      <h3 className="font-display text-base font-semibold text-[#F4F5F8] mb-2">
                        {item.title}
                      </h3>
                      <p className="font-sans text-xs text-[#A1A8B8] leading-[1.6]">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* ENGINEERING CHALLENGES */}
            {cs?.challenges && cs.challenges.items.length > 0 && (
              <section id="challenges" className="scroll-mt-32 border-b border-[#222428] pb-16">
                <div
                  className="font-telemetry text-xs uppercase tracking-[0.14em] mb-3"
                  style={{ color: accent }}
                >
                  {codeFor('challenges')} // ENGINEERING CHALLENGES
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F4F5F8] mb-6 leading-[1.1]">
                  {cs.challenges.headline}
                </h2>

                <div className="space-y-5">
                  {cs.challenges.items.map((ch, idx) => (
                    <div key={idx} className="p-6 border border-[#222428] bg-[#0E1015]">
                      <h3 className="font-display text-base font-semibold text-[#F4F5F8] mb-3">
                        CHALLENGE {String(idx + 1).padStart(2, '0')}: {ch.title}
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div className="p-3.5 bg-[#07080B] border border-[#222428]">
                          <div className="font-telemetry text-[10px] text-[#F87171] uppercase font-bold mb-1">
                            SYSTEM IMPACT
                          </div>
                          <p className="font-sans text-[#A1A8B8] leading-[1.6]">{ch.impact}</p>
                        </div>
                        <div className="p-3.5 bg-[#07080B] border border-[#222428]">
                          <div className="font-telemetry text-[10px] text-[#34D399] uppercase font-bold mb-1">
                            ENGINEERED RESOLUTION
                          </div>
                          <p className="font-sans text-[#A1A8B8] leading-[1.6]">{ch.solution}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* RESULTS & OUTCOMES (Optional reusable section) */}
            {cs?.results && (cs.results.metrics?.length || cs.results.outcomes?.length) && (
              <section id="results" className="scroll-mt-32 border-b border-[#222428] pb-16">
                <div
                  className="font-telemetry text-xs uppercase tracking-[0.14em] mb-3"
                  style={{ color: accent }}
                >
                  {codeFor('results')} // RESULTS &amp; OUTCOMES
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F4F5F8] mb-6 leading-[1.1]">
                  {cs.results.headline || 'Measured Outcomes'}
                </h2>
                {cs.results.metrics && cs.results.metrics.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mb-6 font-mono">
                    {cs.results.metrics.map((m, idx) => (
                      <div key={idx} className="p-4 border border-[#222428] bg-[#0E1015]">
                        <div className="text-[10px] text-[#A1A8B8] uppercase">{m.label}</div>
                        <div className="text-xl font-bold mt-1" style={{ color: accent }}>
                          {m.value}
                        </div>
                        {m.note && <div className="text-[10px] text-[#858999] mt-1">{m.note}</div>}
                      </div>
                    ))}
                  </div>
                )}
                {cs.results.outcomes && cs.results.outcomes.length > 0 && (
                  <div className="space-y-3">
                    {cs.results.outcomes.map((outcome, idx) => (
                      <div
                        key={idx}
                        className="p-4 border border-[#222428] bg-[#0E1015] flex items-start gap-3 font-sans text-sm text-[#e2e2e5]"
                      >
                        <CheckCircle
                          className="w-4 h-4 shrink-0 mt-0.5"
                          style={{ color: accent }}
                          aria-hidden="true"
                        />
                        <span className="leading-[1.6]">{outcome}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* LIMITATIONS */}
            {cs?.limitations && cs.limitations.length > 0 && (
              <section id="limitations" className="scroll-mt-32 border-b border-[#222428] pb-16">
                <div
                  className="font-telemetry text-xs uppercase tracking-[0.14em] mb-3"
                  style={{ color: accent }}
                >
                  {codeFor('limitations')} // SYSTEM LIMITATIONS
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F4F5F8] mb-6 leading-[1.1]">
                  Honest Engineering Boundaries
                </h2>
                <div className="space-y-3">
                  {cs.limitations.map((lim, idx) => (
                    <div
                      key={idx}
                      className="p-4 border border-[#222428] bg-[#0E1015] flex items-start gap-3 font-sans text-xs text-[#A1A8B8]"
                    >
                      <span className="font-telemetry text-[#F87171] font-bold">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span className="leading-[1.6]">{lim}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* FUTURE DIRECTIONS */}
            {cs?.futureImprovements && cs.futureImprovements.length > 0 && (
              <section id="future" className="scroll-mt-32 border-b border-[#222428] pb-16">
                <div
                  className="font-telemetry text-xs uppercase tracking-[0.14em] mb-3"
                  style={{ color: accent }}
                >
                  {codeFor('future')} // FUTURE DIRECTIONS
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F4F5F8] mb-6 leading-[1.1]">
                  Architectural Roadmap
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {cs.futureImprovements.map((dir, idx) => (
                    <div key={idx} className="p-4 border border-[#222428] bg-[#0E1015]">
                      <div
                        className="font-telemetry text-[10px] mb-2 font-bold tracking-wider"
                        style={{ color: accent }}
                      >
                        ROADMAP {String(idx + 1).padStart(2, '0')}
                      </div>
                      <p className="font-sans text-xs text-[#A1A8B8] leading-[1.6]">{dir}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* KEY LEARNINGS */}
            {cs?.keyLearnings && cs.keyLearnings.length > 0 && (
              <section id="learnings" className="scroll-mt-32 pb-8">
                <div
                  className="font-telemetry text-xs uppercase tracking-[0.14em] mb-3"
                  style={{ color: accent }}
                >
                  {codeFor('learnings')} // KEY LEARNINGS
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F4F5F8] mb-6 leading-[1.1]">
                  Core Takeaways &amp; Systems Insights
                </h2>
                <div className="space-y-4">
                  {cs.keyLearnings.map((lrn, idx) => (
                    <div
                      key={idx}
                      className="p-5 border border-[#222428] bg-[#0E1015] flex items-start gap-4 font-sans text-sm text-[#e2e2e5]"
                    >
                      <CheckCircle
                        className="w-4 h-4 shrink-0 mt-0.5"
                        style={{ color: accent }}
                        aria-hidden="true"
                      />
                      <p className="leading-[1.6]">{lrn}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 3-Way Project Pagination */}
            <CaseStudyPagination
              currentProject={project}
              prevProject={prevProject}
              nextProject={nextProject}
              onNavigate={onNavigate}
            />
          </article>
        </div>
      </main>
    </div>
  );
};
