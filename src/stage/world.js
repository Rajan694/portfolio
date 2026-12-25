// One canvas behind the page: the field seen through one camera, the mist that rolls over it under the text,
// and everything the wind carries. GSAP's ticker drives it, right after Lenis has moved the page.
import {
  LinearFilter,
  Mesh,
  NeutralToneMapping,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { dipAt, gsap, layout, railAt, skyAt, walkAt } from '@/lib/scroll';
import { blend, SEASONS } from '@/content/seasons'; // not the barrel: a text edit in data.js would restart the field
import { calm, store } from '@/lib';
import { createFlyers, createMotes, createRain, createRibbons } from './air';
import { createBranch } from './branch';
import { createCloths } from './cloth';
import { createField } from './field';
import { NOISE } from './glsl';
import { createKite } from './kite';
import { EYE, createLens } from './lens';
import { createTitle } from './title';
import { createWind } from './wind';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const LOW = 0.6; // where the low mist starts, as a share of the screen height

const flat = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

const downFrag = /* glsl */ `
precision highp float; varying vec2 vUv; uniform sampler2D uMap; uniform vec2 uStep;
void main(){
  vec3 c = vec3(0.);
  for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++) c += texture2D(uMap, vUv + (vec2(float(x), float(y)) - 1.) * uStep * .33).rgb;
  gl_FragColor = vec4(c / 9., 1.);
}`;

const blurFrag = /* glsl */ `
precision highp float; varying vec2 vUv; uniform sampler2D uMap; uniform vec2 uStep;
void main(){
  vec3 c = texture2D(uMap, vUv).rgb * .1964;
  c += (texture2D(uMap, vUv + uStep * 1.41).rgb + texture2D(uMap, vUv - uStep * 1.41).rgb) * .2969;
  c += (texture2D(uMap, vUv + uStep * 3.29).rgb + texture2D(uMap, vUv - uStep * 3.29).rgb) * .0945;
  c += (texture2D(uMap, vUv + uStep * 5.2).rgb + texture2D(uMap, vUv - uStep * 5.2).rgb) * .0104;
  gl_FragColor = vec4(c, 1.);
}`;

const mixFrag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uField, uSoft, uWind; uniform vec4 uBand[2]; uniform vec3 uTint; uniform float uTime, uAspect, uDrift, uAny, uClear;
${NOISE}
void main(){
  vec2 w = texture2D(uWind, vUv).xy;
  vec3 col = texture2D(uField, vUv - w * .0045).rgb;
  if (uAny > .5) {
    float y = 1. - vUv.y;
    vec2 p = vec2(vUv.x * uAspect, vUv.y + uDrift);
    float n = fbm(p * 1.9 + vec2(-uTime * .045, uTime * .012) - w * .1);
    float fine = fbm(p * 5.2 + vec2(-uTime * .09, 0.) - w * .22 + n);
    float m = 0.;
    for (int i = 0; i < 2; i++) {
      vec4 b = uBand[i];
      float yy = y + (n - .5) * .34;
      m = max(m, b.z * smoothstep(b.x - b.w, b.x + .03, yy) * (1. - smoothstep(b.y - .03, b.y + b.w, yy)));
    }
    // moving air opens the mist for a moment, never enough to lose the text on it
    float open = smoothstep(.12, 1.7, length(w)) * .3;
    float dens = m * (.9 + (fine - .5) * .16) * (1. - open);
    vec3 soft = texture2D(uSoft, vUv - w * .02).rgb;
    col = mix(col, soft, smoothstep(0., .45, m * uClear));
    col = mix(col, uTint * (.965 + n * .06), clamp(dens, 0., .95));
  }
  // a breath of paper grain hides banding in the sky
  col += (hash(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * .012;
  gl_FragColor = vec4(col, 1.);
}`;

// how thick the mist is over the section about work, where the field shows through
const THIN = 0.66;

export const startWorld = (canvas, { phone, onReady, onFail }) => {
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  } catch {
    onFail();
    return () => {};
  }
  renderer.toneMapping = NeutralToneMapping; // only touches the dongle; the painting's shaders write their own colour
  renderer.autoClear = false;
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const lens = createLens(phone);
  const wind = createWind();
  const field = createField({ renderer, lens, wind, phone, maxAniso });
  const flyers = createFlyers(field.scene, lens, { phone });
  const branch = createBranch(field.scene, lens, wind, { phone: innerHeight > innerWidth || innerHeight < 520 });
  const kite = createKite(field.scene, lens, wind);
  const h1 = document.querySelector('[data-gl-title]');

  // the page's own pixels: origin top left, y down
  const flatScene = new Scene();
  const flatCam = new OrthographicCamera(0, 1, 0, 1, -10, 10);
  const quad = new PlaneGeometry(2, 2);
  const mixU = {
    uField: { value: null },
    uSoft: { value: null },
    uWind: { value: wind.texture },
    uBand: { value: [new Vector4(2, 3, 0, 0.3), new Vector4(2, 3, 0, 0.3)] },
    uTint: { value: new Vector3(1, 1, 1) },
    uTime: { value: 0 },
    uAspect: { value: 1 },
    uDrift: { value: 0 },
    uAny: { value: 0 },
    uClear: { value: 1 },
  };
  const page = new Mesh(
    quad,
    new ShaderMaterial({
      vertexShader: flat,
      fragmentShader: mixFrag,
      uniforms: mixU,
      depthTest: false,
      depthWrite: false,
    }),
  );
  page.frustumCulled = false;
  page.renderOrder = -100;
  flatScene.add(page);
  const motes = createMotes(flatScene, wind, { phone });
  const rain = createRain(flatScene, wind, { phone });
  const ribbons = createRibbons(flatScene, wind, { phone });
  const cloths = phone
    ? null
    : createCloths(flatScene, wind, [...document.querySelectorAll('[data-cloth]')], { renderer, maxAniso });

  // blur
  const passScene = new Scene();
  const passU = { uMap: { value: null }, uStep: { value: new Vector2() } };
  const down = new ShaderMaterial({
    vertexShader: flat,
    fragmentShader: downFrag,
    uniforms: passU,
    depthTest: false,
    depthWrite: false,
  });
  const blur = new ShaderMaterial({
    vertexShader: flat,
    fragmentShader: blurFrag,
    uniforms: passU,
    depthTest: false,
    depthWrite: false,
  });
  const pass = new Mesh(quad, down);
  pass.frustumCulled = false;
  passScene.add(pass);
  const opts = { minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false };
  const big = new WebGLRenderTarget(2, 2, { minFilter: LinearFilter, magFilter: LinearFilter, samples: phone ? 2 : 4 });
  const small = new WebGLRenderTarget(2, 2, { minFilter: LinearFilter, magFilter: LinearFilter });
  const s1 = new WebGLRenderTarget(2, 2, opts);
  const s2 = new WebGLRenderTarget(2, 2, opts);

  // quality steps down until frames are quick enough
  const LEVELS = phone
    ? [
        [1.6, 1],
        [1.3, 0.85],
        [1, 0.65],
        [0.8, 0.5],
      ]
    : [
        [1.6, 1],
        [1.3, 0.9],
        [1.05, 0.75],
        [0.85, 0.55],
        [0.65, 0.4],
      ];
  let level = 0;
  let W = 1;
  let H = 1;
  let title = null;
  let dpr = 1;

  const resize = () => {
    W = canvas.clientWidth || window.innerWidth;
    H = canvas.clientHeight || window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, LEVELS[level][0]);
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    field.thin(LEVELS[level][1]);
    lens.resize(W, H);
    wind.resize(W / H);
    flatCam.right = W;
    flatCam.bottom = H;
    flatCam.updateProjectionMatrix();
    const pw = Math.round(W * dpr);
    const ph = Math.round(H * dpr);
    big.setSize(pw, ph);
    small.setSize(Math.round(W / 2.4), Math.round(H / 2.4));
    const sw = Math.round(W / 6);
    const sh = Math.round(H / 6);
    s1.setSize(sw, sh);
    s2.setSize(sw, sh);
    motes.resize(W, H);
    rain.resize(W, H);
    ribbons.resize(W, H);
    mixU.uAspect.value = W / H;
    dirty = true;
  };

  let dirty = true;
  // a new size empties the canvas, so it waits for the start of the next frame, which draws right after it
  let unfit = false;
  const fit = () => {
    if (!unfit) return;
    unfit = false;
    resize();
  };
  let t = 0;
  let live = false;
  let trav = 0;
  let duck = 0;
  let scrollWind = 0;
  let lastY = window.scrollY;
  let lastSeason = -1;
  const lead = { x: 0, y: 0 }; // where the cursor leans the view
  const seen = { x: 0, y: 0, on: false };
  const touch = { k: 0 };
  let dongle = null;
  let popped = false;
  const cost = { slow: 0, n: 0, hold: 90 };

  const pushAir = (dt) => {
    const p = store.pointer;
    if (p.active && seen.on) {
      const dx = (p.x - seen.x) / H / dt;
      const dy = (p.y - seen.y) / H / dt;
      const v = Math.hypot(dx, dy);
      if (v > 0.02) {
        const k = Math.min(1, 2.6 / v) * 0.42;
        // fill the gap between two frames so a fast stroke is one gust, not a row of puffs
        const steps = Math.min(5, 1 + Math.floor((v * dt) / 0.07));
        for (let i = 1; i <= steps; i++) {
          const f = i / steps;
          wind.splat(
            (seen.x + (p.x - seen.x) * f) / W,
            1 - (seen.y + (p.y - seen.y) * f) / H,
            (dx * k) / steps,
            (-dy * k) / steps,
            0.12,
          );
        }
      }
    }
    seen.x = p.x;
    seen.y = p.y;
    seen.on = p.active;
  };
  const burst = (e) => {
    if (calm() || e.button) return;
    wind.splat(e.clientX / W, 1 - e.clientY / H, 0, 0, 0.16, 3.2);
  };
  window.addEventListener('pointerdown', burst, { passive: true });

  const frame = (_, ms) => {
    fit();
    const dt = clamp(ms / 1000, 0.001, 0.05);
    const y = window.scrollY;
    const still = calm();
    const season = store.season;
    if (still && !dirty && y === lastY && Math.abs(season - lastSeason) < 1e-4 && live) return;
    lastSeason = season;
    if (!still) t += dt;
    const p = store.pointer;

    // scrolling stirs the air too
    const dy = y - lastY;
    lastY = y;
    if (!still) {
      scrollWind += (clamp(Math.abs(dy) / H / dt, 0, 3) - scrollWind) * (1 - Math.exp(-dt * 4));
      pushAir(dt);
      wind.step(dt);
    }
    const gust = still ? 0.25 : 0.26 + 0.24 * Math.sin(t * 0.21) * Math.sin(t * 0.13 + 1) + scrollWind * 0.3;

    // the camera
    const ease = still ? 1 : 1 - Math.exp(-dt * 10);
    trav += (walkAt(y) - trav) * (live ? ease : 1);
    duck += (dipAt(y) - duck) * (still ? 1 : 1 - Math.exp(-dt * 4));
    const sky = skyAt(y);
    const k = still ? 1 : 1 - Math.exp(-dt * 2.4);
    const lx = p.active && !still ? p.x / W - 0.5 : 0;
    const ly = p.active && !still ? p.y / H - 0.5 : 0;
    lead.x += (lx - lead.x) * k;
    lead.y += (ly - lead.y) * k;
    const spareX = Math.max(0, ((phone ? 0.8178 : 1.7778) - lens.aspect * lens.view) / 2);
    const spareY = (1 - lens.view) / 2;
    lens.turn = clamp(lead.x * 0.075, -spareX, spareX);
    lens.x = lead.x * 0.32 + railAt(y) * 2.6;
    lens.h = EYE - duck * (season > 3.4 ? 0.7 : 0.42) + Math.sin(trav * 2.1) * 0.012 - lead.y * 0.05;
    const look0 = 0.5;
    lens.look = clamp(look0 + lead.y * 0.02 - sky * 0.045, 0.5 - spareY - 0.03, 0.5 + spareY);
    lens.update();

    field.setSeason(season);
    field.sync();
    const S = field.shared;
    S.uTime.value = t;
    S.uTravel.value = trav;
    S.uGust.value = gust;
    S.uZoom.value = 1 + store.progress * 0.05;
    const wet = clamp(1.25 - season * 1.5, 0, 1);
    field.ground.uRain.value = still ? 0 : wet;

    // rice steps aside where the cursor meets the ground
    let want = 0;
    if (p.active && !still) {
      const d = lens.ground(p.y + H * 0.05);
      if (d < 12) {
        want = 1;
        const [gx] = lens.at(p.x, p.y, Math.max(1.4, d));
        const T = field.rice.uTouch.value;
        const kk = touch.k < 0.05 ? 1 : 1 - Math.exp(-dt * 9);
        T.x += (gx - T.x) * kk;
        T.y += (Math.max(1.4, d) - T.y) * kk;
        T.w = 0.42 + T.y * 0.05;
      }
    }
    touch.k += (want - touch.k) * (1 - Math.exp(-dt * 5));
    field.rice.uTouch.value.z = touch.k;

    // the mist, section by section
    const bands = mixU.uBand.value;
    let used = 0;
    let cover = 0;
    let hidden = false;
    let clearer = 1;
    for (const b of layout.bands) {
      let top = (b.top - y) / H;
      const bottom = (b.bottom - y) / H;
      if (top > 1.45 || bottom < -0.45 || used > 1) continue;
      if (b.low) top = Math.max(top + 0.45, Math.min(LOW, bottom - 1 + LOW)); // and it leaves together with the words on it
      const v = bands[used++];
      const thick = b.thin ? THIN : 1;
      const here = clamp(Math.min(1, bottom) - Math.max(0, top), 0, 1);
      v.set(top, bottom, thick, b.low ? 0.24 : 0.34);
      cover += here * thick;
      if (b.thin) clearer = 1 - here * 0.6; // and the field behind it stays nearly sharp
      if (!b.low && !b.thin && top < -0.4 && bottom > 1.4) hidden = true;
    }
    for (let i = used; i < 2; i++) bands[i].set(3, 4, 0, 0.3);
    const misty = used > 0;
    mixU.uAny.value = misty ? 1 : 0;
    mixU.uClear.value = clearer;
    mixU.uTime.value = t;
    mixU.uDrift.value = (-y / H) * 0.35;
    const tint = blend('tint', season);
    mixU.uTint.value.set(tint[0] / 255, tint[1] / 255, tint[2] / 255);

    // things in the field
    const front = title ? title.step(t, trav, clamp((y / H - 0.75) / 0.5, 0, 1)) : null;
    const G = field.ground;
    G.uTitleOn.value = front ? front.on : 0;
    if (front) {
      G.uTitle.value = front.tex;
      G.uTitleBox.value.set(front.left, front.dist, front.width, front.height);
      if (front.gone > 0.15 && !popped) {
        popped = true;
        motes.burst(W * 0.15, H * 0.35, W * 0.6, H * 0.4, phone ? 20 : 70, 1);
      }
    }
    if (trav < 1) popped = false;
    flyers.step(still ? 0 : dt, t, season, p, still);
    branch.step(t, season, gust, trav, look0, live ? 1 : 0); // solid from its first frame: it takes over from the same branch in the still picture
    kite.step(dt, t, sky * clamp((season - 3.5) * 3, 0, 1), p, gust, still);

    // things in the air
    const clear = 1 - cover * 0.55;
    motes.step(still ? 0 : dt, season, 0.05 + gust * 0.13, still ? 0 : -dy, still ? 0 : clear, bands);
    rain.step(t, still ? 0 : wet * (1 - cover * 0.6), 0.1 + gust * 0.22);
    ribbons.step(dt, p, 0.75 + gust, still ? 0 : 1 - cover * 0.5);
    cloths?.step(dt, t, W, H, gust, !!layout.rail && y > layout.rail.top - H * 1.3 && y < layout.rail.bottom + H * 0.3);
    p.vx *= 0.82;
    p.vy *= 0.82;

    // draw
    const target = hidden ? small : big;
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(field.scene, lens.camera);
    if (misty) {
      const run = (mat, from, to, sx, sy) => {
        pass.material = mat;
        passU.uMap.value = from.texture;
        passU.uStep.value.set(sx, sy);
        renderer.setRenderTarget(to);
        renderer.render(passScene, flatCam);
      };
      run(down, target, s1, 1 / s1.width, 1 / s1.height);
      run(blur, s1, s2, 1.5 / s1.width, 0);
      run(blur, s2, s1, 0, 1.5 / s1.height);
      run(blur, s1, s2, 3 / s1.width, 0);
      run(blur, s2, s1, 0, 3 / s1.height);
    }
    renderer.setRenderTarget(null);
    mixU.uField.value = target.texture;
    mixU.uSoft.value = s1.texture;
    renderer.render(flatScene, flatCam);

    const D = layout.dongle;
    if (D && y > D.top - H && y < D.bottom + H) {
      const go = clamp((y - D.top + H * 0.15) / Math.max(1, D.height - H), 0, 1);
      dongle?.render(D.el, dt, t, go, W, H, store.reduced);
    }
    dirty = false;

    // too slow? draw fewer pixels and thinner rows
    if (live && !document.hidden && !still) {
      if (cost.hold > 0) cost.hold--;
      else {
        // most frames late, not one long hitch while a picture loads
        if (ms > 21) cost.slow++;
        cost.n++;
        if (cost.n === 50) {
          if (cost.slow > 24 && level < LEVELS.length - 1) {
            level++;
            unfit = true;
            cost.hold = 40;
          }
          cost.slow = cost.n = 0;
        }
      }
    }
  };

  let stopped = false;
  let building;
  const buildTitle = () => {
    fit(); // no frame has run yet if the tab is hidden
    title?.build();
    dirty = true;
  };
  const watch = new ResizeObserver(() => {
    if (stopped) return;
    unfit = true;
    clearTimeout(building);
    building = setTimeout(buildTitle, 120);
  });

  const begin = async () => {
    try {
      const style = h1 && getComputedStyle(h1);
      const dongleParts = import('./dongle3d');
      await Promise.all([
        field.load(0),
        h1 && document.fonts.load(`${style.fontWeight} 40px ${style.fontFamily}`, 'RAJAN KUMAR'),
      ]);
      if (stopped) return;
      const i = Math.floor(clamp(store.seasonTarget, 0, 3));
      if (i > 0) await Promise.all([field.load(i), field.load(i + 1)]);
      field.setSeason(store.season);
      title = createTitle(field.scene, lens, wind, h1, { look: 0.5, dpr: Math.min(2, window.devicePixelRatio || 1) });
      title.build();
      renderer.setRenderTarget(big);
      const scene = renderer.compileAsync(field.scene, lens.camera);
      renderer.setRenderTarget(null);
      await Promise.all([scene, renderer.compileAsync(flatScene, flatCam)]);
      if (stopped) return;
      // built now, while the still picture covers for it: later it would stop the scroll for a moment
      dongle = (await dongleParts).createDongle(renderer, { onChange: () => (dirty = true) });
      await dongle.ready;
      if (stopped) return;
      rehearse(field.scene, lens.camera, big);
      rehearse(flatScene, flatCam, null);
      watch.observe(canvas);
      frame(0, 16);
      gsap.ticker.add(frame);
      live = true;
      dirty = true;
      onReady();
      if (calm()) field.rice.uGrow.value = 1;
      else gsap.to(field.rice.uGrow, { value: 1, duration: 3.4, ease: 'power2.out' });
      for (let n = 0; n < SEASONS.length; n++) {
        await field.load(n);
        dirty = true;
      }
    } catch (e) {
      console.warn('The live field could not start:', e);
      stop();
      onFail();
    }
  };

  // draw everything once before the curtain goes up, so nothing hitches when it first comes into view
  const rehearse = (scene, camera, target) => {
    const off = [];
    scene.traverse((o) => {
      if (!o.visible) off.push(o);
      o.visible = true;
    });
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    for (const o of off) o.visible = false;
  };

  const lost = (e) => {
    e.preventDefault();
    stop();
    onFail();
  };
  canvas.addEventListener('webglcontextlost', lost);

  const stop = () => {
    if (stopped) return;
    stopped = true;
    gsap.ticker.remove(frame);
    watch.disconnect();
    window.removeEventListener('pointerdown', burst);
    canvas.removeEventListener('webglcontextlost', lost);
    title?.clear();
    dongle?.dispose();
    [big, small, s1, s2].forEach((r) => r.dispose());
    renderer.dispose();
    renderer.forceContextLoss(); // a browser allows only a few at a time
  };
  if (import.meta.env.DEV)
    window.__world = {
      renderer,
      lens,
      field,
      wind,
      get level() {
        return level;
      },
      set level(v) {
        level = v;
        unfit = true;
      },
    };
  store.wind = wind;
  resize();
  begin();
  return stop;
};
