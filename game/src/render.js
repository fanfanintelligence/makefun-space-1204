// Canvas rendering of the world: nebulae, starfield, sites, hazards, ship.

import { VIEW, WORLD, SHIP, PALETTE, FONT } from './config.js';

function fmt(n) { return String(Math.round(n)); }

export function drawWorld(ctx, game, cam) {
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  const s = (x, y) => cam.worldToScreen(x, y);

  // Nebulae.
  for (const nb of game.sector.nebulae) {
    const p = s(nb.x, nb.y);
    if (p.x < -nb.rx - 200 || p.x > VIEW.w + nb.rx + 200 || p.y < -nb.ry - 200 || p.y > VIEW.h + nb.ry + 200) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(nb.rot);
    ctx.scale(1, nb.ry / nb.rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, nb.rx);
    g.addColorStop(0, `hsla(${nb.hue}, 70%, 55%, ${nb.alpha})`);
    g.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, nb.rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Starfield (twinkle is a pure function of time so shots are stable).
  ctx.fillStyle = PALETTE.starfield;
  for (const st of game.sector.starfield) {
    const p = s(st.x, st.y);
    if (p.x < 0 || p.x > VIEW.w || p.y < 0 || p.y > VIEW.h) continue;
    const a = 0.35 + 0.55 * Math.abs(Math.sin(game.time * 0.7 + st.tw));
    ctx.globalAlpha = a;
    ctx.fillRect(p.x, p.y, st.r, st.r);
  }
  ctx.globalAlpha = 1;

  // World border.
  const tl = s(0, 0);
  ctx.strokeStyle = PALETTE.tealDim;
  ctx.lineWidth = 1;
  ctx.strokeRect(tl.x, tl.y, WORLD.w, WORLD.h);

  for (const site of game.sector.sites) drawSite(ctx, game, cam, site);

  drawStorm(ctx, game, cam);
  drawShip(ctx, game, cam);
  drawScanLinks(ctx, game, cam);
}

function label(ctx, x, y, text, color, align = 'center', size = 11) {
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawSite(ctx, game, cam, site) {
  const p = cam.worldToScreen(site.x, site.y);
  if (p.x < -300 || p.x > VIEW.w + 300 || p.y < -300 || p.y > VIEW.h + 300) return;
  const known = site.surveyed;
  const dimK = known ? 1 : 0.72;

  if (site.kind === 'planet') {
    ctx.save();
    ctx.translate(p.x, p.y);
    if (site.ringed) {
      ctx.strokeStyle = `hsla(${site.ringHue}, 60%, 70%, ${0.55 * dimK})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, site.radius * 1.7, site.radius * 0.55, -0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, site.radius, 0, Math.PI * 2);
    ctx.fillStyle = site.bandColors[0];
    ctx.globalAlpha = dimK;
    ctx.fill();
    ctx.clip();
    const bands = site.bandCount;
    for (let i = 0; i < bands; i++) {
      const y0 = -site.radius + (i / bands) * site.radius * 2 + Math.sin(game.time * site.spin + i) * 3;
      ctx.fillStyle = site.bandColors[i];
      ctx.fillRect(-site.radius, y0, site.radius * 2, (site.radius * 2) / bands);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    label(ctx, p.x, p.y + site.radius * 1.7 + 16, site.name.toUpperCase(), known ? PALETTE.teal : PALETTE.dim);
  } else if (site.kind === 'shoal') {
    for (const rock of site.rocks) {
      const rp = cam.worldToScreen(rock.x, rock.y);
      ctx.save();
      ctx.translate(rp.x, rp.y);
      ctx.rotate(rock.a + rock.seed);
      ctx.fillStyle = known ? '#7d8794' : '#59616e';
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const rr = rock.r * (0.72 + 0.28 * Math.abs(Math.sin(rock.seed + i * 2.1)));
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    label(ctx, p.x, p.y - site.radius - 10, site.name.toUpperCase(), known ? PALETTE.teal : PALETTE.dim);
  } else if (site.kind === 'derelict') {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(site.tilt);
    ctx.strokeStyle = known ? '#9fb0c4' : '#66788d';
    ctx.fillStyle = 'rgba(30,40,55,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    site.verts.forEach((v, i) => {
      const x = Math.cos(v.a) * v.r;
      const y = Math.sin(v.a) * v.r * 0.55;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const blink = Math.sin(game.time * (Math.PI * 2 / site.blinkPeriod)) > 0.7;
    if (blink) {
      ctx.fillStyle = PALETTE.amber;
      ctx.fillRect(-2, -2, 4, 4);
    }
    ctx.restore();
    label(ctx, p.x, p.y - 42, site.name.toUpperCase(), known ? PALETTE.teal : PALETTE.dim);
  } else if (site.kind === 'buoy') {
    const pulse = 0.6 + 0.4 * Math.sin(game.time * 2.4 + site.pulse);
    ctx.strokeStyle = site.fuelLeft > 0 ? PALETTE.amber : '#4c5563';
    ctx.globalAlpha = site.fuelLeft > 0 ? pulse : 0.5;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 20);
    ctx.lineTo(p.x, p.y + 20);
    ctx.stroke();
    ctx.globalAlpha = 1;
    label(ctx, p.x, p.y + 36, site.name.toUpperCase() + (site.fuelLeft > 0 ? ' [FUEL]' : ' [DRY]'), site.fuelLeft > 0 ? PALETTE.amber : PALETTE.dim);
  } else if (site.kind === 'beacon') {
    const on = site.active;
    ctx.strokeStyle = on ? PALETTE.teal : PALETTE.dim;
    ctx.lineWidth = on ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 30 + (on ? 6 * Math.sin(game.time * 3) : 0), 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + game.time * (on ? 0.8 : 0.1);
      ctx.beginPath();
      ctx.moveTo(p.x + Math.cos(a) * 38, p.y + Math.sin(a) * 38);
      ctx.lineTo(p.x + Math.cos(a) * 52, p.y + Math.sin(a) * 52);
      ctx.stroke();
    }
    label(ctx, p.x, p.y + 70, 'WARP BEACON' + (on ? ' — ONLINE' : ' — OFFLINE'), on ? PALETTE.teal : PALETTE.dim);
  }
}

function drawStorm(ctx, game, cam) {
  const st = game.hazards.storm;
  if (!st) return;
  const origin = cam.worldToScreen(st.vertical ? st.pos : 0, st.vertical ? 0 : st.pos);
  const x0 = st.vertical ? origin.x - st.width / 2 : 0;
  const y0 = st.vertical ? 0 : origin.y - st.width / 2;
  const w = st.vertical ? st.width : VIEW.w;
  const h = st.vertical ? VIEW.h : st.width;

  if (st.phase === 'warn') {
    const flick = 0.10 + 0.12 * Math.abs(Math.sin(game.time * 9));
    ctx.fillStyle = `rgba(255, 180, 84, ${flick})`;
    ctx.fillRect(x0, y0, w, h);
    ctx.strokeStyle = PALETTE.amber;
    ctx.setLineDash([10, 8]);
    ctx.strokeRect(x0, y0, w, h);
    ctx.setLineDash([]);
    label(ctx, VIEW.w / 2, 120, '! FLARE STORM INBOUND — CLEAR THE BAND !', PALETTE.amber, 'center', 18);
  } else {
    const g = st.vertical
      ? ctx.createLinearGradient(x0, 0, x0 + w, 0)
      : ctx.createLinearGradient(0, y0, 0, y0 + h);
    g.addColorStop(0, 'rgba(255,120,60,0)');
    g.addColorStop(0.5, 'rgba(255,190,110,0.55)');
    g.addColorStop(1, 'rgba(255,120,60,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x0, y0, w, h);
  }
}

function drawScanLinks(ctx, game, cam) {
  const site = game.scanner.target(game.sector.sites);
  if (!site) return;
  const p = cam.worldToScreen(site.x, site.y);
  const shipP = cam.worldToScreen(game.ship.x, game.ship.y);
  ctx.strokeStyle = 'rgba(85,230,193,0.5)';
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(shipP.x, shipP.y);
  ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // Progress ring around the target + SCANNING NN% label.
  const r = site.radius + 16;
  ctx.strokeStyle = PALETTE.teal;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, -Math.PI / 2, -Math.PI / 2 + game.scanner.progress * Math.PI * 2);
  ctx.stroke();
  label(ctx, p.x, p.y - r - 12, `SCANNING ${fmt(game.scanner.progress * 100)}%`, PALETTE.teal, 'center', 13);
}

function drawShip(ctx, game, cam) {
  const ship = game.ship;
  const p = cam.worldToScreen(ship.x, ship.y);

  // Survey-radius ring the ship always carries.
  ctx.strokeStyle = 'rgba(85,230,193,0.30)';
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(p.x, p.y, SHIP.scanRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.save();
  // Translate to the ship FIRST, then rotate (order matters).
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.heading);

  const L = SHIP.size;
  const flashing = ship.hitFlash > 0 && Math.sin(ship.hitFlash * 60) > 0;

  // Engine flame behind the delta.
  if (ship.throttle > 0.05) {
    const flick = 0.75 + 0.25 * Math.sin(game.time * 47);
    const len = L * (0.45 + 0.5 * ship.throttle) * flick * (ship.boosting ? 1.6 : 1);
    const g = ctx.createLinearGradient(-L * 0.45, 0, -L * 0.45 - len, 0);
    g.addColorStop(0, 'rgba(255,220,140,0.95)');
    g.addColorStop(0.5, 'rgba(255,180,84,0.75)');
    g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-L * 0.42, -5);
    ctx.lineTo(-L * 0.45 - len, 0);
    ctx.lineTo(-L * 0.42, 5);
    ctx.closePath();
    ctx.fill();
  }

  // Delta hull.
  ctx.fillStyle = flashing ? PALETTE.red : PALETTE.hull;
  ctx.strokeStyle = flashing ? PALETTE.red : 'rgba(232,242,255,0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(L * 0.55, 0);
  ctx.lineTo(-L * 0.45, L * 0.30);
  ctx.lineTo(-L * 0.28, 0);
  ctx.lineTo(-L * 0.45, -L * 0.30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Always-on identity ring + label.
  ctx.strokeStyle = PALETTE.teal;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 30, 0, Math.PI * 2);
  ctx.stroke();
  label(ctx, p.x, p.y + 44, 'MV QUILL (YOU)', PALETTE.teal, 'center', 10);
}
