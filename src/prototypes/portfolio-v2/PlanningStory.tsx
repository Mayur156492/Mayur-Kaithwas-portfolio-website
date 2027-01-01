import { lazy, Suspense, useEffect, useRef, useState, type MouseEvent } from 'react';
import { ArrowUpRight, RotateCcw, RotateCw, Sun } from 'lucide-react';
import { usePortfolioFonts } from './usePortfolioFonts';
import { SoundToggle } from './audio/SoundToggle';
import { CaseStudyFooter } from './CaseStudyFooter';
import { CaseStudyHeading, CaseStudyScrollBar, ChapterKicker } from './CaseStudyChrome';
import { soundEngine } from './audio/soundEngine';
import { getLenis } from './useSmoothScroll';
import { PlanningSite } from './PlanningSite';
import {
  isParcelDeferred,
  PARCELS,
  type CostShockLevel,
  type LightingMode,
} from './planningData';
import common from './homepage.module.css';
import styles from './stratumStory.module.css';

const PunarnirmanScene3D = lazy(() => import('./scenes/PunarnirmanScene3D'));

const CHAPTERS = [
  { id: 'site', nav: 'Site', title: 'A proposal fits on a map. Its hardest decisions happen over time.', camera: 0 },
  { id: 'shock', nav: 'Stress Test', title: 'Raise the cost of construction.', camera: 0.34 },
  { id: 'parcels', nav: 'Inspect', title: 'Inspect every parcel on the site.', camera: 0.68 },
  { id: 'verify', nav: 'Verify', title: 'Keep replanning deterministic.', camera: 1 },
] as const;

const SHOCK_OPTIONS: Array<{ value: CostShockLevel; label: string; scope: string; status: string }> = [
  {
    value: 0,
    label: 'Baseline 0%',
    scope: '2 / 2 Phase-1 additions · 14 new floors',
    status: 'Both Middle Street (B2) and South Corridor (C2) additions build in Phase 1. Look for their brushed-brass towers along the central avenue.',
  },
  {
    value: 15,
    label: '+15% cost',
    scope: '1 / 2 Phase-1 additions · 8 new floors',
    status: 'Under a +15% material rise, South Corridor (C2) defers first into a hatched Phase-2 footprint while higher-density Middle Street (B2) holds its Phase-1 slot.',
  },
  {
    value: 25,
    label: '+25% cost',
    scope: '0 / 2 Phase-1 additions · Both deferred',
    status: 'A +25% cost shock pushes both B2 and C2 into Phase 2. Their glowing hatched brass foundations mark where construction resumes once funding recovers.',
  },
];

const QUICK_PARCELS = ['b2', 'c2', 'a2', 'b1'] as const;

