import { useState } from 'react';
import { ArrowLeft, ArrowUpRight, RotateCcw, RotateCw } from 'lucide-react';
import { usePortfolioFonts } from './usePortfolioFonts';
import s from './planningStory.module.css';

import { PlanningSite } from './PlanningSite';

export default function PlanningStory() {
  usePortfolioFonts();
  const [delayed, setDelayed] = useState(false);
  const [angle, setAngle] = useState(-35);
  return <main className={s.page}>
    <nav><a href="/__portfolio-v2#work"><ArrowLeft size={16}/> Selected work</a><span>PUNARNIRMAN / Site study</span></nav>
    <section className={s.spread}>
      <header><p className={s.label}>Redevelopment planning</p><h1 tabIndex={-1}>What gets<br/><em>built first?</em></h1>
        <p className={s.intro}>A proposal fits on a map. Its hardest decisions happen over time. I built the interface for exploring how a redevelopment plan changes from one construction phase to the next.</p>
        <a className={s.source} href="https://github.com/aradhyags7/PUNARNIRMAN/pull/2">Explore my contribution <ArrowUpRight size={16}/></a>
      </header>
      <figure id="planning-destination" data-planning-panel><figcaption><span>Phase one</span><span>Illustrative site model</span></figcaption>
        <PlanningSite delayed={delayed} angle={angle}/>
        <div className={s.modelFoot}><span><i/> {delayed ? 'Deferred footprints' : 'Proposed additions'}</span>
        <div><button aria-label="Rotate site left" onClick={()=>setAngle(a=>a-45)}><RotateCcw size={16}/></button><button aria-label="Rotate site right" onClick={()=>setAngle(a=>a+45)}><RotateCw size={16}/></button></div></div>
      </figure>
      <section className={s.compare}><p className={s.label}>Compare prepared plans</p><h2>Raise the cost of construction.</h2>
        <div className={s.switches}>{['Original plan', '+25% cost'].map((name,i)=><button key={name} aria-pressed={delayed===Boolean(i)} onClick={()=>setDelayed(Boolean(i))}>{name}</button>)}</div>
        <p aria-live="polite" className={s.result}>{delayed ? 'Both additions move to phase two. Their striped footprints show where construction will resume.' : 'Two additions are scheduled for phase one. Look for their brass-colored roofs along the middle street.'}</p>
      </section>
    </section>
    <footer>The project supports a 25% cost-shock replan request. This fictional neighborhood illustrates one possible scheduling decision.</footer>
  </main>;
}

