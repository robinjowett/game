// Tiny procedural audio: no assets, just an oscillator vocabulary.
// Created lazily on the first user gesture (browser autoplay rules).

export class Audio {
  constructor() {
    this.ctx = null;
  }

  ensure() {
    if (!this.ctx && typeof window !== 'undefined' && window.AudioContext) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
      this.startDrone();
    }
    if (this.ctx?.state === 'suspended') this.ctx.resume();
  }

  startDrone() {
    const { ctx, master } = this;
    const gain = ctx.createGain();
    gain.gain.value = 0.045;
    gain.connect(master);
    for (const [freq, detune] of [[55, 0], [110, 4], [165, -3]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = detune;
      osc.connect(gain);
      osc.start();
    }
  }

  blip(freq, dur, type = 'sine', vol = 0.25, slide = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  chord(freqs, dur, vol = 0.16) {
    for (const f of freqs) this.blip(f, dur, 'sine', vol);
  }

  // One sound per simulation event.
  onEvent(type) {
    switch (type) {
      case 'jump': this.blip(300, 0.12, 'square', 0.06, 140); break;
      case 'fray': this.blip(160, 0.4, 'sawtooth', 0.2, -90); break;
      case 'snap': this.chord([110, 165, 220], 1.2, 0.2); break;
      case 'eclipse-on': this.blip(520, 0.9, 'sine', 0.18, -300); break;
      case 'eclipse-off':
      case 'eclipse-fail': this.blip(220, 0.5, 'sine', 0.14, 260); break;
      case 'raise': this.chord([98, 147, 196], 1.4, 0.18); break;
      case 'slow': this.blip(880, 0.8, 'sine', 0.12, -660); break;
      case 'calm': this.blip(660, 0.9, 'sine', 0.1, -220); break;
      case 'lever': this.blip(240, 0.18, 'square', 0.12, -60); break;
      case 'gate': this.chord([131, 196, 262], 1.0, 0.16); break;
      case 'douse': this.blip(420, 0.6, 'triangle', 0.16, -260); break;
      case 'gust-warn': this.blip(95, 0.7, 'sawtooth', 0.05, 30); break;
      case 'choice': this.blip(392, 0.25, 'triangle', 0.14); break;
      case 'finale': this.chord([262, 330, 392, 523], 2.2, 0.14); break;
      case 'chapter-complete': this.chord([196, 262, 330], 1.6, 0.16); break;
      case 'ending': this.chord([131, 196, 262, 392, 523], 3.5, 0.18); break;
      default: break;
    }
  }
}
