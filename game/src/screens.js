// Title and game-over screens. Title fades/pulses with time; game-over shows
// the run summary and the restart prompt. Pure drawing, no state mutation.

import { VIEW, PALETTE, FONT } from './config.js';

const CONTROLS = [
  ['W A S D', 'steer'],
  ['SHIFT', 'afterburner (burns fuel fast)'],
  ['E (hold)', 'scan anomaly under crosshair'],
  ['TAB', 'toggle survey chart'],
  ['ESC', 'pause'],
  ['M', 'mute audio'],
];

export function drawTitle(ctx, time) {
  ctx.save();
  // Parallax dots so the title screen still feels like space.
  for (let i = 0; i < 90; i++) {
    const sx = ((i * 173 + time * (10 + (i % 5) * 6)) % VIEW.w + VIEW.w) % VIEW.w;
    const sy = (i * 97) % VIEW.h;
    const s = (i % 3) + 1;
    ctx.fillStyle = i % 7 === 0 ? PALETTE.starBright : PALETTE.star;
    ctx.globalAlpha = 0.3 + (i % 4) * 0.15;
    ctx.fillRect(sx, sy, s, s);
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.scan;
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText('D E E P   S U R V E Y   C O R P S', VIEW.w / 2, VIEW.h * 0.26);

  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillText('CARTOGRAPH', VIEW.w / 2, VIEW.h * 0.36);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('DRIFTFALL SECTOR', VIEW.w / 2, VIEW.h * 0.44);

  ctx.font = `12px ${FONT}`;
  let y = VIEW.h * 0.56;
  for (const [key, what] of CONTROLS) {
    ctx.fillStyle = PALETTE.scan;
    ctx.textAlign = 'right';
    ctx.fillText(key, VIEW.w / 2 - 14, y);
    ctx.fillStyle = PALETTE.dim;
    ctx.textAlign = 'left';
    ctx.fillText(what, VIEW.w / 2 + 14, y);
    y += 20;
  }

  const pulse = 0.55 + 0.45 * Math.sin(time * 3.2);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 16px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('PRESS ENTER TO LAUNCH SURVEY', VIEW.w / 2, VIEW.h * 0.85);
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawGameOver(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 13, 0.82)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = `bold 44px ${FONT}`;
  const cause = game.ship.hull <= 0 ? 'HULL BREACH — SURVEY LOST' : 'FUEL EXHAUSTED — DRIFTING';
  ctx.fillText(cause, VIEW.w / 2, VIEW.h * 0.3);

  ctx.fillStyle = PALETTE.text;
  ctx.font = `18px ${FONT}`;
  ctx.fillText(`${game.credits} CREDITS BANKED`, VIEW.w / 2, VIEW.h * 0.45);
  const line = game.sectorIndex === game.sector.index
    ? `${game.surveyedTotal} SITES SURVEYED  ·  FIRST SECTOR IN CHART`
    : `${game.surveyedTotal} SITES SURVEYED  ·  ${game.sector.index} SECTOR${game.sector.index === 1 ? '' : 'S'} CHARTED`;
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `14px ${FONT}`;
  ctx.fillText(line, VIEW.w / 2, VIEW.h * 0.52);
  ctx.fillText(`LAST SECTOR: ${game.sector.name.toUpperCase()}`, VIEW.w / 2, VIEW.h * 0.57);

  const pulse = 0.55 + 0.45 * Math.sin(game.time * 3.2);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText('PRESS R TO RELAUNCH', VIEW.w / 2, VIEW.h * 0.72);
  ctx.globalAlpha = 1;
  ctx.restore();
}
