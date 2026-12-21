import React from 'react';

interface AnimatedCheckmarkProps {
  className?: string;
}

/**
 * One-shot inline SVG checkmark using CSS stroke-dashoffset draw (~240ms).
 * Decorative only (aria-hidden); reduced-motion renders the completed stroke immediately.
 */
export const AnimatedCheckmark: React.FC<AnimatedCheckmarkProps> = ({
  className = 'w-3.5 h-3.5',
}) => {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M3 8.5L6.5 12L13 4.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="square"
        strokeLinejoin="miter"
        className="checkmark-draw-path"
      />
    </svg>
  );
};
