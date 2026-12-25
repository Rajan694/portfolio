import { cn } from '@/lib';

const Skills = ({ items, className, ...rest }) => (
  <ul className={cn('flex motion-reduce:flex-wrap', className)} {...rest}>
    {items.map((s) => (
      <li
        key={s}
        className="pr-[0.62em] text-[clamp(30px,4.6vw,76px)] leading-[1.12] font-bold tracking-[-0.035em] whitespace-nowrap text-ink even:text-accent"
      >
        {s}
      </li>
    ))}
  </ul>
);

// The list twice in a row, so it can run past without an end. With less motion it stands still, once.
const Marquee = ({ items, dir }) => (
  <div className="overflow-hidden" data-marquee={dir}>
    <div className="flex w-max will-change-transform motion-reduce:w-auto motion-reduce:px-edge">
      <Skills items={items} />
      <Skills items={items} className="motion-reduce:hidden" aria-hidden="true" />
    </div>
  </div>
);

export default Marquee;
