// The camera. The five paintings were all painted from one level viewpoint, so the 3D rice can stand in
// the same field: this lens reproduces that viewpoint exactly.
// Lengths on the picture are measured in picture heights, lengths in the field in metres.
import { Matrix4, PerspectiveCamera } from 'three';

export const F = 1.207; // focal length of the painting (a 45 degree vertical view)
export const HORIZON = 0.49; // how far down the picture the horizon sits
export const RATIO = 16 / 9;
export const EYE = 1.6; // metres above the ground
export const PHONE_X = [0.27, 0.46]; // the slice of the painting's width kept in the phone copies
export const KEPT = 0.75; // the share of its height kept: the 3D ground covers everything below

export const createLens = (phone) => {
  const camera = new PerspectiveCamera();
  camera.matrixAutoUpdate = false;
  const proj = new Matrix4();
  const lens = {
    camera,
    phone,
    W: 1,
    H: 1,
    aspect: 1,
    view: 1, // how much of the picture's height the screen shows
    x: 0, // sideways step, metres
    h: EYE,
    turn: 0, // looking left or right, in picture heights
    look: 0.5, // the picture row at the middle of the screen
    resize(W, H) {
      lens.W = W;
      lens.H = H;
      lens.aspect = W / H;
      const wide = phone ? RATIO * PHONE_X[1] : RATIO;
      lens.view = Math.min(1, wide / lens.aspect) * 0.92; // a little spare picture on every side to look around in
    },
    update() {
      const { view, aspect } = lens;
      const near = 0.12;
      const far = 90;
      // a level camera whose window onto the picture slides, so upright things stay upright
      proj.set(
        (2 * F) / (aspect * view),
        0,
        (2 * lens.turn) / (aspect * view),
        0,
        0,
        (2 * F) / view,
        (-2 * (lens.look - HORIZON)) / view,
        0,
        0,
        0,
        -(far + near) / (far - near),
        (-2 * far * near) / (far - near),
        0,
        0,
        -1,
        0,
      );
      camera.projectionMatrix.copy(proj);
      camera.projectionMatrixInverse.copy(proj).invert();
      camera.matrix.makeTranslation(lens.x, lens.h, 0);
      camera.matrixWorld.copy(camera.matrix);
      camera.matrixWorldInverse.copy(camera.matrix).invert();
    },
    // where a CSS pixel looks, at a given distance: [x, y] in metres
    at(px, py, dist) {
      const { view, aspect, W, H } = lens;
      const qx = (px / W - 0.5) * aspect * view + lens.turn;
      const row = lens.look + (py / H - 0.5) * view;
      return [lens.x + (qx * dist) / F, lens.h - ((row - HORIZON) * dist) / F];
    },
    // the distance at which a CSS row meets the ground
    ground(py) {
      const row = lens.look + (py / lens.H - 0.5) * lens.view;
      return row > HORIZON + 0.01 ? (lens.h * F) / (row - HORIZON) : Infinity;
    },
  };
  return lens;
};
