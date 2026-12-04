// Drifting hazard field: ion storms (large translucent ellipses that shove
// and scathe) and wreck debris (small hull-punching silhouettes). Seeded from
// the sector Rng, so a given seed always reproduces the same traffic pattern.

import { WORLD, HAZARDS, SHIP } from './config.js';

export class Hazards {
  constructor(rng) {
    this.items = [];
    this.time = 0;
    this.warnQueue = [];

    for (let i = 0; i < HAZARDS.storms; i++) {
      let x = rng.range(200, WORLD.w - 200);
      const y = rng.range(150, WORLD.h - 150);
      // Keep the spawn lane (left edge) clear of storms for the first stormPad px.
      if (x < HAZARDS.stormPad + 200) x += HAZARDS.stormPad + 200;
      this.items.push({
        kind: 'storm',
        x, y,
        vx: rng.range(-1, 1) * HAZARDS.drift,
        vy: rng.range(-0.6, 0.6) * HAZARDS.drift,
        r: rng.range(70, 160),
        aspect: rng.range(0.55, 0.85),
        rot: rng.range(0, Math.PI * 2),
        spin: rng.range(-0.25, 0.25),
        warned: false,
      });
    }

    for (let i = 0; i < HAZARDS.wrecks; i++) {
      this.items.push({
        kind: 'wreck',
        x: rng.range(120, WORLD.w - 120),
        y: rng.range(120, WORLD.h - 120),
        vx: rng.range(-1, 1) * HAZARDS.drift * 0.6,
        vy: rng.range(-1, 1) * HAZARDS.drift * 0.6,
        r: rng.range(8, 18),
        rot: rng.range(0, Math.PI * 2),
        spin: rng.range(-1.4, 1.4),
      });
    }
  }

  /** Drift everything; storms wrap the world, wrecks bounce off its edges. */
  step(dt) {
    this.time += dt;
    for (const h of this.items) {
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.rot += h.spin * dt;
      if (h.kind === 'storm') {
        if (h.x < -h.r) h.x = WORLD.w + h.r;
        if (h.x > WORLD.w + h.r) h.x = -h.r;
        if (h.y < -h.r) h.y = WORLD.h + h.r;
        if (h.y > WORLD.h + h.r) h.y = -h.r;
      } else {
        if (h.x < h.r || h.x > WORLD.w - h.r) { h.vx = -h.vx; h.x = Math.max(h.r, Math.min(WORLD.w - h.r, h.x)); }
        if (h.y < h.r || h.y > WORLD.h - h.r) { h.vy = -h.vy; h.y = Math.max(h.r, Math.min(WORLD.h - h.r, h.y)); }
      }
    }
  }

  /**
   * Ship collisions. Returns hit records {kind, damage, knockX, knockY}.
   * Storm knockback points from the storm centre toward the ship, so being
   * caught means being flung, and flung toward whatever else drifts nearby.
   */
  collisions(ship) {
    const hits = [];
    for (const h of this.items) {
      const dx = ship.x - h.x;
      const dy = ship.y - h.y;
      const d = Math.hypot(dx, dy);
      const reach = h.kind === 'storm' ? h.r : h.r + SHIP.radius + HAZARDS.wreckReach;
      if (d <= reach) {
        const len = Math.max(1, d);
        hits.push({
          kind: h.kind,
          damage: h.kind === 'storm' ? HAZARDS.contactDamage : HAZARDS.contactDamage * 1.6,
          knockX: (dx / len) * HAZARDS.knockback,
          knockY: (dy / len) * HAZARDS.knockback,
        });
      }
    }
    return hits;
  }

  /** Storms entering warning range of a point (used for HUD sirens). */
  nearStorm(pos, lead) {
    for (const h of this.items) {
      if (h.kind !== 'storm') continue;
      const closing = -( ((pos.x - h.x) * h.vx + (pos.y - h.y) * h.vy) / Math.max(1, Math.hypot(h.vx, h.vy)) );
      const d = Math.hypot(pos.x - h.x, pos.y - h.y) - h.r;
      if (d > 0 && d < closing * lead * HAZARDS.drift + 120) return h;
    }
    return null;
  }
}
