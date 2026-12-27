import { useEffect, useRef } from 'react';
import styles from './homepage.module.css';

// Fictional parcels and buildings for the portfolio illustration.
const blocks = [
  [1, 1, 2.1, 1.3, .9], [4, 1, 2, 1, 1.4], [7, 1, 1.7, 1.5, .7],
  [1, 3.2, 1.7, 1.25, 1.3], [4, 3.2, 2, 1.3, 1.8], [7.2, 3.4, 1.5, 1.1, 1],
  [1.2, 5.5, 2.1, 1, .7], [4, 5.55, 1, 1.3, 1.2], [7.2, 5.7, 1.8, 1.1, 1.35],
];

export function PlanningArtwork() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    const project = (x: number, y: number, z = 0) => [282 + x * 33 - y * 28, 54 + x * 15 + y * 20 - z * 35];
    const shape = (points: number[][], fill: string, stroke?: string) => {
      ctx.beginPath();
      points.forEach(([x, y], index) => index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
    };
    const parcel = (x: number, y: number, w: number, d: number, fill: string, border?: string) =>
      shape([project(x, y), project(x + w, y), project(x + w, y + d), project(x, y + d)], fill, border);

    ctx.fillStyle = '#28226b';
    ctx.fillRect(0, 0, 680, 410);
    parcel(0, 0, 10, 7.8, '#8478bb', '#bfb1ec');
    for (const x of [.55, 3.4, 6.55]) for (const y of [.55, 2.9, 5.15]) {
      parcel(x, y, 2.55, 1.95, x === 3.4 && y === 2.9 ? '#d9f750' : '#bbb0e2', '#53488e');
    }
    const ordered = [...blocks].sort(([x1, y1], [x2, y2]) => x1 + y1 - x2 - y2);
    for (const [x, y, w, d, height] of ordered) {
      const top = [project(x, y, height), project(x + w, y, height), project(x + w, y + d, height), project(x, y + d, height)];
      shape([top[1], top[2], project(x + w, y + d), project(x + w, y)], '#6d61a4', '#53488e');
      shape([top[2], top[3], project(x, y + d), project(x + w, y + d)], '#a195d1', '#53488e');
      shape(top, x === 4 && y === 3.2 ? '#ebffa3' : '#eee7ff', '#70639e');
    }
  }, []);
  return <canvas ref={canvas} width={1360} height={820} className={styles.diagram} aria-hidden="true" />;
}
