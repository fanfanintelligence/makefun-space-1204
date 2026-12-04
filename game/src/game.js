// Game orchestration: owns the Rng, the current sector, the ship, the scanner,
// and the run state machine (title -> play -> over). Pure step(dt, controls) —
// no canvas, no wall clock. Demo mode just feeds Autopilot frames and gets
// identical worlds because every random draw comes from the seeded Rng.

import { Rng } from './rng.js';
import { Ship } from './ship.js';
import { Scanner } from './scanner.js';
import { generateSector } from './worldgen.js';
import { WORLD, SHIP, SCORE, REFUEL, PALETTE, HAZARDS } from './config.js';

export class Game {
  constructor(seed = 20261204) {
    this.seed = seed >>> 0 || 20261204;
    this.time = 0;
    this.state = 'title'; // 'title' | 'play' | 'over'
    this.credits = 0;
    this.surveyedTotal = 0;
    this.paused = false;
    this.warning = null;
    this.audio = null;
    this.cam = null; // attached by main.js so HUD can project the ship

    this.rng = new Rng(this.seed);
    this.sectorIndex = 0;
    this.sector = generateSector(this.rng, 0);
    this.ship = new Ship(140, WORLD.h / 2, 0);
    this.scanner = new Scanner();
  }

  /** Unsurveyed, non-beacon sites — what the scanner and HUD count. */
  sitesForScan() {
    return this.sector.sites.filter((s) => !s.surveyed && s.kind !== 'beacon');
  }

  /** "240m" style distance to the nearest refuel station, for HUD hints. */
  nearestRefuel() {
    let bd = Infinity;
    for (const n of this.sector.refuelNodes) {
      bd = Math.min(bd, Math.hypot(n.x - this.ship.x, n.y - this.ship.y));
    }
    return bd === Infinity ? null : `${Math.round(bd)}m`;
  }

  begin() {
    if (this.state === 'title') this.state = 'play';
  }

  restart() {
    const keepCam = this.cam;
    const keepAudio = this.audio;
    Object.assign(this, new Game(this.seed));
    this.cam = keepCam;
    this.audio = keepAudio;
  }

  completeScan(site) {
    site.surveyed = true;
    this.credits += site.credit;
    this.surveyedTotal += 1;
    if (this.audio) this.audio.scanDone();
    if (this.sitesForScan().length === 0) {
      this.credits += SCORE.sectorClearBonus;
      this.advanceSector();
    }
  }

  advanceSector() {
    this.sectorIndex += 1;
    this.sector = generateSector(this.rng, this.sectorIndex);
    this.scanner = new Scanner();
    if (this.audio) this.audio.jump();
    this.warning = { text: `JUMP COMPLETE — ENTERING ${this.sector.name.toUpperCase()}`, color: PALETTE.scan, ttl: 3 };
  }

  /** One fixed physics tick. controls: shape of Input.read()/Autopilot.step(). */
  step(dt, controls = {}) {
    this.time += dt;
    if (this.state !== 'play' || this.paused) return;

    this.ship.update(dt, controls);

    const hits = this.sector.hazards.collisions(this.ship);
    for (const hit of hits) {
      this.ship.vx += hit.knockX;
      this.ship.vy += hit.knockY;
      if (this.ship.damage(hit.damage)) {
        this.state = 'over';
        return;
      }
      if (this.cam) this.cam.addShake(hit.kind === 'storm' ? 10 : 16);
      if (this.audio) this.audio.boom();
      if (hit.kind === 'wreck') this.credits = Math.max(0, this.credits - SCORE.wreckCollisionPenalty);
    }

    const storm = this.sector.hazards.nearStorm(this.ship, HAZARDS.warnLeadSec);
    if (storm) {
      if (!storm.warned) {
        storm.warned = true;
        this.warning = { text: 'ION STORM ON APPROACH', color: PALETTE.storm, ttl: 2.5 };
        if (this.audio) this.audio.stormWarn();
      }
    }

    const before = this.scanner.target(this.sector.sites);
    const done = this.scanner.step(dt, this.ship, this.sector.sites, Boolean(controls.scan));
    if (done) {
      this.completeScan(done);
    } else if (before && this.scanner.takeTick(dt, Boolean(controls.scan)) && this.audio) {
      this.audio.scanTick();
    }

    for (const n of this.sector.refuelNodes) {
      const d = Math.hypot(n.x - this.ship.x, n.y - this.ship.y);
      if (d <= REFUEL.contactRange && this.ship.fuel < SHIP.fuelMax) {
        this.ship.refuel(REFUEL.amount * dt);
      }
    }

    if (this.ship.fuel <= 0 && this.ship.speed < 6) {
      this.state = 'over';
    }

    if (this.warning) {
      this.warning.ttl -= dt;
      if (this.warning.ttl <= 0) this.warning = null;
    }
  }
}
