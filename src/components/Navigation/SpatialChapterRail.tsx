import React, { useEffect, useRef, useState } from 'react';
import { m } from 'motion/react';
import { getScrollBehavior, useReducedMotion } from '../../hooks/useReducedMotion';

interface ChapterItem {
  id: string;
  code: string;
  label: string;
}

const CHAPTERS: ChapterItem[] = [
  { id: 'hero-section', code: '00', label: 'Hero' },
  { id: 'about-intro', code: '01', label: 'Intro' },
  { id: 'systems', code: '02', label: 'Systems' },
  { id: 'work', code: '03', label: 'Work' },
  { id: 'about', code: '04', label: 'About' },
  { id: 'contact', code: '05', label: 'Contact' },
];

/**
 * Spatial Chapter Rail — restrained, keyboard-accessible vertical chapter navigator.
 * Visible on xl desktop viewports (>= 1280px) on the homepage only; hidden on smaller screens
 * to preserve mobile and tablet reading space.
 */
export const SpatialChapterRail: React.FC = () => {
  const [activeId, setActiveId] = useState<string>('hero-section');
  const isReducedMotion = useReducedMotion();
  const isClickingRef = useRef<boolean>(false);
  const clickTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const elements = CHAPTERS.map((chapter) => document.getElementById(chapter.id)).filter(
      (el): el is HTMLElement => el !== null
    );

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (isClickingRef.current) return;

        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible.length > 0 && visible[0].target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-25% 0px -55% 0px',
        threshold: 0,
      }
    );

    elements.forEach((el) => observer.observe(el));

    const handleBoundaryScroll = () => {
      if (isClickingRef.current) return;
      const scrollY = window.scrollY || window.pageYOffset;
      const windowHeight = window.innerHeight || document.documentElement.clientHeight;
      const documentHeight = document.documentElement.scrollHeight;

      if (scrollY < 160) {
        setActiveId('hero-section');
      } else if (scrollY + windowHeight >= documentHeight - 80) {
        setActiveId('contact');
      }
    };

    window.addEventListener('scroll', handleBoundaryScroll, { passive: true });
    handleBoundaryScroll();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleBoundaryScroll);
      if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);
    };
  }, []);

  const handleJump = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;

    setActiveId(id);
    isClickingRef.current = true;
    if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);

    target.scrollIntoView({ behavior: getScrollBehavior(isReducedMotion) });

    clickTimeoutRef.current = window.setTimeout(() => {
      isClickingRef.current = false;
    }, isReducedMotion ? 100 : 800);
  };

  return (
    <nav
      id="spatial-chapter-rail"
      aria-label="Page chapters"
      className="hidden xl:flex fixed right-2 top-1/2 -translate-y-1/2 z-40 flex-col items-center"
    >
      <div className="relative flex flex-col items-center gap-1 py-2 px-1 bg-[#07080B]/85 backdrop-blur-sm border border-[#222428]/90">
        <span
          aria-hidden="true"
          className="font-telemetry text-[9px] text-[#858999] tracking-widest pb-1.5 mb-1 border-b border-[#222428] w-full text-center"
        >
          IDX
        </span>

        <ol className="flex flex-col items-center gap-1.5">
          {CHAPTERS.map((chapter) => {
            const isActive = activeId === chapter.id;
            return (
              <li key={chapter.id} className="relative group">
                <button
                  type="button"
                  onClick={() => handleJump(chapter.id)}
                  aria-label={`Jump to ${chapter.code} ${chapter.label}`}
                  aria-current={isActive ? 'location' : undefined}
                  className={`relative w-7 h-7 flex items-center justify-center font-telemetry text-[10px] tracking-wider transition-colors ${
                    isActive
                      ? 'text-[#F4F5F8] font-medium'
                      : 'text-[#858999] hover:text-[#F4F5F8]'
                  }`}
                >
                  {isActive && (
                    <m.span
                      layoutId="chapter-rail-active-bg"
                      transition={
                        isReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 34 }
                      }
                      className="absolute inset-0 bg-[#6C8CFF]/15 border border-[#6C8CFF]/70"
                    />
                  )}
                  <span className="relative z-10">{chapter.code}</span>
                </button>

                {/* Hover / Focus Tooltip */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-full mr-2.5 top-1/2 -translate-y-1/2 px-2 py-1 bg-[#0E1015] border border-[#444653] font-mono text-[10px] uppercase tracking-widest text-[#F4F5F8] whitespace-nowrap opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-within:opacity-100 group-focus-within:translate-x-0 transition-[opacity,transform] duration-150"
                >
                  {chapter.code} // {chapter.label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
};
