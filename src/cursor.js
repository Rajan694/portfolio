// A ring that trails the cursor and says what a thing does, and buttons that lean towards it.
import { gsap } from 'gsap';

export function startCursor() {
  const ring = document.createElement('div');
  ring.className = 'cursor';
  ring.setAttribute('aria-hidden', 'true');
  ring.innerHTML = '<span></span>';
  document.body.append(ring);
  const text = ring.firstChild;
  const x = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' });
  const y = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
  let magnet = null;
  let state = '';

  const release = () => {
    if (magnet) gsap.to(magnet, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.45)' });
    magnet = null;
  };
  // what the cursor is over decides how the ring looks
  const read = (el) => {
    const t = el?.closest?.('a, button, input, textarea, [data-cursor]');
    const label = t?.dataset.cursor || '';
    const next = !t ? 'on' : label ? 'on has-label' : t.matches('input, textarea') ? '' : 'on is-link';
    if (next + label !== state) {
      state = next + label;
      ring.className = `cursor ${next}`;
      if (label) text.textContent = label;
    }
  };
  let last = null;
  let timer = 0;
  // the page can also move under a cursor that stays put
  const slide = () => {
    if (last && !timer)
      timer = setTimeout(() => {
        timer = 0;
        if (last) read(document.elementFromPoint(...last));
      }, 120);
  };
  const move = (e) => {
    if (e.pointerType === 'touch') return;
    x(e.clientX);
    y(e.clientY);
    last = [e.clientX, e.clientY];
    read(e.target);
    const mag = e.target.closest?.('[data-magnet]');
    if (mag !== magnet) release();
    if (mag) {
      magnet = mag;
      const r = mag.getBoundingClientRect();
      const ox = gsap.getProperty(mag, 'x');
      const oy = gsap.getProperty(mag, 'y');
      gsap.to(mag, { x: (e.clientX - (r.left - ox + r.width / 2)) * 0.28, y: (e.clientY - (r.top - oy + r.height / 2)) * 0.36, duration: 0.5, ease: 'power3', overwrite: 'auto' });
    }
  };
  const out = () => {
    ring.className = 'cursor';
    state = '';
    last = null;
    release();
  };
  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('scroll', slide, { passive: true });
  document.documentElement.addEventListener('pointerleave', out);
  return () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('scroll', slide);
    clearTimeout(timer);
    document.documentElement.removeEventListener('pointerleave', out);
    ring.remove();
  };
}
