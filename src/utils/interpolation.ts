/**
 * Precise mathematical interpolation & easing helpers for continuous visual pipelines
 */

export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(Math.max(value, min), max);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeInOut(t: number): number {
  const ct = clamp(t);
  return ct < 0.5 ? 2 * ct * ct : -1 + (4 - 2 * ct) * ct;
}

export function easeOutCubic(t: number): number {
  const ct = clamp(t);
  return 1 - Math.pow(1 - ct, 3);
}

export function easeInOutCubic(t: number): number {
  const ct = clamp(t);
  return ct < 0.5 ? 4 * ct * ct * ct : (ct - 1) * (2 * ct - 2) * (2 * ct - 2) + 1;
}

export function smoothstep(t: number): number {
  const ct = clamp(t);
  return ct * ct * (3 - 2 * ct);
}

/**
 * Maps an input value from [inMin, inMax] to [outMin, outMax] with optional clamping
 */
export function remap(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
  clampResult = true
): number {
  if (inMax === inMin) return outMin;
  const rawT = (value - inMin) / (inMax - inMin);
  const t = clampResult ? clamp(rawT) : rawT;
  return outMin + (outMax - outMin) * t;
}

/**
 * Maps an input range into an eased 0-1 transition using smoothstep
 */
export function rangeProgress(value: number, start: number, end: number): number {
  return smoothstep(remap(value, start, end, 0, 1, true));
}

/**
 * Maps an input range into an eased 0-1 transition using cubic ease-in-out
 */
export function rangeProgressCubic(value: number, start: number, end: number): number {
  return easeInOutCubic(remap(value, start, end, 0, 1, true));
}

/**
 * Calculates a staggered progress for indexed items within an overall start/end window
 */
export function staggerRange(
  value: number,
  windowStart: number,
  windowEnd: number,
  index: number,
  totalItems: number,
  itemDurationRatio = 0.4
): number {
  if (totalItems <= 1) return rangeProgress(value, windowStart, windowEnd);
  const totalWindow = windowEnd - windowStart;
  const step = (totalWindow * (1 - itemDurationRatio)) / (totalItems - 1);
  const itemStart = windowStart + index * step;
  const itemEnd = itemStart + totalWindow * itemDurationRatio;
  return rangeProgress(value, itemStart, itemEnd);
}
