import React from 'react';
import { Cpu, Terminal, Binary } from 'lucide-react';

export const AboutSection: React.FC = () => {
  return (
    <section id="about" className="py-24 md:py-36 px-6 md:px-16 border-t border-[#222428] bg-[#08090A]">
      <div className="max-w-[1440px] w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-16">
        {/* Section Marker */}
        <div className="md:col-span-3">
          <div className="sticky top-28">
            <span className="font-mono text-xs text-[#8e909f] uppercase tracking-widest block mb-2">
              04 // ABOUT &amp; APPROACH
            </span>
            <div className="w-8 h-[1px] bg-[#6C8CFF] mt-2 mb-4"></div>
            <span className="font-mono text-[11px] text-[#858999] uppercase tracking-wider block">
              ENGINEERING RIGOR
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="md:col-span-9">
          <h2 className="font-display text-3xl md:text-4xl lg:text-5xl font-semibold text-white mb-8 tracking-tight leading-[1.1]">
            Bridging Hardware Constraints &amp; Algorithmic Software
          </h2>

          <p className="font-sans text-base md:text-[18px] text-[#8e909f] leading-[1.65] mb-12 max-w-3xl font-normal">
            Software does not operate in an abstract mathematical void. It executes on physical silicon, receives noisy optical or electrical sensor inputs, and interacts with real-world users and environments. My approach centers on building robust, deterministic systems that account for physical latency, network jitter, and electrical isolation.
          </p>

          {/* Core Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-mono text-xs">
            <div className="p-6 border border-[#222428] bg-[#121416]">
              <div className="w-8 h-8 rounded-none border border-[#222428] bg-[#08090A] flex items-center justify-center text-[#6C8CFF] mb-4">
                <Cpu className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="font-bold text-white mb-2 uppercase tracking-wider">
                01. PHYSICAL COMPUTING
              </h3>
              <p className="font-sans text-xs text-[#8e909f] leading-relaxed">
                Direct hardware firmware development, ADC signal conditioning, sensor debounce logic, and electrical motor driver isolation.
              </p>
            </div>

            <div className="p-6 border border-[#222428] bg-[#121416]">
              <div className="w-8 h-8 rounded-none border border-[#222428] bg-[#08090A] flex items-center justify-center text-[#6C8CFF] mb-4">
                <Binary className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="font-bold text-white mb-2 uppercase tracking-wider">
                02. APPLIED AI &amp; DSP
              </h3>
              <p className="font-sans text-xs text-[#8e909f] leading-relaxed">
                Time-series forecasting with LSTMs, CHROM chrominance pulse extraction, Butterworth filtering, and anomaly isolation.
              </p>
            </div>

            <div className="p-6 border border-[#222428] bg-[#121416]">
              <div className="w-8 h-8 rounded-none border border-[#222428] bg-[#08090A] flex items-center justify-center text-[#6C8CFF] mb-4">
                <Terminal className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="font-bold text-white mb-2 uppercase tracking-wider">
                03. CLIENT EDGE RUNTIME
              </h3>
              <p className="font-sans text-xs text-[#8e909f] leading-relaxed">
                High-performance client-side execution utilizing WebAssembly, Web Workers, and WebSockets to protect user data privacy.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
