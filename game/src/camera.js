// Follow camera with exponential smoothing and deterministic shake.
// Screen mapping is viewport-centred: the followed point sits dead centre.

import { VIEW, WORLD } from './config.js';

const FOLLOW_TAU = 0.14;   // smoothing time constant, seconds
const SHAKE_DECAY = 3.2;   // shake amplitude decay rate
const SHAKE_MAX = 26;
const FREQ_X = 37.0;       // irrational-ish frequencies so x/y never re-phase
const FREQ_Y = 53.0;

export class Camera {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
    this.shake = 0;
    this.t = 0;
  }

  /** Teleport to a world point and settle any shake. */
  snapTo(x, y) {
    this.x = x;
    this.y = y;
    this.shake = 0;
  }

  addShake(mag) {
    this.shake = Math.min(SHAKE_MAX, this.shake + Math.abs(mag));
  }

  /** Distance from a world point to the view centre — used for off-screen cues. */
  distToCentre(x, y) {
    return Math.hypot(x - this.x, y - this.y);
  }

  /** Ease toward target; time advances the sine phase used by shake. */
  follow(target, dt) {
    const k = 1 - Math.exp(-dt / FOLLOW_TAU);
    this.x += (target.x - this.x) * k;
    this.y += (target.y - this.y) * k;
    const halfW = VIEW.w / 2;
    const halfH = VIEW.h / 2;
    this.x = Math.max(halfW, Math.min(WORLD.w - halfW, this.x));
    this.y = Math.max(halfH, Math.min(WORLD.h - halfH, this.y));
    this.shake = Math.max(0, this.shake - this.shake * SHAKE_DECAY * dt);
    this.t += dt;
  }

  /** Current deterministic shake offset (sin-based: same time, same offset). */
  offset() {
    const s = this.shake;
    return {
      x: Math.sin(this.t * FREQ_X * Math.PI * 2) * s,
      y: Math.cos(this.t * FREQ_Y * Math.PI * 2) * s * 0.6,
    };
  }

  worldToScreen(x, y) {
    const o = this.offset();
    return {
      x: x - this.x + VIEW.w / 2 + o.x,
      y: y - this.y + VIEW.h / 2 + o.y,
    };
  }

  screenToWorld(sx, sy) {
    const o = this.offset();
    return {
      x: sx + this.x - VIEW.w / 2 - o.x,
      y: sy + this.y - VIEW.h / 2 - o.y,
    };
  }
}
