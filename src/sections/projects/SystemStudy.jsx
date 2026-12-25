import { cn } from '@/lib';
import StudyHeading from './StudyHeading';

const Box = ({ name, text, active }) => (
  <div
    className={cn(
      'rounded-[10px] border bg-white/65 px-3.5 py-3',
      active ? 'border-accent shadow-[0_0_0_3px_rgb(var(--accent)/0.15)]' : 'border-[rgb(21_23_26/0.1)]',
    )}
  >
    <b className="block text-[14.5px] text-ink">{name}</b>
    <span>{text}</span>
  </div>
);

// points right between two boxes, and down when they are stacked on a phone
const Arrow = () => (
  <span
    className="relative h-px bg-accent after:absolute after:-top-[3px] after:right-0 after:border-[3.5px] after:border-r-0 after:border-l-[6px] after:border-transparent after:border-l-accent max-sm:portrait:ml-6 max-sm:portrait:h-4.5 max-sm:portrait:w-px max-sm:portrait:after:top-auto max-sm:portrait:after:-right-[3px] max-sm:portrait:after:bottom-0 max-sm:portrait:after:border-[3.5px] max-sm:portrait:after:border-t-[6px] max-sm:portrait:after:border-b-0 max-sm:portrait:after:border-transparent max-sm:portrait:after:border-t-accent"
    aria-hidden="true"
  />
);

const Flow = () => (
  <div
    className="mt-2 mb-3.5 grid grid-cols-[1fr_28px_1fr_28px_1fr] items-center gap-1.5 max-sm:portrait:grid-cols-1"
    role="img"
    aria-label="The apps call an Express API with PostgreSQL and Redis. It calls a Piped backend on phone A, then phone B, then the PC if both fail."
  >
    <Box name="Apps" text="Web · desktop · Android" />
    <Arrow />
    <Box name="Express 5 API" text="PostgreSQL · Redis" />
    <Arrow />
    <div className="grid gap-1.5">
      <Box name="Phone A" text="Active" active />
      <Box name="Phone B" text="Standby" />
      <Box name="PC" text="Last resort" />
    </div>
  </div>
);

// the longer study of Sonare: the problem, the parts, and how the backend stays up
const SystemStudy = ({ study }) => (
  <>
    <StudyHeading>The problem</StudyHeading>
    {study.problem.map((x, i) => (
      <p key={x} className={i ? 'mt-3' : undefined}>
        {x}
      </p>
    ))}
    <StudyHeading>What I built</StudyHeading>
    <div className="grid grid-cols-2 gap-3.5 max-sm:portrait:grid-cols-1">
      {study.built.map(([h, x]) => (
        <div key={h} className="rounded-[10px] bg-white/60 p-4.5">
          <h4 className="mb-1 text-[15px] font-[650] tracking-[-0.02em] text-balance text-ink">{h}</h4>
          <p className="text-[14.5px]">{x}</p>
        </div>
      ))}
    </div>
    <StudyHeading>How it stays up</StudyHeading>
    <Flow />
    <p>Piped runs on spare Android phones. If the active phone fails, the standby takes over, then the PC.</p>
  </>
);

export default SystemStudy;
