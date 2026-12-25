// The sound of the field, made on the spot with no audio files. Every season has its own scene: a bed of wind, leaves
// and rain made of filtered noise, and small voices (drops, birds, bees, crickets) on top. Scenes crossfade as you scroll.
import { store } from './store';

const FADE = 0.7; // seconds: how gently one scene gives way to the next
const TAU = Math.PI * 2;

// the bed under each season: how loud the wind, leaves and rain are, and how bright the wind is
const BEDS = [
  { wind: 0.08, tone: 260, leaves: 0, rain: 0.3 }, // monsoon
  { wind: 0.12, tone: 400, leaves: 0.05, rain: 0 }, // green
  { wind: 0.08, tone: 340, leaves: 0.025, rain: 0 }, // flowering
  { wind: 0.09, tone: 440, leaves: 0.12, rain: 0 }, // ripe
  { wind: 0.09, tone: 300, leaves: 0.025, rain: 0 }, // harvest
];

let ctx;
let nodes;
let voices;
let timer;
let sleep;

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/* ---------- sounds, each drawn once into a short buffer ---------- */

const draw = (seconds, sample) => {
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = sample(i / ctx.sampleRate);
  return buf;
};

const noise = (seconds) => {
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  const buf = draw(seconds, () => {
    const w = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.099;
    b1 = 0.963 * b1 + w * 0.2965;
    b2 = 0.57 * b2 + w * 1.0527;
    return (b0 + b1 + b2 + w * 0.1848) * 0.16;
  });
  // no click where the loop joins
  const d = buf.getChannelData(0);
  const n = Math.floor(ctx.sampleRate * 0.4);
  for (let i = 0; i < n; i++) d[i] = d[i] * (i / n) + d[d.length - n + i] * (1 - i / n);
  return buf;
};

// whistled notes, [start, length, from Hz, to Hz]: birds and doves
const whistle = (notes, breath = 0) => {
  const last = notes.at(-1);
  let phase = 0;
  return draw(last[0] + last[1], (t) => {
    const note = notes.find(([at, len]) => t >= at && t < at + len);
    if (!note) return 0;
    const u = (t - note[0]) / note[1];
    phase += (TAU * (note[2] + (note[3] - note[2]) * u)) / ctx.sampleRate;
    return (
      Math.sin(Math.PI * u) ** 1.5 * (Math.sin(phase) + 0.18 * Math.sin(phase * 2) + breath * (Math.random() - 0.5))
    );
  });
};

// a cricket's chirp: a few quick strokes of the wings on one high note
const chirp = (hz, strokes) =>
  draw(strokes * 0.031, (t) => {
    const u = (t % 0.031) / 0.021;
    return u < 1 ? Math.sin(Math.PI * u) ** 2 * (Math.sin(TAU * hz * t) + 0.2 * Math.sin(TAU * hz * 2 * t)) : 0;
  });

const drop = () =>
  draw(0.12, (t) => Math.min(1, t * 900) * Math.exp(-t * 48) * Math.sin(TAU * (900 * t + 3800 * t * t)));

const frog = () =>
  draw(0.42, (t) => {
    const u = (t * 34) % 1;
    return (
      Math.sin((Math.PI * t) / 0.42) * Math.exp(-u * 4) * (Math.sin(TAU * 640 * t) + 0.6 * Math.sin(TAU * 1310 * t))
    );
  });

const thunder = () => {
  let a = 0;
  let b = 0;
  return draw(7, (t) => {
    a += (Math.random() * 2 - 1 - a) * 0.035;
    b += (a - b) * 0.035;
    const roll = 0.6 + 0.4 * Math.sin(t * 5.1) * Math.sin(t * 2.3 + 1);
    return b * 14 * roll * Math.min(1, t * 2.5) * Math.exp(-t * 0.62) * Math.min(1, (7 - t) * 2);
  });
};

const bee = () => {
  let phase = 0;
  return draw(3.6, (t) => {
    phase += (TAU * (205 + 14 * Math.sin(t * 3.1) + 5 * Math.sin(t * 17))) / ctx.sampleRate;
    let v = 0;
    for (let k = 1; k < 8; k++) v += Math.sin(phase * k) / k ** 0.8;
    return v * 0.4 * Math.sin((Math.PI * t) / 3.6) ** 2;
  });
};

// paper shaking on the kite's tail
const flutter = () =>
  draw(
    1.5,
    (t) =>
      (Math.random() * 2 - 1) *
      (0.5 + 0.5 * Math.sin(TAU * (15 * t + 1.6 * Math.sin(t * 4)))) ** 3 *
      Math.sin((Math.PI * t) / 1.5) ** 2,
  );

/* ---------- the scenes ---------- */

