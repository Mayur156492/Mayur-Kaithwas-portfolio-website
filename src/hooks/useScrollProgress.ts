import { useState, useEffect, useRef, useCallback, RefObject } from 'react';
import { clamp } from '../utils/interpolation';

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
  const [isReducedMotion, setIsReducedMotion] = useState(false);

  const progressRef = useRef(0);
  const rafIdRef = useRef<number | null>(null);

  // Reduced motion detection
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsReducedMotion(mediaQuery.matches);

    const handler = (e: MediaQueryListEvent) => setIsReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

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
      if (onProgressChange) {
        onProgressChange(currentProgress);
      }
    }
  }, [containerRef, onProgressChange]);

  // Scroll listener with RAF throttling and IntersectionObserver culling
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsIntersecting(entry.isIntersecting);
        if (entry.isIntersecting) {
          updateProgress();
        }
      },
      { rootMargin: '100px 0px 100px 0px', threshold: [0, 0.1, 0.5, 1.0] }
    );

    observer.observe(el);

    const handleScroll = () => {
      if (rafIdRef.current) return;
      rafIdRef.current = requestAnimationFrame(() => {
        updateProgress();
        rafIdRef.current = null;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    // Initial check
    updateProgress();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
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
          behavior: 'smooth',
        });
      } else {
        // Fallback for smaller screens
        const targetScrollY = containerTop;
        window.scrollTo({
          top: targetScrollY,
          behavior: 'smooth',
        });
      }
    },
    [containerRef, totalStages]
  );

  return {
    progress,
    isIntersecting,
    isReducedMotion,
    scrollToStage,
  };
}
