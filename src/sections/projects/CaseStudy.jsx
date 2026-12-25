import { useEffect, useRef } from 'react';
import * as m from 'motion/react-m';
import { CloseSmallIcon } from '@/components/icons';
import { Drawer, TextLink } from '@/components/ui';
import { PROJECTS } from '@/content';
import { cn, lockScroll, SOFT } from '@/lib';
import StudyHeading from './StudyHeading';
import SystemStudy from './SystemStudy';

const Fact = ({ name, className, children }) => (
  <div>
    <dt className="mb-1 text-[15px] text-muted">{name}</dt>
    <dd className={cn('text-[15px] text-ink', className)}>{children}</dd>
  </div>
);

const Facts = ({ project: p }) => (
  <dl className="grid grid-cols-2 gap-x-7 gap-y-4 border-y border-[rgb(21_23_26/0.12)] py-5 max-sm:portrait:grid-cols-1">
    {p.study ? (
      <>
        <Fact name="Role">{p.study.role}</Fact>
        <Fact name="Platforms">{p.study.platforms}</Fact>
      </>
    ) : null}
    <Fact name="Stack">{p.stack.join(', ')}</Fact>
    <Fact name="Links" className="flex flex-wrap gap-4">
      {p.links.map((l) => (
        <TextLink key={l.href} href={l.href} away>
          {l.label} <span aria-hidden="true">↗</span>
        </TextLink>
      ))}
    </Fact>
  </dl>
);

const SHOT = 'rounded-[10px] shadow-[0_18px_50px_rgb(18_22_18/0.2)]';

const Shots = ({ project: p }) => (
  <div className={cn('my-7', p.shot2 && 'grid grid-cols-[minmax(0,3.2fr)_minmax(0,1fr)] items-end gap-3.5')}>
    <img className={SHOT} src={p.shot} alt={p.alt} loading="lazy" decoding="async" />
    {p.shot2 ? <img className={SHOT} src={p.shot2} alt={p.alt2} loading="lazy" decoding="async" /> : null}
  </div>
);

const ExtensionStudy = ({ project: p }) => (
  <>
    <StudyHeading>What it does</StudyHeading>
    <ul>
      {p.points.map((x) => (
        <li key={x}>{x}</li>
      ))}
    </ul>
    <StudyHeading>What nearly stopped me</StudyHeading>
    <p>{p.hard}</p>
  </>
);

// the bar stays at the top while the study scrolls, so close is always one tap away
const Bar = ({ kind, onClose }) => (
  <div className="sticky -top-4 z-2 -mx-(--pad) -mt-7 mb-5.5 flex items-center justify-between gap-4 bg-[linear-gradient(rgb(var(--tint))_78%,rgb(var(--tint)/0))] px-(--pad) pt-7 pb-3.5 text-accent">
    <p>{kind}</p>
    <button
      className="grid size-11 cursor-pointer place-items-center rounded-full border border-[rgb(21_23_26/0.18)] bg-white/60 text-ink transition-transform duration-400 ease-soft hover:rotate-90"
      type="button"
      onClick={onClose}
      aria-label="Close the case study"
    >
      <CloseSmallIcon className="size-4" />
    </button>
  </div>
);

const CaseStudy = ({ project: p, onClose, onNext }) => {
  const dialog = useRef();
  const body = useRef();
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (p && !d.open) {
      d.showModal();
      lockScroll(true);
    }
    if (p && body.current) body.current.scrollTop = 0;
  }, [p]);
  const close = () => {
    lockScroll(false);
    dialog.current?.close();
    onClose();
  };
  const next = PROJECTS[(PROJECTS.indexOf(p) + 1) % PROJECTS.length];
  return (
    <Drawer
      ref={dialog}
      className="w-[min(780px,100vw)] text-body backdrop:bg-[rgb(12_16_14/0.42)] backdrop:backdrop-blur-[6px]"
      aria-labelledby="sheet-title"
      onDismiss={close}
    >
      {p ? (
        <m.div
          key={p.id}
          className="h-full overflow-y-auto overscroll-contain bg-tint px-(--pad) pt-7 pb-12 shadow-[-30px_0_80px_rgb(12_16_14/0.3)] [--pad:clamp(22px,4vw,52px)]"
          initial={{ x: 80, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.6, ease: SOFT }}
          ref={body}
          data-lenis-prevent
        >
          <Bar kind={p.kind} onClose={close} />
          <h2
            id="sheet-title"
            className="text-[clamp(48px,6vw,84px)] leading-[0.95] font-bold tracking-[-0.02em] text-balance text-ink"
          >
            {p.name}
          </h2>
          <p className="mt-4 mb-7 max-w-[34em] text-[18px] text-ink">{p.study ? p.short : p.tag}</p>
          <Facts project={p} />
          <Shots project={p} />
          {p.study ? <SystemStudy study={p.study} /> : <ExtensionStudy project={p} />}
          <button
            className="mt-12 grid w-full cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-4.5 rounded-[12px] bg-ink p-6 text-left text-white transition-[background-color] duration-300 hover:bg-accent"
            type="button"
            onClick={() => onNext(next)}
          >
            <span>Next</span>
            <span>{next.name}</span>
            <span aria-hidden="true">→</span>
          </button>
        </m.div>
      ) : null}
    </Drawer>
  );
};

export default CaseStudy;
