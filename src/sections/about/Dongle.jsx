import { cn } from '@/lib';

// --line is how far a part's name stands from the part. The names stand above it,
// but the jack's hangs below, because the corner buttons are above it.
const PARTS = {
  jack: {
    item: '[--line:14vh] short:landscape:[--line:6vh] tall:not-upright:[--line:17vh] tall:not-upright:before:top-0 tall:not-upright:before:bottom-auto',
    name: '-translate-x-1/2 tall:not-upright:top-[calc(var(--line)+5px)] tall:not-upright:bottom-auto tall:not-upright:-translate-x-[74%]',
  },
  usb: { item: '[--line:23vh] short:landscape:[--line:13vh]', name: '-translate-x-1/2' },
  cell: { item: '[--line:14vh]', name: '-translate-x-[64%]' },
  board: { item: '[--line:23vh]', name: '-translate-x-1/2' },
};

// On a tall screen the model stands upright (upright:), so the names sit beside it, left and right in turn.
// --arm, from stage/dongle3d.js, is how far they have to reach to clear it.
const Part = ({ id, label, left }) => (
  <li
    className={cn(
      'pointer-events-none absolute top-0 left-0 opacity-0 [--reach:min(var(--arm,70px),50vw_-_112px)] upright:[--line:1.5px]',
      'before:absolute before:bottom-0 before:left-0 before:h-(--line) before:w-[1.5px] before:bg-ink upright:before:w-(--reach)',
      'after:absolute after:-top-[3px] after:-left-[3px] after:size-[7px] after:rounded-full after:bg-ink',
      left && 'upright:before:left-[calc(var(--reach)*-1)]',
      PARTS[id].item,
    )}
    data-part={id}
  >
    <span
      className={cn(
        'absolute bottom-[calc(var(--line)+4px)] left-0 text-[19px] leading-[1.15] font-[650] whitespace-nowrap text-ink short:landscape:text-[15px]',
        'upright:top-0 upright:bottom-auto upright:w-[5.6em] upright:translate-x-0 upright:-translate-y-1/2 upright:text-[16px] upright:whitespace-normal',
        left
          ? 'upright:right-[calc(var(--reach)+6px)] upright:left-auto upright:text-right'
          : 'upright:left-[calc(var(--reach)+6px)]',
        PARTS[id].name,
      )}
    >
      {label}
    </span>
  </li>
);

// The homemade dongle. It comes apart as the page scrolls and turns when it is dragged; without WebGL it is a picture.
const Dongle = ({ dongle: d }) => (
  <div
    className="mt-[6vh] h-[340vh] motion-safe:max-sm:portrait:h-[300vh] motion-reduce:h-auto no-gl:h-auto"
    data-dongle
  >
    <div
      className="sticky top-0 h-svh cursor-grab touch-pan-y overflow-hidden select-none no-gl:relative [&.is-held]:cursor-grabbing"
      data-dongle-stage
    >
      <img
        className="absolute top-[46%] left-1/2 w-[min(620px,84vw)] -translate-1/2 rounded-[14px] gl:opacity-0 no-gl:landscape:right-gutter no-gl:landscape:left-auto no-gl:landscape:w-[min(620px,52vw)] no-gl:landscape:translate-x-0"
        src={d.img}
        alt="Illustration of the homemade Bluetooth audio dongle with a 3.5 mm jack"
        width="900"
        height="654"
        loading="lazy"
        decoding="async"
        draggable="false"
      />
      <ul className="no-gl:hidden" aria-label="What it is made of">
        {d.parts.map(([id, label], i) => (
          <Part key={id} id={id} label={label} left={i % 2 === 1} />
        ))}
      </ul>
      {/* on a phone on its side, the words go under the raised end */}
      <div
        className="pointer-events-none absolute inset-x-gutter bottom-[7vh] grid max-w-[27em] gap-2 short:landscape:right-5 short:landscape:bottom-[4vh] short:landscape:left-[59vw] short:landscape:gap-[5px]"
        data-dongle-text
      >
        <h3 className="text-[clamp(28px,3vw,46px)] leading-[1.02] font-bold tracking-[-0.02em] text-balance text-ink short:landscape:text-[22px]">
          {d.title}
        </h3>
        <p className="short:landscape:text-[15px]">{d.text}</p>
        <p className="text-[15px] text-muted">Illustration</p>
      </div>
    </div>
  </div>
);

export default Dongle;
