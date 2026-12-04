// World rendering in screen space via the camera. Starfield is a one-time
// seeded Rng sample (cached module-level, so identical on every run), then
// planets, sites by kind, hazards, the ship, and the scan beam.

import { VIEW, WORLD, PALETTE, SHIP, FONT } from './config.js';
import { Rng } from './rng.js';

let starCache = null;
const PARALLAX = 0.25;

function starfield() {
  if (starCache) return starCache;
  const r = new Rng(0xC0FFEE);
  starCache = [];
  for (let i = 0; i < 320; i++) {
    starCache.push({
      x: r.range(0, WORLD.w),
      y: r.range(0, WORLD.h),
      s: r.range(0.6, 2.2),
      bright: r.range(0.2, 1),
      depth: r.range(0.15, 1),
    });
  }
  return starCache;
}

function drawStars(ctx, cam) {
  for (const s of starfield()) {
    // Deeper stars parallax less; wrap in screen space so the field is endless.
    const px = ((s.x - cam.x * s.depth * PARALLAX) % VIEW.w + VIEW.w) % VIEW.w;
    const py = ((s.y - cam.y * s.depth * PARALLAX) % VIEW.h + VIEW.h) % VIEW.h;
    ctx.globalAlpha = s.bright * (0.5 + 0.5 * Math.sin(cam.t * 2 + s.x));
    ctx.fillStyle = s.bright > 0.75 ? PALETTE.starBright : PALETTE.star;
    ctx.fillRect(px, py, s.s, s.s);
  }
  ctx.globalAlpha = 1;
}

