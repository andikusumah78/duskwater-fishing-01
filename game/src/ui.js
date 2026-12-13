// ui.js — panels that stay out of the water: the day's log, the tackle shop,
// the tension meter and the catch card. All text is drawn, never loaded.

import { W, H } from './scene.js';
import { GEAR, SPOTS, clockLabel } from './world.js';
import { drawFish } from './fish-art.js';

const INK = '#f4ead8';
const DIM = 'rgba(244,234,216,0.72)';
const PANEL = 'rgba(16,24,38,0.78)';
const EDGE = 'rgba(255,214,150,0.35)';
const GOLD = '#ffd98a';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size = 17, color = INK, weight = 600, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, game) {
  panel(ctx, 18, 16, 330, 92);
  text(ctx, 'DUSKWATER', 36, 42, 27, GOLD, 800);
  text(ctx, 'one more cast', 36, 70, 16, DIM, 500);
  text(ctx, `Day ${game.day} · ${clockLabel(game.dayT)}`, 36, 94, 16, INK, 600);
  // day progress bar
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(196, 88, 132, 9, 5); ctx.fill();
  const grad = ctx.createLinearGradient(196, 0, 328, 0);
  grad.addColorStop(0, '#f7c873'); grad.addColorStop(1, '#8d7fc9');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(196, 88, Math.max(9, 132 * game.dayT), 9, 5); ctx.fill();

  panel(ctx, W - 352, 16, 334, 92);
  text(ctx, `🐟 Caught today: ${game.catches.length}`, W - 334, 42, 21, INK, 800);
  text(ctx, `🪙 ${game.coins} coins   ·   day's worth ${game.dayWorth} 🪙`, W - 334, 72, 17, GOLD, 700);
  const spot = SPOTS[game.spotIndex];
  text(ctx, `Spot: ${spot.name}  (1/2/3)   ·   B shop`, W - 334, 96, 15, DIM, 500);
}

export function drawLogPanel(ctx, game) {
  const rows = game.catches.slice(-6).reverse();
  const h = 52 + Math.max(1, rows.length) * 34;
  panel(ctx, W - 352, 120, 334, h);
  text(ctx, "📒 TODAY'S LOG", W - 334, 144, 17, GOLD, 800);
  if (rows.length === 0) {
    text(ctx, 'Nothing yet. The lake is patient.', W - 334, 182, 16, DIM, 500);
    return;
  }
  rows.forEach((c, i) => {
    const y = 180 + i * 34;
    ctx.save();
    ctx.translate(W - 306, y);
    drawFish(ctx, c.species, 52, Math.sin(game.time * 3 + i) * 0.4);
    ctx.restore();
    text(ctx, `${c.species.name}`, W - 268, y - 7, 16, INK, 700);
    text(ctx, `${c.kg.toFixed(2)} kg · ${c.value} 🪙`, W - 268, y + 11, 14, DIM, 500);
    if (c.best) text(ctx, '★ best', W - 40, y, 14, GOLD, 800, 'right');
  });
}

export function drawPrompt(ctx, game) {
  const msg = {
    title: 'Click or press SPACE to start the day',
    ready: 'Hold SPACE / mouse to charge the cast — aim with the mouse',
    charging: 'Release to cast!',
    waiting: 'Watch the bobber… press SPACE the instant it plunges!',
    bite: 'NOW! Press SPACE to set the hook!',
    fight: 'Hold to reel · ease off when the line screams red',
    landed: 'SPACE to cast again',
    shop: 'Click an item or press 1–4 · B / ESC to close',
    summary: 'SPACE for a new day',
  }[game.state] || '';
  if (!msg) return;
  const w = Math.max(430, msg.length * 10.4);
  panel(ctx, (W - w) / 2, H - 58, w, 42, 21);
  text(ctx, msg, W / 2, H - 37, 18, game.state === 'bite' ? '#ffb37a' : INK, 700, 'center');
}

