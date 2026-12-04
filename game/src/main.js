// main.js — the game loop and state machine for Cartograph: Driftfall Sector.
// Owns the frame clock, routes events between ship/scanner/hazards/camera/
// audio, keeps the discovery ledger, and drives demo + screenshot modes.

import { VIEW, SHIP, SCORING, DEMO, OBJECTIVE_TEXT, HAZARDS } from './config.js';
import { Rng } from './rng.js';
import { generateSector } from './worldgen.js';
import { createShip, stepShip, applyWorldBounds, damageShip, refuelShip } from './ship.js';
import { createScanner, stepScan, scoreForScan, progressCounts } from './scanner.js';
import { createHazards, stepHazards } from './hazards.js';
import { createCamera, followCamera, snapCamera, screenToWorld } from './camera.js';
import { createInput, consumeClicks } from './input.js';
import { stepAutopilot } from './autopilot.js';
import { drawBackground, drawWorld, drawFlare, drawParticles, drawScanRadiusGhost } from './render.js';
import { drawHud } from './hud.js';
import { drawTitleScreen, drawGameOverScreen, drawWarpFlash } from './screens.js';
import { createAudio, playDiscovery, playRefuel, playHit, playAlarm, playWarp, playGameOver, setThrustLevel, setMuted } from './audio.js';

const FIXED_DT = 1 / 60;

const params = new URLSearchParams(location.search);
const demoMode = params.get('demo') === '1' || params.has('shot');
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? DEMO.fixedSeed);
const shotSeconds = Number(params.get('t') ?? DEMO.defaultSeconds);
const dumpState = params.get('state') === '1';
globalThis.__redtest = params.get('redtest') === '1';
globalThis.__redprobe = params.get('redtest') === '1';

const canvas = document.getElementById('stage');
const fallback = document.getElementById('fallback');
if (!canvas || !canvas.getContext) {
  if (fallback) fallback.hidden = false;
  throw new Error('canvas unavailable');
}
const ctx = canvas.getContext('2d');

export function createGame(seedValue) {
  const rng = new Rng(seedValue >>> 0);
  const game = {
    mode: demoMode ? 'playing' : 'title',  // title | playing | warp | end
    seed: seedValue >>> 0,
    rng,
    time: 0,
    missionTime: 0,
    sectorIndex: 0,
    sector: generateSector(0),
    ship: createShip(320, 380),
    cam: createCamera(),
    scanner: createScanner(),
    hazards: createHazards(rng),
    particles: [],
    score: 0,
    discoveries: 0,
    totalMapped: 0,
    sectorsCleared: 0,
    scanLog: { entries: [], totalDone: 0, totalSites: 0 },
    waypoint: null,
    warpT: 0,
    endReason: null,
    lastWarpBonus: 0,
  };
  refreshCounts(game);
  snapCamera(game.cam, game.ship, game.sector);
  return game;
}

function refreshCounts(game) {
  const { done, total } = progressCounts(game.sector);
  game.scanLog.totalDone = done;
  game.scanLog.totalSites = total;
  const scannables = game.sector.sites.filter((s) => s.type !== 'buoy');
  game.sector.beacon.awake = scannables.every((s) => s.scanned);
}

function emitParticles(game, x, y, count, color, spread, speed) {
  for (let i = 0; i < count; i++) {
    const a = game.rng.range(0, Math.PI * 2);
    const v = game.rng.range(speed * 0.3, speed);
    game.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: game.rng.range(0.4, 1.1) * spread,
      maxLife: spread,
      size: game.rng.range(1.4, 3.6),
      color,
    });
  }
}

function logDiscovery(game, site, tag) {
  game.scanLog.entries.unshift({
    name: site.name,
    tag: tag ?? site.tag ?? 'charted at last contact',
    rarity: site.rarity ?? 'common',
  });
  if (game.scanLog.entries.length > 8) game.scanLog.entries.length = 8;
  game.discoveries += 1;
}

