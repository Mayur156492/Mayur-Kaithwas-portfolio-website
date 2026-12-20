import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const PRINCIPLES = [
  {
    code: 'P.01',
    title: 'BOUNDARY-FIRST DESIGN',
    detail: 'Design for sensor noise, latency, and failure modes before optimizing the happy path.',
  },
  {
    code: 'P.02',
    title: 'HARDWARE-AWARE SOFTWARE',
    detail: 'Every abstraction executes on silicon—respect memory, electrical isolation, and frame budgets.',
  },
];

export const IntroductionSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      // Scroll-scrubbed optical blur-to-focus on editorial manifesto headline
      gsap.fromTo(
        '.intro-optical-headline',
        {
          filter: 'blur(8px)',
          opacity: 0.25,
          y: 22,
        },
        {
          filter: 'blur(0px)',
          opacity: 1,
          y: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: '.intro-optical-headline',
            start: 'top 88%',
            end: 'top 42%',
            scrub: 0.6,
          },
        }
      );

      // Restrained staggered entrance for editorial prose and principle cards
      gsap.from('.intro-reveal-item', {
        y: 20,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.intro-content-grid',
          start: 'top 80%',
          once: true,
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="about-intro"
      className="py-24 md:py-36 px-6 md:px-12 border-b border-[#222428] bg-[var(--color-bg-obsidian)] relative overflow-hidden"
    >
      <div className="max-w-[1440px] w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 relative z-10">
        {/* Section Index Marker */}
        <div className="md:col-span-3">
          <div className="md:sticky md:top-28">
            <span className="font-telemetry text-xs text-[#6C8CFF] uppercase tracking-[0.14em] block mb-2">
              01 // INTRODUCTION
            </span>
            <div className="w-10 h-[1px] bg-[#6C8CFF] mt-2 mb-5" />
            <p className="font-telemetry text-[11px] text-[#858999] leading-relaxed hidden md:block uppercase tracking-widest">
              PHILOSOPHY &amp; SYSTEMS MANIFESTO
            </p>
          </div>
        </div>

        {/* Editorial Manifesto & Principles */}
        <div className="md:col-span-9">
          <h2
            id="intro-headline"
            className="intro-optical-headline font-display font-bold text-[#F4F5F8] text-[clamp(2.25rem,5vw,4.35rem)] tracking-[-0.035em] mb-14 leading-[1.02]"
          >
            <span className="block">CURIOUS BY DEFAULT.</span>
            <span className="block text-[#6C8CFF]">SYSTEMS BY NATURE.</span>
          </h2>

          <div className="intro-content-grid grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-12 mb-12 font-sans text-base md:text-[18px] text-[#A1A8B8] leading-[1.7] font-normal">
            <div className="intro-reveal-item space-y-5">
              <p>
                Developer with a systems-oriented mindset, interested in AI, emerging technologies, and the engineering behind complex digital systems. Curious by nature, I enjoy learning new technologies and turning ideas into working systems.
              </p>
              <p>
                I approach engineering not as a series of isolated tasks, but as the orchestration of complex ecosystems. Every component must justify its existence.
              </p>
            </div>

            <div className="intro-reveal-item space-y-5">
              <p>
                My background in Electronics and Telecommunication provides a fundamental understanding of hardware, allowing me to build software that respects physical constraints while pushing boundaries.
              </p>
              <blockquote className="p-5 border border-[#222428] border-l-2 border-l-[#6C8CFF] bg-[#0E1015] font-mono text-xs leading-relaxed">
                <div className="font-telemetry text-[10px] text-[#6C8CFF] uppercase tracking-[0.14em] mb-2">
                  // CORE ENGINEERING AXIOM
                </div>
                <p className="text-[#e2e2e5]">
                  &ldquo;A system is only as robust as its weakest boundary. Design for failure modes before optimizing for happy paths.&rdquo;
                </p>
              </blockquote>
            </div>
          </div>

          {/* Restrained Engineering Principles Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-8 border-t border-[#222428]">
            {PRINCIPLES.map((principle) => (
              <div
                key={principle.code}
                className="intro-reveal-item p-5 border border-[#222428] bg-[#0E1015]/80 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between font-telemetry text-[10px] uppercase tracking-[0.14em]">
                  <span className="text-[#6C8CFF] font-medium">{principle.code}</span>
                  <span className="text-[#858999]">PRINCIPLE</span>
                </div>
                <h3 className="font-mono text-xs font-bold text-[#F4F5F8] uppercase tracking-wider">
                  {principle.title}
                </h3>
                <p className="font-sans text-sm text-[#A1A8B8] leading-relaxed">
                  {principle.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
