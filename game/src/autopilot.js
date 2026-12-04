// Deterministic survey autopilot for demo mode (?demo=1). Pure function of
// game state each step: seek nearest unscanned site, hold scan in range,
// veer off heading when a storm lies ahead, tank up when fuel runs low.

import { SHIP, REFUEL } from './config.js';

const AHEAD = 220;      // look-ahead distance for storm avoidance
const VEER = 0.9;       // heading offset (rad) when dodging
const FUEL_RESERVE = 0.35; // fraction below which we detour to a station

function wrapAngle(a) {
  let x = a;
  while (x > Math.PI) x -= Math.PI * 2;
  while (x < -Math.PI) x += Math.PI * 2;
  return x;
}

export class Autopilot {
  constructor() {
    this.log = [];
  }

  /** Pick the goal point: fuel station when low, else nearest scan target. */
  chooseGoal(game) {
    const ship = game.ship;
    if (ship.fuel < SHIP.fuelMax * FUEL_RESERVE) {
      let best = null;
      let bd = Infinity;
      for (const n of game.sector.refuelNodes) {
        const d = Math.hypot(n.x - ship.x, n.y - ship.y);
        if (d < bd) { bd = d; best = n; }
      }
      if (best) return { goal: best, mode: 'refuel' };
    }
    let best = null;
    let bd = Infinity;
    for (const s of game.sector.sites) {
      if (s.surveyed || s.kind === 'beacon') continue;
      const d = Math.hypot(s.x - ship.x, s.y - ship.y);
      if (d < bd) { bd = d; best = s; }
    }
    return best ? { goal: best, mode: 'survey' } : { goal: { x: game.ship.x, y: game.ship.y }, mode: 'hold' };
  }

  /** Produce a control frame identical in shape to Input.read(). */
  step(game, dt) {
    const ship = game.ship;
    const { goal, mode } = this.chooseGoal(game);
    let desired = Math.atan2(goal.y - ship.y, goal.x - ship.x);

    // Storm dodge: any storm inside the look-ahead wedge forces a veer.
    let dodging = false;
    for (const h of game.sector.hazards.items) {
      if (h.kind !== 'storm') continue;
      const dx = h.x - ship.x;
      const dy = h.y - ship.y;
      const d = Math.hypot(dx, dy);
      if (d > AHEAD + h.r) continue;
      const toStorm = wrapAngle(Math.atan2(dy, dx) - ship.heading);
      if (Math.abs(toStorm) < 0.8) {
        desired += toStorm >= 0 ? -VEER : VEER;
        dodging = true;
      }
    }

    const err = wrapAngle(desired - ship.heading);
    const dist = Math.hypot(goal.x - ship.x, goal.y - ship.y);
    const turn = Math.max(-1, Math.min(1, err * 2.4));

    // On-station at a scan target: kill speed so the ring fills cleanly.
    const holding = mode === 'survey' && dist <= SHIP.scanRadius * 0.75;
    const atStation = mode === 'refuel' && dist <= REFUEL.contactRange * 0.8;
    const thrust = !holding && !atStation && Math.abs(err) < 1.1;

    const frame = {
      thrust,
      brake: holding || atStation,
      turn,
      boost: !dodging && Math.abs(err) < 0.2 && dist > 500 && ship.fuel > SHIP.fuelMax * 0.5,
      scan: holding,
      chart: false,
      pause: false,
      begin: false,
      restart: game.state === 'over',
      mute: false,
    };
    this.log.push({ t: game.time, mode, dodging });
    return frame;
  }
}
