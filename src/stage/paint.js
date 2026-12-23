// The living painting: one full-screen three.js quad and one shader.
// It dissolves one season's painting into the next like wet paint spreading up from the field,
// bends the rice in the wind (and under your cursor), sways the canopy, and in the monsoon adds rain and ripples.
import {
  ClampToEdgeWrapping,
  ColorManagement,
  LinearFilter,
  LinearSRGBColorSpace,
  Mesh,
  NoColorSpace,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { calm, store } from '../store';
import { PHONE_CROP, POSITION, SEASONS, seasonImage } from '../seasons';

const vertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uA;
uniform sampler2D uB;
uniform float uMix;
uniform float uTime;
uniform float uRain;
uniform float uMotion;
uniform float uAspect;
uniform vec2 uRes;
uniform vec2 uCrop;
uniform vec2 uPos;
uniform vec2 uPar;
uniform vec3 uPtr;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}

// a column of falling streaks in screen space
float rainLayer(vec2 s, float scale, float speed, float seed) {
  vec2 q = vec2(s.x * uRes.x / uRes.y, s.y);
  q.x += q.y * 0.16;
  q *= vec2(scale, scale * 0.07);
  q.y -= uTime * speed;
  vec2 id = floor(q);
  vec2 g = fract(q);
  float h = hash(id + seed);
  float x = abs(g.x - (0.15 + 0.7 * hash(id + seed + 1.7)));
  float line = smoothstep(0.07, 0.0, x) * smoothstep(0.0, 0.35, g.y) * smoothstep(0.75, 0.4, g.y);
  return step(0.72, h) * line;
}

