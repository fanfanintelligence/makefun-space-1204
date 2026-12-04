// Smooth-follow camera with decaying shake and screen/world transforms.

import { VIEW } from './config.js';

export class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.shake = 0;
    this.t = 0;
    this.offX = 0;
    this.offY = 0;
  }

  snapTo(x, y) {
    this.x = x;
    this.y = y;
  }

  addShake(mag) {
    this.shake = Math.min(26, Math.max(this.shake, mag));
  }

  follow(target, dt) {
    this.t += dt;
    const k = 1 - Math.exp(-5.5 * dt);
    this.x += (target.x - this.x) * k;
    this.y += (target.y - this.y) * k;
    this.shake *= Math.exp(-4 * dt);
    if (this.shake < 0.05) this.shake = 0;
    // Deterministic pseudo-random shake offsets (no Math.random).
    this.offX = this.shake * Math.sin(this.t * 61.3) * Math.sin(this.t * 17.1);
    this.offY = this.shake * Math.cos(this.t * 53.7) * Math.sin(this.t * 23.9);
  }

  worldToScreen(x, y) {
    return {
      x: x - this.x + VIEW.w / 2 + this.offX,
      y: y - this.y + VIEW.h / 2 + this.offY,
    };
  }

  screenToWorld(sx, sy) {
    return {
      x: sx + this.x - VIEW.w / 2 - this.offX,
      y: sy + this.y - VIEW.h / 2 - this.offY,
    };
  }
}
