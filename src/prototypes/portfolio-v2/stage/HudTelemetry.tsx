import { useEffect, useRef, useState } from 'react';
import { scrollStore, type ChamberId } from '../scrollStore';
import { soundEngine } from '../audio/soundEngine';
import styles from '../homepage.module.css';

const CHAMBER_LABELS: Record<ChamberId, string> = {
  hero: '01 // MONOLITH',
  about: '02 // PROFILE',
  work: '03 // EXHIBITS',
  index: '04 // ARCHIVE',
  contact: '05 // SIGNAL',
};

/**
 * Igloo-inspired precision technical corner telemetry HUD with interactive
 * monolith strata explode/reset control.
 */
export function HudTelemetry() {
  const chamberRef = useRef<HTMLSpanElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const coordRef = useRef<HTMLSpanElement>(null);
  const [exploded, setExploded] = useState(() => scrollStore.manualExplode);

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

  const toggleExplode = () => {
    const next = !exploded;
    scrollStore.manualExplode = next;
    if (!next) {
      scrollStore.heroOrbitYaw = 0;
      scrollStore.heroOrbitPitch = 0;
    }
    setExploded(next);
    soundEngine.playToggle(next);
  };

  return (
    <aside className={styles.hudTelemetry} aria-label="Stage telemetry and controls">
      <div className={styles.hudCluster}>
        <span className={styles.hudCrosshair} aria-hidden="true" />
        <span ref={chamberRef} className={styles.hudChamber}>01 // MONOLITH</span>
        <span className={styles.hudTrack} aria-hidden="true">
          <span ref={fillRef} className={styles.hudFill} />
        </span>
        <span ref={pctRef} className={styles.hudMetric}>000%</span>
        <button
          type="button"
          className={styles.hudAction}
          aria-pressed={exploded}
          data-cursor="magnetic"
          onClick={toggleExplode}
        >
          {exploded ? 'COLLAPSE' : 'EXPLODE'}
        </button>
      </div>
      <div className={styles.hudCoords} aria-hidden="true">
        <span ref={coordRef}>VEC +0.00 / +0.00 · VEL 0.00</span>
      </div>
    </aside>
  );
}
