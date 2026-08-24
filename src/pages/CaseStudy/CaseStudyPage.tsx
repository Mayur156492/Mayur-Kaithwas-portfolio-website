import React, { useEffect, useState, useRef } from 'react';
import { CASE_STUDIES, PROJECTS } from '../../data/projectsData';
import { CityFlowVisualization } from '../../components/Projects/CityFlowVisualization';
import { OptiTriageVisualization } from '../../components/Projects/OptiTriageVisualization';
import { SmartClassroomVisualization } from '../../components/Projects/SmartClassroomVisualization';
import { ArrowLeft, ArrowRight, Layers, Cpu, ShieldAlert, CheckCircle, Code, GitCommit, FileText } from 'lucide-react';

interface CaseStudyPageProps {
  slug: string;
  onNavigate: (route: string) => void;
}

const CASE_STUDY_SECTIONS = [
  { id: 'overview', label: '01 // OVERVIEW' },
  { id: 'problem', label: '02 // THE PROBLEM' },
  { id: 'architecture', label: '03 // SYSTEM ARCHITECTURE' },
  { id: 'simulation', label: '> LIVE SIMULATION' },
  { id: 'approach', label: '04 // TECHNICAL APPROACH' },
  { id: 'implementation', label: '05 // IMPLEMENTATION' },
  { id: 'challenges', label: '06 // ENGINEERING CHALLENGES' },
  { id: 'limitations', label: '07 // LIMITATIONS' },
  { id: 'future', label: '08 // FUTURE DIRECTIONS' },
  { id: 'learnings', label: '09 // KEY LEARNINGS' },
];

