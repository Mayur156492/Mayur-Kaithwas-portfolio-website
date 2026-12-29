import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight } from 'lucide-react';
import { CONTACT_LINKS } from '../../config/contact';
import { Diagram } from './StratumDiagram';
import ProjectIndex from './ProjectIndex';
import { usePortfolioFonts } from './usePortfolioFonts';
import { PlanningSite } from './PlanningSite';
import type { createScene } from './scene';
import styles from './homepage.module.css';

gsap.registerPlugin(ScrollTrigger);

const WaveSheetBackground = lazy(() => import('./WaveSheetBackground'));

export default function HomepagePreview({ snapshot, onSnapshotChange }: { snapshot: number; onSnapshotChange: (index: number) => void }) {
  usePortfolioFonts();
  const [ready, setReady] = useState(false);
  const intro = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const networkViewport = useRef<HTMLDivElement>(null);
  const networkController = useRef<ReturnType<typeof createScene> | null>(null);
  const [networkReady, setNetworkReady] = useState(false);
  const controller = useRef<ReturnType<typeof createScene> | null>(null);
  const snapshotRef = useRef(snapshot);

  useEffect(() => {
    const openingCopy = intro.current;
    if (!openingCopy) return;
    const media = gsap.matchMedia(openingCopy);
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('[data-name]', { yPercent: 110, duration: .69, stagger: .075, ease: 'power3.out' });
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
        <Suspense fallback={<div className={styles.waveSheet} aria-hidden="true" />}>
          <WaveSheetBackground className={styles.waveSheet} />
        </Suspense>
        <header className={styles.header}>
          <a href="#top" className={styles.signature}>Mayur Kaithwas</a>
          <nav aria-label="Main navigation">
            <a className={styles.textLink} href="#work">Work</a>
            <a className={styles.textLink} href="#about">About</a>
          </nav>
        </header>
        <div className={styles.hero}>
          <div className={styles.intro} ref={intro}>
            <h1 id="profile-name" aria-label="Mayur Kaithwas">
              <span className={styles.nameMask}><span data-name>Mayur</span></span>{' '}
              <span className={styles.nameMask}><span data-name>Kaithwas</span></span>
            </h1>
            <p>Computer engineering student building tools for exploring data and complex systems.</p>
            <a className={styles.action} href="#work">Explore my work <ArrowDown aria-hidden="true" size={17} /></a>
          </div>
          <figure className={styles.experiment}>
            <figcaption className={styles.figureHeader}><span>Stratum <span className={styles.figureDetail}>/ Network experiment</span></span><span>Synthetic data</span></figcaption>
            <div className={styles.stage} data-renderer={ready ? '3d' : 'diagram'}>
              {!ready && <Diagram snapshot={snapshot} />}
              <div ref={viewport} className={styles.viewport} />
            </div>
            <div className={styles.sceneFooter}>
              <div className={styles.controls} role="group" aria-label="Compare network snapshots" data-snapshot={snapshot}>
                {['Baseline', 'New connection'].map((label, index) => (
                  <label key={label}>
                    <input type="radio" name="hero-network-snapshot" checked={snapshot === index} onChange={() => chooseSnapshot(index)} />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              <p className={styles.readout} role="status">
                {snapshot === 0 ? 'The network before a new transaction.' : 'The new link completes the highlighted cluster.'}
              </p>
            </div>
          </figure>
        </div>
      </section>
      <main className={styles.content}>
        <section id="work" className={styles.work} aria-labelledby="work-heading">
          <div className={styles.sectionHeader}>
            <h2 id="work-heading" tabIndex={-1}>Selected work</h2>
            <a className={styles.textLink} href="#project-index">Project index <ArrowDown aria-hidden="true" size={15} /></a>
          </div>
          <div className={styles.features}>
            <div className={styles.chapter} data-feature-chapter>
              <a className={styles.feature} href="/__portfolio-v2/stratum" aria-labelledby="featured-stratum" aria-describedby="stratum-summary">
                <div className={`${styles.featureVisual} ${styles.networkPanel}`} data-stratum-panel data-network-renderer={networkReady ? '3d' : 'diagram'}>
                  <span className={styles.visualLabel}>Network analysis</span>
                  {!networkReady && <Diagram snapshot={1} />}
                  <div ref={networkViewport} className={styles.viewport} />
                </div>
                <div className={styles.featureCopy}>
                  <div><h3 id="featured-stratum">Stratum</h3><p id="stratum-summary">How does one transaction change a network?</p></div>
                  <span className={styles.projectLink}><ArrowRight aria-hidden="true" size={22} /></span>
                </div>
              </a>
            </div>
            <div className={styles.chapter} data-feature-chapter>
              <a className={styles.feature} href="/__portfolio-v2/punarnirman" aria-labelledby="featured-planning" aria-describedby="planning-summary">
                <div id="planning-origin" data-planning-panel className={`${styles.featureVisual} ${styles.planningPanel}`}>
                  <span className={styles.visualLabel}>Planning simulation</span>
                  <PlanningSite delayed={false} angle={-35} />
                </div>
                <div className={styles.featureCopy}>
                  <div><h3 id="featured-planning">Punarnirman</h3><p id="planning-summary">What gets built first?</p></div>
                  <span className={styles.projectLink}><ArrowRight aria-hidden="true" size={22} /></span>
                </div>
              </a>
            </div>
          </div>
        </section>
        <ProjectIndex />
      </main>
      <footer id="about" className={styles.about} aria-labelledby="about-heading">
        <div className={styles.aboutInner}>
          <img className={styles.portrait} src="/portrait.jpg" alt="" loading="lazy" />
          <div className={styles.aboutCopy}>
            <h2 id="about-heading">About me</h2>
            <p>I study computer engineering at VIT Pune. I build software that makes complex systems easier to inspect and understand.</p>
            <div className={styles.aboutLinks}>
              <a className={styles.textLink} href={CONTACT_LINKS.github.url}>GitHub <ArrowUpRight aria-hidden="true" size={16} /></a>
              <a className={styles.textLink} href={CONTACT_LINKS.linkedin.url}>LinkedIn <ArrowUpRight aria-hidden="true" size={16} /></a>
            </div>
          </div>
          <a className={styles.textLink} href="#top">Back to top <ArrowUp aria-hidden="true" size={16} /></a>
        </div>
      </footer>
    </div>
  );
}

