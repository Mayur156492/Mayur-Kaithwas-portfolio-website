/**
 * Procedural Web Audio API micro-sound engine (zero external audio files).
 * Muted by default and initialized strictly on explicit user gesture.
 */

type Listener = (enabled: boolean) => void;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private listeners = new Set<Listener>();
  private lastTickAt = 0;

  // Subtle scroll-velocity harmonic nodes
  private humOscA: OscillatorNode | null = null;
  private humOscB: OscillatorNode | null = null;
  private humGain: GainNode | null = null;
  private humFilter: BiquadFilterNode | null = null;

  public isEnabled() {
    return this.enabled;
  }

  public subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit() {
    this.listeners.forEach((fn) => fn(this.enabled));
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private startHum(ctx: AudioContext) {
    if (this.humGain) return;
    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(160, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);

    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.setValueAtTime(72, now);

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(108, now);

    const oscBGain = ctx.createGain();
    oscBGain.gain.setValueAtTime(0.35, now);

    oscA.connect(filter);
    oscB.connect(oscBGain);
    oscBGain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    oscA.start(now);
    oscB.start(now);

    this.humOscA = oscA;
    this.humOscB = oscB;
    this.humFilter = filter;
    this.humGain = gain;
  }

  private stopHum() {
    if (!this.ctx || !this.humGain) return;
    const now = this.ctx.currentTime;
    this.humGain.gain.cancelScheduledValues(now);
    this.humGain.gain.setTargetAtTime(0.0001, now, 0.08);
    const oscA = this.humOscA;
    const oscB = this.humOscB;
    window.setTimeout(() => {
      try {
        oscA?.stop();
        oscB?.stop();
        oscA?.disconnect();
        oscB?.disconnect();
      } catch {
        // Already stopped
      }
    }, 260);
    this.humOscA = null;
    this.humOscB = null;
    this.humFilter = null;
    this.humGain = null;
  }

  public toggle(): boolean {
    if (this.enabled) {
      this.enabled = false;
      this.stopHum();
      this.emit();
      return false;
    }

    const ctx = this.ensureContext();
    if (!ctx) return false;
    this.enabled = true;
    this.startHum(ctx);
    this.playConfirm();
    this.emit();
    return true;
  }

  /** Crisp 20ms architectural hover/index micro-tick */
  public playTick() {
    if (!this.enabled || !this.ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastTickAt < 65) return;
    this.lastTickAt = nowMs;

    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1780, t);
    osc.frequency.exponentialRampToValueAtTime(760, t + 0.022);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1350, t);
    filter.Q.setValueAtTime(2.0, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.024, t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.026);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + 0.03);
  }

  /** Tactile relay click for Snapshot / Cost-Shock / Rotate controls */
  public playToggle(active = true) {
    if (!this.enabled || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    const startFreq = active ? 560 : 480;
    const endFreq = active ? 840 : 340;
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t + 0.055);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.035, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.095);
  }

  /** Warm restrained fifth-harmonic chime on activation / CTA navigation */
  public playConfirm() {
    if (!this.enabled || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    for (const [freq, delay, vol] of [
      [440, 0, 0.026],
      [660, 0.035, 0.018],
    ] as const) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + delay);
      gain.gain.setValueAtTime(0.0001, t + delay);
      gain.gain.linearRampToValueAtTime(vol, t + delay + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t + delay);
      osc.stop(t + delay + 0.24);
    }
  }

  /** Modulates a barely-there low-pass sub-resonance strictly while scrolling rapidly */
  public updateScrollHum(normalizedVelocity: number) {
    if (!this.enabled || !this.ctx || !this.humGain || !this.humFilter) return;
    const t = this.ctx.currentTime;
    const mag = Math.min(1, Math.abs(normalizedVelocity));
    const targetGain = mag > 0.04 ? 0.001 + mag * 0.024 : 0.0001;
    const targetFreq = 120 + mag * 260;

    this.humGain.gain.setTargetAtTime(targetGain, t, 0.09);
    this.humFilter.frequency.setTargetAtTime(targetFreq, t, 0.1);
  }
}

export const soundEngine = new SoundEngine();