export default function PlanningStory() {
  usePortfolioFonts();
  const [chapter, setChapter] = useState(0);
  const [costShock, setCostShock] = useState<CostShockLevel>(0);
  const [angle, setAngle] = useState(-35);
  const [lightingMode, setLightingMode] = useState<LightingMode>('studio');
  const [selectedParcel, setSelectedParcel] = useState<string | null>('b2');
  const [use3D, setUse3D] = useState(true);
  const [ready, setReady] = useState(false);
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

  const activeShock = SHOCK_OPTIONS.find((o) => o.value === costShock) ?? SHOCK_OPTIONS[0];
  const inspectedParcel = PARCELS.find((p) => p.id === selectedParcel) ?? PARCELS[4];
  const inspectedDeferred = isParcelDeferred(inspectedParcel, costShock);

  return (
    <div className={`${common.page} ${styles.page}`}>
      <CaseStudyScrollBar />
      <a className={common.skip} href="#site" onClick={openChapter}>Skip to site study</a>
      <header className={styles.header}>
        <a href="/#work">← Selected work</a>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '18px' }}>
          <SoundToggle />
          <a href="https://github.com/aradhyags7/PUNARNIRMAN/pull/2" target="_blank" rel="noopener noreferrer">
            Contribution on GitHub ↗
          </a>
        </div>
      </header>

      <main className={styles.shell}>
        <section className={styles.intro} aria-labelledby="punarnirman-title">
          <CaseStudyHeading id="punarnirman-title" number="02" category="Planning Simulation" title="Punarnirman" />
          <div>
            <p>How I built the interactive planning interface for exploring phased redevelopment under shifting budgets.</p>
            <a href="#site" className={styles.accentLink} onClick={openChapter}>Enter the site study ↓</a>
          </div>
        </section>
        <dl className={styles.specStrip} aria-label="Technical specifications">
          <div><dt>Role</dt><dd>Planning UI &amp; Phase State Architecture</dd></div>
          <div><dt>Stack</dt><dd>TypeScript · React · Interactive Phasing</dd></div>
          <div><dt>Scenario</dt><dd>Baseline / +15% / +25% Cost-Shock Replans</dd></div>
          <div><dt>Evidence</dt><dd>PUNARNIRMAN PR #2</dd></div>
        </dl>

        <div className={styles.journey} ref={container}>
          <div className={styles.world}>
            <nav className={styles.chapters} aria-label="Site study chapters">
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

            <figure className={styles.figure} id="planning-destination" data-planning-panel>
              <div className={styles.canvas} data-cursor="drag">
                {!use3D && <PlanningSite delayed={costShock === 25} angle={angle} />}
                {use3D && (
                  <>
                    <div className={common.stageVeil} data-ready={ready ? 'true' : undefined} aria-hidden="true" />
                    <Suspense fallback={null}>
                      <PunarnirmanScene3D
                        costShock={costShock}
                        angle={angle}
                        chapterProgress={CHAPTERS[chapter].camera}
                        selectedParcel={chapter === 2 ? selectedParcel : null}
                        lightingMode={lightingMode}
                        interactive
                        onSelectParcel={(id) => {
                          setSelectedParcel(id);
                          soundEngine.playTick();
                        }}
                        onReady={() => setReady(true)}
                        fallback={<PlanningSite delayed={costShock === 25} angle={angle} />}
                      />
                    </Suspense>
                  </>
                )}
              </div>

              <figcaption className={styles.caption} style={{ flexWrap: 'wrap', alignItems: 'center' }}>
                <span>
                  {costShock === 0 ? 'BASELINE 0%' : `+${costShock}% COST SHOCK`} · {activeShock.scope}
                </span>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    aria-pressed={lightingMode === 'low-sun'}
                    data-cursor="magnetic"
                    onClick={() => {
                      const next: LightingMode = lightingMode === 'studio' ? 'low-sun' : 'studio';
                      setLightingMode(next);
                      soundEngine.playToggle(next === 'low-sun');
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '4px 9px',
                      border: `1px solid ${lightingMode === 'low-sun' ? 'var(--brass)' : 'var(--line)'}`,
                      color: lightingMode === 'low-sun' ? 'var(--brass)' : 'var(--stone)',
                      background: 'transparent',
                      font: 'inherit',
                      fontSize: '11px',
                      cursor: 'pointer',
                    }}
                  >
                    <Sun size={12} aria-hidden="true" />
                    <span>{lightingMode === 'low-sun' ? 'LOW SUN' : 'STUDIO'}</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Rotate site left"
                    data-cursor="magnetic"
                    onClick={() => { setAngle((a) => a - 45); soundEngine.playTick(); }}
                    style={{
                      display: 'grid',
                      placeItems: 'center',
                      width: '30px',
                      height: '30px',
                      border: '1px solid var(--line)',
                      borderRadius: '50%',
                      color: 'var(--stone)',
                      background: 'transparent',
                      cursor: 'pointer',
                    }}
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Rotate site right"
                    data-cursor="magnetic"
                    onClick={() => { setAngle((a) => a + 45); soundEngine.playTick(); }}
                    style={{
                      display: 'grid',
                      placeItems: 'center',
                      width: '30px',
                      height: '30px',
                      border: '1px solid var(--line)',
                      borderRadius: '50%',
                      color: 'var(--stone)',
                      background: 'transparent',
                      cursor: 'pointer',
                    }}
                  >
                    <RotateCw size={13} aria-hidden="true" />
                  </button>
                </div>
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
                      Punarnirman is a collaborative redevelopment planning tool. Static site plans hide the hardest trade-off in urban construction: deciding which parcels can break ground first without overcommitting capital or displacing existing blocks.
                    </p>
                    <p>
                      I built the interactive interface for inspecting how a neighborhood phasing schedule adapts when material and labor assumptions shift. Drag the 3D maquette—or toggle <strong>Low Sun</strong> below it—to study building massing and shadow corridors.
                    </p>
                    <a href="#shock" className={styles.accentLink} onClick={openChapter}>Run a cost shock ↓</a>
                  </>
                )}

                {index === 1 && (
                  <>
                    <p>
                      The backend supports a 25% cost-shock replan request. Rather than replacing the entire map, the interface shows which proposed additions survive first-phase funding and which retract into reserved Phase-2 footprints.
                    </p>
                    <div className={styles.controls} role="group" aria-label="Construction cost shock scenarios">
                      {SHOCK_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={costShock === opt.value}
                          data-cursor="magnetic"
                          onClick={() => {
                            setCostShock(opt.value);
                            soundEngine.playToggle(opt.value > 0);
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p role="status" className={styles.note}>{activeShock.status}</p>
                  </>
                )}

                {index === 2 && (
                  <>
                    <p>
                      Every parcel plays a distinct role—existing blocks anchor street continuity, while proposed brass additions carry phasing priority based on density and corridor impact.
                    </p>
                    <p>
                      Click any of the 8 buildings directly in the 3D maquette, or choose a highlighted parcel below to inspect its phasing rule.
                    </p>
                    <div className={styles.controls} role="group" aria-label="Inspect site parcels">
                      {QUICK_PARCELS.map((id) => {
                        const parcel = PARCELS.find((p) => p.id === id)!;
                        return (
                          <button
                            key={id}
                            type="button"
                            aria-pressed={selectedParcel === id}
                            data-cursor="magnetic"
                            onClick={() => {
                              setSelectedParcel(id);
                              soundEngine.playTick();
                            }}
                          >
                            Parcel {parcel.code} · {parcel.kind === 'addition' ? 'Addition' : 'Existing'}
                          </button>
                        );
                      })}
                    </div>
                    <p role="status" className={styles.note}>
                      <strong>Parcel {inspectedParcel.code} — {inspectedParcel.name}</strong> ({inspectedParcel.stories} floors ·{' '}
                      {inspectedDeferred ? 'Deferred to Phase 2' : inspectedParcel.kind === 'addition' ? 'Scheduled Phase 1' : 'Existing structure'}).{' '}
                      {inspectedParcel.note}
                    </p>
                  </>
                )}

                {index === 3 && (
                  <>
                    <p>
                      In PR #2, I structured the planning UI around deterministic phase diffs: every replan scenario maps cleanly onto explicit parcel states so planners can compare baseline vs. shocked schedules without losing spatial orientation.
                    </p>
                    <p>
                      This illustrative 8-parcel neighborhood mirrors that exact workflow—isolating cost sensitivity, deferral footprints, and parcel-level inspection in one continuous spatial view.
                    </p>
                    <div className={styles.evidence}>
                      <a href="https://github.com/aradhyags7/PUNARNIRMAN/pull/2" target="_blank" rel="noopener noreferrer">
                        Explore PR #2 on GitHub <ArrowUpRight size={15} style={{ marginLeft: '5px' }} />
                      </a>
                    </div>
                  </>
                )}
              </section>
            ))}
          </div>
        </div>
      </main>

      <CaseStudyFooter currentPath="/punarnirman" />
    </div>
  );
}
