import { useEffect, useRef, useState } from 'react';
import { emit, store } from '../store';
import { SEASONS, blend, still } from '../seasons';

const PHONE_QUERY = '(max-width: 700px) and (orientation: portrait)';

function canRunGL() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

/*
  The fixed field behind the whole page.
  First paint is a plain <img> of the flooded field (no JavaScript needed). After load, the live field fades
  in over it and the rice comes up. Without WebGL, stills of the five seasons crossfade instead,
  and the mist under the text is plain CSS.
*/
export function Backdrop() {
  const canvas = useRef();
  const stack = useRef();
  const [fallback, setFallback] = useState(false);
  const [phone, setPhone] = useState(null); // which crop of the painting this screen needs; not known before the page runs

  // the season clock: smooths the scroll season and pours it into the theme colours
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
      if (stack.current) [...stack.current.children].forEach((el, j) => (el.style.opacity = String(Math.max(0, Math.min(1, s - j + 1)))));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia(PHONE_QUERY);
    const turn = () => {
      store.phone = mq.matches;
      setPhone(mq.matches);
    };
    turn();
    mq.addEventListener?.('change', turn);
    return () => mq.removeEventListener?.('change', turn);
  }, []);

  // turning a phone sideways swaps the crop, so the field starts again on a new canvas.
  // The page itself stays, with everything typed into the form.
  useEffect(() => {
    if (phone === null) return;
    const html = document.documentElement;
    let stop;
    let cancelled = false;
    const fail = () => {
      html.classList.remove('gl');
      html.classList.add('no-gl');
      setFallback(true);
    };
    const start = async () => {
      if (cancelled) return;
      if (!canRunGL() || navigator.connection?.saveData) return fail();
      try {
        const { startWorld } = await import('../stage/world');
        if (!cancelled) stop = startWorld(canvas.current, { phone, onReady: () => html.classList.add('gl'), onFail: fail });
      } catch {
        fail();
      }
    };
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 150));
    if (document.readyState === 'complete') idle(start);
    else window.addEventListener('load', () => idle(start), { once: true });
    return () => {
      cancelled = true;
      html.classList.remove('gl'); // the still picture and the plain letters stand in until the new field is ready
      stop?.();
    };
  }, [phone]);

  const picture = (id, lazy) => (
    <picture key={id}>
      <source media={PHONE_QUERY} srcSet={still(id, true)} />
      <img className="backdrop__img" src={still(id)} alt="" width="1920" height="1080" decoding="async" {...(lazy ? { loading: 'lazy' } : { fetchPriority: 'high' })} />
    </picture>
  );

  return (
    <div className="backdrop" aria-hidden="true">
      {picture('opening')}
      {fallback ? (
        <div className="backdrop__stack" ref={stack}>
          {SEASONS.map((s) => picture(s.id, true))}
        </div>
      ) : null}
      <canvas key={phone ? 'phone' : 'wide'} className="backdrop__gl" ref={canvas} />
    </div>
  );
}
