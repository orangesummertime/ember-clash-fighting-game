// Ember Clash: synthesized sound effects (WebAudio, no audio files).
// Everything is generated at run time, so the game ships no media at all.
// The context is created only after a user gesture; headless runs stay silent.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch (err) {
      this.ctx = null;
    }
  }

  // A short burst of filtered noise plus an optional tone.
  burst({ duration = 0.08, freq = 800, type = 'square', gain = 0.12, slide = 0, noise = false }) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const out = this.ctx.createGain();
      out.gain.setValueAtTime(gain, t0);
      out.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
      out.connect(this.ctx.destination);
      if (noise) {
        const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.value = freq;
        src.connect(filt).connect(out);
        src.start(t0);
      } else {
        const osc = this.ctx.createOscillator();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + duration);
        osc.connect(out);
        osc.start(t0);
        osc.stop(t0 + duration);
      }
    } catch (err) {
      // Sound is garnish: never let it break the game.
    }
  }

  swing() { this.burst({ duration: 0.09, freq: 1400, slide: -900, gain: 0.07, noise: true }); }
  hit() { this.burst({ duration: 0.1, freq: 220, slide: -120, gain: 0.22 }); this.burst({ duration: 0.06, freq: 900, gain: 0.1, noise: true }); }
  heavyHit() { this.burst({ duration: 0.16, freq: 140, slide: -80, gain: 0.3 }); this.burst({ duration: 0.1, freq: 500, gain: 0.14, noise: true }); }
  block() { this.burst({ duration: 0.07, freq: 2400, type: 'triangle', gain: 0.1 }); }
  jump() { this.burst({ duration: 0.12, freq: 300, slide: 500, type: 'sine', gain: 0.06 }); }
  fireball() { this.burst({ duration: 0.28, freq: 700, slide: 1800, type: 'sawtooth', gain: 0.09 }); }
  ko() {
    this.burst({ duration: 0.5, freq: 520, type: 'sine', gain: 0.16 });
    setTimeout(() => this.burst({ duration: 0.5, freq: 780, type: 'sine', gain: 0.14 }), 140);
  }
  select() { this.burst({ duration: 0.06, freq: 880, type: 'sine', gain: 0.1 }); }
  round() { this.burst({ duration: 0.2, freq: 660, type: 'triangle', gain: 0.12 }); }
}
