// Procedural WebAudio: engine hum, scan chime, storm alarm, wreck boom.
// Every call is guarded; the whole module is a no-op if audio is absent.

export class Audio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engine = null;
    this.engineGain = null;
  }

  // Lazily creates the audio graph (first user gesture in a browser).
  ensure() {
    if (this.ctx || this.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineGain.connect(this.ctx.destination);
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 52;
      const sub = this.ctx.createOscillator();
      sub.type = 'triangle';
      sub.frequency.value = 26;
      osc.connect(this.engineGain);
      sub.connect(this.engineGain);
      osc.start();
      sub.start();
      this.engine = { osc, sub };
    } catch (err) {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted && this.engineGain) {
      try { this.engineGain.gain.value = 0; } catch (err) { /* ignore */ }
    }
    return this.muted;
  }

  // Engine hum follows throttle (0..1), brighter when boosting.
  setEngine(level, boost) {
    if (!this.ctx || this.muted) return;
    try {
      const target = level * (boost ? 0.05 : 0.028);
      this.engineGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
      if (this.engine) {
        this.engine.osc.frequency.setTargetAtTime(46 + level * 60 + (boost ? 30 : 0), this.ctx.currentTime, 0.1);
      }
    } catch (err) { /* ignore */ }
  }

  ping(freq, dur = 0.18, vol = 0.12, type = 'sine') {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch (err) { /* ignore */ }
  }

  scanTick() { this.ping(880, 0.05, 0.03, 'square'); }

  scanDone() {
    this.ping(660, 0.14, 0.1);
    setTimeout(() => this.ping(990, 0.22, 0.1), 90);
    setTimeout(() => this.ping(1320, 0.3, 0.08), 190);
  }

  stormWarn() {
    this.ping(320, 0.3, 0.09, 'sawtooth');
    setTimeout(() => this.ping(260, 0.35, 0.09, 'sawtooth'), 220);
  }

  boom() { this.ping(70, 0.4, 0.16, 'triangle'); }

  jump() {
    this.ping(240, 0.5, 0.1, 'sawtooth');
    setTimeout(() => this.ping(1200, 0.4, 0.07), 160);
  }
}
