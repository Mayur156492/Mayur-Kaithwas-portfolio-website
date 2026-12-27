import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import HomepagePreview from './HomepagePreview';
import PlanningStory from './PlanningStory';
import './planningTransition.css';

const projectPath = '/__portfolio-v2/punarnirman';

export default function PlanningJourney() {
  const [inside, setInside] = useState(location.pathname === projectPath);
  const navigating = useRef(false);
  useEffect(() => {
    const onBack = () => {
      flushSync(() => setInside(location.pathname === projectPath));
      if (history.state?.planningScroll != null) {
        window.scrollTo({ top: history.state.planningScroll, behavior: 'instant' });
        document.querySelector<HTMLAnchorElement>('a[href="' + projectPath + '"]')?.focus({preventScroll:true});
      }
    };
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, []);

  function enter(event: MouseEvent<HTMLDivElement>) {
    const link = (event.target as Element).closest('a');
    if (link?.pathname !== projectPath || inside || event.defaultPrevented || event.button ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    event.preventDefault();
    if (navigating.current) return;
    navigating.current = true;
    history.replaceState({...history.state, planningScroll: scrollY}, '');
    const transition = document.startViewTransition(() => {
      history.pushState(null, '', link.href);
      flushSync(() => setInside(true));
      window.scrollTo({top:0, behavior:'instant'});
      const title = document.querySelector<HTMLElement>('main h1');
      title?.focus({preventScroll:true});
    });
    void transition.finished.finally(() => { navigating.current = false; });
  }

  return <div onClick={enter}>{inside ? <PlanningStory /> : <HomepagePreview />}</div>;
}
