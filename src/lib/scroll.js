// Lenis smooth scroll, GSAP's ticker and ScrollTrigger, kept in step, plus the map of the page the 3D field reads:
// where the mist lies, where the seasons turn, and how far the camera has walked at any scroll position.
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { store } from './store';

gsap.registerPlugin(ScrollTrigger);

let lenis = null;
const STEP = 48; // one entry of the walking table every so many pixels
const OPEN = 7.4; // metres walked per screen of scroll through open field
const READING = 0.9; // and while there is text to read

export const layout = {
  vh: 1,
  max: 1,
  bands: [],
  turns: [],
  sky: null,
  rail: null,
  dongle: null,
  train: null,
  rain: 0,
  walk: new Float32Array(2),
};

const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (t) => ((t = clamp01(t)), t * t * (3 - 2 * t));

export const measure = () => {
  const vh = window.innerHeight;
  const y0 = window.scrollY;
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return { el, top: r.top + y0, bottom: r.bottom + y0, height: r.height };
  };

  // the projects hang along a line: the section is as tall as the line is long
  const rail = document.querySelector('[data-rail]');
  layout.rail = null;
  if (rail) {
    const track = rail.querySelector('[data-track]');
    const wide = window.matchMedia('(min-width: 901px)').matches && !store.reduced;
    rail.classList.toggle('is-rail', wide);
    if (wide) {
      const over = Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
      rail.style.height = `${Math.round(vh + over)}px`;
      layout.rail = { ...box(rail), over, track };
    } else {
      rail.style.height = '';
      track.style.transform = '';
    }
  }

  layout.vh = vh;
  layout.max = Math.max(1, document.documentElement.scrollHeight - vh);
  layout.bands = [...document.querySelectorAll('[data-mist]')].map((el) => ({
    ...box(el),
    low: el.dataset.mist === 'low' && !!layout.rail,
    thin: el.dataset.mist === 'thin',
  }));
  layout.turns = [...document.querySelectorAll('[data-turn]')].map((el) => {
    const b = box(el);
    return { at: (b.top + b.bottom) / 2 - vh / 2, half: Math.max(vh * 0.4, b.height * 0.42) };
  });
  const sky = document.querySelector('[data-sky]');
  layout.sky = sky ? box(sky) : null;
  layout.rain = box(document.querySelector('#top')).bottom - 60; // the first screen, with its rain button, has scrolled off here
  const dongle = document.querySelector('[data-dongle]');
  layout.dongle = dongle ? box(dongle) : null;
  const train = document.querySelector('[data-train]');
  layout.train = train ? box(train) : null;
  // the stalk's leaves sit where their sections start
  document.querySelectorAll('[data-to]').forEach((el) => {
    const to = document.querySelector(el.dataset.to);
    if (to) el.style.setProperty('--at', clamp01((to.getBoundingClientRect().top + y0) / layout.max).toFixed(4));
  });

  // add up the walk once, so any scroll position can look up its place in the field
  const n = Math.ceil(layout.max / STEP) + 2;
  const walk = new Float32Array(n);
  for (let i = 1; i < n; i++) {
    const y = i * STEP;
    let cover = 0;
    for (const b of layout.bands)
      cover += clamp01((Math.min(y + vh, b.bottom) - Math.max(y, b.top)) / vh) * (b.low ? 0.8 : 1);
    walk[i] = walk[i - 1] + ((OPEN + (READING - OPEN) * smooth(cover * 1.15)) * STEP) / vh;
  }
  layout.walk = walk;
};

export const walkAt = (y) => {
  const t = Math.max(0, y) / STEP;
  const i = Math.min(layout.walk.length - 2, Math.floor(t));
  return layout.walk[i] + (layout.walk[i + 1] - layout.walk[i]) * Math.min(1, t - i);
};

// 1 in the middle of an open stretch: the camera ducks into the crop there
export const dipAt = (y) => {
  let d = 0;
  for (const t of layout.turns) d = Math.max(d, 1 - Math.min(1, Math.abs(y - t.at) / (t.half * 1.25)));
  return smooth(d);
};

// 1 when the golden sky at the end is in view
export const skyAt = (y) => {
  if (!layout.sky) return 0;
  const { top, bottom } = layout.sky;
  return (
    smooth((y + layout.vh * 0.75 - top) / (layout.vh * 0.6)) *
    smooth((bottom - y - layout.vh * 0.1) / (layout.vh * 0.5))
  );
};

export const railAt = (y) => {
  const r = layout.rail;
  return r && r.over ? clamp01((y - r.top) / r.over) : 0;
};

let turnedAt = 0; // where the scroll last went on by more than a tremble of the finger

const onScroll = () => {
  const y = window.scrollY;
  store.progress = clamp01(y / layout.max);
  let s = 0;
  for (const t of layout.turns) s += smooth((y - t.at + t.half) / (2 * t.half));
  store.seasonTarget = s;
  store.speed = lenis ? lenis.velocity : 0;
  const { rail: r, train, vh } = layout;
  const root = document.documentElement.classList;
  // the corner takes over the sound button when the one on the first screen has gone
  root.toggle('past-hero', store.reduced ? y > layout.rain : y > vh * 0.3);
  root.toggle('past-first', y > vh * 1.1);
  // the projects and the skills run across the whole page, right through the place of the stalk
  const hanging = !!r && y > r.top - vh * 0.6 && y < r.bottom - vh * 0.6;
  const passing = !!train && y > train.top - vh * 0.8 && y < train.bottom - vh * 0.2;
  root.toggle('is-crossed', hanging || passing);
  if (Math.abs(y - turnedAt) > 8) {
    root.toggle('going-down', y > turnedAt && y > vh * 0.3);
    turnedAt = y;
  }
  if (r) r.track.style.transform = `translate3d(${(-railAt(y) * r.over).toFixed(2)}px,0,0)`;
};