void main() {
  vec2 s = vec2(vUv.x, 1.0 - vUv.y); // screen, y down

  // cover the screen like CSS object-fit: cover with object-position uPos, then zoom a little for parallax room
  float va = uRes.x / uRes.y;
  vec2 coverVis = va > uAspect ? vec2(1.0, uAspect / va) : vec2(va / uAspect, 1.0);
  vec2 vis = coverVis / 1.06;
  vec2 start = uPos * (1.0 - coverVis) + (coverVis - vis) * 0.5;
  start += uPar * (coverVis - vis) * 0.5;
  vec2 uv = start + s * vis;
  vec2 f = vec2(uCrop.x + uv.x * uCrop.y, uv.y); // position in the full painting

  float t = uTime;
  float m = uMotion;

  // where things are in every painting (they share one composition)
  float leftSide = 1.0 - smoothstep(0.2, 0.3, f.x);
  float field = smoothstep(0.5, 0.62, f.y) * (1.0 - leftSide);
  field *= 1.0 - smoothstep(0.86, 0.93, f.y) * (1.0 - smoothstep(0.55, 0.7, f.x));
  float canopy = (1.0 - smoothstep(0.28, 0.44, f.y)) * (1.0 - smoothstep(0.5, 0.74, f.x));
  float depth = smoothstep(0.5, 1.0, f.y);

  vec2 d = vec2(0.0);

  // wind over the rice: slow gusts travel across, stalks sway inside them
  float gust = 0.5 + 0.5 * sin(f.x * 3.2 - t * 0.85 + sin(t * 0.27) * 2.0);
  float sway = sin(f.x * 46.0 + f.y * 9.0 - t * 2.4) * 0.55 + sin(f.x * 19.0 - t * 1.4 + f.y * 4.0) * 0.45;
  d.x += sway * (0.0009 + 0.0032 * gust) * (0.35 + depth) * field * m;

  // the cursor is a hand brushing through the field
  vec2 pd = (s - uPtr.xy) * vec2(va, 1.0);
  float near = exp(-dot(pd, pd) * 28.0);
  d += normalize(pd + 1e-5) * near * vec2(0.014, 0.004) * uPtr.z * (field + canopy * 0.4) * m;

  // the canopy breathes
  d += vec2(sin(t * 1.1 + f.y * 9.0 + f.x * 5.0), cos(t * 0.9 + f.x * 7.0)) * 0.0011 * canopy * m;

  // raindrop rings on the flooded paddies
  if (uRain > 0.01) {
    vec2 q = vec2(f.x * 1.78, f.y * 2.6) * 24.0;
    vec2 id = floor(q);
    vec2 g = fract(q) - 0.5;
    float ph = fract(t * 0.6 + hash(id));
    vec2 off = (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 0.5;
    vec2 rg = g - off;
    float r = length(rg);
    float ring = sin((r - ph * 0.45) * 46.0) * smoothstep(0.1, 0.0, abs(r - ph * 0.45)) * (1.0 - ph);
    d += normalize(rg + 1e-5) * ring * 0.0022 * uRain * field * m;
  }

  // the next season paints itself in, starting near you and spreading to the horizon
  float n = fbm(f * vec2(4.0, 6.5) + 2.0);
  float grow = n * 0.55 + (1.0 - f.y) * 0.45;
  float e = (uMix * 1.3 - 0.12) - grow;
  float mb = smoothstep(-0.015, 0.05, e);
  float rim = smoothstep(-0.02, 0.02, e) * (1.0 - smoothstep(0.02, 0.09, e));

  vec2 fa = clamp(uv + d, 0.0, 1.0);
  vec2 fb = clamp(uv + d + vec2(0.0, rim * 0.006), 0.0, 1.0);
  vec3 col = mix(texture2D(uA, fa).rgb, texture2D(uB, fb).rgb, mb);
  col += rim * vec3(0.07, 0.06, 0.03) * step(0.001, uMix) * step(uMix, 0.999);

  // rain
  if (uRain > 0.01) {
    float rn = rainLayer(s, 70.0, 13.0, 1.0) * 0.22 + rainLayer(s, 150.0, 9.0, 4.0) * 0.12;
    col = mix(col, vec3(0.92, 0.95, 0.97), rn * uRain * m);
    col = mix(col, col * vec3(0.95, 0.97, 1.0), uRain * 0.4);
  }

  // paper grain and a soft vignette so it reads as paint, not a photo
  col *= 0.975 + 0.05 * hash(floor(gl_FragCoord.xy));
  col *= mix(0.88, 1.0, smoothstep(1.15, 0.35, length((s - 0.5) * vec2(1.0, 1.2)) * 1.4));

  gl_FragColor = vec4(col, 1.0);
}`;

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => resolve(img));
    img.onerror = reject;
    img.src = src;
  });

function makeTexture(img) {
  const tex = new Texture(img);
  tex.colorSpace = NoColorSpace;
  tex.flipY = false; // the shader reads the image top-down, like the screen
  tex.generateMipmaps = false;
  tex.minFilter = LinearFilter;
  tex.magFilter = LinearFilter;
  tex.wrapS = tex.wrapT = ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}


export function startPainting(canvas, { phone, onReady, onFail }) {
  let renderer;
  try {
    ColorManagement.enabled = false;
    renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  } catch (err) {
    onFail?.(err);
    return () => {};
  }
  renderer.outputColorSpace = LinearSRGBColorSpace;
  const maxDpr = phone ? 1.25 : 1.5;

  const uniforms = {
    uA: { value: null },
    uB: { value: null },
    uMix: { value: 0 },
    uTime: { value: 0 },
    uRain: { value: 1 },
    uMotion: { value: 1 },
    uAspect: { value: phone ? 620 / 756 : 1344 / 756 },
    uRes: { value: new Vector2(1, 1) },
    uCrop: { value: new Vector2(...(phone ? PHONE_CROP : [0, 1])) },
    uPos: { value: new Vector2(...(phone ? POSITION.phone : POSITION.desk)) },
    uPar: { value: new Vector2(0, 0) },
    uPtr: { value: new Vector3(-9, -9, 0) },
  };
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms, depthTest: false, depthWrite: false }));
  scene.add(quad);

  const textures = new Array(SEASONS.length).fill(null);
  // the 1344px paintings get soft once the painting is drawn more than ~1700 device pixels wide
  const hd = !phone && window.innerWidth * Math.min(window.devicePixelRatio || 1, maxDpr) > 1700 && !navigator.connection?.saveData;
  let dirty = true;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    uniforms.uRes.value.set(window.innerWidth * dpr, window.innerHeight * dpr);
    dirty = true;
  };
  resize();
  window.addEventListener('resize', resize);

  // the season on screen first, then the rest when the browser is idle
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 120));
  const order = [0, 1, 2, 3, 4];
  const first = Math.min(4, Math.round(store.season));
  order.sort((a, b) => Math.abs(a - first) - Math.abs(b - first));
  let alive = true;
  (async () => {
    for (const i of order) {
      try {
        const img = await loadImage(seasonImage(i, phone));
        if (!alive) return;
        textures[i] = makeTexture(img);
        dirty = true;
        if (i === first) onReady?.();
      } catch {
        if (i === first) onFail?.();
      }
      await new Promise((r) => idle(r));
    }
    // sharp screens: once every season is in, swap each for its 2560px copy, the one on screen first
    if (!hd) return;
    const now = Math.min(4, Math.round(store.season));
    order.sort((a, b) => Math.abs(a - now) - Math.abs(b - now));
    for (const i of order) {
      try {
        const img = await loadImage(seasonImage(i, phone, true));
        if (!alive) return;
        textures[i]?.dispose();
        textures[i] = makeTexture(img);
        dirty = true;
      } catch {
        // keep the 1344px painting
      }
      await new Promise((r) => idle(r));
    }
  })();

  // a nearby loaded painting stands in until the right one arrives
  const pick = (i) => {
    if (textures[i]) return textures[i];
    for (let k = 1; k < 5; k++) {
      if (textures[i - k]) return textures[i - k];
      if (textures[i + k]) return textures[i + k];
    }
    return null;
  };

  let last = performance.now();
  let raf;
  let gust = 0;
  let parX = 0;
  let parY = 0;
  let lastKey = '';
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    const s = Math.max(0, Math.min(4, store.season));
    const i = Math.min(3, Math.floor(s));
    const a = pick(i);
    const b = pick(i + 1) || a;
    if (!a) return;
    const moving = !calm();
    uniforms.uA.value = a;
    uniforms.uB.value = b;
    uniforms.uMix.value = s - i;
    uniforms.uRain.value = Math.max(0, 1 - s * 1.6);
    uniforms.uMotion.value += ((moving ? 1 : 0) - uniforms.uMotion.value) * 0.1;

    const p = store.pointer;
    const speed = Math.min(1, Math.hypot(p.vx, p.vy) / 30);
    p.vx *= 0.8;
    p.vy *= 0.8;
    gust += ((p.active ? 0.35 + speed : 0) - gust) * (speed > gust ? 0.25 : 0.04);
    uniforms.uPtr.value.set(p.x / window.innerWidth, p.y / window.innerHeight, gust);
    if (!phone && p.active) {
      parX += ((p.x / window.innerWidth) * 2 - 1 - parX) * 0.03;
      parY += ((p.y / window.innerHeight) * 2 - 1 - parY) * 0.03;
    }
    uniforms.uPar.value.set(parX * 0.6, Math.max(-1, Math.min(1, parY * 0.35 + store.progress * 0.65)));
    store.par.x = uniforms.uPar.value.x; // the life layer lines the tree masks up with this
    store.par.y = uniforms.uPar.value.y;

    if (moving) uniforms.uTime.value += dt;
    const key = `${s.toFixed(4)}|${a.id}|${b.id}|${store.progress.toFixed(4)}`;
    const settled = uniforms.uMotion.value < 0.01 && key === lastKey && !dirty;
    if (settled) return;
    lastKey = key;
    dirty = false;
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(frame);

  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    textures.forEach((t) => t?.dispose());
    quad.geometry.dispose();
    quad.material.dispose();
    renderer.dispose();
  };
}
