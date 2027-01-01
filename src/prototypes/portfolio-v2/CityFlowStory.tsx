import { lazy, Suspense, useEffect, useRef, useState, type MouseEvent } from 'react';
import { usePortfolioFonts } from './usePortfolioFonts';
import { SoundToggle } from './audio/SoundToggle';
import { CaseStudyFooter } from './CaseStudyFooter';
import { CaseStudyHeading, CaseStudyScrollBar, ChapterKicker } from './CaseStudyChrome';
import { soundEngine } from './audio/soundEngine';
import { getLenis } from './useSmoothScroll';
import { JUNCTIONS, SCENARIOS, type CityFlowScenario } from './cityFlowData';
import common from './homepage.module.css';
import styles from './stratumStory.module.css';

const CityFlowScene3D = lazy(() => import('./scenes/CityFlowScene3D'));

const CHAPTERS = [
  { id: 'topology', nav: 'Topology', title: 'Urban gridlock starts as a localized graph failure.', camera: 0 },
  { id: 'incident', nav: 'Simulate', title: 'Isolate the bottleneck before it cascades.', camera: 0.34 },
  { id: 'junctions', nav: 'Inspect', title: 'Inspect every junction along the corridor.', camera: 0.68 },
  { id: 'pipeline', nav: 'Pipeline', title: 'Keep routing explainable under load.', camera: 1 },
] as const;

const QUICK_JUNCTIONS = ['j5', 'j1', 'j8', 'j3'] as const;

