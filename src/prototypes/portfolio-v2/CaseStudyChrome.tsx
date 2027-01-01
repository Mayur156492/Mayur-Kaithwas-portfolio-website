import { useEffect, useRef, useState } from 'react';
import styles from './stratumStory.module.css';

/**
 * Razor-thin brushed-brass scroll progress rail pinned along the top viewport edge.
 * Mutates transform directly in RAF with zero React re-renders.
 */
export function CaseStudyScrollBar() {
  const fillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const sync = () => {
      raf = 0;
      const el = fillRef.current;
      if (!el) return;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / max));
      el.style.transform = `scaleX(${p.toFixed(4)})`;
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(sync);
    };
    sync();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className={styles.scrollTrack} aria-hidden="true">
      <div className={styles.scrollFill} ref={fillRef} />
    </div>
  );
}

/**
 * Editorial case study masthead heading with eyebrow tag and masked word-by-word
 * rising reveal matching the homepage's Hero choreography.
 */
export function CaseStudyHeading({
  id,
  number,
  category,
  title,
}: {
  id: string;
  number: string;
  category: string;
  title: string;
}) {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setRevealed(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const words = title.split(' ');

  return (
    <div className={styles.introTitleBlock}>
      <p className={styles.introEyebrow}>
        <span className={styles.introDot} aria-hidden="true" />
        Exhibit {number} · {category}
      </p>
      <h1 id={id} tabIndex={-1} data-revealed={revealed ? 'true' : undefined}>
        {words.map((word, idx) => (
          <span key={`${word}-${idx}`} className={styles.wordMask}>
            <span
              className={styles.wordInner}
              style={{ transitionDelay: `${80 + idx * 95}ms` }}
            >
              {word}
              {idx < words.length - 1 ? '\u00A0' : ''}
            </span>
          </span>
        ))}
      </h1>
    </div>
  );
}

/**
 * Monospace chapter index rule (`01 / 04 — QUESTION`) crowning each editorial story chapter.
 */
export function ChapterKicker({
  index,
  total,
  label,
}: {
  index: number;
  total: number;
  label: string;
}) {
  const current = String(index + 1).padStart(2, '0');
  const count = String(total).padStart(2, '0');
  return (
    <div className={styles.chapterKicker} aria-hidden="true">
      <span className={styles.chapterNum}>{current} / {count}</span>
      <span className={styles.chapterRule} />
      <span className={styles.chapterTag}>{label}</span>
    </div>
  );
}
