import React from 'react';
import { ArrowUpRight, Github, Linkedin, Terminal } from 'lucide-react';

export const ContactSection: React.FC = () => {
  return (
    <section id="contact" className="py-24 md:py-36 px-6 md:px-16 border-t border-[#222428] bg-[#0c0e10]">
      <div className="max-w-[1440px] w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-16">
        {/* Section Index Marker */}
        <div className="md:col-span-3">
          <div className="sticky top-28">
            <span className="font-mono text-xs text-[#8e909f] uppercase tracking-widest block mb-2">
              05 // CONTACT &amp; CONNECT
            </span>
            <div className="w-8 h-[1px] bg-[#6C8CFF] mt-2 mb-4"></div>
            <span className="font-mono text-[11px] text-[#858999] uppercase tracking-wider block">
              COMMUNICATION CHANNELS
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="md:col-span-9">
          <h2 className="font-display text-3xl md:text-4xl lg:text-5xl font-semibold text-white mb-6 tracking-tight leading-[1.1]">
            Let's Engineer <br />
            <span className="text-[#6C8CFF]">Intelligent Systems</span> Together.
          </h2>

          <p className="font-sans text-base md:text-[18px] text-[#8e909f] leading-[1.65] mb-12 max-w-2xl font-normal">
            Interested in building complex software architectures, edge computer vision pipelines, or embedded hardware solutions? Connect via official engineering channels.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl font-mono text-xs mb-12">
            <a
              id="contact-github-link"
              href="https://github.com/Mayur156492"
              target="_blank"
              rel="noopener noreferrer"
              className="p-6 border border-[#222428] bg-[#08090A] hover:border-[#6C8CFF] text-[#e2e2e5] hover:text-[#6C8CFF] transition-all flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <Github className="w-5 h-5 text-[#8e909f] group-hover:text-[#6C8CFF]" />
                <div>
                  <div className="font-bold text-white uppercase">GITHUB</div>
                  <div className="text-[10px] text-[#8e909f]">@Mayur156492</div>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#8e909f] group-hover:text-[#6C8CFF] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </a>

            <a
              id="contact-linkedin-link"
              href="https://www.linkedin.com/in/mayur-kaithwas-69241b385"
              target="_blank"
              rel="noopener noreferrer"
              className="p-6 border border-[#222428] bg-[#08090A] hover:border-[#6C8CFF] text-[#e2e2e5] hover:text-[#6C8CFF] transition-all flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <Linkedin className="w-5 h-5 text-[#8e909f] group-hover:text-[#6C8CFF]" />
                <div>
                  <div className="font-bold text-white uppercase">LINKEDIN</div>
                  <div className="text-[10px] text-[#8e909f]">Mayur Kaithwas</div>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#8e909f] group-hover:text-[#6C8CFF] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </a>
          </div>

            <div className="p-4 border border-[#222428] bg-[#08090A] max-w-xl font-mono text-[11px] text-[#8e909f] flex items-center gap-3">
            <Terminal className="w-4 h-4 text-[#6C8CFF] shrink-0" aria-hidden="true" />
            <span>LOCATED IN INDIA // OPEN TO GLOBAL SYSTEMS ENGINEERING COLLABORATIONS</span>
          </div>
        </div>
      </div>
    </section>
  );
};
