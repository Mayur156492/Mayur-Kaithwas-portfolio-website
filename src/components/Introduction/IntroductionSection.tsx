import React from 'react';

export const IntroductionSection: React.FC = () => {
  return (
    <section
      id="about-intro"
      className="py-24 md:py-36 px-6 md:px-16 border-b border-[#222428] bg-[#08090A] relative"
    >
      <div className="max-w-[1440px] w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-16">
        {/* Section Index Marker */}
        <div className="md:col-span-3">
          <div className="sticky top-28">
            <span className="font-mono text-xs text-[#8e909f] uppercase tracking-widest block mb-2">
              01 // INTRODUCTION
            </span>
            <div className="w-8 h-[1px] bg-[#6C8CFF] mt-2 mb-6"></div>
            <p className="font-mono text-[11px] text-[#444653] leading-relaxed hidden md:block uppercase tracking-wider">
              PHILOSOPHY &amp; CORE APPROACH
            </p>
          </div>
        </div>

        {/* Headline & Editorial Copy */}
        <div className="md:col-span-9">
          <h2
            id="intro-headline"
            className="font-display font-semibold text-white text-fluid-headline tracking-tight mb-16 leading-[1.1]"
          >
            <span className="text-white">CURIOUS</span> BY DEFAULT.<br />
            <span className="text-[#6C8CFF]">SYSTEMS</span> BY NATURE.
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 font-sans text-base md:text-[18px] text-[#8e909f] leading-[1.65] font-normal">
            <div>
              <p className="mb-6">
                Developer with a systems-oriented mindset, interested in AI, emerging technologies, and the engineering behind complex digital systems. Curious by nature, I enjoy learning new technologies and turning ideas into working systems.
              </p>
              <p>
                I approach engineering not as a series of isolated tasks, but as the orchestration of complex ecosystems. Every component must justify its existence.
              </p>
            </div>

            <div>
              <p className="mb-6">
                My background in Electronics and Telecommunication provides a fundamental understanding of hardware, allowing me to build software that respects physical constraints while pushing boundaries.
              </p>
              <div className="p-4 border border-[#222428] bg-[#121416] font-mono text-xs text-[#e2e2e5]">
                <div className="text-[#6C8CFF] mb-1">// ENGINEERING PRINCIPLE</div>
                <div className="text-[#8e909f]">
                  "A system is only as robust as its weakest boundary. Design for failure modes before optimizing for happy paths."
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
