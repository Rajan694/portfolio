// Lenis smooth scroll, GSAP's ticker and ScrollTrigger, kept in step.
// Scroll position becomes the season: each section turns the season as its open stretch of painting passes the middle of the screen.
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { store } from './store';

gsap.registerPlugin(ScrollTrigger);

let lenis = null;
let turns = []; // [scrollY where the turn is centred, half width]

const smooth = (t) => t * t * (3 - 2 * t);

export function measure() {
  const vh = window.innerHeight;
  turns = [];
  document.querySelectorAll('[data-season]').forEach((el) => {
    if (el.dataset.season === '0') return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    turns.push([top - vh * 0.45, vh * 0.42]);
  });
}

function seasonFor(y) {
  let s = 0;
  for (const [c, w] of turns) s += smooth(Math.min(1, Math.max(0, (y - c + w) / (2 * w))));
  return s;
}

function onScroll() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  store.progress = max > 0 ? y / max : 0;
  store.seasonTarget = seasonFor(y);
}

export function startScroll() {
  measure();
  if (!store.reduced) {
    lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.95, anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    lenis.on('scroll', onScroll);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  } else {
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  const refresh = () => {
    measure();
    onScroll();
  };
  ScrollTrigger.addEventListener('refresh', refresh);
  new ResizeObserver(() => ScrollTrigger.refresh()).observe(document.body);
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  onScroll();
  store.season = store.seasonTarget;
  setupScenes();
}

// small scroll-linked touches: captions on the painting drift slower than the page
function setupScenes() {
  if (store.reduced) return;
  gsap.utils.toArray('.window__words').forEach((el) => {
    gsap.fromTo(
      el,
      { yPercent: 40 },
      { yPercent: -40, ease: 'none', scrollTrigger: { trigger: el.closest('.window'), start: 'top bottom', end: 'bottom top', scrub: true } },
    );
  });
}

export function lockScroll(on) {
  if (!lenis) return;
  on ? lenis.stop() : lenis.start();
}

export function scrollToEl(target, offset = 0) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset, duration: 1.8, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else el.scrollIntoView({ behavior: store.reduced ? 'auto' : 'smooth' });
}

export { gsap, ScrollTrigger };
