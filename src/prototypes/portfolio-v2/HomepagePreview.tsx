import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react';
import { Diagram } from './StratumDiagram';
import MotionFooter from './MotionFooter';
import ParticleHeading from './ParticleHeading';
import { usePortfolioFonts } from './usePortfolioFonts';
import { PlanningSite } from './PlanningSite';
import { HudTelemetry } from './stage/HudTelemetry';
import { CinematicPreloader } from './stage/CinematicPreloader';
import { SoundToggle } from './audio/SoundToggle';
import { soundEngine } from './audio/soundEngine';
import { scrollStore } from './scrollStore';
import { useViewport3D } from './useViewport3D';
import { CONTACT_LINKS } from '../../config/contact';
import styles from './homepage.module.css';

gsap.registerPlugin(ScrollTrigger);

const PortfolioStage = lazy(() => import('./stage/PortfolioStage'));
const StratumScene3D = lazy(() => import('./scenes/StratumScene3D'));
const PunarnirmanScene3D = lazy(() => import('./scenes/PunarnirmanScene3D'));
const OptiTriageScene3D = lazy(() => import('./scenes/OptiTriageScene3D'));
const CityFlowScene3D = lazy(() => import('./scenes/CityFlowScene3D'));
const SmartClassroomScene3D = lazy(() => import('./scenes/SmartClassroomScene3D'));
const PulseFlowScene3D = lazy(() => import('./scenes/PulseFlowScene3D'));
const CppDiagnosticScene3D = lazy(() => import('./scenes/CppDiagnosticScene3D'));

type WorkCategory = 'all' | 'simulation' | 'ai-edge' | 'systems-hw';

interface ExhibitSpec {
  id: string;
  number: string;
  title: string;
  summary: string;
  label: string;
  href: string;
  category: Exclude<WorkCategory, 'all'>;
  panelAttr: Record<string, string>;
  panelClass?: string;
}

const EXHIBITS: ExhibitSpec[] = [
  {
    id: 'stratum',
    number: '01',
    title: 'Stratum',
    summary: 'How does one transaction change a financial network?',
    label: 'Network analysis',
    href: '/stratum',
    category: 'simulation',
    panelAttr: { 'data-stratum-panel': '' },
    panelClass: styles.networkPanel,
  },
  {
    id: 'punarnirman',
    number: '02',
    title: 'Punarnirman',
    summary: 'What gets built first under a 25% cost shock?',
    label: 'Planning simulation',
    href: '/punarnirman',
    category: 'simulation',
    panelAttr: { 'data-planning-panel': '' },
    panelClass: styles.planningPanel,
  },
  {
    id: 'optitriage',
    number: '03',
    title: 'OptiTriage',
    summary: 'Contactless webcam rPPG vital extraction with zero cloud video.',
    label: 'Edge rPPG & triage',
    href: '/optitriage',
    category: 'ai-edge',
    panelAttr: { 'data-optitriage-panel': '' },
  },
  {
    id: 'cityflow',
    number: '04',
    title: 'CityFlow Command',
    summary: 'Congestion forecasting, anomaly isolation, and A* priority corridors.',
    label: 'AI traffic routing',
    href: '/cityflow',
    category: 'ai-edge',
    panelAttr: { 'data-cityflow-panel': '' },
  },
  {
    id: 'smart-classroom',
    number: '05',
    title: 'Smart Classroom',
    summary: 'Hardware-isolated 3.3V/9V ESP32 safety bench and L293D motor control.',
    label: 'Embedded safety bench',
    href: '/smart-classroom',
    category: 'systems-hw',
    panelAttr: { 'data-classroom-panel': '' },
  },
  {
    id: 'pulseflow',
    number: '06',
    title: 'PulseFlow',
    summary: 'Adaptive priority scheduling benchmarked against a FIFO baseline.',
    label: 'Adaptive queue engine',
    href: '/pulseflow',
    category: 'systems-hw',
    panelAttr: { 'data-pulseflow-panel': '' },
  },
  {
    id: 'cpp-diagnostic',
    number: '07',
    title: 'C++ Diagnostic',
    summary: 'AST signature matching and plain-English compiler fixes inside VS Code.',
    label: 'Compiler AST analysis',
    href: '/cpp-diagnostic',
    category: 'systems-hw',
    panelAttr: { 'data-cpp-panel': '' },
  },
];

const FILTERS: Array<{ id: WorkCategory; label: string }> = [
  { id: 'all', label: 'ALL · 07' },
  { id: 'simulation', label: 'SIMULATION' },
  { id: 'ai-edge', label: 'AI & EDGE' },
  { id: 'systems-hw', label: 'SYSTEMS & HW' },
];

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

