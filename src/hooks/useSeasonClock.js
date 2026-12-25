import { useEffect } from 'react';
import { blend } from '@/content/seasons';
import { emit, store } from '@/lib';

// Smooths the scroll season and pours it into the theme colours.
// stack: the stills of the five seasons, when they stand in for the live field; they crossfade here.
export const useSeasonClock = (stack) => {
  useEffect(() => {
    const root = document.documentElement.style;
    const meta = document.querySelector('meta[name="theme-color"]');
    let raf;
    let last = performance.now();
    let key = '';
    let idx = -1;
    let shown = -1;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      store.season += (store.seasonTarget - store.season) * (store.reduced ? 1 : 1 - Math.exp(-dt * 4.5));
      if (Math.abs(store.seasonTarget - store.season) < 0.0005) store.season = store.seasonTarget;
      const s = store.season;
      const accent = blend('accent', s).join(' ');
      const tint = blend('tint', s).join(' ');
      if (accent + tint !== key) {
        key = accent + tint;
        root.setProperty('--accent', accent);
        root.setProperty('--tint', tint);
        meta?.setAttribute('content', `rgb(${tint.replaceAll(' ', ',')})`);
      }
      if (store.progress !== shown) {
        shown = store.progress;
        root.setProperty('--progress', shown.toFixed(4));
      }
      const i = Math.round(s);
      if (i !== idx) {
        idx = i;
        emit('season', i);
      }
      if (stack.current)
        [...stack.current.children].forEach(
          (el, j) => (el.style.opacity = String(Math.max(0, Math.min(1, s - j + 1)))),
        );
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stack]);
};
