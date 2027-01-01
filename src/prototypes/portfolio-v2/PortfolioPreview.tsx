import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import CityFlowStory from './CityFlowStory';
import CppDiagnosticStory from './CppDiagnosticStory';
import HomepagePreview from './HomepagePreview';
import OptiTriageStory from './OptiTriageStory';
import PlanningStory from './PlanningStory';
import PulseFlowStory from './PulseFlowStory';
import SmartClassroomStory from './SmartClassroomStory';
import StratumStory from './StratumStory';
import { paletteStyle } from './palette';
import { getLenis, useSmoothScroll } from './useSmoothScroll';
import { resetScrollStore } from './scrollStore';
import { CursorReticle } from './stage/CursorReticle';
import { markPreloaderSeen } from './stage/CinematicPreloader';
import { BrandMark } from './BrandMark';
import { soundEngine } from './audio/soundEngine';
import commonStyles from './homepage.module.css';
import './projectTransition.css';

const home = '/';
const stratum = '/stratum';
const planning = '/punarnirman';
const optitriage = '/optitriage';
const cityflow = '/cityflow';
const smartClassroom = '/smart-classroom';
const pulseflow = '/pulseflow';
const cppDiagnostic = '/cpp-diagnostic';

const PROJECT_TRANSITION_KEYS: Record<string, string> = {
  [stratum]: 'stratum',
  [planning]: 'planning',
  [optitriage]: 'optitriage',
  [cityflow]: 'cityflow',
  [smartClassroom]: 'smart-classroom',
  [pulseflow]: 'pulseflow',
  [cppDiagnostic]: 'cpp-diagnostic',
};

const ROUTE_TITLES: Record<string, string> = {
  [home]: 'Mayur Kaithwas — Intelligent Systems & Interactive Engineering',
  [stratum]: 'Stratum — Financial Network Evolution | Mayur Kaithwas',
  [planning]: 'Punarnirman — Phased Redevelopment Simulation | Mayur Kaithwas',
  [optitriage]: 'OptiTriage — Edge rPPG & Clinical Triage | Mayur Kaithwas',
  [cityflow]: 'CityFlow Command — AI Traffic & Emergency Routing | Mayur Kaithwas',
  [smartClassroom]: 'ESP32 Smart Classroom — Embedded Safety Hardware | Mayur Kaithwas',
  [pulseflow]: 'PulseFlow — Adaptive Priority Queue Benchmark | Mayur Kaithwas',
  [cppDiagnostic]: 'C++ Diagnostic — Compiler AST Error Explanation | Mayur Kaithwas',
};

type WorkPosition = { scroll: number; project: string };
type PreviewHistory = { work?: WorkPosition; fromWork?: WorkPosition };

function normalizeRoutePath(raw: string): string {
  const trimmed = raw.replace(/\/+$/, '') || '/';
  if (trimmed === '/__portfolio-v2') return home;
  if (trimmed.startsWith('/__portfolio-v2/')) {
    return trimmed.slice('/__portfolio-v2'.length) || home;
  }
  if (trimmed === '/projects/optitriage') return optitriage;
  if (trimmed === '/projects/cityflow-command') return cityflow;
  if (trimmed === '/projects/smart-classroom') return smartClassroom;
  return trimmed;
}

function jumpScroll(top: number) {
  const lenis = getLenis();
  if (lenis) {
    lenis.scrollTo(top, { immediate: true, force: true });
  } else {
    window.scrollTo({ top, behavior: 'instant' });
  }
}