export const CaseStudyPage: React.FC<CaseStudyPageProps> = ({ slug, onNavigate }) => {
  const caseStudy = CASE_STUDIES[slug];
  const projectMeta = PROJECTS.find((p) => p.slug === slug);
  const [activeSimulationState, setActiveSimulationState] = useState(1);
  const [activeSection, setActiveSection] = useState<string>('overview');

  const isClickingRef = useRef<boolean>(false);
  const clickTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setActiveSection('overview');
  }, [slug]);

  // Active section scroll detection using a stable viewport threshold zone
  useEffect(() => {
    const handleScroll = () => {
      if (isClickingRef.current) return;

      const scrollY = window.scrollY || window.pageYOffset;
      const windowHeight = window.innerHeight || document.documentElement.clientHeight;
      const documentHeight = document.documentElement.scrollHeight;

      // Bottom of page detection
      if (scrollY + windowHeight >= documentHeight - 60) {
        setActiveSection('learnings');
        return;
      }

      // Top of page detection
      if (scrollY < 120) {
        setActiveSection('overview');
        return;
      }

      // Stable detection zone: 180px from top (accounts for fixed top bar + comfortable focus zone)
      const threshold = 180;
      let matchedSection = 'overview';

      for (let i = 0; i < CASE_STUDY_SECTIONS.length; i++) {
        const id = CASE_STUDY_SECTIONS[i].id;
        const el = document.getElementById(id);
        if (!el) continue;

        const rect = el.getBoundingClientRect();
        // Section is active if its top has reached or passed the threshold line,
        // and its bottom is still below the threshold line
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
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        handleScroll();
        rafId = null;
      });
    };

    window.addEventListener('scroll', onScrollThrottled, { passive: true });
    window.addEventListener('resize', onScrollThrottled, { passive: true });

    // Initial check
    handleScroll();

    return () => {
      window.removeEventListener('scroll', onScrollThrottled);
      window.removeEventListener('resize', onScrollThrottled);
      if (rafId) cancelAnimationFrame(rafId);
      if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);
    };
  }, [slug]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;

    setActiveSection(id);
    isClickingRef.current = true;

    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
    }

    const navOffset = 90; // accounts for top navigation bar
    const elementPosition = el.getBoundingClientRect().top + window.pageYOffset;
    const offsetPosition = elementPosition - navOffset;

    window.scrollTo({
      top: offsetPosition,
      behavior: 'smooth',
    });

    clickTimeoutRef.current = window.setTimeout(() => {
      isClickingRef.current = false;
    }, 800);
  };

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    scrollToSection(id);
    window.history.pushState(null, '', `#${id}`);
  };

  const handleSelectSection = (id: string) => {
    scrollToSection(id);
    window.history.pushState(null, '', `#${id}`);
  };

  if (!caseStudy || !projectMeta) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#08090A] text-white p-6 font-mono">
        <h2 className="text-2xl font-bold mb-4">CASE STUDY NOT FOUND</h2>
        <p className="text-[#8e909f] mb-8">The requested technical documentation could not be loaded.</p>
        <button
          onClick={() => onNavigate('/')}
          className="button-outline font-mono text-xs px-6 py-3 uppercase tracking-widest text-[#6C8CFF]"
        >
          RETURN TO HOMEPAGE
        </button>
      </div>
    );
  }

  // Find next project for sequential navigation
  const projectIndex = PROJECTS.findIndex((p) => p.slug === slug);
  const nextProject = PROJECTS[(projectIndex + 1) % PROJECTS.length];

  return (
    <div className="min-h-screen bg-[#08090A] text-[#e2e2e5] pt-24 pb-20">
      {/* Top Breadcrumb & Metadata Header */}
      <header className="border-b border-[#222428] bg-[#0c0e10] py-12 px-6 md:px-16">
        <div className="max-w-[1440px] w-full mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <button
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-2 font-mono text-xs text-[#8e909f] hover:text-[#6C8CFF] transition-colors uppercase tracking-widest"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>OVERVIEW / WORK</span>
            </button>

            <div className="flex items-center gap-3 font-mono text-xs text-[#8e909f]">
              <span className="text-[#6C8CFF]">SYS.DOC // 0{caseStudy.number}</span>
              <span className="text-[#444653]">|</span>
              <span className="chip text-[10px]">{caseStudy.category}</span>
            </div>
          </div>

          <h1 className="font-display text-4xl md:text-6xl lg:text-7xl font-bold text-white tracking-tighter mb-4 leading-[0.95]">
            {caseStudy.title}
          </h1>
          <p className="font-mono text-xs md:text-sm text-[#6C8CFF] font-medium uppercase tracking-widest mb-8">
            {caseStudy.subtitle}
          </p>

          {/* Key Spec Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-6 border-t border-[#222428] font-mono text-xs">
            <div>
              <div className="text-[10px] text-[#444653] uppercase">ROLE</div>
              <div className="text-white font-medium mt-1">{caseStudy.role}</div>
            </div>
            <div>
              <div className="text-[10px] text-[#444653] uppercase">DISCIPLINE</div>
              <div className="text-white font-medium mt-1">{projectMeta.category}</div>
            </div>
            <div>
              <div className="text-[10px] text-[#444653] uppercase">RUNTIME TARGET</div>
              <div className="text-white font-medium mt-1">
                {slug === 'cityflow-command'
                  ? 'Server / GIS Engine'
                  : slug === 'optitriage'
                  ? 'Browser WebAssembly / Edge'
                  : 'ESP32 Firmware / C++'}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#444653] uppercase">STATUS</div>
              <div className="text-[#00E676] font-medium mt-1 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00E676]"></span>
                <span>ENGINEERED ARTIFACT</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Case Study Article */}
      <main className="max-w-[1440px] w-full mx-auto px-6 md:px-16 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Table of Contents Sticky Sidebar */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-28 space-y-6 font-mono text-xs text-[#8e909f]">
              <div className="text-[10px] text-[#444653] uppercase tracking-widest border-b border-[#222428] pb-2">
                CASE STUDY INDEX
              </div>
              <nav className="space-y-2">
                {CASE_STUDY_SECTIONS.map((section) => {
                  const isActive = activeSection === section.id;
                  return (
                    <a
                      key={section.id}
                      href={`#${section.id}`}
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

              <div className="pt-6 border-t border-[#222428]">
                <div className="text-[10px] text-[#444653] uppercase mb-2">DISCLAIMER</div>
                <p className="text-[10px] text-[#8e909f] leading-relaxed">
                  {projectMeta.metricsDisclaimer}
                </p>
              </div>
            </div>
          </aside>

          {/* Narrative Content Column */}
          <div className="lg:col-span-9 space-y-20 font-sans">
            {/* Mobile Case Study Quick Index */}
            <div className="lg:hidden sticky top-20 z-30 bg-[#08090A]/95 backdrop-blur-md border border-[#222428] p-3 font-mono text-xs mb-8">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[10px] text-[#444653] uppercase tracking-widest shrink-0">INDEX:</span>
                  <span className="text-[#6C8CFF] font-bold truncate">
                    {CASE_STUDY_SECTIONS.find((s) => s.id === activeSection)?.label || '01 // OVERVIEW'}
                  </span>
                </div>
                <select
                  aria-label="Navigate to section"
                  value={activeSection}
                  onChange={(e) => handleSelectSection(e.target.value)}
                  className="bg-[#121416] border border-[#222428] text-[#e2e2e5] text-xs px-2.5 py-1.5 focus:outline-none focus:border-[#6C8CFF] shrink-0"
                >
                  {CASE_STUDY_SECTIONS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 01 — OVERVIEW */}
            <section id="overview" className="border-b border-[#222428] pb-16">
              <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                01 // OVERVIEW
              </div>
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                Executive Summary &amp; Scope
              </h2>
              <p className="font-sans text-lg md:text-[19px] text-[#e2e2e5] leading-[1.65] mb-6 font-normal">
                {caseStudy.overview.summary}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 font-sans text-sm text-[#8e909f]">
                <div className="p-6 border border-[#222428] bg-[#121416]">
                  <div className="font-mono text-xs text-white uppercase font-bold mb-2">
                    OPERATIONAL CONTEXT
                  </div>
                  <p className="leading-relaxed">{caseStudy.overview.context}</p>
                </div>
                <div className="p-6 border border-[#222428] bg-[#121416]">
                  <div className="font-mono text-xs text-white uppercase font-bold mb-2">
                    ENGINEERING SCOPE
                  </div>
                  <p className="leading-relaxed">{caseStudy.overview.scope}</p>
                </div>
              </div>
            </section>

            {/* 02 — THE PROBLEM */}
            <section id="problem" className="border-b border-[#222428] pb-16">
              <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                02 // THE PROBLEM
              </div>
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                {caseStudy.theProblem.headline}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {caseStudy.theProblem.challenges.map((c, idx) => (
                  <div key={idx} className="p-6 border border-[#222428] bg-[#0c0e10]">
                    <div className="font-mono text-xs text-[#6C8CFF] mb-2 font-bold">
                      ISSUE 0{idx + 1}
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

            {/* 03 — SYSTEM ARCHITECTURE */}
            <section id="architecture" className="border-b border-[#222428] pb-16">
              <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                03 // SYSTEM ARCHITECTURE
              </div>
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                {caseStudy.systemArchitecture.headline}
              </h2>
              <p className="font-sans text-base md:text-[18px] text-[#8e909f] leading-[1.65] mb-8 font-normal">
                {caseStudy.systemArchitecture.description}
              </p>

              {/* Step Pipeline Flow */}
              <div className="space-y-3 mb-10">
                <div className="font-mono text-xs text-[#444653] uppercase mb-2">
                  DETERMINISTIC PIPELINE STAGES
                </div>
                {caseStudy.systemArchitecture.pipeline.map((p, idx) => (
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

              {/* Technical Specifications */}
              <div>
                <div className="font-mono text-xs text-[#444653] uppercase mb-3">
                  SYSTEM SPECIFICATIONS
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 font-mono text-xs">
                  {caseStudy.systemArchitecture.specifications.map((s, idx) => (
                    <div key={idx} className="p-3 border border-[#222428] bg-[#0c0e10]">
                      <div className="text-[10px] text-[#8e909f] uppercase">{s.label}</div>
                      <div className="text-white font-medium mt-1">{s.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* LIVE SIMULATION TESTBED */}
            <section id="simulation" className="border-b border-[#222428] pb-16">
              <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3 flex items-center gap-2">
                <Cpu className="w-3.5 h-3.5" />
                <span>INTERACTIVE SYSTEM SIMULATOR</span>
              </div>
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                Live State Progression Testbed
              </h2>
              <p className="font-sans text-sm md:text-base text-[#8e909f] mb-6 leading-[1.65]">
                Step through each operational state of the {caseStudy.title} pipeline to inspect state machines, signal flows, and telemetry outputs.
              </p>

              <div className="h-[480px] md:h-[560px] border border-[#222428]">
                {slug === 'cityflow-command' && (
                  <CityFlowVisualization
                    project={projectMeta}
                    activeStateIndex={activeSimulationState}
                    onStateChange={setActiveSimulationState}
                  />
                )}
                {slug === 'optitriage' && (
                  <OptiTriageVisualization
                    project={projectMeta}
                    activeStateIndex={activeSimulationState}
                    onStateChange={setActiveSimulationState}
                  />
                )}
                {slug === 'smart-classroom' && (
                  <SmartClassroomVisualization
                    project={projectMeta}
                    activeStateIndex={activeSimulationState}
                    onStateChange={setActiveSimulationState}
                  />
                )}
              </div>
            </section>

            {/* 04 — TECHNICAL APPROACH */}
            <section id="approach" className="border-b border-[#222428] pb-16">
              <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                04 // TECHNICAL APPROACH
              </div>
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                {caseStudy.technicalApproach.headline}
              </h2>
              <div className="space-y-6">
                {caseStudy.technicalApproach.points.map((p, idx) => (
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

            {/* 05 — IMPLEMENTATION */}
            <section id="implementation" className="border-b border-[#222428] pb-16">
              <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                05 // IMPLEMENTATION
              </div>
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                {caseStudy.implementation.headline}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                {caseStudy.implementation.modules.map((m, idx) => (
                  <div key={idx} className="p-4 border border-[#222428] bg-[#0c0e10]">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-display text-sm font-semibold text-white">{m.name}</span>
                      <span className="chip text-[9px]">{m.technology}</span>
                    </div>
                    <p className="font-sans text-xs text-[#8e909f] leading-[1.6]">
                      {m.details}
                    </p>
                  </div>
                ))}
              </div>

              {caseStudy.implementation.codeSnippet && (
                <div className="border border-[#222428] bg-[#08090A] p-4 font-mono text-xs">
                  <div className="flex justify-between items-center pb-3 border-b border-[#1a1c1e] text-[#8e909f] text-[11px] mb-3">
                    <span className="text-[#6C8CFF]">
                      // {caseStudy.implementation.codeSnippet.filename}
                    </span>
                    <span>{caseStudy.implementation.codeSnippet.language.toUpperCase()}</span>
                  </div>
                  <pre className="text-[#e2e2e5] overflow-x-auto text-[11px] leading-relaxed py-2">
                    <code>{caseStudy.implementation.codeSnippet.code}</code>
                  </pre>
                </div>
              )}
            </section>

            {/* 06 — ENGINEERING CHALLENGES */}
            <section id="challenges" className="border-b border-[#222428] pb-16">
              <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                06 // ENGINEERING CHALLENGES
              </div>
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                {caseStudy.engineeringChallenges.headline}
              </h2>

              <div className="space-y-6">
                {caseStudy.engineeringChallenges.challenges.map((ch, idx) => (
                  <div key={idx} className="p-6 border border-[#222428] bg-[#121416]">
                    <h3 className="font-display text-base font-semibold text-white mb-3">
                      CHALLENGE 0{idx + 1}: {ch.title}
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

            {/* 07 — LIMITATIONS */}
            <section id="limitations" className="border-b border-[#222428] pb-16">
              <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                07 // SYSTEM LIMITATIONS
              </div>
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                Honest Engineering Boundaries
              </h2>
              <div className="space-y-3">
                {caseStudy.limitations.map((lim, idx) => (
                  <div
                    key={idx}
                    className="p-4 border border-[#222428] bg-[#0c0e10] flex items-start gap-3 font-sans text-xs text-[#8e909f]"
                  >
                    <span className="font-mono text-[#F44336] font-bold">0{idx + 1}.</span>
                    <span className="leading-[1.6]">{lim}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* 08 — FUTURE DIRECTIONS */}
            <section id="future" className="border-b border-[#222428] pb-16">
              <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                08 // FUTURE DIRECTIONS
              </div>
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                Architectural Roadmap
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {caseStudy.futureDirections.map((dir, idx) => (
                  <div key={idx} className="p-4 border border-[#222428] bg-[#121416]">
                    <div className="font-mono text-[10px] text-[#6C8CFF] mb-2 font-bold">
                      ROADMAP 0{idx + 1}
                    </div>
                    <p className="font-sans text-xs text-[#8e909f] leading-[1.6]">{dir}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* 09 — KEY LEARNINGS */}
            <section id="learnings" className="pb-16">
              <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
                09 // KEY LEARNINGS
              </div>
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-white mb-6 leading-[1.1]">
                Core Takeaways &amp; Systems Insights
              </h2>
              <div className="space-y-4">
                {caseStudy.keyLearnings.map((lrn, idx) => (
                  <div
                    key={idx}
                    className="p-5 border border-[#222428] bg-[#0c0e10] flex items-start gap-4 font-sans text-sm text-[#e2e2e5]"
                  >
                    <CheckCircle className="w-4 h-4 text-[#6C8CFF] shrink-0 mt-0.5" />
                    <p className="leading-[1.6]">{lrn}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Next Project Footer Link */}
            <div className="pt-12 border-t border-[#222428] flex flex-col sm:flex-row justify-between items-center gap-6">
              <button
                onClick={() => onNavigate('/')}
                className="button-outline font-mono text-xs px-6 py-4 uppercase tracking-widest text-[#8e909f] hover:text-white"
              >
                ← BACK TO OVERVIEW
              </button>

              <button
                onClick={() => onNavigate(`/projects/${nextProject.slug}`)}
                className="p-4 border border-[#222428] bg-[#121416] hover:border-[#6C8CFF] transition-colors flex items-center gap-4 text-left group"
              >
                <div>
                  <div className="font-mono text-[10px] text-[#8e909f] uppercase">NEXT CASE STUDY</div>
                  <div className="font-display text-sm font-bold text-white group-hover:text-[#6C8CFF]">
                    {nextProject.title}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#6C8CFF] group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
