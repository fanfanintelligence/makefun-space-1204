// Flare storms (telegraphed warning band, then a damaging sweep) and
// drifting asteroid shoals with ship contact damage.

import { WORLD, HAZARDS, SHIP } from './config.js';

export class Hazards {
  constructor(rng) {
    this.rng = rng;
    this.storm = null;
    this.nextStormAt = rng.range(HAZARDS.flareEverySec[0], HAZARDS.flareEverySec[1]) * 0.6;
    this.events = [];   // {type:'warn'|'sweep'|'end'} for audio/hooks
  }

  // Whether the band currently threatens a point: inside the band now, or
  // its leading edge will reach the point within `lookahead` seconds.
  threatAt(x, y, lookahead = 1.5) {
    const st = this.storm;
    if (!st || st.phase === 'end') return false;
    const c = st.vertical ? x : y;
    if (Math.abs(c - st.pos) < st.width / 2) return true;
    const front = st.pos + st.dir * (st.width / 2);
    const t = (c - front) / (st.dir * st.speed);
    return t > 0 && t < lookahead + 0.15;
  }

  step(dt, time, ship, sites) {
    // --- flare storm lifecycle ---
    if (!this.storm && time >= this.nextStormAt) {
      const vertical = this.rng.chance(0.5);
      const extent = vertical ? WORLD.w : WORLD.h;
      const dir = this.rng.sign();
      this.storm = {
        phase: 'warn',
        vertical,
        width: this.rng.range(...HAZARDS.flareBandWidth),
        pos: vertical
          ? (dir > 0 ? -this.rng.range(200, 700) : extent + this.rng.range(200, 700))
          : (dir > 0 ? -this.rng.range(200, 700) : extent + this.rng.range(200, 700)),
        dir,
        speed: HAZARDS.flareSweepSpeed,
        warnUntil: time + HAZARDS.flareWarnSec,
      };
      this.events.push({ type: 'warn' });
    }

    const st = this.storm;
    if (st) {
      if (st.phase === 'warn' && time >= st.warnUntil) {
        st.phase = 'sweep';
        this.events.push({ type: 'sweep' });
      }
      if (st.phase === 'sweep') {
        st.pos += st.dir * st.speed * dt;
        const c = st.vertical ? ship.x : ship.y;
        if (Math.abs(c - st.pos) < st.width / 2) {
          // Continuous band burn (bypasses per-hit i-frames via direct hull loss).
          ship.hull = Math.max(0, ship.hull - HAZARDS.flareDamagePerSec * dt);
          ship.hitFlash = Math.max(ship.hitFlash, 0.15);
        }
        const extent = st.vertical ? WORLD.w : WORLD.h;
        if (st.pos < -900 || st.pos > extent + 900) {
          this.storm = null;
          this.nextStormAt = time + this.rng.range(...HAZARDS.flareEverySec);
          this.events.push({ type: 'end' });
        }
      }
    }

    // --- asteroid shoal drift + contact ---
    let hit = false;
    for (const site of sites) {
      if (site.kind !== 'shoal') continue;
      for (const rock of site.rocks) {
        rock.a += rock.angular * dt;
        rock.x = site.x + Math.cos(rock.a) * rock.orbit;
        rock.y = site.y + Math.sin(rock.a) * rock.orbit;
        const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
        if (d < rock.r + SHIP.radius) {
          // Push the ship out of the rock and take a hit.
          const nx = (ship.x - rock.x) / (d || 1);
          const ny = (ship.y - rock.y) / (d || 1);
          const push = rock.r + SHIP.radius - d;
          ship.x += nx * push;
          ship.y += ny * push;
          ship.vx += nx * 90;
          ship.vy += ny * 90;
          if (ship.damage(HAZARDS.rockDamage)) hit = true;
        }
      }
    }
    return { hit };
  }

  drainEvents() {
    const ev = this.events;
    this.events = [];
    return ev;
  }
}
