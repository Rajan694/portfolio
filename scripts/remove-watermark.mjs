// Removes the Gemini sparkle watermark from the bottom-right of the season paintings.
// The sparkle is white blended over the painting at partial opacity, so instead of painting over it
// this undoes the blend:  painting = (seen - alpha * white) / (1 - alpha).
// The sparkle's position, size, shape and opacity are fitted from the images themselves (see below).
//   usage: node scripts/remove-watermark.mjs <out-dir> <name>=<image.png> [<name>=<image.png> ...]
//   e.g.   node scripts/remove-watermark.mjs ../paintings monsoon="../Gemini_….png" green="../Gemini_… (1).png"
// Needs ffmpeg. All images must be the same size (Gemini puts the mark in the same place).
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const [outDir, ...pairs] = process.argv.slice(2);
if (!outDir || !pairs.length) {
  console.error('usage: node scripts/remove-watermark.mjs <out-dir> <name>=<image.png> ...');
  process.exit(1);
}
const jobs = pairs.map((p) => {
  const i = p.indexOf('=');
  return { name: p.slice(0, i), file: p.slice(i + 1) };
});

const size = (file) =>
  execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file])
    .toString()
    .trim()
    .split(',')
    .map(Number);
const [W, H] = size(jobs[0].file);
const images = jobs.map(({ file }) => {
  const [w, h] = size(file);
  if (w !== W || h !== H) throw new Error(`${file} is ${w}x${h}, expected ${W}x${H}`);
  return execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], {
    maxBuffer: W * H * 3 + 1024,
  });
});

// The sparkle: a four-pointed star |dx/r|^p + |dy/r|^p <= 1, whose edge fades out over `soft` pixels
// (sampled 4x4 per pixel).
const alphaAt = (x, y, { cx, cy, r, p, a, soft }) => {
  let sum = 0;
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      const u = Math.abs(x + (i + 0.5) / 4 - cx) / r;
      const v = Math.abs(y + (j + 0.5) / 4 - cy) / r;
      const scale = (u ** p + v ** p) ** (1 / p); // 1 on the edge, smaller inside
      sum += Math.min(1, Math.max(0, 0.5 - ((scale - 1) * r) / soft));
    }
  return (a * sum) / 16;
};

// Starting guess, measured by eye on the 1344x756 paintings, scaled to the actual size.
const k = W / 1344;
let m = { cx: 1226 * k, cy: 636 * k, r: 25 * k, p: 0.7, a: 0.4, soft: 1, white: 255 };
const box = {
  x0: Math.floor(m.cx - 40 * k),
  x1: Math.ceil(m.cx + 40 * k),
  y0: Math.floor(m.cy - 40 * k),
  y1: Math.ceil(m.cy + 40 * k),
};

// Seen through the sparkle, every pixel's distance from white shrinks by the same factor (1 - alpha):
//   white - seen = (1 - alpha) * (white - painting)
// so log(white - seen), averaged over every image and colour channel, is the painting's own (smooth on
// average) level plus log(1 - alpha). The sparkle stands out clearly in that average, whatever the texture.
const bw = box.x1 - box.x0;
const bh = box.y1 - box.y0;
const D = new Float64Array(bw * bh);
for (const img of images)
  for (let y = 0; y < bh; y++)
    for (let x = 0; x < bw; x++) {
      const s = ((box.y0 + y) * W + box.x0 + x) * 3;
      for (let c = 0; c < 3; c++) D[y * bw + x] += Math.log(Math.max(1, m.white - img[s + c])) / (images.length * 3);
    }

// Fit: D = b0 + b1*x + b2*y + log(1 - alpha(x, y)). For a given sparkle the plane comes from least squares;
// the cost is what is left over.
const cost = (model) => {
  const n = bw * bh;
  const r = new Float64Array(n);
  const X = [];
  for (let y = 0; y < bh; y++)
    for (let x = 0; x < bw; x++) {
      const A = alphaAt(box.x0 + x, box.y0 + y, model);
      r[y * bw + x] = D[y * bw + x] - Math.log(1 - A);
      X.push([1, x / bw - 0.5, y / bh - 0.5]);
    }
  // normal equations for the plane (3x3)
  const M = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const v = [0, 0, 0];
  for (let i = 0; i < n; i++)
    for (let a = 0; a < 3; a++) {
      v[a] += X[i][a] * r[i];
      for (let b = 0; b < 3; b++) M[a][b] += X[i][a] * X[i][b];
    }
  const det = (m) =>
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const d = det(M);
  const coef = [0, 1, 2].map((k) => det(M.map((row, i) => row.map((x, j) => (j === k ? v[i] : x)))) / d);
  let sse = 0;
  for (let i = 0; i < n; i++) {
    const e = r[i] - (coef[0] + coef[1] * X[i][1] + coef[2] * X[i][2]);
    sse += e * e;
  }
  return sse;
};

// Coordinate descent: nudge one value at a time, keep what lowers the cost, then take smaller steps.
const limits = { cx: [0, W], cy: [0, H], r: [10 * k, 45 * k], p: [0.3, 1.5], a: [0.02, 0.9], soft: [0.2, 8] };
const step = { cx: 2 * k, cy: 2 * k, r: 2 * k, p: 0.1, a: 0.05, soft: 0.5 };
let best = cost(m);
for (let round = 0; round < 10; round++) {
  let improved = true;
  while (improved) {
    improved = false;
    for (const key of Object.keys(step)) {
      for (const dir of [1, -1]) {
        const v = Math.min(limits[key][1], Math.max(limits[key][0], m[key] + dir * step[key]));
        const trial = { ...m, [key]: v };
        const c = cost(trial);
        if (c < best - 1e-9) {
          best = c;
          m = trial;
          improved = true;
        }
      }
    }
  }
  for (const key of Object.keys(step)) step[key] /= 2;
}
console.log('fitted sparkle:', Object.fromEntries(Object.entries(m).map(([key, v]) => [key, +v.toFixed(3)])));

// Undo the blend in every image and save it.
mkdirSync(outDir, { recursive: true });
const pad = Math.ceil(m.r + 3);
jobs.forEach(({ name }, n) => {
  const img = Buffer.from(images[n]);
  for (let y = Math.floor(m.cy - pad); y <= Math.ceil(m.cy + pad); y++)
    for (let x = Math.floor(m.cx - pad); x <= Math.ceil(m.cx + pad); x++) {
      const A = alphaAt(x, y, m);
      if (!A) continue;
      const s = (y * W + x) * 3;
      for (let c = 0; c < 3; c++)
        img[s + c] = Math.round(Math.min(255, Math.max(0, (img[s + c] - A * m.white) / (1 - A))));
    }
  const out = path.join(outDir, `${name}.png`);
  execFileSync(
    'ffmpeg',
    ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-i', '-', out],
    { input: img },
  );
  console.log('wrote', out);
});