// scene, sounds to choose from, loudness, seconds between two, and where it sits: a place from -1 to 1, or anywhere
const cast = () => {
  const crickets = [chirp(4350, 4), chirp(4780, 3), chirp(3960, 5), chirp(5200, 3)];
  const songs = [
    whistle([
      [0, 0.11, 3300, 2500],
      [0.16, 0.11, 3500, 2600],
      [0.32, 0.2, 2700, 3900],
    ]),
    whistle([
      [0, 0.16, 2300, 3100],
      [0.2, 0.26, 3200, 2200],
    ]),
    whistle([0, 1, 2, 3, 4, 5].map((i) => [i * 0.075, 0.055, 4300 - i * 110, 3500 - i * 90])),
  ];
  const finches = [
    whistle([[0, 0.05, 3400, 4700]]),
    whistle([
      [0, 0.04, 4600, 3500],
      [0.08, 0.05, 4400, 3300],
    ]),
  ];
  const dove = whistle(
    [
      [0, 0.24, 500, 560],
      [0.34, 0.14, 590, 570],
      [0.56, 0.5, 560, 470],
    ],
    0.12,
  );
  return [
    { scene: 0, sounds: [drop()], gain: 0.13, gap: [0.03, 0.22], bend: 0.45 },
    { scene: 0, sounds: [frog()], gain: 0.1, gap: [1.6, 4.5], bend: 0.18 },
    { scene: 0, sounds: [thunder()], gain: 0.6, gap: [13, 26], bend: 0.12 },

    { scene: 1, sounds: songs, gain: 0.26, gap: [0.9, 2.8], bend: 0.12 },
    { scene: 1, sounds: songs, gain: 0.09, gap: [1.2, 3.5], bend: 0.2 },

    { scene: 2, sounds: [bee()], gain: 0.22, gap: [2.2, 4.4], bend: 0.12, fly: true },
    { scene: 2, sounds: [dove], gain: 0.26, gap: [4, 8], bend: 0.05 },
    { scene: 2, sounds: songs, gain: 0.06, gap: [3, 7], bend: 0.15 },

    { scene: 3, sounds: finches, gain: 0.18, gap: [0.15, 1.7], bend: 0.12 },
    { scene: 3, sounds: [crickets[0]], gain: 0.15, gap: [0.72, 0.84], bend: 0.01, pan: -0.6 },
    { scene: 3, sounds: [crickets[1]], gain: 0.1, gap: [0.95, 1.2], bend: 0.01, pan: 0.7 },

    { scene: 4, sounds: [crickets[0]], gain: 0.39, gap: [0.52, 0.6], bend: 0.01, pan: -0.55 },
    { scene: 4, sounds: [crickets[1]], gain: 0.29, gap: [0.66, 0.78], bend: 0.01, pan: 0.65 },
    { scene: 4, sounds: [crickets[2]], gain: 0.21, gap: [0.85, 1.05], bend: 0.01, pan: 0.15 },
    { scene: 4, sounds: [crickets[3]], gain: 0.13, gap: [0.4, 0.95], bend: 0.02, pan: -0.9 },
    { scene: 4, sounds: [flutter()], gain: 0.13, gap: [2.5, 6], bend: 0.2 },
  ];
};

const build = () => {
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
  const scenes = BEDS.map(() => {
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(out);
    return g;
  });
  nodes = {
    out,
    scenes,
    wind: layer('bandpass', 340, 0.7),
    leaves: layer('highpass', 2600, 0.3),
    rain: layer('highpass', 1300, 0.2),
  };
  voices = cast();
};

const play = (v, at) => {
  const src = ctx.createBufferSource();
  src.buffer = pick(v.sounds);
  src.playbackRate.value = 1 + rand(-v.bend, v.bend);
  const g = ctx.createGain();
  g.gain.value = v.gain * rand(0.55, 1);
  const p = ctx.createStereoPanner();
  p.pan.value = v.pan ?? rand(-0.85, 0.85);
  if (v.fly) {
    const from = pick([-0.9, 0.9]);
    p.pan.setValueAtTime(from, at);
    p.pan.linearRampToValueAtTime(-from, at + src.buffer.duration);
  }
  src.connect(g).connect(p).connect(nodes.scenes[v.scene]);
  src.start(at);
};

const follow = () => {
  const t = ctx.currentTime;
  const gust = Math.min(1, (store.wind?.energy || 0) * 0.5 + Math.abs(store.speed || 0) * 0.012);
  const slow = 0.5 + 0.5 * Math.sin(t * 0.37) * Math.sin(t * 0.21 + 1);

  // how much of each scene is here: one of them between the turns, two while a season changes
  const share = BEDS.map((_, i) => Math.max(0, 1 - Math.abs(store.seasonTarget - i)));
  const bed = (key) => BEDS.reduce((sum, b, i) => sum + b[key] * share[i], 0);
  const set = (p, v, time = FADE) => p.setTargetAtTime(v, t, time);
  share.forEach((s, i) => set(nodes.scenes[i].gain, Math.sin((s * Math.PI) / 2)));
  set(nodes.wind.g.gain, bed('wind') * (0.7 + slow * 0.6 + gust * 0.9));
  set(nodes.wind.f.frequency, bed('tone') * (0.8 + slow * 0.4 + gust * 0.6));
  set(nodes.leaves.g.gain, bed('leaves') * (0.5 + slow + gust * 1.2));
  set(nodes.rain.g.gain, bed('rain') * (0.85 + slow * 0.3));

  // line up the next few sounds of every scene that can be heard
  for (const v of voices) {
    if (share[v.scene] < 0.02) {
      v.next = 0;
      continue;
    }
    v.next = v.next ? Math.max(v.next, t) : t + rand(0, v.gap[0]);
    while (v.next < t + 0.4) {
      play(v, v.next);
      v.next += rand(...v.gap);
    }
  }
};

export const setSound = (on) => {
  if (!ctx) build();
  clearInterval(timer);
  clearTimeout(sleep);
  nodes.out.gain.setTargetAtTime(on ? 0.6 : 0, ctx.currentTime, 0.4);
  if (on) {
    ctx.resume();
    follow();
    timer = setInterval(follow, 160);
  } else sleep = setTimeout(() => ctx.suspend(), 2500);
};

// only while developing: a live update would leave the old sound playing with no button to stop it, so start afresh
if (import.meta.hot) import.meta.hot.accept(() => location.reload());
