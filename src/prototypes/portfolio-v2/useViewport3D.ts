import { useEffect, useState, type RefObject } from 'react';

/**
 * Windowed WebGL lifecycle hook for multi-card 3D galleries.
 * Mounts a card's R3F Canvas when within `mountMargin` of the viewport
 * and cleanly unmounts it (releasing its WebGL context) once scrolled far away,
 * keeping simultaneous WebGL contexts strictly <= 3-4 across a 7-card gallery.
 */
export function useViewport3D(
  targetRef: RefObject<Element | null>,
  enabled: boolean,
  mountMargin = '620px',
  unmountMargin = '1250px',
): boolean {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const el = targetRef.current;
    if (!el || !enabled) {
      setMounted(false);
      return;
    }

    const mountObs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setMounted(true);
      },
      { rootMargin: mountMargin },
    );

    const unmountObs = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) setMounted(false);
      },
      { rootMargin: unmountMargin },
    );

    mountObs.observe(el);
    unmountObs.observe(el);

    return () => {
      mountObs.disconnect();
      unmountObs.disconnect();
    };
  }, [targetRef, enabled, mountMargin, unmountMargin]);

  return mounted;
}
