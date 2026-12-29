import { useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import styles from './homepage.module.css';

const projects = [
  { id: 'queue', name: 'PulseFlow', contribution: 'Benchmarked adaptive event processing against a FIFO baseline.', url: 'https://github.com/harsh07dev/VH26-Binary-Bandits/pull/3' },
  { id: 'diagnostic', name: 'C++ Diagnostic', contribution: 'Built compiler-error explanations for a VS Code extension.', url: 'https://github.com/shreeharijoshi/IBM-BOB-Hackathon-2.0' },
  { id: 'signal', name: 'OptiTriage', contribution: 'Built webcam signal processing for a screening research prototype.', url: '/projects/optitriage' },
] as const;

const signal = [19, 25, 34, 51, 76, 93, 67, 41, 28, 22, 25, 42, 57, 43, 31, 24, 18, 25, 42, 63, 87, 96, 65, 41, 24, 16];

export default function ProjectIndex() {
  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const active = projects[hovered ?? focused ?? 0];

  return (
    <section className={styles.indexSection} id="project-index" aria-labelledby="index-heading" data-scroll-reveal>
      <h2 id="index-heading" data-scroll-item>Project index</h2>
      <div className={styles.indexLayout} data-scroll-item>
        <ul className={styles.index}>
          {projects.map(({ name, contribution, url }, index) => {
            const Arrow = url.startsWith('/') ? ArrowRight : ArrowUpRight;
            return (
              <li key={name}>
                <a className={styles.indexRow} href={url}
                  onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(index); }}
                  onPointerLeave={() => setHovered(null)}
                  onFocus={event => {
                    if (!event.currentTarget.matches(':focus-visible')) return;
                    setHovered(null);
                    setFocused(index);
                  }}
                  onBlur={() => setFocused(null)}>
                  <div><h3>{name}</h3><p>{contribution}</p></div>
                  <span className={styles.projectLink}><Arrow aria-hidden="true" size={20} /></span>
                </a>
              </li>
            );
          })}
        </ul>
        <figure className={styles.indexPreview} data-preview={active.id} aria-hidden="true">
          <div className={styles.previewArtwork} key={active.id}>
            {active.id === 'queue' && (
              <div className={styles.queue}>
                <div><span>FIFO</span><i /><i /><i /><i /></div>
                <div><span>Adaptive</span><i /><i /><i /><i /></div>
              </div>
            )}
            {active.id === 'diagnostic' && (
              <div className={styles.diagnostic}>
                <code><span>error</span> <mark>no matching function</mark></code>
                <span className={styles.diagnosticRule} />
                <p>Check the argument types against the function signature.</p>
              </div>
            )}
            {active.id === 'signal' && (
              <div className={styles.signal}>
                {signal.map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}
              </div>
            )}
          </div>
          <figcaption>
            <span>{active.name}</span>
            <span>Illustration</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
