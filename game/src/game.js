// Core game state machine: sectors, ship, scanning, hazards, scoring.
// Pure simulation — no DOM here, so it runs headless for tuning.

import { Rng } from './rng.js';
import { generateSector } from './worldgen.js';
import { Ship } from './ship.js';
import { Scanner } from './scanner.js';
import { Hazards } from './hazards.js';
import { SHIP, WORLD, SCORE, REFUEL } from './config.js';

export class Game {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.rng = new Rng(this.seed);
    this.time = 0;
    this.score = 0;
    this.sectorsCleared = 0;
    this.worldsDiscovered = 0;
    this.over = false;
    this.overAt = 0;
    this.log = [];            // newest first: {name, tag, kind, time}
    this.scanner = new Scanner();
    this.hazards = new Hazards(this.rng);
    this.events = [];         // one-shot hooks for main (audio, shake)
    this.buoyFuelPoured = 0;
    this.newSector(0);
  }

  newSector(index) {
    this.sector = generateSector(this.rng, index);
    this.ship = new Ship(WORLD.w / 2, WORLD.h / 2);
    this.scanner = new Scanner();
    this.hazards.storm = null;
    this.sectorSurveyed = 0;
    this.sectorTotal = this.sector.sites.filter((s) => s.kind !== 'beacon').length;
    this.events.push({ type: 'sector', name: this.sector.name });
  }

  mappedCount() {
    return this.sector.sites.filter((s) => s.surveyed && s.kind !== 'beacon').length;
  }

  // input: { thrust, boost, turn, scan }
  step(dt, input) {
    if (this.over) return;
    this.time += dt;

    this.ship.step(dt, input);

    // Scanning.
    const done = this.scanner.step(dt, this.ship, this.sector.sites, Boolean(input.scan));
    if (done) this.completeSurvey(done);

    // Buoy refuelling on contact (one pour per buoy).
    for (const s of this.sector.sites) {
      if (s.kind === 'buoy' && s.fuelLeft > 0) {
        const d = Math.hypot(s.x - this.ship.x, s.y - this.ship.y);
        if (d < s.radius + SHIP.radius + REFUEL.contactRange) {
          const poured = this.ship.refuel(SHIP.fuelMax);
          if (poured > 0.5) {
            s.fuelLeft = 0;
            this.buoyFuelPoured += poured;
            this.events.push({ type: 'refuel', amount: poured });
          }
        }
      }
    }

    // Beacon activation once every non-beacon site is charted.
    const beacon = this.sector.beacon;
    if (!beacon.active && this.mappedCount() >= this.sectorTotal) {
      beacon.active = true;
      this.events.push({ type: 'beaconOnline' });
    }
    if (beacon.active) {
      const d = Math.hypot(beacon.x - this.ship.x, beacon.y - this.ship.y);
      if (d < beacon.radius + SHIP.radius + 30) {
        this.score += SCORE.beacon;
        this.sectorsCleared += 1;
        this.events.push({ type: 'jump' });
        const carriedFuel = this.ship.fuel;
        const carriedHull = this.ship.hull;
        this.newSector(this.sector.index + 1);
        this.ship.fuel = Math.min(SHIP.fuelMax, carriedFuel + 110);
        this.ship.hull = carriedHull;
      }
    }

    // Hazards.
    const haz = this.hazards.step(dt, this.time, this.ship, this.sector.sites);
    if (haz.hit) this.events.push({ type: 'rockHit' });
    for (const ev of this.hazards.drainEvents()) this.events.push(ev);

    if (this.ship.hull <= 0) {
      this.over = true;
      this.overAt = this.time;
      this.events.push({ type: 'sunk' });
    }
  }

  completeSurvey(site) {
    site.surveyed = true;
    this.score += SCORE[site.kind] || 200;
    const tag = this.sector.tagBags[site.kind]();
    this.log.unshift({ name: site.name.toUpperCase(), kind: site.kind, tag, time: this.time });
    if (site.kind === 'planet') this.worldsDiscovered += 1;
    this.events.push({ type: 'surveyed', site });
  }
}
