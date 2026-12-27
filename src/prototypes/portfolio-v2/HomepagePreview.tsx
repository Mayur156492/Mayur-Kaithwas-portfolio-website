import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { changedNodes, connections, newConnection, nodes } from './network';
import { PlanningArtwork } from './PlanningArtwork';
import type { createScene } from './scene';
import styles from './homepage.module.css';

gsap.registerPlugin(ScrollTrigger);

function Diagram({ snapshot, light = false }: { snapshot: number; light?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 680, 410);
    const coordinates = nodes.map(([x, z]) => [340 + x * 101, 205 + z * 101]);
    const stroke = light ? '#776bad' : '#a59bd9';
    const dots = light ? '#28226b' : '#f0e9ff';
    const accent = light ? '#4d6200' : '#d9f750';
    if (light) {
      ctx.fillStyle = '#e4dbfa';
      ctx.fillRect(14, 0, 652, 410);
      ctx.strokeStyle = '#c5b9e4';
      ctx.lineWidth = 1;
      for (let x = 38; x < 665; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 410);
        ctx.stroke();
      }
      for (let y = 12; y < 410; y += 24) {
        ctx.beginPath();
        ctx.moveTo(14, y);
        ctx.lineTo(666, y);
        ctx.stroke();
      }
    }
    connections.forEach(([a, b], index) => {
      if (index === newConnection && snapshot === 0) return;
      ctx.strokeStyle = snapshot && changedNodes.has(a) && changedNodes.has(b) ? accent : stroke;
      ctx.lineWidth = index === newConnection ? 5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(coordinates[a][0], coordinates[a][1]);
      ctx.lineTo(coordinates[b][0], coordinates[b][1]);
      ctx.stroke();
    });
    coordinates.forEach(([x, y], index) => {
      ctx.fillStyle = snapshot && changedNodes.has(index) ? accent : dots;
      ctx.fillRect(x - 9, y - 9, 18, 18);
    });
  }, [snapshot, light]);
  return <canvas ref={canvas} width={1360} height={820} className={styles.diagram} aria-hidden="true" />;
}

const projects = [
  { name: 'PulseFlow', contribution: 'Benchmarked adaptive event processing against a FIFO baseline.', url: 'https://github.com/harsh07dev/VH26-Binary-Bandits/pull/3' },
  { name: 'C++ Diagnostic', contribution: 'Built compiler-error explanations for a VS Code extension.', url: 'https://github.com/shreeharijoshi/IBM-BOB-Hackathon-2.0' },
  { name: 'OptiTriage', contribution: 'Built webcam signal processing for a screening research prototype.', url: '/projects/optitriage' },
];

