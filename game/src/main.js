// main.js — Duskwater's heartbeat: cast, wait, bite, fight, land, log, sell.
// Keyboard and mouse drive one state machine; the lake does the rest.

import { W, H, WATER_Y, ROD_BASE, drawSkyAndHills, drawWater, drawPierAndAngler, drawReeds, drawFireflies } from './scene.js';
import { SPECIES, SPOTS, GEAR, DAY_LENGTH, pickSpecies, rollWeight, fishValue } from './world.js';
import { drawFish } from './fish-art.js';
import { wakeAudio, sfx } from './audio.js';
import * as ui from './ui.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let seed = Number(params.get('seed') || 7);
const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const rand = SHOT ? rng : Math.random;

const game = {
  state: 'title', time: 0, day: 1, dayT: 0.08, coins: 25,
  catches: [], dayWorth: 0, lastCatch: null, spotIndex: 0,
  gear: { rod: false, line: false, bait: false, lantern: false },
  power: 0, powerDir: 1, aimX: 760, held: false,
  bobber: null, castAnim: null, waitTimer: 0, biteWindow: 0,
  fight: null, ripples: [], splashes: [], toast: null, shopRects: [],
  shadows: [],
};

function toast(msg, secs = 2.6) { game.toast = { msg, until: game.time + secs }; }
function ripple(x, y, life = 1.6) { game.ripples.push({ x, y, age: 0, life }); }
function splash(x, y, n = 16, power = 1) {
  for (let i = 0; i < n; i++) {
    game.splashes.push({
      x, y, vx: (rand() - 0.5) * 190 * power, vy: -(90 + rand() * 190) * power,
      age: 0, life: 0.55 + rand() * 0.4, r: 1.6 + rand() * 2.6,
    });
  }
}

function seedShadows() {
  game.shadows = [];
  for (let i = 0; i < 7; i++) {
    const species = SPECIES[Math.floor(rand() * SPECIES.length)];
    game.shadows.push({
      species, x: 460 + rand() * 720, y: WATER_Y + 60 + rand() * 190,
      dir: rand() < 0.5 ? -1 : 1, speed: 14 + rand() * 30,
      len: 46 + rand() * 62, phase: rand() * 9,
    });
  }
}
seedShadows();

function rodTip() {
  const bend = game.state === 'fight' ? game.fight.tension * 120
    : game.state === 'charging' ? game.power * 46 : 12;
  const lift = game.state === 'charging' ? -game.power * 30 : 0;
  return { x: ROD_BASE.x + 196 - bend * 0.55, y: ROD_BASE.y - 118 + bend * 0.8 + lift };
}

function startDay() {
  game.catches = [];
  game.dayWorth = 0;
  game.dayT = 0.06;
  game.state = 'ready';
  game.bobber = null;
  game.fight = null;
  toast(`Day ${game.day} — the fish are waking up.`, 3);
}

function endDay() {
  game.coins += game.dayWorth;
  game.state = 'summary';
  game.bobber = null;
  game.fight = null;
  sfx.coin();
}

function cast() {
  const spot = SPOTS[game.spotIndex];
  const reach = game.gear.rod ? 1.12 : 1;
  const targetX = Math.max(spot.castX[0], Math.min(spot.castX[1],
    game.aimX * (0.55 + game.power * 0.55) * reach));
  const tip = rodTip();
  game.castAnim = { t: 0, fromX: tip.x, fromY: tip.y, toX: targetX, toY: WATER_Y + 26 + spot.depth * 60 };
  game.state = 'casting';
  sfx.castWhoosh();
}

function landBobber() {
  const c = game.castAnim;
  game.bobber = { x: c.toX, y: c.toY, dip: 0 };
  game.castAnim = null;
  game.state = 'waiting';
  const base = game.gear.bait ? 1.6 : 2.6;
  game.waitTimer = base + rand() * 3.4;
  ripple(c.toX, c.toY, 2);
  splash(c.toX, WATER_Y + 6, 14, 0.8);
  sfx.splash();
}

