import { lazy, Suspense, useEffect, useRef, useState, type MouseEvent } from 'react';
import { usePortfolioFonts } from './usePortfolioFonts';
import { SoundToggle } from './audio/SoundToggle';
import { CaseStudyFooter } from './CaseStudyFooter';
import { CaseStudyHeading, CaseStudyScrollBar, ChapterKicker } from './CaseStudyChrome';
import { soundEngine } from './audio/soundEngine';
import { getLenis } from './useSmoothScroll';
import {
  FEED_MODES,
  OPTICAL_ROIS,
  type OpticalFeedMode,
  type OpticalRoiId,
} from './optiTriageData';
import common from './homepage.module.css';
import styles from './stratumStory.module.css';

const OptiTriageScene3D = lazy(() => import('./scenes/OptiTriageScene3D'));

const CHAPTERS = [
  { id: 'optical', nav: 'Optical', title: 'Extract pulse without touching the patient.', camera: 0 },
  { id: 'perturb', nav: 'Stress Test', title: 'When should a signal be withheld?', camera: 0.34 },
  { id: 'rois', nav: 'Inspect ROIs', title: 'Not every pixel on a face carries pulse.', camera: 0.68 },
  { id: 'privacy', nav: 'Edge Privacy', title: 'Zero raw video leaves the browser.', camera: 1 },
] as const;

function CompactOscilloscope({ feedMode }: { feedMode: OpticalFeedMode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const draw = (now: number) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const t = reduced ? 2.2 : now / 1000;
      ctx.clearRect(0, 0, w, h);

      const pad = 16;
      const plotW = w - pad * 2;
      const midY = h * 0.52;

      ctx.strokeStyle = 'rgba(222, 215, 201, 0.12)';
      ctx.beginPath();
      ctx.moveTo(pad, midY);
      ctx.lineTo(pad + plotW, midY);
      ctx.stroke();

      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const u = i / 160;
        const phase = (u * 3.2 - t * 1.2) * Math.PI * 2;
        const clean =
          Math.exp(-((Math.sin(phase * 0.5) ** 2) * 20)) +
          Math.exp(-((Math.sin((phase - 0.92) * 0.5) ** 2) * 30)) * 0.44 -
          0.16 * Math.sin(phase);
        const lowNoise = Math.sin(u * 44 + t * 9) * 0.16;
        const motion =
          Math.sin(u * 29 + t * 8.4) * 0.52 +
          Math.cos(u * 13 - t * 5.2) * 0.44 +
          Math.sin(u * 61 + t * 13) * 0.26;

        const val =
          feedMode === 'motion'
            ? clean * 0.28 + motion
            : feedMode === 'low-light'
              ? clean * 0.72 + lowNoise
              : clean;

        const x = pad + u * plotW;
        const y = midY - val * (h * 0.34);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = feedMode === 'motion' ? 'rgba(222, 215, 201, 0.45)' : '#c49a5d';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      if (!reduced) raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [feedMode]);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '92px', display: 'block' }} />;
}

