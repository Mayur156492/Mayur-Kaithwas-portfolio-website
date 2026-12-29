import type { CSSProperties } from 'react';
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

export function PlanningSite({ delayed, angle }: { delayed: boolean; angle: number }) {
  return <div className={s.stage} role="img" aria-label={delayed
    ? 'Neighborhood model with two striped foundations reserved for a later phase.'
    : 'Neighborhood model with two brass-colored roofs marking phase-one additions.'}>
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
