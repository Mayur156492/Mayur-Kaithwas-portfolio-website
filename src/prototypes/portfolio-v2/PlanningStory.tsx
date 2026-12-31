import { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight, RotateCcw, RotateCw } from 'lucide-react';
import { usePortfolioFonts } from './usePortfolioFonts';
import { SoundToggle } from './audio/SoundToggle';
import { soundEngine } from './audio/soundEngine';
import common from './homepage.module.css';
import s from './planningStory.module.css';

import { PlanningSite } from './PlanningSite';

const PunarnirmanScene3D = lazy(() => import('./scenes/PunarnirmanScene3D'));

export default function PlanningStory() {
  usePortfolioFonts();
  const [delayed, setDelayed] = useState(false);
  const [angle, setAngle] = useState(-35);
  const [use3D, setUse3D] = useState(true);
  const [ready, setReady] = useState(false);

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

  return (
    <main className={s.page}>
      <nav>
        <a href="/#work"><ArrowLeft size={16} /> Selected work</a>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '16px' }}>
          <SoundToggle />
          <span>PUNARNIRMAN / Site study</span>
        </div>
      </nav>
      <section className={s.spread}>
        <header>
          <p className={s.label}>Redevelopment planning</p>
          <h1 tabIndex={-1}>What gets<br /><em>built first?</em></h1>
          <p className={s.intro}>A proposal fits on a map. Its hardest decisions happen over time. I built the interface for exploring how a redevelopment plan changes from one construction phase to the next.</p>
          <a className={s.source} href="https://github.com/aradhyags7/PUNARNIRMAN/pull/2">Explore my contribution <ArrowUpRight size={16} /></a>
        </header>
        <figure id="planning-destination" data-planning-panel>
          <figcaption>
            <span>{delayed ? 'Phase two (deferred)' : 'Phase one'} · Drag to orbit</span>
            <span>Architectural site model</span>
          </figcaption>
          <div className={s.canvasStage} data-cursor="drag">
            {!use3D && <PlanningSite delayed={delayed} angle={angle} />}
            {use3D && (
              <>
                <div className={common.stageVeil} data-ready={ready ? 'true' : undefined} aria-hidden="true">
                  <span>CALIBRATING 3D STAGE //</span>
                </div>
                <Suspense fallback={null}>
                  <PunarnirmanScene3D
                    delayed={delayed}
                    angle={angle}
                    interactive
                    onReady={() => setReady(true)}
                    fallback={<PlanningSite delayed={delayed} angle={angle} />}
                  />
                </Suspense>
              </>
            )}
          </div>
          <div className={s.modelFoot}>
            <span><i /> {delayed ? 'Deferred footprints' : 'Proposed additions'}</span>
            <div>
              <button type="button" aria-label="Rotate site left" onClick={() => { setAngle((a) => a - 45); soundEngine.playTick(); }}><RotateCcw size={16} /></button>
              <button type="button" aria-label="Rotate site right" onClick={() => { setAngle((a) => a + 45); soundEngine.playTick(); }}><RotateCw size={16} /></button>
            </div>
          </div>
        </figure>
        <section className={s.compare}>
          <p className={s.label}>Compare prepared plans</p>
          <h2>Raise the cost of construction.</h2>
          <div className={s.switches}>
            {['Original plan', '+25% cost'].map((name, i) => (
              <button
                key={name}
                type="button"
                aria-pressed={delayed === Boolean(i)}
                onClick={() => {
                  setDelayed(Boolean(i));
                  soundEngine.playToggle(Boolean(i));
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <p aria-live="polite" className={s.result}>
            {delayed
              ? 'Both additions move to phase two. Their striped footprints show where construction will resume.'
              : 'Two additions are scheduled for phase one. Look for their brass-colored roofs along the middle street.'}
          </p>
        </section>
      </section>
      <footer>The project supports a 25% cost-shock replan request. This fictional neighborhood illustrates one possible scheduling decision.</footer>
    </main>
  );
}
