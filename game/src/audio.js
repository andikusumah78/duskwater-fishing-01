// audio.js — tiny WebAudio synth: splashes, plinks and the reel's ratchet.
// No audio files; every sound is a few oscillators and filtered noise.

let ctx = null;
let master = null;

export function wakeAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, filterFreq, gain = 0.25, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  castWhoosh() { noise(0.35, 1400, 0.12); },
  splash(big = false) { noise(big ? 0.5 : 0.3, big ? 900 : 1200, big ? 0.4 : 0.22); tone(320, 0.18, 'sine', 0.08, 140); },
  plink() { tone(880, 0.12, 'sine', 0.12, 660); },
  bite() { tone(1180, 0.1, 'triangle', 0.22); tone(1560, 0.14, 'triangle', 0.22, null, 0.09); },
  reelClick() { tone(2100, 0.03, 'square', 0.045); },
  strain() { tone(190, 0.16, 'sawtooth', 0.05, 240); },
  snap() { noise(0.12, 3200, 0.3); tone(1400, 0.2, 'sine', 0.14, 300); },
  catchJingle(rare = false) {
    const notes = rare ? [659, 880, 1108, 1318] : [523, 659, 784];
    notes.forEach((n, i) => tone(n, 0.28, 'triangle', 0.18, null, i * 0.11));
  },
  coin() { tone(1568, 0.1, 'square', 0.07); tone(2093, 0.22, 'square', 0.07, null, 0.07); },
  deny() { tone(220, 0.18, 'triangle', 0.14, 185); },
};
