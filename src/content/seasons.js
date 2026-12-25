// The five seasons the page walks through.
// accent and tint are RGB triples so the theme can blend between them while you scroll.
// The rest drives the 3D rice: how tall it stands, how it leans, how heavy the grain is, and its colours.
export const SEASONS = [
  {
    id: 'monsoon',
    name: 'Monsoon',
    accent: [46, 84, 96],
    tint: [232, 238, 237],
    rice: { height: 0.36, spread: 0.55, grain: 0, droop: 0.3 },
    root: [38, 62, 30],
    tip: [134, 178, 74],
    ear: [150, 170, 90],
    soil: [74, 70, 54],
    water: 1,
  },
  {
    id: 'green',
    name: 'Green',
    accent: [34, 98, 54],
    tint: [236, 243, 228],
    rice: { height: 0.66, spread: 0.7, grain: 0, droop: 0.55 },
    root: [24, 62, 22],
    tip: [138, 196, 62],
    ear: [160, 190, 90],
    soil: [48, 62, 26],
    water: 0.3,
  },
  {
    id: 'flowering',
    name: 'Flowering',
    accent: [88, 92, 30],
    tint: [244, 243, 224],
    rice: { height: 0.86, spread: 0.62, grain: 0.7, droop: 0.6 },
    root: [46, 74, 24],
    tip: [184, 200, 88],
    ear: [232, 222, 160],
    soil: [62, 66, 30],
    water: 0,
  },
  {
    id: 'ripe',
    name: 'Ripe',
    accent: [136, 88, 12],
    tint: [248, 239, 216],
    rice: { height: 0.88, spread: 0.72, grain: 1, droop: 0.95 },
    root: [112, 88, 28],
    tip: [226, 184, 78],
    ear: [236, 178, 62],
    soil: [98, 76, 34],
    water: 0,
  },
  {
    id: 'harvest',
    name: 'Harvest',
    accent: [150, 66, 22],
    tint: [248, 235, 216],
    rice: { height: 0.2, spread: 0.3, grain: 0, droop: 0.05 },
    root: [128, 96, 48],
    tip: [232, 196, 118],
    ear: [224, 180, 96],
    soil: [136, 102, 58],
    water: 0,
  },
];

// The painted distance: one view, repainted for each season. phone: a portrait crop.
export const plate = (i, phone) => `/images/plates/${SEASONS[i].id}${phone ? '-m' : ''}.webp`;

// The same view with the 3D rice already in it, for the first paint and for browsers without WebGL.
// 'opening' is the flooded field before the rice comes up, exactly as the live scene starts.
export const still = (id, phone) => `/images/field/${id}${phone ? '-m' : ''}.webp`;

export const blend = (key, s) => {
  const i = Math.max(0, Math.min(SEASONS.length - 1, Math.floor(s)));
  const j = Math.min(SEASONS.length - 1, i + 1);
  const t = s - i;
  const a = SEASONS[i][key];
  const b = SEASONS[j][key];
  return a.map((v, k) => Math.round(v + (b[k] - v) * t));
};
