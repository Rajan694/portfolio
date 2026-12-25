import { Fragment } from 'react';
import { Mist, OpenField } from '@/components/ui';
import { INTRO } from '@/content';

// what I do, read word by word as the page scrolls (data-read)
const Intro = () => (
  <>
    <Mist className="h-[220vh] motion-reduce:h-auto" aria-label="Introduction">
      <div className="sticky top-0 grid h-svh items-center px-edge py-[90px]">
        <p
          className="mx-auto max-w-[19em] text-[clamp(32px,5.1vw,84px)] leading-[1.06] font-[680] tracking-[-0.035em] text-ink"
          data-read
        >
          {INTRO.split(' ').map((w, i) => (
            <Fragment key={i}>
              <span>{w}</span>{' '}
            </Fragment>
          ))}
        </p>
      </div>
    </Mist>
    <OpenField />
  </>
);

export default Intro;
