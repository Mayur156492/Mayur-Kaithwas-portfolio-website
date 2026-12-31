import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import HomepagePreview from './HomepagePreview';
import OptiTriageStory from './OptiTriageStory';
import PlanningStory from './PlanningStory';
import StratumStory from './StratumStory';
import { paletteStyle } from './palette';
import { getLenis, useSmoothScroll } from './useSmoothScroll';
import { resetScrollStore } from './scrollStore';
import { CursorReticle } from './stage/CursorReticle';
import './projectTransition.css';

const home = '/__portfolio-v2';
const stratum = home + '/stratum';
const planning = home + '/punarnirman';
const optitriage = home + '/optitriage';

const ROUTE_TITLES: Record<string, string> = {
  [home]: 'Mayur Kaithwas — Intelligent Systems & Interactive Engineering',
  [stratum]: 'Stratum — Financial Network Evolution | Mayur Kaithwas',
  [planning]: 'Punarnirman — Phased Redevelopment Simulation | Mayur Kaithwas',
  [optitriage]: 'OptiTriage — Edge rPPG & Clinical Triage | Mayur Kaithwas',
};

type WorkPosition = { scroll: number; project: string };
type PreviewHistory = { work?: WorkPosition; fromWork?: WorkPosition };

function normalizePreviewPath(raw: string) {
  const trimmed = raw.replace(/\/+$/, '');
  return trimmed || home;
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
  const [path, setPath] = useState(() => normalizePreviewPath(location.pathname));
  const wrapper = useRef<HTMLDivElement>(null);
  const activeTransition = useRef<ViewTransition | null>(null);
  const changingPage = useRef(false);

  useSmoothScroll(path);

  useEffect(() => {
    document.title = ROUTE_TITLES[path] ?? ROUTE_TITLES[home];
  }, [path]);

  function show(next: string, work?: WorkPosition) {
    const normalized = normalizePreviewPath(next);
    resetScrollStore();
    flushSync(() => setPath(normalized));
    if (normalized === home) {
      if (work) {
        jumpScroll(work.scroll);
        wrapper.current?.querySelector<HTMLAnchorElement>(`a[href="${work.project}"]`)?.focus({ preventScroll: true });
      } else {
        const heading = document.getElementById('work-heading');
        heading?.scrollIntoView({ block: 'start', behavior: 'instant' });
        heading?.focus({ preventScroll: true });
      }
    } else {
      if (!location.hash) jumpScroll(0);
      wrapper.current?.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
    }
  }

  function travel(project: string, update: () => void) {
    const host = wrapper.current;
    if (!host || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      update();
      return;
    }
    activeTransition.current?.skipTransition();
    host.dataset.projectTransition = project === stratum ? 'stratum' : 'planning';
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
      delete host.dataset.projectTransition;
    };
    void transition.finished.then(clear, clear);
  }

  useEffect(() => {
    function restore() {
      const next = normalizePreviewPath(location.pathname);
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
    if (normalizePreviewPath(location.pathname) === home && location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    return () => { history.scrollRestoration = previousRestoration; };
  }, []);

  function navigate(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest('a');
    if (!link || link.origin !== location.origin || link.target || link.hasAttribute('download')) return;
    const next = normalizePreviewPath(link.pathname);

    // Smooth-scroll in-page anchor links via Lenis when on the same route
    if (next === path && link.hash) {
      const targetEl = document.getElementById(link.hash.slice(1));
      const lenis = getLenis();
      if (targetEl && lenis) {
        event.preventDefault();
        lenis.scrollTo(targetEl, { offset: -20, duration: 1.15 });
        return;
      }
    }

    if (path === home && (next === stratum || next === planning || next === optitriage)) {
      event.preventDefault();
      if (changingPage.current) return;
      const work = { scroll: window.scrollY, project: next };
      history.replaceState({ ...history.state, work }, '');
      travel(next, () => {
        history.pushState({ fromWork: work }, '', link.href);
        show(next);
      });
    } else if (path !== home && next === home && (link.hash === '#work' || link.hash === '#project-index')) {
      event.preventDefault();
      if (changingPage.current) return;
      const saved: PreviewHistory | null = history.state;
      const work = saved?.fromWork;
      travel(path, () => {
        history.pushState({ work }, '', link.href);
        show(home, work);
      });
    }
  }

  const visitedFromWork = Boolean((history.state as PreviewHistory | null)?.fromWork);
  return (
    <div ref={wrapper} onClick={navigate} style={paletteStyle}>
      <CursorReticle />
      {path === stratum ? <StratumStory initialSnapshot={visitedFromWork ? 1 : 0} />
        : path === planning ? <PlanningStory />
        : path === optitriage ? <OptiTriageStory />
        : <HomepagePreview />}
    </div>
  );
}
