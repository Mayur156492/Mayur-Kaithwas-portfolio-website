import { lazy, memo, startTransition, Suspense, useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react';
import { Diagram } from './StratumDiagram';
import MotionFooter from './MotionFooter';
import ParticleHeading from './ParticleHeading';
import { usePortfolioFonts } from './usePortfolioFonts';
import { PlanningSite } from './PlanningSite';
import { CinematicPreloader } from './stage/CinematicPreloader';
import { SoundToggle } from './audio/SoundToggle';
import { soundEngine } from './audio/soundEngine';
import { scrollStore } from './scrollStore';
import { getLenis } from './useSmoothScroll';
import { preloadPbrTextures } from './stage/usePbrTextures';
import { type ExhibitId } from './scenes/ExhibitReelCanvas';
import { CONTACT_LINKS } from '../../config/contact';
import styles from './homepage.module.css';

gsap.registerPlugin(ScrollTrigger);

const PortfolioStage = lazy(() => import('./stage/PortfolioStage'));
const ExhibitReelCanvas = lazy(() => import('./scenes/ExhibitReelCanvas'));

type WorkCategory = 'all' | 'simulation' | 'ai-edge' | 'systems-hw';

interface ExhibitSpec {
  id: ExhibitId;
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

const ExhibitCard = memo(function ExhibitCard({
  exhibit,
  index,
  isFocused,
  use3D,
  isMobile,
  reelReady,
  stratumScrollRef,
  hoverOrbitsRef,
  registerSlot,
  registerFrame,
  registerTrack,
  registerMirror,
  registerDofVeil,
  registerCopy,
  onFocusRequest,
}: {
  exhibit: ExhibitSpec;
  index: number;
  isFocused: boolean;
  use3D: boolean;
  isMobile: boolean;
  reelReady: boolean;
  stratumScrollRef: React.RefObject<number>;
  hoverOrbitsRef: React.MutableRefObject<Record<ExhibitId, { yaw: number; pitch: number }>>;
  registerSlot: (index: number, el: HTMLDivElement | null) => void;
  registerFrame: (index: number, el: HTMLDivElement | null) => void;
  registerTrack: (id: ExhibitId, el: HTMLDivElement | null) => void;
  registerMirror: (id: ExhibitId, el: HTMLCanvasElement | null) => void;
  registerDofVeil: (index: number, el: HTMLDivElement | null) => void;
  registerCopy: (index: number, el: HTMLDivElement | null) => void;
  onFocusRequest: (index: number) => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);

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

  const setSlotNode = useCallback(
    (node: HTMLDivElement | null) => {
      (cardRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
      registerSlot(index, node);
    },
    [index, registerSlot],
  );

  const setFrameNode = useCallback(
    (node: HTMLDivElement | null) => {
      registerFrame(index, node);
    },
    [index, registerFrame],
  );

  const setTrackNode = useCallback(
    (node: HTMLDivElement | null) => {
      registerTrack(exhibit.id, node);
    },
    [exhibit.id, registerTrack],
  );

  const setMirrorNode = useCallback(
    (node: HTMLCanvasElement | null) => {
      registerMirror(exhibit.id, node);
    },
    [exhibit.id, registerMirror],
  );

  const setDofVeilNode = useCallback(
    (node: HTMLDivElement | null) => {
      registerDofVeil(index, node);
    },
    [index, registerDofVeil],
  );

  const setCopyNode = useCallback(
    (node: HTMLDivElement | null) => {
      registerCopy(index, node);
    },
    [index, registerCopy],
  );

  const handleCardClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!isFocused) {
      event.preventDefault();
      event.stopPropagation();
      onFocusRequest(index);
      return;
    }
    soundEngine.playConfirm();
  };

  const renderFallback = (): ReactNode => {
    if (exhibit.id === 'stratum') return <Diagram snapshot={1} />;
    if (exhibit.id === 'punarnirman') return <PlanningSite delayed={false} angle={-35} />;
    return (
      <div className={styles.stageVeil} aria-hidden="true" />
    );
  };

  return (
    <div
      className={styles.reelSlot}
      ref={setSlotNode}
      data-feature-chapter
      data-focused={isFocused ? 'true' : undefined}
    >
      <div className={styles.reelFrame} ref={setFrameNode} data-focused={isFocused ? 'true' : undefined}>
        <a
          className={styles.feature}
          href={exhibit.href}
          data-cursor={isFocused ? 'explore' : 'magnetic'}
          aria-labelledby={`featured-${exhibit.id}`}
          aria-describedby={`summary-${exhibit.id}`}
          onPointerEnter={() => {
            if (isFocused) {
              scrollStore.hoveredProject = exhibit.id;
              soundEngine.playTick();
            }
          }}
          onPointerMove={(e) => {
            if (!use3D || !isFocused) return;
            const bounds = e.currentTarget.getBoundingClientRect();
            if (!bounds.width || !bounds.height) return;
            const nx = ((e.clientX - bounds.left) / bounds.width) * 2 - 1;
            const ny = 1 - ((e.clientY - bounds.top) / bounds.height) * 2;
            hoverOrbitsRef.current[exhibit.id].yaw = nx * 0.24;
            hoverOrbitsRef.current[exhibit.id].pitch = -ny * 0.12;
          }}
          onPointerLeave={() => {
            scrollStore.hoveredProject = null;
            hoverOrbitsRef.current[exhibit.id].yaw = 0;
            hoverOrbitsRef.current[exhibit.id].pitch = 0;
          }}
          onFocus={(e) => {
            if (e.currentTarget.matches(':focus-visible') && !isFocused) {
              onFocusRequest(index);
            }
          }}
          onClick={handleCardClick}
        >
          <div
            ref={setTrackNode}
            className={`${styles.featureVisual} ${use3D && !isMobile ? styles.featureVisual3D : ''} ${!use3D ? (exhibit.panelClass ?? '') : ''}`}
            {...exhibit.panelAttr}
            data-network-renderer={exhibit.id === 'stratum' ? (use3D ? '3d' : 'diagram') : undefined}
          >
            <span className={styles.visualLabel}>{exhibit.label}</span>
            <span className={styles.visualIndex} aria-hidden="true">{exhibit.number}</span>
            {!use3D && renderFallback()}
            {use3D && (
              <>
                {isMobile && (
                  <canvas
                    ref={setMirrorNode}
                    width={480}
                    height={360}
                    className={styles.mobileMirrorCanvas}
                    aria-hidden="true"
                  />
                )}
                <div
                  className={styles.stageVeil}
                  data-ready={reelReady ? 'true' : undefined}
                  aria-hidden="true"
                />
                <div className={styles.dofVeil} ref={setDofVeilNode} aria-hidden="true" />
              </>
            )}
          </div>
          <div className={styles.featureCopy} ref={setCopyNode}>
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
    </div>
  );
});

export default function HomepagePreview() {
  usePortfolioFonts();
  const page = useRef<HTMLDivElement>(null);
  const workSectionRef = useRef<HTMLElement>(null);
  const [heroRevealed, setHeroRevealed] = useState(() => scrollStore.entered);
  const [activeCategory, setActiveCategory] = useState<WorkCategory>('all');
  const [activeExhibitIndex, setActiveExhibitIndex] = useState(0);
  const [reelReady, setReelReady] = useState(false);
  const [inWorkBand, setInWorkBand] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  // Stagger the two WebGL2 canvases so whichever band is currently on screen mounts
  // immediately after first paint, while the off-screen canvas mounts 280ms later
  // (eliminating the ~500ms simultaneous dual-WebGL compile stall on route returns).
  const [stageMounted, setStageMounted] = useState(false);
  const [reelMounted, setReelMounted] = useState(false);
  const heroDragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });
  const stratumScrollRef = useRef(0);
  const [use3D, setUse3D] = useState(true);

  const slotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const frameRefs = useRef<Array<HTMLDivElement | null>>([]);
  const dofVeilRefs = useRef<Array<HTMLDivElement | null>>([]);
  const copyRefs = useRef<Array<HTMLDivElement | null>>([]);
  const trackMapRef = useRef<Partial<Record<ExhibitId, HTMLDivElement | null>>>({});
  const mirrorMapRef = useRef<Partial<Record<ExhibitId, HTMLCanvasElement | null>>>({});
  const hoverOrbitsRef = useRef<Record<ExhibitId, { yaw: number; pitch: number }>>({
    stratum: { yaw: 0, pitch: 0 },
    punarnirman: { yaw: 0, pitch: 0 },
    optitriage: { yaw: 0, pitch: 0 },
    cityflow: { yaw: 0, pitch: 0 },
    'smart-classroom': { yaw: 0, pitch: 0 },
    pulseflow: { yaw: 0, pitch: 0 },
    'cpp-diagnostic': { yaw: 0, pitch: 0 },
  });
  const activeIndexRef = useRef(0);

  const filteredExhibits =
    activeCategory === 'all'
      ? EXHIBITS
      : EXHIBITS.filter((item) => item.category === activeCategory);

  const registerSlot = useCallback((idx: number, el: HTMLDivElement | null) => {
    slotRefs.current[idx] = el;
  }, []);

  const registerFrame = useCallback((idx: number, el: HTMLDivElement | null) => {
    frameRefs.current[idx] = el;
  }, []);

  const registerTrack = useCallback((id: ExhibitId, el: HTMLDivElement | null) => {
    trackMapRef.current[id] = el;
  }, []);

  const registerMirror = useCallback((id: ExhibitId, el: HTMLCanvasElement | null) => {
    mirrorMapRef.current[id] = el;
  }, []);

  const registerDofVeil = useCallback((idx: number, el: HTMLDivElement | null) => {
    dofVeilRefs.current[idx] = el;
  }, []);

  const registerCopy = useCallback((idx: number, el: HTMLDivElement | null) => {
    copyRefs.current[idx] = el;
  }, []);

  const scrollToExhibit = useCallback((index: number) => {
    const slot = slotRefs.current[index];
    if (!slot) return;
    soundEngine.playTick();
    const rect = slot.getBoundingClientRect();
    const targetY = Math.max(0, window.scrollY + rect.top - (window.innerHeight - rect.height) * 0.5);
    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(targetY, { duration: 0.95 });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarse = window.matchMedia('(pointer: coarse)');
    const schematic = new URLSearchParams(location.search).has('schematic');
    const sync = () => {
      setUse3D(!motion.matches && !schematic);
      setIsMobile(coarse.matches || window.innerWidth <= 820);
    };
    sync();
    motion.addEventListener('change', sync);
    coarse.addEventListener('change', sync);
    window.addEventListener('resize', sync);
    return () => {
      motion.removeEventListener('change', sync);
      coarse.removeEventListener('change', sync);
      window.removeEventListener('resize', sync);
    };
  }, []);

  // Keep ExhibitReelCanvas active inside #work; on mobile, pause PortfolioStage during #work so only 1 GPU loop runs at once
  useEffect(() => {
    const workEl = workSectionRef.current;
    if (!workEl) return;
    // Check synchronously on mount so returning directly to /#work activates the 3D reel immediately
    const rect = workEl.getBoundingClientRect();
    if (rect.top < window.innerHeight + 180 && rect.bottom > -180) {
      setInWorkBand(true);
    }
    const obs = new IntersectionObserver(
      ([entry]) => setInWorkBand(entry.isIntersecting),
      { rootMargin: '180px 0px' },
    );
    obs.observe(workEl);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    let raf = 0;
    let timer = 0;
    raf = requestAnimationFrame(() => {
      const landingInWork = window.scrollY > window.innerHeight * 0.8 || window.location.hash === '#work';
      if (landingInWork) {
        setReelMounted(true);
        timer = window.setTimeout(() => setStageMounted(true), 280);
      } else {
        setStageMounted(true);
        timer = window.setTimeout(() => setReelMounted(true), 280);
      }
    });
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!use3D) return;
    preloadPbrTextures();
  }, [use3D]);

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

  // Continuous 60fps scroll-driven Depth-of-Field blur (backdrop-filter over shared WebGL canvas) + slide + scale
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const count = filteredExhibits.length;
    slotRefs.current.length = count;
    frameRefs.current.length = count;
    dofVeilRefs.current.length = count;
    copyRefs.current.length = count;
    activeIndexRef.current = 0;
    setActiveExhibitIndex(0);

    if (reduced) {
      for (let i = 0; i < count; i++) {
        const frame = frameRefs.current[i];
        const veil = dofVeilRefs.current[i];
        const copy = copyRefs.current[i];
        if (frame) frame.style.transform = '';
        if (veil) {
          veil.style.backdropFilter = 'none';
          veil.style.backgroundColor = 'transparent';
        }
        if (copy) {
          copy.style.filter = 'none';
          copy.style.opacity = '1';
        }
      }
      return;
    }

    let raf = 0;
    const updateFocusReel = () => {
      raf = 0;
      const vh = window.innerHeight || 900;
      const focalY = vh * 0.5;
      const span = Math.max(360, vh * 0.62);

      let closestIndex = 0;
      let closestAbs = Infinity;

      // Phase 1 (READ ONLY): measure all slots before mutating any DOM styles to avoid forced synchronous reflow thrashing
      const measurements: Array<{ signed: number; absDist: number } | null> = new Array(count);
      for (let i = 0; i < count; i++) {
        const slot = slotRefs.current[i];
        if (!slot) {
          measurements[i] = null;
          continue;
        }
        const rect = slot.getBoundingClientRect();
        const centerY = rect.top + rect.height * 0.5;
        const rawSigned = (centerY - focalY) / span;
        const signed = Math.max(-1.35, Math.min(1.35, rawSigned));
        const absDist = Math.abs(rawSigned);
        measurements[i] = { signed, absDist };
        if (absDist < closestAbs) {
          closestAbs = absDist;
          closestIndex = i;
        }
      }

      // Phase 2 (WRITE ONLY): apply all transforms and opacity/blur styles in one batched pass
      for (let i = 0; i < count; i++) {
        const m = measurements[i];
        const frame = frameRefs.current[i];
        if (!m || !frame) continue;

        const norm = Math.max(0, Math.min(1, (Math.min(1, m.absDist) - 0.14) / 0.86));
        const eased = norm * norm * (3 - 2 * norm);

        const blurPx = eased * 9.5;
        const dimAlpha = isMobile ? eased * 0.74 : eased * 0.64;
        const copyOpacity = 1 - eased * 0.66;
        const scale = 1 - eased * 0.1;
        const slideY = isMobile ? 0 : m.signed * -26;

        frame.style.transform = `translate3d(0, ${slideY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;

        // Dynamic backdrop-filter over WebGL stalls mobile GPUs; desktop keeps live optical blur while mobile uses 60fps opacity + scale DoF
        const blurCss = isMobile || blurPx < 0.08 ? 'none' : `blur(${blurPx.toFixed(2)}px)`;
        const veil = dofVeilRefs.current[i];
        if (veil) {
          veil.style.backdropFilter = blurCss;
          (veil.style as CSSStyleDeclaration & { webkitBackdropFilter?: string }).webkitBackdropFilter = blurCss;
          veil.style.backgroundColor = dimAlpha < 0.01 ? 'transparent' : `rgba(12, 12, 11, ${dimAlpha.toFixed(3)})`;
        }
        const copy = copyRefs.current[i];
        if (copy) {
          copy.style.filter = blurCss;
          copy.style.opacity = copyOpacity.toFixed(3);
        }
      }

      if (closestIndex !== activeIndexRef.current) {
        activeIndexRef.current = closestIndex;
        startTransition(() => setActiveExhibitIndex(closestIndex));
      }
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(updateFocusReel);
    };

    updateFocusReel();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [filteredExhibits.length, activeCategory, isMobile]);

  const activeItem = filteredExhibits[activeExhibitIndex] ?? filteredExhibits[0];

  return (
    <div className={styles.page} id="top" ref={page}>
      <CinematicPreloader onComplete={() => setHeroRevealed(true)} />
      {stageMounted && (
        <Suspense fallback={null}>
          <PortfolioStage paused={isMobile && inWorkBand} />
        </Suspense>
      )}

      <div className={styles.stageForeground}>
        {use3D && reelMounted && (
          <Suspense fallback={null}>
            <ExhibitReelCanvas
              trackMapRef={trackMapRef}
              mirrorMapRef={mirrorMapRef}
              hoverOrbitsRef={hoverOrbitsRef}
              stratumScrollRef={stratumScrollRef}
              focusedId={activeItem?.id ?? 'stratum'}
              active={inWorkBand}
              isMobile={isMobile}
              onReady={() => setReelReady(true)}
              onFallback={() => setUse3D(false)}
            />
          </Suspense>
        )}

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
            <div className={styles.aboutStageWindow} aria-hidden="true" />
          </section>

          <section id="work" ref={workSectionRef} className={styles.work} aria-labelledby="work-heading">
            <div className={styles.sectionHeader} data-scroll-reveal>
              <div data-scroll-item>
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

            <div className={styles.reelShell}>
              <aside className={styles.reelRail} aria-label="Exhibit reel navigation">
                <div className={styles.reelRailInner}>
                  <p className={styles.reelCounter}>
                    <span>{String(activeExhibitIndex + 1).padStart(2, '0')}</span>
                    <span aria-hidden="true"> / </span>
                    <span>{String(filteredExhibits.length).padStart(2, '0')}</span>
                  </p>
                  <p className={styles.reelActiveLabel}>{activeItem?.label}</p>
                  <ol className={styles.reelDots}>
                    {filteredExhibits.map((item, idx) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          className={styles.reelDotBtn}
                          aria-current={idx === activeExhibitIndex ? 'step' : undefined}
                          data-cursor="magnetic"
                          onClick={() => scrollToExhibit(idx)}
                        >
                          <span className={styles.reelDotTick} aria-hidden="true" />
                          <span className={styles.reelDotCode}>{item.number}</span>
                          <span className={styles.reelDotName}>{item.title}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
              </aside>

              <div className={styles.reelStream}>
                {filteredExhibits.map((exhibit, index) => (
                  <ExhibitCard
                    key={exhibit.id}
                    exhibit={exhibit}
                    index={index}
                    isFocused={index === activeExhibitIndex}
                    use3D={use3D}
                    isMobile={isMobile}
                    reelReady={reelReady}
                    stratumScrollRef={stratumScrollRef}
                    hoverOrbitsRef={hoverOrbitsRef}
                    registerSlot={registerSlot}
                    registerFrame={registerFrame}
                    registerTrack={registerTrack}
                    registerMirror={registerMirror}
                    registerDofVeil={registerDofVeil}
                    registerCopy={registerCopy}
                    onFocusRequest={scrollToExhibit}
                  />
                ))}
              </div>
            </div>
          </section>
        </main>

        <MotionFooter />
      </div>
    </div>
  );
}
