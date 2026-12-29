import type { AudioStemTargets } from './engine';
import type { BiomeId, GameEventType } from './types';

/**
 * Low-storage procedural Web Audio engine matching the Android Opus 3-stem +
 * SoundPool dynamic playback-rate modulation specification:
 * - Stem 0 (Base Bed): Gentle rhythmic acoustic/storybook loop + biome tone
 * - Stem 1 (Action Overlay): Energetic percussion activated during Turbo Dash / high-speed Toy Car
 * - Stem 2 (Perception Overlay): Ethereal harmonic synth unmuted during Mara's Cool Shades Vision
 */
export class GameAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private masterGain: GainNode | null = null;
  private stem0Gain: GainNode | null = null;
  private stem1Gain: GainNode | null = null;
  private stem2Gain: GainNode | null = null;
  private stemInterval: number | null = null;
  private stepIndex = 0;
  private currentBiome: BiomeId = 'LIVING_ROOM';
  private stemTargets: AudioStemTargets = {
    baseBed: 0,
    actionOverlay: 0,
    perceptionOverlay: 0,
  };

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.05);
    }
  }

  public setBiome(biome: BiomeId): void {
    this.currentBiome = biome;
  }

  public updateStems(targets: AudioStemTargets): void {
    this.stemTargets = targets;
    if (!this.ctx || !this.stem0Gain || !this.stem1Gain || !this.stem2Gain) return;
    const now = this.ctx.currentTime;
    this.stem0Gain.gain.setTargetAtTime(targets.baseBed * 0.09, now, 0.16);
    this.stem1Gain.gain.setTargetAtTime(targets.actionOverlay * 0.11, now, 0.09);
    this.stem2Gain.gain.setTargetAtTime(targets.perceptionOverlay * 0.1, now, 0.12);
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.85;
        this.masterGain.connect(this.ctx.destination);

        this.stem0Gain = this.ctx.createGain();
        this.stem1Gain = this.ctx.createGain();
        this.stem2Gain = this.ctx.createGain();
        this.stem0Gain.gain.value = 0;
        this.stem1Gain.gain.value = 0;
        this.stem2Gain.gain.value = 0;
        this.stem0Gain.connect(this.masterGain);
        this.stem1Gain.connect(this.masterGain);
        this.stem2Gain.connect(this.masterGain);

        this.startStemSequencer();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public dispose(): void {
    if (this.stemInterval !== null) {
      window.clearInterval(this.stemInterval);
      this.stemInterval = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  private startStemSequencer(): void {
    if (this.stemInterval !== null) return;
    // Synchronized 16-step bar loop (approx 115 BPM) driving all 3 musical stems in lockstep
    const stepMs = 260;
    const arcosScale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33]; // Warm Minho D-major folk pentatonic
    const brightScale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25]; // Joyful C-major pentatonic
    const pattern = [0, 2, 3, 2, 4, 3, 5, 3, 0, 3, 4, 2, 1, 2, 3, 0];

    this.stemInterval = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
      if (this.stemTargets.baseBed <= 0.01) return;

      const now = this.ctx.currentTime;
      const step = this.stepIndex % 16;
      this.stepIndex++;
      const scale = this.currentBiome === 'ARCOS_DE_VALDEVEZ' ? arcosScale : brightScale;

      // Stem 0: Base Bed acoustic pluck on alternating steps
      if (step % 2 === 0 && this.stem0Gain) {
        const note = scale[pattern[step] % scale.length];
        this.stemNote(this.stem0Gain, 'triangle', note, now, 0.22, 0.7);
      }

      // Stem 1: Action Overlay percussion pulse (Turbo Dash / High-Speed Toy Car)
      if (this.stemTargets.actionOverlay > 0.05 && this.stem1Gain) {
        const percFreq = step % 4 === 0 ? 110 : 195;
        this.stemNote(this.stem1Gain, 'sawtooth', percFreq, now, 0.09, 0.65);
      }

      // Stem 2: Perception Overlay ethereal harmonics (Mara Cool Shades Vision)
      if (step % 4 === 0 && this.stemTargets.perceptionOverlay > 0.05 && this.stem2Gain) {
        const base = scale[pattern[step] % scale.length] * 2;
        this.stemNote(this.stem2Gain, 'sine', base, now, 0.45, 0.6);
        this.stemNote(this.stem2Gain, 'sine', base * 1.5, now + 0.04, 0.42, 0.4);
      }
    }, stepMs);
  }

  private stemNote(
    dest: GainNode,
    wave: OscillatorType,
    freq: number,
    startTime: number,
    duration: number,
    peak: number,
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startTime);
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(peak, startTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(g);
    g.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  /** Plays a modulated SFX clip with clamped [0.5, 2.0] playback-rate variance matching Android SoundEffectPlayer */
  public play(type: GameEventType, baseRate = 1.0, variance = 0.08): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const rate = Math.max(0.5, Math.min(2.0, baseRate + (Math.random() * 2 - 1) * variance));

    switch (type) {
      case 'jump':
        this.tone('triangle', 260 * rate, 580 * rate, now, 0.14, 0.16);
        break;
      case 'land':
        this.tone('sine', 135 * rate, 72, now, 0.08, 0.11);
        break;
      case 'dash':
        this.tone('sawtooth', 520 * rate, 180, now, 0.22, 0.11);
        this.tone('triangle', 320 * rate, 780, now + 0.02, 0.16, 0.1);
        break;
      case 'stomp':
        this.tone('square', 420 * rate, 120, now, 0.16, 0.09);
        break;
      case 'stomp_impact':
        this.tone('sine', 140, 42, now, 0.24, 0.24);
        this.tone('triangle', 220, 75, now, 0.18, 0.16);
        break;
      case 'shades_on':
        this.tone('sine', 440, 660, now, 0.12, 0.12);
        this.tone('sine', 660, 880, now + 0.07, 0.18, 0.11);
        break;
      case 'shades_off':
        this.tone('sine', 660, 390, now, 0.14, 0.1);
        break;
      case 'pickup_part':
        this.tone('triangle', 587.33 * rate, 880 * rate, now, 0.11, 0.15);
        this.tone('sine', 880 * rate, 1174.66 * rate, now + 0.06, 0.14, 0.13);
        break;
      case 'pickup_mask':
        this.tone('triangle', 523.25, 523.25, now, 0.1, 0.16);
        this.tone('triangle', 659.25, 659.25, now + 0.09, 0.1, 0.16);
        this.tone('triangle', 783.99, 783.99, now + 0.18, 0.12, 0.17);
        this.tone('sine', 1046.5, 1046.5, now + 0.28, 0.28, 0.18);
        break;
      case 'swap':
        this.tone('sine', 360 * rate, 540 * rate, now, 0.1, 0.11);
        break;
      case 'crawl':
        this.tone('sine', 240 * rate, 190 * rate, now, 0.08, 0.08);
        break;
      case 'car_enter':
        this.tone('square', 440, 440, now, 0.07, 0.09);
        this.tone('square', 554.37, 554.37, now + 0.1, 0.09, 0.09);
        break;
      case 'car_exit':
        this.tone('triangle', 320, 220, now, 0.09, 0.09);
        break;
      case 'boost':
        this.tone('sawtooth', 340 * rate, 960 * rate, now, 0.2, 0.1);
        break;
      case 'respawn':
        this.tone('sine', 300, 480, now, 0.16, 0.1);
        break;
      case 'biome_clear':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
          this.tone('triangle', freq, freq, now + i * 0.09, 0.22, 0.16);
        });
        break;
    }
  }

  private tone(
    wave: OscillatorType,
    startFreq: number,
    endFreq: number,
    startTime: number,
    duration: number,
    volume: number,
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(startFreq, startTime);
    if (startFreq !== endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
}
