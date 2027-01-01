import { lazy, Suspense, useEffect, useRef, useState, type MouseEvent } from 'react';
import { usePortfolioFonts } from './usePortfolioFonts';
import { SoundToggle } from './audio/SoundToggle';
import { CaseStudyFooter } from './CaseStudyFooter';
import { CaseStudyHeading, CaseStudyScrollBar, ChapterKicker } from './CaseStudyChrome';
import { soundEngine } from './audio/soundEngine';
import { getLenis } from './useSmoothScroll';
import {
  PIPELINE_STAGES,
  WORKLOAD_PROFILES,
  type PipelineStageSpec,
  type WorkloadProfileId,
} from './pulseFlowData';
import common from './homepage.module.css';
import styles from './stratumStory.module.css';

const PulseFlowScene3D = lazy(() => import('./scenes/PulseFlowScene3D'));

const CHAPTERS = [
  { id: 'bottleneck', nav: 'Bottleneck', title: 'Strict FIFO stalls urgent events behind heavy batch work.', camera: 0 },
  { id: 'stress', nav: 'Stress Queue', title: 'Compare tail latency under burst and storm load.', camera: 0.34 },
  { id: 'pipeline', nav: 'Inspect Pipeline', title: 'Elevate priority frames without starving batch jobs.', camera: 0.68 },
  { id: 'benchmark', nav: 'Benchmark & PR', title: 'Reproducible load harness shipped as a pull request.', camera: 1 },
] as const;

const PULSEFLOW_PR_URL = 'https://github.com/harsh07dev/VH26-Binary-Bandits/pull/3';

export default function PulseFlowStory() {
  usePortfolioFonts();
  const [chapter, setChapter] = useState(0);
  const [workload, setWorkload] = useState<WorkloadProfileId>('burst');
  const [selectedStage, setSelectedStage] = useState<PipelineStageSpec['id'] | null>('adaptive');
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

  const activeProfile = WORKLOAD_PROFILES.find((p) => p.id === workload) ?? WORKLOAD_PROFILES[1];
  const inspected = PIPELINE_STAGES.find((s) => s.id === selectedStage) ?? PIPELINE_STAGES[2];

  return (
    <div className={`${common.page} ${styles.page}`}>
      <CaseStudyScrollBar />
      <a className={common.skip} href="#bottleneck" onClick={openChapter}>Skip to case study</a>
      <header className={styles.header}>
        <a href="/#work">← Selected work</a>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '18px' }}>
          <SoundToggle />
          <span>PULSEFLOW / Adaptive Queue Benchmarking</span>
        </div>
      </header>

      <main className={styles.shell}>
        <section className={styles.intro} aria-labelledby="pulseflow-title">
          <CaseStudyHeading id="pulseflow-title" number="06" category="Adaptive Queue Engine" title="PulseFlow" />
          <div>
            <p>Adaptive priority event scheduling benchmarked head-to-head against a strict FIFO baseline under burst traffic.</p>
            <a href="#bottleneck" className={styles.accentLink} onClick={openChapter}>Enter the benchmark ↓</a>
          </div>
        </section>

        <dl className={styles.specStrip} aria-label="Technical specifications">
          <div><dt>Focus</dt><dd>Adaptive Priority Scheduling vs FIFO</dd></div>
          <div><dt>Metrics</dt><dd>p50 / p95 / p99 Wait Time · Throughput</dd></div>
          <div><dt>Safeguard</dt><dd>Dynamic Aging Against Batch Starvation</dd></div>
          <div><dt>Delivery</dt><dd>VH26 Binary Bandits · PR #3 Benchmark</dd></div>
        </dl>

        <div className={styles.journey} ref={container}>
          <div className={styles.world}>
            <nav className={styles.chapters} aria-label="PulseFlow chapters">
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

            <figure className={styles.figure} data-pulseflow-panel>
              <div className={styles.canvas} data-cursor="drag">
                {use3D && (
                  <>
                    <div className={common.stageVeil} data-ready={ready ? 'true' : undefined} aria-hidden="true" />
                    <Suspense fallback={null}>
                      <PulseFlowScene3D
                        workload={workload}
                        chapterProgress={CHAPTERS[chapter].camera}
                        selectedStage={chapter === 2 ? selectedStage : null}
                        interactive
                        onSelectStage={(id) => {
                          setSelectedStage(id);
                          soundEngine.playTick();
                        }}
                        onReady={() => setReady(true)}
                      />
                    </Suspense>
                  </>
                )}
              </div>
              <figcaption className={styles.caption}>
                <span>{activeProfile.headline}</span>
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
                      Event-driven backends frequently default to a single FIFO queue. When bulk analytical jobs arrive in bursts, tiny high-priority user events get trapped behind them—creating severe head-of-line blocking.
                    </p>
                    <p>
                      PulseFlow pairs two parallel processing chutes fed by an identical event trace: the rear chute enforces strict FIFO ordering while the foreground adaptive chute routes urgent brass frames onto an elevated express rail.
                    </p>
                    <a href="#stress" className={styles.accentLink} onClick={openChapter}>Stress the queue ↓</a>
                  </>
                )}

                {index === 1 && (
                  <>
                    <p>
                      Switch workload intensity below to watch head-of-line congestion compress the rear FIFO lane while the rotating priority gate maintains express clearance up front.
                    </p>
                    <div className={styles.controls} role="group" aria-label="Queue workload profiles">
                      {WORKLOAD_PROFILES.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={workload === opt.id}
                          data-cursor="magnetic"
                          onClick={() => {
                            setWorkload(opt.id);
                            soundEngine.playToggle(opt.id !== 'steady');
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p role="status" className={styles.note}>{activeProfile.status}</p>
                  </>
                )}

                {index === 2 && (
                  <>
                    <p>
                      Priority queues only stay healthy when low-priority work cannot starve indefinitely. Aging multipliers progressively lift waiting batch jobs so throughput remains fair after each spike subsides.
                    </p>
                    <p>
                      Click any stage in the 3D pipeline rig—or select one below—to inspect its role in the benchmark harness.
                    </p>
                    <div className={styles.controls} role="group" aria-label="Inspect pipeline stages">
                      {PIPELINE_STAGES.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          aria-pressed={selectedStage === st.id}
                          data-cursor="magnetic"
                          onClick={() => {
                            setSelectedStage(st.id);
                            soundEngine.playTick();
                          }}
                        >
                          {st.code} · {st.name}
                        </button>
                      ))}
                    </div>
                    <p role="status" className={styles.note}>
                      <strong>{inspected.code} — {inspected.name}</strong> ({inspected.metric}).{' '}
                      {inspected.summary}
                    </p>
                  </>
                )}

                {index === 3 && (
                  <>
                    <p>
                      Built during VH26 Binary Bandits, the benchmark pull request instruments deterministic replay traces so every scheduling adjustment can be verified against tail-latency percentiles rather than guesswork.
                    </p>
                    <p>
                      <a
                        href={PULSEFLOW_PR_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.accentLink}
                        data-cursor="explore"
                        onClick={() => soundEngine.playConfirm()}
                      >
                        Inspect Pull Request #3 on GitHub ↗
                      </a>
                    </p>
                  </>
                )}
              </section>
            ))}
          </div>
        </div>
      </main>

      <CaseStudyFooter currentPath="/pulseflow" />
    </div>
  );
}