export default function OptiTriageStory({ homeHref = '/#work' }: { homeHref?: string }) {
  usePortfolioFonts();
  const [chapter, setChapter] = useState(0);
  const [feedMode, setFeedMode] = useState<OpticalFeedMode>('clean');
  const [selectedRoi, setSelectedRoi] = useState<OpticalRoiId | null>('forehead');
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

  const activeFeed = FEED_MODES.find((f) => f.id === feedMode) ?? FEED_MODES[0];
  const activeRoi = OPTICAL_ROIS.find((r) => r.id === selectedRoi) ?? OPTICAL_ROIS[0];

  return (
    <div className={`${common.page} ${styles.page}`}>
      <CaseStudyScrollBar />
      <a className={common.skip} href="#optical" onClick={openChapter}>Skip to case study</a>
      <header className={styles.header}>
        <a href={homeHref}>← Selected work</a>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '18px' }}>
          <SoundToggle />
          <span>OPTITRIAGE / Edge rPPG prototype</span>
        </div>
      </header>

      <main className={styles.shell}>
        <section className={styles.intro} aria-labelledby="optitriage-title">
          <CaseStudyHeading id="optitriage-title" number="03" category="Edge rPPG & Triage" title="OptiTriage" />
          <div>
            <p>Browser-native rPPG vital sign derivation and Signal Quality Index gating with zero raw video transmission.</p>
            <a href="#optical" className={styles.accentLink} onClick={openChapter}>Enter the optical stage ↓</a>
          </div>
        </section>

        <dl className={styles.specStrip} aria-label="Technical specifications">
          <div><dt>Role</dt><dd>Systems &amp; Signal Processing Engineer</dd></div>
          <div><dt>Pipeline</dt><dd>MediaPipe 468-pt · CHROM · Butterworth / FFT</dd></div>
          <div><dt>Runtime</dt><dd>Web Workers · WebAssembly · WebGPU</dd></div>
          <div><dt>Safety Gate</dt><dd>Continuous SQI Rejection + NEWS2 Stratification</dd></div>
        </dl>

        <div className={styles.journey} ref={container}>
          <div className={styles.world}>
            <nav className={styles.chapters} aria-label="OptiTriage chapters">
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

            <figure className={styles.figure} data-optitriage-panel>
              <div className={styles.canvas} data-cursor="drag">
                {use3D && (
                  <>
                    <div className={common.stageVeil} data-ready={ready ? 'true' : undefined} aria-hidden="true" />
                    <Suspense fallback={null}>
                      <OptiTriageScene3D
                        feedMode={feedMode}
                        chapterProgress={CHAPTERS[chapter].camera}
                        selectedRoi={chapter === 2 ? selectedRoi : null}
                        interactive
                        onSelectRoi={(id) => {
                          setSelectedRoi(id);
                          soundEngine.playTick();
                        }}
                        onReady={() => setReady(true)}
                      />
                    </Suspense>
                  </>
                )}
              </div>
              <div style={{ borderTop: '1px solid var(--line)', background: '#11100e' }}>
                <CompactOscilloscope feedMode={feedMode} />
              </div>
              <figcaption className={styles.caption}>
                <span>
                  {activeFeed.bpm} · SQI {activeFeed.sqi} · {activeFeed.gate}
                </span>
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
                      OptiTriage is an edge-native clinical triage support prototype that extracts cardiovascular and respiratory signal trends from standard RGB webcam frames.
                    </p>
                    <p>
                      Every frame stays inside the browser: a 468-point facial mesh tracks micro-head motion and isolates high-microvascular skin surfaces while excluding blinking eyes and mouth movement.
                    </p>
                    <a href="#perturb" className={styles.accentLink} onClick={openChapter}>Perturb the optical feed ↓</a>
                  </>
                )}

                {index === 1 && (
                  <>
                    <p>
                      Chrominance-based projection (<code>Xs = 3R − 2G</code>, <code>Ys = 1.5R + G − 1.5B</code>) followed by a 0.7–3.5 Hz Butterworth bandpass filter isolates cardiac peaks—until motion or dark lighting overwhelms SNR.
                    </p>
                    <div className={styles.controls} role="group" aria-label="Optical feed condition">
                      {FEED_MODES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          aria-pressed={feedMode === m.id}
                          data-cursor="magnetic"
                          onClick={() => {
                            setFeedMode(m.id);
                            soundEngine.playToggle(m.id === 'clean');
                          }}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                    <p role="status" className={styles.note}>
                      <strong>{activeFeed.bpm} · SQI {activeFeed.sqi} ({activeFeed.triage})</strong> — {activeFeed.note}
                    </p>
                  </>
                )}

                {index === 2 && (
                  <>
                    <p>
                      Averaging across the entire bounding box mixes skin pulse with specular glare, blinks, and jaw motion. OptiTriage weights specific anatomical regions and masks unstable zones.
                    </p>
                    <p>
                      Click any highlighted region directly on the 3D sculpted face—or select a zone below—to inspect its SNR contribution.
                    </p>
                    <div className={styles.controls} role="group" aria-label="Inspect optical ROIs">
                      {OPTICAL_ROIS.map((roi) => (
                        <button
                          key={roi.id}
                          type="button"
                          aria-pressed={selectedRoi === roi.id}
                          data-cursor="magnetic"
                          onClick={() => {
                            setSelectedRoi(roi.id);
                            soundEngine.playTick();
                          }}
                        >
                          {roi.label}
                        </button>
                      ))}
                    </div>
                    <p role="status" className={styles.note}>
                      <strong>{activeRoi.code} — {activeRoi.label}</strong> ({activeRoi.weight}). {activeRoi.detail}
                    </p>
                  </>
                )}

                {index === 3 && (
                  <>
                    <p>
                      Running MediaPipe, CHROM projection, and FFT spectral analysis inside client Web Workers and WebAssembly eliminates cloud video upload latency while protecting patient privacy.
                    </p>
                    <p>
                      Only derived HR/HRV/RR metrics, SQI confidence scores, and NEWS2-aligned triage tiers stream over WebSockets to the clinician dashboard. <em>Research engineering prototype—not a certified medical diagnostic device.</em>
                    </p>
                  </>
                )}
              </section>
            ))}
          </div>
        </div>
      </main>

      <CaseStudyFooter currentPath="/optitriage" homeHref={homeHref} />
    </div>
  );
}
