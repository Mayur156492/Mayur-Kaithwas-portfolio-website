import React from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface OdometerNumberProps {
  value: number;
  pad?: number;
  suffix?: string;
  className?: string;
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

/**
 * Pure CSS transform digit-reel odometer for discrete telemetry values.
 * Supported domain: non-negative finite integers (negatives/non-finite clamp to 0; decimals round).
 * Zero RAF loops; screen readers receive the complete formatted value via sr-only.
 */
export const OdometerNumber: React.FC<OdometerNumberProps> = ({
  value,
  pad = 0,
  suffix = '',
  className = '',
}) => {
  const isReducedMotion = useReducedMotion();
  const safeInt = Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  const safePad = Number.isFinite(pad) ? Math.max(0, Math.floor(pad)) : 0;
  const rawDigits = String(safeInt).padStart(safePad, '0');
  const formatted = `${rawDigits}${suffix}`;

  if (isReducedMotion) {
    return (
      <span className={`font-telemetry inline-flex items-baseline ${className}`}>
        {formatted}
      </span>
    );
  }

  return (
    <span className={`font-telemetry inline-flex items-baseline ${className}`}>
      <span className="sr-only">{formatted}</span>
      <span aria-hidden="true" className="inline-flex items-baseline">
        {rawDigits.split('').map((char, idx) => {
          const digit = Number(char);
          if (Number.isNaN(digit)) {
            return (
              <span key={`c-${idx}`} className="leading-none">
                {char}
              </span>
            );
          }

          return (
            <span
              key={`d-${rawDigits.length - idx}`}
              className="relative inline-block h-[1em] w-[1ch] overflow-hidden align-baseline leading-none"
            >
              <span
                className="flex flex-col leading-none transition-transform duration-200 ease-out"
                style={{ transform: `translateY(-${digit * 10}%)` }}
              >
                {DIGITS.map((d) => (
                  <span key={d} className="block h-[1em] leading-none">
                    {d}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
        {suffix && <span className="leading-none">{suffix}</span>}
      </span>
    </span>
  );
};
