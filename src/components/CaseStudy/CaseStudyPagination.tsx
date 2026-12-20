import React from 'react';
import { ArrowLeft, ArrowRight, LayoutGrid } from 'lucide-react';
import { ProjectEntry } from '../../types/index';

interface CaseStudyPaginationProps {
  currentProject: ProjectEntry;
  prevProject?: ProjectEntry;
  nextProject?: ProjectEntry;
  onNavigate: (route: string, hash?: string) => void;
}

export const CaseStudyPagination: React.FC<CaseStudyPaginationProps> = ({
  currentProject,
  prevProject,
  nextProject,
  onNavigate,
}) => {
  const showPrev = Boolean(prevProject && prevProject.slug !== currentProject.slug);
  const showNext = Boolean(nextProject && nextProject.slug !== currentProject.slug);

  return (
    <nav
      aria-label="Case study pagination"
      className="pt-12 border-t border-[#222428]"
    >
      <div className="font-telemetry text-[10px] text-[#858999] uppercase tracking-[0.14em] mb-5">
        SYSTEM WAYFINDING
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Previous Project */}
        {showPrev && prevProject ? (
          <button
            type="button"
            onClick={() => onNavigate(`/projects/${prevProject.slug}`)}
            className="p-5 border border-[#222428] bg-[#0E1015] hover:border-[#444653] transition-colors text-left flex flex-col justify-between gap-4 group"
          >
            <div className="flex items-center gap-2 font-telemetry text-[10px] text-[#A1A8B8] uppercase tracking-[0.14em]">
              <ArrowLeft
                className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform"
                style={{ color: prevProject.accentColor || '#6C8CFF' }}
                aria-hidden="true"
              />
              <span>PREVIOUS SYSTEM</span>
            </div>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: prevProject.accentColor || '#6C8CFF' }}
                />
                <span
                  className="font-telemetry text-[10px] font-bold"
                  style={{ color: prevProject.accentColor || '#6C8CFF' }}
                >
                  {prevProject.number || String(prevProject.displayOrder).padStart(2, '0')}
                </span>
              </div>
              <div className="font-display text-base font-bold text-[#F4F5F8] group-hover:text-white leading-snug">
                {prevProject.title}
              </div>
              <div className="font-mono text-[10px] text-[#858999] mt-1 uppercase tracking-wider truncate">
                {prevProject.category}
              </div>
            </div>
          </button>
        ) : (
          <div className="hidden md:block" aria-hidden="true" />
        )}

        {/* All Selected Systems */}
        <button
          type="button"
          onClick={() => onNavigate('/', 'work')}
          className="p-5 border border-[#222428] bg-[#07080B] hover:border-[#6C8CFF] transition-colors flex flex-col items-center justify-center gap-2.5 text-center group"
        >
          <LayoutGrid
            className="w-4 h-4 text-[#6C8CFF] group-hover:scale-105 transition-transform"
            aria-hidden="true"
          />
          <span className="font-mono text-xs font-medium text-[#F4F5F8] uppercase tracking-[0.14em]">
            ALL SELECTED SYSTEMS
          </span>
          <span className="font-telemetry text-[10px] text-[#858999] uppercase tracking-widest">
            RETURN TO /#WORK
          </span>
        </button>

        {/* Next Project */}
        {showNext && nextProject ? (
          <button
            type="button"
            onClick={() => onNavigate(`/projects/${nextProject.slug}`)}
            className="p-5 border border-[#222428] bg-[#0E1015] hover:border-[#444653] transition-colors text-left md:text-right flex flex-col justify-between gap-4 group"
          >
            <div className="flex items-center md:justify-end gap-2 font-telemetry text-[10px] text-[#A1A8B8] uppercase tracking-[0.14em]">
              <span>NEXT SYSTEM</span>
              <ArrowRight
                className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform"
                style={{ color: nextProject.accentColor || '#6C8CFF' }}
                aria-hidden="true"
              />
            </div>

            <div>
              <div className="flex items-center md:justify-end gap-2 mb-1">
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: nextProject.accentColor || '#6C8CFF' }}
                />
                <span
                  className="font-telemetry text-[10px] font-bold"
                  style={{ color: nextProject.accentColor || '#6C8CFF' }}
                >
                  {nextProject.number || String(nextProject.displayOrder).padStart(2, '0')}
                </span>
              </div>
              <div className="font-display text-base font-bold text-[#F4F5F8] group-hover:text-white leading-snug">
                {nextProject.title}
              </div>
              <div className="font-mono text-[10px] text-[#858999] mt-1 uppercase tracking-wider truncate">
                {nextProject.category}
              </div>
            </div>
          </button>
        ) : (
          <div className="hidden md:block" aria-hidden="true" />
        )}
      </div>
    </nav>
  );
};
