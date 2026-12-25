import { cn } from '@/lib';

// Before and now, as two stalks of the right length, with the measured times beside them. ratio adds a sentence where the bars alone could mislead.
// Both rows share one grid, so a long value can't squeeze its own bar and spoil the comparison.
const Change = ({ from, to, was, now, ratio }) => {
  const most = Math.max(from, to);
  const rows = [
    { when: 'Before', size: from, value: was, bar: 'bg-accent/38' },
    { when: 'Now', size: to, value: now, bar: 'bg-accent' },
  ];
  return (
    <dd className="mt-4.5 grid max-w-[34rem] grid-cols-[3.4em_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-2 text-[17px] leading-[1.2] font-semibold text-ink">
      {rows.map(({ when, size, value, bar }) => (
        <span className="contents" key={when} aria-hidden={value ? undefined : true}>
          <span className="col-start-1">{when}</span>
          <i
            className={cn(
              'col-start-2 h-3 w-[calc(var(--size)*100%)] rounded-[2px_12px_12px_2px/2px_6px_6px_2px]',
              bar,
            )}
            style={{ '--size': size / most }}
          />
          {value ? <b className="col-start-3 font-[650]">{value}</b> : null}
        </span>
      ))}
      {ratio ? <span className="col-span-full leading-[1.4] font-medium text-body">{ratio}</span> : null}
    </dd>
  );
};

export default Change;
