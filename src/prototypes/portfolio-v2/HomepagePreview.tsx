import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react';
import { Diagram } from './StratumDiagram';
import MotionFooter from './MotionFooter';
import ParticleHeading from './ParticleHeading';
import ProjectIndex from './ProjectIndex';
import { usePortfolioFonts } from './usePortfolioFonts';
import { PlanningSite } from './PlanningSite';
import { HudTelemetry } from './stage/HudTelemetry';
import { CinematicPreloader } from './stage/CinematicPreloader';
import { SoundToggle } from './audio/SoundToggle';
import { soundEngine } from './audio/soundEngine';
import { scrollStore } from './scrollStore';
import { CONTACT_LINKS } from '../../config/contact';
import styles from './homepage.module.css';

gsap.registerPlugin(ScrollTrigger);

const PortfolioStage = lazy(() => import('./stage/PortfolioStage'));
const StratumScene3D = lazy(() => import('./scenes/StratumScene3D'));
const PunarnirmanScene3D = lazy(() => import('./scenes/PunarnirmanScene3D'));

const DISCIPLINES = [
  {
    code: '01',
    title: 'Simulation & Graph Systems',
    detail: 'Seeded financial network evolution, role fingerprinting, and phased cost-shock replanning.',
    stack: 'Python · TypeScript · NetworkX',
  },
  {
    code: '02',
    title: 'Edge Signal Processing & AI',
    detail: 'Zero-cloud webcam rPPG (MediaPipe 468-pt, CHROM, Butterworth/FFT) and anomaly isolation.',
    stack: 'WASM · Web Workers · DSP',
  },
  {
    code: '03',
    title: 'Spatial Interfaces & Hardware',
    detail: 'Real-time WebGL telemetry, deterministic state machines, and ESP32 sensor-to-actuator control.',
    stack: 'Three.js · R3F · C++',
  },
] as const;

