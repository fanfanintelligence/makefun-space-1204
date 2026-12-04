// screens.js — the title card and the mission report. Both draw over a live
// frozen game frame so a screenshot of either still shows a real sector.

import { VIEW, PALETTE, OBJECTIVE_TEXT } from './config.js';

const MONO = 'ui-monospace, Menlo, Consolas, monospace';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(6, 10, 22, 0.975)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(85, 230, 193, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.stroke();
}

export function drawTitleScreen(ctx, time) {
  ctx.fillStyle = 'rgba(3, 6, 14, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  panel(ctx, VIEW.width / 2 - 420, 120, 840, 540);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = `500 15px ${MONO}`;
  ctx.fillText('GUILD OF CARTOMANCERS — SURVEY LICENSE No. 7', VIEW.width / 2, 172);

  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 64px ${MONO}`;
  ctx.fillText('CARTOGRAPH', VIEW.width / 2, 244);
  ctx.fillStyle = PALETTE.warn;
  ctx.font = `700 26px ${MONO}`;
  ctx.fillText('D R I F T F A L L   S E C T O R', VIEW.width / 2, 286);

  ctx.fillStyle = PALETTE.dim;
  ctx.font = `500 14px ${MONO}`;
  const blurb = [
    'You fly the survey cutter Quill into the unlogged Verge.',
    'Chart every world, salvage what hums, refuel at the old Guild buoys,',
    'and wake the warp beacon before the flare season wakes you.',
  ];
  blurb.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 330 + i * 24));

  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 14px ${MONO}`;
  const controls = [
    'MOUSE aims the bow        W thrusts (drift is free, brake early)',
    'A / D fine-turn           SHIFT burns hard for speed',
    'SPACE holds a survey scan        R restarts the survey run',
  ];
  controls.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 430 + i * 24));

  ctx.fillStyle = PALETTE.dim;
  ctx.font = `500 12px ${MONO}`;
  ctx.fillText(OBJECTIVE_TEXT, VIEW.width / 2, 520);

  const pulse = 0.55 + 0.45 * Math.sin(time * 3.4);
  ctx.fillStyle = `rgba(85, 230, 193, ${pulse})`;
  ctx.font = `700 20px ${MONO}`;
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH THE SURVEY', VIEW.width / 2, 596);
}

export function drawGameOverScreen(ctx, game, reason, time) {
  ctx.fillStyle = 'rgba(3, 6, 14, 0.68)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  panel(ctx, VIEW.width / 2 - 380, 140, 760, 500);

  ctx.textAlign = 'center';
  const lost = reason === 'hull' || reason === 'fuel';
  ctx.fillStyle = lost ? PALETTE.danger : PALETTE.accent;
  ctx.font = `800 44px ${MONO}`;
  ctx.fillText(lost ? 'SURVEY SIGNAL LOST' : 'WARP COMPLETE — SECTOR FILED', VIEW.width / 2, 216);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `500 13px ${MONO}`;
  const why = {
    hull: 'the hull gave out among the iron shoals',
    fuel: 'the tanks ran dry mid-drift; the Quill rides the dark now',
    warp: 'the beacon sang and the next sector opened like a ledger',
  }[reason] ?? '';
  ctx.fillText(why, VIEW.width / 2, 244);

  ctx.fillStyle = PALETTE.dim;
  ctx.font = `600 12px ${MONO}`;
  ctx.fillText('FINAL CHART VALUE', VIEW.width / 2, 300);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 56px ${MONO}`;
  ctx.fillText(Math.floor(game.score).toLocaleString('en-US'), VIEW.width / 2, 356);

  const mins = Math.floor(game.missionTime / 60);
  const secs = Math.floor(game.missionTime % 60);
  const stats = [
    `SECTORS CLEARED      ${game.sectorsCleared}`,
    `SITES SURVEYED       ${game.scanLog.totalDone}/${game.scanLog.totalSites}`,
    `WORLDS DISCOVERED    ${game.sector.sites.filter((s) => s.type === 'planet' && s.scanned).length}`,
    `DRIFT CLOCK          ${mins}m ${String(secs).padStart(2, '0')}s`,
  ];
  ctx.font = `600 15px ${MONO}`;
  stats.forEach((line, i) => {
    ctx.textAlign = 'center';
    ctx.fillStyle = i === 1 ? PALETTE.accent : PALETTE.text;
    ctx.fillText(line, VIEW.width / 2, 404 + i * 28);
  });

  const pulse = 0.5 + 0.5 * Math.sin(time * 3);
  ctx.fillStyle = `rgba(255, 180, 84, ${pulse})`;
  ctx.font = `700 18px ${MONO}`;
  ctx.fillText('PRESS R TO FLY THE SURVEY AGAIN', VIEW.width / 2, 590);

  if (game.scanLog.entries.length > 0) {
    ctx.fillStyle = PALETTE.dim;
    ctx.font = `500 11px ${MONO}`;
    const last = game.scanLog.entries[0];
    ctx.fillText('last find: ' + last.name + ' — ' + last.tag, VIEW.width / 2, 618);
  }
}

export function drawWarpFlash(ctx, t) {
  ctx.fillStyle = `rgba(210, 255, 240, ${Math.max(0, 0.9 - t)})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = `800 34px ${MONO}`;
  ctx.fillText('JUMPING TO NEXT CHARTED BELT…', VIEW.width / 2, VIEW.height / 2);
}