function startBite() {
  game.state = 'bite';
  game.biteWindow = 0.85;
  game.pendingSpecies = pickSpecies(rand, SPOTS[game.spotIndex].id, game.gear.bait);
  ripple(game.bobber.x, game.bobber.y, 1.2);
  splash(game.bobber.x, WATER_Y + 4, 10, 0.7);
  sfx.bite();
}

function hookFish() {
  const species = game.pendingSpecies;
  const kg = rollWeight(rand, species);
  game.fight = {
    species, kg, distance: 16 + rand() * 10, tension: 0.32,
    fishX: game.bobber.x, fishY: WATER_Y + 90 + rand() * 90,
    runTimer: 1 + rand() * 1.6, fishRunning: false, runDir: 1,
    stamina: 1, clickTimer: 0,
  };
  game.state = 'fight';
  splash(game.bobber.x, WATER_Y + 4, 22, 1.1);
  sfx.splash(true);
  toast(`${species.name} on! Read its runs.`, 2.2);
}

function landFish() {
  const { species, kg } = game.fight;
  const value = fishValue(species, kg);
  const rare = species.rarity <= 0.07;
  const entry = { species, kg, value, rare, best: false };
  const prevBest = game.catches.reduce((a, c) => Math.max(a, c.value), 0);
  if (value > prevBest) { game.catches.forEach(c => { c.best = false; }); entry.best = true; }
  game.catches.push(entry);
  game.dayWorth += value;
  game.lastCatch = entry;
  game.fight = null;
  game.bobber = null;
  game.state = 'landed';
  splash(330, WATER_Y - 60, 26, 1.2);
  sfx.catchJingle(rare);
  sfx.coin();
}

function loseFish(reason) {
  game.fight = null;
  game.bobber = null;
  game.state = 'ready';
  toast(reason, 3);
}

function updateFight(dt) {
  const f = game.fight;
  f.runTimer -= dt;
  if (f.runTimer <= 0) {
    f.fishRunning = !f.fishRunning && f.stamina > 0.12;
    f.runTimer = f.fishRunning ? 0.9 + rand() * 1.3 : 1.1 + rand() * 1.7;
    f.runDir = rand() < 0.72 ? 1 : -1;
    if (f.fishRunning) splash(f.fishX, WATER_Y + 4, 12, 0.9);
  }
  const strength = f.species.strength * (0.55 + f.kg / f.species.maxKg * 0.7) * f.stamina;
  if (game.held) {
    f.distance -= dt * (game.gear.rod ? 3.4 : 2.7) * (f.fishRunning ? 0.25 : 1);
    f.tension += dt * (f.fishRunning ? 0.62 * strength + 0.28 : 0.16);
    f.clickTimer -= dt;
    if (f.clickTimer <= 0) { sfx.reelClick(); f.clickTimer = 0.09; }
    if (f.tension > 0.8 && rand() < dt * 6) sfx.strain();
  } else {
    f.tension -= dt * 0.55;
    if (f.fishRunning) f.distance += dt * 2.4 * strength;
  }
  if (f.fishRunning) {
    f.stamina = Math.max(0.15, f.stamina - dt * 0.09);
    f.fishX += f.runDir * dt * (120 + 160 * strength);
    if (rand() < dt * 9) splash(f.fishX, WATER_Y + 4, 6, 0.8);
  } else {
    f.fishX += (game.bobber.x - f.fishX) * dt * 0.7;
  }
  f.fishX = Math.max(400, Math.min(1190, f.fishX));
  f.fishY += ((WATER_Y + 46 + f.distance * 4.2) - f.fishY) * dt * 2;
  f.tension = Math.max(0.04, Math.min(1.05, f.tension));
  const snapAt = game.gear.line ? 1.02 : 0.97;
  if (f.tension >= snapAt) { sfx.snap(); loseFish('💥 The line snapped! It was a big one…'); return; }
  if (f.distance > 34) { loseFish('It shook the hook and vanished into the deep.'); return; }
  if (f.distance <= 0.4) landFish();
}

