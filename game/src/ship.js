// ship.js — the survey cutter Quill: thrust, drift, fuel burn, hull damage.
// Flight is semi-Newtonian: heading from the mouse, W thrusts along it,
// A/D nudge the nose, release and the cutter keeps drifting.

import { SHIP } from './config.js';

export function createShip(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    heading: -Math.PI / 4,
    throttle: 0,          // 0..1, eased toward input for a weighty feel
    boosting: false,
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    invuln: 0,
    engineGlow: 0,
    alive: true,
  };
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function fuelBurnRate(ship) {
  if (!ship.alive) return 0;
  const base = ship.boosting ? SHIP.boostFuelPerSec : SHIP.thrustFuelPerSec;
  return base * ship.throttle;
}

function clampHeading(ship, target) {
  let delta = target - ship.heading;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  const step = SHIP.turnRate * Math.sign(delta) * Math.min(1, Math.abs(delta) * 6);
  ship.heading += step;
}

// stepShip integrates one frame. input carries aim (world point), thrust,
// turn keys and boost; world supplies nothing here on purpose.
export function stepShip(ship, input, dt) {
  if (!ship.alive) return;

  const wantTurn = (input.turnLeft ? -1 : 0) + (input.turnRight ? 1 : 0);
  if (wantTurn !== 0) {
    ship.heading += wantTurn * SHIP.turnRate * dt;
  } else if (input.aim) {
    clampHeading(ship, Math.atan2(input.aim.y - ship.y, input.aim.x - ship.x));
  }

  const wantThrottle = input.thrust ? (input.boost ? 1 : 0.72) : 0;
  const ease = wantThrottle > ship.throttle ? 3.4 : 2.2;
  ship.throttle += (wantThrottle - ship.throttle) * Math.min(1, ease * dt);
  ship.boosting = Boolean(input.boost && input.thrust && ship.fuel > 4);

  const accel = SHIP.accel * ship.throttle * (ship.boosting ? SHIP.boostMultiplier : 1);
  ship.vx += Math.cos(ship.heading) * accel * dt;
  ship.vy += Math.sin(ship.heading) * accel * dt;

  const dragK = Math.exp(-SHIP.drag * dt);
  ship.vx *= dragK;
  ship.vy *= dragK;

  const speed = shipSpeed(ship);
  const cap = SHIP.maxSpeed * (ship.boosting ? SHIP.boostMultiplier : 1);
  if (speed > cap) {
    ship.vx *= cap / speed;
    ship.vy *= cap / speed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  ship.fuel = Math.max(0, ship.fuel - fuelBurnRate(ship) * dt);
  if (ship.fuel <= 0) ship.throttle = Math.min(ship.throttle, 0.15);

  ship.engineGlow += ((ship.throttle > 0.05 ? ship.throttle : 0) - ship.engineGlow) * Math.min(1, 10 * dt);
  ship.invuln = Math.max(0, ship.invuln - dt);
}

export function applyWorldBounds(ship, world) {
  const m = 26;
  if (ship.x < m) { ship.x = m; ship.vx = Math.abs(ship.vx) * 0.35; }
  if (ship.x > world.width - m) { ship.x = world.width - m; ship.vx = -Math.abs(ship.vx) * 0.35; }
  if (ship.y < m) { ship.y = m; ship.vy = Math.abs(ship.vy) * 0.35; }
  if (ship.y > world.height - m) { ship.y = world.height - m; ship.vy = -Math.abs(ship.vy) * 0.35; }
}

export function damageShip(ship, amount) {
  if (ship.invuln > 0) return false;
  ship.hull = Math.max(0, ship.hull - amount);
  ship.invuln = SHIP.invulnAfterHitSec;
  return true;
}

export function refuelShip(ship, amount) {
  ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + amount);
}
