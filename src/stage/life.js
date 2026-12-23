// The living layer over the painting, drawn on a 2D canvas.
// Each season brings its own life: birds cross the green sky, butterflies drift over the flowering grain
// (and dodge your cursor), leaves fall from the old tree when the rice is ripe, and kites fly over the harvest
// while straw dust floats in the low sun. Everything fades with the season it belongs to.
import { SEASONS, paintingRect, treeMask } from '../seasons';
import { calm, store } from '../store';

const rand = (a, b) => a + Math.random() * (b - a);
const pickOne = (list) => list[(Math.random() * list.length) | 0];

const WING = ['#F4E3A1', '#E8A33C', '#FFFFFF', '#F2C46B', '#F7EFD8'];
const LEAF = ['#C99A3A', '#A8742A', '#D9B25A', '#8C6A1E', '#B5822A', '#7E8A2E'];
const KITES = [
  ['#C8452C', '#A2341F'],
  ['#E3A21A', '#C2850E'],
  ['#2F6B8A', '#235571'],
];

// how much of each season is on screen right now (they overlap while one turns into the next)
const weight = (i) => Math.max(0, 1 - Math.abs(store.season - i));

export function startLife(canvas, { phone }) {
  const ctx = canvas.getContext('2d');
  let W = 0;
  let H = 0;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  const k = phone ? 0.8 : 1; // things are a little smaller on a phone

  // The big tree stands in front of the sky. Each season has a mask of its tree, and birds and kites
  // are cut out wherever it is, so they fly behind the canopy (and show through the gaps in the leaves).
  const masks = new Array(SEASONS.length).fill(null);
  const wantMask = (i) => {
    if (masks[i]) return masks[i].complete && masks[i].naturalWidth ? masks[i] : null;
    const img = new Image();
    img.decoding = 'async';
    img.src = treeMask(i);
    masks[i] = img;
    return null;
  };
  function behindTree(lo, hi) {
    const s = Math.max(lo, Math.min(hi, store.season));
    const i = Math.floor(s);
    const j = Math.min(SEASONS.length - 1, i + 1);
    const tt = s - i;
    const r = paintingRect(W, H, phone, store.par);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    // while one painting dissolves into the next, both trees hide what is behind them
    for (const [m, a] of [[i, Math.min(1, (1 - tt) * 2)], [j, Math.min(1, tt * 2)]]) {
      const img = a > 0.01 && wantMask(m);
      if (!img) continue;
      ctx.globalAlpha = a;
      ctx.drawImage(img, r.x, r.y, r.w, r.h);
    }
    ctx.restore();
  }
  const flocks = [];
  const flies = [];
  const leaves = [];
  const motes = [];
  const kites = KITES.map((c, i) => ({
    c,
    // in the open sky right of the canopy; on a phone the canopy fills the top, so they fly below it
    ax: phone ? [0.6, 0.84, 0.3][i] : [0.8, 0.93, 0.66][i],
    ay: phone ? [0.33, 0.39, 0.37][i] : [0.14, 0.26, 0.34][i],
    s: [1.15, 0.85, 0.7][i] * k,
    ph: rand(0, 6),
  }));
  let flockTimer = 1;
  let t = 0;

  function spawnFlock() {
    const dir = Math.random() < 0.6 ? 1 : -1;
    const n = (rand(4, 8) | 0) + (phone ? 0 : 1);
    // mostly in the open sky under the canopy, sometimes higher so they pass behind the leaves
    const y = H * (phone ? rand(0.29, 0.4) : rand(0.1, 0.36));
    const size = rand(0.8, 1.25) * k;
    const birds = [];
    for (let j = 0; j < n; j++) {
      const row = Math.ceil(j / 2);
      const side = j % 2 ? 1 : -1;
      birds.push({ dx: -row * 22 * dir * size + rand(-4, 4), dy: row * 10 * side * size + rand(-3, 3), ph: rand(0, 6), s: size * rand(0.75, 1.05) });
    }
    flocks.push({ x: dir > 0 ? -120 : W + 120, y, dir, speed: rand(55, 95) * (phone ? 0.7 : 1), birds, seed: rand(0, 6) });
  }

  function spawnFly(i) {
    flies.push({
      x: rand(W * 0.1, W * 0.9),
      y: rand(H * 0.42, H * 0.92),
      a: rand(0, Math.PI * 2),
      v: rand(26, 44),
      ph: rand(0, 6),
      s: rand(0.8, 1.2) * k,
      c: pickOne(WING),
      life: 0,
      leaving: false,
      id: i,
    });
  }

  function spawnLeaf() {
    leaves.push({
      x: rand(0, W * (phone ? 0.95 : 0.6)),
      y: rand(-20, H * 0.28),
      vy: rand(34, 64),
      vx: rand(8, 24),
      sway: rand(18, 40),
      ph: rand(0, 6),
      r: rand(0, 6),
      vr: rand(-1.6, 1.6),
      flip: rand(1.2, 2.6),
      s: rand(0.75, 1.25) * k,
      c: pickOne(LEAF),
      life: 0,
    });
  }

  function update(dt) {
    t += dt;
    const p = store.pointer;
    const [wGreen, wFlower, wRipe, wHarvest] = [weight(1), weight(2), weight(3), weight(4)];

    // birds: a new flock every few seconds while the field is green
    flockTimer -= dt * wGreen;
    if (flockTimer <= 0 && wGreen > 0.3) {
      spawnFlock();
      flockTimer = rand(4, 8);
    }
    for (let i = flocks.length - 1; i >= 0; i--) {
      const f = flocks[i];
      f.x += f.dir * f.speed * dt;
      f.y += Math.sin(t * 0.5 + f.seed) * 6 * dt;
      if (f.x < -400 || f.x > W + 400) flocks.splice(i, 1);
    }

    // butterflies: keep about seven in the flowering field, they wander and dodge the cursor
    const want = Math.round(wFlower * (phone ? 5 : 8));
    const living = flies.filter((f) => !f.leaving);
    if (living.length < want) spawnFly(Math.random());
    if (living.length > want) living[0].leaving = true;
    for (let i = flies.length - 1; i >= 0; i--) {
      const f = flies[i];
      f.life = Math.max(0, Math.min(1, f.life + (f.leaving ? -dt : dt)));
      if (f.leaving && f.life <= 0) {
        flies.splice(i, 1);
        continue;
      }
      f.a += (Math.sin(t * 0.9 + f.ph) * 1.4 + Math.sin(t * 2.3 + f.ph * 2) * 0.8) * dt;
      // stay over the field
      if (f.y < H * 0.4) f.a += (Math.PI / 2 - f.a) * 0.6 * dt;
      if (f.x < 30 || f.x > W - 30 || f.y > H - 20) f.a += 2.2 * dt;
      let speed = f.v;
      if (p.active) {
        const dx = f.x - p.x;
        const dy = f.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d < 150) {
          const away = Math.atan2(dy, dx);
          let diff = away - f.a;
          diff = Math.atan2(Math.sin(diff), Math.cos(diff));
          f.a += diff * 4 * dt;
          speed += (150 - d) * 1.6;
        }
      }
      f.x += Math.cos(f.a) * speed * dt;
      f.y += Math.sin(f.a) * speed * dt + Math.sin(t * 7 + f.ph) * 10 * dt;
      f.x = Math.max(-20, Math.min(W + 20, f.x));
      f.y = Math.max(H * 0.25, Math.min(H + 10, f.y));
    }

    // leaves: they let go of the canopy while the rice is ripe, a few more at harvest
    const rate = (wRipe * 3.2 + wHarvest * 0.6) * (phone ? 0.6 : 1);
    if (Math.random() < rate * dt) spawnLeaf();
    for (let i = leaves.length - 1; i >= 0; i--) {
      const l = leaves[i];
      l.life = Math.min(1, l.life + dt * 1.5);
      let wind = 0;
      if (p.active) {
        const d = Math.hypot(l.x - p.x, l.y - p.y);
        if (d < 120) wind = (1 - d / 120) * 40;
      }
      l.x += (l.vx + Math.sin(t * 1.4 + l.ph) * l.sway + p.vx * wind * 0.4) * dt;
      l.y += (l.vy + Math.cos(t * 1.4 + l.ph) * 8) * dt;
      l.r += l.vr * dt;
      if (l.y > H + 30 || l.x > W + 40) leaves.splice(i, 1);
    }

    // straw dust in the low harvest sun
    const wantMotes = Math.round((wHarvest * 44 + wRipe * 10) * (phone ? 0.6 : 1));
    while (motes.length < wantMotes) motes.push({ x: rand(0, W), y: rand(H * 0.2, H), r: rand(0.8, 2.4) * k, vx: rand(4, 16), vy: rand(-10, -2), ph: rand(0, 6) });
    if (motes.length > wantMotes) motes.length = wantMotes;
    for (const m of motes) {
      m.x += (m.vx + Math.sin(t * 0.7 + m.ph) * 6) * dt;
      m.y += (m.vy + Math.cos(t * 0.5 + m.ph) * 4) * dt;
      if (m.x > W + 10) m.x = -10;
      if (m.y < H * 0.15) m.y = H + 10;
    }
  }

  function bird(x, y, s, ph, a) {
    const w = Math.sin(t * 9 + ph);
    ctx.globalAlpha = a;
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(x - 11 * s, y - w * 7 * s);
    ctx.quadraticCurveTo(x - 5 * s, y - 3 * s - w * 2 * s, x, y);
    ctx.quadraticCurveTo(x + 5 * s, y - 3 * s - w * 2 * s, x + 11 * s, y - w * 7 * s);
    ctx.stroke();
  }

  function butterfly(f) {
    const open = 0.2 + 0.8 * Math.abs(Math.sin(t * 13 + f.ph));
    const s = f.s;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.a + Math.PI / 2);
    ctx.globalAlpha = f.life * weight(2) * 1.4;
    ctx.fillStyle = f.c;
    ctx.strokeStyle = 'rgba(70,55,25,.55)';
    ctx.lineWidth = 0.6;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * 4.6 * s * open, -2 * s, 4.6 * s * open, 4 * s, side * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(side * 3.2 * s * open, 3 * s, 3.2 * s * open, 2.8 * s, -side * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#3A2F1A';
    ctx.fillRect(-0.6 * s, -4 * s, 1.2 * s, 8 * s);
    ctx.restore();
  }

  function leaf(l) {
    const s = l.s;
    ctx.save();
    ctx.translate(l.x, l.y);
    ctx.rotate(l.r);
    ctx.scale(1, Math.cos(t * l.flip + l.ph));
    ctx.globalAlpha = l.life * Math.min(1, (weight(3) + weight(4) * 0.5) * 1.6);
    ctx.fillStyle = l.c;
    ctx.beginPath();
    ctx.moveTo(-10 * s, 0);
    ctx.quadraticCurveTo(0, -7 * s, 10 * s, 0);
    ctx.quadraticCurveTo(0, 7 * s, -10 * s, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.25)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-10 * s, 0);
    ctx.lineTo(10 * s, 0);
    ctx.stroke();
    ctx.restore();
  }

  function kite(kt, a) {
    const s = kt.s * 22;
    const rise = (1 - Math.min(1, a * 1.5)) * H * 0.25;
    const x = kt.ax * W + Math.sin(t * 0.6 + kt.ph) * 16 + Math.sin(t * 1.7 + kt.ph) * 4;
    const y = kt.ay * H + Math.sin(t * 0.9 + kt.ph * 2) * 10 - rise;
    const tilt = Math.sin(t * 0.7 + kt.ph) * 0.16;
    ctx.globalAlpha = Math.min(1, a * 1.5);

    // the string runs down to someone standing in the field, out of the picture
    ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.3);
    ctx.quadraticCurveTo(x - s * 2, y + H * 0.4, W * (0.4 + kt.ax * 0.3), H + 10);
    ctx.stroke();

    // tail
    ctx.strokeStyle = kt.c[0];
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y + s * 1.2);
    for (let j = 1; j <= 8; j++) {
      const ty = y + s * 1.2 + j * s * 0.28;
      const tx = x + Math.sin(t * 3 + j * 0.8 + kt.ph) * j * 1.6 - j * 2;
      ctx.lineTo(tx, ty);
    }
    ctx.stroke();

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.78, 0);
    ctx.lineTo(0, s * 1.2);
    ctx.lineTo(-s * 0.78, 0);
    ctx.closePath();
    ctx.fillStyle = kt.c[0];
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.78, 0);
    ctx.lineTo(0, s * 1.2);
    ctx.closePath();
    ctx.fillStyle = kt.c[1];
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,25,10,.45)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(0, s * 1.2);
    ctx.moveTo(-s * 0.78, 0);
    ctx.quadraticCurveTo(0, -s * 0.25, s * 0.78, 0);
    ctx.stroke();
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const wHarvest = weight(4);

    // the far things first, then the tree cuts them
    if (flocks.length) {
      ctx.strokeStyle = '#2A2D31';
      ctx.lineCap = 'round';
      const a = Math.min(1, weight(1) * 1.5) * 0.85;
      for (const f of flocks) for (const b of f.birds) bird(f.x + b.dx, f.y + b.dy + Math.sin(t * 1.3 + b.ph) * 2, b.s, b.ph, a);
      ctx.globalAlpha = 1;
      behindTree(0, 2);
    }
    if (wHarvest > 0.02) {
      for (const kt of kites) kite(kt, wHarvest);
      ctx.globalAlpha = 1;
      behindTree(3, 4);
    }

    // near things: dust, butterflies and falling leaves are in front of the tree
    if (motes.length) {
      ctx.fillStyle = '#FFEFC2';
      for (const m of motes) {
        ctx.globalAlpha = (0.35 + 0.35 * Math.sin(t * 2 + m.ph)) * Math.min(1, wHarvest + weight(3) * 0.4);
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const f of flies) butterfly(f);
    for (const l of leaves) leaf(l);
    ctx.globalAlpha = 1;
  }

  let last = performance.now();
  let raf;
  let wasCalm = false;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (document.hidden) return;
    if (store.reduced) {
      if (!wasCalm) ctx.clearRect(0, 0, W, H);
      wasCalm = true;
      return;
    }
    if (calm()) return; // paused: leave the last frame on screen
    wasCalm = false;
    update(dt);
    draw();
  };
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
  };
}
