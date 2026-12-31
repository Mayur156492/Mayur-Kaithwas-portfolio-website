import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { Diagram } from './StratumDiagram';
import MotionFooter from './MotionFooter';
import ParticleHeading from './ParticleHeading';
import ProjectIndex from './ProjectIndex';
import { usePortfolioFonts } from './usePortfolioFonts';
import { PlanningSite } from './PlanningSite';
import { HudTelemetry } from './stage/HudTelemetry';
import { scrollStore } from './scrollStore';
import type { createScene } from './scene';
import styles from './homepage.module.css';

gsap.registerPlugin(ScrollTrigger);

const PortfolioStage = lazy(() => import('./stage/PortfolioStage'));

export default function HomepagePreview() {
  usePortfolioFonts();
  const page = useRef<HTMLDivElement>(null);
  const networkViewport = useRef<HTMLDivElement>(null);
  const networkController = useRef<ReturnType<typeof createScene> | null>(null);
  const [networkReady, setNetworkReady] = useState(false);

  useEffect(() => {
    const root = page.current;
    if (!root) return;
    const media = gsap.matchMedia(root);
    media.add('(prefers-reduced-motion: no-preference)', () => {
      root.querySelectorAll('[data-scroll-reveal]').forEach(trigger => {
        gsap.from(trigger.querySelectorAll('[data-scroll-item]'), {
          y: 34,
          opacity: 0.72,
          stagger: 0.1,
          ease: 'power2.out',
          scrollTrigger: { trigger, start: 'top 94%', end: 'top 56%', scrub: true },
        });
      });
    });
    return () => media.revert();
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

  return (
    <div className={styles.page} id="top" ref={page}>
      <Suspense fallback={null}>
        <PortfolioStage />
      </Suspense>
      <HudTelemetry />

      <div className={styles.stageForeground}>
        <a className={styles.skip} href="#work">Skip to selected work</a>
        <section className={styles.opening} aria-labelledby="profile-name">
          <header className={styles.header}>
            <a href="#top" className={styles.signature}>Mayur Kaithwas</a>
            <nav aria-label="Main navigation">
              <a className={styles.textLink} href="#about">About</a>
              <a className={styles.textLink} href="#work">Work</a>
              <a className={styles.textLink} href="#contact">Contact</a>
            </nav>
          </header>
          <div className={styles.hero}>
            <p className={styles.welcome}>Welcome, I’m</p>
            <ParticleHeading id="profile-name" name="Mayur Kaithwas" />
            <div className={styles.heroIntro}>
              <p>Computer engineering student building tools for exploring data and complex systems.</p>
              <a className={styles.action} href="#work">Explore my work <ArrowDown aria-hidden="true" size={17} /></a>
            </div>
          </div>
        </section>
        <main className={styles.content}>
          <section id="about" className={styles.about} aria-labelledby="about-heading" data-scroll-reveal>
            <div className={styles.aboutCopy} data-scroll-item>
              <h2 id="about-heading">About me</h2>
              <p>I study computer engineering at VIT Pune. I build software that makes complex systems easier to inspect and understand.</p>
              <p>My projects span transaction network simulation, construction planning, and browser-based signal processing.</p>
            </div>
            <img className={styles.portrait} src="/portrait.jpg" alt="Mayur Kaithwas" loading="lazy" data-scroll-item />
          </section>
          <section id="work" className={styles.work} aria-labelledby="work-heading">
            <div className={styles.sectionHeader} data-scroll-reveal>
              <h2 id="work-heading" tabIndex={-1} data-scroll-item>Selected work</h2>
              <a className={styles.textLink} href="#project-index" data-scroll-item>Project index <ArrowDown aria-hidden="true" size={15} /></a>
            </div>
            <div className={styles.features}>
              <div className={styles.chapter} data-feature-chapter data-scroll-reveal>
                <a
                  className={styles.feature}
                  href="/__portfolio-v2/stratum"
                  aria-labelledby="featured-stratum"
                  aria-describedby="stratum-summary"
                  onPointerEnter={() => { scrollStore.hoveredProject = 'stratum'; }}
                  onPointerLeave={() => { scrollStore.hoveredProject = null; }}
                >
                  <div className={`${styles.featureVisual} ${styles.networkPanel}`} data-stratum-panel data-scroll-item data-network-renderer={networkReady ? '3d' : 'diagram'}>
                    <span className={styles.visualLabel}>Network analysis</span>
                    {!networkReady && <Diagram snapshot={1} />}
                    <div ref={networkViewport} className={styles.viewport} />
                  </div>
                  <div className={styles.featureCopy} data-scroll-item>
                    <div><h3 id="featured-stratum">Stratum</h3><p id="stratum-summary">How does one transaction change a network?</p></div>
                    <span className={styles.projectLink}><ArrowRight aria-hidden="true" size={22} /></span>
                  </div>
                </a>
              </div>
              <div className={styles.chapter} data-feature-chapter data-scroll-reveal>
                <a
                  className={styles.feature}
                  href="/__portfolio-v2/punarnirman"
                  aria-labelledby="featured-planning"
                  aria-describedby="planning-summary"
                  onPointerEnter={() => { scrollStore.hoveredProject = 'punarnirman'; }}
                  onPointerLeave={() => { scrollStore.hoveredProject = null; }}
                >
                  <div id="planning-origin" data-planning-panel className={`${styles.featureVisual} ${styles.planningPanel}`} data-scroll-item>
                    <span className={styles.visualLabel}>Planning simulation</span>
                    <PlanningSite delayed={false} angle={-35} />
                  </div>
                  <div className={styles.featureCopy} data-scroll-item>
                    <div><h3 id="featured-planning">Punarnirman</h3><p id="planning-summary">What gets built first?</p></div>
                    <span className={styles.projectLink}><ArrowRight aria-hidden="true" size={22} /></span>
                  </div>
                </a>
              </div>
            </div>
          </section>
          <ProjectIndex />
        </main>
        <MotionFooter />
      </div>
    </div>
  );
}
