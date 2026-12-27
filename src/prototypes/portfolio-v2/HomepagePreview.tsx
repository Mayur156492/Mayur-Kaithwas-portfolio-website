import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Diagram } from './StratumDiagram';
import { usePortfolioFonts } from './usePortfolioFonts';
import { PlanningSite } from './PlanningSite';
import type { createScene } from './scene';
import styles from './homepage.module.css';

gsap.registerPlugin(ScrollTrigger);

const projects = [
  { name: 'PulseFlow', contribution: 'Benchmarked adaptive event processing against a FIFO baseline.', url: 'https://github.com/harsh07dev/VH26-Binary-Bandits/pull/3' },
  { name: 'C++ Diagnostic', contribution: 'Built compiler-error explanations for a VS Code extension.', url: 'https://github.com/shreeharijoshi/IBM-BOB-Hackathon-2.0' },
  { name: 'OptiTriage', contribution: 'Built webcam signal processing for a screening research prototype.', url: '/projects/optitriage' },
];

export default function HomepagePreview() {
  usePortfolioFonts();
  const [snapshot, setSnapshot] = useState(0);
  const [ready, setReady] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const work = useRef<HTMLElement>(null);
  const controller = useRef<ReturnType<typeof createScene> | null>(null);
  const snapshotRef = useRef(0);

  useEffect(() => {
    const section = work.current;
    const opening = section?.closest('main')?.previousElementSibling;
    if (!section || !opening) return;
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const words = opening.querySelectorAll('[data-name]');
      gsap.from(words, { yPercent: 110, duration: .95, stagger: .11, ease: 'power4.out' });
      gsap.from(opening.querySelector('figcaption'), { opacity: 0, duration: .65, delay: .35 });
      gsap.to(opening, {
        y: () => opening.clientHeight * .23, ease: 'none',
        scrollTrigger: { trigger: opening, start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
      });
      for (const art of section.querySelectorAll<HTMLElement>('[data-project-art]')) {
        const row = art.parentElement;
        const trigger = { trigger: row, start: 'top 98%', end: 'center 65%', scrub: true };
        const canvas = art.querySelector('canvas');
        if (canvas) gsap.from(canvas, { scale: 1.16, yPercent: 3, ease: 'none', scrollTrigger: trigger });
        gsap.from(art.querySelector('div'), {
          clipPath: 'inset(0% 0% 20% 8%)', ease: 'none', scrollTrigger: trigger,
        });
      }
    });
    return () => media.revert();
  }, []);

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let generation = 0;
    let scroll: ScrollTrigger | undefined;
    const removeScene = () => {
      scroll?.kill();
      scroll = undefined;
      controller.current?.dispose();
      controller.current = null;
    };
    const init = async () => {
      const current = ++generation;
      removeScene();
      setReady(false);
      if (media.matches || new URLSearchParams(location.search).has('schematic')) return;
      try {
        const { createScene } = await import('./scene');
        if (generation !== current || !viewport.current) return;
        const scene = createScene(viewport.current, () => {
          removeScene();
          setReady(false);
        });
        controller.current = scene;
        scene.snapshot(snapshotRef.current);
        scroll = ScrollTrigger.create({
          trigger: viewport.current,
          start: 'clamp(top 38%)',
          end: 'bottom 42%',
          onUpdate: ({ progress }) => scene.scroll(progress),
          onRefresh: ({ progress }) => scene.scroll(progress),
        });
        setReady(true);
      } catch {
        removeScene();
        setReady(false);
      }
    };
    void init();
    media.addEventListener('change', init);
    return () => {
      generation++;
      media.removeEventListener('change', init);
      removeScene();
    };
  }, []);

  const chooseSnapshot = (index: number) => {
    snapshotRef.current = index;
    setSnapshot(index);
    controller.current?.snapshot(index);
  };

  return (
    <div className={styles.page} id="top">
      <a className={styles.skip} href="#work">Skip to selected work</a>
      <section className={styles.opening} aria-labelledby="profile-name">
        <header className={styles.header}>
          <a href="#top" className={styles.signature}>Mayur Kaithwas</a>
          <nav aria-label="Main navigation"><a href="#work">Work</a><a href="#about">About</a></nav>
        </header>
        <div className={styles.hero}>
          <div className={styles.intro}>
            <h1 id="profile-name" aria-label="Mayur Kaithwas"><span className={styles.nameMask}><span data-name>Mayur</span></span>{' '}<span className={styles.nameMask}><span data-name>Kaithwas</span></span></h1>
            <div className={styles.introDetails}>
              <p>Computer engineering student working across data, interfaces, and simulation.</p>
              <a className={styles.action} href="#work">View work <span aria-hidden="true">↘</span></a>
            </div>
          </div>
          <figure className={styles.experiment}>
            <figcaption className={styles.figureHeader}><span>Stratum</span><span>Synthetic data</span></figcaption>
            <div className={styles.stage} data-renderer={ready ? '3d' : 'diagram'}>
              {!ready && <Diagram snapshot={snapshot} />}
              <div ref={viewport} className={styles.viewport} />
            </div>
            <div className={styles.sceneFooter}>
              <div className={styles.controls} role="group" aria-label="Compare network snapshots">
                {[0, 1].map(index => (
                  <button key={index} type="button" aria-pressed={snapshot === index} onClick={() => chooseSnapshot(index)}>
                    Snapshot 0{index + 1}
                  </button>
                ))}
              </div>
              <p className={styles.readout} role="status">
                {snapshot === 0 ? 'Baseline network before the new connection.' : 'A new connection completes the highlighted cluster.'}
              </p>
            </div>
          </figure>
        </div>
      </section>
      <main className={styles.content}>
        <section id="work" ref={work} aria-labelledby="work-heading">
          <h2 id="work-heading">Selected work</h2>
          <div className={styles.features}>
            <a className={styles.feature} href="/__portfolio-v2/stratum">
              <div className={styles.featureCopy}>
                <h3>Stratum</h3>
                <p>I built network analysis modules and generated synthetic transactions for testing.</p>
                <span className={styles.projectLink}>Explore case study <span aria-hidden="true">→</span></span>
              </div>
              <div className={styles.featureArt} data-project-art>
                <div className={styles.artFrame}><Diagram snapshot={snapshot} light /></div>
                <span className={styles.artCaption}>Snapshot 0{snapshot + 1} · Synthetic data</span>
              </div>
            </a>
            <a className={styles.feature} href="/__portfolio-v2/punarnirman">
              <div className={styles.featureCopy}>
                <h3 className={styles.planningTitle}>PUNARNIRMAN</h3>
                <p>I built the map interface for exploring redevelopment proposals and comparing construction phases.</p>
                <span className={styles.projectLink}>Explore site study <span aria-hidden="true">→</span></span>
              </div>
              <div className={styles.featureArt} data-project-art>
                <div id="planning-origin" data-planning-panel className={styles.planningPanel}><PlanningSite delayed={false} angle={-35} /></div>
                <span className={styles.artCaption}>Illustrative site plan</span>
              </div>
            </a>
          </div>
          <div className={styles.index}>
            {projects.map(({ name, contribution, url }) => (
              <a key={name} href={url}>
                <h3>{name}</h3><p>{contribution}</p><span aria-hidden="true">{url.startsWith('/') ? '→' : '↗'}</span>
              </a>
            ))}
          </div>
        </section>
        <section id="about" className={styles.about} aria-labelledby="about-heading">
          <h2 id="about-heading">About</h2>
          <p>I study computer engineering at VIT Pune. I build software that makes complex systems easier to inspect and understand.</p>
          <a href="https://github.com/Mayur156492">GitHub <span aria-hidden="true">↗</span></a>
        </section>
      </main>
    </div>
  );
}

