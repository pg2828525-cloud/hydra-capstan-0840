(function (global) {
  "use strict";

  class AudioSystem {
    constructor() {
      this.ctx = null;
      this.muted = false;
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
    }

    toggleMute() {
      this.muted = !this.muted;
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
