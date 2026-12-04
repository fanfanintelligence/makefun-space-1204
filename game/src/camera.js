// camera.js — a smoothed follow camera with screen shake, plus the
// world<->screen transforms every renderer shares.

import { VIEW } from './config.js';

export function createCamera() {
  return { x: 0, y: 0, zoom: 1, shake: 0, shakeSeed: 0 };
}

export function snapCamera(cam, ship, world) {
  cam.x = clamp(ship.x - VIEW.width / 2 / cam.zoom, 0, world.width - VIEW.width / cam.zoom);
  cam.y = clamp(ship.y - VIEW.height / 2 / cam.zoom, 0, world.height - VIEW.height / cam.zoom);
}

export function followCamera(cam, ship, world, dt) {
  const targetX = clamp(ship.x - VIEW.width / 2 / cam.zoom, 0, Math.max(0, world.width - VIEW.width / cam.zoom));
  const targetY = clamp(ship.y - VIEW.height / 2 / cam.zoom, 0, Math.max(0, world.height - VIEW.height / cam.zoom));
  const ease = Math.min(1, 5.5 * dt);
  cam.x += (targetX - cam.x) * ease;
  cam.y += (targetY - cam.y) * ease;
  cam.shake = Math.max(0, cam.shake - dt * 2.4);
  cam.shakeSeed += dt * 60;
}

// shakeOffset gives the renderer a deterministic wobble for hits and flares.
export function shakeOffset(cam) {
  if (cam.shake <= 0.001) return { x: 0, y: 0 };
  const a = cam.shakeSeed * 12.9898;
  const b = cam.shakeSeed * 78.233;
  const s = cam.shake * 9;
  return {
    x: Math.sin(a) * s,
    y: Math.cos(b) * s,
  };
}

export function worldToScreen(cam, p) {
  return { x: (p.x - cam.x) * cam.zoom, y: (p.y - cam.y) * cam.zoom };
}

export function screenToWorld(cam, p) {
  return { x: p.x / cam.zoom + cam.x, y: p.y / cam.zoom + cam.y };
}

export function onScreen(cam, p, pad) {
  const s = worldToScreen(cam, p);
  return s.x > -pad && s.x < VIEW.width + pad && s.y > -pad && s.y < VIEW.height + pad;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}
