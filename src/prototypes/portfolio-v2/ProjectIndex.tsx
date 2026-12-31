import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { scrollStore } from './scrollStore';
import styles from './homepage.module.css';

type IndexId = 'queue' | 'diagnostic' | 'signal' | 'traffic' | 'embedded';

const projects = [
  {
    id: 'queue' as IndexId,
    name: 'PulseFlow',
    metric: 'ADAPTIVE VS FIFO · LIVE QUEUE',
    contribution: 'Benchmarked adaptive event processing against a FIFO baseline.',
    url: 'https://github.com/harsh07dev/VH26-Binary-Bandits/pull/3',
  },
  {
    id: 'diagnostic' as IndexId,
    name: 'C++ Diagnostic',
    metric: 'AST TRACE · SIGNATURE MATCH',
    contribution: 'Built compiler-error explanations for a VS Code extension.',
    url: 'https://github.com/shreeharijoshi/IBM-BOB-Hackathon-2.0',
  },
  {
    id: 'signal' as IndexId,
    name: 'OptiTriage',
    metric: 'CHROM rPPG · 72 BPM · SQI 0.94',
    contribution: 'Built zero-cloud webcam signal processing for a clinical triage prototype.',
    url: '/optitriage',
  },
  {
    id: 'traffic' as IndexId,
    name: 'CityFlow Command',
    metric: 'LSTM FORECAST · A* EMERGENCY ROUTE',
    contribution: 'Architected congestion forecasting, anomaly isolation, and priority routing.',
    url: '/projects/cityflow-command',
  },
  {
    id: 'embedded' as IndexId,
    name: 'ESP32 Smart Classroom',
    metric: 'DHT11 + LDR · L293D ISOLATION',
    contribution: 'Built dual-threshold embedded safety firmware with wireless HTTP telemetry.',
    url: '/projects/smart-classroom',
  },
] as const;

