// HUD overlay drawn every frame in screen space: fuel bar (top-left),
// credits + sector (top-right), scan ring at the ship, hull pips, objective
// line (bottom), plus transient warnings. Uses VIEW/PALETTE/FONT only.

import { VIEW, PALETTE, FONT, SHIP } from './config.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8, 12, 22, 0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(114, 136, 160, 0.35)';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

export function drawHud(ctx, game) {
  const { ship, sector } = game;
  ctx.save();
  ctx.textBaseline = 'top';

  // --- fuel bar, top-left ---
  const fx = 20, fy = 20, fw = 280, fh = 18;
  panel(ctx, fx - 6, fy - 6, fw + 12, fh + 34);
  const frac = Math.max(0, ship.fuel / SHIP.fuelMax);
  const fuelColor = frac > 0.5 ? PALETTE.fuelOk : frac > 0.22 ? PALETTE.fuelLow : PALETTE.fuelCritical;
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(fx, fy, fw, fh);
  ctx.fillStyle = fuelColor;
  ctx.fillRect(fx, fy, fw * frac, fh);
  for (let t = 1; t < 10; t++) {
    ctx.fillStyle = 'rgba(5,7,13,0.6)';
    ctx.fillRect(fx + (fw * t) / 10, fy, 1, fh);
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `11px ${FONT}`;
  ctx.fillText(`FUEL ${Math.ceil(ship.fuel)}%`, fx, fy + fh + 6);

  // hull pips just under the fuel panel
  const pips = 5;
  const hullPips = Math.ceil((ship.hull / SHIP.hullMax) * pips);
  for (let i = 0; i < pips; i++) {
    ctx.fillStyle = i < hullPips ? PALETTE.hull : 'rgba(255,255,255,0.08)';
    ctx.fillRect(fx + i * 16, fy + fh + 24, 11, 5);
  }

  // --- credits + sector, top-right ---
  const surveyed = sector.sites.filter((s) => s.surveyed && s.kind !== 'beacon').length;
  ctx.textAlign = 'right';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${game.credits} CR`, VIEW.w - 22, 20);
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(`SECTOR ${sector.index + 1}: ${sector.name.toUpperCase()}`, VIEW.w - 22, 48);
  ctx.fillText(`CHARTED ${surveyed}/${sector.targetCount}`, VIEW.w - 22, 66);
  ctx.textAlign = 'left';

  // --- scan ring near the ship (screen position via camera) ---
  const sp = game.cam ? game.cam.worldToScreen(ship.x, ship.y) : { x: VIEW.w / 2, y: VIEW.h / 2 };
  const ringR = 34;
  ctx.strokeStyle = 'rgba(143,163,189,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sp.x, sp.y, ringR, 0, Math.PI * 2);
  ctx.stroke();
  const scanTarget = game.scanner.target(sector.sites);
  if (scanTarget && game.scanner.progress > 0) {
    ctx.strokeStyle = PALETTE.scan;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * game.scanner.progress);
    ctx.stroke();
    ctx.fillStyle = PALETTE.scan;
    ctx.font = `10px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(game.scanner.progress * 100)}%`, sp.x, sp.y - ringR - 16);
    ctx.textAlign = 'left';
  }
  ctx.lineWidth = 1;

  // --- objective line, bottom ---
  const remaining = sector.targetCount - surveyed;
  const nearNode = game.nearestRefuel && game.nearestRefuel();
  const lowFuel = frac < 0.3;
  const objective = remaining === 0
    ? 'SECTOR CHARTED — JUMP GATE OPENING'
    : lowFuel && nearNode
      ? `FUEL LOW — nearest station ${nearNode} away`
      : `OBJECTIVE: survey ${remaining} site${remaining === 1 ? '' : 's'} in ${sector.name}`;
  ctx.textAlign = 'center';
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = lowFuel ? PALETTE.fuelLow : PALETTE.text;
  ctx.fillText(objective, VIEW.w / 2, VIEW.h - 34);
  ctx.textAlign = 'left';

  // --- transient warnings ---
  if (game.warning && game.warning.text) {
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillStyle = game.warning.color || PALETTE.danger;
    ctx.textAlign = 'center';
    ctx.fillText(game.warning.text, VIEW.w / 2, 96);
    ctx.textAlign = 'left';
  }

  ctx.restore();
}
