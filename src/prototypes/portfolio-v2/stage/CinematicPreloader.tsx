import { useEffect, useState } from 'react';
import { scrollStore } from '../scrollStore';
import styles from '../homepage.module.css';

let preloaderPlayed = false;

export function markPreloaderSeen() {
  preloaderPlayed = true;
  scrollStore.entered = true;
  try {
    sessionStorage.setItem('mk_preloader_done', '1');
  } catch {
    // Ignore storage restrictions
  }
}

function hasPlayedInSession(): boolean {
  if (preloaderPlayed) return true;
  try {
    if (sessionStorage.getItem('mk_preloader_done') === '1') {
      preloaderPlayed = true;
      return true;
    }
  } catch {
    // Ignore storage restrictions
  }
  return false;
}

/**
 * Brisk architectural preloader (00% -> 100%).
 * Runs once per browser session on initial Hero entry, skips cleanly on in-app
 * returns from case studies or deep hash links.
 */
export function CinematicPreloader({ onComplete }: { onComplete?: () => void }) {
  const [phase, setPhase] = useState<'loading' | 'exiting' | 'done'>(() => {
    if (typeof window === 'undefined' || hasPlayedInSession() || window.location.hash === '#work') {
      markPreloaderSeen();
      return 'done';
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      markPreloaderSeen();
      return 'done';
    }
    return 'loading';
  });
  const [pct, setPct] = useState(0);

  useEffect(() => {
    if (phase !== 'loading') {
      onComplete?.();
      return;
    }

    let raf = 0;
    let exitTimer = 0;
    let fontsReady = false;
    const start = performance.now();
    const minDuration = 820;

    void document.fonts?.ready.then(() => {
      fontsReady = true;
    });

    const tick = (now: number) => {
      const elapsed = now - start;
      const raw = Math.min(1, elapsed / minDuration);
      // Smooth ease-out progress curve that waits briefly at 94% if fonts aren't settled yet
      const eased = 1 - (1 - raw) ** 3;
      const capped = fontsReady || elapsed > 1200 ? eased : Math.min(0.94, eased);
      const nextPct = Math.round(capped * 100);
      setPct(nextPct);

      if (capped >= 1) {
        markPreloaderSeen();
        setPhase('exiting');
        onComplete?.();
        exitTimer = window.setTimeout(() => setPhase('done'), 620);
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(exitTimer);
    };
  }, [phase, onComplete]);

  if (phase === 'done') return null;

  return (
    <div
      className={styles.preloader}
      data-exiting={phase === 'exiting' ? 'true' : undefined}
      aria-hidden="true"
    >
      <div className={styles.preloaderFrame}>
        <div className={styles.preloaderTop}>
          <span>Mayur Kaithwas</span>
        </div>
        <div className={styles.preloaderCenter}>
          <span className={styles.preloaderDigits}>{String(pct).padStart(3, '0')}</span>
          <span className={styles.preloaderUnit}>%</span>
        </div>
        <div className={styles.preloaderTrack}>
          <span className={styles.preloaderFill} style={{ transform: `scaleX(${Math.max(0.02, pct / 100)})` }} />
        </div>
      </div>
    </div>
  );
}