// Returns a function that undoes all of it, so a hot update can start it again.
export const startScroll = () => {
  const undo = [];
  measure();
  if (!store.reduced) {
    const smoothed = new Lenis({ lerp: 0.09, wheelMultiplier: 0.95 });
    const raf = (t) => smoothed.raf(t * 1000);
    lenis = smoothed;
    lenis.on('scroll', ScrollTrigger.update);
    lenis.on('scroll', onScroll);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    undo.push(() => {
      gsap.ticker.remove(raf);
      smoothed.destroy();
      lenis = null;
    });
  } else {
    window.addEventListener('scroll', onScroll, { passive: true });
    undo.push(() => window.removeEventListener('scroll', onScroll));
  }
  ScrollTrigger.addEventListener('refreshInit', measure);
  const onRefresh = () => {
    measure();
    onScroll();
  };
  ScrollTrigger.addEventListener('refresh', onRefresh);
  let queued;
  const watch = new ResizeObserver(() => {
    clearTimeout(queued);
    queued = setTimeout(() => ScrollTrigger.refresh(), 60);
  });
  watch.observe(document.body);
  undo.push(() => {
    ScrollTrigger.removeEventListener('refreshInit', measure);
    ScrollTrigger.removeEventListener('refresh', onRefresh);
    clearTimeout(queued);
    watch.disconnect();
  });
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  onScroll();
  store.season = store.seasonTarget;
  const scenes = gsap.context(() => setupScenes(undo));
  undo.push(() => scenes.revert(), keepFocusInView());
  return () => undo.forEach((fn) => fn());
};

const setupScenes = (undo) => {
  // big numbers count up once, on the way in
  gsap.utils.toArray('[data-count]').forEach((el) => {
    if (store.reduced) return;
    const end = Number(el.dataset.count);
    const digits = el.querySelector('[data-digits]');
    const state = { v: 0 };
    ScrollTrigger.create({
      trigger: el,
      start: 'top 88%',
      once: true,
      onEnter: () =>
        gsap.to(state, {
          v: end,
          duration: 1.5,
          ease: 'power3.out',
          onUpdate: () => (digits.textContent = Math.round(state.v)),
        }),
    });
    undo.push(() => gsap.killTweensOf(state));
  });
  if (store.reduced) return;

  // the statement is read word by word
  gsap.utils.toArray('[data-read]').forEach((el) => {
    gsap.fromTo(
      el.querySelectorAll('span'),
      { opacity: 0.14 },
      {
        opacity: 1,
        ease: 'none',
        stagger: 0.5,
        duration: 1,
        scrollTrigger: { trigger: el.closest('section'), start: 'top 35%', end: 'bottom 105%', scrub: true },
      },
    );
  });

  // text under the opening name leaves before the camera walks through the letters
  const out = document.querySelector('[data-leave]');
  if (out) {
    gsap.utils.toArray('[data-leave]').forEach((el) =>
      gsap.fromTo(
        el,
        { autoAlpha: 1, y: 0 },
        {
          autoAlpha: 0,
          y: -40,
          ease: 'none',
          immediateRender: false,
          scrollTrigger: { trigger: '#top', start: 'top top', end: '+=38%', scrub: true },
        },
      ),
    );
  }

  // skills run past like a train; scrolling pushes them along
  gsap.utils.toArray('[data-marquee]').forEach((el) => {
    const row = el.firstElementChild;
    const dir = Number(el.dataset.marquee);
    let x = 0;
    let push = 0;
    const run = (_, ms) => {
      const w = row.scrollWidth / 2;
      if (!w || store.still) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      push += (Math.abs(store.speed || 0) - push) * 0.08;
      x = (((x + dir * (0.045 + push * 0.012) * Math.min(50, ms)) % w) + w) % w;
      row.style.transform = `translate3d(${(-x).toFixed(1)}px,0,0)`;
    };
    gsap.ticker.add(run);
    undo.push(() => gsap.ticker.remove(run));
  });
};

// tabbing to a project further along the line scrolls the page to it
const keepFocusInView = () => {
  const track = document.querySelector('[data-track]');
  const follow = (e) => {
    const r = layout.rail;
    if (!r || e.target.tabIndex < 0 || !e.target.matches(':focus-visible')) return;
    const item = e.target.closest('[data-hang], [data-panel]');
    if (item) window.scrollTo(0, r.top + Math.min(r.over, Math.max(0, item.offsetLeft - window.innerWidth * 0.2)));
  };
  track?.addEventListener('focusin', follow);
  return () => track?.removeEventListener('focusin', follow);
};

export const lockScroll = (on) => {
  if (!lenis) return;
  on ? lenis.stop() : lenis.start();
};

export const scrollToEl = (target, offset = 0) => {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;
  if (lenis) {
    // a longer way takes longer, so the field glides past instead of flashing by
    const screens = Math.abs(el.getBoundingClientRect().top + offset) / window.innerHeight;
    lenis.scrollTo(el, {
      offset,
      duration: Math.min(4.5, 1 + 0.65 * Math.sqrt(screens)),
      easing: (t) => 0.5 - Math.cos(Math.PI * t) / 2,
    });
  } else el.scrollIntoView({ behavior: 'auto' });
};

export { gsap, ScrollTrigger };
