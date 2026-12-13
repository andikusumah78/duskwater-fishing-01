// scene.js — Duskwater's backdrop: dusk sky, layered hills, the old pier,
// the angler with a bent rod, and water that carries the light.

import { skyAt } from './world.js';

export const W = 1280;
export const H = 720;
export const WATER_Y = 438;
export const ANGLER = { x: 238, y: 356 }; // feet on the pier deck
export const ROD_BASE = { x: 252, y: 300 };

function hill(ctx, baseY, amp, color, seed, t) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 16) {
    const y = baseY
      - Math.sin(x * 0.004 + seed) * amp
      - Math.sin(x * 0.011 + seed * 2.7) * amp * 0.45
      - Math.sin(x * 0.027 + seed * 5.1) * amp * 0.16;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  void t;
}

function pine(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2 * s, y - 14 * s, 4 * s, 14 * s);
  for (let i = 0; i < 3; i++) {
    const w = (26 - i * 6) * s, top = y - (30 + i * 20) * s;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, top + 26 * s);
    ctx.lineTo(x, top);
    ctx.lineTo(x + w / 2, top + 26 * s);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawSkyAndHills(ctx, dayT, time) {
  const sky = skyAt(dayT);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.55, sky.mid);
  grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y);

  // stars fade in as the day dies
  if (dayT > 0.55) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) {
      const x = (i * 173.3) % W, y = (i * 97.7) % 300;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.3 + i * 1.7));
      ctx.globalAlpha = (dayT - 0.55) * 2 * tw * 0.9;
      ctx.fillRect(x, y, i % 7 === 0 ? 2.4 : 1.5, i % 7 === 0 ? 2.4 : 1.5);
    }
    ctx.globalAlpha = 1;
  }

  // sun sinks toward the hills; late, it is the moon
  const sunX = 880 - dayT * 120;
  const sunY = 120 + dayT * 265;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, dayT > 0.85 ? 'rgba(220,228,250,0.5)' : 'rgba(255,205,120,0.75)');
  glow.addColorStop(1, 'rgba(255,205,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = sky.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, dayT > 0.85 ? 30 : 42, 0, Math.PI * 2);
  ctx.fill();
  if (dayT > 0.85) { // crescent shadow
    ctx.fillStyle = sky.top;
    ctx.beginPath();
    ctx.arc(sunX + 16, sunY - 8, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  // drifting clouds, lit from below
  ctx.fillStyle = 'rgba(255,244,230,0.5)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + time * (4 + i)) % (W + 320)) - 160;
    const cy = 56 + (i % 3) * 52;
    for (const [dx, dy, r] of [[0, 0, 34], [38, 6, 26], [-40, 8, 24], [12, -12, 24]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + dy, r * 1.7, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const dark = dayT;
  hill(ctx, 392, 66, `rgba(${86 - dark * 40},${104 - dark * 44},${128 - dark * 44},0.85)`, 1.3, time);
  hill(ctx, 424, 44, `rgba(${52 - dark * 26},${76 - dark * 34},${84 - dark * 34},0.95)`, 4.1, time);
  // pine silhouettes along the far shore
  const pineColor = `rgba(${30 - dark * 14},${52 - dark * 24},${48 - dark * 20},1)`;
  for (let i = 0; i < 26; i++) {
    const x = 340 + i * 38 + Math.sin(i * 7.3) * 9;
    pine(ctx, x, WATER_Y - 2 - Math.abs(Math.sin(i * 3.1)) * 14, 0.8 + (i % 4) * 0.22, pineColor);
  }
  return sky;
}

export function drawWater(ctx, sky, dayT, time, ripples) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, sky.water);
  grad.addColorStop(1, sky.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // sun glitter path
  const sunX = 880 - dayT * 120;
  for (let i = 0; i < 70; i++) {
    const y = WATER_Y + 8 + (i / 70) * (H - WATER_Y - 16);
    const spread = 26 + (y - WATER_Y) * 0.55;
    const x = sunX + Math.sin(i * 12.9898 + Math.floor(time * 2.2) * 3.7) * spread;
    const len = 8 + ((i * 37) % 22) * (0.5 + (y - WATER_Y) / 300);
    ctx.strokeStyle = dayT > 0.85 ? 'rgba(210,222,250,0.34)' : 'rgba(255,214,140,0.36)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - len / 2, y);
    ctx.lineTo(x + len / 2, y);
    ctx.stroke();
  }

  // gentle surface waves
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 16 + row * 36;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 14) {
      const yy = y + Math.sin(x * 0.02 + time * 1.6 + row * 1.9) * 2.4;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // expanding ripples (casts, bites, jumps)
  for (const r of ripples) {
    const f = r.age / r.life;
    if (f >= 1) continue;
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - f)})`;
    ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      const rr = (10 + f * 64) * (1 - k * 0.26);
      if (rr <= 2) continue;
      ctx.beginPath();
      ctx.ellipse(r.x, WATER_Y + 4 + (r.y - WATER_Y) * 0.25, rr, rr * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // light shafts into the deep
  ctx.fillStyle = 'rgba(190,225,245,0.05)';
  for (let i = 0; i < 5; i++) {
    const x = 520 + i * 150 + Math.sin(time * 0.4 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 46, WATER_Y);
    ctx.lineTo(x + 130, H);
    ctx.lineTo(x + 40, H);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawPierAndAngler(ctx, time, rodTip, lanternOn, dayT) {
  // pier posts and deck
  ctx.fillStyle = '#4a3626';
  for (const x of [30, 130, 232, 322]) ctx.fillRect(x, WATER_Y - 66, 16, 150);
  ctx.fillStyle = '#6b4c30';
  ctx.fillRect(0, WATER_Y - 84, 356, 18);
  ctx.fillStyle = '#7d5a39';
  for (let x = 4; x < 352; x += 44) ctx.fillRect(x, WATER_Y - 84, 38, 7);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, WATER_Y - 70, 356, 4);
  // bucket and tackle box
  ctx.fillStyle = '#8c4a2f';
  ctx.beginPath();
  ctx.moveTo(150, WATER_Y - 84); ctx.lineTo(158, WATER_Y - 118); ctx.lineTo(190, WATER_Y - 118); ctx.lineTo(198, WATER_Y - 84);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2f6d5e';
  ctx.fillRect(92, WATER_Y - 108, 46, 24);
  ctx.fillStyle = '#24564a';
  ctx.fillRect(92, WATER_Y - 108, 46, 7);

  // lantern post, lit as dusk falls
  ctx.fillStyle = '#3d2c1e';
  ctx.fillRect(316, WATER_Y - 196, 8, 112);
  ctx.fillRect(300, WATER_Y - 204, 40, 8);
  const lit = lanternOn || dayT > 0.4;
  if (lit) {
    const glow = ctx.createRadialGradient(320, WATER_Y - 178, 4, 320, WATER_Y - 178, 120);
    glow.addColorStop(0, 'rgba(255,196,96,0.65)');
    glow.addColorStop(1, 'rgba(255,196,96,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(190, WATER_Y - 310, 260, 260);
  }
  ctx.fillStyle = lit ? '#ffd98a' : '#9aa4ae';
  ctx.fillRect(309, WATER_Y - 192, 22, 30);
  ctx.strokeStyle = '#3d2c1e';
  ctx.lineWidth = 3;
  ctx.strokeRect(309, WATER_Y - 192, 22, 30);

  // the angler: hat, coat, seated on a crate, arms to the rod
  const { x, y } = ANGLER;
  const bob = Math.sin(time * 1.4) * 1.6;
  ctx.fillStyle = '#5d4630'; // crate
  ctx.fillRect(x - 30, y - 34, 58, 34);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 30, y - 34, 58, 34);
  ctx.fillStyle = '#31435c'; // legs
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 30); ctx.lineTo(x + 34, y - 26); ctx.lineTo(x + 40, y - 2); ctx.lineTo(x + 26, y);
  ctx.lineTo(x + 16, y - 16); ctx.lineTo(x - 14, y - 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#22303f'; // boots
  ctx.fillRect(x + 24, y - 6, 22, 8);
  ctx.fillStyle = '#b3543a'; // coat
  ctx.beginPath();
  ctx.moveTo(x - 24, y - 34 + bob);
  ctx.quadraticCurveTo(x - 28, y - 84 + bob, x - 6, y - 96 + bob);
  ctx.quadraticCurveTo(x + 20, y - 100 + bob, x + 24, y - 70 + bob);
  ctx.quadraticCurveTo(x + 26, y - 44 + bob, x + 18, y - 32 + bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d99a68'; // head
  ctx.beginPath(); ctx.arc(x + 4, y - 110 + bob, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4a2f'; // beard shadow
  ctx.beginPath(); ctx.arc(x + 9, y - 102 + bob, 9, 0.2, Math.PI * 0.95); ctx.fill();
  ctx.fillStyle = '#d9a441'; // straw hat, sitting on the head
  ctx.beginPath(); ctx.ellipse(x + 4, y - 119 + bob, 30, 8, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 4, y - 120 + bob, 17, 12, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a24';
  ctx.fillRect(x - 13, y - 123 + bob, 34, 5);
  // arms reaching to the rod grip
  ctx.strokeStyle = '#9c4630';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 12, y - 82 + bob);
  ctx.quadraticCurveTo(x + 30, y - 66 + bob, ROD_BASE.x - 4, ROD_BASE.y + 16);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 6, y - 76 + bob);
  ctx.quadraticCurveTo(x + 24, y - 54 + bob, ROD_BASE.x + 14, ROD_BASE.y + 30);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(ROD_BASE.x - 2, ROD_BASE.y + 15, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ROD_BASE.x + 15, ROD_BASE.y + 31, 7, 0, Math.PI * 2); ctx.fill();

  // the rod itself, bending toward rodTip
  ctx.strokeStyle = '#3a2a1c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(ROD_BASE.x - 16, ROD_BASE.y + 44);
  ctx.quadraticCurveTo(ROD_BASE.x + 70, ROD_BASE.y - 66, rodTip.x, rodTip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,230,210,0.9)';
  ctx.lineWidth = 1.6;
  for (let i = 1; i <= 4; i++) {
    const f = i / 5;
    const px = (1 - f) * (1 - f) * (ROD_BASE.x - 16) + 2 * (1 - f) * f * (ROD_BASE.x + 70) + f * f * rodTip.x;
    const py = (1 - f) * (1 - f) * (ROD_BASE.y + 44) + 2 * (1 - f) * f * (ROD_BASE.y - 66) + f * f * rodTip.y;
    ctx.beginPath(); ctx.arc(px, py, 3.4, 0, Math.PI * 2); ctx.stroke();
  }
  // reel
  ctx.fillStyle = '#c8a24a';
  ctx.beginPath(); ctx.arc(ROD_BASE.x + 6, ROD_BASE.y + 34, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5c22';
  ctx.beginPath(); ctx.arc(ROD_BASE.x + 6, ROD_BASE.y + 34, 4, 0, Math.PI * 2); ctx.fill();
}

export function drawReeds(ctx, time, dayT) {
  const dark = 1 - dayT * 0.55;
  for (const cluster of [1085, 1140, 1205]) {
    for (let i = 0; i < 9; i++) {
      const x = cluster + i * 11 + Math.sin(i * 4.7) * 5;
      const hgt = 96 + ((i * 53) % 70);
      const sway = Math.sin(time * 1.1 + i * 0.9 + cluster) * 7;
      ctx.strokeStyle = `rgba(${46 * dark},${96 * dark},${62 * dark},0.95)`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y + 42);
      ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y + 42 - hgt * 0.6, x + sway, WATER_Y + 42 - hgt);
      ctx.stroke();
      if (i % 3 === 0) { // cattail head
        ctx.fillStyle = `rgba(${110 * dark},${72 * dark},${40 * dark},1)`;
        ctx.beginPath();
        ctx.ellipse(x + sway, WATER_Y + 30 - hgt, 5, 17, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // lily pads
  for (const [x, y, r] of [[1010, 512, 30], [1096, 556, 38], [960, 588, 26], [1180, 620, 34]]) {
    ctx.fillStyle = `rgba(${52 * dark},${110 * dark},${70 * dark},0.9)`;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.34, 0, 0.5, Math.PI * 2 - 0.5);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#f2a7c3'; // one lotus bloom
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(1096 + i * 9, 540 - Math.abs(i) * -3, 8, 15, i * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(1096, 544, 6, 0, Math.PI * 2); ctx.fill();
}

export function drawFireflies(ctx, time, dayT) {
  if (dayT < 0.5) return;
  for (let i = 0; i < 26; i++) {
    const x = 380 + ((i * 197.3 + Math.sin(time * 0.5 + i * 2.1) * 60) % 840);
    const y = 330 + ((i * 61.7) % 130) + Math.sin(time * 0.9 + i * 1.3) * 14;
    const glow = Math.max(0, Math.sin(time * 1.7 + i * 2.6));
    ctx.fillStyle = `rgba(255,230,150,${glow * 0.85 * (dayT - 0.5) * 2})`;
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}
