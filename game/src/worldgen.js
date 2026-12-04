// Deterministic sector generation: sites, nebulae, names, and tag bags.

import { WORLD, NAMES, HAZARDS } from './config.js';
import { Rng } from './rng.js';

const MARGIN = 260;
const MIN_SITE_DIST = 380;

function farEnough(sites, x, y) {
  const clearOfSpawn = (x - WORLD.w / 2) ** 2 + (y - WORLD.h / 2) ** 2 > 320 * 320;
  return clearOfSpawn && sites.every((s) => (s.x - x) ** 2 + (s.y - y) ** 2 > MIN_SITE_DIST * MIN_SITE_DIST);
}

function place(rng, sites) {
  for (let tries = 0; tries < 400; tries++) {
    const x = rng.range(MARGIN, WORLD.w - MARGIN);
    const y = rng.range(MARGIN, WORLD.h - MARGIN);
    if (farEnough(sites, x, y)) return { x, y };
  }
  return { x: rng.range(MARGIN, WORLD.w - MARGIN), y: rng.range(MARGIN, WORLD.h - MARGIN) };
}

function makePlanet(rng, pos, nameBag) {
  const hue = rng.range(0, 360);
  const bands = rng.int(3, 6);
  const bandColors = [];
  for (let i = 0; i < bands; i++) {
    bandColors.push(`hsl(${(hue + rng.range(-28, 28)) | 0} ${rng.int(30, 65)}% ${rng.int(22, 58)}%)`);
  }
  return {
    kind: 'planet', name: nameBag(), x: pos.x, y: pos.y,
    radius: rng.range(46, 84),
    hue, bandColors, bandCount: bands,
    ringed: rng.chance(0.45),
    ringHue: (hue + 40) % 360,
    spin: rng.range(-0.25, 0.25),
    surveyed: false,
  };
}

function makeShoal(rng, pos, nameBag) {
  const count = rng.int(9, 16);
  const rocks = [];
  for (let i = 0; i < count; i++) {
    const orbit = rng.range(40, 110);
    const speed = rng.range(...HAZARDS.shoalDriftSpeed);
    rocks.push({
      a: rng.range(0, Math.PI * 2),
      orbit,
      angular: (speed / orbit) * rng.sign(),
      r: rng.range(5, 13),
      x: pos.x, y: pos.y,
      seed: rng.range(0, 100),
    });
  }
  return {
    kind: 'shoal', name: nameBag(), x: pos.x, y: pos.y,
    radius: rng.range(100, 140),
    rocks, surveyed: false,
  };
}

function makeDerelict(rng, pos, nameBag) {
  const verts = [];
  const n = rng.int(6, 9);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng.range(-0.2, 0.2);
    const r = rng.range(20, 46);
    verts.push({ a, r });
  }
  return {
    kind: 'derelict', name: nameBag(), x: pos.x, y: pos.y,
    radius: rng.range(40, 58), verts,
    tilt: rng.range(0, Math.PI * 2),
    blinkPeriod: rng.range(1.6, 4.2),
    surveyed: false,
  };
}

function makeBuoy(rng, pos, nameBag) {
  return {
    kind: 'buoy', name: nameBag(), x: pos.x, y: pos.y,
    radius: 16, fuelLeft: 1, pulse: rng.range(0, Math.PI * 2),
    surveyed: false,
  };
}

// Builds one sector: 12-17 sites of the four kinds plus a warp beacon,
// nebula blobs, and starfields. All draws come from the Rng, so a seed
// always produces the identical sector. The baggers backing site names
// and discovery-log tags never emit the same string twice in a row.
export function generateSector(rng, sectorIndex = 0) {
  const sites = [];
  const planetBag = rng.bagger(NAMES.planet);
  const shoalBag = rng.bagger(NAMES.shoal);
  const derelictBag = rng.bagger(NAMES.derelict);
  const buoyBag = rng.bagger(NAMES.buoy);

  const kinds = [];
  const nPlanets = rng.int(3, 5);
  const nShoals = rng.int(2, 4);
  const nDerelicts = rng.int(2, 4);
  const nBuoys = rng.int(3, 4);
  for (let i = 0; i < nPlanets; i++) kinds.push('planet');
  for (let i = 0; i < nShoals; i++) kinds.push('shoal');
  for (let i = 0; i < nDerelicts; i++) kinds.push('derelict');
  for (let i = 0; i < nBuoys; i++) kinds.push('buoy');
  rng.shuffle(kinds);

  for (const kind of kinds) {
    const pos = place(rng, sites);
    if (kind === 'planet') sites.push(makePlanet(rng, pos, planetBag));
    else if (kind === 'shoal') sites.push(makeShoal(rng, pos, shoalBag));
    else if (kind === 'derelict') sites.push(makeDerelict(rng, pos, derelictBag));
    else sites.push(makeBuoy(rng, pos, buoyBag));
  }

  const beaconPos = place(rng, sites);
  const beacon = {
    kind: 'beacon', name: rng.pick(NAMES.beacon),
    x: beaconPos.x, y: beaconPos.y, radius: 46,
    surveyed: false, active: false,
  };
  sites.push(beacon);

  const nebulae = [];
  const nNeb = rng.int(4, 7);
  for (let i = 0; i < nNeb; i++) {
    nebulae.push({
      x: rng.range(0, WORLD.w), y: rng.range(0, WORLD.h),
      rx: rng.range(420, 980), ry: rng.range(300, 700),
      hue: rng.pick([168, 190, 268, 320, 40]),
      alpha: rng.range(0.05, 0.13),
      rot: rng.range(0, Math.PI),
    });
  }

  const starfield = [];
  for (let i = 0; i < 260; i++) {
    starfield.push({
      x: rng.range(0, WORLD.w), y: rng.range(0, WORLD.h),
      r: rng.range(0.4, 1.6), tw: rng.range(0, Math.PI * 2),
    });
  }

  const tagBags = {
    planet: rng.bagger(NAMES.logTags.planet),
    shoal: rng.bagger(NAMES.logTags.shoal),
    derelict: rng.bagger(NAMES.logTags.derelict),
    buoy: rng.bagger(NAMES.logTags.buoy),
    beacon: rng.bagger(NAMES.logTags.beacon),
  };

  const sectorPool = NAMES.sector.slice();
  rng.shuffle(sectorPool);
  const name = `${sectorPool[sectorIndex % sectorPool.length]} Sector ${sectorIndex + 1}`;

  sites.forEach((s, i) => { s.id = `${sectorIndex}-${i}`; });

  return { seed: rng.state, index: sectorIndex, name, sites, beacon, nebulae, starfield, tagBags };
}
