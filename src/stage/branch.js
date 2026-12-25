// A mango branch close to the camera, out of focus, framing the view from a corner.
// Leaves are separate cards hung along the twigs, so the wind moves each one.
import {
  BufferAttribute,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
  Sphere,
  Vector3,
} from 'three';
import { mulberry } from './field';
import { F, HORIZON } from './lens';

const DARK = [
  [24, 44, 30],
  [22, 52, 22],
  [44, 58, 20],
  [74, 66, 22],
  [92, 58, 22],
];
const LIGHT = [
  [84, 122, 74],
  [96, 150, 52],
  [150, 164, 66],
  [196, 166, 62],
  [222, 160, 74],
];
const mixRow = (rows, s) => {
  const i = Math.min(rows.length - 2, Math.floor(s));
  return rows[i].map((v, k) => (v + (rows[i + 1][k] - v) * (s - i)) / 255);
};

export const createBranch = (scene, lens, wind, { phone, z = 2.1, row = 0.02, side = 1, seed = 3 }) => {
  const rnd = mulberry(seed);
  const at = []; // x, y, z, flex
  const leaf = []; // angle, length, width, shade
  const kind = []; // 0 twig, 1 leaf; softness; phase
  const add = (x, y, d, flex, ang, len, wid, shade, k, soft) => {
    at.push(x, y, d, flex);
    leaf.push(ang, len, wid, shade);
    kind.push(k, soft, rnd() * 6.28);
  };
  const twigs = phone ? 4 : 6;
  for (let b = 0; b < twigs; b++) {
    // twigs fan down and away from the corner
    let x = 0.12 + rnd() * 0.12;
    let y = 0.14 - b * 0.045;
    let ang = Math.PI + 0.12 + b * 0.17 + rnd() * 0.12;
    const len = (phone ? 0.36 : 0.72) * (0.65 + rnd() * 0.5);
    const n = phone ? 8 : 12;
    const d = (rnd() - 0.5) * 0.5;
    const soft = 0.12 + Math.abs(d) * 0.35;
    for (let i = 0; i < n; i++) {
      const s = len / n;
      const t = i / n;
      add(x, y, d, t, ang, s * 1.25, 0.0085 * (1 - t * 0.7), 0.35, 0, 0.3);
      x += Math.cos(ang) * s;
      y += Math.sin(ang) * s;
      ang += (rnd() - 0.42) * 0.24;
      const pair = t > 0.12 ? (i > n - 3 ? 3 : 2) : 0;
      for (let q = 0; q < pair; q++) {
        // mango leaves hang: long, narrow, tips down
        const hang = -Math.PI / 2 + (q % 2 ? 1 : -1) * (0.35 + rnd() * 0.75);
        add(
          x + (rnd() - 0.5) * 0.02,
          y + (rnd() - 0.5) * 0.02,
          d + (rnd() - 0.5) * 0.12,
          t + 0.15,
          hang,
          0.13 + rnd() * 0.09,
          0.021 + rnd() * 0.011,
          rnd(),
          1,
          soft,
        );
      }
    }
  }
  const geo = new InstancedBufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.setAttribute('iAt', new InstancedBufferAttribute(new Float32Array(at), 4));
  geo.setAttribute('iLeaf', new InstancedBufferAttribute(new Float32Array(leaf), 4));
  geo.setAttribute('iKind', new InstancedBufferAttribute(new Float32Array(kind), 3));
  geo.boundingSphere = new Sphere(new Vector3(), 1e6);
  const uniforms = {
    uAt: { value: new Vector3() },
    uSide: { value: side },
    uTime: { value: 0 },
    uGust: { value: 0.4 },
    uShow: { value: 1 },
    uDark: { value: new Vector3() },
    uLight: { value: new Vector3() },
    uWind: { value: wind.texture },
  };
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: DoubleSide,
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec4 iAt, iLeaf; attribute vec3 iKind;
      uniform vec3 uAt; uniform float uSide, uTime, uGust; uniform sampler2D uWind;
      varying vec2 vP; varying vec4 vI;
      void main(){
        vec3 a = vec3(iAt.x * uSide, iAt.y, iAt.z);
        vec4 c = projectionMatrix * viewMatrix * vec4(uAt + a, 1.);
        vec2 w = textureLod(uWind, clamp(c.xy / c.w * .5 + .5, 0., 1.), 0.).xy;
        float slow = sin(uTime * .8 + iAt.x * 2.) * .5 + .5;
        // the whole twig nods, then every leaf swings on its own stalk
        a.y += (sin(uTime * 1.1 + iAt.x * 3.) * .008 * (1. + uGust) + w.y * .035) * iAt.w;
        a.x += (slow * .012 * uGust + w.x * .045) * iAt.w;
        float ang = uSide > 0. ? iLeaf.x : 3.14159 - iLeaf.x;
        float swing = iKind.x > .5 ? sin(uTime * (1.9 + iLeaf.w) + iKind.z) * (.07 + uGust * .12) + clamp(w.x * .7, -1.2, 1.2) + uGust * .16 : 0.;
        ang += swing;
        vec2 d = vec2(cos(ang), sin(ang));
        float curl = iKind.x > .5 ? position.x * position.x * .22 : 0.;
        vec2 p = d * position.x * iLeaf.y + vec2(-d.y, d.x) * (position.y * iLeaf.z + curl * iLeaf.y * (iLeaf.w - .5));
        vP = position.xy; vI = vec4(iKind.xy, iLeaf.w, .5 + .5 * sin(iKind.z + swing * 3.));
        gl_Position = projectionMatrix * viewMatrix * vec4(uAt + a + vec3(p, 0.), 1.);
      }`,
    fragmentShader: /* glsl */ `
      precision highp float; varying vec2 vP; varying vec4 vI; uniform vec3 uDark, uLight; uniform float uShow;
      void main(){
        float a; vec3 c;
        if (vI.x > .5) {
          float w = pow(sin(3.14159 * pow(vP.x, .72)), .85);
          float e = abs(vP.y) - w * .82;
          a = smoothstep(vI.y * .55, -vI.y, e);
          float rib = smoothstep(.12, .0, abs(vP.y)) * .22;
          c = mix(uDark, uLight, clamp(vI.z * .55 + vI.w * .3 + rib + (vP.y > 0. ? .1 : 0.), 0., 1.));
        } else {
          a = smoothstep(1., .55, abs(vP.y)) * .92;
          c = uDark * .62;
        }
        gl_FragColor = vec4(c, a * uShow);
        if (gl_FragColor.a < .01) discard;
      }`,
  });
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 8;
  scene.add(mesh);
  return {
    // gone: metres the camera has walked past the place where the branch frames the view
    step(t, season, gust, gone, look, show) {
      const dist = z - gone;
      mesh.visible = dist > 0.35 && show > 0.01;
      if (!mesh.visible) return;
      const half = (lens.aspect * lens.view * z) / (2 * F);
      const top = lens.h + ((HORIZON - (look - lens.view / 2) - row) * z) / F;
      uniforms.uAt.value.set(side * half, top, -dist);
      uniforms.uTime.value = t;
      uniforms.uGust.value = gust;
      uniforms.uShow.value = show;
      uniforms.uDark.value.fromArray(mixRow(DARK, season));
      uniforms.uLight.value.fromArray(mixRow(LIGHT, season));
    },
  };
};