function handleScanEvent(game, event) {
  if (!event) return;
  if (event.kind === 'refuel') {
    refuelShip(game.ship, event.site.fuel);
    playRefuel(game.audio);
    emitParticles(game, game.ship.x, game.ship.y, 26, 'rgba(90,209,255,0.9)', 1, 160);
    game.score += 60;
    return;
  }
  const gain = scoreForScan(event.site, game.sector);
  game.score += gain;
  logDiscovery(game, event.site, event.tag);
  playDiscovery(game.audio, event.site.rarity);
  emitParticles(game, event.site.x, event.site.y, 34, 'rgba(85,230,193,0.9)', 1, 210);
  refreshCounts(game);
}

function handleHazardEvents(game, events) {
  for (const event of events) {
    if (event.kind === 'flare-warn') playAlarm(game.audio);
    if (event.kind === 'rock-hit' && damageShip(game.ship, HAZARDS.asteroidDamage)) {
      playHit(game.audio);
      emitParticles(game, game.ship.x, game.ship.y, 20, 'rgba(255,93,108,0.9)', 0.8, 240);
    }
    if (event.kind === 'flare-burn' && damageShip(game.ship, 5)) {
      emitParticles(game, game.ship.x, game.ship.y, 14, 'rgba(255,150,90,0.9)', 0.7, 180);
    }
  }
}

function engineTrail(game) {
  const ship = game.ship;
  if (ship.engineGlow < 0.06) return;
  const back = ship.heading + Math.PI;
  game.particles.push({
    x: ship.x + Math.cos(back) * 16,
    y: ship.y + Math.sin(back) * 16,
    vx: Math.cos(back) * 90 + ship.vx * 0.2,
    vy: Math.sin(back) * 90 + ship.vy * 0.2,
    life: 0.5,
    maxLife: 0.5,
    size: 2 + ship.throttle * 3,
    color: ship.boosting ? 'rgba(150,235,255,0.9)' : 'rgba(255,170,90,0.85)',
  });
}

function endGame(game, reason) {
  game.mode = 'end';
  game.endReason = reason;
  playGameOver(game.audio);
}

function stepGame(game, input, dt) {
  game.time += dt;
  if (game.mode === 'playing') game.missionTime += dt;

  if (game.mode === 'warp') {
    game.warpT += dt;
    if (game.warpT >= 1.6) {
      game.sectorIndex += 1;
      game.sectorsCleared += 1;
      game.sector = generateSector(game.sectorIndex + (game.seed % 7));
      game.ship = createShip(320, 380);
      game.ship.fuel = Math.min(SHIP.fuelMax, game.ship.fuel + SHIP.respawnFuelBonus);
      game.scanLog.entries = game.scanLog.entries.slice(0, 4);
      game.waypoint = null;
      game.mode = 'playing';
      game.warpT = 0;
      refreshCounts(game);
      snapCamera(game.cam, game.ship, game.sector);
    }
    return;
  }
  if (game.mode !== 'playing') return;

  stepShip(game.ship, input, dt);
  applyWorldBounds(game.ship, game.sector);
  followCamera(game.cam, game.ship, game.sector, dt);
  engineTrail(game);

  const scanEvent = stepScan(game.scanner, game.ship, game.sector, dt, input.scan, game.rng);
  handleScanEvent(game, scanEvent);

  const hazardEvents = stepHazards(game.hazards, dt, game.sector, game.sector, game.ship, game.rng);
  handleHazardEvents(game, hazardEvents);
  if (game.hazards.shake > 0) game.cam.shake = Math.max(game.cam.shake, game.hazards.shake * 0.8);

  if (game.sector.beacon.awake) {
    const b = game.sector.beacon;
    if (Math.hypot(b.x - game.ship.x, b.y - game.ship.y) < b.radius) {
      const bonus = SCORING.perSectorCleared + Math.round(game.ship.fuel * SCORING.perFuelLeftOnExit);
      game.score += bonus;
      game.lastWarpBonus = bonus;
      game.mode = 'warp';
      game.warpT = 0;
      playWarp(game.audio);
    }
  }

  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.985;
    p.vy *= 0.985;
    p.life -= dt;
    if (p.life <= 0) game.particles.splice(i, 1);
  }

  if (game.ship.hull <= 0) endGame(game, 'hull');
  else if (game.ship.fuel <= 0 && Math.hypot(game.ship.vx, game.ship.vy) < 12) endGame(game, 'fuel');

  setThrustLevel(game.audio, game.ship.throttle);
}

