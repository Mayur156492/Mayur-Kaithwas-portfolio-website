import React from 'react';
import { OdometerNumber } from '../ui/OdometerNumber';

export interface CaseStudySectionItem {
  id: string;
  code: string;
  label: string;
}

interface CaseStudyIndexRailProps {
  sections: CaseStudySectionItem[];
  activeSection: string;
  readingProgress: number;
  accentColor: string;
  metricsDisclaimer?: string;
  onSelectSection: (id: string) => void;
}

/**
 * Desktop sticky Case Study Index Rail with dynamic numbered sections,
 * continuous reading progress indicator, and optional disclaimer telemetry.
 */
export const CaseStudyDesktopIndexRail: React.FC<CaseStudyIndexRailProps> = ({
  sections,
  activeSection,
  readingProgress,
  accentColor,
  metricsDisclaimer,
  onSelectSection,
}) => {
  const clampedProgress = Math.max(0, Math.min(100, Math.round(readingProgress)));
  const displayStep =
    clampedProgress === 0 || clampedProgress === 100
      ? clampedProgress
      : Math.round(clampedProgress / 5) * 5;

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    onSelectSection(id);
  };

  return (
    <aside className="hidden lg:block lg:col-span-3">
      <div className="sticky top-28 space-y-6 font-mono text-xs">
        {/* Reading Progress Header */}
        <div className="p-4 border border-[#222428] bg-[#0E1015]">
          <div className="flex items-center justify-between font-telemetry text-[10px] uppercase tracking-[0.14em] mb-2.5">
            <span className="text-[#A1A8B8]">CASE STUDY INDEX</span>
            <span className="font-bold" style={{ color: accentColor }}>
              <OdometerNumber value={displayStep} suffix="%" />
            </span>
          </div>
          <div
            className="w-full h-[2px] bg-[#222428] overflow-hidden"
            role="progressbar"
            aria-label="Case study reading progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={clampedProgress}
          >
            <div
              className="h-full w-full origin-left transition-transform duration-150 ease-out"
              style={{
                transform: `scaleX(${clampedProgress / 100})`,
                backgroundColor: accentColor,
              }}
            />
          </div>
        </div>

        {/* Section Links */}
        <nav aria-label="Case study sections" className="space-y-1">
          {sections.map((section) => {
            const isActive = activeSection === section.id;
            return (
              <a
                key={section.id}
                href={`#${section.id}`}
                aria-current={isActive ? 'location' : undefined}
                onClick={(e) => handleLinkClick(e, section.id)}
                style={
                  isActive
                    ? {
                        borderLeftColor: accentColor,
                        backgroundColor: `${accentColor}12`,
                      }
                    : undefined
                }
                className={`flex items-center gap-3 px-3 py-2 border-l-2 transition-colors duration-150 ${
                  isActive
                    ? 'text-[#F4F5F8] font-medium'
                    : 'border-l-transparent text-[#8e909f] hover:text-[#F4F5F8] hover:border-l-[#444653]'
                }`}
              >
                <span
                  className="font-telemetry text-[10px] shrink-0"
                  style={{ color: isActive ? accentColor : '#858999' }}
                >
                  {section.code}
                </span>
                <span className="truncate uppercase tracking-wider text-[11px]">
                  {section.label}
                </span>
              </a>
            );
          })}
        </nav>

        {/* Disclaimer Box */}
        {metricsDisclaimer && (
          <div className="p-4 border border-[#222428] bg-[#0E1015]/70">
            <div className="font-telemetry text-[10px] text-[#858999] uppercase tracking-[0.14em] mb-2">
              ENGINEERING NOTE
            </div>
            <p className="font-sans text-[11px] text-[#A1A8B8] leading-relaxed">
              {metricsDisclaimer}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};

/**
 * Compact sticky mobile section navigator with reading-progress hairline.
 */
export const CaseStudyMobileIndexBar: React.FC<
  Omit<CaseStudyIndexRailProps, 'metricsDisclaimer'>
> = ({ sections, activeSection, readingProgress, accentColor, onSelectSection }) => {
  if (sections.length === 0) return null;

  const clampedProgress = Math.max(0, Math.min(100, Math.round(readingProgress)));
  const current = sections.find((s) => s.id === activeSection) || sections[0];

  return (
    <div className="lg:hidden sticky top-16 z-30 -mx-6 px-6 mb-10 bg-[#07080B]/95 backdrop-blur-md border-y border-[#222428]">
      <div className="py-2.5 flex items-center justify-between gap-3 font-mono text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="font-telemetry text-[10px] font-bold shrink-0"
            style={{ color: accentColor }}
          >
            {current.code}
          </span>
          <span className="text-[#F4F5F8] uppercase tracking-wider text-[11px] truncate">
            {current.label}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="font-telemetry text-[10px] text-[#858999]">{clampedProgress}%</span>
          <select
            aria-label="Navigate to case study section"
            value={activeSection}
            onChange={(e) => onSelectSection(e.target.value)}
            className="bg-[#0E1015] border border-[#222428] text-[#F4F5F8] font-mono text-[11px] px-2.5 py-1.5 max-w-[160px]"
          >
            {sections.map((section) => (
              <option key={section.id} value={section.id}>
                {section.code} · {section.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Reading progress hairline */}
      <div className="w-full h-[2px] bg-[#1a1c1e] -mx-6 px-0 overflow-hidden">
        <div
          className="h-full w-full origin-left transition-transform duration-150 ease-out"
          style={{
            transform: `scaleX(${clampedProgress / 100})`,
            backgroundColor: accentColor,
          }}
        />
      </div>
    </div>
  );
};
