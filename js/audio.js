export class AudioManager {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.musicGain = null;
    this.musicOscs = [];
    this.musicPlaying = false;
  }

  _ensureContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    return this.ctx;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) {
      this.stopMusic();
    } else {
      this.startMusic();
    }
  }

  startMusic() {
    if (!this.enabled || this.musicPlaying) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    this.musicGain = ctx.createGain();
    this.musicGain.gain.setValueAtTime(0.035, ctx.currentTime);
    this.musicGain.connect(ctx.destination);

    // Subtle underground cobalt ambient drone (A1 + E2 + B2)
    const freqs = [55, 82.41, 123.47];
    this.musicOscs = freqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(f, ctx.currentTime);
      osc.connect(this.musicGain);
      osc.start();
      return osc;
    });

    this.musicPlaying = true;
  }

  stopMusic() {
    if (!this.musicPlaying) return;
    for (const osc of this.musicOscs) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // ignore already stopped
      }
    }
    this.musicOscs = [];
    if (this.musicGain) {
      this.musicGain.disconnect();
      this.musicGain = null;
    }
    this.musicPlaying = false;
  }

  _playTone(freq, endFreq, duration, type = "sine", volume = 0.08, delay = 0) {
    if (!this.enabled) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }

    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration);
  }

  playClick() {
    this._playTone(520, 780, 0.07, "sine", 0.08);
  }

  playLaserLock() {
    this._playTone(320, 880, 0.18, "triangle", 0.09);
    this._playTone(640, 1120, 0.16, "sine", 0.06, 0.05);
  }

  playCollision() {
    this._playTone(180, 55, 0.22, "sawtooth", 0.1);
  }

  playVictory() {
    this._playTone(523.25, 523.25, 0.12, "triangle", 0.09, 0);
    this._playTone(659.25, 659.25, 0.12, "triangle", 0.09, 0.1);
    this._playTone(783.99, 783.99, 0.16, "triangle", 0.09, 0.2);
    this._playTone(1046.5, 1046.5, 0.28, "sine", 0.1, 0.32);
  }

  playFailure() {
    this._playTone(340, 190, 0.18, "sawtooth", 0.08, 0);
    this._playTone(190, 95, 0.28, "sawtooth", 0.08, 0.16);
  }
}
