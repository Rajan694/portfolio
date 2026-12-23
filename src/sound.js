// The sound of the field, made on the spot: filtered noise for wind and rain, a few crickets later in the year.
import { store } from './store';

let ctx;
let nodes;
let timer;

function noise(seconds) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.099;
    b1 = 0.963 * b1 + w * 0.2965;
    b2 = 0.57 * b2 + w * 1.0527;
    d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.16;
  }
  // no click where the loop joins
  const n = ctx.sampleRate * 0.4;
  for (let i = 0; i < n; i++) d[i] = d[i] * (i / n) + d[d.length - Math.floor(n) + i] * (1 - i / n);
  return buf;
}

function build() {
  ctx = new AudioContext();
  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(ctx.destination);
  const buf = noise(7);
  const layer = (type, freq, q) => {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.loopEnd = 6.6;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = 0;
    src.connect(f).connect(g).connect(out);
    src.start(0, Math.random() * 5);
    return { f, g };
  };
  nodes = { out, wind: layer('bandpass', 340, 0.7), leaves: layer('highpass', 2600, 0.3), rain: layer('highpass', 1300, 0.2) };
}

function follow() {
  const t = ctx.currentTime;
  const gust = Math.min(1, (store.wind?.energy || 0) * 0.5 + Math.abs(store.speed || 0) * 0.012);
  const slow = 0.5 + 0.5 * Math.sin(t * 0.37) * Math.sin(t * 0.21 + 1);
  const set = (p, v) => p.setTargetAtTime(v, t, 0.35);
  const s = store.season;
  set(nodes.wind.g.gain, 0.3 + slow * 0.25 + gust * 0.5);
  set(nodes.wind.f.frequency, 260 + slow * 180 + gust * 420);
  set(nodes.leaves.g.gain, (0.03 + slow * 0.04 + gust * 0.2) * Math.min(1, s));
  set(nodes.rain.g.gain, 0.34 * Math.max(0, Math.min(1, 1.25 - s * 1.5)));
}

export function setSound(on) {
  if (!ctx) build();
  if (on) ctx.resume();
  nodes.out.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, 0.4);
  clearInterval(timer);
  if (on) timer = setInterval(follow, 160);
  else setTimeout(() => nodes.out.gain.value < 0.02 && ctx.suspend(), 2500);
}
