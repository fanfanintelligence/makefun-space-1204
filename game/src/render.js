// render.js — everything that touches the canvas below the HUD: parallax
// starfield, nebulae, planets with bands/rings/terminators, asteroid shoals,
// derelicts, fuel buoys, the warp beacon, the cutter with its engine
// particles, scan rings, flare bands and the waypoint line.

import { VIEW, PALETTE, SHIP } from './config.js';
import { onScreen, worldToScreen, shakeOffset } from './camera.js';

function withShake(ctx, cam, draw) {
  const s = shakeOffset(cam);
  ctx.save();
  ctx.translate(s.x, s.y);
  draw();
  ctx.restore();
}

export function drawBackground(ctx, cam, sector, time) {
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  for (const blob of sector.nebulae) {
    if (!onScreen(cam, blob, blob.radius)) continue;
    const p = worldToScreen(cam, blob);
    const r = blob.radius * cam.zoom;
    const g = ctx.createRadialGradient(p.x, p.y, r * 0.1, p.x, p.y, r);
    g.addColorStop(0, `hsla(${blob.hue}, 70%, 55%, ${blob.alpha})`);
    g.addColorStop(0.6, `hsla(${blob.hue + 20}, 65%, 40%, ${blob.alpha * 0.5})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  }

  for (const layer of sector.starfield) {
    const par = layer.parallax;
    for (const star of layer.stars) {
      const sx = (star.x - cam.x * par) % VIEW.width;
      const sy = (star.y - cam.y * par) % VIEW.height;
      const x = sx < 0 ? sx + VIEW.width : sx;
      const y = sy < 0 ? sy + VIEW.height : sy;
      const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + star.twinkle);
      ctx.fillStyle = star.warm
        ? `rgba(255, 210, 160, ${tw})`
        : `rgba(190, 220, 255, ${tw * 0.9})`;
      const size = star.size * tw;
      ctx.fillRect(x, y, size, size);
    }
  }
}

function planetBody(ctx, planet, time) {
  const r = planet.radius;
  if (planet.ringed) {
    ctx.save();
    ctx.rotate(-0.5);
    ctx.strokeStyle = `hsla(${planet.hue + 30}, 40%, 70%, 0.5)`;
    ctx.lineWidth = r * 0.16;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.9, r * 0.55, 0.1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.2, 0, 0, r);
  const light = planet.kind === 'ice' ? 78 : planet.kind === 'gas' ? 62 : 55;
  g.addColorStop(0, `hsl(${planet.hue}, 55%, ${light + 14}%)`);
  g.addColorStop(0.55, `hsl(${planet.hue}, 48%, ${light - 12}%)`);
  g.addColorStop(1, `hsl(${planet.hue - 12}, 45%, ${Math.max(8, light - 40)}%)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  if (planet.kind === 'gas' || planet.kind === 'oceanic') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    for (let i = -3; i <= 3; i++) {
      const y = i * r * 0.3 + Math.sin(time * planet.spin + i) * 3;
      ctx.fillStyle = `hsla(${planet.hue + i * 9}, 50%, ${46 + i * 5}%, 0.28)`;
      ctx.fillRect(-r, y - r * 0.09, r * 2, r * 0.18);
    }
    ctx.restore();
  }

  if (planet.kind === 'rocky' || planet.kind === 'volcanic') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    for (let i = 0; i < 8; i++) {
      const a = planet.wobble + i * 2.4;
      const d = r * (0.25 + (i % 3) * 0.22);
      ctx.fillStyle = `hsla(${planet.hue}, 30%, ${30 + (i % 4) * 6}%, 0.5)`;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d * 0.8, r * (0.08 + (i % 3) * 0.05), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Terminator: the night side, always away from the system's star at west.
  const shade = ctx.createLinearGradient(-r, -r, r, r);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(0.55, 'rgba(0,0,0,0.1)');
  shade.addColorStop(1, 'rgba(2,4,10,0.72)');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlanetLabel(ctx, planet, scanned) {
  const r = planet.radius;
  ctx.font = '600 13px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = scanned ? PALETTE.accent : PALETTE.text;
  const label = scanned ? planet.name : planet.name + '  ?';
  ctx.fillText(label, 0, -r - 14);
  if (!scanned) {
    ctx.font = '500 10px ui-monospace, Menlo, monospace';
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText('HOLD SPACE TO SURVEY', 0, -r - 1);
  }
}

function drawAsteroids(ctx, site, time) {
  for (const rock of site.rocks) {
    const x = rock.ox;
    const y = rock.oy;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.seed + time * rock.drift * 0.4);
    ctx.fillStyle = '#4a4f5e';
    ctx.strokeStyle = '#6b7284';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const pts = 7;
    for (let i = 0; i < pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const w = rock.size * (0.72 + 0.35 * Math.abs(Math.sin(rock.seed + i * 3.1)));
      const px = Math.cos(a) * w;
      const py = Math.sin(a) * w;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawDerelict(ctx, site) {
  ctx.save();
  ctx.rotate(site.tilt);
  ctx.fillStyle = '#3a4254';
  ctx.strokeStyle = '#8b96ad';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-34, 8);
  ctx.lineTo(-12, -14);
  ctx.lineTo(22, -10);
  ctx.lineTo(34, 6);
  ctx.lineTo(10, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.danger;
  ctx.fillRect(-4, -6, 6, 3);
  ctx.restore();
}

function drawBuoy(ctx, site, time) {
  const pulse = 0.6 + 0.4 * Math.sin(time * 3 + site.pulse);
  ctx.strokeStyle = site.used ? '#51607a' : PALETTE.fuel;
  ctx.fillStyle = site.used ? 'rgba(90,209,255,0.12)' : `rgba(90, 209, 255, ${0.25 * pulse})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 12 + pulse * 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = site.used ? '#51607a' : PALETTE.fuel;
  ctx.font = '700 9px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('FUEL', 0, 3);
}

function drawBeacon(ctx, beacon, time) {
  const s = 30 + Math.sin(time * 2) * 3;
  ctx.strokeStyle = beacon.awake ? PALETTE.accent : '#3d4c66';
  ctx.fillStyle = beacon.awake ? `rgba(85, 230, 193, ${0.2 + 0.1 * Math.sin(time * 5)})` : 'rgba(60,80,110,0.15)';
  ctx.lineWidth = 3;
  ctx.save();
  ctx.rotate(beacon.spin + time * (beacon.awake ? 1.4 : 0.2));
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    ctx.moveTo(Math.cos(a) * s, Math.sin(a) * s);
    ctx.lineTo(Math.cos(a + 2.1) * s, Math.sin(a + 2.1) * s);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.font = '700 11px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = beacon.awake ? PALETTE.accent : PALETTE.dim;
  ctx.fillText(beacon.awake ? 'WARP BEACON ONLINE' : 'WARP BEACON DORMANT', 0, -s - 16);
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.heading);
  ctx.scale(2.4, 2.4);
  if (ship.engineGlow > 0.02) {
    const flame = 20 + ship.engineGlow * 30 + (ship.boosting ? 22 : 0);
    const fg = ctx.createLinearGradient(-14, 0, -14 - flame, 0);
    fg.addColorStop(0, ship.boosting ? 'rgba(140,230,255,0.95)' : 'rgba(255,190,110,0.9)');
    fg.addColorStop(1, 'rgba(255,90,60,0)');
    ctx.fillStyle = fg;
    ctx.shadowColor = 'rgba(255,150,80,0.85)';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-14 - flame, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.fillStyle = '#eaf6ff';
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(22, 0);          // bow point
  ctx.lineTo(4, -8);
  ctx.lineTo(-12, -12);       // left fin
  ctx.lineTo(-8, -3);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-8, 3);
  ctx.lineTo(-12, 12);        // right fin
  ctx.lineTo(4, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#213244';
  ctx.beginPath();
  ctx.ellipse(8, 0, 5, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // A quiet accent ring + YOU callout so the cutter is always findable.
  // Invulnerability pulses on the ring instead of hiding the hull.
  const flick = ship.invuln > 0 && Math.sin(ship.invuln * 30) > 0;
  ctx.strokeStyle = flick ? 'rgba(255, 120, 100, 0.9)' : 'rgba(85, 230, 193, 0.65)';
  ctx.lineWidth = flick ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, 42 + 2 * Math.sin((time ?? 0) * 3), 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '700 11px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(85, 230, 193, 0.9)';
  ctx.fillText('MV QUILL (YOU)', ship.x, ship.y + 62);
}

export function drawParticles(ctx, cam, particles) {
  for (const p of particles) {
    const s = worldToScreen(cam, p);
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(s.x - p.size / 2, s.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

export function drawWorld(ctx, cam, sector, ship, state) {
  const time = state.time;
  withShake(ctx, cam, () => {
    ctx.save();
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    for (const site of sector.sites) {
      if (!onScreen(cam, site, site.radius + 160)) continue;
      ctx.save();
      ctx.translate(site.x, site.y);
      if (site.type === 'planet') {
        planetBody(ctx, site, time);
        drawPlanetLabel(ctx, site, site.scanned);
      } else if (site.type === 'asteroids') {
        drawAsteroids(ctx, site, time);
        ctx.font = '500 11px ui-monospace, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = site.scanned ? PALETTE.dim : PALETTE.warn;
        ctx.fillText(site.name + (site.scanned ? '' : '  ?'), 0, -site.radius - 8);
      } else if (site.type === 'derelict') {
        drawDerelict(ctx, site);
        ctx.font = '600 11px ui-monospace, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = site.scanned ? PALETTE.accent : PALETTE.text;
        ctx.fillText(site.name, 0, -34);
      } else if (site.type === 'buoy') {
        drawBuoy(ctx, site, time);
      }
      if (state.scanner.target === site && state.scanner.progress > 0) {
        ctx.strokeStyle = PALETTE.accent;
        ctx.lineWidth = 5;
        ctx.shadowColor = PALETTE.accent;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(0, 0, site.radius + 14, -Math.PI / 2, -Math.PI / 2 + state.scanner.progress * Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.font = '700 12px ui-monospace, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = PALETTE.accent;
        ctx.fillText('SCANNING ' + Math.round(state.scanner.progress * 100) + '%', 0, site.radius + 34);
      }
      ctx.restore();
    }

    if (state.waypoint) {
      ctx.strokeStyle = 'rgba(255, 180, 84, 0.55)';
      ctx.setLineDash([7, 9]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ship.x, ship.y);
      ctx.lineTo(state.waypoint.x, state.waypoint.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = PALETTE.warn;
      ctx.beginPath();
      ctx.arc(state.waypoint.x, state.waypoint.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (state.scanner.target && state.scanner.progress > 0) {
      // Bright scan beam + progress ring so "a scan that answers" reads on screen.
      ctx.strokeStyle = 'rgba(85, 230, 193, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ship.x, ship.y);
      ctx.lineTo(state.scanner.target.x, state.scanner.target.y);
      ctx.stroke();
    }
    drawBeacon(ctx, sector.beacon, time);
    drawShip(ctx, ship, time);
    ctx.restore();
  });
}

// drawFlareBand renders the telegraph (warn) or the front (sweep) of a flare.
export function drawFlare(ctx, cam, flare, world, time) {
  if (!flare) return;
  const b = flare.band;
  let travel = null;
  if (flare.phase === 'sweep') {
    travel = (b.vertical ? world.width : world.height) * ((flare.t / 1.6) * 1.4 - 0.2);
  }
  ctx.save();
  ctx.globalAlpha = flare.phase === 'warn' ? 0.16 + 0.1 * Math.sin(time * 10) : 0.5;
  const grad = ctx.createLinearGradient(0, 0, b.vertical ? VIEW.width : 0, b.vertical ? 0 : VIEW.height);
  grad.addColorStop(0, 'rgba(255,90,60,0)');
  grad.addColorStop(0.5, flare.phase === 'warn' ? 'rgba(255,180,84,0.8)' : 'rgba(255,120,90,1)');
  grad.addColorStop(1, 'rgba(255,90,60,0)');
  ctx.fillStyle = grad;
  if (b.vertical) {
    const half = (b.width / world.width) * VIEW.width / 2;
    const cx = travel === null ? ((b.pos / world.width) * VIEW.width - cam.x * cam.zoom)
      : ((travel / world.width) * world.width - cam.x) * cam.zoom;
    ctx.fillRect(cx - half, 0, half * 2, VIEW.height);
  } else {
    const half = (b.width / world.height) * VIEW.height / 2;
    const cy = travel === null ? ((b.pos / world.height) * VIEW.height - cam.y * cam.zoom)
      : ((travel / world.height) * world.height - cam.y) * cam.zoom;
    ctx.fillRect(0, cy - half, VIEW.width, half * 2);
  }
  ctx.restore();
}

export function drawScanRadiusGhost(ctx, cam, ship) {
  const s = worldToScreen(cam, ship);
  ctx.strokeStyle = 'rgba(85, 230, 193, 0.14)';
  ctx.setLineDash([4, 8]);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(s.x, s.y, SHIP.scanRadius * cam.zoom, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}
