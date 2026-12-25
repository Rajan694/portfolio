import { useRef, useState } from 'react';
import { BarsIcon } from '@/components/icons';
import { PAGES } from '@/content';
import { arrive, lockScroll, store } from '@/lib';
import CornerButton from './CornerButton';
import Menu from './Menu';
import MotionButton from './MotionButton';
import SoundButton from './SoundButton';

/* The pause button and the three bars in the corner, and the sidebar they open.
   The sound switch joins them once the first screen, with its own rain button, has gone.
   On a small screen they would lie on the text, so they leave on the way down and are back on the way up. */
const Nav = () => {
  const side = useRef();
  const timer = useRef();
  const [open, setOpen] = useState(false);
  const [here, setHere] = useState('#top');

  const show = () => {
    const d = side.current;
    clearTimeout(timer.current);
    const passed = PAGES.filter(
      ([id]) => document.querySelector(id).getBoundingClientRect().top <= window.innerHeight / 2,
    );
    setHere(passed.at(-1)?.[0] || '#top');
    if (!d.open) d.showModal();
    lockScroll(true);
    void d.offsetWidth; // lay it out closed first, so it slides in from there
    setOpen(true);
  };
  const hide = (href) => {
    setOpen(false);
    lockScroll(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () => {
        side.current?.close(); // this gives the focus back to the three bars
        if (href) arrive(href);
      },
      store.reduced ? 0 : 420,
    );
  };
  const onClose = () => {
    setOpen(false);
    lockScroll(false);
  };

  return (
    <header className="fixed top-(--gap) right-(--gap) z-20 flex gap-2 transition-transform duration-400 ease-soft [--gap:clamp(12px,2.4vw,32px)] [--logo:clamp(46px,3.5vw,54px)] motion-reduce:transition-none max-lg:going-down:not-has-focus-visible:-translate-y-[calc(100%+var(--gap)*2)]">
      <SoundButton />
      <MotionButton />
      <CornerButton onClick={show} aria-label="Menu" aria-haspopup="dialog" data-magnet>
        <BarsIcon />
      </CornerButton>
      <Menu ref={side} open={open} here={here} onHide={hide} onClose={onClose} />
    </header>
  );
};

export default Nav;
