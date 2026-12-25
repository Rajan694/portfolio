// Everything the wind carries: rain, seeds, petals, falling leaves, straw, the white lines of moving air,
// and the trail the cursor leaves. All of it lives in screen pixels and reads the same wind grid.
import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
  Sphere,
  Vector2,
  Vector3,
} from 'three';

const huge = () => new Sphere(new Vector3(), 1e6);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

/* What drifts in each season. shape: 0 leaf, 1 petal, 2 seed with a tuft, 3 straw */
const KINDS = [
  { shape: 2, colors: [[214, 226, 220]], size: [5, 8], fall: 0.02, share: 0.12 },
  {
    shape: 2,
    colors: [
      [250, 252, 240],
      [226, 240, 200],
    ],
    size: [10, 17],
    fall: -0.006,
    share: 0.6,
  },
  {
    shape: 1,
    colors: [
      [255, 244, 224],
      [250, 214, 200],
      [255, 252, 240],
    ],
    size: [9, 16],
    fall: 0.035,
    share: 1,
  },
  {
    shape: 0,
    colors: [
      [206, 122, 34],
      [226, 164, 48],
      [170, 84, 30],
      [148, 134, 48],
    ],
    size: [14, 28],
    fall: 0.075,
    share: 1,
  },
  {
    shape: 3,
    colors: [
      [248, 214, 130],
      [234, 190, 98],
      [255, 232, 170],
    ],
    size: [12, 24],
    fall: 0.03,
    share: 1,
  },
];

