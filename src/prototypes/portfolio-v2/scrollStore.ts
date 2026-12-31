/**
 * Mutable spatial state read directly inside R3F useFrame at 60–120fps
 * without triggering React re-renders.
 */
export type ChamberId = 'hero' | 'about' | 'work' | 'index' | 'contact';

export interface SpatialScrollState {
  /** Normalized document scroll progress 0..1 */
  progress: number;
  /** Raw Lenis scroll velocity (pixels/sec scaled) */
  velocity: number;
  /** Smoothed normalized scroll velocity -1..1 */
  smoothVelocity: number;
  /** Current scrollY in pixels */
  scrollY: number;
  /** Normalized pointer position -1..1 (x right, y up) */
  pointerX: number;
  pointerY: number;
  /** Pointer speed magnitude for subtle kinetic reactions */
  pointerEnergy: number;
  /** Active homepage chamber */
  chamber: ChamberId;
  /** Active hovered featured project ('stratum' | 'punarnirman' | null) */
  hoveredProject: 'stratum' | 'punarnirman' | null;
  /** Active hovered project index id */
  hoveredIndexId: string | null;
  /** Whether the user prefers reduced motion */
  reducedMotion: boolean;
  /** Whether the cinematic entrance preloader has completed (drives camera fly-in) */
  entered: boolean;
  /** Manual Hero Monolith explode toggle from HUD */
  manualExplode: boolean;
  /** Interactive Hero drag-orbit offset */
  heroOrbitYaw: number;
  heroOrbitPitch: number;
}

export const scrollStore: SpatialScrollState = {
  progress: 0,
  velocity: 0,
  smoothVelocity: 0,
  scrollY: 0,
  pointerX: 0,
  pointerY: 0,
  pointerEnergy: 0,
  chamber: 'hero',
  hoveredProject: null,
  hoveredIndexId: null,
  reducedMotion: false,
  entered: false,
  manualExplode: false,
  heroOrbitYaw: 0,
  heroOrbitPitch: 0,
};

export function resetScrollStore() {
  scrollStore.progress = 0;
  scrollStore.velocity = 0;
  scrollStore.smoothVelocity = 0;
  scrollStore.scrollY = 0;
  scrollStore.chamber = 'hero';
  scrollStore.hoveredProject = null;
  scrollStore.hoveredIndexId = null;
}

export function computeChamber(progress: number): ChamberId {
  if (progress < 0.2) return 'hero';
  if (progress < 0.42) return 'about';
  if (progress < 0.72) return 'work';
  if (progress < 0.89) return 'index';
  return 'contact';
}
