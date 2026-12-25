// A ring that trails the cursor and says what a thing does, and buttons that lean towards it.
import { gsap } from 'gsap';

// data-ring says what the ring looks like: '' hidden, 'on' a plain ring, 'link' a bigger and paler one,
// 'label' a small tag hanging under the pointer
const RING = 'group/ring pointer-events-none fixed top-0 left-0 z-70 [html:has(dialog[open])_&]:hidden';
const CIRCLE = [
  'absolute grid size-[38px] -translate-1/2 scale-40 place-items-center overflow-hidden rounded-full border-[1.5px] border-white/90 text-center text-[15px] leading-[1.05] font-[650] text-transparent opacity-0',
  '[transition:opacity_0.3s,translate_0.5s_var(--ease-soft),scale_0.5s_var(--ease-soft),width_0.5s_var(--ease-soft),height_0.5s_var(--ease-soft),background-color_0.3s,color_0.2s]',
  'group-data-[ring=on]/ring:scale-100 group-data-[ring=on]/ring:opacity-100',
  'group-data-[ring=link]/ring:scale-150 group-data-[ring=link]/ring:opacity-60',
  'group-data-[ring=label]/ring:h-9 group-data-[ring=label]/ring:w-[74px] group-data-[ring=label]/ring:translate-y-6 group-data-[ring=label]/ring:scale-100 group-data-[ring=label]/ring:border-transparent group-data-[ring=label]/ring:bg-tint group-data-[ring=label]/ring:pb-0.5 group-data-[ring=label]/ring:text-ink group-data-[ring=label]/ring:opacity-100',
].join(' ');

export const startCursor = () => {
  const ring = document.createElement('div');
  ring.className = RING;
  ring.dataset.ring = '';
  ring.setAttribute('aria-hidden', 'true');
  ring.innerHTML = `<span class="${CIRCLE}"></span>`;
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
    const next = !t ? 'on' : label ? 'label' : t.matches('input, textarea') ? '' : 'link';
    if (next + label !== state) {
      state = next + label;
      ring.dataset.ring = next;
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
      gsap.to(mag, {
        x: (e.clientX - (r.left - ox + r.width / 2)) * 0.28,
        y: (e.clientY - (r.top - oy + r.height / 2)) * 0.36,
        duration: 0.5,
        ease: 'power3',
        overwrite: 'auto',
      });
    }
  };
  const out = () => {
    ring.dataset.ring = '';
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
};