export default function HomepagePreview() {
  const [snapshot, setSnapshot] = useState(0);
  const [ready, setReady] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const work = useRef<HTMLElement>(null);
  const controller = useRef<ReturnType<typeof createScene> | null>(null);
  const snapshotRef = useRef(0);

  useEffect(() => {
    if (!work.current) return;
    const media = gsap.matchMedia();
    const rows = [...work.current.querySelectorAll<HTMLElement>('[data-project-art]')];
    media.add('(prefers-reduced-motion: no-preference)', () => {
      for (const row of rows) {
        gsap.from(row, {
          y: 22,
          opacity: .65,
          ease: 'none',
          scrollTrigger: { trigger: row.parentElement, start: 'top 98%', end: 'top 55%', scrub: true },
        });
      }
    });
    return () => media.revert();
  }, []);

  useEffect(() => {
    const font = document.createElement('link');
    font.rel = 'stylesheet';
    font.href = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono&family=Instrument+Sans:wght@400;500;600;700&family=Newsreader:opsz@6..72&display=swap';
    document.head.append(font);
    return () => font.remove();
  }, []);

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let generation = 0;
    let scroll: ScrollTrigger | undefined;
    const removeScene = () => {
      scroll?.kill();
      scroll = undefined;
      controller.current?.dispose();
      controller.current = null;
    };
    const init = async () => {
      const current = ++generation;
      removeScene();
      setReady(false);
      if (media.matches || new URLSearchParams(location.search).has('schematic')) return;
      try {
        const { createScene } = await import('./scene');
        if (generation !== current || !viewport.current) return;
        const scene = createScene(viewport.current, () => {
          removeScene();
          setReady(false);
        });
        controller.current = scene;
        scene.snapshot(snapshotRef.current);
        scroll = ScrollTrigger.create({
          trigger: viewport.current,
          start: 'clamp(top 38%)',
          end: 'bottom 42%',
          onUpdate: ({ progress }) => scene.scroll(progress),
          onRefresh: ({ progress }) => scene.scroll(progress),
        });
        setReady(true);
      } catch {
        removeScene();
        setReady(false);
      }
    };
    void init();
    media.addEventListener('change', init);
    return () => {
      generation++;
      media.removeEventListener('change', init);
      removeScene();
    };
  }, []);

  const chooseSnapshot = (index: number) => {
    snapshotRef.current = index;
    setSnapshot(index);
    controller.current?.snapshot(index);
  };

  return (
    <div className={styles.page} id="top">
      <a className={styles.skip} href="#work">Skip to selected work</a>
      <section className={styles.opening} aria-labelledby="profile-name">
        <header className={styles.header}>
          <a href="#top" className={styles.signature}>Mayur Kaithwas</a>
          <nav aria-label="Main navigation"><a href="#work">Work</a><a href="#about">About</a></nav>
        </header>
        <div className={styles.hero}>
          <div className={styles.intro}>
            <h1 id="profile-name">Mayur Kaithwas</h1>
            <div className={styles.introDetails}>
              <p>Computer engineering student working across data, interfaces, and simulation.</p>
              <a className={styles.action} href="#work">View work <span aria-hidden="true">↘</span></a>
            </div>
          </div>
          <figure className={styles.experiment}>
            <figcaption className={styles.figureHeader}><span>Stratum</span><span>Synthetic data</span></figcaption>
            <div className={styles.stage} data-renderer={ready ? '3d' : 'diagram'}>
              {!ready && <Diagram snapshot={snapshot} />}
              <div ref={viewport} className={styles.viewport} />
            </div>
            <div className={styles.sceneFooter}>
              <div className={styles.controls} role="group" aria-label="Compare network snapshots">
                {[0, 1].map(index => (
                  <button key={index} type="button" aria-pressed={snapshot === index} onClick={() => chooseSnapshot(index)}>
                    Snapshot 0{index + 1}
                  </button>
                ))}
              </div>
              <p className={styles.readout} role="status">
                {snapshot === 0 ? 'Baseline network before the new connection.' : 'A new connection completes the highlighted cluster.'}
              </p>
            </div>
          </figure>
        </div>
      </section>
      <main className={styles.content}>
        <section id="work" ref={work} aria-labelledby="work-heading">
          <h2 id="work-heading">Selected work</h2>
          <div className={styles.features}>
            <a className={styles.feature} href="https://github.com/aradhyags7/TechFiesta/pull/3">
              <div className={styles.featureCopy}>
                <h3>Stratum</h3>
                <p>I built network analysis modules and generated synthetic transactions for testing.</p>
                <span className={styles.projectLink}>View contribution <span aria-hidden="true">↗</span></span>
              </div>
              <div className={styles.featureArt} data-project-art>
                <div className={styles.artFrame}><Diagram snapshot={snapshot} light /></div>
                <span className={styles.artCaption}>Snapshot 0{snapshot + 1} · Synthetic data</span>
              </div>
            </a>
            <a className={styles.feature} href="https://github.com/aradhyags7/PUNARNIRMAN/pull/2">
              <div className={styles.featureCopy}>
                <h3 className={styles.planningTitle}>PUNARNIRMAN</h3>
                <p>I built the map interface for exploring redevelopment proposals and comparing construction phases.</p>
                <span className={styles.projectLink}>View contribution <span aria-hidden="true">↗</span></span>
              </div>
              <div className={styles.featureArt} data-project-art>
                <div className={styles.artFrame}><PlanningArtwork /></div>
                <span className={styles.artCaption}>Illustrative site plan</span>
              </div>
            </a>
          </div>
          <div className={styles.index}>
            {projects.map(({ name, contribution, url }) => (
              <a key={name} href={url}>
                <h3>{name}</h3><p>{contribution}</p><span aria-hidden="true">{url.startsWith('/') ? '→' : '↗'}</span>
              </a>
            ))}
          </div>
        </section>
        <section id="about" className={styles.about} aria-labelledby="about-heading">
          <h2 id="about-heading">About</h2>
          <p>I study computer engineering at VIT Pune. I build software that makes complex systems easier to inspect and understand.</p>
          <a href="https://github.com/Mayur156492">GitHub <span aria-hidden="true">↗</span></a>
        </section>
      </main>
    </div>
  );
}
