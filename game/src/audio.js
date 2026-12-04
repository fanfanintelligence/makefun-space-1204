// Minimal WebAudio layer. Everything is guarded: if there is no AudioContext
// (headless capture, blocked autoplay) or the player muted, each call is a
// silent no-op. The engine hum is a persistent oscillator whose gain/frequency
// track ship throttle; cues are short one-shots via ping().

export class Audio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.hum = null;
  }

  /** Lazily open the context (called on first user gesture or boot). */
  unlock() {
    if (this.ctx) return;
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      osc.type = 'sawtooth';
      osc.frequency.value = 55;
      osc.connect(gain);
      gain.connect(this.master);
      osc.start();
      this.hum = { osc, gain };
    } catch {
      this.ctx = null;
    }
  }

  /** Continuous engine tone: throttle drives volume, boost bends pitch up. */
  engine(throttle, boost) {
    if (!this.ctx || !this.hum || this.muted) return;
    const t = this.ctx.currentTime;
    const vol = this.muted ? 0 : throttle * (boost ? 0.05 : 0.03);
    const freq = 55 + throttle * (boost ? 85 : 40);
    this.hum.gain.gain.setTargetAtTime(vol, t, 0.06);
    this.hum.osc.frequency.setTargetAtTime(freq, t, 0.09);
  }

  /** Short tone: freq Hz for dur seconds at vol, waveform type. */
  ping(freq = 880, dur = 0.08, vol = 0.15, type = 'sine') {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  scanTick() { this.ping(660, 0.04, 0.05, 'triangle'); }
  scanDone() { this.ping(880, 0.12, 0.18); this.ping(1320, 0.25, 0.14); }
  stormWarn() { this.ping(140, 0.35, 0.12, 'sawtooth'); }
  boom() { this.ping(90, 0.4, 0.25, 'square'); }
  refuelPing() { this.ping(520, 0.1, 0.08, 'triangle'); }
  jump() { this.ping(220, 0.5, 0.2, 'triangle'); this.ping(440, 0.6, 0.15, 'sine'); }

  /** Hard-mute switch: silences hum and cues but keeps the graph alive. */
  toggleMute() {
    this.muted = !this.muted;
    if (this.hum) this.hum.gain.gain.value = 0;
    return this.muted;
  }
}
