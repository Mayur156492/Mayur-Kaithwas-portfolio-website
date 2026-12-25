import { useEffect, useRef } from 'react';
import { useReducedMotion } from './useReducedMotion';

interface UseMagneticOptions {
  /** Max pixel shift of the outer button/link frame. Default: 3.5 */
  outerMax?: number;
  /** Max pixel shift of the inner text/icon layer (relative to outer). Default: 3 */
  innerMax?: number;
  /** Optional dependency key to re-attach listeners when the target element mounts conditionally. */
  rebindKey?: unknown;
}

/**
 * Restrained dual-layer magnetic pointer interaction for high-intent CTAs.
 * - Zero React re-renders (writes GPU translate3d directly to DOM nodes).
 * - Automatically disabled on touch/coarse pointers and under prefers-reduced-motion.
 */
export function useMagnetic<
  OuterEl extends HTMLElement = HTMLButtonElement,
  InnerEl extends HTMLElement = HTMLSpanElement,
>(options: UseMagneticOptions = {}) {
  const { outerMax = 3.5, innerMax = 3, rebindKey } = options;
  const isReducedMotion = useReducedMotion();
  const outerRef = useRef<OuterEl | null>(null);
  const innerRef = useRef<InnerEl | null>(null);

  useEffect(() => {
    const outer = outerRef.current;
    if (!outer) return;

    const COLOR_TRANSITION =
      'background-color 180ms cubic-bezier(0.19, 1, 0.22, 1), border-color 180ms cubic-bezier(0.19, 1, 0.22, 1), color 180ms cubic-bezier(0.19, 1, 0.22, 1)';

    const reset = (immediate: boolean) => {
      const inner = innerRef.current;
      outer.style.transition = immediate
        ? ''
        : `transform 300ms cubic-bezier(0.22, 1, 0.36, 1), ${COLOR_TRANSITION}`;
      outer.style.transform = '';
      if (inner) {
        inner.style.transition = immediate
          ? ''
          : 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)';
        inner.style.transform = '';
      }
    };

    if (isReducedMotion) {
      reset(true);
      return;
    }

    const handleMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const rect = outer.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));

      outer.style.transition = `transform 110ms cubic-bezier(0.22, 1, 0.36, 1), ${COLOR_TRANSITION}`;
      outer.style.transform = `translate3d(${(nx * outerMax).toFixed(2)}px, ${(ny * outerMax).toFixed(2)}px, 0)`;

      const inner = innerRef.current;
      if (inner) {
        inner.style.transition = 'transform 110ms cubic-bezier(0.22, 1, 0.36, 1)';
        inner.style.transform = `translate3d(${(nx * innerMax).toFixed(2)}px, ${(ny * innerMax).toFixed(2)}px, 0)`;
      }
    };

    const handleLeave = () => reset(false);

    outer.addEventListener('pointermove', handleMove, { passive: true });
    outer.addEventListener('pointerleave', handleLeave, { passive: true });
    outer.addEventListener('blur', handleLeave);

    return () => {
      outer.removeEventListener('pointermove', handleMove);
      outer.removeEventListener('pointerleave', handleLeave);
      outer.removeEventListener('blur', handleLeave);
      reset(true);
    };
  }, [isReducedMotion, outerMax, innerMax, rebindKey]);

  return { outerRef, innerRef };
}
