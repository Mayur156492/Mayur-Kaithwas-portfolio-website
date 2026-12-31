import { useEffect, useRef } from 'react';
import { scrollStore, type ChamberId } from '../scrollStore';
import styles from '../homepage.module.css';

const CHAMBER_LABELS: Record<ChamberId, string> = {
  hero: '01 // MONOLITH',
  about: '02 // PROFILE',
  work: '03 // EXHIBITS',
  index: '04 // ARCHIVE',
  contact: '05 // SIGNAL',
};

/**
 * Igloo-inspired precision technical corner telemetry HUD.
 * Mutates DOM text/transforms directly via RAF so it runs at 60fps
 * with zero React re-renders.
 */
export function HudTelemetry() {
  const chamberRef = useRef<HTMLSpanElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const coordRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      const pct = Math.round(scrollStore.progress * 100);
      if (chamberRef.current) {
        chamberRef.current.textContent = CHAMBER_LABELS[scrollStore.chamber];
      }
      if (pctRef.current) {
        pctRef.current.textContent = `${String(pct).padStart(3, '0')}%`;
      }
      if (fillRef.current) {
        fillRef.current.style.transform = `scaleX(${Math.max(0.02, scrollStore.progress)})`;
      }
      if (coordRef.current) {
        const px = scrollStore.pointerX.toFixed(2);
        const py = scrollStore.pointerY.toFixed(2);
        const vel = Math.abs(scrollStore.smoothVelocity).toFixed(2);
        coordRef.current.textContent = `VEC ${scrollStore.pointerX >= 0 ? '+' : ''}${px} / ${scrollStore.pointerY >= 0 ? '+' : ''}${py} · VEL ${vel}`;
      }
      raf = requestAnimationFrame(update);
    };
    raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <aside className={styles.hudTelemetry} aria-hidden="true">
      <div className={styles.hudCluster}>
        <span className={styles.hudCrosshair} />
        <span ref={chamberRef} className={styles.hudChamber}>01 // MONOLITH</span>
        <span className={styles.hudTrack}>
          <span ref={fillRef} className={styles.hudFill} />
        </span>
        <span ref={pctRef} className={styles.hudMetric}>000%</span>
      </div>
      <div className={styles.hudCoords}>
        <span ref={coordRef}>VEC +0.00 / +0.00 · VEL 0.00</span>
      </div>
    </aside>
  );
}
