(function (global) {
  "use strict";

  class AudioSystem {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.ambienceGain = null;
      this.ambienceStarted = false;
    }

    unlock() {
      if (this.muted) return;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      if (this.ctx && !this.ambienceStarted) {
        this.startAmbience();
      }
    }

    startAmbience() {
      if (!this.ctx || this.ambienceStarted) return;
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.02 * white) / 1.02;
        last = data[i];
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 340;

      const gain = this.ctx.createGain();
      gain.gain.value = this.muted ? 0 : 0.045;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
      this.ambienceGain = gain;
      this.ambienceStarted = true;
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.ambienceGain && this.ctx) {
        this.ambienceGain.gain.setTargetAtTime(this.muted ? 0 : 0.045, this.ctx.currentTime, 0.08);
      }
      return this.muted;
    }

    tone(freq, dur, type = "sine", gainVal = 0.06, slideTo = null) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      }
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    }

    playCrank() {
      this.tone(180, 0.14, "triangle", 0.08, 280);
      setTimeout(() => this.tone(240, 0.16, "sawtooth", 0.05, 140), 70);
    }

    playRatchetClick(notchIndex = 0) {
      const pitch = 290 + notchIndex * 28;
      this.tone(pitch, 0.045, "square", 0.045, pitch * 0.72);
    }

    playChainSlide() {
      this.tone(620 + Math.random() * 180, 0.035, "triangle", 0.02, 480);
    }

    playCollision(intensity = 0.6) {
      const g = Math.min(0.11, 0.03 + intensity * 0.07);
      this.tone(110, 0.12, "triangle", g, 42);
    }

    playStep(sneak) {
      this.tone(sneak ? 90 : 120, 0.04, "sine", sneak ? 0.015 : 0.028, 55);
    }

    playAlert() {
      this.tone(420, 0.18, "sawtooth", 0.07, 680);
    }

    playCaught() {
      this.tone(240, 0.35, "sawtooth", 0.1, 72);
    }

    playWin() {
      this.tone(440, 0.16, "triangle", 0.07, 440);
      setTimeout(() => this.tone(554, 0.16, "triangle", 0.07, 554), 100);
      setTimeout(() => this.tone(659, 0.28, "triangle", 0.08, 659), 200);
    }
  }

  global.HCAudio = new AudioSystem();
})(window);
