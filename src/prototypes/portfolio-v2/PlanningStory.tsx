import { useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowUpRight, RotateCcw, RotateCw } from 'lucide-react';
import { usePortfolioFonts } from './usePortfolioFonts';
import s from './planningStory.module.css';

// Dimensions in model units. All parcels are invented for this comparison.
const lots = [
  { x: 13, y: 13, w: 36, d: 24, h: 24 },
  { x: 64, y: 14, w: 26, d: 23, h: 34 },
  { x: 114, y: 13, w: 33, d: 25, h: 17 },
  { x: 14, y: 65, w: 32, d: 26, h: 16 },
  { x: 64, y: 64, w: 29, d: 25, h: 27, addition: true },
  { x: 116, y: 65, w: 26, d: 28, h: 20 },
  { x: 14, y: 116, w: 33, d: 24, h: 22 },
  { x: 65, y: 115, w: 29, d: 25, h: 18, addition: true },
];

function Site({ delayed, angle }: { delayed: boolean; angle: number }) {
  return <div className={s.stage} role="img" aria-label={delayed
    ? 'Neighborhood model with two striped foundations reserved for a later phase.'
    : 'Neighborhood model with two lime-roofed additions in phase one.'}>
    <div className={s.board} style={{ '--bearing': angle + 'deg' } as CSSProperties}>
      {lots.map(({ x, y, w, d, h, addition }) => <div key={x + '-' + y}
        className={[s.building, addition && s.addition, addition && delayed && s.deferred].filter(Boolean).join(' ')}
        style={{left: x / 1.6 + '%', top: y / 1.6 + '%', width: w / 1.6 + '%', height: d / 1.6 + '%', '--depth': d / 1.6 + 'cqi', '--height': h / 1.6 + 'cqi'} as CSSProperties}>
        <i className={s.south}/><i className={s.north}/><i className={s.east}/><i className={s.west}/><i className={s.roof}/>
      </div>)}
      <div className={s.park} />
    </div>
  </div>;
}

export default function PlanningStory() {
  usePortfolioFonts();
  const [delayed, setDelayed] = useState(false);
  const [angle, setAngle] = useState(-35);
  return <main className={s.page}>
    <nav><a href="/__portfolio-v2#work"><ArrowLeft size={16}/> Selected work</a><span>PUNARNIRMAN / Site study</span></nav>
    <section className={s.spread}>
      <header><p className={s.label}>Redevelopment planning</p><h1>What gets<br/><em>built first?</em></h1>
        <p className={s.intro}>A proposal fits on a map. Its hardest decisions happen over time. I built the interface for exploring how a redevelopment plan changes from one construction phase to the next.</p>
        <a className={s.source} href="https://github.com/aradhyags7/PUNARNIRMAN/pull/2">Explore my contribution <ArrowUpRight size={16}/></a>
      </header>
      <figure><figcaption><span>Phase one</span><span>Illustrative site model</span></figcaption>
        <Site delayed={delayed} angle={angle}/>
        <div className={s.modelFoot}><span><i/> {delayed ? 'Deferred footprints' : 'Proposed additions'}</span>
        <div><button aria-label="Rotate site left" onClick={()=>setAngle(a=>a-45)}><RotateCcw size={16}/></button><button aria-label="Rotate site right" onClick={()=>setAngle(a=>a+45)}><RotateCw size={16}/></button></div></div>
      </figure>
      <section className={s.compare}><p className={s.label}>Compare prepared plans</p><h2>Raise the cost of construction.</h2>
        <div className={s.switches}>{['Original plan', '+25% cost'].map((name,i)=><button key={name} aria-pressed={delayed===Boolean(i)} onClick={()=>setDelayed(Boolean(i))}>{name}</button>)}</div>
        <p aria-live="polite" className={s.result}>{delayed ? 'Both additions move to phase two. Their striped footprints show where construction will resume.' : 'Two additions are scheduled for phase one. Look for their lime roofs along the middle street.'}</p>
      </section>
    </section>
    <footer>The project supports a 25% cost-shock replan request. This fictional neighborhood illustrates one possible scheduling decision.</footer>
  </main>;
}