export const createMotes = (scene, wind, { phone }) => {
  const N = phone ? 46 : 130;
  const pos = new Float32Array(N * 4); // x, y, size, turn
  const look = new Float32Array(N * 4); // r, g, b, alpha
  const kind = new Float32Array(N * 2); // shape, tumble
  const m = Array.from({ length: N }, () => ({ alive: false }));
  const geo = new InstancedBufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const aPos = new InstancedBufferAttribute(pos, 4).setUsage(DynamicDrawUsage);
  const aLook = new InstancedBufferAttribute(look, 4).setUsage(DynamicDrawUsage);
  const aKind = new InstancedBufferAttribute(kind, 2).setUsage(DynamicDrawUsage);
  geo.setAttribute('iPos', aPos);
  geo.setAttribute('iLook', aLook);
  geo.setAttribute('iKind', aKind);
  geo.boundingSphere = huge();
  const mat = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec4 iPos, iLook; attribute vec2 iKind;
      varying vec2 vP; varying vec4 vC; varying float vK; varying float vL;
      void main(){
        vP = position.xy; vC = iLook; vK = iKind.x;
        float tumble = cos(iKind.y);
        vL = .84 + .26 * tumble;
        vec2 p = position.xy * vec2(1., iKind.x > 1.5 && iKind.x < 2.5 ? 1. : .25 + .75 * abs(tumble)) * iPos.z;
        float c = cos(iPos.w), s = sin(iPos.w);
        p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
        gl_Position = projectionMatrix * viewMatrix * vec4(iPos.xy + p, 0., 1.);
      }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vP; varying vec4 vC; varying float vK; varying float vL;
      void main(){
        float a = 0.; vec3 c = vC.rgb * vL;
        if (vK < .5) {            // leaf
          float w = .36 * pow(max(0., 1. - vP.x * vP.x), .8) * (1. + vP.x * .25);
          a = smoothstep(.06, -.02, abs(vP.y) - w) * step(abs(vP.x), 1.);
          c *= 1. - .22 * smoothstep(.05, 0., abs(vP.y));
        } else if (vK < 1.5) {    // petal
          float w = .5 * sqrt(max(0., 1. - vP.x * vP.x)) * (1. + vP.x * .45);
          a = smoothstep(.08, -.02, abs(vP.y) - w);
          // white petals shade to a warm blush, never to grey
          c = vC.rgb * mix(vec3(.9, .8, .8), vec3(1.02), clamp((vL - .58) * 1.9, 0., 1.)) * (.97 + .04 * vP.x);
        } else if (vK < 2.5) {    // seed on a tuft
          float r = length(vP), th = atan(vP.y, vP.x);
          float rays = smoothstep(.55, 1., cos(th * 11.));
          a = smoothstep(1., .2, r) * rays * .75 + smoothstep(.16, .08, r);
        } else {                  // straw
          a = smoothstep(.09, .03, abs(vP.y + sin(vP.x * 2.) * .06)) * smoothstep(1., .9, abs(vP.x));
        }
        gl_FragColor = vec4(c, a * vC.a);
        if (gl_FragColor.a < .01) discard;
      }`,
  });
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  scene.add(mesh);

  const dress = (p, season) => {
    const K = KINDS[season];
    const c = K.colors[(Math.random() * K.colors.length) | 0];
    p.shape = K.shape;
    p.r = c[0] / 255;
    p.g = c[1] / 255;
    p.b = c[2] / 255;
    p.near = Math.random() ** 1.6; // 0 far, 1 close
    p.size = rand(...K.size) * (0.45 + p.near * 0.75) * (phone ? 0.75 : 1);
    p.fall = K.fall * rand(0.7, 1.4);
    p.a = Math.random() * 6.28;
    p.spin = rand(-1.2, 1.2);
    p.tumble = Math.random() * 6.28;
    p.life = 0;
    p.alive = true;
    p.vx = p.vy = 0;
  };

  let W = 1;
  let H = 1;
  return {
    resize: (w, h) => ((W = w), (H = h)),
    // throw a handful into the air, for example when the name blows apart
    burst(x, y, w, h, n, season) {
      let left = n;
      for (const p of m) {
        if (left <= 0) break;
        if (p.alive && p.life < 1.5) continue;
        dress(p, season);
        p.x = x + Math.random() * w;
        p.y = y + Math.random() * h;
        p.vx = rand(0.1, 0.7);
        p.vy = rand(-0.5, 0.1);
        left--;
      }
    },
    // bands: where there is something to read (top and bottom in screens). Nothing drifts across the words,
    // only through the margins beside them
    step(dt, season, ambient, shift, vis, bands) {
      const margin = clamp(W * 0.05, 20, 88);
      const s = clamp(Math.round(season), 0, 4);
      const share = KINDS[s].share;
      for (let i = 0; i < N; i++) {
        const p = m[i];
        if (!p.alive) {
          if (i / N < share && Math.random() < dt * 1.4) {
            dress(p, s);
            const side = Math.random();
            p.x = side < 0.55 ? -30 : Math.random() * W;
            p.y = side < 0.55 ? Math.random() * H * 0.85 : -30;
          } else {
            pos[i * 4 + 2] = 0;
            continue;
          }
        }
        p.life += dt;
        const w = wind.sample(clamp(p.x / W, 0, 1), clamp(1 - p.y / H, 0, 1));
        const k = 1 - Math.exp(-dt * (2.6 - p.near));
        const sway = Math.sin(p.life * 1.7 + p.a) * 0.03;
        p.vx += (ambient * (0.5 + p.near * 0.8) + w[0] * 1.15 - p.vx) * k;
        p.vy += (p.fall * 1.3 + sway - w[1] * 1.15 - p.vy) * k;
        p.x += p.vx * H * dt;
        p.y += p.vy * H * dt + shift * (0.12 + p.near * 0.4);
        const speed = Math.hypot(p.vx, p.vy);
        p.a += (p.spin + p.vx * 2.4) * dt;
        p.tumble += (0.7 + speed * 7) * dt * (p.spin > 0 ? 1 : -1);
        if (p.x > W + 60 || p.x < -90 || p.y > H + 60 || p.y < -H * 0.4) p.alive = false;
        let text = 0;
        for (const b of bands)
          if (b.z)
            text = Math.max(
              text,
              clamp((p.y / H - b.x) / 0.12 + 0.5, 0, 1) * clamp((b.y - p.y / H) / 0.12 + 0.5, 0, 1),
            );
        text *= clamp((Math.min(p.x, W - p.x) - margin + 50) / 30, 0, 1);
        const o = i * 4;
        pos[o] = p.x;
        pos[o + 1] = p.y;
        pos[o + 2] = p.size;
        pos[o + 3] = p.a;
        look[o] = p.r;
        look[o + 1] = p.g;
        look[o + 2] = p.b;
        look[o + 3] = Math.min(1, p.life * 2.5) * (0.55 + p.near * 0.45) * vis * (1 - text);
        kind[i * 2] = p.shape;
        kind[i * 2 + 1] = p.tumble;
      }
      aPos.needsUpdate = aLook.needsUpdate = aKind.needsUpdate = true;
    },
  };
};

/* Rain: thin streaks computed on the graphics card, slanted by the wind. */
export const createRain = (scene, wind, { phone }) => {
  const N = phone ? 260 : 620;
  const geo = new InstancedBufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const seed = new Float32Array(N * 3);
  for (let i = 0; i < N * 3; i++) seed[i] = Math.random();
  geo.setAttribute('iSeed', new InstancedBufferAttribute(seed, 3));
  geo.boundingSphere = huge();
  const uniforms = {
    uTime: { value: 0 },
    uSize: { value: new Vector2(1, 1) },
    uAmount: { value: 1 },
    uSlant: { value: 0.12 },
    uWind: { value: wind.texture },
  };
  const mat = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: DoubleSide,
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec3 iSeed; uniform float uTime, uAmount, uSlant; uniform vec2 uSize; uniform sampler2D uWind;
      varying float vA; varying vec2 vP;
      void main(){
        float near = iSeed.z * iSeed.z;
        float speed = mix(1.25, 2.5, near);
        float len = mix(.035, .11, near) * uSize.y;
        float y = fract(iSeed.y + uTime * speed);
        float x = fract(iSeed.x + floor(iSeed.y + uTime * speed) * .37) * 1.3 - .15;
        vec2 p = vec2(x, y * 1.25 - .15);
        vec2 w = textureLod(uWind, clamp(vec2(p.x, 1. - p.y), 0., 1.), 0.).xy;
        float slant = uSlant + w.x * .5;
        p.x += (y - .5) * slant * uSize.y / uSize.x;
        vec2 dir = normalize(vec2(slant, 1. - min(w.y, .7) * .4));
        vec2 at = p * uSize - dir * len * position.y + vec2(dir.y, -dir.x) * position.x * mix(.5, 1.05, near);
        vA = mix(.16, .42, near) * step(iSeed.x, uAmount) * min(1., uAmount * 1.5);
        vP = position.xy;
        gl_Position = projectionMatrix * viewMatrix * vec4(at, 0., 1.);
      }`,
    fragmentShader: /* glsl */ `
      precision mediump float; varying float vA; varying vec2 vP;
      void main(){ gl_FragColor = vec4(.93, .97, 1., vA * (1. - vP.y) * (1. - vP.x * vP.x * .6)); }`,
  });
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  scene.add(mesh);
  return {
    resize: (w, h) => uniforms.uSize.value.set(w, h),
    step(t, amount, slant) {
      mesh.visible = amount > 0.01;
      uniforms.uTime.value = t;
      uniforms.uAmount.value = amount;
      uniforms.uSlant.value = slant;
    },
  };
};