export default function CityFlowStory() {
  usePortfolioFonts();
  const [chapter, setChapter] = useState(0);
  const [scenario, setScenario] = useState<CityFlowScenario>('priority');
  const [selectedJunction, setSelectedJunction] = useState<string | null>('j5');
  const [ready, setReady] = useState(false);
  const [use3D, setUse3D] = useState(true);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const schematic = new URLSearchParams(location.search).has('schematic');
    const sync = () => {
      const enabled = !motion.matches && !schematic;
      setUse3D(enabled);
      if (!enabled) setReady(false);
    };
    sync();
    motion.addEventListener('change', sync);
    return () => motion.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const panel = container.current;
    if (!panel) return;
    const sections = [...panel.querySelectorAll<HTMLElement>('[data-story-chapter]')];
    let frame = 0;
    function sync() {
      frame = 0;
      const line = innerHeight * (innerWidth <= 780 ? 0.72 : 0.42);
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
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  function openChapter(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
    const hash = event.currentTarget.hash;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    event.preventDefault();
    if (location.hash !== hash) history.pushState(history.state, '', hash);
    target.focus({ preventScroll: true });
    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(target, { offset: -90, duration: 1.05 });
    } else {
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' });
    }
  }

  const activeScenario = SCENARIOS.find((s) => s.id === scenario) ?? SCENARIOS[2];
  const inspected = JUNCTIONS.find((j) => j.id === selectedJunction) ?? JUNCTIONS[4];

  return (
    <div className={`${common.page} ${styles.page}`}>
      <CaseStudyScrollBar />
      <a className={common.skip} href="#topology" onClick={openChapter}>Skip to case study</a>
      <header className={styles.header}>
        <a href="/#work">← Selected work</a>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '18px' }}>
          <SoundToggle />
          <span>CITYFLOW COMMAND / AI Traffic Routing</span>
        </div>
      </header>

      <main className={styles.shell}>
        <section className={styles.intro} aria-labelledby="cityflow-title">
          <CaseStudyHeading id="cityflow-title" number="04" category="AI Traffic Routing" title="CityFlow" />
          <div>
            <p>AI-driven traffic congestion prediction, Isolation Forest anomaly detection, and dynamic A* emergency-priority routing.</p>
            <a href="#topology" className={styles.accentLink} onClick={openChapter}>Enter the corridor ↓</a>
          </div>
        </section>

        <dl className={styles.specStrip} aria-label="Technical specifications">
          <div><dt>Role</dt><dd>System Architect &amp; Algorithm Engineer</dd></div>
          <div><dt>Models</dt><dd>LSTM / GRU · Random Forest · Isolation Forest</dd></div>
          <div><dt>Routing</dt><dd>Modified BPR Impedance · A* / Dijkstra</dd></div>
          <div><dt>Stack</dt><dd>Python · FastAPI · GeoPandas · TypeScript</dd></div>
        </dl>

        <div className={styles.journey} ref={container}>
          <div className={styles.world}>
            <nav className={styles.chapters} aria-label="CityFlow chapters">
              {CHAPTERS.map((item, index) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={openChapter}
                  aria-current={chapter === index ? 'location' : undefined}
                >
                  {item.nav}
                </a>
              ))}
            </nav>

            <figure className={styles.figure} data-cityflow-panel>
              <div className={styles.canvas} data-cursor="drag">
                {use3D && (
                  <>
                    <div className={common.stageVeil} data-ready={ready ? 'true' : undefined} aria-hidden="true" />
                    <Suspense fallback={null}>
                      <CityFlowScene3D
                        scenario={scenario}
                        chapterProgress={CHAPTERS[chapter].camera}
                        selectedJunction={chapter === 2 ? selectedJunction : null}
                        interactive
                        onSelectJunction={(id) => {
                          setSelectedJunction(id);
                          soundEngine.playTick();
                        }}
                        onReady={() => setReady(true)}
                      />
                    </Suspense>
                  </>
                )}
              </div>
              <figcaption className={styles.caption}>
                <span>{activeScenario.headline}</span>
              </figcaption>
            </figure>
          </div>

          <div className={styles.story}>
            {CHAPTERS.map((item, index) => (
              <section
                key={item.id}
                id={item.id}
                tabIndex={-1}
                data-story-chapter
                data-active={chapter === index ? 'true' : undefined}
                aria-labelledby={`heading-${item.id}`}
              >
                <ChapterKicker index={index} total={CHAPTERS.length} label={item.nav} />
                <h2 id={`heading-${item.id}`}>{item.title}</h2>

                {index === 0 && (
                  <>
                    <p>
                      Conventional municipal signals rely on static time-of-day schedules that collapse when an unscheduled lane blockage or storm hits a central junction.
                    </p>
                    <p>
                      CityFlow Command models the metropolitan arterial grid as a directed multigraph (J-01 through J-09), fusing loop counts, GIS link capacities, and weather friction into a rolling 15-minute forecasting window.
                    </p>
                    <a href="#incident" className={styles.accentLink} onClick={openChapter}>Trigger an incident ↓</a>
                  </>
                )}

                {index === 1 && (
                  <>
                    <p>
                      Instead of letting black-box control overwrite the whole city, CityFlow separates neural congestion forecasting (LSTM / GRU) and anomaly detection (Isolation Forest) from deterministic graph rerouting.
                    </p>
                    <div className={styles.controls} role="group" aria-label="Traffic simulation scenarios">
                      {SCENARIOS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={scenario === opt.id}
                          data-cursor="magnetic"
                          onClick={() => {
                            setScenario(opt.id);
                            soundEngine.playToggle(opt.id !== 'baseline');
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p role="status" className={styles.note}>{activeScenario.status}</p>
                  </>
                )}

                {index === 2 && (
                  <>
                    <p>
                      Localized subgraph partitioning limits rerouting to the bounding radius around flagged bottleneck vertices, preventing spillback onto unrelated corridors.
                    </p>
                    <p>
                      Click any of the 9 junction pylons in the 3D city grid—or select a key node below—to inspect its live routing role.
                    </p>
                    <div className={styles.controls} role="group" aria-label="Inspect traffic junctions">
                      {QUICK_JUNCTIONS.map((id) => {
                        const j = JUNCTIONS.find((itemJ) => itemJ.id === id)!;
                        return (
                          <button
                            key={id}
                            type="button"
                            aria-pressed={selectedJunction === id}
                            data-cursor="magnetic"
                            onClick={() => {
                              setSelectedJunction(id);
                              soundEngine.playTick();
                            }}
                          >
                            {j.code} · {j.role}
                          </button>
                        );
                      })}
                    </div>
                    <p role="status" className={styles.note}>
                      <strong>{inspected.code} — {inspected.name}</strong> ({scenario === 'baseline' ? inspected.baselineSpeed : inspected.anomalySpeed}).{' '}
                      {inspected.priorityNote}
                    </p>
                  </>
                )}

                {index === 3 && (
                  <>
                    <p>
                      Separating statistical prediction from deterministic A* / Dijkstra impedance optimization guarantees every emergency-priority route and diversion plan remains auditable and reproducible.
                    </p>
                    <p>
                      After emergency vehicle clearance along J-01 → J-03, a phased 3-cycle dispersion recovery restores perpendicular arterial balance without starving cross-traffic.
                    </p>
                  </>
                )}
              </section>
            ))}
          </div>
        </div>
      </main>

      <CaseStudyFooter currentPath="/cityflow" />
    </div>
  );
}
