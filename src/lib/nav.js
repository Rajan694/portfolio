// Light wrappers so GSAP, ScrollTrigger and Lenis load after first paint, not with the page.
let mod;
export const loadScroll = () => (mod ||= import('./scroll'));
export const scrollToEl = (target, offset) => loadScroll().then((m) => m.scrollToEl(target, offset));
export const lockScroll = (on) => loadScroll().then((m) => m.lockScroll(on));

// the keyboard and screen readers follow the jump: the next Tab goes on from the heading of that section
export const arrive = (href) => {
  const heading = document.getElementById(document.querySelector(href)?.getAttribute('aria-labelledby'));
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
};

export const go = (e, href) => {
  e.preventDefault();
  scrollToEl(href);
  arrive(href);
  history.replaceState(null, '', href);
};