/* Lines of moving air. Each one is a point carried by the wind that remembers where it has been. */
export const createRibbons = (scene, wind, { phone }) => {
  const R = phone ? 4 : 9; // the last one follows the cursor
  const P = 56;
  const verts = new Float32Array(R * P * 2 * 3);
  const info = new Float32Array(R * P * 2 * 2); // side, alpha
  const index = [];
  for (let r = 0; r < R; r++)
    for (let i = 0; i < P - 1; i++) {
      const a = (r * P + i) * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  const geo = new BufferGeometry();
  const aV = new BufferAttribute(verts, 3).setUsage(DynamicDrawUsage);
  const aI = new BufferAttribute(info, 2).setUsage(DynamicDrawUsage);
  geo.setAttribute('position', aV);
  geo.setAttribute('aInfo', aI);
  geo.setIndex(index);
  geo.boundingSphere = huge();
  const mat = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: DoubleSide,
    vertexShader: `attribute vec2 aInfo; varying vec2 vI; void main(){ vI = aInfo; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: `precision mediump float; varying vec2 vI; void main(){ gl_FragColor = vec4(1., 1., .98, vI.y * smoothstep(1., .3, abs(vI.x))); }`,
  });
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2; // behind the hanging cloths
  scene.add(mesh);

  let W = 1;
  let H = 1;
  const lines = Array.from({ length: R }, (_, r) => ({ pts: [], wait: r * 0.7, life: 0, cursor: r === R - 1 }));
  const begin = (l) => {
    l.x = rand(-0.1, 0.55) * W;
    l.y = rand(0.16, 0.86) * H;
    l.speed = rand(0.5, 0.85);
    l.long = rand(2.2, 3.4);
    l.bend = rand(0.42, 0.72);
    l.pace = rand(2.2, 3.4);
    l.life = 0;
    l.wave = rand(0, 6.28);
    // some of them curl over once, the way wind is drawn in animation
    l.loop = Math.random() < 0.6 ? rand(0.8, 1.6) : 9;
    l.spin = Math.random() < 0.5 ? -1 : 1;
    l.width = rand(1.1, 2.3);
    l.pts = [];
  };
  return {
    resize: (w, h) => ((W = w), (H = h)),
    step(dt, pointer, strength, vis) {
      lines.forEach((l, r) => {
        let alpha;
        if (l.cursor) {
          const fast = pointer.active ? Math.hypot(pointer.vx, pointer.vy) : 0;
          l.fast = (l.fast || 0) + (Math.min(1, fast / 26) - (l.fast || 0)) * (1 - Math.exp(-dt * 7));
          if (pointer.active) {
            if (l.x === undefined) ((l.x = pointer.x), (l.y = pointer.y));
            l.x += (pointer.x - l.x) * (1 - Math.exp(-dt * 16));
            l.y += (pointer.y - l.y) * (1 - Math.exp(-dt * 16));
            l.pts.unshift([l.x, l.y]);
            if (l.pts.length > P) l.pts.pop();
          } else if (l.pts.length) l.pts.pop();
          alpha = l.fast * 0.6 * vis;
          l.width = 2.6;
        } else {
          if (l.wait > 0) {
            l.wait -= dt;
            alpha = 0;
          } else {
            if (!l.long || l.life > l.long + 0.7) {
              begin(l);
              l.wait = rand(0.1, 2.4);
            }
            l.life += dt;
            const w = wind.sample(clamp(l.x / W, 0, 1), clamp(1 - l.y / H, 0, 1));
            let ang = Math.sin(l.life * l.pace + l.wave) * l.bend;
            let sp = l.speed;
            const into = (l.life - l.loop) / 0.62;
            if (into > 0 && into < 1) {
              ang += l.spin * into * Math.PI * 2;
              sp *= 0.62;
            }
            const live = l.life < l.long ? 1 : 0.25;
            l.x += (Math.cos(ang) * sp * strength + w[0] * 0.8) * H * dt * live;
            l.y += (Math.sin(ang) * sp * strength - w[1] * 0.8) * H * dt * live;
            // a point every few pixels, so the line is as long and as smooth at any frame rate
            const [head, next] = l.pts;
            if (!next || Math.hypot(head[0] - next[0], head[1] - next[1]) > H * 0.011) l.pts.unshift([l.x, l.y]);
            else ((head[0] = l.x), (head[1] = l.y));
            if (l.pts.length > P) l.pts.pop();
            alpha = Math.min(1, l.life * 1.4) * clamp((l.long + 0.7 - l.life) / 0.8, 0, 1) * 0.46 * vis;
          }
        }
        const pts = l.pts;
        for (let i = 0; i < P; i++) {
          const o = (r * P + i) * 2;
          const p = pts[Math.min(i, pts.length - 1)] || [-99, -99];
          const q = pts[Math.min(i + 1, pts.length - 1)] || p;
          const b = pts[Math.max(0, Math.min(i - 1, pts.length - 1))] || p;
          let nx = -(b[1] - q[1]);
          let ny = b[0] - q[0];
          const len = Math.hypot(nx, ny) || 1;
          const f = i / (P - 1);
          const wd = l.width * Math.sin(Math.PI * Math.min(1, f * 0.94 + 0.06)) ** 0.7;
          nx = (nx / len) * wd;
          ny = (ny / len) * wd;
          verts[o * 3] = p[0] + nx;
          verts[o * 3 + 1] = p[1] + ny;
          verts[o * 3 + 3] = p[0] - nx;
          verts[o * 3 + 4] = p[1] - ny;
          info[o * 2] = 1;
          info[o * 2 + 2] = -1;
          info[o * 2 + 1] = info[o * 2 + 3] = pts.length > 2 ? alpha * (1 - f) ** 0.8 : 0;
        }
      });
      aV.needsUpdate = aI.needsUpdate = true;
    },
  };
};

/* Birds far off in the sky and butterflies over the grain: the same two flapping wings at two sizes. */
export const createFlyers = (scene, lens, { phone }) => {
  const birds = phone ? 7 : 13;
  const flies = phone ? 3 : 6;
  const N = birds + flies;
  const geo = new InstancedBufferGeometry();
  // two wings, three strips each, x is the wing position -1..1, y runs along the body
  const v = [];
  const idx = [];
  const xs = [-1, -0.55, 0, 0.55, 1];
  xs.forEach((x) => v.push(x, 1, 0, x, -1, 0));
  for (let i = 0; i < xs.length - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  geo.setAttribute('position', new BufferAttribute(new Float32Array(v), 3));
  geo.setIndex(idx);
  const iPos = new InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(DynamicDrawUsage); // xyz size
  const iFly = new InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(DynamicDrawUsage); // flap, heading, kind, alpha
  geo.setAttribute('iPos', iPos);
  geo.setAttribute('iFly', iFly);
  geo.boundingSphere = huge();
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec4 iPos, iFly; varying vec2 vP; varying vec2 vK;
      void main(){
        vP = position.xy; vK = iFly.zw;
        float a = abs(position.x), fly = step(.5, iFly.z);
        float lift = mix(sin(iFly.x - a * 1.1) * .55 * a + .12 * a, abs(sin(iFly.x)) * .95 * a, fly);
        float span = position.x * mix(1., .35 + .65 * abs(cos(iFly.x)), fly);
        float body = position.y * mix(.2, .85, fly);
        float c = cos(iFly.y), s = sin(iFly.y);
        // birds bank slightly; butterflies are seen from the side and above
        vec3 p = vec3(span * mix(1., .8, fly), lift + body * mix(.55, .75, fly) - a * a * mix(.12, 0., fly), body * .5);
        p.xy = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
        gl_Position = projectionMatrix * viewMatrix * vec4(iPos.xyz + p * iPos.w, 1.);
      }`,
    fragmentShader: /* glsl */ `
      precision highp float; varying vec2 vP; varying vec2 vK;
      void main(){
        float a = abs(vP.x);
        if (vK.x < .5) {
          float w = mix(.95, .06, pow(a, .75));
          float m = smoothstep(.16, -.05, abs(vP.y + a * .5 - .2) - w * .8);
          gl_FragColor = vec4(vec3(.16, .19, .2), m * vK.y);
        } else {
          float up = length((vec2(a, vP.y) - vec2(.52, .3)) * vec2(1.15, 1.45));
          float lo = length((vec2(a, vP.y) - vec2(.4, -.42)) * vec2(1.6, 1.7));
          float d = min(up, lo);
          float body = smoothstep(.07, .03, a) * smoothstep(.7, .6, abs(vP.y));
          float m = smoothstep(.66, .6, d);
          vec3 wing = vK.x < 1.5 ? vec3(.95, .55, .14) : vK.x < 2.5 ? vec3(.98, .97, .9) : vec3(.98, .84, .32);
          vec3 c = mix(wing, vec3(.2, .13, .08), smoothstep(.46, .6, d) * .85);
          c = mix(c, vec3(.15, .1, .08), body);
          gl_FragColor = vec4(c, max(m, body) * vK.y);
        }
        if (gl_FragColor.a < .02) discard;
      }`,
  });
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -4;
  scene.add(mesh);

  const flock = Array.from({ length: birds }, (_, i) => ({
    ox: -Math.ceil(i / 2) * rand(1.5, 2.1),
    oy: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * rand(0.4, 0.8),
    f: Math.random() * 6,
    s: rand(0.5, 0.75),
    dx: 0,
    dy: 0,
  }));
  const lead = { x: -30, y: 9 };
  const wings = Array.from({ length: flies }, (_, i) => ({
    x: rand(-2, 2),
    y: 1.2,
    z: rand(2.6, 4.6),
    f: rand(0, 6),
    t: rand(0, 90),
    kind: 1 + (i % 3),
    vx: 0,
    vy: 0,
  }));
  const D = 38;
  return {
    step(dt, t, season, pointer, still) {
      const show = clamp((season - 0.35) * 3, 0, 1) * clamp((3.7 - season) * 2, 0, 1);
      const flutter = clamp((season - 1.35) * 3, 0, 1) * clamp((2.75 - season) * 3, 0, 1);
      mesh.visible = show > 0.01 || flutter > 0.01;
      if (!mesh.visible) return;
      const P = iPos.array;
      const Q = iFly.array;
      const half = (lens.aspect * lens.view * D) / F2;
      lead.x += dt * 3.1;
      if (lead.x > half + 16) {
        lead.x = -half - 8;
        lead.y = rand(6.5, 11.5);
      }
      const [px, py] = pointer.active ? lens.at(pointer.x, pointer.y, D) : [999, 999];
      for (let i = 0; i < birds; i++) {
        const b = flock[i];
        const x = lead.x + b.ox + lens.x;
        const y = lead.y + b.oy * 0.8 + Math.sin(t * 0.5 + i) * 0.35 + Math.sin(lead.x * 0.16) * 1.3;
        // startled by the cursor
        const ax = x + b.dx - px;
        const ay = y + b.dy - py;
        const near = Math.exp(-(ax * ax + ay * ay) / 7);
        const l = Math.hypot(ax, ay) + 0.01;
        b.dx += ((ax / l) * near * 26 - b.dx * 0.7) * dt;
        b.dy += ((ay / l) * near * 26 + near * 6 - b.dy * 0.7) * dt;
        b.f += dt * (4.2 + near * 14 + (i % 3) * 0.4);
        P.set([x + b.dx, y + b.dy, -D, b.s], i * 4);
        Q.set([b.f, 0.08 + b.dy * 0.06, 0, show * 0.82], i * 4);
      }
      for (let i = 0; i < flies; i++) {
        const w = wings[i];
        w.t += dt;
        const [cx, cy] = pointer.active
          ? lens.at(pointer.x, pointer.y, w.z)
          : [Math.sin(w.t * 0.23 + i * 2) * 1.9, 1.15];
        const gx = cx + Math.sin(w.t * 0.9 + i * 1.7) * 0.75 + Math.sin(w.t * 2.3 + i) * 0.18;
        const gy = clamp(cy, 0.85, 2) + Math.sin(w.t * 1.3 + i * 2.1) * 0.22 + Math.sin(w.t * 5 + i) * 0.03;
        w.vx += ((gx - w.x) * 1.5 - w.vx * 1.9) * dt;
        w.vy += ((gy - w.y) * 2.2 - w.vy * 2.1) * dt;
        w.x += w.vx * dt;
        w.y += w.vy * dt;
        w.f += dt * (11 + Math.abs(w.vy) * 9);
        P.set([w.x, w.y, -w.z, 0.062], (birds + i) * 4);
        Q.set([w.f, clamp(-w.vx * 0.5, -0.7, 0.7), w.kind, flutter], (birds + i) * 4);
      }
      iPos.needsUpdate = iFly.needsUpdate = true;
    },
  };
};
const F2 = 1.207 * 2;
