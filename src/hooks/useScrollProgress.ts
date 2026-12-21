import { useState, useEffect, useRef, useCallback, RefObject } from 'react';
import { clamp } from '../utils/interpolation';
import { getScrollBehavior, useReducedMotion } from './useReducedMotion';

interface UseScrollProgressOptions {
  totalStages?: number;
  onProgressChange?: (progress: number) => void;
}

export function useScrollProgress(
  containerRef: RefObject<HTMLElement | null>,
  options: UseScrollProgressOptions = {}
) {
  const { totalStages = 1, onProgressChange } = options;
  const [progress, setProgress] = useState(0);
  const [isIntersecting, setIsIntersecting] = useState(false);
  const isReducedMotion = useReducedMotion();

  const progressRef = useRef(0);
  const rafIdRef = useRef<number | null>(null);
  const isIntersectingRef = useRef(false);
  const onProgressChangeRef = useRef(onProgressChange);

  useEffect(() => {
    onProgressChangeRef.current = onProgressChange;
  }, [onProgressChange]);

  // Update progress calculation via RAF
  const updateProgress = useCallback(() => {
    if (!containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    const scrollableDistance = rect.height - viewportHeight;

    let currentProgress = 0;
    if (scrollableDistance > 0) {
      // Container is taller than viewport (desktop sticky layout)
      currentProgress = clamp(-rect.top / scrollableDistance, 0, 1);
    } else {
      // Container is shorter or equal to viewport (mobile or single screen)
      const visibleAmount = viewportHeight - rect.top;
      currentProgress = clamp(visibleAmount / (viewportHeight + rect.height), 0, 1);
    }

    if (Math.abs(currentProgress - progressRef.current) > 0.0005) {
      progressRef.current = currentProgress;
      setProgress(currentProgress);
      onProgressChangeRef.current?.(currentProgress);
    }
  }, [containerRef]);

  // Scroll listener with RAF throttling and IntersectionObserver culling
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        isIntersectingRef.current = entry.isIntersecting;
        setIsIntersecting(entry.isIntersecting);
        if (entry.isIntersecting) {
          updateProgress();
        }
      },
      { rootMargin: '100px 0px 100px 0px', threshold: [0, 0.1, 0.5, 1.0] }
    );

    observer.observe(el);

    const scheduleUpdate = () => {
      if (!isIntersectingRef.current || rafIdRef.current !== null) return;
      rafIdRef.current = requestAnimationFrame(() => {
        rafIdRef.current = null;
        if (isIntersectingRef.current) {
          updateProgress();
        }
      });
    };

    const handleResize = () => {
      if (rafIdRef.current !== null) return;
      rafIdRef.current = requestAnimationFrame(() => {
        rafIdRef.current = null;
        updateProgress();
      });
    };

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    // Initial check
    updateProgress();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', handleResize);
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [containerRef, updateProgress]);

  // Programmatic smooth scroll to specific stage within the chapter
  const scrollToStage = useCallback(
    (stageIndex: number) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const containerTop = rect.top + scrollTop;
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      const scrollableDistance = rect.height - viewportHeight;

      if (scrollableDistance > 0 && totalStages > 1) {
        const targetProgress = (stageIndex - 1) / (totalStages - 1);
        const targetScrollY = containerTop + targetProgress * scrollableDistance;
        window.scrollTo({
          top: targetScrollY,
          behavior: getScrollBehavior(isReducedMotion),
        });
      } else {
        // Fallback for smaller screens
        const targetScrollY = containerTop;
        window.scrollTo({
          top: targetScrollY,
          behavior: getScrollBehavior(isReducedMotion),
        });
      }
    },
    [containerRef, totalStages, isReducedMotion]
  );

  return {
    progress,
    isIntersecting,
    isReducedMotion,
    scrollToStage,
  };
}
