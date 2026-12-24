import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface TextDecodeProps {
  text: string;
  durationMs?: number;
  className?: string;
}

const GLYPHS = '0123456789ABCDEF/:_-';

function buildDecodedFrame(target: string, progress: number, seed: number): string {
  const lockedCount = Math.floor(progress * target.length);
  let out = '';
  for (let i = 0; i < target.length; i++) {
    const ch = target[i];
    if (i < lockedCount || ch === ' ' || ch === '/') {
      out += ch;
    } else {
      const idx = (i * 7 + seed * 13) % GLYPHS.length;
      out += GLYPHS[idx];
    }
  }
  return out;
}

/**
 * Restrained one-time technical text decode (~300ms) for a single monospace telemetry label.
 * Zero layout shift (locks exact bounding box via invisible placeholder); screen readers
 * always receive the final readable text immediately; instant under prefers-reduced-motion.
 */
export const TextDecode: React.FC<TextDecodeProps> = ({
  text,
  durationMs = 300,
  className = '',
}) => {
  const isReducedMotion = useReducedMotion();
  const hasPlayedRef = useRef(false);
  const [displayText, setDisplayText] = useState<string>(() =>
    isReducedMotion ? text : buildDecodedFrame(text, 0, 1)
  );

  useEffect(() => {
    if (isReducedMotion || hasPlayedRef.current) {
      hasPlayedRef.current = true;
      setDisplayText(text);
      return;
    }

    const totalSteps = Math.max(4, Math.round(durationMs / 40));
    let step = 0;
    let raf1: number | null = null;
    let raf2: number | null = null;
    let timer: number | null = null;

    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        timer = window.setInterval(() => {
          step += 1;
          if (step >= totalSteps) {
            if (timer !== null) window.clearInterval(timer);
            hasPlayedRef.current = true;
            setDisplayText(text);
            return;
          }
          setDisplayText(buildDecodedFrame(text, step / totalSteps, step));
        }, Math.max(25, Math.round(durationMs / totalSteps)));
      });
    });

    return () => {
      if (raf1 !== null) cancelAnimationFrame(raf1);
      if (raf2 !== null) cancelAnimationFrame(raf2);
      if (timer !== null) window.clearInterval(timer);
    };
  }, [text, durationMs, isReducedMotion]);

  if (isReducedMotion) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={`relative inline-block ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="invisible select-none">
        {text}
      </span>
      <span aria-hidden="true" className="absolute inset-0 whitespace-nowrap">
        {displayText}
      </span>
    </span>
  );
};
