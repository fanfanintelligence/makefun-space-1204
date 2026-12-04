// scanner.js — long-range survey scanning. Hold SPACE near a site; a ring
// fills, the site resolves into the discovery log, and the score pays out.

import { SHIP, SCORING, DERELICT_LOGS } from './config.js';

export function createScanner() {
  return { target: null, progress: 0, flash: 0, lastResult: null };
}

export function nearestScannable(ship, sector) {
  let best = null;
  let bestDist = Infinity;
  for (const site of sector.sites) {
    if (site.scanned && site.type !== 'buoy') continue;
    if (site.type === 'buoy' && site.used) continue;
    const d = Math.hypot(site.x - ship.x, site.y - ship.y);
    const reach = SHIP.scanRadius + site.radius;
    if (d < reach && d < bestDist) {
      bestDist = d;
      best = site;
    }
  }
  return best;
}

// stepScan advances the active scan. Returns an event object when a survey
// completes so main.js can score it, log it and play its sting.
export function stepScan(scanner, ship, sector, dt, holding, rng) {
  scanner.flash = Math.max(0, scanner.flash - dt * 2);
  const target = holding ? nearestScannable(ship, sector) : null;

  if (!target) {
    // Keep the last visual target so the ring visibly bleeds off instead of vanishing.
    scanner.progress = Math.max(0, scanner.progress - dt * 1.6);
    return null;
  }
  scanner.lastTarget = target;
  if (scanner.target && scanner.target !== target) {
    scanner.progress = 0;
  }

  scanner.target = target;
  scanner.progress += dt / SHIP.scanTimeSec;

  if (scanner.progress < 1) return null;

  scanner.progress = 0;
  scanner.flash = 1;
  scanner.lastResult = target.name;
  const event = { kind: 'scan', site: target };
  if (target.type === 'buoy') {
    event.kind = 'refuel';
    target.used = true;
    target.scanned = true;
  } else {
    target.scanned = true;
    if (target.type === 'derelict') {
      event.tag = rng.pick(DERELICT_LOGS);
    }
  }
  return event;
}

export function scoreForScan(site, sector) {
  const rarity = SCORING.rarityBonus[site.rarity] ?? 0;
  return SCORING.perDiscovery + rarity;
}

export function sectorCleared(sector) {
  return sector.sites.every((s) => s.scanned || s.type === 'buoy');
}

export function progressCounts(sector) {
  let done = 0;
  let total = 0;
  for (const site of sector.sites) {
    if (site.type === 'buoy') continue;
    total += 1;
    if (site.scanned) done += 1;
  }
  return { done, total };
}
