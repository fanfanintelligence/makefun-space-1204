// Deterministic survey pilot used for ?demo=1 runs and screenshot captures.
// No randomness: identical seed -> identical flight path.

import { SHIP } from './config.js';

function angleWrap(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function distTo(ship, s) {
  return Math.max(0, Math.hypot(s.x - ship.x, s.y - ship.y) - s.radius);
}

export class Autopilot {
  constructor() {
    this.targetId = null;
  }

  chooseWork(game) {
    const ship = game.ship;
    const sites = game.sector.sites;

    // Fuel first: any serviced buoy with fuel left, when tank runs low.
    if (ship.fuel < SHIP.fuelMax * 0.45) {
      const buoys = sites.filter((s) => s.kind === 'buoy' && s.fuelLeft > 0);
      if (buoys.length) {
        buoys.sort((a, b) => distTo(ship, a) - distTo(ship, b));
        return buoys[0];
      }
    }

    // Otherwise nearest unsurveyed work.
    const work = sites.filter((s) => !s.surveyed && s.kind !== 'beacon');
    if (work.length) {
      work.sort((a, b) => distTo(ship, a) - distTo(ship, b));
      return work[0];
    }

    // All charted: head for the beacon.
    return game.sector.beacon;
  }

  // Returns an input object each sim step.
  decide(game) {
    const ship = game.ship;
    const target = this.chooseWork(game);
    this.targetId = target.id;

    // Evade a flare band first — it outranks all survey work.
    if (game.hazards.threatAt(ship.x, ship.y, 1.8)) {
      const st = game.hazards.storm;
      const axisVal = st.vertical ? ship.x : ship.y;
      const away = axisVal >= st.pos ? 1 : -1;
      const escape = { x: ship.x, y: ship.y };
      if (st.vertical) escape.x = Math.min(3200, Math.max(400, ship.x + away * 700));
      else escape.y = Math.min(2200, Math.max(400, ship.y + away * 700));
      return this.steer(ship, escape, true, false);
    }

    const d = distTo(ship, target);
    const R = SHIP.scanRadius;

    if (target.kind !== 'beacon' && d < R * 0.92) {
      // Engaged: coast inside the ring, face the site, and scan. Drag does
      // the braking; thrusting here only causes orbiting limit-cycles.
      const sp = ship.speed();
      if (sp > 330) return this.brake(ship);
      const toward = Math.atan2(target.y - ship.y, target.x - ship.x);
      const outward = Math.cos(ship.heading - toward) * sp < -40 && d > R * 0.75;
      if (outward) return this.steer(ship, target, true, false);
      const facing = angleWrap(toward - ship.heading);
      return {
        thrust: false, boost: false, scan: true,
        turn: Math.abs(facing) > 0.08 ? Math.sign(facing) : 0,
      };
    }

    // Approach: aim slightly inside the ring so arrival lands in range.
    const toward = Math.atan2(target.y - ship.y, target.x - ship.x);
    const back = Math.min(d, R * 0.45);
    const point = { x: target.x - Math.cos(toward) * back, y: target.y - Math.sin(toward) * back };
    return this.steer(ship, point, true, this.boostOk(game, d));
  }

  boostOk(game, d) {
    return d > 900 && game.ship.fuel > SHIP.fuelMax * 0.55;
  }

  brake(ship) {
    const retro = Math.atan2(-ship.vy, -ship.vx);
    const diff = angleWrap(retro - ship.heading);
    return {
      thrust: Math.abs(diff) > 0.5, boost: false, scan: false,
      turn: Math.abs(diff) > 0.05 ? Math.sign(diff) : 0,
    };
  }

  steer(ship, point, wantThrust, boost) {
    const desired = Math.atan2(point.y - ship.y, point.x - ship.x);
    const diff = angleWrap(desired - ship.heading);
    const d = Math.hypot(point.x - ship.x, point.y - ship.y);

    // Arrive-slow speed ceiling so the cutter does not overshoot.
    const ceiling = Math.max(60, Math.min(SHIP.maxSpeed * 0.95, Math.sqrt(2 * SHIP.accel * d * 0.85)));
    const sp = ship.speed();

    let aim = desired;
    let thrust = wantThrust && ship.fuel > 1;
    if (sp > ceiling + 25) {
      aim = Math.atan2(-ship.vy, -ship.vx);   // point retrograde and burn
      thrust = true;
    }
    const diff2 = angleWrap(aim - ship.heading);
    if (Math.abs(diff2) > 1.9) thrust = false;  // don't thrust while mostly sideways

    return {
      thrust,
      boost: Boolean(boost && thrust && Math.abs(diff2) < 0.35),
      scan: false,
      turn: Math.abs(diff2) > 0.05 ? Math.sign(diff2) : 0,
    };
  }
}
