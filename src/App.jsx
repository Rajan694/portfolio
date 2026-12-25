import { LazyMotion, MotionConfig } from 'motion/react';
import { Backdrop, Nav, Stalk } from '@/components/layout';
import { usePageMotion, usePointerWind } from '@/hooks';
import { About, Contact, Hero, Intro, Projects, Work } from '@/sections';

// Motion's animation engine arrives after first paint
const motionFeatures = () => import('@/lib/motionFeatures').then((r) => r.default);

const App = () => {
  usePageMotion();
  usePointerWind();

  return (
    <LazyMotion features={motionFeatures} strict>
      <MotionConfig reducedMotion="user">
        <a
          className="fixed -top-[60px] left-4 z-60 rounded-full bg-ink px-4 py-2.5 text-white underline focus:top-4"
          href="#work"
        >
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
};

export default App;
