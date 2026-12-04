// autopilot.js — deterministic survey pilot for demo mode and screenshots.
// It flies to the next unfinished site, brakes to survey speed in time to
// actually hold a scan, refuels when low, dodges telegraphed flare bands,
// and runs for the warp beacon once the sector is charted. Same seed, same
// flight, every time.

import { SHIP, HAZARDS } from './config.js';

function wrap(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function headingError(ship, x, y) {
  return wrap(Math.atan2(y - ship.y, x - ship.x) - ship.heading);
}

function nearest(sector, ship, pool) {
  let best = null;
  let bestScore = Infinity;
  for (const site of pool) {
    const d = Math.hypot(site.x - ship.x, site.y - ship.y);
    const risk = site.type === 'asteroids' ? 340 : 0;
    if (d + risk < bestScore) {
      bestScore = d + risk;
      best = site;
    }
  }
  return best;
}

function pickNextTarget(sector, ship) {
  if (sector.beacon.awake) {
    return { x: sector.beacon.x, y: sector.beacon.y, radius: sector.beacon.radius, beacon: true };
  }
  const buoys = sector.sites.filter((s) => s.type === 'buoy' && !s.used);
  if (ship.fuel < SHIP.fuelMax * 0.45 && buoys.length > 0) return nearest(sector, ship, buoys);
  const work = sector.sites.filter((s) => s.type !== 'buoy' && !s.scanned);
  const pool = work.length > 0 ? work : buoys;
  if (pool.length === 0) {
    return { x: sector.beacon.x, y: sector.beacon.y, radius: sector.beacon.radius, beacon: true };
  }
  return nearest(sector, ship, pool);
}

// flareDanger says whether the ship is inside (or about to be inside) the
// band the current flare is telegraphing across.
function flareDanger(hazards, ship) {
  const f = hazards?.flare;
  if (!f) return null;
  const b = f.band;
  const coord = b.vertical ? ship.x : ship.y;
  const half = b.width * 0.5 + 120;
  if (Math.abs(coord - b.pos) < half) return b.vertical ? 'y' : 'x';
  return null;
}

// stepAutopilot returns an input object shaped like input.js's state so
// ship.js never knows who is flying.
export function stepAutopilot(hazards, ship, sector, time) {
  const input = { thrust: false, boost: false, turnLeft: false, turnRight: false, scan: false, aim: null };
  const target = pickNextTarget(sector, ship);
  if (!target) return input;

  let tx = target.x;
  let ty = target.y;
  const danger = flareDanger(hazards, ship);
  if (danger) {
    // Slide perpendicular out of the flare band while keeping the scan goal.
    if (danger === 'y') ty = ship.y + (ship.y > sector.height * 0.5 ? -600 : 600);
    else tx = ship.x + (ship.x > sector.width * 0.5 ? -600 : 600);
  }

  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.hypot(ship.vx, ship.vy);
  const err = headingError(ship, tx, ty);
  const reach = SHIP.scanRadius + (target.radius ?? 40) - 30;
  const inScanRange = !target.beacon && !danger && dist < reach;

  if (inScanRange) input.scan = true;


  // Stopping distance for a comfortable arrival inside the scan bubble.
  const stoppingDist = 40 + (speed * speed) / (2 * SHIP.accel * 0.6);
  const vAng = Math.atan2(ship.vy, ship.vx);
  const toward = Math.cos(vAng - Math.atan2(dy, dx));
  const braking = (dist < stoppingDist && toward > 0.65) || (inScanRange && speed > 90 && toward > 0.65);

  const turnThreshold = 0.22;
  if (inScanRange) {
    // Hold station inside the survey bubble: no thrust, just point and scan.
    input.scan = true;
    if (err > turnThreshold) input.turnRight = true;
    else if (err < -turnThreshold) input.turnLeft = true;
  } else if (braking) {
    const retro = wrap(err - Math.PI);
    if (Math.abs(retro) > turnThreshold) {
      if (retro > 0) input.turnRight = true; else input.turnLeft = true;
    } else {
      input.thrust = true;
    }
  } else if (Math.abs(err) > turnThreshold && !inScanRange) {
    if (err > 0) input.turnRight = true; else input.turnLeft = true;
  } else if (dist > reach * 0.7) {
    input.thrust = true;
    input.boost = !inScanRange && ship.fuel > SHIP.fuelMax * 0.62 && dist > 1100;
  } else if (inScanRange && speed > 60) {
    const retro = wrap(err - Math.PI);
    if (Math.abs(retro) > 0.4) {
      if (retro > 0) input.turnRight = true; else input.turnLeft = true;
    } else input.thrust = true;
  }

  // A calm periodic burn keeps the engine plume readable in stills.
  if (input.thrust && !braking && Math.sin(time * 1.1 + dist * 0.001) > 0.8) {
    input.boost = ship.fuel > SHIP.fuelMax * 0.55;
  }

  if (typeof globalThis !== 'undefined') {
    globalThis.__apoDebug = {
      target: target.type ?? 'beacon', dist: Math.round(dist), speed: Math.round(speed),
      err: Math.round(err * 100) / 100, inScanRange, braking, danger: danger ?? null,
      stopping: Math.round(stoppingDist),
    };
  }
  return input;
}
