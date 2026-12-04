// Entry point: fixed-timestep loop, URL boot params, wiring for all modules.

import { VIEW, SHIP, PALETTE, FONT } from './config.js';
import { Game } from './game.js';
import { Camera } from './camera.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { Autopilot } from './autopilot.js';
import { drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { drawTitle, drawGameOver } from './screens.js';

const STEP = 1 / 120;
const DEFAULT_SEED = 20261204;

// boot() is the entry path for every mode: live play, ?demo=1 autopilot, and ?shot=NAME&t=SECONDS single-frame capture used by the screenshots in screenshots/.
function boot() {
  const canvas = document.getElementById('stage');
  const fallback = document.getElementById('fallback');
  if (!canvas || !canvas.getContext) {
    if (fallback) fallback.hidden = false;
    return;
  }
  const ctx = canvas.getContext('2d');

  const params = new URLSearchParams(window.location.search);
  const seed = Number.isFinite(Number(params.get('seed'))) && params.get('seed') !== null
    ? Number(params.get('seed')) : DEFAULT_SEED;
  const shotMode = params.get('shot');            // start | play | scan | end
  const shotT = Math.max(0, Number(params.get('t')) || 0);
  const demo = params.get('demo') === '1' || Boolean(shotMode);
  const stateDump = params.get('state') === '1';

  let mode = demo ? 'playing' : 'title';
  let runIndex = 0;
  let game = new Game(seed);
  const camera = new Camera();
  camera.snapTo(game.ship.x, game.ship.y);
  const input = new Input(canvas);
  const audio = new Audio();
  let pilot = demo ? new Autopilot() : null;

  function restart() {
    runIndex += 1;
    game = new Game(seed + runIndex * 104729);
    camera.snapTo(game.ship.x, game.ship.y);
    camera.shake = 0;
    mode = 'playing';
    if (demo) pilot = new Autopilot();
  }

  // One simulation step with resolved input (autopilot or human).
  function simStep() {
    const controls = pilot
      ? pilot.decide(game)
      : {
        thrust: input.read().thrust,
        boost: input.read().boost,
        turn: input.read().turn,
        scan: input.read().scan,
      };
    game.step(STEP, controls);
    camera.follow(game.ship, STEP);
    audio.setEngine(game.ship.throttle, game.ship.boosting);

    for (const ev of game.events) handleEvent(ev);
    game.events.length = 0;

    if (game.over && mode === 'playing') mode = 'over';
  }

  function handleEvent(ev) {
    if (ev.type === 'surveyed') {
      audio.scanDone();
      camera.addShake(4);
    } else if (ev.type === 'rockHit') {
      audio.boom();
      camera.addShake(12);
    } else if (ev.type === 'warn') {
      audio.stormWarn();
    } else if (ev.type === 'refuel') {
      audio.ping(520, 0.25, 0.09);
    } else if (ev.type === 'jump') {
      audio.jump();
      camera.addShake(18);
    } else if (ev.type === 'sunk') {
      audio.boom();
      camera.addShake(24);
    }
  }

  function paint() {
    drawWorld(ctx, game, camera);
    drawHud(ctx, game);
    if (mode === 'title') drawTitle(ctx, game.time + performance.now() / 1000);
    if (mode === 'over') drawGameOver(ctx, game);
  }

  function publishState() {
    if (!stateDump) return;
    const t = game.scanner.target(game.sector.sites);
    document.title = 'CARTO_STATE ' + JSON.stringify({
      mode,
      time: Math.round(game.time * 10) / 10,
      score: Math.round(game.score),
      fuel: Math.round(game.ship.fuel * 10) / 10,
      hull: Math.round(game.ship.hull * 10) / 10,
      mapped: game.mappedCount(),
      scanTarget: t ? t.name : null,
      scanProgress: Math.round(game.scanner.progress * 100) / 100,
      logTop: game.log.length ? game.log[0].name : null,
      logCount: game.log.length,
    });
  }

  // Shot mode: fast-forward deterministically, then hold one painted frame.
  if (shotMode === 'start') {
    mode = 'title';
  } else if (shotMode) {
    mode = 'playing';
    const steps = Math.round(shotT / STEP);
    for (let i = 0; i < steps && !game.over; i++) simStep();
  }
  if (shotMode) {
    // Publish immediately so headless captures do not race the first rAF.
    paint();
    publishState();
  }

  let last = performance.now();
  let acc = 0;
  let holdingFrame = Boolean(shotMode);

  function frame(now) {
    const dtReal = Math.min(0.25, (now - last) / 1000);
    last = now;

    if (!holdingFrame) {
      const keys = input.read();
      if (keys.mute) audio.toggleMute();
      if (keys.restart) restart();
      if (mode === 'title' && keys.begin) {
        mode = 'playing';
        audio.ensure();
      }
      if (mode === 'playing') {
        acc += dtReal;
        while (acc >= STEP) {
          simStep();
          acc -= STEP;
          if (game.over) break;
        }
      } else {
        camera.follow(game.ship, dtReal);
      }
    }

    paint();
    publishState();
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

window.addEventListener('error', (e) => {
  document.title = 'CARTO_ERR ' + (e.message || 'unknown') + ' @ ' + (e.filename || '?') + ':' + (e.lineno || 0);
});

try {
  boot();
} catch (err) {
  document.title = 'CARTO_ERR boot: ' + (err && err.message ? err.message : String(err));
}