function LiveTelemetryCanvas({ mode }: { mode: IndexId }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let visible = true;
    let raf = 0;

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(bounds.width * dpr);
      canvas.height = Math.round(bounds.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !reduced && !raf) raf = requestAnimationFrame(draw);
    });
    io.observe(canvas);

    const drawGrid = (w: number, h: number) => {
      ctx.strokeStyle = 'rgba(222, 215, 201, 0.06)';
      ctx.lineWidth = 1;
      for (let x = 20; x < w; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 20; y < h; y += 28) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    };

    const draw = (now: number) => {
      raf = 0;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;

      const t = reduced ? 1.8 : now / 1000;
      ctx.clearRect(0, 0, w, h);
      drawGrid(w, h);

      if (mode === 'queue') {
        const padX = 24;
        const laneW = w - padX * 2;
        const fifoY = h * 0.34;
        const adaptY = h * 0.66;

        ctx.font = '10px "IBM Plex Mono", monospace';
        ctx.fillStyle = 'rgba(222, 215, 201, 0.58)';
        ctx.fillText('FIFO // HEAD-OF-LINE WAIT', padX, fifoY - 20);
        ctx.fillStyle = '#c49a5d';
        ctx.fillText('ADAPTIVE // PRIORITY DISPATCH', padX, adaptY - 20);

        ctx.strokeStyle = 'rgba(222, 215, 201, 0.16)';
        ctx.strokeRect(padX, fifoY - 10, laneW, 22);
        ctx.strokeStyle = 'rgba(196, 154, 93, 0.35)';
        ctx.strokeRect(padX, adaptY - 10, laneW, 22);

        for (let i = 0; i < 6; i++) {
          const progress = (t * 0.16 + i * 0.16) % 1;
          const x = padX + 4 + progress * (laneW - 30);
          ctx.fillStyle = i % 3 === 0 ? 'rgba(222, 215, 201, 0.48)' : 'rgba(222, 215, 201, 0.18)';
          ctx.fillRect(x, fifoY - 6, 22, 14);
        }

        for (let i = 0; i < 6; i++) {
          const isPriority = i % 2 === 0;
          const speed = isPriority ? 0.42 : 0.24;
          const progress = (t * speed + i * 0.18) % 1;
          const x = padX + 4 + progress * (laneW - 26);
          ctx.fillStyle = isPriority ? '#c49a5d' : 'rgba(222, 215, 201, 0.28)';
          ctx.fillRect(x, adaptY - 6, isPriority ? 18 : 14, 14);
          if (isPriority) {
            ctx.fillStyle = 'rgba(196, 154, 93, 0.22)';
            ctx.fillRect(Math.max(padX + 2, x - 14), adaptY - 3, 14, 8);
          }
        }
      } else if (mode === 'diagnostic') {
        const padX = 24;
        const midY = h * 0.5;
        const scan = Math.sin(t * 1.4) * 0.5 + 0.5;

        ctx.font = '11px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#c49a5d';
        ctx.fillRect(padX, midY - 48, 48, 18);
        ctx.fillStyle = '#101010';
        ctx.fillText('ERR', padX + 12, midY - 35);

        ctx.fillStyle = '#ded7c9';
        ctx.fillText('no matching call to', padX + 58, midY - 35);
        ctx.fillStyle = '#c49a5d';
        ctx.fillText('dispatch(const Packet&)', padX, midY - 12);

        ctx.fillStyle = 'rgba(222, 215, 201, 0.14)';
        ctx.fillRect(padX, midY + 4, w - padX * 2, 1);
        const beamX = padX + scan * (w - padX * 2 - 54);
        ctx.fillStyle = '#c49a5d';
        ctx.fillRect(beamX, midY + 3, 54, 2);

        ctx.font = '10px "IBM Plex Mono", monospace';
        ctx.fillStyle = 'rgba(222, 215, 201, 0.72)';
        ctx.fillText('CANDIDATE // arg #2 mismatch:', padX, midY + 26);
        ctx.fillStyle = 'rgba(196, 154, 93, 0.92)';
        ctx.fillText('expected Packet&, received Packet*', padX, midY + 44);
      } else if (mode === 'signal') {
        const padX = 20;
        const waveW = w - padX * 2;
        const baseY = h * 0.44;

        ctx.beginPath();
        for (let i = 0; i <= 140; i++) {
          const u = i / 140;
          const phase = (u * 3.1 - t * 1.15) * Math.PI * 2;
          const beat =
            Math.exp(-((Math.sin(phase * 0.5) ** 2) * 18)) * 1.0 +
            Math.exp(-((Math.sin((phase - 0.95) * 0.5) ** 2) * 28)) * 0.42 -
            0.18 * Math.sin(phase);
          const x = padX + u * waveW;
          const y = baseY - beat * 36;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = '#c49a5d';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        const headPhase = (3.1 - t * 1.15) * Math.PI * 2;
        const headBeat =
          Math.exp(-((Math.sin(headPhase * 0.5) ** 2) * 18)) * 1.0 +
          Math.exp(-((Math.sin((headPhase - 0.95) * 0.5) ** 2) * 28)) * 0.42 -
          0.18 * Math.sin(headPhase);
        ctx.beginPath();
        ctx.arc(padX + waveW, baseY - headBeat * 36, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#f4e6d0';
        ctx.fill();

        const bars = 26;
        const barW = (waveW - (bars - 1) * 3) / bars;
        for (let b = 0; b < bars; b++) {
          const peak = Math.exp(-(((b - 10) / 2.2) ** 2));
          const shimmer = 0.08 * Math.sin(t * 4.2 + b * 0.9);
          const amp = Math.max(0.08, peak * 0.88 + 0.12 + shimmer);
          const bh = amp * 34;
          const bx = padX + b * (barW + 3);
          ctx.fillStyle = Math.abs(b - 10) <= 1 ? '#c49a5d' : 'rgba(222, 215, 201, 0.25)';
          ctx.fillRect(bx, h - 18 - bh, barW, bh);
        }
      } else if (mode === 'traffic') {
        // CityFlow Command: arterial intersection grid + animated A* emergency reroute corridor
        const padX = 34;
        const padY = 44;
        const gw = w - padX * 2;
        const gh = h - padY * 2;
        const pts: Array<[number, number]> = [
          [padX, padY + gh * 0.65],
          [padX + gw * 0.34, padY + gh * 0.65],
          [padX + gw * 0.66, padY + gh * 0.65],
          [padX + gw, padY + gh * 0.32],
          [padX + gw * 0.34, padY + gh * 0.18],
          [padX + gw * 0.66, padY + gh * 0.18],
        ];
        const baseEdges: Array<[number, number]> = [
          [0, 1], [1, 2], [2, 3], [0, 4], [1, 4], [4, 5], [5, 2], [5, 3],
        ];

        ctx.font = '10px "IBM Plex Mono", monospace';
        ctx.fillStyle = 'rgba(222, 215, 201, 0.56)';
        ctx.fillText('A* CORRIDOR // BYPASSING CONGESTED J3', 22, 24);

        // Draw arterial network
        ctx.lineWidth = 1.4;
        for (const [a, b] of baseEdges) {
          ctx.strokeStyle = a === 1 && b === 2 ? 'rgba(222, 215, 201, 0.14)' : 'rgba(222, 215, 201, 0.22)';
          ctx.beginPath();
          ctx.moveTo(pts[a][0], pts[a][1]);
          ctx.lineTo(pts[b][0], pts[b][1]);
          ctx.stroke();
        }

        // Highlight rerouted brass priority path: 0 -> 4 -> 5 -> 3
        const path = [0, 4, 5, 3];
        ctx.strokeStyle = '#c49a5d';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        path.forEach((idx, i) => {
          if (i === 0) ctx.moveTo(pts[idx][0], pts[idx][1]);
          else ctx.lineTo(pts[idx][0], pts[idx][1]);
        });
        ctx.stroke();

        // Moving emergency dispatch pulse along the A* corridor
        const segFloat = ((t * 0.65) % 1) * (path.length - 1);
        const segIdx = Math.min(path.length - 2, Math.floor(segFloat));
        const localU = segFloat - segIdx;
        const pA = pts[path[segIdx]];
        const pB = pts[path[segIdx + 1]];
        const px = pA[0] + (pB[0] - pA[0]) * localU;
        const py = pA[1] + (pB[1] - pA[1]) * localU;
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#f5e4c8';
        ctx.fill();

        // Junction nodes + pulsing anomaly halo on blocked junction J3 (index 2)
        pts.forEach(([nx, ny], idx) => {
          ctx.beginPath();
          ctx.arc(nx, ny, idx === 2 ? 5.5 : 3.5, 0, Math.PI * 2);
          ctx.fillStyle = idx === 2 ? '#c49a5d' : '#ded7c9';
          ctx.fill();
          if (idx === 2) {
            const pulseR = 8 + (Math.sin(t * 4) * 0.5 + 0.5) * 6;
            ctx.beginPath();
            ctx.arc(nx, ny, pulseR, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(196, 154, 93, 0.55)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        });
      } else {
        // ESP32 Smart Classroom: dual-threshold sensor telemetry (30°C Fire / 35°C Motor)
        const padX = 22;
        const plotW = w - padX * 2;
        const topY = 38;
        const botY = h - 26;
        const rangeH = botY - topY;

        const yForTemp = (deg: number) => botY - ((deg - 22) / 18) * rangeH;
        const yFire = yForTemp(30);
        const yMotor = yForTemp(35);

        ctx.font = '10px "IBM Plex Mono", monospace';
        ctx.strokeStyle = 'rgba(196, 154, 93, 0.45)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(padX, yFire);
        ctx.lineTo(padX + plotW, yFire);
        ctx.moveTo(padX, yMotor);
        ctx.lineTo(padX + plotW, yMotor);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(222, 215, 201, 0.58)';
        ctx.fillText('30°C // BUZZER', padX, yFire - 5);
        ctx.fillStyle = '#c49a5d';
        ctx.fillText('35°C // L293D MOTOR', padX, yMotor - 5);

        // Live simulated DHT11 temperature curve crossing thresholds
        ctx.beginPath();
        let latestTemp = 28;
        for (let i = 0; i <= 120; i++) {
          const u = i / 120;
          const deg = 30.2 + Math.sin(u * 4.2 - t * 0.9) * 5.6 + Math.cos(u * 9.5 + t * 1.3) * 0.9;
          if (i === 120) latestTemp = deg;
          const x = padX + u * plotW;
          const y = yForTemp(deg);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = latestTemp >= 35 ? '#c49a5d' : '#ded7c9';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = latestTemp >= 35 ? '#c49a5d' : 'rgba(222, 215, 201, 0.78)';
        ctx.fillText(
          `DHT11 ${latestTemp.toFixed(1)}°C · MOTOR ${latestTemp >= 35 ? 'ON' : 'OFF'}`,
          padX,
          20,
        );
      }

      if (visible && !reduced) {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [mode]);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />;
}

export default function ProjectIndex() {
  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const active = projects[hovered ?? focused ?? 0];

  return (
    <section className={styles.indexSection} id="project-index" aria-labelledby="index-heading" data-scroll-reveal>
      <h2 id="index-heading" data-scroll-item>Project index</h2>
      <div className={styles.indexLayout} data-scroll-item>
        <ul className={styles.index}>
          {projects.map(({ id, name, contribution, url }, index) => {
            const isInternal = url.startsWith('/');
            const Arrow = isInternal ? ArrowRight : ArrowUpRight;
            return (
              <li key={name}>
                <a
                  className={styles.indexRow}
                  href={url}
                  target={isInternal ? undefined : '_blank'}
                  rel={isInternal ? undefined : 'noopener noreferrer'}
                  data-cursor="explore"
                  onPointerEnter={(event) => {
                    if (event.pointerType === 'mouse') {
                      setHovered(index);
                      scrollStore.hoveredIndexId = id;
                      soundEngine.playTick();
                    }
                  }}
                  onPointerLeave={() => {
                    setHovered(null);
                    scrollStore.hoveredIndexId = null;
                  }}
                  onClick={() => soundEngine.playConfirm()}
                  onFocus={(event) => {
                    if (!event.currentTarget.matches(':focus-visible')) return;
                    setHovered(null);
                    setFocused(index);
                  }}
                  onBlur={() => setFocused(null)}
                >
                  <div>
                    <h3>{name}</h3>
                    <p>{contribution}</p>
                  </div>
                  <span className={styles.projectLink}>
                    <Arrow aria-hidden="true" size={20} />
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
        <figure className={styles.indexPreview} data-preview={active.id} aria-hidden="true">
          <div className={styles.previewArtwork} style={{ padding: 0, width: '100%', height: '100%', minHeight: '260px' }}>
            <LiveTelemetryCanvas mode={active.id} />
          </div>
          <figcaption>
            <span>{active.name}</span>
            <span style={{ color: 'var(--brass)' }}>{active.metric}</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
