// Hold-to-scan survey instrument.

import { SHIP, SCAN } from './config.js';

export class Scanner {
  constructor() {
    this.targetId = null;
    this.progress = 0;
  }

  // Nearest unsurveyed site within scanRadius + its own radius becomes the
  // target. Switching targets resets progress; releasing the key bleeds
  // progress off gradually instead of snapping to zero.
  // Returns the completed site when a scan finishes this step, else null.
  step(dt, ship, sites, holding) {
    let best = null;
    let bestD = Infinity;
    for (const s of sites) {
      if (s.surveyed || s.kind === 'beacon') continue;
      const d = Math.hypot(s.x - ship.x, s.y - ship.y) - s.radius;
      if (d <= SHIP.scanRadius && d < bestD) { bestD = d; best = s; }
    }

    if ((best && best.id !== this.targetId) || (!best && this.targetId !== null)) {
      this.targetId = best ? best.id : null;
      this.progress = 0;
    }

    const active = holding && best && this.targetId === best.id;
    if (active) {
      this.progress = Math.min(1, this.progress + dt / SHIP.scanTimeSec);
    } else if (this.progress > 0) {
      this.progress = Math.max(0, this.progress - SCAN.bleedRate * dt);
      if (this.progress === 0) this.targetId = null;
    }

    if (active && this.progress >= 1) {
      const done = best;
      this.targetId = null;
      this.progress = 0;
      return done;
    }
    return null;
  }

  target(sites) {
    if (this.targetId === null) return null;
    return sites.find((s) => s.id === this.targetId) || null;
  }
}
