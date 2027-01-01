import { useEffect, useRef } from 'react';
import { changedNodes, connections, newConnection, nodes } from './network';
import { palette } from './palette';
import styles from './homepage.module.css';

export function Diagram({ snapshot, light = false, inspected = null }: { snapshot: number; light?: boolean; inspected?: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 680, 410);
    const coordinates = nodes.map(([x, z]) => [340 + x * 101, 205 + z * 101]);
    const stroke = light ? palette.mutedInk : palette.metal;
    const dots = light ? palette.ink : palette.stone;
    const accent = light ? palette.darkBrass : palette.brass;
    if (light) {
      ctx.fillStyle = palette.stone;
      ctx.fillRect(14, 0, 652, 410);
      ctx.strokeStyle = palette.inset;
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
      if (inspected === index) {
        ctx.strokeStyle = light ? palette.ink : palette.stone;
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 15, y - 15, 30, 30);
      }
    });
  }, [snapshot, light, inspected]);
  return <canvas ref={canvas} width={1360} height={820} className={styles.diagram} aria-hidden="true" />;
}
