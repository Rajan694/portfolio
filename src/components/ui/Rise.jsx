import { Fragment } from 'react';
import * as m from 'motion/react-m';
import { cn, SOFT } from '@/lib';

const WORD = { down: { y: '105%', rotate: 5 }, up: { y: '0%', rotate: 0 } };

// A section's heading, whose words grow up out of the ground one after another.
const Rise = ({ children, from = '10%', className, ...rest }) => (
  <h2
    className={cn(
      'text-[clamp(46px,8.6vw,148px)] leading-[0.94] font-[750] tracking-[-0.045em] text-balance text-ink',
      className,
    )}
    {...rest}
  >
    <m.span
      initial="down"
      whileInView="up"
      viewport={{ once: true, margin: `0px 0px -${from} 0px` }}
      transition={{ staggerChildren: 0.07 }}
    >
      {children.split(' ').map((w, i) => (
        <Fragment key={i}>
          <span className="-mx-[0.05em] -mt-[0.06em] -mb-[0.16em] inline-block overflow-hidden px-[0.05em] pt-[0.06em] pb-[0.16em] align-bottom">
            <m.span
              className="inline-block origin-[0_100%] noscript:transform-none!"
              variants={WORD}
              transition={{ duration: 1.1, ease: SOFT }}
            >
              {w}
            </m.span>
          </span>{' '}
        </Fragment>
      ))}
    </m.span>
  </h2>
);

export default Rise;