function renderFrame(game, input) {
  drawBackground(ctx, game.cam, game.sector, game.time);
  drawWorld(ctx, game.cam, game.sector, game.ship, { time: game.time, scanner: game.scanner, waypoint: game.waypoint });
  drawParticles(ctx, game.cam, game.particles);
  drawFlare(ctx, game.cam, game.hazards.flare, game.sector, game.time);
  if (game.mode === 'playing') drawScanRadiusGhost(ctx, game.cam, game.ship);
  drawHud(ctx, game);
  if (game.mode === 'title') drawTitleScreen(ctx, game.time);
  if (game.mode === 'warp') drawWarpFlash(ctx, game.warpT / 1.6);
  if (game.mode === 'end') drawGameOverScreen(ctx, game, game.endReason, game.time);
  if (shot === 'start' || shot === 'play' || shot === 'scan' || shot === 'end') {
    ctx.fillStyle = 'rgba(232,240,248,0.9)';
    ctx.font = '600 12px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
  }
}

function stateDump(game) {
  return {
    mode: game.mode,
    time: Math.round(game.missionTime * 10) / 10,
    score: Math.floor(game.score),
    fuel: Math.round(game.ship.fuel),
    hull: Math.round(game.ship.hull),
    mapped: game.scanLog.totalDone + '/' + game.scanLog.totalSites,
    scanTarget: game.scanner.target ? game.scanner.target.name : null,
    scanProgress: Math.round(game.scanner.progress * 100) / 100,
    logTop: game.scanLog.entries[0] ? game.scanLog.entries[0].name : null,
    logCount: game.scanLog.entries.length,
    beaconAwake: game.sector.beacon.awake,
    debug: { ...(globalThis.__apoDebug ?? null), ...(globalThis.__pxDebug ?? null) },
    nearestWork: (() => {
      let best = null; let bd = Infinity;
      for (const s of game.sector.sites) {
        if ((s.type !== 'buoy' && s.scanned) || (s.type === 'buoy' && s.used)) continue;
        const d = Math.hypot(s.x - game.ship.x, s.y - game.ship.y);
        if (d < bd) { bd = d; best = s; }
      }
      return best ? { type: best.type, d: Math.round(bd) } : null;
    })(),
  };
}

