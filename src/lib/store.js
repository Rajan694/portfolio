// One small mutable store shared by the page, the painting and the living layer.
// It never triggers React renders; the animation loops read it every frame.
export const store = {
  seasonTarget: 0, // where the season should be for this scroll position, 0 = monsoon … 4 = harvest
  season: 0, // smoothed season
  progress: 0, // 0..1 through the whole page
  pointer: { x: -1, y: -1, vx: 0, vy: 0, active: false }, // CSS pixels
  reduced: false, // the visitor asked for less motion
  still: false, // the visitor paused the animation
  sound: false, // the visitor turned the sound on
  phone: false,
  listeners: new Set(),
};

export const emit = (type, payload) => store.listeners.forEach((fn) => fn(type, payload));
export const listen = (fn) => {
  store.listeners.add(fn);
  return () => store.listeners.delete(fn);
};

// the sound engine loads on the first press, so nobody pays for it unasked
export const toggleSound = () => {
  store.sound = !store.sound;
  emit('sound', store.sound);
  import('./sound').then(({ setSound }) => setSound(store.sound));
};

export const setStill = (v) => {
  store.still = v;
  try {
    localStorage.setItem('still', v ? '1' : '0');
  } catch {
    // storage is blocked: the choice lasts until the page is closed
  }
  emit('still', v);
};
export const wasStill = () => {
  try {
    return localStorage.getItem('still') === '1';
  } catch {
    return false;
  }
};

// moving things stop when either is true
export const calm = () => store.reduced || store.still;