export function drawPowerMeter(ctx, power) {
  const x = 330, y = 210, w = 26, h = 210;
  panel(ctx, x - 10, y - 34, w + 20, h + 56, 12);
  text(ctx, 'CAST', x + w / 2, y - 16, 14, GOLD, 800, 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, '#7fc97f'); grad.addColorStop(0.65, '#f7c873'); grad.addColorStop(1, '#e2543e');
  ctx.fillStyle = grad;
  const fh = h * power;
  ctx.beginPath(); ctx.roundRect(x, y + h - fh, w, Math.max(6, fh), 8); ctx.fill();
  // sweet-spot band
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y + h * 0.18, w + 6, h * 0.2);
}

export function drawTensionMeter(ctx, game) {
  const x = 390, y = H - 118, w = 500, h = 26;
  panel(ctx, x - 16, y - 40, w + 32, h + 66, 14);
  text(ctx, `🎣 ${game.fight.species.name} on the line — reel it in!`, x, y - 18, 18, GOLD, 800);
  text(ctx, `${Math.max(0, game.fight.distance).toFixed(1)} m`, x + w, y - 18, 18, INK, 800, 'right');
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fc97f'); grad.addColorStop(0.55, '#c9d97f');
  grad.addColorStop(0.78, '#f7c873'); grad.addColorStop(1, '#e2543e');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill();
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(8, w * game.fight.tension), h, 9); ctx.fill();
  ctx.fillStyle = '#ffffff';
  const nx = x + w * game.fight.tension;
  ctx.beginPath();
  ctx.moveTo(nx, y - 7); ctx.lineTo(nx - 7, y - 16); ctx.lineTo(nx + 7, y - 16);
  ctx.closePath(); ctx.fill();
  if (game.fight.tension > 0.85) text(ctx, '⚠ LINE ABOUT TO SNAP — LET GO!', x + w / 2, y + h + 20, 16, '#ff9d7a', 800, 'center');
  else if (game.fight.fishRunning) text(ctx, 'It runs! Ease off and let it tire…', x + w / 2, y + h + 20, 15, DIM, 600, 'center');
  else text(ctx, 'Hold SPACE / mouse to reel', x + w / 2, y + h + 20, 15, DIM, 600, 'center');
}

export function drawCatchCard(ctx, game) {
  const c = game.lastCatch;
  if (!c) return;
  const w = 460, h = 252, x = (W - w) / 2, y = 150;
  panel(ctx, x, y, w, h, 18);
  text(ctx, c.rare ? '✦ A RARE CATCH! ✦' : 'CAUGHT!', W / 2, y + 38, 26, GOLD, 800, 'center');
  ctx.save();
  ctx.translate(W / 2, y + 118);
  ctx.rotate(Math.sin(game.time * 2.2) * 0.05);
  drawFish(ctx, c.species, 240, Math.sin(game.time * 6) * 0.7);
  ctx.restore();
  text(ctx, `${c.species.name} — ${c.kg.toFixed(2)} kg`, W / 2, y + 186, 23, INK, 800, 'center');
  text(ctx, `worth ${c.value} 🪙 · catch #${game.catches.length} today`, W / 2, y + 218, 17, DIM, 600, 'center');
}