// boot() is the entry path for every mode: live play, ?demo=1 autopilot, and ?shot=NAME&t=SECONDS single-frame capture used by the screenshots in screenshots/.
function boot() {
  const game = createGame(seed);
  game.audio = createAudio(params.get('mute') === '1');
  const input = inputFor(game);

  if (shot || dumpState) {
    // Shot mode: fast-forward deterministically, then paint once and hold.
    if (shot === 'title' || shot === 'start') {
      game.mode = 'title';
      game.missionTime = 0;
    }
    const frames = shot === 'title' || shot === 'start'
      ? 60
      : Math.round(shotSeconds / FIXED_DT);
    for (let i = 0; i < frames; i++) {
      const ai = demoMode ? stepAutopilot(game.hazards, game.ship, game.sector, game.time) : input;
      stepGame(game, ai, FIXED_DT);
    }
    renderFrame(game, input);
    if (params.get('px') === '1') {
      const cv = document.getElementById('stage');
      const g2 = cv.getContext('2d');
      const sx = (game.ship.x - game.cam.x) * game.cam.zoom;
      const sy = (game.ship.y - game.cam.y) * game.cam.zoom;
      const r = 50;
      let bright = 0; let maxr = 0; let maxg = 0; let maxb = 0;
      if (params.get('dbgbox') === '1') {
        g2.fillStyle = 'rgb(255,0,255)';
        g2.fillRect(sx - 15, sy - 15, 30, 30);
      }
      const img = g2.getImageData(Math.max(0, sx - r), Math.max(0, sy - r), r * 2, r * 2).data;
      for (let i = 0; i < img.length; i += 4) {
        if (img[i] > 180 && img[i + 1] > 200 && img[i + 2] > 220) bright++;
        if (img[i] > maxr) maxr = img[i];
        if (img[i + 1] > maxg) maxg = img[i + 1];
        if (img[i + 2] > maxb) maxb = img[i + 2];
      }
      globalThis.__pxDebug = { px: { sx: Math.round(sx), sy: Math.round(sy), bright, maxr, maxg, maxb, zoom: game.cam.zoom } };
      if (params.get('full') === '1') {
        const all = g2.getImageData(0, 0, 1280, 800).data;
        let n = 0; let fx = -1; let fy = -1; let rs = 0; let gs = 0; let bs = 0;
        for (let y = 0; y < 800 && n < 400; y++) {
          for (let x = 0; x < 1280 && n < 400; x++) {
            const i = (y * 1280 + x) * 4;
            if (all[i] > 200 && all[i + 1] > 230 && all[i + 2] > 240) { n++; rs += x; gs += y; bs += all[i + 1]; if (fx < 0) { fx = x; fy = y; } }
          }
        }
        globalThis.__pxDebug.white = { n, firstX: fx, firstY: fy, avgX: n ? Math.round(rs / n) : -1, avgY: n ? Math.round(gs / n) : -1 };
        globalThis.__pxDebug.head = { h: game.ship.heading, ok: Number.isFinite(game.ship.heading) };
        if (globalThis.__redprobe) {
          let rn = 0; let rfx = -1; let rfy = -1;
          for (let y = 0; y < 800 && rn < 2000; y++) {
            for (let x = 0; x < 1280 && rn < 2000; x++) {
              const i = (y * 1280 + x) * 4;
              if (all[i] > 200 && all[i + 1] > 200 && all[i + 2] < 60) { rn++; if (rfx < 0) { rfx = x; rfy = y; } }
            }
          }
          globalThis.__pxDebug.red = { n: rn, firstX: rfx, firstY: rfy };
        }
      }
    }
    if (dumpState) document.title = 'CARTO_STATE ' + JSON.stringify(stateDump(game));
    return;
  }

  let last = performance.now();
  let acc = 0;
  const loop = (now) => {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    const clicks = consumeClicks(input);
    if (clicks.mute) setMuted(game.audio, !game.audio.muted);
    if (game.mode === 'title' && (clicks.enter || clicks.clicked)) game.mode = 'playing';
    if (game.mode === 'end' && (clicks.restart || clicks.enter)) {
      Object.assign(game, createGame(seed));
      game.audio = game.audio;
    }
    if (clicks.clicked && game.mode === 'playing' && input.aimScreen) {
      game.waypoint = screenToWorld(game.cam, input.aimScreen);
    }
    while (acc >= FIXED_DT) {
      const ai = game.mode === 'playing' && demoMode
        ? stepAutopilot(game.hazards, game.ship, game.sector, game.time)
        : input;
      if (input.aimScreen) input.aim = screenToWorld(game.cam, input.aimScreen);
      stepGame(game, ai, FIXED_DT);
      acc -= FIXED_DT;
    }
    renderFrame(game, input);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function inputFor(game) {
  const input = createInput(canvas);
  input.aim = null;
  return input;
}

boot();

window.addEventListener('error', (event) => {
  document.title = 'CARTO_ERR ' + event.message.slice(0, 160);
});
