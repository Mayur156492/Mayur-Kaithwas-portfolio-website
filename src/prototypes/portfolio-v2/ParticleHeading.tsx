import { Fragment, useLayoutEffect, useRef } from 'react';
import styles from './homepage.module.css';

// The sampled-particle entrance follows Vengeance UI's Interactive Particles.
// https://www.vengenceui.com/components/interactive-particles
type Particle = { x: number; y: number; dx: number; dy: number; delay: number; radius: number };

let introPlayed = false;

function sampleLetters(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, text: HTMLElement) {
  const bounds = canvas.getBoundingClientRect();
  const width = Math.round(bounds.width);
  const height = Math.round(bounds.height);
  if (width < 1 || height < 1) return null;

  canvas.width = width;
  canvas.height = height;
  const type = getComputedStyle(text);
  ctx.font = `${type.fontWeight} ${type.fontSize} ${type.fontFamily}`;
  ctx.letterSpacing = type.letterSpacing;
  ctx.fillStyle = type.color;

  for (const word of text.querySelectorAll<HTMLElement>('[data-particle-word]')) {
    const box = word.getBoundingClientRect();
    const glyphs = word.textContent ?? '';
    const metrics = ctx.measureText(glyphs);
    const lineOffset = (box.height - metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) * 0.5;
    ctx.fillText(glyphs, box.left - bounds.left, box.top - bounds.top + lineOffset + metrics.fontBoundingBoxAscent);
  }

  const pixels = ctx.getImageData(0, 0, width, height).data;
  const step = Math.max(3, Math.ceil(Math.sqrt(width * height / 32000)));
  const stone: Particle[] = [];
  const brass: Particle[] = [];
  const spread = Math.min(146, width * 0.2);
  for (let y = 1; y < height; y += step) {
    for (let x = 1; x < width; x += step) {
      if (pixels[(y * width + x) * 4 + 3] < 145) continue;
      const angle = Math.random() * Math.PI * 2;
      const distance = spread * (0.25 + Math.random() * 0.75);
      const group = Math.random() < 0.1 ? brass : stone;
      group.push({
        x, y,
        dx: Math.cos(angle) * distance,
        dy: Math.sin(angle) * distance * 0.62,
        delay: (x / width) * 0.16 + Math.random() * 0.15,
        radius: step * (0.18 + Math.random() * 0.24),
      });
    }
  }

  return { width, height, stone, brass, textColor: type.color, accent: type.getPropertyValue('--brass').trim() };
}

export default function ParticleHeading({ id, name }: { id: string; name: string }) {
  const title = useRef<HTMLHeadingElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const heading = title.current;
    const words = text.current;
    const surface = canvas.current;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const narrow = matchMedia('(max-width: 760px)');
    if (!heading || !words || !surface || motion.matches || narrow.matches || introPlayed || document.hidden ||
        (location.hash && location.hash !== '#top')) return;

    const ctx = surface.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    let frame = 0;
    let stopped = false;
    let fontLink: HTMLLinkElement | null = null;
    let cursorX = Infinity;
    let cursorY = Infinity;
    const waitLimit = window.setTimeout(() => finish(), 650);

    function finish() {
      if (stopped) return;
      stopped = true;
      window.clearTimeout(waitLimit);
      cancelAnimationFrame(frame);
      fontLink?.removeEventListener('load', start);
      fontLink?.removeEventListener('error', start);
      motion.removeEventListener('change', finish);
      window.removeEventListener('resize', finish);
      document.removeEventListener('visibilitychange', finish);
      heading?.removeEventListener('pointermove', movePointer);
      heading?.removeEventListener('pointerleave', clearPointer);
      heading?.setAttribute('data-particle-phase', 'solid');
      words?.style.removeProperty('opacity');
      surface?.style.removeProperty('opacity');
    }

    function movePointer(event: PointerEvent) {
      if (!surface || event.pointerType === 'touch') return;
      const box = surface.getBoundingClientRect();
      cursorX = event.clientX - box.left;
      cursorY = event.clientY - box.top;
    }

    function clearPointer() {
      cursorX = Infinity;
      cursorY = Infinity;
    }

    async function start() {
      if (stopped || !heading || !surface || !ctx || !words) return;
      const type = getComputedStyle(words);
      try {
        await document.fonts.load(`${type.fontWeight} ${type.fontSize} ${type.fontFamily}`, name);
        if (stopped) return;
        const mask = sampleLetters(ctx, surface, words);
        if (!mask || !mask.stone.length) return finish();

        window.clearTimeout(waitLimit);
        introPlayed = true;
        const started = performance.now();
        const paint = (now: number) => {
          const progress = Math.min((now - started) / 1350, 1);
          if (progress === 1) return finish();
          const solidOpacity = Math.max(0, (progress - 0.72) / 0.28);
          ctx.clearRect(0, 0, mask.width, mask.height);
          for (const [particles, color] of [[mask.stone, mask.textColor], [mask.brass, mask.accent]] as const) {
            ctx.fillStyle = color || mask.textColor;
            ctx.beginPath();
            for (const particle of particles) {
              const flight = Math.max(0, 1 - Math.max(0, (progress - particle.delay) / 0.69)) ** 3;
              let x = particle.x + particle.dx * flight;
              let y = particle.y + particle.dy * flight;
              const distance = Math.hypot(x - cursorX, y - cursorY);
              if (distance > 0 && distance < 64) {
                const force = (1 - distance / 64) * (1 - progress) * 10 / distance;
                x += (x - cursorX) * force;
                y += (y - cursorY) * force;
              }
              ctx.moveTo(x + particle.radius, y);
              ctx.arc(x, y, particle.radius, 0, Math.PI * 2);
            }
            ctx.fill();
          }
          words.style.opacity = String(solidOpacity);
          surface.style.opacity = String(1 - solidOpacity);
          frame = requestAnimationFrame(paint);
        };
        frame = requestAnimationFrame(paint);
      } catch {
        finish();
      }
    }

    heading.dataset.particlePhase = 'assembling';
    frame = requestAnimationFrame(() => {
      fontLink = document.querySelector('link[data-portfolio-fonts]');
      if (fontLink && !fontLink.sheet) {
        fontLink.addEventListener('load', start, { once: true });
        fontLink.addEventListener('error', start, { once: true });
      } else {
        void start();
      }
    });
    motion.addEventListener('change', finish);
    window.addEventListener('resize', finish);
    document.addEventListener('visibilitychange', finish);
    heading.addEventListener('pointermove', movePointer, { passive: true });
    heading.addEventListener('pointerleave', clearPointer);

    return finish;
  }, [name]);

  return (
    <h1 className={styles.heroTitle} id={id} ref={title}>
      <span className={styles.heroName} ref={text}>
        {name.split(' ').map((word, index) => (
          <Fragment key={index}>{index > 0 && ' '}<span data-particle-word>{word}</span></Fragment>
        ))}
      </span>
      <canvas className={styles.heroParticles} ref={canvas} aria-hidden="true" />
    </h1>
  );
}
