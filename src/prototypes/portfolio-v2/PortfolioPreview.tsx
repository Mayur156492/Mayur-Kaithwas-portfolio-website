import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import HomepagePreview from './HomepagePreview';
import PlanningStory from './PlanningStory';
import StratumStory from './StratumStory';
import { paletteStyle } from './palette';
import './projectTransition.css';

const home = '/__portfolio-v2';
const stratum = home + '/stratum';
const planning = home + '/punarnirman';

type WorkPosition = { scroll: number; project: string };
type PreviewHistory = { work?: WorkPosition; fromWork?: WorkPosition };

export default function PortfolioPreview() {
  const [path, setPath] = useState(location.pathname);
  const [heroSnapshot, setHeroSnapshot] = useState(0);
  const wrapper = useRef<HTMLDivElement>(null);
  const activeTransition = useRef<ViewTransition | null>(null);
  const changingPage = useRef(false);

  function show(next: string, work?: WorkPosition) {
    flushSync(() => setPath(next));
    if (next === home) {
      if (work) {
        window.scrollTo({ top: work.scroll, behavior: 'instant' });
        wrapper.current?.querySelector<HTMLAnchorElement>(`a[href="${work.project}"]`)?.focus({ preventScroll: true });
      } else {
        const heading = document.getElementById('work-heading');
        heading?.scrollIntoView({ block: 'start', behavior: 'instant' });
        heading?.focus({ preventScroll: true });
      }
    } else {
      if (!location.hash) window.scrollTo({ top: 0, behavior: 'instant' });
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
      const next = location.pathname;
      const state: PreviewHistory | null = history.state;
      if (next === path) {
        // Stratum restores its own chapter anchors.
        if (next === home && state?.work) {
          window.scrollTo({ top: state.work.scroll, behavior: 'instant' });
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
    if (location.pathname === home && location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    return () => { history.scrollRestoration = previousRestoration; };
  }, []);

  function navigate(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest('a');
    if (!link || link.origin !== location.origin || link.target || link.hasAttribute('download')) return;
    const next = link.pathname;
    if (path === home && (next === stratum || next === planning)) {
      event.preventDefault();
      if (changingPage.current) return;
      const work = { scroll: scrollY, project: next };
      history.replaceState({ ...history.state, work }, '');
      travel(next, () => {
        history.pushState({ fromWork: work }, '', link.href);
        show(next);
      });
    } else if (path !== home && next === home && link.hash === '#work') {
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
      {path === stratum ? <StratumStory initialSnapshot={visitedFromWork ? 1 : 0} />
        : path === planning ? <PlanningStory />
        : <HomepagePreview snapshot={heroSnapshot} onSnapshotChange={setHeroSnapshot} />}
    </div>
  );
}
