import React from 'react';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { getScrollBehavior, useReducedMotion } from '../../hooks/useReducedMotion';

interface FooterProps {
  onNavigate?: (route: string, hash?: string) => void;
}

const FOOTER_SECTIONS = [
  { id: 'systems', label: '02 // SYSTEMS' },
  { id: 'work', label: '03 // WORK' },
  { id: 'about', label: '04 // ABOUT' },
  { id: 'contact', label: '05 // CONTACT' },
];

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const isReducedMotion = useReducedMotion();

  const handleBackToTop = () => {
    window.scrollTo({ top: 0, behavior: getScrollBehavior(isReducedMotion) });
  };

  const handleSectionClick = (hash: string) => {
    if (onNavigate) {
      onNavigate('/', hash);
      return;
    }
    const target = document.getElementById(hash);
    if (target) {
      target.scrollIntoView({ behavior: getScrollBehavior(isReducedMotion) });
    }
  };

  return (
    <footer className="relative z-20 border-t border-[#222428] bg-[var(--color-bg-obsidian)]">
      <div className="max-w-[1440px] w-full mx-auto px-6 md:px-12 py-12 md:py-16">
        {/* 4-column architectural grid aligned to BlueprintGridOverlay */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 md:gap-8 pb-10 border-b border-[#222428]">
          {/* Col 1: Brand & System Identity */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span className="font-display text-xl font-bold tracking-tighter text-[#F4F5F8]">
                MAYUR
              </span>
              <span className="font-telemetry text-[10px] text-[#A1A8B8] uppercase tracking-widest border border-[#222428] bg-[#0E1015] px-1.5 py-0.5">
                SYS // AI
              </span>
            </div>
            <p className="font-sans text-xs text-[#A1A8B8] leading-relaxed max-w-xs">
              Systems-oriented software, intelligent pipelines, and hardware-grounded engineering.
            </p>
          </div>

          {/* Col 2: Index Navigation */}
          <div className="flex flex-col gap-2.5">
            <div className="font-telemetry text-[10px] text-[#858999] uppercase tracking-widest mb-1">
              INDEX
            </div>
            <ul className="flex flex-col gap-2 font-mono text-xs uppercase tracking-widest text-[#A1A8B8]">
              {FOOTER_SECTIONS.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSectionClick(item.id)}
                    className="hover:text-[#6C8CFF] transition-colors text-left"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Channels */}
          <div className="flex flex-col gap-2.5">
            <div className="font-telemetry text-[10px] text-[#858999] uppercase tracking-widest mb-1">
              CHANNELS
            </div>
            <ul className="flex flex-col gap-2 font-mono text-xs uppercase tracking-widest text-[#A1A8B8]">
              <li>
                <a
                  href="https://github.com/Mayur156492"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-[#6C8CFF] transition-colors"
                >
                  <span>GITHUB</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.linkedin.com/in/mayur-kaithwas-69241b385"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-[#6C8CFF] transition-colors"
                >
                  <span>LINKEDIN</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: Telemetry & Return to Top */}
          <div className="flex flex-col justify-between items-start md:items-end gap-4">
            <div className="flex flex-col md:items-end gap-1.5 font-telemetry text-[10px] uppercase tracking-widest text-[#A1A8B8]">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-[#34D399]"
                />
                <span>STATUS // OPERATIONAL</span>
              </div>
              <span className="text-[#858999]">ARCH // SPATIAL BLUEPRINT</span>
            </div>

            <button
              type="button"
              onClick={handleBackToTop}
              className="button-outline inline-flex items-center gap-2 px-3.5 py-2 text-[11px] uppercase tracking-widest text-[#e2e2e5]"
            >
              <span>TOP</span>
              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Bottom Copyright Strip */}
        <div className="pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 font-telemetry text-[11px] text-[#8e909f] uppercase tracking-widest">
          <span>© 2026 MAYUR KAITHWAS</span>
          <span className="text-[#858999]">ENGINEERED SYSTEMS PORTFOLIO</span>
        </div>
      </div>
    </footer>
  );
};