function update(dt) {
  game.time += dt;
  for (const r of game.ripples) r.age += dt;
  game.ripples = game.ripples.filter(r => r.age < r.life);
  for (const s of game.splashes) { s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 620 * dt; }
  game.splashes = game.splashes.filter(s => s.age < s.life);
  for (const sh of game.shadows) {
    sh.x += sh.dir * sh.speed * dt;
    sh.y += Math.sin(game.time * 0.8 + sh.phase) * 7 * dt;
    if (sh.x < 400) sh.dir = 1;
    if (sh.x > 1210) sh.dir = -1;
    if (game.bobber && game.state === 'waiting') { // curious fish drift to the bait
      sh.x += Math.sign(game.bobber.x - sh.x) * dt * 16;
      sh.dir = game.bobber.x >= sh.x ? 1 : -1;
    }
  }
  if (SHOT) return; // staged screenshots hold their pose
  if (!['title', 'summary', 'shop'].includes(game.state)) {
    game.dayT += dt / (DAY_LENGTH * (game.gear.lantern ? 1.3 : 1));
    if (game.dayT >= 1) { endDay(); return; }
  }
  switch (game.state) {
    case 'charging':
      game.power += game.powerDir * dt * 1.15;
      if (game.power >= 1) { game.power = 1; game.powerDir = -1; }
      if (game.power <= 0) { game.power = 0; game.powerDir = 1; }
      break;
    case 'casting':
      game.castAnim.t += dt * 1.7;
      if (game.castAnim.t >= 1) landBobber();
      break;
    case 'waiting':
      game.waitTimer -= dt;
      if (game.waitTimer < 0.7 && rand() < dt * 2.4) { ripple(game.bobber.x, game.bobber.y, 1); sfx.plink(); }
      if (game.waitTimer <= 0) startBite();
      break;
    case 'bite':
      game.biteWindow -= dt;
      if (game.biteWindow <= 0) {
        game.bobber = null;
        game.state = 'ready';
        toast('Too slow — it stole the bait and left.', 2.6);
      }
      break;
    case 'fight':
      updateFight(dt);
      break;
  }
}

function drawLineAndBobber() {
  const tip = rodTip();
  let end = null;
  if (game.state === 'casting' && game.castAnim) {
    const c = game.castAnim, t = Math.min(1, c.t);
    end = {
      x: c.fromX + (c.toX - c.fromX) * t,
      y: c.fromY + (c.toY - c.fromY) * t - Math.sin(t * Math.PI) * 150,
    };
  } else if (game.state === 'fight' && game.fight) {
    end = { x: game.fight.fishX, y: game.fight.fishY - 8 };
  } else if (game.bobber) {
    const dip = game.state === 'bite' ? 13 : Math.sin(game.time * 2.4) * 3;
    end = { x: game.bobber.x, y: WATER_Y + 8 + dip };
  }
  if (!end) { // idle line dangles from the tip
    ctx.strokeStyle = 'rgba(245,240,225,0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 26, tip.y + 90, tip.x + 12 + Math.sin(game.time * 1.6) * 6, tip.y + 168);
    ctx.stroke();
    drawBobber(tip.x + 12 + Math.sin(game.time * 1.6) * 6, tip.y + 176);
    return;
  }
  const sag = game.state === 'fight' ? 6 + (1 - game.fight.tension) * 46 : 34;
  ctx.strokeStyle = game.state === 'fight' && game.fight.tension > 0.85
    ? 'rgba(255,150,110,0.95)' : 'rgba(245,240,225,0.88)';
  ctx.lineWidth = game.state === 'fight' ? 2 : 1.5;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
  ctx.stroke();
  if (game.state !== 'fight') drawBobber(end.x, end.y);
  if (game.state === 'bite') {
    ctx.fillStyle = '#ffb37a';
    ctx.font = '800 54px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', end.x, end.y - 44 + Math.sin(game.time * 14) * 4);
  }
}

