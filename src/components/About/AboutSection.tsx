import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Cpu, Terminal, Binary } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const PILLARS = [
  {
    code: '01',
    title: 'PHYSICAL COMPUTING',
    accent: '#F59E0B',
    icon: Cpu,
    description:
      'Direct hardware firmware development, ADC signal conditioning, sensor debounce logic, and electrical motor driver isolation.',
    specs: 'ESP32 · L293D · ADC · C++',
  },
  {
    code: '02',
    title: 'APPLIED AI & DSP',
    accent: '#00E5FF',
    icon: Binary,
    description:
      'Time-series forecasting with LSTMs, CHROM chrominance pulse extraction, Butterworth filtering, and anomaly isolation.',
    specs: 'LSTM · CHROM · FFT · A*',
  },
  {
    code: '03',
    title: 'CLIENT EDGE RUNTIME',
    accent: '#34D399',
    icon: Terminal,
    description:
      'High-performance client-side execution utilizing WebAssembly, Web Workers, and WebSockets to protect user data privacy.',
    specs: 'WASM · WORKERS · WEBGL · WS',
  },
];

const METHODOLOGY_SIGNALS = [
  { label: 'ARCHITECTURE', value: 'DETERMINISTIC PIPELINES' },
  { label: 'DATA PRIVACY', value: 'ZERO-CLOUD EDGE PROCESSING' },
  { label: 'SAFETY MODEL', value: 'HARDWARE-ISOLATED ACTUATION' },
];

export const AboutSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.from('.about-reveal-item', {
        y: 16,
        opacity: 0,
        duration: 0.52,
        stagger: 0.05,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: section,
          start: 'top 90%',
          once: true,
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="about"
      className="py-24 md:py-36 px-6 md:px-12 border-t border-[#222428] bg-[var(--color-bg-obsidian)] relative"
    >
      <div className="max-w-[1440px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Section Marker + Relocated Portrait Aperture */}
        <div className="lg:col-span-3">
          <div className="md:flex md:items-start md:justify-between md:gap-8 lg:block lg:sticky lg:top-28">
            <div>
              <span className="font-telemetry text-xs text-[#6C8CFF] uppercase tracking-[0.14em] block mb-2">
                04 // ABOUT &amp; APPROACH
              </span>
              <div className="w-10 h-[1px] bg-[#6C8CFF] mt-2 mb-5" />
              <span className="font-telemetry text-[11px] text-[#858999] uppercase tracking-widest block">
                ENGINEERING RIGOR
              </span>
            </div>

            {/* Architectural Optical Portrait Aperture */}
            <div className="about-reveal-item mt-8 md:mt-0 lg:mt-8 relative w-full max-w-[240px] md:w-[200px] md:shrink-0 lg:w-full lg:max-w-[260px] p-2.5">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[#6C8CFF]/80"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[#6C8CFF]/80"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[#6C8CFF]/80"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[#6C8CFF]/80"
              />

              <div className="relative w-full aspect-[3/4] border border-[#222428] bg-[#0E1015] p-1.5">
                <div className="relative w-full h-full overflow-hidden bg-[#07080B]">
                  <img
                    src="/portrait.jpg"
                    alt="Portrait of Mayur Kaithwas"
                    loading="lazy"
                    decoding="async"
                    width={360}
                    height={480}
                    className="w-full h-full object-cover object-center filter grayscale contrast-125 opacity-92"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(to top, rgba(7,8,11,0.58) 0%, transparent 26%, transparent 80%, rgba(7,8,11,0.32) 100%)',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="lg:col-span-9">
          <h2 className="about-reveal-item font-display text-3xl md:text-4xl lg:text-5xl font-bold text-[#F4F5F8] mb-7 tracking-[-0.03em] leading-[1.06]">
            Bridging Hardware Constraints &amp;{' '}
            <span className="text-[#6C8CFF]">Algorithmic Software</span>
          </h2>

          <p className="about-reveal-item font-sans text-base md:text-[18px] text-[#A1A8B8] leading-[1.7] mb-12 max-w-3xl font-normal">
            Software does not operate in an abstract mathematical void. It executes on physical silicon, receives noisy optical or electrical sensor inputs, and interacts with real-world users and environments. My approach centers on building robust, deterministic systems that account for physical latency, network jitter, and electrical isolation.
          </p>

          {/* Core Pillars Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <article
                  key={pillar.code}
                  className="about-reveal-item relative p-6 border border-[#222428] bg-[#0E1015] flex flex-col justify-between gap-6"
                >
                  {/* Top Chromatic Hairline */}
                  <div
                    aria-hidden="true"
                    className="absolute top-0 left-0 right-0 h-[2px]"
                    style={{
                      background: `linear-gradient(90deg, ${pillar.accent} 0%, transparent 85%)`,
                    }}
                  />

                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div
                        className="w-9 h-9 border bg-[#07080B] flex items-center justify-center"
                        style={{ borderColor: `${pillar.accent}44`, color: pillar.accent }}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <span
                        className="font-telemetry text-[11px] font-medium tracking-[0.14em]"
                        style={{ color: pillar.accent }}
                      >
                        {pillar.code} // DOMAIN
                      </span>
                    </div>

                    <h3 className="font-mono text-xs font-bold text-[#F4F5F8] mb-3 uppercase tracking-[0.1em]">
                      {pillar.title}
                    </h3>

                    <p className="font-sans text-sm text-[#A1A8B8] leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#222428] font-telemetry text-[10px] text-[#858999] uppercase tracking-[0.12em]">
                    {pillar.specs}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Engineering Signals Strip */}
          <div className="about-reveal-item grid grid-cols-1 sm:grid-cols-3 border border-[#222428] bg-[#0E1015]/60 divide-y sm:divide-y-0 sm:divide-x divide-[#222428]">
            {METHODOLOGY_SIGNALS.map((signal) => (
              <div key={signal.label} className="px-5 py-4 flex flex-col gap-1">
                <span className="font-telemetry text-[10px] text-[#858999] uppercase tracking-[0.14em]">
                  {signal.label}
                </span>
                <span className="font-mono text-xs text-[#e2e2e5] uppercase tracking-wider">
                  {signal.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
