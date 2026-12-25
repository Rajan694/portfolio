import { Fragment } from 'react';
import { Button } from '@/components/ui';
import { HERO } from '@/content';
import { go } from '@/lib';
import RainButton from './RainButton';

// The name is plain text until the live field is ready. Then the letters standing in the field
// (stage/title.js, which measures these) take over, and the text turns transparent once they are fully there.
const Name = () => (
  <h1
    id="hero-title"
    className="absolute inset-x-0 top-[66svh] -translate-y-[86%] text-center text-[min(14vw,54vh)] leading-none font-[780] tracking-[-0.045em] text-balance whitespace-nowrap text-[#fdfcf6] uppercase gl:text-transparent gl:transition-[color] gl:delay-600 gl:duration-500 portrait:top-[64svh] portrait:right-auto portrait:left-1/2 portrait:-translate-x-1/2 portrait:text-left portrait:text-[25.4vw] portrait:leading-[0.88]"
    data-gl-title
    aria-label={HERO.name}
  >
    {HERO.name.split(' ').map((w, i) => (
      <Fragment key={w}>
        {i ? ' ' : ''}
        <span className="portrait:block" data-word>
          {w}
        </span>
      </Fragment>
    ))}
  </h1>
);

const Hero = () => (
  <section className="h-[205vh] motion-reduce:h-[130vh]" id="top" aria-labelledby="hero-title">
    <div className="sticky top-0 h-svh" data-stick>
      <Name />
      <div
        className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-8 px-gutter pb-[34px] max-lg:portrait:flex-col max-lg:portrait:items-start max-lg:portrait:gap-4.5 max-sm:portrait:pb-7 short:landscape:gap-5 short:landscape:pb-4"
        data-leave
      >
        <p className="max-w-[17em] text-[clamp(20px,1.9vw,34px)] leading-[1.2] font-semibold text-white text-shadow-[0_1px_14px_rgb(10_26_18/0.55),0_0_2px_rgb(10_26_18/0.4)] short:landscape:text-[17px]">
          {HERO.line}
        </p>
        {/* on a phone, contact and rain sit side by side below the first button */}
        <div
          className="flex flex-none gap-2.5 max-sm:portrait:grid max-sm:portrait:grid-cols-[auto_auto]"
          data-hero-cta
        >
          <Button
            size="hero"
            className="max-sm:portrait:col-span-full max-sm:portrait:justify-self-start"
            href="#projects"
            onClick={(e) => go(e, '#projects')}
          >
            See my projects
          </Button>
          <Button variant="light" size="hero" href="#contact" onClick={(e) => go(e, '#contact')}>
            Get in touch
          </Button>
          <RainButton />
        </div>
      </div>
    </div>
  </section>
);

export default Hero;
