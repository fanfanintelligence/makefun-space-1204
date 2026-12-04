// hazards.js — flare storms and asteroid drift: the reason a route through a
// sector is a decision. Flares sweep a band of the map after a visible warning.

import { HAZARDS, PALETTE } from './config.js';

export function createHazards(rng) {
  return {
    nextFlareAt: rng.range(HAZARDS.flareEverySecMin, HAZARDS.flareEverySecMax),
    flare: null,        // { phase: 'warn'|'sweep', t, band, width, side }
    time: 0,
    shake: 0,
  };
}

function bandFor(rng, world) {
  const vertical = rng.chance(0.5);
  return {
    vertical,
    pos: rng.range(0.15, 0.85) * (vertical ? world.width : world.height),
    width: rng.range(420, 760),
  };
}

// stepHazards advances flares and cluster drift. Returns events:
// { kind:'flare-warn' } when a storm telegraphs, { kind:'flare-sweep' } at
// peak, { kind:'rock-hit', site } on an asteroid collision.
export function stepHazards(hazards, dt, world, sector, ship, rng) {
  const events = [];
  hazards.time += dt;
  hazards.shake = Math.max(0, hazards.shake - dt * 3);

  for (const site of sector.sites) {
    if (site.type !== 'asteroids') continue;
    site.x += site.vx * dt;
    site.y += site.vy * dt;
    if (site.x < 160 || site.x > world.width - 160) site.vx *= -1;
    if (site.y < 160 || site.y > world.height - 160) site.vy *= -1;
    for (const rock of site.rocks) {
      const rx = site.x + rock.ox;
      const ry = site.y + rock.oy;
      const d = Math.hypot(rx - ship.x, ry - ship.y);
      if (d < rock.size + 18) {
        const hit = Math.hypot(ship.vx, ship.vy) > 90;
        if (hit) {
          events.push({ kind: 'rock-hit', site });
          ship.vx *= -0.55;
          ship.vy *= -0.55;
          hazards.shake = 1;
          break;
        }
      }
    }
  }

  if (!hazards.flare && hazards.time >= hazards.nextFlareAt) {
    hazards.flare = { phase: 'warn', t: 0, band: bandFor(rng, world) };
    events.push({ kind: 'flare-warn' });
  }

  if (hazards.flare) {
    const f = hazards.flare;
    f.t += dt;
    if (f.phase === 'warn' && f.t >= HAZARDS.flareWarnSec) {
      f.phase = 'sweep';
      f.t = 0;
      events.push({ kind: 'flare-sweep' });
      hazards.shake = 1.4;
    } else if (f.phase === 'sweep' && f.t >= 1.6) {
      hazards.flare = null;
      hazards.nextFlareAt = hazards.time + rng.range(HAZARDS.flareEverySecMin, HAZARDS.flareEverySecMax);
    } else if (f.phase === 'sweep') {
      const p = f.t / 1.6;
      const travel = (f.band.vertical ? world.width : world.height) * (p * 1.4 - 0.2);
      if (Math.abs((f.band.vertical ? ship.x : ship.y) - travel) < f.band.width * 0.5) {
        events.push({ kind: 'flare-burn' });
      }
    }
  }
  return events;
}

export function flareColor(alpha) {
  return `rgba(255, 120, 80, ${alpha})`;
}

export const HAZARD_COLORS = { warn: PALETTE.warn, sweep: PALETTE.danger };