export default function HomepagePreview() {
  usePortfolioFonts();
  const page = useRef<HTMLDivElement>(null);
  const stratumChapter = useRef<HTMLDivElement>(null);
  const planningChapter = useRef<HTMLDivElement>(null);
  const [networkReady, setNetworkReady] = useState(false);
  const [planningReady, setPlanningReady] = useState(false);
  const [stratumVisible, setStratumVisible] = useState(false);
  const [planningVisible, setPlanningVisible] = useState(false);
  const [heroRevealed, setHeroRevealed] = useState(() => scrollStore.entered);
  const heroDragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });
  const stratumScrollRef = useRef(0);
  const [use3D, setUse3D] = useState(true);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const schematic = new URLSearchParams(location.search).has('schematic');
    const sync = () => setUse3D(!motion.matches && !schematic);
    sync();
    motion.addEventListener('change', sync);
    return () => motion.removeEventListener('change', sync);
  }, []);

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

  // Eagerly warm up 3D exhibit chunks in the background once homepage mounts
  useEffect(() => {
    if (!use3D) return;
    const id = window.setTimeout(() => {
      void import('./scenes/StratumScene3D');
      void import('./scenes/PunarnirmanScene3D');
    }, 350);
    return () => window.clearTimeout(id);
  }, [use3D]);

  useEffect(() => {
    const chapter = stratumChapter.current;
    if (!chapter || !use3D) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStratumVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: '1100px' },
    );
    obs.observe(chapter);

    const trigger = ScrollTrigger.create({
      trigger: chapter,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: ({ progress }) => { stratumScrollRef.current = progress * 0.55; },
    });

    return () => {
      obs.disconnect();
      trigger.kill();
    };
  }, [use3D]);

  useEffect(() => {
    const chapter = planningChapter.current;
    if (!chapter || !use3D) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setPlanningVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: '1100px' },
    );
    obs.observe(chapter);
    return () => obs.disconnect();
  }, [use3D]);

  return (
    <div className={styles.page} id="top" ref={page}>
      <CinematicPreloader onComplete={() => setHeroRevealed(true)} />
      <Suspense fallback={null}>
        <PortfolioStage />
      </Suspense>
      <HudTelemetry />

      <div className={styles.stageForeground}>
        <a className={styles.skip} href="#work">Skip to selected work</a>
        <section
          className={styles.opening}
          aria-labelledby="profile-name"
          onPointerDown={(e) => {
            if (e.button !== 0 || (e.target as Element).closest('a, button')) return;
            heroDragRef.current = { active: true, x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            if (!heroDragRef.current.active) return;
            const dx = e.clientX - heroDragRef.current.x;
            const dy = e.clientY - heroDragRef.current.y;
            heroDragRef.current.x = e.clientX;
            heroDragRef.current.y = e.clientY;
            scrollStore.heroOrbitYaw += dx * 0.0075;
            scrollStore.heroOrbitPitch = Math.max(-0.48, Math.min(0.48, scrollStore.heroOrbitPitch + dy * 0.0055));
          }}
          onPointerUp={() => { heroDragRef.current.active = false; }}
          onPointerLeave={() => { heroDragRef.current.active = false; }}
        >
          <header className={styles.header}>
            <a href="#top" className={styles.signature}>Mayur Kaithwas</a>
            <nav aria-label="Main navigation">
              <a className={styles.textLink} href="#about" onPointerEnter={() => soundEngine.playTick()}>About</a>
              <a className={styles.textLink} href="#work" onPointerEnter={() => soundEngine.playTick()}>Work</a>
              <a className={styles.textLink} href="#contact" onPointerEnter={() => soundEngine.playTick()}>Contact</a>
              <SoundToggle />
            </nav>
          </header>
          <div className={styles.hero}>
            <p className={styles.heroEyebrow}>
              <span className={styles.eyebrowDot} aria-hidden="true" />
              Systems &amp; Interactive Engineering · Pune, IN
            </p>
            <ParticleHeading id="profile-name" name="Mayur Kaithwas" revealed={heroRevealed} />
            <div className={styles.heroIntro}>
              <p>I engineer deterministic simulations, browser-edge signal pipelines, and spatial interfaces that make complex systems inspectable.</p>
              <div className={styles.heroActions}>
                <a className={styles.action} href="#work" data-cursor="magnetic" onClick={() => soundEngine.playConfirm()}>Explore selected work <ArrowDown aria-hidden="true" size={17} /></a>
                <a className={styles.textLink} href={CONTACT_LINKS.github.url} target="_blank" rel="noopener noreferrer" onPointerEnter={() => soundEngine.playTick()}>
                  GitHub <ArrowUpRight aria-hidden="true" size={16} />
                </a>
              </div>
            </div>
            <dl className={styles.heroSpecs}>
              <div>
                <dt>Focus</dt>
                <dd>Simulations · Edge DSP · WebGL</dd>
              </div>
              <div>
                <dt>Education</dt>
                <dd>B.Tech Computer Eng. · VIT Pune</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>Open to Systems &amp; Frontend Roles</dd>
              </div>
            </dl>
          </div>
        </section>
        <main className={styles.content}>
          <section id="about" className={styles.about} aria-labelledby="about-heading" data-scroll-reveal>
            <div className={styles.aboutCopy} data-scroll-item>
              <p className={styles.sectionEyebrow}>02 // About &amp; Approach</p>
              <h2 id="about-heading">Built for failure modes, not just happy paths.</h2>
              <p>I study computer engineering at VIT Pune, working at the seam between algorithmic software, physical constraints, and interactive visualization.</p>
              <p>Whether tracing how a single transaction reshapes a financial graph, extracting cardiac pulse signals from a browser webcam with zero cloud round-trips, or replanning urban construction under a 25% cost shock—I build systems whose behavior you can inspect and verify.</p>
              <ul className={styles.disciplines} aria-label="Core engineering disciplines">
                {DISCIPLINES.map((item) => (
                  <li key={item.code} className={styles.disciplineRow}>
                    <span className={styles.disciplineCode}>{item.code}</span>
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.detail}</p>
                    </div>
                    <span className={styles.disciplineStack}>{item.stack}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className={styles.aboutStageWindow} aria-hidden="true">
              <div className={styles.stageCaption}>
                <span>STRATA // EXPLODED AXONOMETRIC</span>
                <span>07 LAYERS · REAL-TIME WEBGL</span>
              </div>
            </div>
          </section>
          <section id="work" className={styles.work} aria-labelledby="work-heading">
            <div className={styles.sectionHeader} data-scroll-reveal>
              <h2 id="work-heading" tabIndex={-1} data-scroll-item>Selected work</h2>
              <a className={styles.textLink} href="#project-index" data-scroll-item>Project index <ArrowDown aria-hidden="true" size={15} /></a>
            </div>
            <div className={styles.features}>
              <div className={styles.chapter} ref={stratumChapter} data-feature-chapter data-scroll-reveal>
                <a
                  className={styles.feature}
                  href="/stratum"
                  data-cursor="explore"
                  aria-labelledby="featured-stratum"
                  aria-describedby="stratum-summary"
                  onPointerEnter={() => { scrollStore.hoveredProject = 'stratum'; soundEngine.playTick(); }}
                  onPointerLeave={() => { scrollStore.hoveredProject = null; }}
                  onClick={() => soundEngine.playConfirm()}
                >
                  <div className={`${styles.featureVisual} ${styles.networkPanel}`} data-stratum-panel data-scroll-item data-network-renderer={use3D ? '3d' : 'diagram'}>
                    <span className={styles.visualLabel}>Network analysis</span>
                    {!use3D && <Diagram snapshot={1} />}
                    {use3D && (
                      <>
                        <div className={styles.stageVeil} data-ready={networkReady ? 'true' : undefined} aria-hidden="true">
                          <span>CALIBRATING 3D STAGE //</span>
                        </div>
                        {stratumVisible && (
                          <Suspense fallback={null}>
                            <StratumScene3D
                              snapshot={1}
                              scrollProgress={stratumScrollRef}
                              closeUp
                              onReady={() => setNetworkReady(true)}
                              fallback={<Diagram snapshot={1} />}
                            />
                          </Suspense>
                        )}
                      </>
                    )}
                  </div>
                  <div className={styles.featureCopy} data-scroll-item>
                    <div><h3 id="featured-stratum">Stratum</h3><p id="stratum-summary">How does one transaction change a network?</p></div>
                    <span className={styles.projectLink}><ArrowRight aria-hidden="true" size={22} /></span>
                  </div>
                </a>
              </div>
              <div className={styles.chapter} ref={planningChapter} data-feature-chapter data-scroll-reveal>
                <a
                  className={styles.feature}
                  href="/punarnirman"
                  data-cursor="explore"
                  aria-labelledby="featured-planning"
                  aria-describedby="planning-summary"
                  onPointerEnter={() => { scrollStore.hoveredProject = 'punarnirman'; soundEngine.playTick(); }}
                  onPointerLeave={() => { scrollStore.hoveredProject = null; }}
                  onClick={() => soundEngine.playConfirm()}
                >
                  <div id="planning-origin" data-planning-panel className={`${styles.featureVisual} ${styles.planningPanel}`} data-scroll-item>
                    <span className={styles.visualLabel}>Planning simulation</span>
                    {!use3D && <PlanningSite delayed={false} angle={-35} />}
                    {use3D && (
                      <>
                        <div className={styles.stageVeil} data-ready={planningReady ? 'true' : undefined} aria-hidden="true">
                          <span>CALIBRATING 3D STAGE //</span>
                        </div>
                        {planningVisible && (
                          <Suspense fallback={null}>
                            <PunarnirmanScene3D
                              delayed={false}
                              angle={-35}
                              closeUp
                              onReady={() => setPlanningReady(true)}
                              fallback={<PlanningSite delayed={false} angle={-35} />}
                            />
                          </Suspense>
                        )}
                      </>
                    )}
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
