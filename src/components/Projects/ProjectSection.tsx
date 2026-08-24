import React, { useState, useRef, useEffect } from 'react';
import { PROJECTS } from '../../data/projectsData';
import { ProjectMeta } from '../../types/index';
import { CityFlowVisualization } from './CityFlowVisualization';
import { OptiTriageVisualization } from './OptiTriageVisualization';
import { SmartClassroomVisualization } from './SmartClassroomVisualization';
import { ArrowUpRight } from 'lucide-react';
import { useScrollProgress } from '../../hooks/useScrollProgress';

interface ProjectSectionProps {
  onSelectProject: (slug: string) => void;
}

export const ProjectSection: React.FC<ProjectSectionProps> = ({ onSelectProject }) => {
  return (
    <section id="work" className="border-t border-[#222428] bg-[#08090A]">
      {/* Section Header */}
      <div className="px-6 md:px-16 py-12 md:py-16 border-b border-[#222428] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="font-mono text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
            03 // TECHNICAL IMPLEMENTATIONS
          </div>
          <h2 className="font-display text-3xl md:text-4xl lg:text-5xl font-semibold text-white tracking-tight leading-[1.1]">
            SELECTED SYSTEMS
          </h2>
        </div>
        <div className="font-mono text-xs text-[#8e909f] max-w-md">
          SCROLL-DRIVEN ARCHITECTURES &amp; CONTINUOUS PIPELINE SIMULATIONS
        </div>
      </div>

      {/* Sequential Project Chapters */}
      <div className="divide-y divide-[#222428]">
        {PROJECTS.map((project, idx) => (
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
  project: ProjectMeta;
  index: number;
  onSelectProject: (slug: string) => void;
}

const ProjectChapter: React.FC<ProjectChapterProps> = ({ project, index, onSelectProject }) => {
  const chapterRef = useRef<HTMLDivElement>(null);
  const vizContainerRef = useRef<HTMLDivElement>(null);
  const [activeStage, setActiveStage] = useState(1);
  const [hintDismissed, setHintDismissed] = useState(false);

  const { progress, isReducedMotion, scrollToStage } = useScrollProgress(chapterRef, {
    totalStages: project.simulationStates.length,
    onProgressChange: (prog) => {
      const stageIdx = Math.min(
        project.simulationStates.length,
        Math.floor(prog * (project.simulationStates.length - 0.001)) + 1
      );
      setActiveStage(stageIdx);
    },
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

  return (
    <div
      ref={chapterRef}
      id={`project-${project.slug}`}
      className="flex flex-col lg:flex-row relative min-h-screen lg:min-h-[240vh] border-b border-[#222428] last:border-b-0"
    >
      {/* Left Column: Narrative & Stage Indicators (Sticky on Desktop) */}
      <div className="w-full lg:w-1/2 px-6 md:px-16 py-12 md:py-16 flex flex-col justify-between z-10 bg-[#08090A] lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
        <div>
          {/* Metadata Index */}
          <div className="font-mono text-xs text-[#8e909f] uppercase tracking-widest mb-4 flex items-center gap-3">
            <span className="text-[#6C8CFF] font-bold">03 // 0{index}</span>
            <span className="text-[#444653]">—</span>
            <span>{project.category}</span>
          </div>

          {/* Project Title & Statement */}
          <h3 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-4 tracking-tighter leading-[0.95]">
            {project.title}
          </h3>

          <p className="font-mono text-xs md:text-sm text-[#6C8CFF] font-medium uppercase tracking-wider mb-6">
            {project.id === 'cityflow-command' && 'AI-DRIVEN TRAFFIC MANAGEMENT & EMERGENCY-PRIORITY ROUTING'}
            {project.id === 'optitriage' && 'CONTACTLESS VITAL SIGN DERIVATION & CLINICAL TRIAGE PROTOTYPE'}
            {project.id === 'smart-classroom' && 'HARDWARE-ISOLATED EMBEDDED CONTROL & WEB TELEMETRY'}
          </p>

          {/* Core Concept */}
          <p className="font-sans text-base md:text-[18px] text-[#8e909f] leading-[1.65] mb-8 max-w-xl font-normal">
            {project.shortDescription}
          </p>

          {/* Interactive Pipeline State Highlight */}
          <div className="p-5 border border-[#222428] bg-[#0c0e10] mb-8">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest mb-3">
              <span className="text-[#8e909f]">SCROLL PIPELINE PROGRESS</span>
              <span className="text-[#6C8CFF] font-bold">
                {String(activeStage).padStart(2, '0')} / {String(project.simulationStates.length).padStart(2, '0')} · {(progress * 100).toFixed(0)}%
              </span>
            </div>

            {/* Continuous Progress Bar */}
            <div className="w-full h-1 bg-[#1a1c1e] mb-4 overflow-hidden rounded-full">
              <div
                className="h-full bg-[#6C8CFF] transition-all duration-75"
                style={{ width: `${progress * 100}%` }}
              />
            </div>

            <div className="font-display text-base font-bold text-white mb-1.5 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#6C8CFF]"></span>
              <span>{currentStateData.name}</span>
            </div>

            <p className="font-sans text-xs text-[#8e909f] leading-relaxed mb-4">
              {currentStateData.description}
            </p>

            {/* Quick Stage Navigation Selectors */}
            <div className="flex flex-wrap gap-1.5 pt-3 border-t border-[#1a1c1e]">
              {project.simulationStates.map((st) => (
                <button
                  key={st.id}
                  onClick={() => scrollToStage(st.id)}
                  className={`font-mono text-[10px] px-2.5 py-1 transition-all border ${
                    st.id === activeStage
                      ? 'border-[#6C8CFF] text-white bg-[#6C8CFF]/20 font-bold'
                      : 'border-[#1a1c1e] text-[#8e909f] hover:border-[#444653] hover:text-white bg-[#08090A]'
                  }`}
                  title={`Scroll to Stage ${st.id}: ${st.name}`}
                >
                  {String(st.id).padStart(2, '0')}
                </button>
              ))}
            </div>
          </div>

          {/* Technical Chips */}
          <div className="flex flex-wrap gap-2 mb-8">
            {project.tags.map((tag, tIdx) => (
              <span key={tIdx} className="chip text-[11px]">
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* CTA Case Study Button */}
        <div className="pt-6 border-t border-[#1a1c1e]">
          <button
            onClick={() => onSelectProject(project.slug)}
            className="inline-flex items-center gap-3 font-mono text-xs text-white hover:text-[#6C8CFF] transition-colors uppercase tracking-widest group py-3.5 px-6 border border-[#222428] hover:border-[#6C8CFF] bg-[#121416]"
          >
            <span>VIEW TECHNICAL CASE STUDY</span>
            <ArrowUpRight className="w-4 h-4 text-[#6C8CFF] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </button>
        </div>

        {/* Mobile Discovery Hint */}
        <div 
          className={`lg:hidden pt-10 pb-2 flex justify-center transition-opacity duration-1000 ${
            hintDismissed ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
          aria-hidden="true"
        >
          <div className={`font-mono text-[10px] tracking-widest flex items-center gap-2 px-3 py-1.5 border border-[#222428] bg-[#0c0e10] ${isReducedMotion ? '' : 'animate-pulse'}`}>
            <span className="text-[#8e909f]">SCROLL TO SIMULATE</span>
            <span className="text-[#6C8CFF]">↓</span>
          </div>
        </div>
      </div>

      {/* Right Column: Pinned Interactive Technical Visualization */}
      <div ref={vizContainerRef} className="w-full lg:w-1/2 lg:sticky lg:top-0 min-h-[480px] lg:h-screen bg-[#08090A] border-t lg:border-t-0 lg:border-l border-[#222428] relative overflow-hidden flex items-center justify-center p-3 sm:p-4 md:p-8">
        <div className="w-full h-full max-h-[85vh] relative flex flex-col">
          {project.id === 'cityflow-command' && (
            <CityFlowVisualization
              project={project}
              scrollProgress={progress}
              activeStateIndex={activeStage}
              onStateChange={setActiveStage}
              isReducedMotion={isReducedMotion}
            />
          )}

          {project.id === 'optitriage' && (
            <OptiTriageVisualization
              project={project}
              scrollProgress={progress}
              activeStateIndex={activeStage}
              onStateChange={setActiveStage}
              isReducedMotion={isReducedMotion}
            />
          )}

          {project.id === 'smart-classroom' && (
            <SmartClassroomVisualization
              project={project}
              scrollProgress={progress}
              activeStateIndex={activeStage}
              onStateChange={setActiveStage}
              isReducedMotion={isReducedMotion}
            />
          )}
        </div>
      </div>
    </div>
  );
};
