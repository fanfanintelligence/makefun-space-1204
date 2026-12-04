// worldgen.js — builds one fully charted sector: starfield, nebulae, planets,
// asteroid clusters, derelicts, fuel buoys and the warp beacon. Pure data; the
// renderer never invents layout and the generator never draws.

import { Rng, seedFromString } from './rng.js';
import { WORLD, SITES, SECTOR_NAMES, WORLD_NAMES, WORLD_SUFFIXES, DISCOVERY_TAGS } from './config.js';

const RARITIES = [
  { key: 'common', weight: 52 },
  { key: 'uncommon', weight: 30 },
  { key: 'rare', weight: 14 },
  { key: 'legendary', weight: 4 },
];

const CLUSTER_TAGS = [
  'nickelled rubble, magnetised in drift',
  'shoal dust rich in ice and iron',
  'a graveyard of shattered moonlets',
  'spin-sorted grains humming in the dark',
];

const PLANET_KINDS = ['rocky', 'gas', 'ice', 'volcanic', 'oceanic'];

// Tag draw without visible repeats within a sector: each pool is shuffled into
// a bag and emptied before recycling, so the discovery log never reads twice.
const tagBags = new WeakMap();
function drawTag(rng, pool, key) {
  let bags = tagBags.get(rng);
  if (!bags) { bags = {}; tagBags.set(rng, bags); }
  if (!bags[key]) bags[key] = rng.bagger(pool);
  return bags[key]();
}
const planetTagBag = (rng) => drawTag(rng, DISCOVERY_TAGS, 'planet');
const clusterTagBag = (rng) => drawTag(rng, CLUSTER_TAGS, 'cluster');

function rollRarity(rng) {
  const total = RARITIES.reduce((sum, r) => sum + r.weight, 0);
  let roll = rng.next() * total;
  for (const r of RARITIES) {
    roll -= r.weight;
    if (roll <= 0) return r.key;
  }
  return 'common';
}

function makeName(rng, used) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const base = rng.pick(WORLD_NAMES);
    const suffix = rng.chance(0.75) ? ' ' + rng.pick(WORLD_SUFFIXES) : '';
    const name = base + suffix;
    if (!used.has(name)) {
      used.add(name);
      return name;
    }
  }
  const fallback = 'Unnamed ' + (used.size + 1);
  used.add(fallback);
  return fallback;
}

function farEnoughFromPlaced(x, y, placed, minSpacing) {
  return placed.every((p) => Math.hypot(p.x - x, p.y - y) >= minSpacing);
}

function placePoint(rng, margin, placed) {
  for (let attempt = 0; attempt < 220; attempt++) {
    const x = rng.range(margin, WORLD.width - margin);
    const y = rng.range(margin, WORLD.height - margin);
    if (farEnoughFromPlaced(x, y, placed, SITES.minSpacing)) {
      placed.push({ x, y });
      return { x, y };
    }
  }
  const x = rng.range(margin, WORLD.width - margin);
  const y = rng.range(margin, WORLD.height - margin);
  placed.push({ x, y });
  return { x, y };
}

function makePlanet(rng, pos, usedNames) {
  const kind = rng.pick(PLANET_KINDS);
  const rarity = rollRarity(rng);
  const radius = kind === 'gas' ? rng.range(64, 110) : rng.range(30, 66);
  const hueBase = { rocky: 24, gas: 200, ice: 190, volcanic: 10, oceanic: 210 }[kind];
  return {
    type: 'planet',
    x: pos.x,
    y: pos.y,
    radius,
    kind,
    rarity,
    name: makeName(rng, usedNames),
    tag: planetTagBag(rng),
    hue: hueBase + rng.range(-14, 14),
    ringed: rng.chance(kind === 'gas' ? 0.55 : 0.12),
    spin: rng.range(0.05, 0.3),
    wobble: rng.range(0, Math.PI * 2),
    scanned: false,
  };
}

