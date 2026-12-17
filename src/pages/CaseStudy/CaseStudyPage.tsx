import React, { useEffect, useState, useRef, useMemo } from 'react';
import { getNextProject, getProjectBySlug } from '../../data/projects';
import { ProjectVisualizationRenderer } from '../../components/Projects/visualizationRegistry';
import { ArrowLeft, ArrowRight, Cpu, CheckCircle, ExternalLink, Github } from 'lucide-react';
import { getScrollBehavior, useReducedMotion } from '../../hooks/useReducedMotion';

interface CaseStudyPageProps {
  slug: string;
  onNavigate: (route: string) => void;
}

export const CaseStudyPage: React.FC<CaseStudyPageProps> = ({ slug, onNavigate }) => {
  const project = getProjectBySlug(slug);
  const nextProject = getNextProject(slug);
  const isReducedMotion = useReducedMotion();

  const [activeSimulationState, setActiveSimulationState] = useState(1);
  const [activeSection, setActiveSection] = useState<string>('overview');

  const isClickingRef = useRef<boolean>(false);
  const clickTimeoutRef = useRef<number | null>(null);

  const sections = useMemo(() => {
    if (!project) return [];
    const cs = project.caseStudy;
    const list: { id: string; label: string }[] = [];

    if (cs?.overview || project.fullDescription) {
      list.push({ id: 'overview', label: '01 // OVERVIEW' });
    }
    if (cs?.problem && cs.problem.challenges.length > 0) {
      list.push({ id: 'problem', label: '02 // THE PROBLEM' });
    }
    if (cs?.goals && cs.goals.items.length > 0) {
      list.push({ id: 'goals', label: 'GOALS' });
    }
    if (cs?.architecture) {
      list.push({ id: 'architecture', label: '03 // SYSTEM ARCHITECTURE' });
    }
    if (project.visualization?.id || project.heroImage || project.thumbnailImage || project.systemPipeline?.length) {
      list.push({
        id: 'simulation',
        label: project.visualization?.id && project.simulationStates.length > 0 ? '> LIVE SIMULATION' : '> SYSTEM PREVIEW',
      });
    }
    if (cs?.technicalApproach && cs.technicalApproach.points.length > 0) {
      list.push({ id: 'approach', label: '04 // TECHNICAL APPROACH' });
    }
    if (cs?.implementation && (cs.implementation.modules.length > 0 || cs.implementation.codeSnippet)) {
      list.push({ id: 'implementation', label: '05 // IMPLEMENTATION' });
    }
    if (cs?.keyFeatures && cs.keyFeatures.items.length > 0) {
      list.push({ id: 'features', label: 'KEY FEATURES' });
    }
    if (cs?.challenges && cs.challenges.items.length > 0) {
      list.push({ id: 'challenges', label: '06 // ENGINEERING CHALLENGES' });
    }
    if (cs?.results && (cs.results.metrics?.length || cs.results.outcomes?.length)) {
      list.push({ id: 'results', label: 'RESULTS & OUTCOMES' });
    }
    if (cs?.limitations && cs.limitations.length > 0) {
      list.push({ id: 'limitations', label: '07 // LIMITATIONS' });
    }
    if (cs?.futureImprovements && cs.futureImprovements.length > 0) {
      list.push({ id: 'future', label: '08 // FUTURE DIRECTIONS' });
    }
    if (cs?.keyLearnings && cs.keyLearnings.length > 0) {
      list.push({ id: 'learnings', label: '09 // KEY LEARNINGS' });
    }

    return list;
  }, [project]);

  useEffect(() => {
    setActiveSimulationState(1);
    setActiveSection(sections[0]?.id || 'overview');
  }, [slug, sections]);

  // Active section scroll detection using a stable viewport threshold zone
  useEffect(() => {
    if (sections.length === 0) return;

    const handleScroll = () => {
      if (isClickingRef.current) return;

      const scrollY = window.scrollY || window.pageYOffset;
      const windowHeight = window.innerHeight || document.documentElement.clientHeight;
      const documentHeight = document.documentElement.scrollHeight;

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

    const navOffset = 90;
    const elementPosition = el.getBoundingClientRect().top + window.pageYOffset;
    const offsetPosition = elementPosition - navOffset;

    window.scrollTo({
      top: offsetPosition,
      behavior: getScrollBehavior(isReducedMotion),
    });

    clickTimeoutRef.current = window.setTimeout(() => {
      isClickingRef.current = false;
    }, 800);
  };

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    scrollToSection(id);
    window.history.replaceState(null, '', `#${id}`);
  };

  const handleSelectSection = (id: string) => {
    scrollToSection(id);
    window.history.replaceState(null, '', `#${id}`);
  };

  if (!project) {
    return (
      <main
        id="main-content"
        className="min-h-screen flex flex-col items-center justify-center bg-[#08090A] text-white p-6 font-mono"
      >
        <h1 className="text-2xl font-bold mb-4">CASE STUDY NOT FOUND</h1>
        <p className="text-[#8e909f] mb-8 text-center max-w-md">
          The requested technical documentation (&ldquo;{slug}&rdquo;) could not be found.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="button-outline font-mono text-xs px-6 py-3 uppercase tracking-widest text-[#6C8CFF]"
        >
          RETURN TO HOMEPAGE
        </button>
      </main>
    );
  }

  const cs = project.caseStudy;
  const hasSimulation = Boolean(project.visualization?.id && project.simulationStates.length > 0);

  return (
    <div className="min-h-screen bg-[#08090A] text-[#e2e2e5] pt-24 pb-20">
      {/* Top Breadcrumb & Metadata Header */}
      <header className="border-b border-[#222428] bg-[#0c0e10] py-12 px-6 md:px-16">
        <div className="max-w-[1440px] w-full mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-2 font-mono text-xs text-[#8e909f] hover:text-[#6C8CFF] transition-colors uppercase tracking-widest"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>OVERVIEW / WORK</span>
            </button>

            <div className="flex items-center gap-3 font-mono text-xs text-[#8e909f]">
              <span className="text-[#6C8CFF]">
                SYS.DOC // {project.number || String(project.displayOrder).padStart(2, '0')}
              </span>
              <span className="text-[#858999]" aria-hidden="true">|</span>
              <span className="chip text-[10px]">{project.category}</span>
            </div>
          </div>

          <h1 className="font-display text-4xl md:text-6xl lg:text-7xl font-bold text-white tracking-tighter mb-4 leading-[0.95]">
            {project.title}
          </h1>
          <p className="font-mono text-xs md:text-sm text-[#6C8CFF] font-medium uppercase tracking-widest mb-8">
            {project.subtitle}
          </p>

          {(project.githubUrl || project.liveDemoUrl) && (
            <div className="flex flex-wrap gap-3 mb-8">
              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-mono text-xs px-4 py-2 border border-[#222428] bg-[#08090A] text-[#e2e2e5] hover:border-[#6C8CFF] hover:text-[#6C8CFF] transition-colors uppercase tracking-wider"
                >
                  <Github className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>SOURCE REPOSITORY</span>
                </a>
              )}
              {project.liveDemoUrl && (
                <a
                  href={project.liveDemoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-mono text-xs px-4 py-2 border border-[#222428] bg-[#08090A] text-[#e2e2e5] hover:border-[#6C8CFF] hover:text-[#6C8CFF] transition-colors uppercase tracking-wider"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>LIVE DEPLOYMENT</span>
                </a>
              )}
            </div>
          )}

          {/* Key Spec Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-6 border-t border-[#222428] font-mono text-xs">
            <div>
              <div className="text-[10px] text-[#858999] uppercase">ROLE</div>
              <div className="text-white font-medium mt-1">{project.role || 'Systems Engineer'}</div>
            </div>
            <div>
              <div className="text-[10px] text-[#858999] uppercase">DISCIPLINE</div>
              <div className="text-white font-medium mt-1">{project.category}</div>
            </div>
            <div>
              <div className="text-[10px] text-[#858999] uppercase">YEAR / TIMELINE</div>
              <div className="text-white font-medium mt-1">{project.timeline || project.year}</div>
            </div>
            <div>
              <div className="text-[10px] text-[#858999] uppercase">STATUS</div>
              <div className="text-[#00E676] font-medium mt-1 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00E676]" aria-hidden="true"></span>
                <span>ENGINEERED ARTIFACT</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Case Study Article */}
      <main id="main-content" className="max-w-[1440px] w-full mx-auto px-6 md:px-16 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Table of Contents Sticky Sidebar */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-28 space-y-6 font-mono text-xs text-[#8e909f]">
              <div className="text-[10px] text-[#858999] uppercase tracking-widest border-b border-[#222428] pb-2">
                CASE STUDY INDEX
              </div>
              <nav aria-label="Case study sections" className="space-y-2">
                {sections.map((section) => {
                  const isActive = activeSection === section.id;
                  return (
                    <a
                      key={section.id}
                      href={`#${section.id}`}
                      aria-current={isActive ? 'location' : undefined}
                      onClick={(e) => handleNavClick(e, section.id)}
                      className={`block transition-colors duration-150 ${
                        isActive
                          ? 'text-[#6C8CFF] font-bold'
                          : 'text-[#8e909f] hover:text-[#6C8CFF]'
                      }`}
                    >
                      {section.label}
                    </a>
                  );
                })}
              </nav>

              {project.metricsDisclaimer && (
                <div className="pt-6 border-t border-[#222428]">
                  <div className="text-[10px] text-[#858999] uppercase mb-2">DISCLAIMER</div>
                  <p className="text-[10px] text-[#8e909f] leading-relaxed">
                    {project.metricsDisclaimer}
                  </p>
                </div>
              )}
            </div>
          </aside>

          {/* Narrative Content Column */}
          <div className="lg:col-span-9 space-y-20 font-sans">
            {/* Mobile Case Study Quick Index */}
            {sections.length > 0 && (
              <div className="lg:hidden sticky top-20 z-30 bg-[#08090A]/95 backdrop-blur-md border border-[#222428] p-3 font-mono text-xs mb-8">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] text-[#858999] uppercase tracking-widest shrink-0">
                      INDEX:
                    </span>
                    <span className="text-[#6C8CFF] font-bold truncate">
                      {sections.find((s) => s.id === activeSection)?.label || sections[0].label}
                    </span>
                  </div>
                  <select
                    aria-label="Navigate to case study section"
                    value={activeSection}
                    onChange={(e) => handleSelectSection(e.target.value)}
                    className="bg-[#121416] border border-[#222428] text-[#e2e2e5] text-xs px-2.5 py-1.5 shrink-0"
                  >
                    {sections.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* OVERVIEW */}
            {(cs?.overview || project.fullDescription) && (
              <section id="overview" className="scroll-mt-28 border-b border-[#222428] pb-16">
                <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                  01 // OVERVIEW
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                  Executive Summary &amp; Scope
                </h2>
                <p className="font-sans text-lg md:text-[19px] text-[#e2e2e5] leading-[1.65] mb-6 font-normal">
                  {cs?.overview?.summary || project.fullDescription}
                </p>
                {(cs?.overview?.context || cs?.overview?.scope) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 font-sans text-sm text-[#8e909f]">
                    {cs.overview.context && (
                      <div className="p-6 border border-[#222428] bg-[#121416]">
                        <div className="font-mono text-xs text-white uppercase font-bold mb-2">
                          OPERATIONAL CONTEXT
                        </div>
                        <p className="leading-relaxed">{cs.overview.context}</p>
                      </div>
                    )}
                    {cs.overview.scope && (
                      <div className="p-6 border border-[#222428] bg-[#121416]">
                        <div className="font-mono text-xs text-white uppercase font-bold mb-2">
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
              <section id="problem" className="scroll-mt-28 border-b border-[#222428] pb-16">
                <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                  02 // THE PROBLEM
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                  {cs.problem.headline}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {cs.problem.challenges.map((c, idx) => (
                    <div key={idx} className="p-6 border border-[#222428] bg-[#0c0e10]">
                      <div className="font-mono text-xs text-[#6C8CFF] mb-2 font-bold">
                        ISSUE {String(idx + 1).padStart(2, '0')}
                      </div>
                      <h3 className="font-display text-base font-semibold text-white mb-2">
                        {c.title}
                      </h3>
                      <p className="font-sans text-xs text-[#8e909f] leading-relaxed">
                        {c.description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* GOALS (Optional reusable section) */}
            {cs?.goals && cs.goals.items.length > 0 && (
              <section id="goals" className="scroll-mt-28 border-b border-[#222428] pb-16">
                <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                  ENGINEERING GOALS
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                  {cs.goals.headline || 'Design Objectives & Targets'}
                </h2>
                <div className="space-y-3">
                  {cs.goals.items.map((goal, idx) => (
                    <div
                      key={idx}
                      className="p-4 border border-[#222428] bg-[#0c0e10] flex items-start gap-3 font-sans text-sm text-[#e2e2e5]"
                    >
                      <span className="font-mono text-[#6C8CFF] font-bold">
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
              <section id="architecture" className="scroll-mt-28 border-b border-[#222428] pb-16">
                <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                  03 // SYSTEM ARCHITECTURE
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                  {cs.architecture.headline}
                </h2>
                <p className="font-sans text-base md:text-[18px] text-[#8e909f] leading-[1.65] mb-8 font-normal">
                  {cs.architecture.description}
                </p>

                {cs.architecture.pipeline && cs.architecture.pipeline.length > 0 && (
                  <div className="space-y-3 mb-10">
                    <div className="font-mono text-xs text-[#858999] uppercase mb-2">
                      DETERMINISTIC PIPELINE STAGES
                    </div>
                    {cs.architecture.pipeline.map((p, idx) => (
                      <div
                        key={idx}
                        className="p-4 border border-[#222428] bg-[#121416] flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-mono text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <span className="px-2 py-0.5 bg-[#08090A] border border-[#222428] text-[#6C8CFF] font-bold">
                            {p.step}
                          </span>
                          <span className="font-bold text-white">{p.label}</span>
                        </div>
                        <span className="text-[#8e909f] sm:text-right font-sans text-xs max-w-md">
                          {p.description}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {cs.architecture.specifications && cs.architecture.specifications.length > 0 && (
                  <div>
                    <div className="font-mono text-xs text-[#858999] uppercase mb-3">
                      SYSTEM SPECIFICATIONS
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 font-mono text-xs">
                      {cs.architecture.specifications.map((s, idx) => (
                        <div key={idx} className="p-3 border border-[#222428] bg-[#0c0e10]">
                          <div className="text-[10px] text-[#8e909f] uppercase">{s.label}</div>
                          <div className="text-white font-medium mt-1">{s.value}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* LIVE SIMULATION / PREVIEW TESTBED */}
            {(hasSimulation || project.heroImage || project.thumbnailImage || project.systemPipeline?.length) && (
              <section id="simulation" className="scroll-mt-28 border-b border-[#222428] pb-16">
                <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3 flex items-center gap-2">
                  <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{hasSimulation ? 'INTERACTIVE SYSTEM SIMULATOR' : 'SYSTEM PREVIEW'}</span>
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                  {hasSimulation ? 'Live State Progression Testbed' : 'Architecture & Media Preview'}
                </h2>
                <p className="font-sans text-sm md:text-base text-[#8e909f] mb-6 leading-[1.65]">
                  {hasSimulation
                    ? `Step through each operational state of the ${project.title} pipeline to inspect state machines, signal flows, and telemetry outputs.`
                    : `Visual architecture overview for ${project.title}.`}
                </p>

                <div className="min-h-[480px] md:min-h-[560px] border border-[#222428]">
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
              <section id="approach" className="scroll-mt-28 border-b border-[#222428] pb-16">
                <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                  04 // TECHNICAL APPROACH
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                  {cs.technicalApproach.headline}
                </h2>
                <div className="space-y-6">
                  {cs.technicalApproach.points.map((p, idx) => (
                    <div key={idx} className="p-6 border border-[#222428] bg-[#121416]">
                      <h3 className="font-display text-lg font-semibold text-white mb-2">
                        {p.title}
                      </h3>
                      <p className="font-sans text-sm text-[#8e909f] leading-[1.6]">
                        {p.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* IMPLEMENTATION */}
            {cs?.implementation && (cs.implementation.modules.length > 0 || cs.implementation.codeSnippet) && (
              <section id="implementation" className="scroll-mt-28 border-b border-[#222428] pb-16">
                <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                  05 // IMPLEMENTATION
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                  {cs.implementation.headline}
                </h2>

                {cs.implementation.modules.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                    {cs.implementation.modules.map((m, idx) => (
                      <div key={idx} className="p-4 border border-[#222428] bg-[#0c0e10]">
                        <div className="flex justify-between items-center mb-2 gap-2">
                          <span className="font-display text-sm font-semibold text-white">
                            {m.name}
                          </span>
                          <span className="chip text-[9px]">{m.technology}</span>
                        </div>
                        <p className="font-sans text-xs text-[#8e909f] leading-[1.6]">
                          {m.details}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {cs.implementation.codeSnippet && (
                  <div className="border border-[#222428] bg-[#08090A] p-4 font-mono text-xs">
                    <div className="flex justify-between items-center pb-3 border-b border-[#1a1c1e] text-[#8e909f] text-[11px] mb-3">
                      <span className="text-[#6C8CFF]">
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
              <section id="features" className="scroll-mt-28 border-b border-[#222428] pb-16">
                <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                  KEY CAPABILITIES
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                  {cs.keyFeatures.headline || 'Key System Features'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {cs.keyFeatures.items.map((item, idx) => (
                    <div key={idx} className="p-5 border border-[#222428] bg-[#121416]">
                      <h3 className="font-display text-base font-semibold text-white mb-2">
                        {item.title}
                      </h3>
                      <p className="font-sans text-xs text-[#8e909f] leading-[1.6]">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* ENGINEERING CHALLENGES */}
            {cs?.challenges && cs.challenges.items.length > 0 && (
              <section id="challenges" className="scroll-mt-28 border-b border-[#222428] pb-16">
                <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                  06 // ENGINEERING CHALLENGES
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                  {cs.challenges.headline}
                </h2>

                <div className="space-y-6">
                  {cs.challenges.items.map((ch, idx) => (
                    <div key={idx} className="p-6 border border-[#222428] bg-[#121416]">
                      <h3 className="font-display text-base font-semibold text-white mb-3">
                        CHALLENGE {String(idx + 1).padStart(2, '0')}: {ch.title}
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div className="p-3 bg-[#08090A] border border-[#222428]">
                          <div className="font-mono text-[10px] text-[#F44336] uppercase font-bold mb-1">
                            SYSTEM IMPACT
                          </div>
                          <p className="font-sans text-[#8e909f] leading-[1.6]">{ch.impact}</p>
                        </div>
                        <div className="p-3 bg-[#08090A] border border-[#222428]">
                          <div className="font-mono text-[10px] text-[#00E676] uppercase font-bold mb-1">
                            ENGINEERED RESOLUTION
                          </div>
                          <p className="font-sans text-[#8e909f] leading-[1.6]">{ch.solution}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* RESULTS & OUTCOMES (Optional reusable section) */}
            {cs?.results && (cs.results.metrics?.length || cs.results.outcomes?.length) && (
              <section id="results" className="scroll-mt-28 border-b border-[#222428] pb-16">
                <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                  RESULTS &amp; OUTCOMES
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                  {cs.results.headline || 'Measured Outcomes'}
                </h2>
                {cs.results.metrics && cs.results.metrics.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mb-6 font-mono">
                    {cs.results.metrics.map((m, idx) => (
                      <div key={idx} className="p-4 border border-[#222428] bg-[#121416]">
                        <div className="text-[10px] text-[#8e909f] uppercase">{m.label}</div>
                        <div className="text-xl text-[#00E676] font-bold mt-1">{m.value}</div>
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
                        className="p-4 border border-[#222428] bg-[#0c0e10] flex items-start gap-3 font-sans text-sm text-[#e2e2e5]"
                      >
                        <CheckCircle className="w-4 h-4 text-[#00E676] shrink-0 mt-0.5" aria-hidden="true" />
                        <span className="leading-[1.6]">{outcome}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* LIMITATIONS */}
            {cs?.limitations && cs.limitations.length > 0 && (
              <section id="limitations" className="scroll-mt-28 border-b border-[#222428] pb-16">
                <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                  07 // SYSTEM LIMITATIONS
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                  Honest Engineering Boundaries
                </h2>
                <div className="space-y-3">
                  {cs.limitations.map((lim, idx) => (
                    <div
                      key={idx}
                      className="p-4 border border-[#222428] bg-[#0c0e10] flex items-start gap-3 font-sans text-xs text-[#8e909f]"
                    >
                      <span className="font-mono text-[#F44336] font-bold">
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
              <section id="future" className="scroll-mt-28 border-b border-[#222428] pb-16">
                <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                  08 // FUTURE DIRECTIONS
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                  Architectural Roadmap
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {cs.futureImprovements.map((dir, idx) => (
                    <div key={idx} className="p-4 border border-[#222428] bg-[#121416]">
                      <div className="font-mono text-[10px] text-[#6C8CFF] mb-2 font-bold">
                        ROADMAP {String(idx + 1).padStart(2, '0')}
                      </div>
                      <p className="font-sans text-xs text-[#8e909f] leading-[1.6]">{dir}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* KEY LEARNINGS */}
            {cs?.keyLearnings && cs.keyLearnings.length > 0 && (
              <section id="learnings" className="scroll-mt-28 pb-16">
                <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                  09 // KEY LEARNINGS
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                  Core Takeaways &amp; Systems Insights
                </h2>
                <div className="space-y-4">
                  {cs.keyLearnings.map((lrn, idx) => (
                    <div
                      key={idx}
                      className="p-5 border border-[#222428] bg-[#0c0e10] flex items-start gap-4 font-sans text-sm text-[#e2e2e5]"
                    >
                      <CheckCircle className="w-4 h-4 text-[#6C8CFF] shrink-0 mt-0.5" aria-hidden="true" />
                      <p className="leading-[1.6]">{lrn}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Next Project Footer Link */}
            <div className="pt-12 border-t border-[#222428] flex flex-col sm:flex-row justify-between items-center gap-6">
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="button-outline font-mono text-xs px-6 py-4 uppercase tracking-widest text-[#8e909f] hover:text-white"
              >
                ← BACK TO OVERVIEW
              </button>

              {nextProject && nextProject.slug !== project.slug && (
                <button
                  type="button"
                  onClick={() => onNavigate(`/projects/${nextProject.slug}`)}
                  className="p-4 border border-[#222428] bg-[#121416] hover:border-[#6C8CFF] transition-colors flex items-center gap-4 text-left group"
                >
                  <div>
                    <div className="font-mono text-[10px] text-[#8e909f] uppercase">
                      NEXT CASE STUDY
                    </div>
                    <div className="font-display text-sm font-bold text-white group-hover:text-[#6C8CFF]">
                      {nextProject.title}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#6C8CFF] group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
