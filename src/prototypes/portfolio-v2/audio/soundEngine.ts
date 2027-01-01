/**
 * Procedural Web Audio API spatial soundscape & micro-sound engine (zero external files).
 * Adapts continuously to Tower elevation:
 * - Exterior: subtle filtered volcanic mountain wind
 * - Crown Oculus crossing: deep architectural threshold swell
 * - Interior shaft: warm resonant cathedral fifth drone modulated by scroll velocity
 * - Ascent: luminous rising harmonic arpeggio when ascending back to the summit
 */

type Listener = (enabled: boolean) => void;
export type TowerAudioZone = 'exterior' | 'interior';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private enabled = false;
  private listeners = new Set<Listener>();
  private lastTickAt = 0;
  private zone: TowerAudioZone = 'exterior';
  private lastThresholdAt = 0;

  // Interior cathedral resonance (G3 + D4 harmonic fifth)
  private humOscA: OscillatorNode | null = null;
  private humOscB: OscillatorNode | null = null;
  private humGain: GainNode | null = null;
  private humFilter: BiquadFilterNode | null = null;

  // Exterior volcanic mountain wind bed (procedural looped noise through slow bandpass)
  private windSource: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windLfo: OscillatorNode | null = null;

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

  private startAmbience(ctx: AudioContext) {
    if (this.humGain || !this.master) return;
    const now = ctx.currentTime;

    // 1. Interior Cathedral Stone Resonance (G3 196 Hz + D4 293.66 Hz)
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(250, now);
    filter.Q.setValueAtTime(1.6, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);

    const oscA = ctx.createOscillator();
    oscA.type = 'triangle';
    oscA.frequency.setValueAtTime(196, now);

    const oscB = ctx.createOscillator();
    oscB.type = 'sine';
    oscB.frequency.setValueAtTime(293.66, now);

    const oscBGain = ctx.createGain();
    oscBGain.gain.setValueAtTime(0.42, now);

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

    // 2. Exterior Volcanic Wind Bed (2.5s looped pink-weighted noise through gently sweeping bandpass)
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * 2.5);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      // Smooth crossfade at loop seam
      const seam = Math.min(1, Math.min(i, length - 1 - i) / (sampleRate * 0.08));
      data[i] = (b0 + b1 + b2 + white * 0.018) * 1.4 * seam;
    }

    const windSrc = ctx.createBufferSource();
    windSrc.buffer = buffer;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(360, now);
    windFilter.Q.setValueAtTime(1.4, now);

    const windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.setValueAtTime(0.14, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(110, now);
    windLfo.connect(lfoGain);
    lfoGain.connect(windFilter.frequency);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.0001, now);

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.master);

    windSrc.start(now);
    windLfo.start(now);

    this.windSource = windSrc;
    this.windFilter = windFilter;
    this.windGain = windGain;
    this.windLfo = windLfo;

    this.applyZoneMix(now);
  }

  private applyZoneMix(t: number) {
    if (!this.humGain || !this.windGain || !this.humFilter) return;
    if (this.zone === 'exterior') {
      this.windGain.gain.setTargetAtTime(0.055, t, 0.35);
      this.humGain.gain.setTargetAtTime(0.006, t, 0.35);
      this.humFilter.frequency.setTargetAtTime(210, t, 0.3);
    } else {
      this.windGain.gain.setTargetAtTime(0.0001, t, 0.28);
      this.humGain.gain.setTargetAtTime(0.022, t, 0.35);
      this.humFilter.frequency.setTargetAtTime(290, t, 0.3);
    }
  }

  private stopAmbience() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.humGain) {
      this.humGain.gain.cancelScheduledValues(now);
      this.humGain.gain.setTargetAtTime(0.0001, now, 0.06);
    }
    if (this.windGain) {
      this.windGain.gain.cancelScheduledValues(now);
      this.windGain.gain.setTargetAtTime(0.0001, now, 0.06);
    }
    const oscA = this.humOscA;
    const oscB = this.humOscB;
    const windSrc = this.windSource;
    const windLfo = this.windLfo;
    window.setTimeout(() => {
      for (const node of [oscA, oscB, windSrc, windLfo]) {
        try {
          node?.stop();
          node?.disconnect();
        } catch {
          // Already stopped
        }
      }
    }, 260);
    this.humOscA = null;
    this.humOscB = null;
    this.humFilter = null;
    this.humGain = null;
    this.windSource = null;
    this.windFilter = null;
    this.windGain = null;
    this.windLfo = null;
  }

  public toggle(): boolean {
    if (this.enabled) {
      this.enabled = false;
      this.stopAmbience();
      this.emit();
      return false;
    }

    const ctx = this.ensureContext();
    if (!ctx) return false;
    this.enabled = true;
    this.emit();

    const boot = () => {
      if (!this.enabled) return;
      this.startAmbience(ctx);
      this.playConfirm();
    };

    if (ctx.state === 'suspended') {
      void ctx.resume().then(boot);
    } else {
      boot();
    }
    return true;
  }

  /**
   * Transitions the spatial soundscape smoothly when crossing the Crown Oculus
   * between the windswept exterior terrain and the resonant interior shaft.
   */
  public setTowerZone(nextZone: TowerAudioZone) {
    if (this.zone === nextZone) return;
    this.zone = nextZone;
    if (!this.enabled || !this.ctx || !this.master || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    this.applyZoneMix(now);

    // Rate-limit threshold swell so rapid jitter around the seam never spams audio
    const nowMs = performance.now();
    if (nowMs - this.lastThresholdAt > 650) {
      this.lastThresholdAt = nowMs;
      this.playThresholdDive(nextZone === 'interior');
    }
  }

  /** Deep resonant stone-portal whoosh when plunging through the Crown Oculus */
  public playThresholdDive(entering: boolean) {
    if (!this.enabled || !this.ctx || !this.master || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    if (entering) {
      osc.frequency.setValueAtTime(240, t);
      osc.frequency.exponentialRampToValueAtTime(98, t + 0.42);
    } else {
      osc.frequency.setValueAtTime(110, t);
      osc.frequency.exponentialRampToValueAtTime(260, t + 0.38);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(entering ? 520 : 680, t);
    filter.frequency.exponentialRampToValueAtTime(180, t + 0.44);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.24, t + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);

    osc.start(t);
    osc.stop(t + 0.52);
  }

  /** Rising 4-note harmonic arpeggio accompanying "Ascend to the crown" */
  public playAscend() {
    if (!this.enabled || !this.ctx || !this.master || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const notes: Array<[number, number, number]> = [
      [196.0, 0.0, 0.14],   // G3
      [293.66, 0.08, 0.15], // D4
      [440.0, 0.16, 0.13],  // A4
      [587.33, 0.25, 0.11], // D5
    ];

    for (const [freq, delay, vol] of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + delay);

      gain.gain.setValueAtTime(0.0001, t + delay);
      gain.gain.linearRampToValueAtTime(vol, t + delay + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.55);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t + delay);
      osc.stop(t + delay + 0.6);
    }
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

  /** Modulates cathedral resonance / exterior wind smoothly with scroll momentum */
  public updateScrollHum(normalizedVelocity: number) {
    if (!this.enabled || !this.ctx || !this.humGain || !this.humFilter || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const mag = Math.min(1, Math.abs(normalizedVelocity));

    if (this.zone === 'interior') {
      const targetGain = 0.02 + mag * 0.13;
      const targetFreq = 260 + mag * 620;
      this.humGain.gain.setTargetAtTime(targetGain, t, 0.08);
      this.humFilter.frequency.setTargetAtTime(targetFreq, t, 0.08);
    } else if (this.windGain && this.windFilter) {
      this.windGain.gain.setTargetAtTime(0.055 + mag * 0.075, t, 0.08);
      this.windFilter.frequency.setTargetAtTime(360 + mag * 340, t, 0.09);
    }
  }
}

export const soundEngine = new SoundEngine();
