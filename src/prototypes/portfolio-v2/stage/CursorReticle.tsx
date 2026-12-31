import { useEffect, useRef, useState } from 'react';
import styles from '../homepage.module.css';

type CursorMode = 'default' | 'drag' | 'explore' | 'magnetic';

const LABELS: Record<CursorMode, string> = {
  default: '',
  drag: 'DRAG ⇄',
  explore: 'EXPLORE ↗',
  magnetic: '',
};

/**
 * Damped precision reticle inspired by Lusion & Aristide Benoist.
 * Runs entirely in RAF via direct transform mutations (zero React re-renders per frame)
 * and only mounts on fine-pointer desktop devices with motion enabled.
 */
export function CursorReticle({ routeKey }: { routeKey?: string }) {
  const [enabled, setEnabled] = useState(false);
  const ringRef = useRef<HTMLDivElement>(null);
  const pipRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setEnabled(finePointer.matches && !reduced.matches);
    sync();
    finePointer.addEventListener('change', sync);
    reduced.addEventListener('change', sync);
    return () => {
      finePointer.removeEventListener('change', sync);
      reduced.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    const ring = ringRef.current;
    const label = labelRef.current;
    if (ring) {
      ring.dataset.mode = 'default';
      delete ring.dataset.pressing;
    }
    if (label) label.textContent = '';
  }, [routeKey]);

  useEffect(() => {
    if (!enabled) return;

    let visible = false;
    let mode: CursorMode = 'default';
    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let pipX = -100;
    let pipY = -100;
    let pressing = false;
    let magnetEl: HTMLElement | null = null;
    let raf = 0;

    const applyMode = (nextMode: CursorMode) => {
      if (nextMode === mode) return;
      mode = nextMode;
      const ring = ringRef.current;
      const label = labelRef.current;
      if (ring) ring.dataset.mode = mode;
      if (label) label.textContent = LABELS[mode];
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetX = e.clientX;
      targetY = e.clientY;

      if (!visible) {
        visible = true;
        ringX = targetX;
        ringY = targetY;
        pipX = targetX;
        pipY = targetY;
        if (ringRef.current) ringRef.current.dataset.visible = 'true';
        if (pipRef.current) pipRef.current.dataset.visible = 'true';
      }

      const el = (e.target as Element | null)?.closest<HTMLElement>('[data-cursor]');
      const attr = el?.dataset.cursor as CursorMode | undefined;
      if (attr && (attr === 'drag' || attr === 'explore' || attr === 'magnetic')) {
        applyMode(attr);
        magnetEl = attr === 'magnetic' ? el ?? null : null;
      } else {
        applyMode('default');
        magnetEl = null;
      }
    };

    const onPointerDown = () => {
      pressing = true;
      if (ringRef.current) ringRef.current.dataset.pressing = 'true';
    };

    const onPointerUp = () => {
      pressing = false;
      if (ringRef.current) delete ringRef.current.dataset.pressing;
    };

    const onPointerLeave = () => {
      visible = false;
      magnetEl = null;
      applyMode('default');
      if (ringRef.current) delete ringRef.current.dataset.visible;
      if (pipRef.current) delete pipRef.current.dataset.visible;
    };

    const tick = () => {
      let desiredX = targetX;
      let desiredY = targetY;

      // Subtle magnetic pull toward center of bracketed CTAs/buttons
      if (magnetEl && mode === 'magnetic') {
        const rect = magnetEl.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        desiredX = targetX + (cx - targetX) * 0.28;
        desiredY = targetY + (cy - targetY) * 0.28;
      }

      ringX += (desiredX - ringX) * 0.16;
      ringY += (desiredY - ringY) * 0.16;
      pipX += (targetX - pipX) * 0.42;
      pipY += (targetY - pipY) * 0.42;

      if (ringRef.current) {
        const pressScale = pressing ? 0.88 : 1;
        ringRef.current.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${pressScale})`;
      }
      if (pipRef.current) {
        pipRef.current.style.transform = `translate3d(${pipX.toFixed(1)}px, ${pipY.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }

      raf = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onPointerLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className={styles.cursorLayer} aria-hidden="true">
      <div ref={ringRef} className={styles.cursorRing} data-mode="default">
        <span ref={labelRef} className={styles.cursorLabel} />
      </div>
      <div ref={pipRef} className={styles.cursorPip} />
    </div>
  );
}
