import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { usePortfolioFonts } from './usePortfolioFonts';
import { SoundToggle } from './audio/SoundToggle';
import { soundEngine } from './audio/soundEngine';
import s from './optiTriageStory.module.css';

const OptiTriageScene3D = lazy(() => import('./scenes/OptiTriageScene3D'));

const PIPELINE = [
  {
    code: '01',
    title: '468-Point Facial Mesh & ROI Isolation',
    detail: 'MediaPipe Face Landmarker locks onto high-microvascular forehead and cheek regions directly in client Web Workers.',
  },
  {
    code: '02',
    title: 'CHROM Orthogonal Projection',
    detail: 'Combines RGB spatial averages (Xs = 3R − 2G, Ys = 1.5R + G − 1.5B) to separate blood volume pulse from specular skin reflection.',
  },
  {
    code: '03',
    title: 'Butterworth Bandpass & FFT Spectrum',
    detail: 'Filters 0.7–3.5 Hz cardiac frequencies and extracts dominant harmonic peaks for HR, HRV, and respiratory modulation.',
  },
  {
    code: '04',
    title: 'Signal Quality Index (SQI) Gate',
    detail: 'Rejects unstable readings when SNR drops under motion or poor lighting rather than surfacing false clinical vitals.',
  },
] as const;

