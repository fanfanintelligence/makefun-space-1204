// HUD: fuel/hull bars, chart value, sector readouts, discovery log, legend.

import { VIEW, SHIP, PALETTE, FONT } from './config.js';

function fmt(n) { return String(Math.round(n)); }

function clock(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function bar(ctx, x, y, w, h, frac, color, labelText, valueText) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x - 6, y - 20, w + 12, h + 32);
  ctx.font = `11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(labelText, x, y - 6);
  ctx.textAlign = 'right';
  ctx.fillStyle = color;
  ctx.fillText(valueText, x + w, y - 6);
  ctx.strokeStyle = 'rgba(120,160,190,0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, frac)), h - 2);
}

export function drawHud(ctx, game) {
  const W = VIEW.w;

  // Top-left: FUEL + HULL bars.
  bar(ctx, 20, 34, 240, 14, game.ship.fuel / SHIP.fuelMax, PALETTE.amber,
    'FUEL', `${fmt(game.ship.fuel)} / ${SHIP.fuelMax}`);
  bar(ctx, 20, 82, 240, 14, game.ship.hull / SHIP.hullMax,
    game.ship.hull > 30 ? PALETTE.teal : PALETTE.red,
    'HULL', `${fmt(game.ship.hull)} / ${SHIP.hullMax}`);

  // Top-center: CHART VALUE.
  ctx.textAlign = 'center';
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('CHART VALUE', W / 2, 30);
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText(fmt(game.score), W / 2, 62);

  // Top-right: sector + progress + clock.
  ctx.textAlign = 'right';
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = PALETTE.teal;
  ctx.fillText(game.sector.name.toUpperCase(), W - 20, 30);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`SITES CHARTED ${game.mappedCount()}/${game.sectorTotal}`, W - 20, 50);
  ctx.fillStyle = game.ship.fuel < SHIP.fuelMax * 0.2 ? PALETTE.red : PALETTE.dim;
  ctx.fillText(`DRIFT CLOCK ${clock(game.time)}`, W - 20, 70);

  // Bottom-left: discovery log.
  const log = game.log.slice(0, 6);
  if (log.length) {
    const boxH = 34 + log.length * 30;
    const y0 = VIEW.h - boxH - 16;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(14, y0, 470, boxH);
    ctx.strokeStyle = 'rgba(85,230,193,0.3)';
    ctx.strokeRect(14, y0, 470, boxH);
    ctx.textAlign = 'left';
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.teal;
    ctx.fillText('— DISCOVERY LOG —', 28, y0 + 20);
    log.forEach((entry, i) => {
      const y = y0 + 40 + i * 28;
      ctx.font = `bold 11px ${FONT}`;
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(entry.name, 28, y);
      const width = ctx.measureText(entry.name).width;
      ctx.font = `italic 11px ${FONT}`;
      ctx.fillStyle = PALETTE.dim;
      ctx.fillText(' — ' + entry.tag, 28 + width, y);
    });
  }

  // Bottom-right: controls legend.
  const lines = [
    'W THRUST   SHIFT BOOST',
    'A / D TURN   MOUSE AIM',
    'HOLD SPACE SCAN SITE',
    'M MUTE   R RESTART',
  ];
  ctx.textAlign = 'right';
  ctx.font = `11px ${FONT}`;
  const lw = 250;
  const lh = 16 * lines.length + 16;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(W - lw - 20, VIEW.h - lh - 16, lw, lh);
  lines.forEach((line, i) => {
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(line, W - 32, VIEW.h - lh + 4 + i * 16 + 8);
  });

  // Fuel-low warning flashes near center.
  if (game.ship.fuel < SHIP.fuelMax * 0.18 && Math.sin(game.time * 6) > 0) {
    ctx.textAlign = 'center';
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillStyle = PALETTE.red;
    ctx.fillText('LOW FUEL — FIND A BUOY', VIEW.w / 2, 96);
  }
}
