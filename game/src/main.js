// Boot: wire canvas, modules, and the loop. Live mode reads Input; demo mode
// (?demo=1&t=SECONDS) replays a fixed seed on the Autopilot with fixed dt
// steps only, so every run renders the same frames at the same t.

import { VIEW, FONT } from './config.js';
import { Game } from './game.js';
import { Camera } from './camera.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { Autopilot } from './autopilot.js';
import { drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { drawTitle, drawGameOver } from './screens.js';

const canvas = document.getElementById('stage') || document.querySelector('canvas');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const demo = params.get('demo') === '1';
const demoT = Math.max(0, Number(params.get('t')) || 0);
const DEMO_DT = 1 / 60;

const game = new Game(demo ? 0xD1CE : 20261204);
const cam = new Camera(game.ship.x, game.ship.y);
const input = new Input(canvas);
const audio = new Audio();
const autopilot = new Autopilot();
game.cam = cam;
game.audio = audio;

if (demo) game.state = 'play';
window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
window.addEventListener('keydown', () => audio.unlock(), { once: true });

function controlsFor() {
  if (demo) {
    if (game.state === 'over') game.restart();
    return autopilot.step(game, DEMO_DT);
  }
  const c = input.read();
  if (c.begin) game.begin();
  if (c.restart && game.state === 'over') game.restart();
  if (c.pause && game.state === 'play') game.paused = !game.paused;
  if (c.mute) audio.muted = !audio.muted;
  return c;
}

function drawFrame() {
  if (game.state === 'title') {
    drawTitle(ctx, game.time);
  } else {
    drawWorld(ctx, game, cam);
    drawHud(ctx, game);
    if (game.state === 'over') drawGameOver(ctx, game);
    if (game.paused && game.state === 'play') {
      ctx.fillStyle = 'rgba(5,7,13,0.6)';
      ctx.fillRect(0, 0, VIEW.w, VIEW.h);
      ctx.fillStyle = '#dfe8f2';
      ctx.font = `bold 28px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED — ESC TO RESUME', VIEW.w / 2, VIEW.h / 2);
      ctx.textAlign = 'left';
    }
  }
}

// Fixed-step loop: physics always advances in DEMO_DT slices. In live mode the
// accumulator absorbs real time; in demo mode exactly one slice runs per rAF,
// so the state at t=N is a pure function of the seed.
let acc = 0;
let last = performance.now();

function frame(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  cam.follow(game.ship, elapsed);
  const c = controlsFor();
  if (demo) {
    game.step(DEMO_DT, c);
  } else {
    acc += elapsed;
    while (acc >= DEMO_DT) {
      game.step(DEMO_DT, c);
      acc -= DEMO_DT;
    }
  }
  audio.engine(game.ship.throttle, game.ship.boosting);
  drawFrame();
  input.endFrame();
  requestAnimationFrame(frame);
}

// Demo fast-forward: burn the pre-roll so ?t=25 shows the world at 25s
// immediately, then continue stepping normally from there.
if (demo && demoT > 0) {
  const steps = Math.min(3600, Math.round(demoT / DEMO_DT));
  for (let i = 0; i < steps; i++) {
    game.step(DEMO_DT, controlsFor());
    cam.follow(game.ship, DEMO_DT);
  }
}

requestAnimationFrame(frame);