export default function PortfolioPreview() {
  const [path, setPath] = useState(() => normalizeRoutePath(location.pathname));
  const wrapper = useRef<HTMLDivElement>(null);
  const activeTransition = useRef<ViewTransition | null>(null);
  const changingPage = useRef(false);

  useSmoothScroll(path);

  // Canonicalize legacy /__portfolio-v2* or /projects/optitriage URLs cleanly
  useEffect(() => {
    const canonical = normalizeRoutePath(location.pathname);
    if (canonical !== (location.pathname.replace(/\/+$/, '') || '/')) {
      window.history.replaceState(history.state, '', `${canonical}${location.hash}`);
    }
  }, []);

  useEffect(() => {
    document.title = ROUTE_TITLES[path] ?? ROUTE_TITLES[home];
    if (path !== home) {
      markPreloaderSeen();
    }
  }, [path]);

  function show(next: string, work?: WorkPosition) {
    const normalized = normalizeRoutePath(next);
    resetScrollStore();
    if (normalized === home) {
      markPreloaderSeen();
    }
    flushSync(() => setPath(normalized));
    if (normalized === home) {
      if (work) {
        jumpScroll(work.scroll);
        wrapper.current?.querySelector<HTMLAnchorElement>(`a[href="${work.project}"]`)?.focus({ preventScroll: true });
      } else {
        const workSection = document.getElementById('work');
        if (workSection) {
          const top = Math.max(0, workSection.getBoundingClientRect().top + window.scrollY - 24);
          jumpScroll(top);
        }
        document.getElementById('work-heading')?.focus({ preventScroll: true });
      }
    } else {
      if (!location.hash) jumpScroll(0);
      wrapper.current?.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
    }
  }

  function travel(_project: string, update: () => void) {
    const host = wrapper.current;
    if (!host || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      update();
      return;
    }
    activeTransition.current?.skipTransition();
    changingPage.current = true;
    const transition = document.startViewTransition(() => {
      try {
        update();
      } finally {
        changingPage.current = false;
      }
    });
    activeTransition.current = transition;
    const clear = () => {
      if (activeTransition.current !== transition) return;
      activeTransition.current = null;
    };
    void transition.finished.then(clear, clear);
  }

  useEffect(() => {
    function restore() {
      const next = normalizeRoutePath(location.pathname);
      const state: PreviewHistory | null = history.state;
      if (next === path) {
        if (next === home && state?.work) {
          jumpScroll(state.work.scroll);
        } else if (next === home) {
          document.getElementById(location.hash.slice(1) || 'top')?.scrollIntoView({ behavior: 'instant' });
        }
        return;
      }
      travel(next === home ? path : next, () => show(next, state?.work));
    }
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [path]);

  useEffect(() => {
    const previousRestoration = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    if (normalizeRoutePath(location.pathname) === home && location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    return () => { history.scrollRestoration = previousRestoration; };
  }, []);

  function navigate(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest('a');
    if (!link || link.origin !== location.origin || link.target || link.hasAttribute('download')) return;
    const next = normalizeRoutePath(link.pathname);

    if (next === path && link.hash) {
      const targetEl = document.getElementById(link.hash.slice(1));
      const lenis = getLenis();
      if (targetEl && lenis) {
        event.preventDefault();
        lenis.scrollTo(targetEl, { offset: -20, duration: 1.15 });
        return;
      }
    }

    if (path === home && next in PROJECT_TRANSITION_KEYS) {
      event.preventDefault();
      if (changingPage.current) return;
      const work = { scroll: window.scrollY, project: next };
      history.replaceState({ ...history.state, work }, '');
      travel(next, () => {
        history.pushState({ fromWork: work }, '', next);
        show(next);
      });
    } else if (path !== home && next in PROJECT_TRANSITION_KEYS && next !== path) {
      event.preventDefault();
      if (changingPage.current) return;
      const saved: PreviewHistory | null = history.state;
      const fromWork = saved?.fromWork;
      travel(next, () => {
        history.pushState(fromWork ? { fromWork } : {}, '', next);
        show(next);
      });
    } else if (path !== home && next === home && link.hasAttribute('data-home-top')) {
      event.preventDefault();
      if (changingPage.current) return;
      // Direct instant return to Hero top (no ViewTransition bitmap stall)
      markPreloaderSeen();
      history.pushState({}, '', home);
      resetScrollStore();
      flushSync(() => setPath(home));
      jumpScroll(0);
    } else if (path !== home && next === home && (link.hash === '#work' || link.hash === '#project-index' || !link.hash)) {
      event.preventDefault();
      if (changingPage.current) return;
      // Direct instant return to #work (no 500ms ViewTransition screenshot stall while WebGL mounts)
      const saved: PreviewHistory | null = history.state;
      const work = saved?.fromWork;
      history.pushState({ work }, '', `${home}${link.hash}`);
      show(home, work);
    }
  }

  const visitedFromWork = Boolean((history.state as PreviewHistory | null)?.fromWork);
  return (
    <div ref={wrapper} onClick={navigate} style={paletteStyle}>
      <CursorReticle routeKey={path} />
      <a
        href={path === home ? '#top' : home}
        data-home-top={path !== home ? '' : undefined}
        className={commonStyles.floatingBrand}
        aria-label={path === home ? 'Back to top' : 'Back to homepage'}
        title={path === home ? 'Back to top' : 'Back to homepage'}
        data-cursor="magnetic"
        onClick={(e) => {
          soundEngine.playTick();
          if (path === home) {
            e.preventDefault();
            const lenis = getLenis();
            if (lenis) {
              lenis.scrollTo(0, { duration: 1.05 });
            } else {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }
        }}
      >
        <BrandMark size={26} />
      </a>
      {path === stratum ? <StratumStory initialSnapshot={visitedFromWork ? 1 : 0} />
        : path === planning ? <PlanningStory />
        : path === optitriage ? <OptiTriageStory homeHref="/#work" />
        : path === cityflow ? <CityFlowStory />
        : path === smartClassroom ? <SmartClassroomStory />
        : path === pulseflow ? <PulseFlowStory />
        : path === cppDiagnostic ? <CppDiagnosticStory />
        : <HomepagePreview />}
    </div>
  );
}
