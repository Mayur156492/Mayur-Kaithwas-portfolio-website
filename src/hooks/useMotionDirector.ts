import { useMemo } from 'react';

/**
 * Reusable choreography architecture that takes normalized continuous scroll progress
 * and maps it through a project-specific animation model.
 */
export function useMotionDirector<T>(
  sp: number,
  animTime: number,
  isReducedMotion: boolean,
  modelFactory: (sp: number, time: number, reducedMotion: boolean) => T
): T {
  // Memoize the derived parameters so we don't recompute unnecessarily
  // if sp/animTime haven't changed.
  return useMemo(() => {
    return modelFactory(sp, animTime, isReducedMotion);
  }, [sp, animTime, isReducedMotion, modelFactory]);
}
