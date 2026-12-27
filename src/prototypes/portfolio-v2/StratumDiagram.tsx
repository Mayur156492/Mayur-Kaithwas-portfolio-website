import { useEffect, useRef } from 'react';
import { changedNodes, connections, newConnection, nodes } from './network';
import styles from './homepage.module.css';

export function Diagram({ snapshot, light = false, inspected = null }: { snapshot: number; light?: boolean; inspected?: number | null }) {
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
      if (inspected === index) {
        ctx.strokeStyle = light ? '#28226b' : '#f9efe4';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 15, y - 15, 30, 30);
      }
    });
  }, [snapshot, light, inspected]);
  return <canvas ref={canvas} width={1360} height={820} className={styles.diagram} aria-hidden="true" />;
}
