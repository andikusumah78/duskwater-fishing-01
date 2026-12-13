// fish-art.js — every fish in Duskwater is drawn from its species palette:
// body, belly, fins, stripes and eye, so a perch never looks like a koi.

// Draw one fish centred at (0,0), facing +x, `len` pixels nose to tail.
// `flap` (-1..1) wiggles the tail; `shadow` renders the underwater silhouette.
export function drawFish(ctx, species, len, flap = 0, shadow = false) {
  const h = len * 0.34;
  const body = shadow ? 'rgba(10,30,48,0.38)' : species.body;
  const belly = shadow ? 'rgba(10,30,48,0.38)' : species.belly;
  const fin = shadow ? 'rgba(10,30,48,0.34)' : species.fin;
  const stripe = shadow ? 'rgba(10,30,48,0.3)' : species.stripe;

  ctx.save();
  // tail fin, sweeping with the flap
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.34, 0);
  ctx.quadraticCurveTo(-len * 0.5, -h * 0.55 + flap * h * 0.3, -len * 0.56, -h * 0.78 + flap * h * 0.42);
  ctx.quadraticCurveTo(-len * 0.46, flap * h * 0.26, -len * 0.56, h * 0.78 + flap * h * 0.42);
  ctx.quadraticCurveTo(-len * 0.5, h * 0.55 + flap * h * 0.3, -len * 0.34, 0);
  ctx.fill();

  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -h * 0.95, len * 0.22, -h * 0.4);
  ctx.quadraticCurveTo(0, -h * 0.3, -len * 0.18, -h * 0.42);
  ctx.fill();

  // body
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.28, -h * 0.58, -len * 0.05, -h * 0.5);
  ctx.quadraticCurveTo(-len * 0.34, -h * 0.34, -len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.34, h * 0.34, -len * 0.05, h * 0.5);
  ctx.quadraticCurveTo(len * 0.28, h * 0.58, len * 0.5, 0);
  ctx.fill();

  if (!shadow) {
    // species markings: bold bands for perch, soft blotches for koi and trout
    ctx.save();
    ctx.clip();
    ctx.fillStyle = stripe;
    if (species.id === 'perch' || species.id === 'minnow') {
      ctx.globalAlpha = 0.75;
      for (let i = 0; i < 4; i++) {
        const x = len * (0.18 - i * 0.16);
        ctx.beginPath();
        ctx.ellipse(x, 0, len * 0.045, h * 0.55, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.id === 'koi') {
      ctx.globalAlpha = 0.9;
      for (const [x, y, r] of [[0.22, -0.12, 0.16], [-0.02, 0.14, 0.13], [-0.24, -0.08, 0.1]]) {
        ctx.beginPath();
        ctx.ellipse(len * x, h * y, len * r, h * r * 1.5, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.globalAlpha = 0.55;
      for (let i = 0; i < 14; i++) {
        const x = len * (0.32 - (i % 7) * 0.11);
        const y = h * (i < 7 ? -0.22 : 0.12);
        ctx.beginPath();
        ctx.arc(x, y, len * 0.022, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // scale sheen along the flank
    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(len * (0.1 - i * 0.13), 0, h * 0.34, -1.1, 1.1);
      ctx.stroke();
    }
    ctx.restore();

    // gill curve, pectoral fin, eye, mouth
    ctx.strokeStyle = 'rgba(20,30,40,0.35)';
    ctx.lineWidth = Math.max(1.2, len * 0.012);
    ctx.beginPath();
    ctx.arc(len * 0.24, 0, h * 0.4, -1.15, 1.15);
    ctx.stroke();
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.ellipse(len * 0.08, h * 0.3, len * 0.11, h * 0.2, 0.7 + flap * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fdfdf8';
    ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.14, len * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16202a';
    ctx.beginPath(); ctx.arc(len * 0.375, -h * 0.14, len * 0.026, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,40,0.55)';
    ctx.lineWidth = Math.max(1.2, len * 0.014);
    ctx.beginPath();
    ctx.arc(len * 0.47, h * 0.06, len * 0.05, 0.4, 2.2);
    ctx.stroke();
    if (species.id === 'catfish') { // mudwhisker whiskers
      ctx.strokeStyle = 'rgba(230,235,238,0.8)';
      ctx.lineWidth = Math.max(1, len * 0.01);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.46, h * 0.1 * s);
        ctx.quadraticCurveTo(len * 0.62, h * 0.3 * s, len * 0.72, h * 0.16 * s + flap * 3);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}
