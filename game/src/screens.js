// Title and game-over modal panels.

import { VIEW, PALETTE, FONT } from './config.js';

function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

function clock(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function panel(ctx, w, h) {
  const x = (VIEW.w - w) / 2;
  const y = (VIEW.h - h) / 2;
  ctx.fillStyle = PALETTE.modal;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.teal;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.strokeStyle = 'rgba(85,230,193,0.25)';
  ctx.strokeRect(x + 6.5, y + 6.5, w - 13, h - 13);
  return { x, y };
}

export function drawTitle(ctx, time) {
  const { x, y } = panel(ctx, 820, 500);
  const cx = x + 410;
  ctx.textAlign = 'center';

  ctx.font = `bold 58px ${FONT}`;
  ctx.fillStyle = PALETTE.teal;
  ctx.fillText('CARTOGRAPH', cx, y + 108);
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText('— D R I F T F A L L   S E C T O R —', cx, y + 148);

  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('You are the survey cutter MV QUILL, alone with a fuel gauge and a promise.', cx, y + 190);

  const rows = [
    ['W', 'thrust (fuel burns while thrusting)'],
    ['A / D', 'turn the cutter'],
    ['SHIFT', 'boost — faster, thirstier'],
    ['HOLD SPACE', 'scan the nearest site inside your survey ring'],
    ['MOUSE', 'optional aim reference'],
    ['M', 'mute / unmute'],
  ];
  ctx.textAlign = 'left';
  ctx.font = `13px ${FONT}`;
  rows.forEach(([key, desc], i) => {
    const ry = y + 236 + i * 26;
    ctx.fillStyle = PALETTE.teal;
    ctx.fillText(key.padEnd(11, ' '), x + 110, ry);
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(desc, x + 280, ry);
  });

  ctx.textAlign = 'center';
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('Chart every site, then ride the warp beacon deeper into the Verge.', cx, y + 414);
  ctx.fillText('Flare storms do not wait for you. Neither does the dark.', cx, y + 434);

  if (Math.sin(time * 4) > -0.3) {
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillStyle = PALETTE.amber;
    ctx.fillText('PRESS ENTER TO BEGIN THE SURVEY', cx, y + 474);
  }
}

export function drawGameOver(ctx, game) {
  const { x, y } = panel(ctx, 760, 460);
  const cx = x + 380;
  ctx.textAlign = 'center';

  ctx.font = `bold 44px ${FONT}`;
  ctx.fillStyle = PALETTE.red;
  ctx.fillText('SURVEY SIGNAL LOST', cx, y + 92);

  ctx.font = `14px ${FONT}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('FINAL CHART VALUE', cx, y + 140);
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText(fmt(game.score), cx, y + 190);

  const stats = [
    ['SECTORS CLEARED', String(game.sectorsCleared)],
    ['SITES SURVEYED', `${game.mappedCount()}/${game.sectorTotal}`],
    ['WORLDS DISCOVERED', String(game.worldsDiscovered)],
    ['DRIFT CLOCK', clock(game.overAt || game.time)],
  ];
  ctx.font = `15px ${FONT}`;
  stats.forEach(([k, v], i) => {
    const ry = y + 240 + i * 30;
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(k, x + 190, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.teal;
    ctx.fillText(v, x + 570, ry);
  });

  ctx.textAlign = 'center';
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText('PRESS R TO FLY THE SURVEY AGAIN', cx, y + 410);
}
