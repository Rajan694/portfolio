// Light wrappers so GSAP, ScrollTrigger and Lenis load after first paint, not with the page.
let mod;
export const loadScroll = () => (mod ||= import('./scroll'));
export const scrollToEl = (target, offset) => loadScroll().then((m) => m.scrollToEl(target, offset));
export const lockScroll = (on) => loadScroll().then((m) => m.lockScroll(on));
