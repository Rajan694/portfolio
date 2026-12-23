import { useEffect, useRef, useState } from 'react';
import { emit, store } from '../store';
import { SEASONS, blend, seasonImage } from '../seasons';

const PHONE_QUERY = '(max-width: 700px) and (orientation: portrait)';

function canRunGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/*
  The fixed painting behind the whole page.
  First paint is a plain <img> of the monsoon painting (it is the LCP element and needs no JavaScript).
  After load, the three.js painting and the living layer fade in over it.
  Without WebGL, the other paintings load as images and crossfade instead.
*/
export function Backdrop() {
  const paint = useRef();
  const life = useRef();
  const stack = useRef();
  const [live, setLive] = useState(false);
  const [fallback, setFallback] = useState(false);

  // the season clock: smooths the scroll season and pours it into the theme colours
  useEffect(() => {
    const root = document.documentElement.style;
    const meta = document.querySelector('meta[name="theme-color"]');
    let raf;
    let last = performance.now();
    let key = '';
    let idx = -1;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const k = store.reduced ? 1 : 1 - Math.exp(-dt * 3.2);
      store.season += (store.seasonTarget - store.season) * k;
      if (Math.abs(store.seasonTarget - store.season) < 0.0005) store.season = store.seasonTarget;
      const s = store.season;
      const accent = blend('accent', s);
      const tint = blend('tint', s);
      const next = accent.join(' ') + '|' + tint.join(' ');
      if (next !== key) {
        key = next;
        root.setProperty('--accent', accent.join(' '));
        root.setProperty('--tint', tint.join(' '));
        meta?.setAttribute('content', `rgb(${accent.join(',')})`);
      }
      root.setProperty('--progress', store.progress.toFixed(4));
      const i = Math.round(s);
      if (i !== idx) {
        idx = i;
        emit('season', i);
      }
      if (stack.current) {
        const layers = stack.current.children;
        for (let j = 0; j < layers.length; j++) layers[j].style.opacity = String(Math.max(0, Math.min(1, s - j)));
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // the live painting and the living layer arrive after the page has loaded
  useEffect(() => {
    const phone = window.matchMedia(PHONE_QUERY).matches;
    store.phone = phone;
    const saveData = navigator.connection?.saveData;
    let stops = [];
    let cancelled = false;
    const start = () => {
      if (cancelled) return;
      if (!canRunGL() || saveData) {
        setFallback(true);
        return;
      }
      import('../stage/paint').then(({ startPainting }) => {
        if (cancelled) return;
        stops.push(
          startPainting(paint.current, {
            phone,
            onReady: () => requestAnimationFrame(() => setLive(true)),
            onFail: () => setFallback(true),
          }),
        );
      });
      import('../stage/life').then(({ startLife }) => {
        if (!cancelled) stops.push(startLife(life.current, { phone }));
      });
    };
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 150));
    if (document.readyState === 'complete') idle(start);
    else window.addEventListener('load', () => idle(start), { once: true });

    // turning a phone sideways swaps the painting crop, so start again with the right one
    const mq = window.matchMedia(PHONE_QUERY);
    const swap = () => location.reload();
    mq.addEventListener?.('change', swap);
    return () => {
      cancelled = true;
      stops.forEach((stop) => stop());
      mq.removeEventListener?.('change', swap);
    };
  }, []);

  return (
    <div className={`backdrop${live ? ' is-live' : ''}`} aria-hidden="true">
      <picture>
        <source media={PHONE_QUERY} srcSet={seasonImage(0, true)} />
        <img className="backdrop__img" src={seasonImage(0)} alt="" width="1344" height="756" fetchPriority="high" decoding="async" />
      </picture>
      {fallback ? (
        <div className="backdrop__stack" ref={stack}>
          {SEASONS.slice(1).map((s, i) => (
            <picture key={s.id}>
              <source media={PHONE_QUERY} srcSet={seasonImage(i + 1, true)} />
              <img className="backdrop__img" src={seasonImage(i + 1)} alt="" width="1344" height="756" loading="lazy" decoding="async" />
            </picture>
          ))}
        </div>
      ) : null}
      <canvas className="backdrop__paint" ref={paint} />
      <canvas className="backdrop__life" ref={life} />
      <div className="backdrop__veil" />
    </div>
  );
}
