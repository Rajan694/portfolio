// The name, standing in the field. Each line of the page's own <h1> becomes a sheet of letters planted in the
// ground at the distance where its baseline meets the field, so rice grows in front of it and water reflects it.
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, PlaneGeometry, ShaderMaterial, Vector2, Vector3 } from 'three';
import { NOISE } from './glsl';
import { EYE, F, HORIZON } from './lens';

const vert = /* glsl */ `
varying vec2 vUv; varying vec2 vS;
void main(){
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  vS = gl_Position.xy / gl_Position.w * .5 + .5;
}`;

const frag = /* glsl */ `
precision highp float;
varying vec2 vUv; varying vec2 vS;
uniform sampler2D uMap, uWind; uniform float uOn, uGone, uTime; uniform vec2 uAsp; uniform vec3 uInk;
${NOISE}
void main(){
  float up = vUv.y;
  vec2 w = texture2D(uWind, vS).xy;
  float sway = (w.x * .085 + sin(uTime * 1.25 + vUv.x * uAsp.x * 1.4) * .006) * pow(up, 1.5);
  vec2 p = vUv * vec2(uAsp.x, 1.);
  float n = fbm(p * 5. + uTime * .1) * .7 + vnoise(p * 23.) * .3;
  // carried off to the right when the camera walks through
  float gone = smoothstep(n - .12, n + .12, uGone * 1.24 - .12);
  vec2 uv = vUv - vec2(sway / uAsp.x + gone * (.05 + n * .1) / uAsp.x * 6., -w.y * .04 * up + gone * .06 * n);
  float a = texture2D(uMap, uv).a * (1. - gone) * uOn;
  if (a < .004) discard;
  vec3 c = uInk * mix(.86, 1.03, smoothstep(0., .55, up));
  gl_FragColor = vec4(c, a);
}`;

export function createTitle(scene, lens, wind, h1, { look, dpr }) {
  let lines = [];
  let on = 0;

  function clear() {
    for (const l of lines) {
      scene.remove(l.mesh);
      l.mesh.geometry.dispose();
      l.mesh.material.dispose();
      l.tex.dispose();
    }
    lines = [];
  }

  function build() {
    clear();
    if (!h1) return;
    const { W, H, aspect, view } = lens;
    const stick = (h1.closest('[data-stick]') || h1.parentElement).getBoundingClientRect();
    const style = getComputedStyle(h1);
    const size = parseFloat(style.fontSize);
    const track = parseFloat(style.letterSpacing) || 0;
    const font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
    // words that share a top edge share a line
    const rows = new Map();
    h1.querySelectorAll('[data-word]').forEach((el) => {
      const r = el.getBoundingClientRect();
      const key = Math.round(r.top);
      const row = rows.get(key) || { left: Infinity, right: -Infinity, top: r.top, height: r.height, words: [] };
      row.left = Math.min(row.left, r.left);
      row.right = Math.max(row.right, r.right);
      row.words.push([el.textContent.trim(), r.left]);
      rows.set(key, row);
    });
    for (const row of rows.values()) {
      const cv = document.createElement('canvas');
      const g = cv.getContext('2d');
      g.font = font;
      const m = g.measureText('RAJN');
      const asc = m.fontBoundingBoxAscent;
      const desc = m.fontBoundingBoxDescent;
      const cap = m.actualBoundingBoxAscent;
      const base = row.top - stick.top + (row.height * asc) / (asc + desc); // CSS pixels from the top of the hero
      const padX = size * 0.22;
      const top = cap * 1.16;
      const w = row.right - row.left + padX * 2;
      const scale = Math.min(dpr * 1.25, 4096 / w);
      cv.width = Math.round(w * scale);
      cv.height = Math.round(top * scale);
      g.scale(scale, scale);
      g.font = font;
      g.letterSpacing = track + 'px';
      g.fillStyle = '#fff';
      g.textBaseline = 'alphabetic';
      for (const [text, x] of row.words) g.fillText(style.textTransform === 'uppercase' ? text.toUpperCase() : text, x - row.left + padX, top);
      const tex = new CanvasTexture(cv);
      tex.colorSpace = NoColorSpace;
      tex.generateMipmaps = true;
      tex.minFilter = LinearMipmapLinearFilter;
      tex.magFilter = LinearFilter;
      tex.anisotropy = 4;

      // where that baseline touches the ground, seen from the opening camera position
      const picRow = look + (base / H - 0.5) * view;
      const dist = Math.min(26, (EYE * F) / Math.max(0.05, picRow - HORIZON));
      const k = (view * dist) / (H * F); // metres per CSS pixel at that distance
      const lift = Math.max(0, EYE - ((picRow - HORIZON) * dist) / F); // a line too near the horizon to touch the ground
      const width = w * k;
      const height = top * k;
      const left = ((row.left - padX - stick.left) / W - 0.5) * aspect * view * (dist / F);
      const mat = new ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uMap: { value: tex }, uWind: { value: wind.texture }, uOn: { value: 0 }, uGone: { value: 0 }, uTime: { value: 0 },
          uAsp: { value: new Vector2(width / height, 1) }, uInk: { value: new Vector3(0.992, 0.988, 0.965) },
        },
      });
      const mesh = new Mesh(new PlaneGeometry(1, 1), mat);
      mesh.scale.set(width, height, 1);
      mesh.frustumCulled = false;
      mesh.renderOrder = 2;
      scene.add(mesh);
      lines.push({ mesh, mat, tex, dist, left, width, height, lift });
    }
    lines.sort((a, b) => b.dist - a.dist);
    lines.forEach((l, i) => (l.mesh.renderOrder = 2 + i * 0.1));
  }

  return {
    build,
    clear,
    get dist() {
      return lines.length ? lines[0].dist : 10;
    },
    // returns the nearest line's place for the water reflection, and how far it has dissolved
    // left: 1 once the page has scrolled on to the introduction, so the name never comes back later
    step(dt, t, travel, show, left) {
      on += (show - on) * (1 - Math.exp(-dt * 3));
      let front = null;
      for (const l of lines) {
        const z = l.dist - travel;
        const gone = Math.min(1, Math.max(0, (4.6 - z) / 3, left));
        l.mesh.visible = z > 0.8 && gone < 1 && on > 0.003;
        l.mesh.position.set(l.left + l.width / 2, l.lift + l.height / 2, -z);
        l.mat.uniforms.uOn.value = on;
        l.mat.uniforms.uGone.value = gone;
        l.mat.uniforms.uTime.value = t;
        if (l.mesh.visible) front = { tex: l.tex, left: l.left, dist: z, width: l.width, height: l.height, on: on * (1 - gone), gone };
      }
      return front;
    },
  };
}
