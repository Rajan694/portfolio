import { Reveal } from '@/components/ui';
import Change from './Change';

// one result: a big number that counts up on the way in (data-count)
const Result = ({ result: x }) => (
  <Reveal className="pb-[7vh] max-lg:pb-[5vh]">
    <dt
      className="text-[clamp(96px,17.5vw,300px)] leading-[0.84] font-[780] tracking-[-0.04em] text-accent tabular-nums max-lg:text-[34vw]"
      data-count={x.n}
    >
      {x.about ? (
        <span className="mb-[0.35em] block text-[clamp(20px,2vw,30px)] leading-none tracking-[-0.01em]">about</span>
      ) : null}
      {/* a big digit has air on its left; without it, it stands right above its label */}
      <span className="-ml-[0.045em]" data-digits>
        {x.n}
      </span>
      {x.unit}
    </dt>
    <dd className="mt-3.5 text-[clamp(20px,2vw,30px)] leading-[1.2] font-semibold text-ink">{x.label}</dd>
    {x.to ? <Change {...x} /> : null}
  </Reveal>
);

const Role = ({ role }) => (
  <article className="mt-[16vh] grid grid-cols-split gap-x-split gap-y-6 max-lg:mt-[11vh] max-lg:grid-cols-1">
    <div className="sticky top-[20vh] grid max-w-[25em] gap-2.5 self-start text-[19px] max-lg:static max-lg:mb-5">
      <h3 className="text-[clamp(28px,2.7vw,42px)] leading-[1.05] font-bold tracking-[-0.02em] text-balance text-ink">
        {role.title}
      </h3>
      <p className="font-[650] text-accent">{role.when}</p>
      <p>{role.text}</p>
      <p className="mt-1.5 border-t-[1.5px] border-accent/35 pt-3.5">{role.hard}</p>
    </div>
    <dl>
      {role.nums.map((x) => (
        <Result key={x.label} result={x} />
      ))}
    </dl>
  </article>
);

export default Role;
