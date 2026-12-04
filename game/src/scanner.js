// Scan progress: acquire the nearest surveyable site, fill while E is held,
// bleed when released, complete at 100%. Beacons glow but never need scanning.

import { SHIP, SCAN } from './config.js';

export class Scanner {
  constructor() {
    this.targetId = null;
    this.progress = 0;
    this.tickClock = 0;
  }

  /** The site currently being scanned, or null. */
  target(sites) {
    if (this.targetId === null) return null;
    return sites.find((s) => s.id === this.targetId) ?? null;
  }

  /** Nearest unsurveyed, non-beacon site within beam reach of the ship. */
  acquire(ship, sites) {
    const reach = SHIP.scanRadius + SHIP.radius;
    let best = null;
    let bestD = Infinity;
    for (const s of sites) {
      if (s.surveyed || s.kind === 'beacon') continue;
      const d = Math.hypot(s.x - ship.x, s.y - ship.y);
      if (d <= reach && d < bestD) {
        best = s;
        bestD = d;
      }
    }
    return best;
  }

  /**
   * Advance the scan one step. Returns the site object the frame its scan
   * completes (caller awards credit and flips surveyed), else null.
   */
  step(dt, ship, sites, holding) {
    const want = this.acquire(ship, sites);
    const wantId = want ? want.id : null;

    // Switching targets resets progress — you re-aim the beam from zero.
    if (wantId !== this.targetId) {
      this.targetId = wantId;
      this.progress = 0;
      this.tickClock = 0;
    }

    if (this.targetId === null) return null;

    if (holding) {
      this.progress = Math.min(1, this.progress + dt / SHIP.scanTimeSec);
      if (this.progress >= 1) {
        const done = this.target(sites);
        this.targetId = null;
        this.progress = 0;
        return done;
      }
    } else {
      this.progress = Math.max(0, this.progress - SCAN.bleedRate * dt);
      if (this.progress === 0 && wantId === null) this.targetId = null;
    }
    return null;
  }

  /** True on the frames a scan tick should beep. */
  shouldTick(holding) {
    return holding && this.targetId !== null;
  }

  /** Frame-accurate tick gate: true at most once per SCAN.tickEvery. */
  takeTick(dt, holding) {
    if (!this.shouldTick(holding)) {
      this.tickClock = 0;
      return false;
    }
    this.tickClock += dt;
    if (this.tickClock >= SCAN.tickEvery) {
      this.tickClock -= SCAN.tickEvery;
      return true;
    }
    return false;
  }
}
