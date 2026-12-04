// Seeded sector generation: a name, planets, survey sites, refuel stations,
// and the drifting hazard field. Same Rng state in, same sector out — the
// whole determinism contract lives at this module's boundary.

import { WORLD, NAMES, HAZARDS, SCORE } from './config.js';
import { Rng } from './rng.js';
import { Hazards } from './hazards.js';

const SITE_KINDS = ['anomaly', 'wreck', 'gas', 'ruin'];

// Sites thin out near planets so survey markers stay readable.
const MIN_PLANET_DIST = 130;
const MIN_SITE_DIST = 140;

function placeSites(rng, planets, count) {
  const sites = [];
  let guard = 0;
  while (sites.length < count && guard < 400) {
    guard += 1;
    const x = rng.range(160, WORLD.w - 160);
    const y = rng.range(140, WORLD.h - 140);
    if (x < 320 && Math.abs(y - WORLD.h / 2) < 300) continue; // spawn lane
    if (planets.some((p) => Math.hypot(x - p.x, y - p.y) < p.r + MIN_PLANET_DIST)) continue;
    if (sites.some((s) => Math.hypot(x - s.x, y - s.y) < MIN_SITE_DIST)) continue;
    const kind = rng.pick(SITE_KINDS);
    const credit = Math.round(SCORE.perKindCredit[kind] * rng.range(0.85, 1.3));
    sites.push({
      id: `site-${sites.length}`,
      x, y,
      radius: kind === 'ruin' ? 26 : 20,
      kind,
      name: NAMES.sites[rng.int(0, NAMES.sites.length - 1)],
      surveyed: false,
      credit,
    });
  }
  // Beacons decorate but never need scanning.
  const beacons = rng.int(2, 4);
  for (let i = 0; i < beacons && guard < 800; i++) {
    for (;;) {
      guard += 1;
      const x = rng.range(200, WORLD.w - 200);
      const y = rng.range(160, WORLD.h - 160);
      if (sites.some((s) => Math.hypot(x - s.x, y - s.y) < MIN_SITE_DIST)) {
        if (guard >= 800) break;
        continue;
      }
      sites.push({
        id: `beacon-${i}`,
        x, y,
        radius: 12,
        kind: 'beacon',
        name: 'Relay Beacon',
        surveyed: false,
        credit: SCORE.perKindCredit.beacon,
      });
      break;
    }
  }
  return sites;
}

/**
 * Build sector `sectorIndex` from `rng`. Returns the sector record the Game
 * runs on: {name, planets, sites, hazards, refuelNodes, targetCount}.
 */
export function generateSector(rng, sectorIndex) {
  const r = rng ?? new Rng(sectorIndex + 1);

  const planets = [];
  const planetCount = r.int(2, 4);
  for (let i = 0; i < planetCount; i++) {
    planets.push({
      x: r.range(400, WORLD.w - 300),
      y: r.range(300, WORLD.h - 300),
      r: r.range(60, 170),
      hue: r.range(0, 360),
      ring: r.chance(0.4),
      moons: r.int(0, 3),
    });
  }

  const siteCount = r.int(8, 11);
  const sites = placeSites(r, planets, siteCount);

  const refuelNodes = [];
  const nodeCount = r.int(2, 3);
  for (let i = 0; i < nodeCount; i++) {
    refuelNodes.push({
      x: r.range(250, WORLD.w - 250),
      y: r.range(250, WORLD.h - 250),
      r: 10,
    });
  }

  const hazards = new Hazards(r);
  const name = `${NAMES.sectors[sectorIndex % NAMES.sectors.length]} ${String.fromCharCode(65 + (sectorIndex % 26))}${sectorIndex > 25 ? '+' : ''}`;

  return {
    index: sectorIndex,
    name,
    planets,
    sites,
    hazards,
    refuelNodes,
    targetCount: sites.filter((s) => s.kind !== 'beacon').length,
  };
}
