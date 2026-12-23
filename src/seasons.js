// The five seasons the page walks through, one per section.
// accent and tint are RGB triples so the theme can blend between them while you scroll.
export const SEASONS = [
  { id: 'monsoon', name: 'Monsoon', caption: 'Rain on the paddies. Move your cursor, the rice bends.', accent: [62, 92, 102], tint: [236, 240, 238] },
  { id: 'green', name: 'Green', caption: 'Birds over the shoots', accent: [47, 107, 63], tint: [238, 243, 231] },
  { id: 'flowering', name: 'Flowering', caption: 'Butterflies in the grain', accent: [95, 99, 38], tint: [243, 242, 225] },
  { id: 'ripe', name: 'Ripe', caption: 'Leaves fall from the old tree', accent: [138, 97, 22], tint: [246, 239, 220] },
  { id: 'harvest', name: 'Harvest', caption: 'Kites over the cut field', accent: [154, 74, 28], tint: [245, 234, 218] },
];

// phone: the portrait crop; hd: the 2560px copy for wide or high-density screens
export const treeMask = (i) => `/images/season/${SEASONS[i].id}-tree.png`;
export const seasonImage = (i, phone, hd) => `/images/season/${SEASONS[i].id}${phone ? '-m' : hd ? '-2560' : ''}.webp`;

// The phone images are a crop of the full painting: x from 150 to 770 of 1344 px.
export const PHONE_CROP = [150 / 1344, 620 / 1344];

// object-position of the painting on screen; the shader, the CSS poster and the life layer all use it
export const POSITION = { desk: [0.5, 0.6], phone: [0.35, 0.5] };
export const ZOOM = 1.06;

// Where the whole 1344x756 painting sits on a W x H screen, matching the shader's cover-fit, zoom,
// phone crop and parallax (par is the shader's uPar). Returns CSS pixels.
export function paintingRect(W, H, phone, par = { x: 0, y: 0 }) {
  const aspect = phone ? 620 / 756 : 1344 / 756;
  const crop = phone ? PHONE_CROP : [0, 1];
  const pos = phone ? POSITION.phone : POSITION.desk;
  const va = W / H;
  const cx = va > aspect ? 1 : va / aspect;
  const cy = va > aspect ? aspect / va : 1;
  const vx = cx / ZOOM;
  const vy = cy / ZOOM;
  const sx = pos[0] * (1 - cx) + (cx - vx) * 0.5 + par.x * (cx - vx) * 0.5;
  const sy = pos[1] * (1 - cy) + (cy - vy) * 0.5 + par.y * (cy - vy) * 0.5;
  return { x: ((-crop[0] / crop[1] - sx) / vx) * W, y: (-sy / vy) * H, w: W / crop[1] / vx, h: H / vy };
}

export function blend(key, s) {
  const i = Math.max(0, Math.min(SEASONS.length - 1, Math.floor(s)));
  const j = Math.min(SEASONS.length - 1, i + 1);
  const t = s - i;
  const a = SEASONS[i][key];
  const b = SEASONS[j][key];
  return a.map((v, k) => Math.round(v + (b[k] - v) * t));
}