function makeAsteroidCluster(rng, pos) {
  const count = rng.int(9, 18);
  const rocks = [];
  for (let i = 0; i < count; i++) {
    const angle = rng.range(0, Math.PI * 2);
    const dist = rng.range(40, 150);
    rocks.push({
      ox: Math.cos(angle) * dist,
      oy: Math.sin(angle) * dist,
      size: rng.range(3, 11),
      seed: rng.range(0, 1000),
      drift: rng.range(-1, 1),
    });
  }
  return {
    type: 'asteroids',
    x: pos.x,
    y: pos.y,
    radius: 150,
    name: 'Iron Shoal ' + rng.int(10, 99),
    rocks,
    tag: clusterTagBag(rng),
    vx: rng.range(-1, 1) * 26,
    vy: rng.range(-1, 1) * 26,
    scanned: false,
    rarity: 'common',
  };
}

function makeDerelict(rng, pos, usedNames) {
  return {
    type: 'derelict',
    x: pos.x,
    y: pos.y,
    radius: 46,
    name: makeName(rng, usedNames) + ' (derelict)',
    tilt: rng.range(-0.6, 0.6),
    scanned: false,
    rarity: 'uncommon',
  };
}

function makeBuoy(rng, pos) {
  return {
    type: 'buoy',
    x: pos.x,
    y: pos.y,
    radius: 26,
    name: 'Fuel Buoy',
    fuel: rng.range(60, 95),
    pulse: rng.range(0, Math.PI * 2),
    scanned: false,
    rarity: 'common',
    used: false,
  };
}

function makeStarfield(rng) {
  const layers = [];
  for (let depth = 0; depth < WORLD.starLayerCount; depth++) {
    const count = depth === 0 ? 240 : depth === 1 ? 140 : 70;
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng.range(0, WORLD.width),
        y: rng.range(0, WORLD.height),
        size: depth === 2 ? rng.range(1.6, 3.1) : rng.range(0.5, 1.6),
        twinkle: rng.range(0, Math.PI * 2),
        warm: rng.chance(0.18),
      });
    }
    layers.push({ depth, parallax: 0.25 + depth * 0.35, stars });
  }
  return layers;
}

function makeNebulae(rng) {
  const count = rng.int(WORLD.nebulaBlobMin, WORLD.nebulaBlobMax);
  const blobs = [];
  for (let i = 0; i < count; i++) {
    blobs.push({
      x: rng.range(0, WORLD.width),
      y: rng.range(0, WORLD.height),
      radius: rng.range(240, 640),
      hue: rng.pick([185, 215, 262, 292, 30]),
      alpha: rng.range(0.05, 0.12),
    });
  }
  return blobs;
}

// generateSector builds one sector. index seeds name-derived variety so a
// sector number always returns the same sector.
export function generateSector(index) {
  const label = SECTOR_NAMES[index % SECTOR_NAMES.length];
  const rng = new Rng(seedFromString('driftfall-' + index + '-' + label));
  const usedNames = new Set();
  const placed = [];

  const sites = [];
  const planetCount = rng.int(SITES.planetMin, SITES.planetMax);
  for (let i = 0; i < planetCount; i++) {
    sites.push(makePlanet(rng, placePoint(rng, 260, placed), usedNames));
  }
  const clusterCount = rng.int(SITES.asteroidMin, SITES.asteroidMax);
  for (let i = 0; i < clusterCount; i++) {
    sites.push(makeAsteroidCluster(rng, placePoint(rng, 220, placed)));
  }
  const derelictCount = rng.int(SITES.derelictMin, SITES.derelictMax);
  for (let i = 0; i < derelictCount; i++) {
    sites.push(makeDerelict(rng, placePoint(rng, 220, placed), usedNames));
  }
  const buoyCount = rng.int(SITES.buoyMin, SITES.buoyMax);
  for (let i = 0; i < buoyCount; i++) {
    sites.push(makeBuoy(rng, placePoint(rng, 200, placed)));
  }

  const edge = { x: WORLD.width - 300, y: WORLD.height * 0.5 };
  const beacon = { type: 'beacon', x: edge.x, y: edge.y, radius: 70, awake: false, spin: 0 };

  return {
    index,
    label,
    width: WORLD.width,
    height: WORLD.height,
    starfield: makeStarfield(rng),
    nebulae: makeNebulae(rng),
    sites,
    beacon,
    scannableCount: sites.filter((s) => s.type !== 'buoy').length,
  };
}
