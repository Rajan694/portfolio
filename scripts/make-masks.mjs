// Cuts the big foreground tree out of a season painting as an alpha mask, so the life layer can
// fly birds and kites behind it. White, opaque = tree; transparent = sky and everything far away.
// Gaps between the leaves stay transparent, so a bird behind the canopy shows through them.
//   usage: node scripts/make-masks.mjs      (needs ffmpeg)
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'public/images/season');
const W = 1344;
const H = 756;

function mask(id) {
  const rgb = execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', path.join(dir, `${id}.webp`), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: W * H * 4 });
  const a = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 3;
      const r = rgb[o];
      const g = rgb[o + 1];
      const b = rgb[o + 2];
      const lo = Math.min(r, g, b);
      const hi = Math.max(r, g, b);
      // blue sky, white clouds, or the grey monsoon sky (dull and fairly light)
      const sky = (b > r + 22 && b >= g - 6) || (lo > 180 && hi - lo < 55) || (lo > 85 && hi - lo < 26);
      if (sky) continue;
      const fx = x / W;
      const fy = y / H;
      // the canopy fills the top of the picture; below it only the trunk and its hanging roots count
      const canopy = fy < 0.335 && fx < 0.76;
      const brown = r > b + 18 && r >= g - 12;
      const trunk = fy < 0.45 && fx > 0.04 && fx < 0.29 && (brown || hi < 70);
      if (canopy || trunk) a[y * W + x] = 255;
    }
  }
  // soften the edge by a pixel so the cut is not jagged
  const out = Buffer.alloc(W * H * 2);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let s = 0;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          s += a[yy * W + xx];
          n++;
        }
      }
      out[(y * W + x) * 2] = 255;
      out[(y * W + x) * 2 + 1] = Math.round(s / n);
    }
  }
  const file = path.join(dir, `${id}-tree.png`);
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'ya8', '-s', `${W}x${H}`, '-i', '-', '-compression_level', '9', file], { input: out });
  console.log(file);
}

for (const id of process.argv.slice(2).length ? process.argv.slice(2) : ['monsoon', 'green', 'flowering', 'ripe', 'harvest']) mask(id);
