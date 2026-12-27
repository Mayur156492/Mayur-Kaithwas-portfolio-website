import { useEffect, useRef, useState, type PointerEvent } from 'react';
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

function resetArrow(event: PointerEvent<HTMLAnchorElement>) {
  event.currentTarget.style.removeProperty('--arrow-x');
  event.currentTarget.style.removeProperty('--arrow-y');
}

function pullArrow(event: PointerEvent<HTMLAnchorElement>) {
  if (event.pointerType !== 'mouse' || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
  const row = event.currentTarget;
  const bounds = row.getBoundingClientRect();
  row.style.setProperty('--arrow-x', ((event.clientX - bounds.right) / bounds.width * 13) + 'px');
  row.style.setProperty('--arrow-y', ((event.clientY - bounds.top) / bounds.height * 12 - 6) + 'px');
}

export default function HomepagePreview({ snapshot, onSnapshotChange }: { snapshot: number; onSnapshotChange: (index: number) => void }) {
  usePortfolioFonts();
  const [ready, setReady] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const work = useRef<HTMLElement>(null);
  const networkViewport = useRef<HTMLDivElement>(null);
  const networkController = useRef<ReturnType<typeof createScene> | null>(null);
  const [networkReady, setNetworkReady] = useState(false);
  const controller = useRef<ReturnType<typeof createScene> | null>(null);
  const snapshotRef = useRef(snapshot);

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

  useEffect(() => {
    const host = networkViewport.current;
    const chapter = host?.closest('[data-feature-chapter]');
    if (!host || !chapter || new URLSearchParams(location.search).has('schematic')) return;
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      let cancelled = false;
      let scroll: ScrollTrigger | undefined;
      const dispose = () => {
        scroll?.kill();
        networkController.current?.dispose();
        networkController.current = null;
      };
      const observer = new IntersectionObserver(async ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        try {
          const { createScene } = await import('./scene');
          if (cancelled) return;
          const scene = createScene(host, () => {
            dispose();
            setNetworkReady(false);
          }, undefined, { closeUp: true, onFirstFrame: () => setNetworkReady(true) });
          networkController.current = scene;
          scene.snapshot(1);
          scroll = ScrollTrigger.create({
            trigger: chapter,
            start: 'top bottom',
            end: 'top top',
            onUpdate: ({ progress }) => scene.scroll(progress * .48),
            onRefresh: ({ progress }) => scene.scroll(progress * .48),
          });
        } catch {
          dispose();
          setNetworkReady(false);
        }
      }, { rootMargin: '160px' });
      observer.observe(host);
      return () => {
        cancelled = true;
        observer.disconnect();
        dispose();
        setNetworkReady(false);
      };
    });
    return () => media.revert();
  }, []);

  const chooseSnapshot = (index: number) => {
    snapshotRef.current = index;
    onSnapshotChange(index);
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
          <h2 id="work-heading" tabIndex={-1}>Selected work</h2>
          <div className={styles.features}>
            <div className={styles.chapter} data-feature-chapter>
              <a className={`${styles.feature} ${styles.networkFeature}`} href="/__portfolio-v2/stratum">
                <div className={styles.featureCopy}>
                  <h3><span>Stratum</span></h3>
                  <p>How does one transaction change a network?</p>
                </div>
                <div className={styles.networkPanel} data-stratum-panel data-network-renderer={networkReady ? '3d' : 'diagram'}>
                  {!networkReady && <Diagram snapshot={1} />}
                  <div ref={networkViewport} className={styles.viewport} />
                </div>
                <div className={styles.featureFooter}>
                  <span className={styles.artCaption}>Snapshot 02 · New connection in lime · Synthetic data</span>
                  <span className={styles.projectLink}>Explore case study <span aria-hidden="true">→</span></span>
                </div>
              </a>
            </div>
            <div className={styles.chapter} data-feature-chapter>
              <a className={`${styles.feature} ${styles.planningFeature}`} href="/__portfolio-v2/punarnirman">
                <div className={styles.featureCopy}>
                  <h3 className={styles.planningTitle}><span>PUNARNIRMAN</span></h3>
                  <p>What gets built first?</p>
                </div>
                <div id="planning-origin" data-planning-panel className={styles.planningPanel}>
                  <PlanningSite delayed={false} angle={-35} />
                </div>
                <div className={styles.featureFooter}>
                  <span className={styles.artCaption}>Phase one · Illustrative site plan</span>
                  <span className={styles.projectLink}>Explore site study <span aria-hidden="true">→</span></span>
                </div>
              </a>
            </div>
          </div>
          <div className={styles.index}>
            {projects.map(({ name, contribution, url }) => (
              <a key={name} href={url} onPointerMove={pullArrow} onPointerLeave={resetArrow}>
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

