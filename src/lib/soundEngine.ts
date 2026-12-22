/**
 * AURELIA Procedural Acoustic & Cinematic Sound Engine
 * Built purely with Web Audio API:
 * - Silent by default (strictly respects browser autoplay restrictions)
 * - Activates only upon deliberate user interaction
 * - Remembers sound preference and master volume in localStorage
 * - Generates luxury cinematic intro swell, warm architectural ambient bed,
 *   tactile micro-clicks, crystalline hover overtones, navigation transitions,
 *   soft notification bells, and confirmation chords.
 */

const STORAGE_ENABLED_KEY = 'aurelia_sound_enabled';
const STORAGE_VOLUME_KEY = 'aurelia_sound_volume';

class AureliaSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientNodes: OscillatorNode[] = [];
  private ambientRunning = false;
  private enabled = false;
  private volume = 0.45;
  private lastHoverAt = 0;

  constructor() {
    try {
      const savedVol = localStorage.getItem(STORAGE_VOLUME_KEY);
      if (savedVol !== null) {
        const parsed = parseFloat(savedVol);
        if (Number.isFinite(parsed)) this.volume = Math.max(0, Math.min(1, parsed));
      }
      // Note: Always boot silently on initial page load to respect browser autoplay rules
      // and deliver a calm silent browsing experience until user opts in or unlocks.
      this.enabled = false;
    } catch {
      this.enabled = false;
    }
  }

  public getSavedPreference(): boolean {
    try {
      return localStorage.getItem(STORAGE_ENABLED_KEY) === 'true';
    } catch {
      return false;
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getVolume(): number {
    return this.volume;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.65;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setEnabled(next: boolean, startAmbient = true) {
    this.enabled = next;
    try {
      localStorage.setItem(STORAGE_ENABLED_KEY, String(next));
    } catch {
      // ignore
    }

    if (next) {
      const ctx = this.ensureContext();
      if (ctx && this.masterGain) {
        this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
        this.masterGain.gain.setTargetAtTime(this.volume * 0.65, ctx.currentTime, 0.08);
        if (startAmbient) this.startAmbientMusic();
        this.playInteraction();
      }
    } else {
      this.stopAmbientMusic();
    }
  }

  public setVolume(nextVol: number) {
    this.volume = Math.max(0, Math.min(1, nextVol));
    try {
      localStorage.setItem(STORAGE_VOLUME_KEY, String(this.volume));
    } catch {
      // ignore
    }
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.65, this.ctx.currentTime, 0.05);
    }
  }

  /** Warm architectural ambient pad (D2, A2, E3, F#3 low-passed harmonic shimmer) */
  public startAmbientMusic() {
    if (!this.enabled || this.ambientRunning) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 1.2;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07; // slow 14s architectural breathing sweep
    lfoGain.gain.value = 130;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.ambientGain.gain.exponentialRampToValueAtTime(0.11, ctx.currentTime + 2.4);

    filter.connect(this.ambientGain);
    this.ambientGain.connect(this.masterGain);

    const freqs = [73.42, 110.0, 146.83, 220.0, 277.18]; // D major 9 subtle luxury chord
    this.ambientNodes = [lfo];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f + (idx - 2) * 0.14;
      oscGain.gain.value = idx === 0 ? 0.35 : 0.16;
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start();
      this.ambientNodes.push(osc);
    });

    this.ambientRunning = true;
  }

  public stopAmbientMusic() {
    if (!this.ambientRunning) return;
    if (this.ctx && this.ambientGain) {
      const now = this.ctx.currentTime;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setTargetAtTime(0.0001, now, 0.2);
      const nodesToStop = [...this.ambientNodes];
      setTimeout(() => {
        nodesToStop.forEach((n) => {
          try {
            n.stop();
            n.disconnect();
          } catch {
            // ignore
          }
        });
      }, 600);
    }
    this.ambientNodes = [];
    this.ambientRunning = false;
  }

  /** Soft cinematic intro swell with golden shimmer */
  public playIntroSwell() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(180, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 2.6);
    filter.frequency.exponentialRampToValueAtTime(420, now + 5.2);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 1.8);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 5.6);

    filter.connect(gain);
    gain.connect(this.masterGain);

    [146.83, 220.0, 293.66, 369.99, 440.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + 5.8);
    });
  }

  /** Subtle tactile mechanical button click */
  public playClick() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.045);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  /** Gossamer crystalline hover whisper (throttled) */
  public playHover() {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < 95) return;
    this.lastHoverAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(1240, now + 0.06);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /** Smooth architectural navigation transition whoosh + fifth harmonic */
  public playNavigate() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    [329.63, 493.88].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.04);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.04);
      gain.gain.linearRampToValueAtTime(0.09, now + idx * 0.04 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.04 + 0.36);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.38);
    });
  }

  /** Soft two-note champagne glass notification bell */
  public playNotification() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    [659.25, 987.77].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.0001, now + i * 0.09);
      gain.gain.linearRampToValueAtTime(0.11, now + i * 0.09 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.45);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.48);
    });
  }

  /** Premium confirmation triad interaction sound */
  public playInteraction() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    [440, 554.37, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.035);
      gain.gain.setValueAtTime(0.0001, now + i * 0.035);
      gain.gain.linearRampToValueAtTime(0.07, now + i * 0.035 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.035 + 0.38);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + i * 0.035);
      osc.stop(now + i * 0.035 + 0.4);
    });
  }

  /** Rich champagne-gold booking confirmation arpeggio */
  public playBookingConfirm() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);
      gain.gain.setValueAtTime(0.0001, now + i * 0.075);
      gain.gain.linearRampToValueAtTime(0.11, now + i * 0.075 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.075 + 0.65);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.7);
    });
  }
}

export const soundEngine = new AureliaSoundEngine();