export function drawShop(ctx, game) {
  ctx.fillStyle = 'rgba(8,12,22,0.55)';
  ctx.fillRect(0, 0, W, H);
  const w = 640, h = 430, x = (W - w) / 2, y = 130;
  panel(ctx, x, y, w, h, 18);
  text(ctx, '🛖 THE TACKLE SHACK', W / 2, y + 42, 27, GOLD, 800, 'center');
  text(ctx, `You carry ${game.coins} 🪙 · today's catch is worth ${game.dayWorth} 🪙`, W / 2, y + 76, 17, DIM, 600, 'center');
  GEAR.forEach((item, i) => {
    const iy = y + 104 + i * 72;
    const owned = game.gear[item.id];
    const afford = game.coins >= item.cost;
    ctx.fillStyle = owned ? 'rgba(127,201,127,0.16)' : 'rgba(255,255,255,0.07)';
    ctx.strokeStyle = owned ? 'rgba(127,201,127,0.5)' : EDGE;
    ctx.beginPath(); ctx.roundRect(x + 34, iy, w - 68, 60, 12); ctx.fill(); ctx.stroke();
    text(ctx, `${i + 1}. ${item.name}`, x + 56, iy + 21, 19, owned ? '#a8e0a8' : INK, 800);
    text(ctx, item.blurb, x + 56, iy + 44, 15, DIM, 500);
    text(ctx, owned ? 'OWNED ✓' : `${item.cost} 🪙`, x + w - 56, iy + 30, 19,
      owned ? '#a8e0a8' : afford ? GOLD : '#ff9d7a', 800, 'right');
  });
  text(ctx, 'Gear lasts every day. B / ESC to go back to the pier.', W / 2, y + h - 24, 15, DIM, 500, 'center');
  game.shopRects = GEAR.map((item, i) => ({ item, x: x + 34, y: y + 104 + i * 72, w: w - 68, h: 60 }));
}

export function drawSummary(ctx, game) {
  ctx.fillStyle = 'rgba(8,12,22,0.5)';
  ctx.fillRect(0, 0, W, H);
  const w = 620, h = 470, x = (W - w) / 2, y = 110;
  panel(ctx, x, y, w, h, 18);
  text(ctx, `🌙 DAY ${game.day} — THE LAKE KEEPS ITS SECRETS`, W / 2, y + 44, 24, GOLD, 800, 'center');
  const best = game.catches.reduce((a, c) => (!a || c.value > a.value ? c : a), null);
  text(ctx, `You landed ${game.catches.length} fish today.`, W / 2, y + 86, 19, INK, 700, 'center');
  if (best) {
    ctx.save();
    ctx.translate(W / 2, y + 160);
    drawFish(ctx, best.species, 220, Math.sin(game.time * 3) * 0.5);
    ctx.restore();
    text(ctx, `Best of the day: ${best.species.name}, ${best.kg.toFixed(2)} kg (${best.value} 🪙)`, W / 2, y + 222, 18, INK, 700, 'center');
  }
  game.catches.slice(-5).forEach((c, i) => {
    text(ctx, `${c.species.name} · ${c.kg.toFixed(2)} kg`, x + 90, y + 262 + i * 30, 16, DIM, 500);
    text(ctx, `${c.value} 🪙`, x + w - 90, y + 262 + i * 30, 16, GOLD, 700, 'right');
  });
  text(ctx, `The day was worth ${game.dayWorth} 🪙 — sold at the shack.`, W / 2, y + h - 58, 20, GOLD, 800, 'center');
  text(ctx, `Purse: ${game.coins} 🪙 · press SPACE for day ${game.day + 1}`, W / 2, y + h - 26, 16, DIM, 600, 'center');
}

export function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(10,16,30,0.34)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'DUSKWATER', W / 2, 190, 84, GOLD, 800, 'center');
  text(ctx, '— one more cast —', W / 2, 248, 30, INK, 600, 'center');
  const lines = [
    'Aim with the mouse. Hold SPACE to charge, release to cast.',
    'Press SPACE the instant the bobber plunges. Then read the fish:',
    'reel while it rests, ease off while it runs, mind the red.',
    'Three spots (1/2/3), a tackle shack (B), and one long dusk.',
    'Every fish is logged and priced — make the day worth it.',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 330 + i * 34, 20, INK, 600, 'center'));
  void game;
}

export function drawToast(ctx, game) {
  if (!game.toast || game.time > game.toast.until) return;
  const w = Math.max(360, game.toast.msg.length * 10);
  panel(ctx, (W - w) / 2, 118, w, 44, 22);
  text(ctx, game.toast.msg, W / 2, 140, 18, GOLD, 700, 'center');
}
