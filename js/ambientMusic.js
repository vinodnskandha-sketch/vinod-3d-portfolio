/**
 * Pure Web Audio Ambient Spatial Synth Engine (Zero external requests, Local-First).
 * Plays a cool, chill futuristic studio chord pad + subtle pulse that ducks smoothly
 * whenever the voice narrator speaks.
 */

const CHORD_PROGRESSION = [
  [146.83, 220.0, 261.63, 329.63], // Dm9 warm open
  [174.61, 261.63, 329.63, 392.0], // Fmaj9
  [130.81, 196.0, 246.94, 293.66], // Cmaj9
  [196.0, 246.94, 293.66, 349.23]  // G6/9 suspended
];

export class AmbientMusicEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.filterNode = null;
    this.enabled = true;
    this.isPlaying = false;
    this.isDucked = false;
    this.stepIndex = 0;
    this.schedulerId = null;
  }

  initContext() {
    if (typeof window === 'undefined') return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!this.ctx) {
      this.ctx = new Ctx();
      this.filterNode = this.ctx.createBiquadFilter();
      this.filterNode.type = 'lowpass';
      this.filterNode.frequency.setValueAtTime(1150, this.ctx.currentTime);
      this.filterNode.Q.setValueAtTime(0.8, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

      this.filterNode.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  scheduleChordBar() {
    if (!this.ctx || !this.isPlaying || !this.enabled) return;
    const now = this.ctx.currentTime;
    const chord = CHORD_PROGRESSION[this.stepIndex % CHORD_PROGRESSION.length];
    this.stepIndex += 1;
    const barDuration = 3.8;

    chord.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      // Subtle detuned chorus warmth on upper voices
      osc.detune.setValueAtTime((idx - 1.5) * 4.5, now);

      const peak = idx === 0 ? 0.13 : 0.08;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(peak, now + 0.65);
      g.gain.exponentialRampToValueAtTime(peak * 0.72, now + barDuration - 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, now + barDuration + 0.15);

      osc.connect(g);
      g.connect(this.filterNode);
      osc.start(now);
      osc.stop(now + barDuration + 0.25);
    });

    // Soft rhythmic spatial shimmer note mid-bar
    const arpFreq = chord[2] * 2;
    const arpOsc = this.ctx.createOscillator();
    const arpGain = this.ctx.createGain();
    arpOsc.type = 'sine';
    arpOsc.frequency.setValueAtTime(arpFreq, now + 1.6);
    arpGain.gain.setValueAtTime(0.0001, now + 1.58);
    arpGain.gain.exponentialRampToValueAtTime(0.032, now + 1.72);
    arpGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
    arpOsc.connect(arpGain);
    arpGain.connect(this.filterNode);
    arpOsc.start(now + 1.58);
    arpOsc.stop(now + 3.25);
  }

  start() {
    if (!this.enabled) return;
    const ctx = this.initContext();
    if (!ctx) return;

    if (!this.isPlaying) {
      this.isPlaying = true;
      this.scheduleChordBar();
      this.schedulerId = setInterval(() => this.scheduleChordBar(), 3650);
    }
    this.updateVolume();
  }

  stop() {
    this.isPlaying = false;
    if (this.schedulerId) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.ctx && this.masterGain) {
      try {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.18);
      } catch {
        // ignore
      }
    }
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.enabled) {
      this.start();
    } else {
      this.stop();
    }
    return this.enabled;
  }

  setDuck(ducked) {
    this.isDucked = Boolean(ducked);
    this.updateVolume();
  }

  updateVolume() {
    if (!this.ctx || !this.masterGain) return;
    const target = !this.enabled || !this.isPlaying ? 0.0001 : this.isDucked ? 0.055 : 0.18;
    try {
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
    } catch {
      // ignore
    }
  }
}
