// The homemade Bluetooth dongle, modelled from its picture. It comes apart as the page scrolls:
// the jack cap, the shell with its USB-C port, the vape battery, the neckband's board, the base.
import {
  BoxGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  HalfFloatType,
  LatheGeometry,
  LinearFilter,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const R = 0.5;
const SHELL = 1.46;
const CAP = 0.25;
const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (a, b, t) => ((t = clamp01((t - a) / (b - a))), t * t * (3 - 2 * t));
const mix = (a, b, t) => a + (b - a) * t;

// a turned part: corners [radius, height, bevel], from the top middle round to the bottom
const turned = (corners, seg = 72) => {
  const pts = [];
  corners.forEach(([r, y, b = 0], i) => {
    if (!b) return pts.push(new Vector2(r, y));
    const from = corners[i - 1];
    const to = corners[i + 1];
    const a = new Vector2(from[0] - r, from[1] - y).normalize().multiplyScalar(b);
    const c = new Vector2(to[0] - r, to[1] - y).normalize().multiplyScalar(b);
    const p = new Vector2(r, y);
    pts.push(p.clone().addScaledVector(a, 1.02));
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      const q = p
        .clone()
        .add(a)
        .multiplyScalar((1 - t) * (1 - t));
      q.addScaledVector(p, 2 * t * (1 - t)).addScaledVector(p.clone().add(c), t * t);
      pts.push(q);
    }
    pts.push(p.clone().addScaledVector(c, 1.02));
  });
  const g = new LatheGeometry(pts.reverse(), seg);
  return g;
};

const slab = (w, h, r, depth, bevel = 0.006) => {
  const s = new Shape();
  const x = w / 2;
  const y = h / 2;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  s.lineTo(x, y - r);
  s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y);
  s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  s.lineTo(-x, -y + r);
  s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return new ExtrudeGeometry(s, {
    depth,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 12,
  });
};

