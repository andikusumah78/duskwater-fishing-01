// world.js — the lake's cast of characters: species, spots, gear and the day clock.
// Everything the simulation needs to know about Duskwater lives here as data.

export const SPECIES = [
  { id: 'minnow',  name: 'Glass Minnow',   minKg: 0.05, maxKg: 0.3,  coinsPerKg: 14,  strength: 0.25, rarity: 0.34,
    body: '#b8d8e8', belly: '#eef7fb', fin: '#7fb2c9', stripe: '#5d93ad', spots: ['pier', 'reeds'] },
  { id: 'perch',   name: 'Ember Perch',    minKg: 0.3,  maxKg: 1.4,  coinsPerKg: 22,  strength: 0.45, rarity: 0.26,
    body: '#e8863a', belly: '#f7c98b', fin: '#b85a1e', stripe: '#8a3d12', spots: ['pier', 'reeds', 'deep'] },
  { id: 'trout',   name: 'Moon Trout',     minKg: 0.6,  maxKg: 2.8,  coinsPerKg: 34,  strength: 0.62, rarity: 0.18,
    body: '#7d9fc4', belly: '#e8eef7', fin: '#4a6d99', stripe: '#d98cb3', spots: ['reeds', 'deep'] },
  { id: 'catfish', name: 'Mudwhisker',     minKg: 1.2,  maxKg: 5.5,  coinsPerKg: 30,  strength: 0.8,  rarity: 0.12,
    body: '#5b6672', belly: '#a9b2ba', fin: '#39414a', stripe: '#2c333b', spots: ['deep', 'pier'] },
  { id: 'koi',     name: 'Lantern Koi',    minKg: 0.8,  maxKg: 3.2,  coinsPerKg: 85,  strength: 0.7,  rarity: 0.07,
    body: '#f2f0e6', belly: '#ffffff', fin: '#e2543e', stripe: '#e2543e', spots: ['reeds'] },
  { id: 'sturgeon',name: 'Old Duskwater',  minKg: 4.0,  maxKg: 12.0, coinsPerKg: 60,  strength: 1.0,  rarity: 0.03,
    body: '#4d5d57', belly: '#c9cfc4', fin: '#31403a', stripe: '#e8d28a', spots: ['deep'] },
];

export const SPOTS = [
  { id: 'pier',  key: '1', name: 'Old Pier',    castX: [430, 900],  depth: 0.45, blurb: 'Steady bites, honest fish.' },
  { id: 'reeds', key: '2', name: 'Reed Shallows', castX: [560, 1030], depth: 0.3, blurb: 'Koi drift here at dusk.' },
  { id: 'deep',  key: '3', name: 'The Deep Hole', castX: [700, 1150], depth: 0.75, blurb: 'Heavy fish, long fights.' },
];

export const GEAR = [
  { id: 'rod',     name: 'Bamboo Rod → Carbon Rod', cost: 60,  blurb: '+cast power, steadier tension' },
  { id: 'line',    name: 'Silk Line → Braided Line', cost: 45, blurb: 'line snaps far less often' },
  { id: 'bait',    name: 'Glow Bait',                cost: 35, blurb: 'bites come sooner, rarer fish' },
  { id: 'lantern', name: 'Brass Lantern',            cost: 50, blurb: 'fish longer into the night' },
];

export const DAY_LENGTH = 150; // seconds of play from late afternoon to full dark

// The sky walks through these stops as the day clock runs 0..1.
export const SKY_STOPS = [
  { t: 0.0,  top: '#7fb2dd', mid: '#cfe3ef', low: '#f6dfae', water: '#3d7ea6', deep: '#1d4e6b', sun: '#fff3c4' },
  { t: 0.45, top: '#5d7fb8', mid: '#e8a56b', low: '#f7c873', water: '#35648c', deep: '#173d5c', sun: '#ffd98a' },
  { t: 0.75, top: '#3b3f6e', mid: '#b65c6e', low: '#f0915c', water: '#274a73', deep: '#10283f', sun: '#ff9d5c' },
  { t: 1.0,  top: '#141a33', mid: '#2c3358', low: '#57406b', water: '#16283f', deep: '#081426', sun: '#e8ecf7' },
];

export function skyAt(t) {
  const stops = SKY_STOPS;
  let a = stops[0], b = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (t >= stops[i].t && t <= stops[i + 1].t) { a = stops[i]; b = stops[i + 1]; break; }
  }
  const f = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t);
  const mix = (ca, cb) => {
    const pa = [1, 3, 5].map(i => parseInt(ca.slice(i, i + 2), 16));
    const pb = [1, 3, 5].map(i => parseInt(cb.slice(i, i + 2), 16));
    return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * f)).join(',')})`;
  };
  return { top: mix(a.top, b.top), mid: mix(a.mid, b.mid), low: mix(a.low, b.low),
           water: mix(a.water, b.water), deep: mix(a.deep, b.deep), sun: mix(a.sun, b.sun) };
}

export function clockLabel(t) {
  const minutes = 16 * 60 + Math.round(t * 5.5 * 60); // 16:00 → 21:30
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function pickSpecies(rng, spotId, glowBait) {
  const pool = SPECIES.filter(s => s.spots.includes(spotId));
  let total = 0;
  const weights = pool.map(s => {
    let w = s.rarity;
    if (glowBait && s.rarity < 0.15) w *= 2.2; // glow bait tempts the rare ones
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function rollWeight(rng, species) {
  const skew = Math.pow(rng(), 1.6); // most fish modest, a few are trophies
  return species.minKg + skew * (species.maxKg - species.minKg);
}

export function fishValue(species, kg) {
  return Math.max(1, Math.round(kg * species.coinsPerKg));
}
