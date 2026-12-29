import { lazy, Suspense, useEffect, useRef, useState, type MouseEvent } from 'react';
import { Diagram } from './StratumDiagram';
import { changedNodes, connections, newConnection } from './network';
import type { createScene } from './scene';
import { usePortfolioFonts } from './usePortfolioFonts';
import common from './homepage.module.css';
import styles from './stratumStory.module.css';

const WaveSheetBackground = lazy(() => import('./WaveSheetBackground'));

const chapters = [
  { id: 'question', nav: 'Question', title: 'A network is a moment in time.', camera: 0 },
  { id: 'simulation', nav: 'Simulate', title: 'Build an example with a known answer.', camera: .28 },
  { id: 'inspection', nav: 'Inspect', title: 'Follow the new connection.', camera: .64 },
  { id: 'verification', nav: 'Verify', title: 'Make each result checkable.', camera: 1 },
] as const;

const inspectable = [8, 9, 10];
const account = (index: number) => String.fromCharCode(65 + index);

export default function StratumStory({ initialSnapshot = 0 }: { initialSnapshot?: number }) {
  usePortfolioFonts();
  const [chapter, setChapter] = useState(0);
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const selectedSnapshot = useRef(initialSnapshot);
  const [inspected, setInspected] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const controller = useRef<ReturnType<typeof createScene> | null>(null);
  const inInspection = chapter === 2;

  useEffect(() => {
    const panel = container.current;
    if (!panel) return;
    const sections = [...panel.querySelectorAll<HTMLElement>('[data-story-chapter]')];
    let frame = 0;
    function sync() {
      frame = 0;
      const line = innerHeight * (innerWidth <= 780 ? .72 : .42);
      let current = 0;
      sections.forEach((section, index) => {
        if (section.getBoundingClientRect().top <= line) current = index;
      });
      if (Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2) {
        current = sections.length - 1;
      }
      setChapter(current);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(sync);
    }
    sync();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    function restoreChapter() {
      if (!location.pathname.endsWith('/stratum')) return;
      const linkedChapter = sections.find(section => `#${section.id}` === location.hash);
      if (linkedChapter) linkedChapter.scrollIntoView({ block: 'start', behavior: 'instant' });
      else window.scrollTo({ top: 0, behavior: 'instant' });
    }
    if (location.hash) restoreChapter();
    window.addEventListener('popstate', restoreChapter);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('popstate', restoreChapter);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let generation = 0;
    const removeScene = () => {
      controller.current?.dispose();
      controller.current = null;
    };
    const init = async () => {
      const current = ++generation;
      removeScene();
      setReady(false);
      if (motion.matches || new URLSearchParams(location.search).has('schematic')) return;
      try {
        const factory = await import('./scene');
        if (generation !== current || !viewport.current) return;
        controller.current = factory.createScene(viewport.current, () => {
          removeScene();
          setReady(false);
        }, { onInspect: setInspected }, { onFirstFrame: () => setReady(true) });
        controller.current.snapshot(selectedSnapshot.current);
      } catch {
        removeScene();
        setReady(false);
      }
    };
    void init();
    motion.addEventListener('change', init);
    return () => {
      generation++;
      motion.removeEventListener('change', init);
      removeScene();
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    controller.current?.scroll(chapters[chapter].camera);
    controller.current?.snapshot(snapshot);
    controller.current?.inspect(inInspection ? inspected : null);
  }, [ready, chapter, snapshot, inInspection, inspected]);

  const links = connections.filter(([a, b], index) => (a === inspected || b === inspected) && (snapshot || index !== newConnection));
  const newLink = snapshot === 1 && (inspected === 8 || inspected === 10);
  function openChapter(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
    const hash = event.currentTarget.hash;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    event.preventDefault();
    if (location.hash !== hash) history.pushState(history.state, '', hash);
    target.focus({ preventScroll: true });
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' });
  }

  return (
    <div className={`${common.page} ${styles.page}`}>
      <a className={common.skip} href="#question" onClick={openChapter}>Skip to the story</a>
      <header className={styles.header}>
        <a href="/__portfolio-v2#work">← Selected work</a>
        <a href="https://github.com/aradhyags7/TechFiesta/pull/3">Contribution on GitHub ↗</a>
      </header>
      <main className={styles.shell}>
        <section className={styles.intro} aria-labelledby="stratum-title">
          <h1 id="stratum-title" tabIndex={-1}>Stratum</h1>
          <div>
            <p>How I helped build tools to follow the evolution of a transaction network.</p>
            <a href="#question" className={styles.accentLink} onClick={openChapter}>Enter the network ↓</a>
          </div>
        </section>
        <div className={styles.journey} ref={container}>
          <div className={styles.world}>
            <nav className={styles.chapters} aria-label="Story chapters">
              {chapters.map((item, index) => (
                <a key={item.id} href={`#${item.id}`} onClick={openChapter} aria-current={chapter === index ? 'location' : undefined}>{item.nav}</a>
              ))}
            </nav>
            <figure className={styles.figure}>
              <div className={styles.canvas} data-stratum-panel data-stratum-renderer={ready ? '3d' : 'diagram'}>
                <Suspense fallback={<div className={common.waveSheet} aria-hidden="true" />}>
                  <WaveSheetBackground className={common.waveSheet} />
                </Suspense>
                {!ready && <Diagram snapshot={snapshot} inspected={inInspection ? inspected : null} />}
                <div ref={viewport} className={common.viewport} />
              </div>
              <figcaption className={styles.caption}>
                <span>Snapshot 0{snapshot + 1}</span><span>Fictional network</span>
              </figcaption>
            </figure>
          </div>
          <div className={styles.story}>
            {chapters.map((item, index) => (
              <section key={item.id} id={item.id} tabIndex={-1} data-story-chapter aria-labelledby={`heading-${item.id}`}>
                <h2 id={`heading-${item.id}`}>{item.title}</h2>
                {index === 0 && <>
                  <p>Stratum is a team project for exploring financial networks. I worked on two parts of it: the modules that describe how accounts and connections change, and the simulator that gives those modules repeatable examples to work with.</p>
                  <p>The diagram follows one fictional network. Start with a baseline, introduce one change, and see which part of the network it affects.</p>
                  <a href="#simulation" className={styles.accentLink} onClick={openChapter}>Run the scenario ↓</a>
                </>}
                {index === 1 && <>
                  <p>I built seeded generators for synthetic accounts and transactions. A fixed seed let us replay a scenario and check what the analysis reported against the changes we had deliberately introduced.</p>
                  <p>This simplified scenario adds exactly one connection, between accounts I and K.</p>
                  <div className={styles.controls} role="group" aria-label="Transaction snapshots">
                    {[0, 1].map(value => <button key={value} type="button" aria-pressed={snapshot === value} onClick={() => {
                      selectedSnapshot.current = value;
                      setSnapshot(value);
                    }}>Snapshot 0{value + 1}</button>)}
                  </div>
                  <p role="status" className={styles.note}>{snapshot ? 'I ↔ K added. The surrounding cluster is highlighted.' : 'Baseline shown. I and K have no direct connection.'}</p>
                </>}
                {index === 2 && <>
                  <p>A new connection can change the structure around several accounts. My work included account-role assessment, network fingerprints, and analysis of how relationships evolve between snapshots.</p>
                  <p>{ready ? 'Pick a node in the scene or select an account below to inspect its connections.' : 'Select an account below to inspect its connections in the diagram.'}</p>
                  <div className={styles.controls} role="group" aria-label="Inspect a fictional account">
                    {inspectable.map(node => <button key={node} type="button" aria-pressed={inspected === node} onClick={() => setInspected(node)}>Account {account(node)}</button>)}
                  </div>
                  <p role="status" className={styles.note}>
                    {inspected === null ? 'Choose an account to see its direct connections.' : `Account ${account(inspected)} · ${links.length} direct connections. ${newLink ? 'The new I ↔ K link ends here.' : changedNodes.has(inspected) ? 'This account sits in the surrounding cluster.' : 'Its direct connections stay the same in this example.'}`}
                  </p>
                </>}
                {index === 3 && <>
                  <p>I added fixtures and tests alongside the intelligence and simulation modules. The handoff work gave other parts of the system versioned outputs they could consume, including network descriptors and evidence attached to account-role proposals.</p>
                  <p>In this illustration, the check is simple: I and K gain a direct connection in Snapshot 02, and the rest of the direct links stay the same.</p>
                  <div className={styles.evidence}>
                    <a href="https://github.com/aradhyags7/TechFiesta/pull/3">Simulation and intelligence modules ↗</a>
                    <a href="https://github.com/aradhyags7/TechFiesta/pull/10">Integration handoffs ↗</a>
                  </div>
                </>}
              </section>
            ))}
          </div>
        </div>
      </main>
      <footer className={styles.footer}>
        <a href="/__portfolio-v2#work">← Back to selected work</a>
      </footer>
    </div>
  );
}