const boardTexture = () => {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 640;
  const g = c.getContext('2d');
  g.fillStyle = '#1d4a3c';
  g.fillRect(0, 0, 512, 640);
  g.strokeStyle = '#2f6b58';
  g.lineWidth = 5;
  g.lineJoin = 'round';
  // traces fan out from the radio chip
  for (let i = 0; i < 13; i++) {
    const x = 150 + i * 17;
    g.beginPath();
    g.moveTo(x, 330);
    g.lineTo(x, 400 + (i % 4) * 16);
    g.lineTo(40 + i * 36, 470 + (i % 5) * 18);
    g.lineTo(40 + i * 36, 620);
    g.stroke();
  }
  // the antenna: a gold zigzag along the top edge
  g.strokeStyle = '#d9b25c';
  g.lineWidth = 9;
  g.beginPath();
  g.moveTo(60, 130);
  for (let i = 0; i < 8; i++) {
    g.lineTo(60 + i * 48, i % 2 ? 130 : 44);
    g.lineTo(60 + (i + 1) * 48, i % 2 ? 130 : 44);
  }
  g.stroke();
  g.fillStyle = '#d9b25c';
  for (let i = 0; i < 9; i++) g.fillRect(44 + i * 48, 590, 26, 34);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

const outVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const outFrag = /* glsl */ `
varying vec2 vUv; uniform sampler2D uMap; uniform float uOn;
void main(){
  vec4 c = texture2D(uMap, vUv);
  if (c.a < .002) discard;
  gl_FragColor = vec4(c.rgb / c.a, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb, c.a * uOn);
}`;

export const createDongle = (renderer, { onChange }) => {
  const scene = new Scene();
  const pm = new PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), 0.03);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.62;
  pm.dispose();
  const key = new DirectionalLight(0xfff2dd, 2.1);
  key.position.set(-3, 5, 5);
  const rim = new DirectionalLight(0xcfe3ff, 1);
  rim.position.set(4, -1, -3);
  scene.add(key, rim);
  const camera = new PerspectiveCamera(24, 1, 0.1, 60);

  const white = new MeshPhysicalMaterial({
    color: 0xeeece6,
    roughness: 0.46,
    clearcoat: 0.25,
    clearcoatRoughness: 0.5,
  });
  const inner = new MeshStandardMaterial({ color: 0xc9c6bd, roughness: 0.8, side: DoubleSide });
  const steel = new MeshStandardMaterial({ color: 0xc4c8cb, metalness: 1, roughness: 0.24 });
  const gold = new MeshStandardMaterial({ color: 0xe2b04a, metalness: 1, roughness: 0.22 });
  const dark = new MeshStandardMaterial({ color: 0x101214, roughness: 0.65 });
  const chip = new MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.42 });
  const wrap = new MeshPhysicalMaterial({ color: 0x2f7f8c, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  const red = new MeshStandardMaterial({ color: 0xb8352a, roughness: 0.5 });

  const add = (g, geo, mat, x = 0, y = 0, z = 0) => {
    const o = new Mesh(geo, mat);
    o.position.set(x, y, z);
    g.add(o);
    return o;
  };

  // cap with the jack
  const top = new Group();
  add(
    top,
    turned([
      [0, CAP],
      [R, CAP, 0.055],
      [R, 0.012, 0.01],
      [R - 0.03, 0, 0],
      [0, 0],
    ]),
    white,
  );
  add(
    top,
    turned([
      [0.13, 0.022],
      [0.23, 0.022, 0.008],
      [0.23, 0],
    ]),
    steel,
    0,
    CAP,
    0,
  );
  add(
    top,
    turned([
      [0.075, 0.11],
      [0.125, 0.11, 0.012],
      [0.125, 0],
    ]),
    gold,
    0,
    CAP,
    0,
  );
  add(
    top,
    new CylinderGeometry(0.076, 0.076, 0.1, 40, 1, true),
    new MeshStandardMaterial({ color: 0x9a7426, metalness: 1, roughness: 0.4, side: DoubleSide }),
    0,
    CAP + 0.058,
    0,
  );
  add(top, new CylinderGeometry(0.076, 0.076, 0.01, 40), dark, 0, CAP + 0.012, 0);

  // shell with the USB-C port
  const shell = new Group();
  const h = SHELL / 2;
  add(
    shell,
    turned([
      [R - 0.05, h],
      [R, h, 0.012],
      [R, -h, 0.012],
      [R - 0.05, -h],
    ]),
    white,
  );
  add(shell, new CylinderGeometry(R - 0.05, R - 0.05, SHELL, 72, 1, true), inner);
  add(shell, slab(0.4, 0.21, 0.075, 0.09, 0.008), white, 0, -0.42, 0.405);
  add(shell, slab(0.29, 0.115, 0.057, 0.012, 0.005), steel, 0, -0.42, 0.5);
  add(shell, slab(0.25, 0.077, 0.038, 0.003, 0.001), dark, 0, -0.42, 0.517);
  add(shell, new BoxGeometry(0.17, 0.018, 0.012), steel, 0, -0.42, 0.522);

  // battery out of a used vape
  const cell = new Group();
  add(
    cell,
    turned([
      [0, 0.44],
      [0.345, 0.44, 0.03],
      [0.345, -0.44, 0.03],
      [0, -0.44],
    ]),
    wrap,
  );
  add(cell, new CylinderGeometry(0.3, 0.3, 0.012, 56), steel, 0, 0.443, 0);
  add(cell, new CylinderGeometry(0.11, 0.12, 0.04, 40), steel, 0, 0.462, 0);
  add(cell, new CylinderGeometry(0.3, 0.3, 0.012, 56), steel, 0, -0.443, 0);
  const band = add(
    cell,
    new CylinderGeometry(0.3475, 0.3475, 0.05, 56, 1, true),
    new MeshStandardMaterial({ color: 0xf1ede2, roughness: 0.5 }),
    0,
    0.27,
    0,
  );
  band.renderOrder = 1;
  // its leads stretch as the parts move away from each other
  const leads = new Group();
  leads.position.y = -0.45;
  const lead = (x, mat) => {
    const pts = [
      [x, 0, 0.05],
      [x * 1.6, -0.3, 0.12],
      [x * 0.7, -0.68, 0.02],
      [x * 1.1, -1, 0.05],
    ].map((p) => new Vector3(...p));
    add(leads, new TubeGeometry(new CatmullRomCurve3(pts), 40, 0.016, 10), mat);
  };
  lead(-0.12, red);
  lead(0.12, dark);
  cell.add(leads);

  // the neckband's board
  const board = new Group();
  add(board, new BoxGeometry(0.66, 0.42, 0.035), new MeshStandardMaterial({ map: boardTexture(), roughness: 0.55 }));
  add(board, new BoxGeometry(0.2, 0.15, 0.04), chip, 0, 0.0, 0.035);
  add(board, new BoxGeometry(0.09, 0.07, 0.03), chip, 0.22, -0.05, 0.03);
  add(board, new BoxGeometry(0.05, 0.11, 0.03), steel, -0.22, -0.02, 0.03);
  for (let i = 0; i < 5; i++)
    add(board, new BoxGeometry(0.03, 0.018, 0.02), i % 2 ? gold : inner, -0.13 + i * 0.065, -0.115, 0.027);

  // base
  const base = new Group();
  add(
    base,
    turned([
      [0, 0],
      [R - 0.03, 0],
      [R, -0.012, 0.01],
      [R, -CAP, 0.055],
      [0, -CAP],
    ]),
    white,
  );
  add(base, new TorusGeometry(R - 0.12, 0.018, 12, 64).rotateX(Math.PI / 2), inner, 0, 0.005, 0);

  const body = new Group(); // spins about the long axis
  body.add(top, shell, cell, board, base);
  const tilt = new Group();
  tilt.add(body);
  scene.add(tilt);

  // names of the parts: where each one points
  const anchors = {
    jack: [top, new Vector3(0, CAP + 0.08, 0)],
    usb: [shell, new Vector3(0, -0.42, 0.52)],
    cell: [cell, new Vector3(0, 0, 0.34)],
    board: [board, new Vector3(0, 0, 0.05)],
  };

  const target = new WebGLRenderTarget(2, 2, {
    type: HalfFloatType,
    samples: 4,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
  });
  const outU = { uMap: { value: target.texture }, uOn: { value: 1 } };
  const out = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      vertexShader: outVert,
      fragmentShader: outFrag,
      uniforms: outU,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  out.frustumCulled = false;
  const outScene = new Scene();
  outScene.add(out);

  // drag to turn it over
  let spin = 0; // on its own
  let hand = 0; // by the visitor
  let home = null; // the angle that shows the USB-C port, taken when it starts to open
  let push = 0;
  let nod = 0;
  let grab = null;
  let stage = null;
  let tags = [];
  const down = (e) => {
    if (e.button) return;
    grab = [e.clientX, e.clientY];
    stage.setPointerCapture?.(e.pointerId);
    stage.classList.add('is-held');
  };
  const move = (e) => {
    if (!grab) return;
    push = (e.clientX - grab[0]) * 0.011;
    hand += push;
    nod = Math.max(-0.5, Math.min(0.5, nod + (e.clientY - grab[1]) * 0.004));
    grab = [e.clientX, e.clientY];
    onChange?.();
  };
  const up = () => {
    grab = null;
    stage?.classList.remove('is-held');
  };
  const bind = (el) => {
    stage = el.querySelector('[data-dongle-stage]');
    tags = [...el.querySelectorAll('[data-part]')];
    stage.addEventListener('pointerdown', down);
    stage.addEventListener('pointermove', move);
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
  };

  const old = new Color();
  const v = new Vector3();
  const X = new Vector3(1, 0, 0);
  const Y = new Vector3(0, 1, 0);
  const q = new Quaternion();
  let far = 9;
  let upright = false;
  let words = null;
  let arm = 0;

  const draw = (w, h) => {
    if (target.width !== w || target.height !== h) target.setSize(w, h);
    renderer.getClearColor(old);
    const oldA = renderer.getClearAlpha();
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.setClearColor(old, oldA);
  };

  // build every shader ahead of time, so its first appearance does not stop the page
  const ready = (async () => {
    target.setSize(64, 64);
    renderer.setRenderTarget(target);
    const parts = renderer.compileAsync(scene, camera);
    renderer.setRenderTarget(null);
    await Promise.all([parts, renderer.compileAsync(outScene, camera)]);
    outU.uOn.value = 0;
    draw(64, 64);
    renderer.render(outScene, camera);
    outU.uOn.value = 1;
  })();

  return {
    ready,
    render(el, dt, t, go, W, H, still) {
      if (!stage) bind(el);
      const r = stage.getBoundingClientRect();
      if (r.bottom < 0 || r.top > H || !r.width) return;
      const e = still ? 1 : smooth(0.1, 0.52, go) * (1 - smooth(0.86, 1, go));
      const flat = r.width > r.height * 1.1; // on a wide screen it lies down as it opens
      if (flat === upright) stage.classList.toggle('is-upright', (upright = !flat));

      if (!grab) {
        hand += push;
        spin += still ? 0 : dt * 0.16 * (1 - e);
        push *= Math.exp(-dt * 3.5);
        nod *= Math.exp(-dt * 1.2);
      }
      // apart: distances along its length
      const s = (a, b, from, to) => mix(a, b, smooth(from, to, e));
      top.position.y = s(h, 2.42, 0, 0.75);
      shell.position.y = s(0, 1.18, 0.12, 0.9);
      cell.position.y = s(0.24, -0.22, 0.2, 1);
      board.position.y = s(-0.46, -1.24, 0.25, 1);
      base.position.y = s(-h, -1.86, 0, 0.8);
      const gap = cell.position.y - 0.45 - (board.position.y + 0.19);
      leads.scale.y = Math.max(0.02, gap);
      body.position.y = s(0, -0.32, 0, 1);
      const turn = spin + hand - 0.35 + (still ? 0 : Math.min(go, 0.5) * 1.6);
      if (e < 0.01) home = null;
      else if (!home) home = { at: Math.round(turn / (Math.PI * 2)) * Math.PI * 2, hand };
      // open, it turns its port to the visitor; dragging still works from there
      body.rotation.y = home
        ? mix(turn, home.at + 0.18 + hand - home.hand + (still ? 0 : Math.sin(t * 0.5) * 0.14), smooth(0, 0.8, e))
        : turn;
      // lying down, its cap turns to the visitor, so the jack can be seen and not only its name
      top.quaternion.setFromAxisAngle(Y, -body.rotation.y);
      top.quaternion.multiply(q.setFromAxisAngle(X, flat ? 0.9 * smooth(0.35, 0.95, e) : 0));
      top.quaternion.multiply(q.setFromAxisAngle(Y, body.rotation.y));
      tilt.rotation.z = flat ? mix(-0.14, -Math.PI / 2 + 0.16, smooth(0.05, 0.95, e)) : mix(-0.14, -0.06, e);
      tilt.rotation.x = mix(0.34, flat ? 0.12 : 0.26, e) + nod;
      tilt.position.x = flat ? 0.62 * e + 0.5 * Math.sin(Math.PI * Math.min(1, e * 1.1)) : 0; // swings wide of the text on its way
      tilt.position.y = (still ? 0 : Math.sin(t * 0.9) * 0.025) + (flat ? (r.height < 520 ? 0.16 : 0.4) * e : 0); // clear of the text below

      const aspect = r.width / r.height;
      let tall = Math.max(3.5, mix(3.5, 7.4 / aspect, e));
      if (!flat) {
        // upright, it fills the room between the menu and the words, whatever the screen
        words ??= stage.querySelector('[data-dongle-text]');
        const from = 84;
        const room = Math.max(120, words.offsetTop - 18 - from);
        tall = (mix(2.7, 5.5, smooth(0, 0.7, e)) * r.height) / room;
        tilt.position.y += ((r.height / 2 - from - room / 2) / r.height) * tall;
        const reach = Math.round((r.height / tall) * 0.95);
        if (reach !== arm) stage.style.setProperty('--arm', `${(arm = reach)}px`);
      }
      far = tall / 2 / Math.tan((camera.fov * Math.PI) / 360);
      camera.aspect = aspect;
      camera.position.set(0, 0, far);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      scene.updateMatrixWorld();

      const dpr = Math.min(1.6, renderer.getPixelRatio() * 1.15);
      draw(Math.round(r.width * dpr), Math.round(r.height * dpr));
      renderer.setViewport(r.left, H - r.bottom, r.width, r.height);
      renderer.render(outScene, camera);
      renderer.setViewport(0, 0, W, H);

      const show = smooth(0.62, 0.95, e);
      for (const tag of tags) {
        const [part, p] = anchors[tag.dataset.part];
        v.copy(p);
        part.localToWorld(v);
        v.project(camera);
        tag.style.transform = `translate3d(${((v.x * 0.5 + 0.5) * r.width).toFixed(1)}px,${((0.5 - v.y * 0.5) * r.height).toFixed(1)}px,0)`;
        tag.style.opacity = show.toFixed(3);
      }
    },
    dispose() {
      target.dispose();
      env.dispose();
      if (!stage) return;
      stage.classList.remove('is-upright', 'is-held');
      stage.style.removeProperty('--arm');
      stage.removeEventListener('pointerdown', down);
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerup', up);
      stage.removeEventListener('pointercancel', up);
    },
  };
};
