import { useEffect } from 'react';
import { LazyMotion, MotionConfig } from 'motion/react';
import { loadScroll } from './nav';
import { store } from './store';
import { Backdrop } from './ui/Backdrop';
import { Nav, Stalk } from './ui/Shell';
import { About, Contact, Hero, Intro, Projects, Work } from './ui/Sections';

// Motion's animation engine arrives after first paint
const motionFeatures = () => import('./motion-features').then((r) => r.default);

export default function App() {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    store.reduced = mq.matches;
    const onMq = () => (store.reduced = mq.matches);
    mq.addEventListener?.('change', onMq);
    document.documentElement.classList.add('js');
    let alive = true;
    let stopCursor;
    loadScroll().then(({ startScroll }) => {
      if (!alive) return;
      startScroll();
      if (!store.reduced && window.matchMedia('(hover: hover) and (pointer: fine)').matches) import('./cursor').then(({ startCursor }) => alive && (stopCursor = startCursor()));
    });

    // the cursor (or a finger) is the wind over the field
    const p = store.pointer;
    const move = (e) => {
      if (p.active) {
        p.vx = e.clientX - p.x;
        p.vy = e.clientY - p.y;
      }
      p.x = e.clientX;
      p.y = e.clientY;
      p.active = true;
    };
    const leave = () => (p.active = false);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    window.addEventListener('blur', leave);
    return () => {
      alive = false;
      stopCursor?.();
      mq.removeEventListener?.('change', onMq);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', move);
      document.documentElement.removeEventListener('pointerleave', leave);
      window.removeEventListener('blur', leave);
    };
  }, []);

  return (
    <LazyMotion features={motionFeatures} strict>
      <MotionConfig reducedMotion="user">
        <a className="skip" href="#work">
          Skip to content
        </a>
        <Backdrop />
        <Nav />
        <main>
          <Hero />
          <Intro />
          <Work />
          <Projects />
          <About />
          <Contact />
        </main>
        <Stalk />
      </MotionConfig>
    </LazyMotion>
  );
}