function drawPlanets(ctx, cam, planets) {
  for (const p of planets) {
    const sp = cam.worldToScreen(p.x, p.y);
    if (sp.x < -p.r - 80 || sp.x > VIEW.w + p.r + 80 || sp.y < -p.r - 80 || sp.y > VIEW.h + p.r + 80) continue;
    const g = ctx.createRadialGradient(sp.x - p.r * 0.35, sp.y - p.r * 0.35, p.r * 0.1, sp.x, sp.y, p.r);
    g.addColorStop(0, `hsl(${p.hue}, 45%, 52%)`);
    g.addColorStop(1, `hsl(${p.hue}, 55%, 12%)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    if (p.ring) {
      ctx.strokeStyle = `hsla(${p.hue}, 40%, 70%, 0.4)`;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, p.r * 1.5, p.r * 0.45, -0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.dim;
    for (let m = 0; m < p.moons; m++) {
      const a = cam.t * (0.4 + m * 0.13) + m * 2.1;
      ctx.beginPath();
      ctx.arc(sp.x + Math.cos(a) * p.r * 1.9, sp.y + Math.sin(a) * p.r * 0.8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSite(ctx, cam, s, time) {
  const sp = cam.worldToScreen(s.x, s.y);
  if (sp.x < -60 || sp.x > VIEW.w + 60 || sp.y < -60 || sp.y > VIEW.h + 60) return;
  const color = { anomaly: PALETTE.anomaly, wreck: PALETTE.wreck, gas: PALETTE.gas, beacon: PALETTE.beacon, ruin: PALETTE.ruin }[s.kind] || PALETTE.text;
  ctx.globalAlpha = s.surveyed ? 0.35 : 1;

  if (s.kind === 'beacon') {
    const glow = 0.5 + 0.5 * Math.sin(time * 2.4 + s.x);
    const g = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, 26 + glow * 10);
    g.addColorStop(0, 'rgba(255, 209, 102, 0.8)');
    g.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, 26 + glow * 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.kind === 'anomaly') {
    const pulse = 0.6 + 0.4 * Math.sin(time * 3.1 + s.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, s.radius * (0.7 + pulse * 0.5), 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  } else if (s.kind === 'gas') {
    ctx.fillStyle = 'rgba(63, 191, 143, 0.28)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(sp.x + Math.sin(time + i * 2.1) * 6, sp.y + Math.cos(time * 0.8 + i) * 5, s.radius - i * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.kind === 'ruin') {
    ctx.fillStyle = color;
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.rotate(time * 0.2);
    for (let i = 0; i < 4; i++) ctx.fillRect(-s.radius + i * 11, -3 + (i % 2) * 8, 8, 4);
    ctx.restore();
  } else {
    ctx.strokeStyle = color;
    ctx.strokeRect(sp.x - s.radius, sp.y - s.radius * 0.6, s.radius * 2, s.radius * 1.2);
  }

  if (!s.surveyed && s.kind !== 'beacon') {
    ctx.strokeStyle = 'rgba(87, 230, 200, 0.4)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, SHIP.scanRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `10px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(s.name.toUpperCase(), sp.x, sp.y - s.radius - 10);
    ctx.textAlign = 'left';
  }
  ctx.globalAlpha = 1;
  ctx.lineWidth = 1;
}

function drawHazards(ctx, cam, hazards, time) {
  for (const h of hazards.items) {
    const sp = cam.worldToScreen(h.x, h.y);
    if (sp.x < -200 || sp.x > VIEW.w + 200 || sp.y < -200 || sp.y > VIEW.h + 200) continue;
    if (h.kind === 'storm') {
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(h.rot);
      const g = ctx.createRadialGradient(0, 0, h.r * 0.15, 0, 0, h.r);
      g.addColorStop(0, 'rgba(122, 79, 208, 0.38)');
      g.addColorStop(1, 'rgba(122, 79, 208, 0.06)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, h.r, h.r * h.aspect, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(180, 140, 255, 0.35)';
      for (let i = 0; i < 3; i++) {
        const a = time * 1.5 + i * 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, h.r * (0.4 + i * 0.2), a, a + 1.1);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(h.rot);
      ctx.fillStyle = PALETTE.wreck;
      ctx.beginPath();
      ctx.moveTo(-h.r, 0);
      ctx.lineTo(0, -h.r * 0.55);
      ctx.lineTo(h.r * 0.8, -h.r * 0.15);
      ctx.lineTo(h.r * 0.45, h.r * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawShip(ctx, cam, ship) {
  const sp = cam.worldToScreen(ship.x, ship.y);
  ctx.save();
  ctx.translate(sp.x, sp.y);
  ctx.rotate(ship.heading);
  if (ship.throttle > 0.02) {
    const flame = 10 + ship.throttle * 16 + (ship.boosting ? 10 : 0);
    ctx.fillStyle = PALETTE.thruster;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(-SHIP.radius - 2, 0);
    ctx.lineTo(-SHIP.radius - flame, -4);
    ctx.lineTo(-SHIP.radius - flame, 4);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = ship.invuln > 0 ? PALETTE.scan : PALETTE.hull;
  ctx.strokeStyle = PALETTE.hullTrim;
  ctx.beginPath();
  ctx.moveTo(SHIP.radius + 4, 0);
  ctx.lineTo(-SHIP.radius, -SHIP.radius * 0.7);
  ctx.lineTo(-SHIP.radius * 0.5, 0);
  ctx.lineTo(-SHIP.radius, SHIP.radius * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawScanBeam(ctx, cam, ship, target) {
  const a = cam.worldToScreen(ship.x, ship.y);
  const b = cam.worldToScreen(target.x, target.y);
  ctx.strokeStyle = PALETTE.scan;
  ctx.globalAlpha = 0.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

export function drawWorld(ctx, game, cam) {
  ctx.fillStyle = PALETTE.void;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  drawStars(ctx, cam);
  drawPlanets(ctx, cam, game.sector.planets);
  drawHazards(ctx, cam, game.sector.hazards, game.time);
  for (const s of game.sector.sites) drawSite(ctx, cam, s, game.time);
  const target = game.scanner.target(game.sector.sites);
  if (target) drawScanBeam(ctx, cam, game.ship, target);
  drawShip(ctx, cam, game.ship);
}
