import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { computeChamber, scrollStore } from './scrollStore';
import { soundEngine } from './audio/soundEngine';

gsap.registerPlugin(ScrollTrigger);

let activeLenis: Lenis | null = null;

export function getLenis(): Lenis | null {
  return activeLenis;
}

/**
 * Weighted, Aristide-Benoist-style smooth scroll powered by Lenis,
 * synchronized to GSAP's RAF ticker and ScrollTrigger while updating
 * `scrollStore` with zero React re-renders.
 */
export function useSmoothScroll(routeKey: string) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    scrollStore.reducedMotion = motion.matches;

    let lastPointerX = 0;
    let lastPointerY = 0;
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const nx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = 1 - (event.clientY / Math.max(1, window.innerHeight)) * 2;
      const dx = nx - lastPointerX;
      const dy = ny - lastPointerY;
      scrollStore.pointerX = nx;
      scrollStore.pointerY = ny;
      scrollStore.pointerEnergy = Math.min(1, scrollStore.pointerEnergy + Math.hypot(dx, dy) * 2.2);
      lastPointerX = nx;
      lastPointerY = ny;
    };
    const onPointerLeave = () => {
      scrollStore.pointerX = 0;
      scrollStore.pointerY = 0;
    };

    const syncNativeScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const y = window.scrollY;
      const progress = Math.min(1, Math.max(0, y / maxScroll));
      scrollStore.scrollY = y;
      scrollStore.progress = progress;
      scrollStore.chamber = computeChamber(progress);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });

    let lenis: Lenis | null = null;
    let tickCallback: ((time: number) => void) | null = null;

    const teardownLenis = () => {
      if (tickCallback) {
        gsap.ticker.remove(tickCallback);
        tickCallback = null;
      }
      if (lenis) {
        lenis.destroy();
        lenis = null;
      }
      lenisRef.current = null;
      activeLenis = null;
      document.documentElement.classList.remove('lenis', 'lenis-smooth');
    };

    const setup = () => {
      teardownLenis();
      scrollStore.reducedMotion = motion.matches;
      syncNativeScroll();

      const isCoarseTouch = window.matchMedia('(pointer: coarse)').matches;
      if (motion.matches || isCoarseTouch) {
        window.addEventListener('scroll', syncNativeScroll, { passive: true });
        return;
      }

      window.removeEventListener('scroll', syncNativeScroll);
      lenis = new Lenis({
        lerp: 0.085,
        duration: 1.25,
        smoothWheel: true,
        wheelMultiplier: 0.92,
        touchMultiplier: 1.35,
        anchors: false,
      });
      lenisRef.current = lenis;
      activeLenis = lenis;

      lenis.on('scroll', ({ scroll, limit, velocity }: { scroll: number; limit: number; velocity: number }) => {
        const progress = limit > 0 ? Math.min(1, Math.max(0, scroll / limit)) : 0;
        const prevChamber = scrollStore.chamber;
        scrollStore.scrollY = scroll;
        scrollStore.progress = progress;
        scrollStore.velocity = velocity;
        scrollStore.smoothVelocity += (Math.max(-1, Math.min(1, velocity / 45)) - scrollStore.smoothVelocity) * 0.14;
        const nextChamber = computeChamber(progress);
        scrollStore.chamber = nextChamber;
        if (nextChamber !== prevChamber) {
          soundEngine.playTick();
        }
        soundEngine.updateScrollHum(scrollStore.smoothVelocity);
        ScrollTrigger.update();
      });

      tickCallback = (time: number) => {
        lenis?.raf(time * 1000);
        // Gentle exponential decay on pointer energy and residual velocity
        scrollStore.pointerEnergy *= 0.92;
        if (Math.abs(scrollStore.velocity) < 0.01) {
          scrollStore.smoothVelocity *= 0.9;
          soundEngine.updateScrollHum(scrollStore.smoothVelocity);
        }
      };

      gsap.ticker.add(tickCallback);
      gsap.ticker.lagSmoothing(0);
      ScrollTrigger.refresh();
    };

    setup();
    motion.addEventListener('change', setup);

    let lastWidth = window.innerWidth;
    const onResize = () => {
      syncNativeScroll();
      // Ignore height-only mobile browser URL-bar show/hide bounces to prevent 200ms+ ScrollTrigger layout stalls mid-swipe
      if (Math.abs(window.innerWidth - lastWidth) < 2) return;
      lastWidth = window.innerWidth;
      lenis?.resize();
      ScrollTrigger.refresh();
    };
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      motion.removeEventListener('change', setup);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', syncNativeScroll);
      window.removeEventListener('resize', onResize);
      teardownLenis();
    };
  }, [routeKey]);

  return lenisRef;
}
