import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-[#222428] bg-[#08090A] py-12 px-6 md:px-16">
      <div className="max-w-[1440px] w-full mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex items-center gap-4">
          <div className="font-display text-xl font-bold tracking-tighter text-white">MAYUR</div>
          <span className="font-mono text-[10px] text-[#444653] uppercase tracking-widest border-l border-[#222428] pl-4">
            ENGINEERED SYSTEMS
          </span>
        </div>

        <div className="font-mono text-xs text-[#8e909f] uppercase tracking-widest">
          © 2026 MAYUR KAITHWAS
        </div>

        <div className="flex items-center gap-8 font-mono text-xs uppercase tracking-widest text-[#8e909f]">
          <a
            href="https://github.com/Mayur156492"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#6C8CFF] transition-colors"
          >
            GITHUB
          </a>
          <a
            href="https://www.linkedin.com/in/mayur-kaithwas-69241b385"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#6C8CFF] transition-colors"
          >
            LINKEDIN
          </a>
        </div>
      </div>
    </footer>
  );
};