function SignalOscilloscope({ noisy, activeStage }: { noisy: boolean; activeStage: number }) {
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

      const t = reduced ? 2.4 : now / 1000;
      ctx.clearRect(0, 0, w, h);

      // Architectural oscilloscope grid
      ctx.strokeStyle = 'rgba(222, 215, 201, 0.06)';
      ctx.lineWidth = 1;
      for (let x = 24; x < w; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 24; y < h; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const pad = 26;
      const plotW = w - pad * 2;
      const waveY = h * 0.36;

      // Top label
      ctx.font = '10px "IBM Plex Mono", monospace';
      ctx.fillStyle = 'rgba(222, 215, 201, 0.56)';
      ctx.fillText(
        noisy ? 'CHROM BVP // MOTION ARTIFACT DETECTED' : 'CHROM BVP // 0.7–3.5 HZ BANDPASS',
        pad,
        22,
      );

      // Baseline hairline
      ctx.strokeStyle = 'rgba(222, 215, 201, 0.14)';
      ctx.beginPath();
      ctx.moveTo(pad, waveY);
      ctx.lineTo(pad + plotW, waveY);
      ctx.stroke();

      // Primary CHROM BVP waveform
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const u = i / 200;
        const phase = (u * 3.6 - t * 1.18) * Math.PI * 2;
        const cleanBeat =
          Math.exp(-((Math.sin(phase * 0.5) ** 2) * 20)) * 1.0 +
          Math.exp(-((Math.sin((phase - 0.92) * 0.5) ** 2) * 30)) * 0.44 -
          0.16 * Math.sin(phase);

        const artifact =
          Math.sin(u * 29 + t * 8.4) * 0.52 +
          Math.cos(u * 13 - t * 5.2) * 0.44 +
          Math.sin(u * 61 + t * 13.0) * 0.28;

        const val = noisy ? cleanBeat * 0.35 + artifact : cleanBeat;
        const x = pad + u * plotW;
        const y = waveY - val * 56;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = noisy ? 'rgba(222, 215, 201, 0.46)' : '#c49a5d';
      ctx.lineWidth = 2;
      ctx.stroke();

      // FFT Spectral Density pane (bottom half)
      const specTop = h * 0.64;
      const specH = h - specTop - 26;
      ctx.fillStyle = 'rgba(222, 215, 201, 0.56)';
      ctx.fillText(
        noisy ? 'FFT SPECTRUM // NO DOMINANT CARDIAC PEAK' : 'FFT SPECTRUM // PEAK 1.20 HZ (72 BPM)',
        pad,
        specTop - 10,
      );

      const bins = 42;
      const bw = (plotW - (bins - 1) * 3) / bins;
      for (let b = 0; b < bins; b++) {
        const cleanPeak = Math.exp(-(((b - 15) / 2.1) ** 2));
        const cleanHarmonic = Math.exp(-(((b - 30) / 2.6) ** 2)) * 0.32;
        const jitter = Math.abs(Math.sin(t * 4.5 + b * 1.7)) * 0.14;
        const noisyFloor = 0.24 + Math.abs(Math.sin(t * 6.2 + b * 2.3)) * 0.48;
        const mag = noisy ? noisyFloor : Math.min(1, cleanPeak * 0.92 + cleanHarmonic + 0.08 + jitter * 0.4);
        const bh = mag * specH;
        const bx = pad + b * (bw + 3);
        const isPeakBin = !noisy && Math.abs(b - 15) <= 1;
        ctx.fillStyle = isPeakBin
          ? '#c49a5d'
          : activeStage === 2 && !noisy
            ? 'rgba(196, 154, 93, 0.48)'
            : 'rgba(222, 215, 201, 0.22)';
        ctx.fillRect(bx, h - 22 - bh, bw, bh);
      }

      if (!reduced) {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [noisy, activeStage]);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />;
}

export default function OptiTriageStory({ homeHref = '/#project-index' }: { homeHref?: string }) {
  usePortfolioFonts();
  const [noisy, setNoisy] = useState(false);
  const [stage, setStage] = useState(3);
  const [use3D, setUse3D] = useState(true);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setUse3D(!motion.matches);
    sync();
    motion.addEventListener('change', sync);
    return () => motion.removeEventListener('change', sync);
  }, []);

  return (
    <main className={s.page}>
      <nav className={s.nav}>
        <a href={homeHref}><ArrowLeft size={16} /> Project index</a>
        <div className={s.navRight}>
          <SoundToggle />
          <span>OPTITRIAGE / Edge rPPG prototype</span>
        </div>
      </nav>

      <section className={s.spread}>
        <div className={s.left}>
          <p className={s.label}>Zero-cloud edge signal processing</p>
          <h1 tabIndex={-1}>When should a signal<br /><em>be withheld?</em></h1>
          <p className={s.intro}>
            OptiTriage extracts cardiovascular pulse trends from a standard webcam using MediaPipe landmarks, CHROM projection, and client-side FFT—never sending raw patient video to a server. The hardest engineering problem is knowing when the reading cannot be trusted.
          </p>

          <div className={s.controls}>
            <p className={s.label}>Test the SQI quality gate</p>
            <h2>Perturb the optical feed.</h2>
            <div className={s.switches} role="group" aria-label="Signal condition">
              {['Clean signal', 'Inject motion noise'].map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={noisy === Boolean(idx)}
                  data-cursor="magnetic"
                  onClick={() => {
                    setNoisy(Boolean(idx));
                    soundEngine.playToggle(Boolean(idx));
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <p aria-live="polite" className={s.statusNote}>
              {noisy
                ? 'Signal-to-noise ratio fell below threshold (SQI 0.28). The triage engine withholds the pulse estimate instead of reporting motion noise.'
                : 'Dominant cardiac harmonic locked at 1.20 Hz (SQI 0.94). Derived vitals pass into NEWS2-aligned triage stratification.'}
            </p>
          </div>

          <ul className={s.stages} aria-label="Processing pipeline stages">
            {PIPELINE.map((item, idx) => (
              <li key={item.code}>
                <button
                  type="button"
                  className={s.stageBtn}
                  aria-pressed={stage === idx}
                  onClick={() => {
                    setStage(idx);
                    soundEngine.playTick();
                  }}
                >
                  <span className={s.stageCode}>{item.code}</span>
                  <span>
                    <span className={s.stageTitle}>{item.title}</span>
                    <span className={s.stageDetail}>{item.detail}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <figure className={s.chamber}>
          <figcaption className={s.chamberHeader}>
            <span>3D FACIAL ROI MESH &amp; LIVE CHROM TELEMETRY</span>
            <span style={{ color: 'var(--brass)' }}>{noisy ? 'SQI GATE // WITHHELD' : 'SQI GATE // LOCKED'}</span>
          </figcaption>
          {use3D && (
            <div className={s.meshWrap}>
              <span
                style={{
                  position: 'absolute',
                  top: '12px',
                  right: '14px',
                  zIndex: 2,
                  padding: '4px 8px',
                  background: 'rgba(12, 12, 11, 0.88)',
                  border: `1px solid ${noisy ? 'rgba(222,215,201,0.32)' : '#c49a5d'}`,
                  color: noisy ? '#a69b88' : '#ded7c9',
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: '10px',
                  letterSpacing: '0.1em',
                  pointerEvents: 'none',
                }}
              >
                {noisy ? 'ROI LOCK // UNSTABLE' : stage === 0 ? '468-PT MESH // LOCKED' : 'ROI FOREHEAD // 72 BPM'}
              </span>
              <Suspense fallback={null}>
                <OptiTriageScene3D noisy={noisy} activeStage={stage} />
              </Suspense>
            </div>
          )}
          <div className={s.canvasWrap}>
            <SignalOscilloscope noisy={noisy} activeStage={stage} />
          </div>
          <div className={s.metricsRow}>
            <div className={s.metricCell}>
              <span className={s.metricLabel}>Derived Pulse</span>
              <span className={`${s.metricVal} ${noisy ? s.metricWarn : ''}`}>
                {noisy ? '— BPM' : '72 BPM'}
              </span>
            </div>
            <div className={s.metricCell}>
              <span className={s.metricLabel}>Signal Quality (SQI)</span>
              <span className={`${s.metricVal} ${noisy ? s.metricWarn : ''}`}>
                {noisy ? '0.28' : '0.94'}
              </span>
            </div>
            <div className={s.metricCell}>
              <span className={s.metricLabel}>Triage Output</span>
              <span className={`${s.metricVal} ${noisy ? s.metricWarn : ''}`}>
                {noisy ? 'Withheld' : 'Usable'}
              </span>
            </div>
          </div>
          <div className={s.chamberFoot}>
            <span>WEB WORKERS · WASM · ZERO VIDEO UPLOAD</span>
            <span>RESEARCH PROTOTYPE</span>
          </div>
        </figure>
      </section>

      <footer className={s.footer}>
        OptiTriage is an edge research engineering prototype and not a certified medical diagnostic device. Simulated waveforms above illustrate CHROM bandpass extraction and SQI gating behavior.
      </footer>
    </main>
  );
}
