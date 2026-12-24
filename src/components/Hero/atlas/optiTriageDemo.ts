export const OPTI_TRIAGE_TRACE_SAMPLES = 84;
export const OPTI_TRIAGE_SAMPLE_PULSE = '74 bpm';
export const OPTI_TRIAGE_NOISE_COLOR = '#FFB450';

// Deterministic illustration for the exhibit. The noisy input represents
// motion interference and does not use the camera or estimate a real vital.
export function sampleOptiTriageTrace(position: number, time: number, noisy: boolean): number {
  const phase = (((position * 2.1 - time * 0.6) % 1) + 1) % 1;
  let pulse = Math.sin(position * Math.PI * 8 + time * 2) * 0.025;
  if (phase > 0.42 && phase < 0.46) pulse = -0.09;
  else if (phase >= 0.46 && phase < 0.51) pulse = 0.31 * Math.sin(((phase - 0.46) / 0.05) * Math.PI);
  else if (phase >= 0.51 && phase < 0.55) pulse = -0.13;

  if (!noisy) return pulse;
  const interference =
    Math.sin(position * Math.PI * 25 + time * 3) * 0.17 +
    Math.sin(position * Math.PI * 58 - time * 2) * 0.11;
  return Math.max(-0.32, Math.min(0.32, pulse * 0.45 + interference));
}
