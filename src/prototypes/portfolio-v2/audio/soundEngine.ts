/**
 * Procedural Web Audio API micro-sound engine (zero external audio files).
 * Calibrated for real laptop/desktop speakers (190 Hz – 2.4 kHz audible range)
 * and properly awaits AudioContext.resume() on user gesture.
 */

type Listener = (enabled: boolean) => void;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private enabled = false;
  private listeners = new Set<Listener>();
  private lastTickAt = 0;

  // Audible laptop-friendly scroll resonance nodes (G3 + D4 harmonic fifth)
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
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private startHum(ctx: AudioContext) {
    if (this.humGain || !this.master) return;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(260, now);
    filter.Q.setValueAtTime(1.8, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);

    // 196 Hz (G3) + 293.66 Hz (D4) — warm, dark, and clearly audible on laptop speakers
    const oscA = ctx.createOscillator();
    oscA.type = 'triangle';
    oscA.frequency.setValueAtTime(196, now);

    const oscB = ctx.createOscillator();
    oscB.type = 'sine';
    oscB.frequency.setValueAtTime(293.66, now);

    const oscBGain = ctx.createGain();
    oscBGain.gain.setValueAtTime(0.45, now);

    oscA.connect(filter);
    oscB.connect(oscBGain);
    oscBGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);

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
    this.humGain.gain.setTargetAtTime(0.0001, now, 0.06);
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
    }, 240);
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
    this.emit();

    const boot = () => {
      if (!this.enabled) return;
      this.startHum(ctx);
      this.playConfirm();
    };

    if (ctx.state === 'suspended') {
      void ctx.resume().then(boot);
    } else {
      boot();
    }
    return true;
  }

  /** Crisp tactile mechanical/glass hover & index micro-tick */
  public playTick() {
    if (!this.enabled || !this.ctx || !this.master || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastTickAt < 70) return;
    this.lastTickAt = nowMs;

    const ctx = this.ctx;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1480, t);
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.032);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, t);
    filter.Q.setValueAtTime(1.2, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.22, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);

    osc.start(t);
    osc.stop(t + 0.05);
  }

  /** Tactile two-tone relay detent for Snapshot / Cost-Shock / SQI toggles */
  public playToggle(active = true) {
    if (!this.enabled || !this.ctx || !this.master || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const notes = active ? [523.25, 783.99] : [587.33, 392.0];
    notes.forEach((freq, idx) => {
      const start = t + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.2, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.13);

      osc.connect(gain);
      gain.connect(this.master!);
      osc.start(start);
      osc.stop(start + 0.15);
    });
  }

  /** Warm luminous harmonic startup / confirm chord */
  public playConfirm() {
    if (!this.enabled || !this.ctx || !this.master || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const chord: Array<[number, number, number]> = [
      [329.63, 0.0, 0.18],   // E4
      [493.88, 0.045, 0.14], // B4
      [659.25, 0.09, 0.11],  // E5
    ];

    for (const [freq, delay, vol] of chord) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + delay);

      gain.gain.setValueAtTime(0.0001, t + delay);
      gain.gain.linearRampToValueAtTime(vol, t + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.34);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t + delay);
      osc.stop(t + delay + 0.36);
    }
  }

  /** Smooth harmonic swell strictly while scrolling rapidly, fading cleanly to silence at rest */
  public updateScrollHum(normalizedVelocity: number) {
    if (!this.enabled || !this.ctx || !this.humGain || !this.humFilter || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const mag = Math.min(1, Math.abs(normalizedVelocity));
    const targetGain = mag > 0.03 ? 0.012 + mag * 0.14 : 0.0001;
    const targetFreq = 220 + mag * 680;

    this.humGain.gain.setTargetAtTime(targetGain, t, 0.07);
    this.humFilter.frequency.setTargetAtTime(targetFreq, t, 0.08);
  }
}

export const soundEngine = new SoundEngine();
