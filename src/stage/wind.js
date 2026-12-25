// The air over the page: a small stable-fluid simulation on a screen-space grid.
// The cursor, a finger and the scroll push it; the rice, the name, the cloth, the leaves and the
// kite all read the same grid, so one gesture moves everything.
import { DataTexture, DataUtils, HalfFloatType, LinearFilter, RGBAFormat } from 'three';

const GX = 72;
const GY = 44;
const N = GX * GY;
const at = (x, y) => x + y * GX;
const half = DataUtils.toHalfFloat;

export const createWind = () => {
  let u = new Float32Array(N); // velocity in screen heights per second, x to the right
  let v = new Float32Array(N); // y up
  let u0 = new Float32Array(N);
  let v0 = new Float32Array(N);
  const p = new Float32Array(N);
  const div = new Float32Array(N);
  const data = new Uint16Array(N * 4);
  const texture = new DataTexture(data, GX, GY, RGBAFormat, HalfFloatType);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;

  let aspect = 1.6;
  let energy = 0; // how stirred up the air is, used for sound and for ribbons

  const sampleField = (f, x, y) => {
    x = x < 0 ? 0 : x > GX - 1.001 ? GX - 1.001 : x;
    y = y < 0 ? 0 : y > GY - 1.001 ? GY - 1.001 : y;
    const i = x | 0;
    const j = y | 0;
    const a = x - i;
    const b = y - j;
    const k = at(i, j);
    return (f[k] * (1 - a) + f[k + 1] * a) * (1 - b) + (f[k + GX] * (1 - a) + f[k + GX + 1] * a) * b;
  };

  // push the air at a point. sx, sy in 0..1 (y up); dx, dy in screen heights per second
  const splat = (sx, sy, dx, dy, radius = 0.09, burst = 0) => {
    const cx = sx * (GX - 1);
    const cy = sy * (GY - 1);
    const rx = (radius / aspect) * GX;
    const ry = radius * GY;
    const x0 = Math.max(1, Math.floor(cx - rx * 2.2));
    const x1 = Math.min(GX - 2, Math.ceil(cx + rx * 2.2));
    const y0 = Math.max(1, Math.floor(cy - ry * 2.2));
    const y1 = Math.min(GY - 2, Math.ceil(cy + ry * 2.2));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const ax = (x - cx) / rx;
        const ay = (y - cy) / ry;
        const g = Math.exp(-(ax * ax + ay * ay) * 1.4);
        const k = at(x, y);
        u[k] += (dx + ax * burst) * g;
        v[k] += (dy + ay * burst) * g;
      }
  };

  const advect = (out, f, dt) => {
    const sx = (dt / aspect) * GX;
    const sy = dt * GY;
    for (let y = 1; y < GY - 1; y++)
      for (let x = 1; x < GX - 1; x++) {
        const k = at(x, y);
        out[k] = sampleField(f, x - u[k] * sx, y - v[k] * sy);
      }
  };

  const project = () => {
    for (let y = 1; y < GY - 1; y++)
      for (let x = 1; x < GX - 1; x++) {
        const k = at(x, y);
        div[k] = -0.5 * (u[k + 1] - u[k - 1] + v[k + GX] - v[k - GX]);
        p[k] *= 0.8; // last frame's pressure is a good first guess
      }
    for (let it = 0; it < 10; it++)
      for (let y = 1; y < GY - 1; y++)
        for (let x = 1; x < GX - 1; x++) {
          const k = at(x, y);
          p[k] = (div[k] + p[k - 1] + p[k + 1] + p[k - GX] + p[k + GX]) * 0.25;
        }
    for (let y = 1; y < GY - 1; y++)
      for (let x = 1; x < GX - 1; x++) {
        const k = at(x, y);
        u[k] -= 0.5 * (p[k + 1] - p[k - 1]);
        v[k] -= 0.5 * (p[k + GX] - p[k - GX]);
      }
  };

  const step = (dt) => {
    advect(u0, u, dt);
    advect(v0, v, dt);
    [u, u0] = [u0, u];
    [v, v0] = [v0, v];
    project();
    const fade = Math.exp(-dt * 1.15);
    let e = 0;
    for (let k = 0, o = 0; k < N; k++, o += 4) {
      u[k] *= fade;
      v[k] *= fade;
      const uu = u[k] > 6 ? 6 : u[k] < -6 ? -6 : u[k];
      const vv = v[k] > 6 ? 6 : v[k] < -6 ? -6 : v[k];
      e += uu * uu + vv * vv;
      data[o] = half(uu);
      data[o + 1] = half(vv);
    }
    energy += (Math.sqrt(e / N) - energy) * 0.1;
    texture.needsUpdate = true;
  };

  const out = [0, 0];
  return {
    texture,
    step,
    splat,
    resize: (a) => (aspect = a),
    get energy() {
      return energy;
    },
    // wind at a screen point, 0..1 with y up
    sample(sx, sy) {
      const x = sx * (GX - 1);
      const y = sy * (GY - 1);
      out[0] = sampleField(u, x, y);
      out[1] = sampleField(v, x, y);
      return out;
    },
    clear() {
      [u, v, u0, v0, p].forEach((f) => f.fill(0));
      step(0.016);
    },
  };
};
