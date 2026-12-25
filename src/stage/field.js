// The paddy field: the painted distance, the ground you walk over, and thousands of real 3D rice plants.
// The far field is the painting. From about 14 metres inwards the ground is drawn in perspective and the
// rice is geometry, planted in rows that repeat as the camera moves forward. In between, simpler plants run on
// into the painting and thin out in ragged patches, so there is no line where one stops and the other starts.
import {
  BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ClampToEdgeWrapping,
  MirroredRepeatWrapping,
  Scene,
  ShaderMaterial,
  Sphere,
  Texture,
  Vector2,
  Vector3,
  Vector4,
  DoubleSide,
} from 'three';
import { GUST, NOISE, TURN } from './glsl';
import { F, HORIZON, KEPT, PHONE_X, RATIO } from './lens';
import { plate, SEASONS } from '@/content/seasons';
import { picture } from './picture';

const NEAR = 1.0;
const DEPTH = 13.5; // metres of real rice in front of the camera
const FAR = [9.5, 17]; // where the thinning plants start, and how many metres they run on
export const ROW = [0.27, 0.23]; // planting distance across and along

const rgb = (c) => new Vector3(c[0] / 255, c[1] / 255, c[2] / 255);

/* One plant: curved leaves, then two stems that carry the grain. */
const plantGeometry = (phone, far) => {
  const at = []; // t along, side, angle, lean
  const form = []; // length, droop, kind (0 leaf, 1 stem, 2 grain), phase
  const index = [];
  const leaves = far ? 6 : phone ? 7 : 9;
  const segs = far ? 2 : 4;
  const rnd = mulberry(7);
  const strip = (angle, lean, len, droop, kind, n) => {
    const phase = rnd();
    const start = at.length / 4;
    for (let s = 0; s <= n; s++) {
      const t = s / n;
      const sides = s === n && kind === 0 ? [0] : [-1, 1];
      for (const side of sides) {
        at.push(t, side, angle, lean);
        form.push(len, droop, kind, phase);
      }
    }
    for (let s = 0; s < n; s++) {
      const a = start + s * 2;
      if (s === n - 1 && kind === 0) index.push(a, a + 1, a + 2);
      else index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  };
  for (let i = 0; i < leaves; i++) {
    const inner = i / leaves;
    strip((i * 2.39996) % 6.283, 0.12 + inner * 0.75 + rnd() * 0.15, 0.72 + rnd() * 0.32, 0.35 + rnd() * 0.8, 0, segs);
  }
  for (let i = 0; i < (far ? 0 : 3); i++) {
    const angle = 0.6 + i * 2.1;
    const lean = 0.16 + rnd() * 0.2;
    const len = 1.02 + rnd() * 0.12;
    strip(angle, lean, len, 1.25, 1, 5);
    // grains hang on both sides of the bent tip
    const phase = rnd();
    const g = phone ? 6 : 9;
    for (let k = 0; k < g; k++) {
      const t = 0.66 + (k / g) * 0.34;
      const start = at.length / 4;
      const s = k % 2 ? 1 : -1;
      // a small kite shape: four corners, coded in kind 2 + corner / 8
      for (let c = 0; c < 4; c++) {
        at.push(t, s, angle, lean);
        form.push(len, 1.25, 2 + c / 8, phase);
      }
      index.push(start, start + 1, start + 2, start, start + 2, start + 3);
    }
  }
  return { at: new Float32Array(at), form: new Float32Array(form), index };
};

export const mulberry = (a) => {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const PLATE = /* glsl */ `
uniform sampler2D uA;
uniform sampler2D uB;
uniform vec2 uCrop;   // slice of the painting's width in the texture
uniform vec2 uCentre; // image x of the middle of the view, image row of the middle
uniform float uZoom;
uniform float uTurnX;
uniform float uCamX;
const float F = ${F};
const float HOR = ${HORIZON};
const float RATIO = ${RATIO.toFixed(5)};
vec2 plateUv(vec2 im){
  vec2 vp = vec2(uCentre.x, HOR);
  im = vp + (im - vp) / uZoom;
  return vec2((im.x / RATIO - uCrop.x) / uCrop.y, 1. - im.y / ${KEPT});
}
`;

const quadVert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }
`;

const quadFrag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uAspect, uView, uH, uTravel;
uniform sampler2D uWind;
uniform vec3 uSoilA, uSoilB;
uniform float uWaterA, uWaterB, uRain, uGrow;
uniform vec2 uRow;
uniform sampler2D uTitle;
uniform vec3 uRootA, uRootB, uTipA, uTipB, uEarA, uEarB;
uniform vec4 uFormA, uFormB;
uniform vec4 uTitleBox; // left, distance, width, height
uniform float uTitleOn;
${NOISE}
${TURN}
${GUST}
${PLATE}
vec2 rings(vec2 p, float t){
  vec2 r = vec2(0.);
  for (int k = 0; k < 3; k++) {
    vec2 q = p * (1.5 + float(k) * .7) + float(k) * 5.3;
    vec2 c = floor(q), f = fract(q) - .5;
    float h = hash(c + float(k) * 9.1);
    float age = fract(t * (.7 + h * .4) + h * 7.);
    vec2 o = (hash2(c + floor(t * (.7 + h * .4) + h * 7.)) - .5) * .5;
    vec2 d = f - o;
    float l = length(d) + 1e-3;
    float front = l - age * .42;
    r += d / l * sin(front * 70.) * smoothstep(.07, 0., abs(front)) * (1. - age) * (1. - age);
  }
  return r;
}
vec3 both(vec2 im, float lod, float k){
  vec2 u = plateUv(im);
  return mix(textureLod(uA, u, lod).rgb, textureLod(uB, u, lod).rgb, k);
}
void main(){
  vec2 q = (vUv - .5) * vec2(uAspect, 1.) * uView;
  vec2 im = vec2(uCentre.x + uTurnX + q.x, uCentre.y - q.y);
  float k = turned(vUv);
  vec2 u = plateUv(im);
  vec3 col = mix(texture2D(uA, u).rgb, texture2D(uB, u).rgb, k);
  float below = im.y - HOR;
  float z = uH * F / max(below, 1e-4);
  // between the real ground and the painting: a crop seen from afar, lying over the painted paths and ponds,
  // in patches that open up towards the distance
  if (below > 0. && z < 34.) {
    vec2 g = vec2((im.x - uCentre.x) * z / F + uCamX, z + uTravel);
    float patches = fbm(g * vec2(.34, .3)) - .47;
    float over = smoothstep(29., 13., z + patches * 26.) * smoothstep(.15, .9, uGrow);
    vec3 far = both(im, 4.5, k);
    vec4 form = mix(uFormA, uFormB, k);
    vec3 crop = mix(mix(uRootA, uRootB, k), mix(uTipA, uTipB, k), .62);
    crop = mix(crop, mix(uEarA, uEarB, k), form.z * .4);
    float blades = vnoise(vec2(im.x * 210., im.y * 60.)) * .6 + vnoise(g * vec2(3.4, 1.6)) * .4;
    crop = mix(crop, far, smoothstep(11., 26., z) * .5 + .3) * (.82 + blades * .34) + crop * gust(g) * .1;
    col = mix(col, crop, over * .86);
  }
  float near = 1. - smoothstep(9., 14.5, z + (vnoise(vec2(im.x * z / F * .8, (z + uTravel) * .8)) - .5) * 3.);
  if (near > 0. && below > 0.) {
    vec2 g = vec2((im.x - uCentre.x) * z / F + uCamX, z + uTravel);
    vec2 wind = texture2D(uWind, vUv).xy;
    float gu = gust(g);
    // the ground takes its light from the painting just beyond it, so the two meet without a seam
    vec3 far = both(vec2(im.x, HOR + uH * F / 13.), 5., k);
    vec3 soil = mix(uSoilA, uSoilB, k);
    float grain = mix(fbm(g * vec2(6., 3.)), .5, smoothstep(5., 11., z) * .7);
    vec3 earth = mix(soil, far, .3) * (.62 + grain * .6);
    // shade where each plant stands
    vec2 c = vec2(g.x / uRow.x, g.y / uRow.y);
    vec2 cf = fract(c) - .5;
    // up close each plant has its own spot of shade; further off they run together along the row
    float apart = smoothstep(5.2, 2.2, z);
    vec2 m = vec2(cf.x, cf.y * apart) * uRow;
    float shade = 1. - mix(.34, .5, apart) * exp(-dot(m, m) * 210.) * smoothstep(.1, .9, uGrow);
    // water: the painted sky upside down, broken by wind, rain and the cursor
    float water = mix(uWaterA, uWaterB, k);
    vec3 ground = earth * shade;
    if (water > .01) {
      float stir = min(length(wind), 2.);
      vec2 rip = vec2(vnoise(g * vec2(7., 15.) + vec2(uTime * 1.1, uTime * .6)), vnoise(g * vec2(6., 13.) - vec2(uTime * .7, -uTime * .8))) - .5;
      rip *= (.35 + gu * 1.1 + stir * 2.6) * .012 * clamp(4. / z + .3, .4, 1.6);
      if (uRain > .01) rip += rings(g * 1.2, uTime) * .009 * uRain * smoothstep(11., 3., z);
      vec2 mir = vec2(im.x + rip.x * 1.4, HOR - below * .92 + rip.y * 2.);
      vec3 sky = both(mir, 1.2, k);
      float edge = smoothstep(1.4, 7., z);
      vec3 pond = mix(mix(soil * .9, sky, .55), sky, edge) * vec3(.93, .97, .98);
      // sky light catches on the ripples
      pond += max(0., rip.y) * 9. * vec3(.9, .96, 1.) * .55;
      // the name standing in the water
      if (uTitleOn > .01 && z < uTitleBox.y) {
        float hT = uH * (uTitleBox.y / z - 1.);
        float xT = (im.x - uCentre.x + rip.x * 2.2) * uTitleBox.y / F + uCamX;
        vec2 tu = vec2((xT - uTitleBox.x) / uTitleBox.z, (hT + rip.y * 14.) / uTitleBox.w);
        if (tu.x > 0. && tu.x < 1. && tu.y < 1.) {
          float ta = textureLod(uTitle, vec2(tu.x, tu.y), 1.2).a;
          pond = mix(pond, vec3(.97, .985, .98), ta * uTitleOn * (.62 - tu.y * .42));
        }
      }
      float bank = smoothstep(.7, .46, vnoise(g * vec2(.9, 1.7) + 3.) - (water - .5) * .5);
      ground = mix(ground, pond, clamp(water * 1.2, 0., 1.) * mix(.68, 1., bank));
      ground *= mix(1., shade, .35);
    }
    col = mix(col, ground, near);
  }
  gl_FragColor = vec4(col, 1.);
}
`;

const riceVert = /* glsl */ `
attribute vec4 aAt;
attribute vec4 aForm;
attribute vec4 iPlant;
uniform vec4 uFormA, uFormB; // height, spread, grain, droop
uniform vec3 uRootA, uRootB, uTipA, uTipB, uEarA, uEarB;
uniform float uAspect, uView, uTravel, uGrow, uFlip, uWidth, uWaterA, uWaterB;
uniform sampler2D uWind;
uniform vec2 uReach; // where these plants start, and how many metres they cover
uniform vec4 uTouch; // x, distance, strength, radius
varying vec3 vCol;
varying float vSide;
varying float vFade;
${NOISE}
${TURN}
${GUST}
${PLATE}
void main(){
  float dist = mod(iPlant.y - uTravel, uReach.y) + uReach.x;
  vec3 base = vec3(iPlant.x, 0., -dist);
  vec4 cb = projectionMatrix * viewMatrix * vec4(base, 1.);
  vec2 s = cb.xy / cb.w * .5 + .5;
  float k = turned(s);
  vec4 form = mix(uFormA, uFormB, k);
  vec2 g = vec2(base.x, dist + uTravel);

  float t = aAt.x, side = aAt.y, kind = floor(aForm.z + .001);
  float corner = fract(aForm.z) * 8.;
  // plants get lower towards the painting, and sprout from near to far when the page opens
  float fade = 1. - smoothstep(${(NEAR + DEPTH - 5).toFixed(2)}, ${(NEAR + DEPTH - 0.4).toFixed(2)}, dist);
  float low = clamp(.2 / form.x, .25, .7);
  float grow = clamp(uGrow * 2.2 - dist * .085 - iPlant.z * .3, 0., 1.);
  grow = grow * grow * (3. - 2. * grow);
  float L = aForm.x * form.x * (.78 + .44 * iPlant.z) * mix(low, 1., fade) * grow;
  if (kind > .5) L *= smoothstep(.02, .5, form.z);

  float ang = aAt.z + iPlant.w * 6.283;
  vec2 dir = vec2(cos(ang), sin(ang));
  float lean = aAt.w * form.y;
  float droop = aForm.y * form.w * (kind > .5 ? .6 : .55);
  vec2 off = dir * (lean * t + droop * t * t * .62);
  float up = t - (lean * .22 + droop * .42) * t * t - droop * .2 * t * t * t;

  // the air: slow bands across the field, plus whatever the cursor has stirred up
  float gu = gust(g);
  vec2 w = textureLod(uWind, clamp(s + vec2(0., .06), 0., 1.), 0.).xy;
  vec2 push = vec2(.16 + gu * .62, -.05 - gu * .1) + vec2(w.x, -w.y) * .95;
  push *= .85 + .3 * iPlant.z;
  float force = length(push);
  push /= 1. + force * .75;
  float quiver = sin(uTime * (5.5 + iPlant.z * 3.) + aForm.w * 20. + t * 3. + g.x * 2.) * (.02 + force * .045);
  off += push * t * t * (kind > .5 ? .8 : .95) + dir.yx * vec2(-1., 1.) * quiver * t;
  up -= dot(push, push) * .42 * t * t;

  // blades step aside around the cursor
  vec2 d = vec2(base.x - uTouch.x, dist - uTouch.y);
  float near = uTouch.z * exp(-dot(d, d) / (uTouch.w * uTouch.w));
  vec2 aside = d / (length(d) + .05);
  off += vec2(aside.x, -aside.y) * near * t * .75;
  up -= near * t * t * .28;

  vec3 p = base + vec3(off.x * L, max(up, .02 * t) * L, off.y * L);
  vec3 across = normalize(mix(vec3(-dir.y, 0., dir.x), vec3(1., 0., 0.), .55));
  float wide = uWidth * (1. + dist * .16);
  if (kind < .5) {
    p += across * side * wide * (1. - t * t) * (.55 + .45 * smoothstep(0., .25, t)) * (.7 + form.x * .5);
  } else if (kind < 1.5) {
    p += across * side * wide * .3;
  } else {
    // a grain: leaf-shaped, hanging down and out from the stem
    float sz = (.012 + dist * .0016) * smoothstep(.1, .9, form.z) * (1.25 - (t - .66) * 1.6) * grow;
    vec2 c = corner < .5 ? vec2(0., .4) : corner < 1.5 ? vec2(.55, -.5) : corner < 2.5 ? vec2(0., -1.9) : vec2(-.55, -.5);
    p += across * (c.x + side * .75) * sz + vec3(0., c.y * sz, 0.);
  }

  // colour: dark at the root, light at the tip, and a pale sheen where a gust lays the leaves over
  vec3 root = mix(uRootA, uRootB, k), tip = mix(uTipA, uTipB, k), ear = mix(uEarA, uEarB, k);
  float light = .8 + .34 * iPlant.w + .16 * dir.x;
  vec3 col = mix(root, tip, pow(t, .85));
  col = mix(col, ear, kind > 1.5 ? 1. : kind > .5 ? .35 + t * .4 : 0.);
  if (kind > 1.5) col *= corner > 1.5 && corner < 2.5 ? .7 : .97;
  col *= light;
  col += tip * (gu * .34 + min(length(w), 1.5) * .22) * t * (kind > 1.5 ? .35 : 1.);
  // towards the painting, plants take on the painted colour behind them
  vec2 im = vec2(uCentre.x + uTurnX + (s.x - .5) * uAspect * uView, HOR + .10 + iPlant.z * .03);
  vec2 pu = plateUv(im);
  vec3 paint = mix(textureLod(uA, pu, 4.).rgb, textureLod(uB, pu, 4.).rgb, k);
  col = mix(col, paint * (.72 + .5 * t), smoothstep(5., 13., dist) * .6);
#ifdef FAR
  // the last ones stand in loose patches and melt into the colour of the ground they stand on
  float patches = fbm(g * vec2(.34, .3)) - .47;
  float thin = smoothstep(27., 12., dist + patches * 26. + (iPlant.z - .5) * 7.);
  vec2 at = plateUv(vec2(im.x, uCentre.y + (.5 - s.y) * uView));
  vec3 there = mix(textureLod(uA, at, 4.5).rgb, textureLod(uB, at, 4.5).rgb, k);
  col = mix(col, there * (.92 + .2 * t), smoothstep(11., 19., dist) * .8);
#endif
  vCol = col;
  vSide = kind < .5 ? side : 0.;
  float wet = mix(uWaterA, uWaterB, k);
#ifdef FAR
  vFade = smoothstep(uReach.x, uReach.x + 3., dist) * thin * smoothstep(uReach.x + uReach.y, uReach.x + uReach.y - 4., dist);
  if (vFade < .02) { gl_Position = vec4(2., 2., 2., 1.); return; }
#else
  vFade = uFlip > 0. ? smoothstep(0., .2, fade) : .42 * wet * wet * (1. - t * .5) * smoothstep(0., .4, fade);
#endif
  p.y *= uFlip;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}
`;

const riceFrag = /* glsl */ `
precision highp float;
varying vec3 vCol;
varying float vSide;
varying float vFade;
void main(){
  if (vFade < .01) discard;
  gl_FragColor = vec4(vCol * (.9 + .2 * (1. - abs(vSide))), vFade);
}
`;

export const createField = ({ renderer, lens, wind, phone, dense = 1, maxAniso = 4 }) => {
  const scene = new Scene();
  const blank = new Texture();
  const shared = {
    uA: { value: blank },
    uB: { value: blank },
    uMix: { value: 0 },
    uCrop: { value: phone ? new Vector2(PHONE_X[0], PHONE_X[1]) : new Vector2(0, 1) },
    uCentre: { value: new Vector2(RATIO / 2, 0.5) },
    uZoom: { value: 1 },
    uTurnX: { value: 0 },
    uCamX: { value: 0 },
    uAspect: { value: 1 },
    uView: { value: 1 },
    uH: { value: 1.6 },
    uTravel: { value: 0 },
    uTime: { value: 0 },
    uGust: { value: 0.4 },
    uWind: { value: wind.texture },
    uWaterA: { value: 1 },
    uWaterB: { value: 1 },
    uGrow: { value: 0 },
  };

  const ground = new ShaderMaterial({
    vertexShader: quadVert,
    fragmentShader: quadFrag,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ...shared,
      uSoilA: { value: new Vector3() },
      uSoilB: { value: new Vector3() },
      uRain: { value: 1 },
      uRow: { value: new Vector2(...ROW) },
      uTitle: { value: blank },
      uTitleBox: { value: new Vector4(0, 1, 1, 1) },
      uTitleOn: { value: 0 },
    },
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), ground);
  quad.frustumCulled = false;
  quad.renderOrder = -10;
  scene.add(quad);

  // plant the rows. Shuffled, so drawing fewer thins the field evenly on slow machines
  const sow = (far, depth, halfWidth, [across, along], seed) => {
    const { at, form, index } = plantGeometry(phone, far);
    const geo = new InstancedBufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array((at.length / 4) * 3), 3));
    geo.setAttribute('aAt', new BufferAttribute(at, 4));
    geo.setAttribute('aForm', new BufferAttribute(form, 4));
    geo.setIndex(index);
    geo.boundingSphere = new Sphere(new Vector3(), 1e6);
    const rnd = mulberry(seed);
    const loose = far ? 0.9 : 0.35; // the far ones stand in no rows
    const plants = [];
    const rows = Math.round(depth / along);
    const cols = Math.round((halfWidth * 2) / across);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const x = (c - cols / 2 + 0.5) * across + (rnd() - 0.5) * across * loose;
        const z = (r + 0.5) * (depth / rows) + (rnd() - 0.5) * along * loose;
        plants.push([x, z, rnd(), rnd()]);
      }
    for (let i = plants.length - 1; i > 0; i--) {
      const j = (rnd() * (i + 1)) | 0;
      [plants[i], plants[j]] = [plants[j], plants[i]];
    }
    geo.setAttribute('iPlant', new InstancedBufferAttribute(new Float32Array(plants.flat()), 4));
    const thin = (k) => (geo.instanceCount = Math.round(plants.length * k));
    thin(dense);
    return { geo, thin };
  };
  const crop = sow(false, DEPTH, phone ? 4.2 : 11.5, ROW, 21);
  const fringe = sow(true, FAR[1], phone ? 8 : 21, [0.36, 0.34], 33);

  const rice = {
    ...shared,
    uFormA: { value: new Vector4() },
    uFormB: { value: new Vector4() },
    uRootA: { value: new Vector3() },
    uRootB: { value: new Vector3() },
    uTipA: { value: new Vector3() },
    uTipB: { value: new Vector3() },
    uEarA: { value: new Vector3() },
    uEarB: { value: new Vector3() },
    uWidth: { value: phone ? 0.0085 : 0.0072 },
    uTouch: { value: new Vector4(0, 5, 0, 0.7) },
  };
  const riceMat = (flip, reach = [NEAR, DEPTH], more) =>
    new ShaderMaterial({
      vertexShader: riceVert,
      fragmentShader: riceFrag,
      side: DoubleSide,
      transparent: flip < 0,
      depthWrite: flip > 0,
      uniforms: { ...rice, uFlip: { value: flip }, uReach: { value: new Vector2(...reach) } },
      ...more,
    });
  const mirror = new Mesh(crop.geo, riceMat(-1));
  const plantsMesh = new Mesh(crop.geo, riceMat(1));
  // see-through by coverage, so these still hide and are hidden by whatever stands among them
  const fringeMesh = new Mesh(fringe.geo, riceMat(1, FAR, { defines: { FAR: 1 }, alphaToCoverage: true }));
  mirror.frustumCulled = plantsMesh.frustumCulled = fringeMesh.frustumCulled = false;
  mirror.renderOrder = -5;
  plantsMesh.renderOrder = 0;
  scene.add(mirror, plantsMesh, fringeMesh);
  for (const k of ['uFormA', 'uFormB', 'uRootA', 'uRootB', 'uTipA', 'uTipB', 'uEarA', 'uEarB'])
    ground.uniforms[k] = rice[k];

  // the paintings arrive one by one, the first season first
  const textures = [];
  const load = (i) =>
    (textures[i] ||= picture(plate(i, phone), {
      renderer,
      anisotropy: maxAniso,
      wrapS: ClampToEdgeWrapping,
      wrapT: MirroredRepeatWrapping,
    }).then((t) => (textures[i].ready = t)));

  let pair = '';
  const setSeason = (s) => {
    const i = Math.min(SEASONS.length - 2, Math.floor(s));
    const a = textures[i]?.ready;
    const b = textures[i + 1]?.ready || a;
    const key = `${i}${!!a}${!!textures[i + 1]?.ready}`;
    shared.uMix.value = s - i;
    if (key === pair || !a) return;
    pair = key;
    shared.uA.value = a;
    shared.uB.value = b;
    const A = SEASONS[i];
    const B = SEASONS[i + 1];
    for (const [k, S] of [
      ['A', A],
      ['B', B],
    ]) {
      ground.uniforms['uSoil' + k].value.copy(rgb(S.soil));
      shared['uWater' + k].value = S.water;
      rice['uForm' + k].value.set(S.rice.height, S.rice.spread, S.rice.grain, S.rice.droop);
      rice['uRoot' + k].value.copy(rgb(S.root));
      rice['uTip' + k].value.copy(rgb(S.tip));
      rice['uEar' + k].value.copy(rgb(S.ear));
    }
    mirror.visible = A.water > 0.5;
  };

  return {
    scene,
    shared,
    rice,
    ground: ground.uniforms,
    load,
    setSeason,
    height: (s) => {
      const i = Math.min(SEASONS.length - 2, Math.floor(s));
      return SEASONS[i].rice.height + (SEASONS[i + 1].rice.height - SEASONS[i].rice.height) * (s - i);
    },
    thin(k) {
      crop.thin(k);
      fringe.thin(k);
    },
    sync() {
      shared.uAspect.value = lens.aspect;
      shared.uView.value = lens.view;
      shared.uH.value = lens.h;
      shared.uTurnX.value = lens.turn;
      shared.uCamX.value = lens.x;
      shared.uCentre.value.y = lens.look;
    },
  };
};