function ExhibitCard({
  exhibit,
  use3D,
  wide,
  stratumScrollRef,
}: {
  exhibit: ExhibitSpec;
  use3D: boolean;
  wide: boolean;
  stratumScrollRef: React.RefObject<number>;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const mounted = useViewport3D(cardRef, use3D, '80px', '180px');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!mounted) setReady(false);
  }, [mounted]);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || exhibit.id !== 'stratum' || !use3D) return;
    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: ({ progress }) => {
        if (stratumScrollRef.current !== null) {
          (stratumScrollRef as React.MutableRefObject<number>).current = progress * 0.55;
        }
      },
    });
    return () => trigger.kill();
  }, [exhibit.id, stratumScrollRef, use3D]);

  const renderFallback = (): ReactNode => {
    if (exhibit.id === 'stratum') return <Diagram snapshot={1} />;
    if (exhibit.id === 'punarnirman') return <PlanningSite delayed={false} angle={-35} />;
    return (
      <div className={styles.stageVeil} aria-hidden="true">
        <span>{exhibit.label.toUpperCase()} //</span>
      </div>
    );
  };

  const renderScene3D = (): ReactNode => {
    const onReady = () => setReady(true);
    switch (exhibit.id) {
      case 'stratum':
        return (
          <StratumScene3D
            snapshot={1}
            scrollProgress={stratumScrollRef}
            closeUp
            onReady={onReady}
            fallback={<Diagram snapshot={1} />}
          />
        );
      case 'punarnirman':
        return (
          <PunarnirmanScene3D
            delayed={false}
            angle={-35}
            closeUp
            onReady={onReady}
            fallback={<PlanningSite delayed={false} angle={-35} />}
          />
        );
      case 'optitriage':
        return <OptiTriageScene3D feedMode="clean" closeUp onReady={onReady} />;
      case 'cityflow':
        return <CityFlowScene3D scenario="priority" closeUp onReady={onReady} />;
      case 'smart-classroom':
        return <SmartClassroomScene3D hardwareState="ventilation" closeUp onReady={onReady} />;
      case 'pulseflow':
        return <PulseFlowScene3D workload="burst" closeUp onReady={onReady} />;
      case 'cpp-diagnostic':
        return <CppDiagnosticScene3D diagnosticCase="ptr-ref" closeUp onReady={onReady} />;
      default:
        return null;
    }
  };

  return (
    <div
      className={`${styles.chapter} ${wide ? styles.chapterWide : ''}`}
      ref={cardRef}
      data-feature-chapter
    >
      <a
        className={styles.feature}
        href={exhibit.href}
        data-cursor="explore"
        aria-labelledby={`featured-${exhibit.id}`}
        aria-describedby={`summary-${exhibit.id}`}
        onPointerEnter={() => {
          scrollStore.hoveredProject = exhibit.id;
          soundEngine.playTick();
        }}
        onPointerLeave={() => {
          scrollStore.hoveredProject = null;
        }}
        onClick={() => soundEngine.playConfirm()}
      >
        <div
          className={`${styles.featureVisual} ${wide ? styles.featureVisualWide : ''} ${exhibit.panelClass ?? ''}`}
          {...exhibit.panelAttr}
          data-network-renderer={exhibit.id === 'stratum' ? (use3D ? '3d' : 'diagram') : undefined}
        >
          <span className={styles.visualLabel}>{exhibit.label}</span>
          <span className={styles.visualIndex} aria-hidden="true">{exhibit.number}</span>
          {!use3D && renderFallback()}
          {use3D && (
            <>
              <div
                className={styles.stageVeil}
                data-ready={mounted && ready ? 'true' : undefined}
                aria-hidden="true"
              >
                <span>CALIBRATING 3D STAGE //</span>
              </div>
              {mounted && <Suspense fallback={null}>{renderScene3D()}</Suspense>}
            </>
          )}
        </div>
        <div className={styles.featureCopy}>
          <div>
            <h3 id={`featured-${exhibit.id}`}>{exhibit.title}</h3>
            <p id={`summary-${exhibit.id}`}>{exhibit.summary}</p>
          </div>
          <span className={styles.projectLink}>
            <ArrowRight aria-hidden="true" size={22} />
          </span>
        </div>
      </a>
    </div>
  );
}

export default function HomepagePreview() {
  usePortfolioFonts();
  const page = useRef<HTMLDivElement>(null);
  const [heroRevealed, setHeroRevealed] = useState(() => scrollStore.entered);
  const [activeCategory, setActiveCategory] = useState<WorkCategory>('all');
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
      root.querySelectorAll('[data-scroll-reveal]').forEach((trigger) => {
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

  // Warm up top exhibit chunks in the background once homepage mounts
  useEffect(() => {
    if (!use3D) return;
    const id = window.setTimeout(() => {
      void import('./scenes/StratumScene3D');
      void import('./scenes/PunarnirmanScene3D');
    }, 350);
    return () => window.clearTimeout(id);
  }, [use3D]);

  const filteredExhibits =
    activeCategory === 'all'
      ? EXHIBITS
      : EXHIBITS.filter((item) => item.category === activeCategory);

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
                <a className={styles.action} href="#work" data-cursor="magnetic" onClick={() => soundEngine.playConfirm()}>
                  Explore selected work <ArrowDown aria-hidden="true" size={17} />
                </a>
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
              <div data-scroll-item>
                <p className={styles.sectionEyebrow}>03 // Interactive Exhibits</p>
                <h2 id="work-heading" tabIndex={-1}>Selected work</h2>
              </div>
              <div className={styles.filterBar} role="group" aria-label="Filter projects by discipline" data-scroll-item>
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={styles.filterPill}
                    aria-pressed={activeCategory === f.id}
                    data-cursor="magnetic"
                    onClick={() => {
                      setActiveCategory(f.id);
                      soundEngine.playTick();
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.features}>
              {filteredExhibits.map((exhibit, index) => {
                const isWideClosing =
                  filteredExhibits.length % 2 === 1 && index === filteredExhibits.length - 1;
                return (
                  <ExhibitCard
                    key={exhibit.id}
                    exhibit={exhibit}
                    use3D={use3D}
                    wide={isWideClosing}
                    stratumScrollRef={stratumScrollRef}
                  />
                );
              })}
            </div>
          </section>
        </main>

        <MotionFooter />
      </div>
    </div>
  );
}
