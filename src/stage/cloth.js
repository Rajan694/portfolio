// Project screenshots printed on cloth, hung from the rope across the field.
// Every sheet follows its own <img> on the page and flutters in the shared wind.
import { Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector4 } from 'three';
import { picture } from './picture';
import { NOISE } from './glsl';

const vert = /* glsl */ `
uniform vec4 uRect; uniform vec2 uSize; uniform float uTime, uHover, uSeed, uGust; uniform sampler2D uWind;
varying vec2 vUv; varying float vShade;
float wave(vec2 p){
  vec2 s = (uRect.xy + p * uRect.zw) / uSize;
  vec2 w = textureLod(uWind, clamp(vec2(s.x, 1. - s.y), 0., 1.), 0.).xy;
  // held by pegs at the corners, loose at the hem
  float loose = .12 * sin(p.x * 3.14159) + .3 * p.y + .7 * p.y * p.y;
  float a = .28 + uGust * .3 + min(length(w), 2.4) * .6 + uHover * .2;
  return loose * (a * (sin(p.x * 5.2 + p.y * 2.6 - uTime * 2. + uSeed) * .5 + sin(p.x * 9.4 - p.y * 4.2 - uTime * 3.1 + uSeed * 2.) * .22) + w.x * .55);
}
void main(){
  vec2 p = vec2(uv.x, 1. - uv.y);
  float z = wave(p);
  float zx = (wave(p + vec2(.02, 0.)) - z) / .02;
  float zy = (wave(p + vec2(0., .02)) - z) / .02;
  vec2 at = uRect.xy + p * uRect.zw;
  // swinging towards the viewer makes it a little wider and shorter
  vec2 c = uRect.xy + uRect.zw * vec2(.5, 0.);
  at += (at - c) * vec2(z * .05, -abs(z) * .07);
  // the push follows the shorter side: a tall narrow cloth would fold over itself and look notched
  at.x += (z * .075 + uGust * .02 * p.y) * min(uRect.z, uRect.w);
  vUv = p;
  vShade = 1. + clamp(zx * .085, -.3, .22) - clamp(zy * .05, -.1, .16);
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 0., 1.);
}`;

const frag = /* glsl */ `
precision highp float;
uniform sampler2D uMap; uniform float uReady; uniform vec4 uRect; uniform vec3 uLight;
varying vec2 vUv; varying float vShade;
${NOISE}
void main(){
  vec2 px = vUv * uRect.zw;
  vec2 edge = min(px, uRect.zw - px);
  float a = smoothstep(0., 1.4, min(edge.x, edge.y));
  float hem = 9.;
  vec2 q = (px - hem) / (uRect.zw - hem * 2.);
  vec3 cloth = vec3(.975, .965, .935);
  // a stitched line inside the hem
  float stitch = smoothstep(1.1, .3, abs(min(edge.x, edge.y) - 4.5)) * step(.45, fract((edge.x < edge.y ? px.y : px.x) / 9.));
  vec3 col = cloth - stitch * .13;
  if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) col = mix(cloth, texture2D(uMap, vec2(q.x, 1. - q.y)).rgb, uReady);
  float weave = (vnoise(px * vec2(.5, 1.4)) + vnoise(px * vec2(1.4, .5))) * .5;
  col *= vShade * (.975 + weave * .05);
  col = mix(col, col * uLight, .22);
  gl_FragColor = vec4(col, a);
}`;

export const createCloths = (scene, wind, els, { renderer, maxAniso = 4 } = {}) => {
  const size = new Vector2(1, 1);
  const light = { value: { x: 1, y: 1, z: 1 } };
  const items = els.map((el, i) => {
    const uniforms = {
      uRect: { value: new Vector4() },
      uSize: { value: size },
      uTime: { value: 0 },
      uHover: { value: 0 },
      uSeed: { value: i * 2.3 },
      uGust: { value: 0.4 },
      uWind: { value: wind.texture },
      uMap: { value: null },
      uReady: { value: 0 },
      uLight: light,
    };
    const mesh = new Mesh(
      new PlaneGeometry(1, 1, 28, 18),
      new ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms,
      }),
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = 3;
    mesh.visible = false;
    scene.add(mesh);
    const host = el.closest('[data-hang]') || el;
    const it = { el, mesh, uniforms, hover: 0, over: false, want: false };
    host.addEventListener('pointerenter', () => (it.over = true));
    host.addEventListener('pointerleave', () => (it.over = false));
    return it;
  });
  return {
    step(dt, t, W, H, gust, active) {
      size.set(W, H);
      for (const it of items) {
        if (!active) {
          it.mesh.visible = false;
          continue;
        }
        const r = it.el.getBoundingClientRect();
        const near = r.right > -W * 0.6 && r.left < W * 1.6;
        if (near && !it.want) {
          it.want = true;
          picture(it.el.currentSrc || it.el.src, { renderer, anisotropy: maxAniso }).then((tex) => {
            it.uniforms.uMap.value = tex;
            it.uniforms.uReady.value = 1;
          });
        }
        it.mesh.visible = r.right > -80 && r.left < W + 80 && r.bottom > -40 && r.top < H + 40;
        if (!it.mesh.visible) continue;
        it.hover += ((it.over ? 1 : 0) - it.hover) * (1 - Math.exp(-dt * 6));
        it.uniforms.uRect.value.set(r.left, r.top, r.width, r.height);
        it.uniforms.uTime.value = t;
        it.uniforms.uHover.value = it.hover;
        it.uniforms.uGust.value = gust;
      }
    },
  };
};
