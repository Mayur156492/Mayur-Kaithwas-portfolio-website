import React from 'react';

/**
 * Spatial Blueprint architectural hairline grid overlay.
 * Pure CSS, zero JS/RAF loops, pointer-events-none, aria-hidden.
 * Renders a 4-column structural grid on desktop (2-column on mobile)
 * with subtle registration ticks aligned to the 1440px content frame.
 */
export const BlueprintGridOverlay: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[15] pointer-events-none select-none overflow-hidden"
    >
      <div className="relative h-full w-full max-w-[1440px] mx-auto px-6 md:px-12">
        {/* 2-column mobile / 4-column desktop vertical structural hairlines */}
        <div className="h-full w-full grid grid-cols-2 md:grid-cols-4 border-x blueprint-column-line">
          <div className="h-full border-r blueprint-column-line" />
          <div className="h-full hidden md:block border-r blueprint-column-line" />
          <div className="h-full hidden md:block border-r blueprint-column-line" />
          <div className="h-full" />
        </div>

        {/* Subtle architectural registration marks along top & bottom frame margins */}
        <span
          className="blueprint-tick hidden md:block absolute top-[72px] left-12 -translate-x-1/2 -translate-y-1/2 font-mono text-[10px] leading-none"
        >
          +
        </span>
        <span
          className="blueprint-tick hidden md:block absolute top-[72px] right-12 translate-x-1/2 -translate-y-1/2 font-mono text-[10px] leading-none"
        >
          +
        </span>
        <span
          className="blueprint-tick hidden md:block absolute bottom-6 left-12 -translate-x-1/2 translate-y-1/2 font-mono text-[10px] leading-none"
        >
          +
        </span>
        <span
          className="blueprint-tick hidden md:block absolute bottom-6 right-12 translate-x-1/2 translate-y-1/2 font-mono text-[10px] leading-none"
        >
          +
        </span>
      </div>
    </div>
  );
};