function drawBobber(x, y) {
  ctx.fillStyle = '#e2543e';
  ctx.beginPath(); ctx.arc(x, y, 9, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fdf6e8';
  ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(30,40,55,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#31435c';
  ctx.fillRect(x - 1.6, y - 19, 3.2, 11);
}

function draw() {
  const sky = drawSkyAndHills(ctx, game.dayT, game.time);
  drawWater(ctx, sky, game.dayT, game.time, game.ripples);
  // fish shadows under the surface
  for (const sh of game.shadows) {
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.scale(sh.dir, 1);
    drawFish(ctx, sh.species, sh.len, Math.sin(game.time * 3.2 + sh.phase) * 0.8, true);
    ctx.restore();
  }
  // the hooked fish, breaking the surface as it tires
  if (game.state === 'fight' && game.fight) {
    const f = game.fight;
    ctx.save();
    ctx.translate(f.fishX, f.fishY);
    ctx.rotate(Math.sin(game.time * 5) * 0.16 - 0.1);
    ctx.scale(f.runDir < 0 ? -1 : 1, 1);
    drawFish(ctx, f.species, 92 + f.kg * 26, Math.sin(game.time * 11) * 0.95);
    ctx.restore();
    if (f.fishY < WATER_Y + 80) splash(f.fishX, WATER_Y + 4, 1, 0.7);
  }
  drawReeds(ctx, game.time, game.dayT);
  drawPierAndAngler(ctx, game.time, rodTip(), game.gear.lantern, game.dayT);
  drawLineAndBobber();
  // splash droplets
  ctx.fillStyle = 'rgba(235,248,255,0.9)';
  for (const s of game.splashes) {
    ctx.globalAlpha = 1 - s.age / s.life;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawFireflies(ctx, game.time, game.dayT);
  if (game.state !== 'title') {
    ui.drawHud(ctx, game);
    ui.drawLogPanel(ctx, game);
  }
  if (game.state === 'charging') ui.drawPowerMeter(ctx, game.power);
  if (game.state === 'fight') ui.drawTensionMeter(ctx, game);
  if (game.state === 'landed') ui.drawCatchCard(ctx, game);
  if (game.state === 'shop') ui.drawShop(ctx, game);
  if (game.state === 'summary') ui.drawSummary(ctx, game);
  if (game.state === 'title') ui.drawTitle(ctx, game);
  ui.drawToast(ctx, game);
  ui.drawPrompt(ctx, game);
}

// ---- input: keyboard and mouse share one "press" ----
function press() {
  wakeAudio();
  game.held = true;
  switch (game.state) {
    case 'title': startDay(); break;
    case 'summary': game.day += 1; startDay(); break;
    case 'landed': game.state = 'ready'; break;
    case 'ready':
      game.state = 'charging'; game.power = 0; game.powerDir = 1;
      break;
    case 'bite': hookFish(); break;
    case 'waiting': toast('Not yet — wait for the plunge…', 1.6); break;
  }
}
function release() {
  game.held = false;
  if (game.state === 'charging') cast();
}
function buy(item) {
  if (game.gear[item.id]) { toast('Already in your tackle box.', 1.8); return; }
  if (game.coins < item.cost) { sfx.deny(); toast(`Need ${item.cost} 🪙 — sell a better day first.`, 2.2); return; }
  game.coins -= item.cost;
  game.gear[item.id] = true;
  sfx.coin();
  toast(`${item.name.split('→').pop().trim()} is yours!`, 2.4);
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space') { e.preventDefault(); press(); }
  if (['Digit1', 'Digit2', 'Digit3'].includes(e.code)) {
    const n = Number(e.code.slice(-1)) - 1;
    if (game.state === 'shop') buy(GEAR[n]);
    else if (['ready', 'landed'].includes(game.state)) {
      game.spotIndex = n;
      toast(`${SPOTS[n].name} — ${SPOTS[n].blurb}`, 2.6);
    }
  }
  if (e.code === 'Digit4' && game.state === 'shop') buy(GEAR[3]);
  if (e.code === 'KeyB' || e.code === 'Escape') {
    if (game.state === 'shop') game.state = game.shopReturn || 'ready';
    else if (['ready', 'landed'].includes(game.state)) { game.shopReturn = game.state; game.state = 'shop'; }
  }
});
window.addEventListener('keyup', (e) => { if (e.code === 'Space') release(); });
canvas.addEventListener('pointerdown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (W / rect.width);
  const y = (e.clientY - rect.top) * (H / rect.height);
  if (game.state === 'shop') {
    const hit = game.shopRects.find(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (hit) { wakeAudio(); buy(hit.item); }
    return;
  }
  press();
});
window.addEventListener('pointerup', release);
canvas.addEventListener('pointermove', (e) => {
  const rect = canvas.getBoundingClientRect();
  game.aimX = (e.clientX - rect.left) * (W / rect.width);
});

// ---- staged poses for screenshots: real game state, held still ----
function stageShot(name) {
  const byId = (id) => SPECIES.find(s => s.id === id);
  const addCatch = (id, kg) => {
    const species = byId(id);
    const entry = { species, kg, value: fishValue(species, kg), rare: species.rarity <= 0.07, best: false };
    game.catches.push(entry);
    game.dayWorth += entry.value;
    return entry;
  };
  game.time = 14.2;
  if (name === 'cover') {
    game.dayT = 0.62; game.coins = 84;
    addCatch('perch', 1.12); addCatch('trout', 1.86); addCatch('minnow', 0.24);
    const best = addCatch('koi', 2.41); best.best = true;
    game.state = 'fight';
    game.bobber = { x: 820, y: WATER_Y + 40 };
    game.fight = { species: byId('trout'), kg: 2.63, distance: 7.4, tension: 0.68,
      fishX: 822, fishY: WATER_Y + 52, runTimer: 9, fishRunning: true, runDir: 1, stamina: 0.55, clickTimer: 0 };
    ripple(822, WATER_Y + 40, 3); ripple(760, WATER_Y + 30, 3);
    splash(822, WATER_Y + 4, 30, 1.25);
    game.toast = { msg: 'Moon Trout on! Read its runs.', until: 999 };
  } else if (name === 'bite') {
    game.dayT = 0.34; game.coins = 47;
    addCatch('perch', 0.94); addCatch('minnow', 0.18);
    game.state = 'bite';
    game.bobber = { x: 768, y: WATER_Y + 30 };
    game.pendingSpecies = byId('perch');
    ripple(768, WATER_Y + 30, 3); ripple(768, WATER_Y + 30, 3);
    splash(768, WATER_Y + 4, 16, 0.9);
  } else if (name === 'catch') {
    game.dayT = 0.78; game.coins = 112;
    addCatch('perch', 1.12); addCatch('catfish', 3.84); addCatch('trout', 1.57);
    const best = addCatch('koi', 2.41); best.best = true;
    game.lastCatch = best;
    game.state = 'landed';
    splash(330, WATER_Y - 60, 24, 1.1);
  } else if (name === 'shop') {
    game.dayT = 0.5; game.coins = 136;
    addCatch('trout', 2.02); addCatch('perch', 1.3); addCatch('catfish', 4.21); addCatch('minnow', 0.27);
    game.gear.bait = true;
    game.state = 'shop';
  }
}
if (SHOT) stageShot(SHOT);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(SHOT ? dt * 0.25 : dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
