// The harvest kite. It chases the cursor on a loose string, with a paper tail that follows its path.
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Sphere,
  Vector3,
} from 'three';

const D = 7; // metres from the camera
const TAIL = 26;
const LINE = 18;

const strip = (n, frag, uniforms) => {
  const geo = new BufferGeometry();
  const pos = new BufferAttribute(new Float32Array(n * 2 * 3), 3).setUsage(DynamicDrawUsage);
  const uv = new Float32Array(n * 2 * 2);
  const idx = [];
  for (let i = 0; i < n; i++) {
    uv.set([i / (n - 1), -1, i / (n - 1), 1], i * 4);
    if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  geo.setAttribute('position', pos);
  geo.setAttribute('uv', new BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.boundingSphere = new Sphere(new Vector3(), 1e6);
  const mesh = new Mesh(
    geo,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms,
      vertexShader:
        'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: frag,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  const put = (i, x, y, nx, ny, w) => {
    pos.array.set([x - nx * w, y - ny * w, -D, x + nx * w, y + ny * w, -D], i * 6);
  };
  return { mesh, put, done: () => (pos.needsUpdate = true) };
};

export const createKite = (scene, lens, wind) => {
  const uniforms = { uShow: { value: 0 }, uTime: { value: 0 }, uBend: { value: 0 } };
  const body = new Mesh(
    new PlaneGeometry(1, 1.2, 8, 8),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms,
      vertexShader: /* glsl */ `
        varying vec2 vUv; varying float vB; uniform float uTime, uBend;
        void main(){
          vUv = uv * 2. - 1.;
          vec3 p = position;
          float flap = sin(uTime * 7. + p.y * 5.) * .02;
          p.z -= p.x * p.x * (.5 + uBend) ;
          p.x *= 1. - p.x * p.x * (.35 + uBend * .5);
          p.y += flap * abs(p.x) * 2.;
          vB = -p.x * .35 + flap * 4.;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: /* glsl */ `
        precision highp float; varying vec2 vUv; varying float vB; uniform float uShow;
        void main(){
          vec2 p = vUv; p.y -= .12;
          float d = p.y > 0. ? abs(p.x) + p.y / .88 : abs(p.x) + -p.y / 1.12;
          float aa = fwidth(d) * 1.2;
          float a = smoothstep(1., 1. - aa, d);
          vec3 rust = vec3(.78, .27, .13), cream = vec3(.99, .94, .82), ochre = vec3(.95, .69, .22);
          vec3 c = (p.x * p.y > 0.) ? rust : cream;
          c = mix(c, ochre, smoothstep(.5 + aa, .5, d));
          c = mix(c, rust, smoothstep(.24 + aa, .24, d));
          float spar = min(abs(p.x), abs(p.y));
          c = mix(c, vec3(.35, .2, .12), smoothstep(.022, .01, spar) * .7);
          gl_FragColor = vec4(c * (1. + vB), a * uShow);
          if (gl_FragColor.a < .01) discard;
        }`,
    }),
  );
  body.frustumCulled = false;
  body.renderOrder = 7;
  const tail = strip(
    TAIL,
    `precision highp float; varying vec2 vUv; uniform float uShow;
     void main(){ float k = step(.5, fract(vUv.x * 7.)); gl_FragColor = vec4(mix(vec3(.78, .27, .13), vec3(.99, .92, .78), k), uShow * smoothstep(1., .8, abs(vUv.y))); }`,
    uniforms,
  );
  const line = strip(
    LINE,
    'precision highp float; varying vec2 vUv; uniform float uShow; void main(){ gl_FragColor = vec4(.3, .22, .16, uShow * .5 * (1. - vUv.x * .55)); }',
    uniforms,
  );
  scene.add(line.mesh, tail.mesh, body);

  let x = 1.5;
  let y = 3;
  let vx = 0;
  let vy = 0;
  let ang = 0;
  const pts = Array.from({ length: TAIL }, () => [x, y]);
  return {
    step(dt, t, show, pointer, gust, still) {
      const on = show > 0.01;
      body.visible = tail.mesh.visible = line.mesh.visible = on;
      if (!on) return;
      uniforms.uShow.value = Math.min(1, show);
      uniforms.uTime.value = t;
      // a wide screen keeps it right of the heading, a tall one below it
      const wide = lens.aspect > 1.2;
      const top = lens.at(0, lens.H * (wide ? 0.13 : 0.4), D)[1];
      const floor = lens.at(0, lens.H * 0.56, D)[1];
      const half = (lens.aspect * lens.view * D) / 2.414;
      let gx = lens.x + half * (wide ? 0.7 + Math.sin(t * 0.33) * 0.12 : 0.4 + Math.sin(t * 0.33) * 0.22);
      let gy = floor + (top - floor) * (0.62 + Math.sin(t * 0.57) * 0.2);
      if (pointer.active) {
        const [px, py] = lens.at(pointer.x, pointer.y, D);
        gx = px + Math.sin(t * 0.8) * 0.18;
        gy = Math.max(floor, Math.min(top, py)) + Math.sin(t * 1.2) * 0.12;
      }
      if (still) {
        // no motion wanted: it simply hangs where it would have flown to
        x = gx;
        y = gy;
        vx = vy = 0;
        dt = 1;
      }
      const s = still ? [0, 0] : wind.sample(Math.min(1, Math.max(0, (x - lens.x) / (2 * half) + 0.5)), 0.65);
      vx += ((gx - x) * 5.2 - vx * 2.9 + s[0] * 1.2 + gust * 0.4) * dt;
      vy += ((gy - y) * 5.2 - vy * 2.9 + s[1] * 1.2) * dt;
      if (!still) {
        x += vx * dt;
        y += vy * dt;
      }
      const lean = Math.max(-1.1, Math.min(1.1, -vx * 0.26)) + Math.sin(t * 1.7) * 0.05;
      ang += (lean - ang) * (1 - Math.exp(-dt * 6));
      const size = Math.min(0.8, half * 0.42);
      body.position.set(x, y, -D);
      body.rotation.z = ang;
      body.scale.setScalar(size);
      uniforms.uBend.value = Math.min(0.5, Math.hypot(vx, vy) * 0.08);

      // tail: each point is dragged after the one before it, blown right and pulled down a little
      const bx = x + Math.sin(ang) * size * 0.6;
      const by = y - Math.cos(ang) * size * 0.6;
      pts[0][0] = bx;
      pts[0][1] = by;
      const seg = size * 0.095;
      for (let i = 1; i < TAIL; i++) {
        const p = pts[i];
        const q = pts[i - 1];
        const f = i / TAIL;
        if (still) ((p[0] = q[0]), (p[1] = q[1]));
        p[0] += (0.5 + gust * 0.9 + Math.sin(t * 3.4 - i * 0.5) * 0.35) * f * dt;
        p[1] += (-0.95 + Math.cos(t * 3.1 - i * 0.55) * 0.9 * f) * dt;
        const dx = p[0] - q[0];
        const dy = p[1] - q[1];
        const l = Math.hypot(dx, dy) || 1;
        p[0] = q[0] + (dx / l) * seg;
        p[1] = q[1] + (dy / l) * seg;
        const nx = -dy / l;
        const ny = dx / l;
        if (i === 1) tail.put(0, q[0], q[1], nx, ny, size * 0.012);
        tail.put(i, p[0], p[1], nx, ny, size * 0.03 * (1 - f * 0.6));
      }
      tail.done();

      // string: from the kite to a hand below the picture
      const hx = lens.x - half * 0.1;
      const hy = lens.at(0, lens.H * 1.12, D)[1];
      const sag = 0.35 + Math.hypot(vx, vy) * 0.05;
      let ox = x;
      let oy = y;
      for (let i = 0; i < LINE; i++) {
        const f = i / (LINE - 1);
        const cx = x + (hx - x) * f + Math.sin(f * Math.PI) * sag * 0.6;
        const cy = y + (hy - y) * f - Math.sin(f * Math.PI) * sag;
        const dx = cx - ox || 0.001;
        const dy = cy - oy || -1;
        const l = Math.hypot(dx, dy);
        line.put(i, cx, cy, -dy / l, dx / l, 0.0055);
        ox = cx;
        oy = cy;
      }
      line.done();
    },
  };
};
