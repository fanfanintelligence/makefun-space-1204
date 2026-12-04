// hud.js — the ship's instrument frame: chart value (score) top-centre,
// fuel and hull gauges top-left, sector/objective top-right, the discovery
// log bottom-left, velocity and flow bottom-right, off-screen site markers.

import { VIEW, PALETTE, SHIP, OBJECTIVE_TEXT } from './config.js';

const MONO = 'ui-monospace, Menlo, Consolas, monospace';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function gauge(ctx, x, y, w, label, frac, color, lowColor) {
  ctx.font = `600 11px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(label, x, y - 5);
  ctx.fillStyle = 'rgba(8, 14, 28, 0.7)';
  roundRect(ctx, x, y, w, 10, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(139, 163, 189, 0.35)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, 10, 5);
  ctx.stroke();
  const fill = Math.max(0, Math.min(1, frac));
  if (fill > 0.02) {
    ctx.fillStyle = frac < 0.25 && lowColor ? lowColor : color;
    roundRect(ctx, x + 1, y + 1, (w - 2) * fill, 8, 4);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 10px ${MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText(Math.round(frac * 100) + '%', x + w + 34, y + 9);
}

export function drawHud(ctx, game) {
  const { ship, sector, score, discoveries, scanLog } = game;

  // Top centre: the chart value — this run's score, the biggest figure on screen.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.log;
  roundRect(ctx, VIEW.width / 2 - 150, 10, 300, 46, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(85, 230, 193, 0.35)';
  ctx.lineWidth = 1;
  roundRect(ctx, VIEW.width / 2 - 150, 10, 300, 46, 10);
  ctx.stroke();
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `600 10px ${MONO}`;
  ctx.fillText('CHART VALUE — QUILL SURVEY LEDGER', VIEW.width / 2, 27);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 24px ${MONO}`;
  ctx.fillText(Math.floor(score).toLocaleString('en-US'), VIEW.width / 2, 50);

  // Top left: fuel and hull — the two resource figures.
  const fuelFrac = ship.fuel / SHIP.fuelMax;
  const hullFrac = ship.hull / SHIP.hullMax;
  gauge(ctx, 20, 26, 190, 'FUEL', fuelFrac, PALETTE.fuel, PALETTE.fuelLow);
  gauge(ctx, 20, 58, 190, 'HULL', hullFrac, PALETTE.accent, PALETTE.danger);
  if (fuelFrac < 0.25) {
    ctx.fillStyle = PALETTE.fuelLow;
    ctx.font = `700 10px ${MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('LOW FUEL — FIND A BUOY', 20, 86);
  }

  // Top right: sector, objective counter, mission clock.
  ctx.textAlign = 'right';
  const mapped = scanLog.totalDone;
  const total = scanLog.totalSites;
  ctx.fillStyle = PALETTE.log;
  roundRect(ctx, VIEW.width - 280, 10, 260, 62, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(139, 163, 189, 0.25)';
  roundRect(ctx, VIEW.width - 280, 10, 260, 62, 10);
  ctx.stroke();
  ctx.fillStyle = PALETTE.accent;
  ctx.font = `700 13px ${MONO}`;
  ctx.fillText(`SECTOR ${sector.index + 1} · ${sector.label.toUpperCase()}`, VIEW.width - 30, 30);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 12px ${MONO}`;
  ctx.fillText(`SITES CHARTED ${mapped}/${total}`, VIEW.width - 30, 49);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `500 11px ${MONO}`;
  const mins = Math.floor(game.missionTime / 60);
  const secs = Math.floor(game.missionTime % 60);
  ctx.fillText(`DRIFT CLOCK ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`, VIEW.width - 30, 65);

  // Bottom left: the discovery log — what was found, most recent first.
  const log = scanLog.entries;
  if (log.length > 0) {
    const h = 30 + log.length * 20;
    ctx.fillStyle = PALETTE.log;
    roundRect(ctx, 20, VIEW.height - h - 16, 420, h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(85, 230, 193, 0.25)';
    roundRect(ctx, 20, VIEW.height - h - 16, 420, h, 10);
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `700 11px ${MONO}`;
    ctx.fillText('DISCOVERY LOG', 36, VIEW.height - h + 4);
    log.slice(0, 5).forEach((entry, i) => {
      const y = VIEW.height - h + 26 + i * 20;
      ctx.fillStyle = entry.rarity === 'legendary' ? '#ffd76a' : entry.rarity === 'rare' ? PALETTE.accent : PALETTE.text;
      ctx.font = `600 11px ${MONO}`;
      const star = { common: '·', uncommon: '✦', rare: '★', legendary: '✷' }[entry.rarity] ?? '·';
      const text = `${star} ${entry.name} — ${entry.tag}`;
      ctx.fillText(text.length > 52 ? text.slice(0, 52) + '…' : text, 36, y);
    });
  }

  // Bottom right: velocity and fuel flow.
  const speed = Math.hypot(ship.vx, ship.vy);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `500 11px ${MONO}`;
  ctx.fillText(`VEL ${speed.toFixed(0)} m/s · BURN ${(ship.throttle * (ship.boosting ? SHIP.boostFuelPerSec : SHIP.thrustFuelPerSec)).toFixed(1)}/s`, VIEW.width - 24, VIEW.height - 40);
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('W thrust · A/D turn · SHIFT boost · SPACE survey · R restart · M mute', VIEW.width - 24, VIEW.height - 22);

  if (game.mode === 'playing' && sector.beacon.awake && mapped >= total) {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `700 14px ${MONO}`;
    ctx.fillText('SECTOR FULLY CHARTED — FLY TO THE WARP BEACON', VIEW.width / 2, VIEW.height - 60);
  } else if (game.mode === 'playing') {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.log;
    roundRect(ctx, VIEW.width / 2 - 260, VIEW.height - 76, 520, 24, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(139, 163, 189, 0.9)';
    ctx.font = `500 11px ${MONO}`;
    ctx.fillText(OBJECTIVE_TEXT, VIEW.width / 2, VIEW.height - 60);
  }

  drawOffScreenMarkers(ctx, game);
}

function drawOffScreenMarkers(ctx, game) {
  const { cam, sector, ship } = game;
  const cx = VIEW.width / 2;
  const cy = VIEW.height / 2;
  let shown = 0;
  for (const site of sector.sites) {
    if (shown >= 5) break;
    if (site.scanned && site.type !== 'buoy') continue;
    if (site.type === 'buoy' && site.used) continue;
    const dx = site.x - ship.x;
    const dy = site.y - ship.y;
    const sx = cx + dx * cam.zoom;
    const sy = cy + dy * cam.zoom;
    const margin = 60;
    if (sx > margin && sx < VIEW.width - margin && sy > margin && sy < VIEW.height - margin) continue;
    const ang = Math.atan2(dy, dx);
    const rx = Math.min(cx - margin, Math.abs((cx - margin) / Math.cos(ang)));
    const ry = Math.min(cy - margin, Math.abs((cy - margin) / Math.sin(ang)));
    const px = cx + Math.cos(ang) * Math.min(rx, ry);
    const py = cy + Math.sin(ang) * Math.min(rx, ry);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang);
    ctx.fillStyle = site.type === 'planet' ? 'rgba(255, 255, 255, 0.75)' : site.type === 'buoy' ? PALETTE.fuel : 'rgba(255, 180, 84, 0.8)';
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-5, -5);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    shown += 1;
  }
}
