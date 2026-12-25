import { StalkEar, StalkLeaf, StalkStem } from '@/components/icons';
import { NAV } from '@/content';
import { cn, go } from '@/lib';

const Ear = () => (
  <span
    className="absolute bottom-[calc(var(--progress)*100%)] left-3 size-11 origin-[18%_100%] scale-[calc(0.25+var(--progress)*0.75)] rotate-[calc(var(--progress)*22deg)]"
    aria-hidden="true"
  >
    <StalkEar />
  </span>
);

// right: the leaf grows on the right side of the stalk. scroll.js moves --at to where the section really starts
const Leaf = ({ href, label, at, right }) => (
  <a
    className={cn(
      'group/leaf absolute bottom-[calc(var(--at)*100%)] -mb-1 flex h-6 items-center no-underline',
      right ? 'left-1/2' : 'right-1/2',
    )}
    href={href}
    data-to={href}
    onClick={(e) => go(e, href)}
    style={{ '--at': at }}
  >
    <StalkLeaf
      className={cn(
        'h-[13px] w-6 transition-transform duration-500 ease-soft',
        right
          ? 'origin-[50%_80%] -scale-x-100'
          : 'origin-[100%_80%] group-hover/leaf:scale-125 group-hover/leaf:rotate-8',
      )}
    />
    <span
      className={cn(
        'pointer-events-none absolute translate-x-2 rounded-full bg-tint px-3 pt-[3px] pb-[5px] text-[15px] leading-[1.55] font-semibold text-ink opacity-0 [transition:opacity_0.3s,translate_0.5s_var(--ease-soft)] group-[:is(:hover,:focus-visible)]/leaf:translate-x-0 group-[:is(:hover,:focus-visible)]/leaf:opacity-100',
        right ? 'right-[58px]' : 'right-[34px]',
      )}
    >
      {label}
    </span>
  </a>
);

/* The scroll bar of this field: a rice stalk that grows as you walk, one leaf for every section.
   It waits for the first screen to pass, and leaves while the skills and the projects go by. */
const Stalk = () => (
  <nav
    className="invisible fixed top-1/2 right-3.5 z-15 h-[min(46vh,420px)] w-10 -translate-y-1/2 opacity-0 transition-[opacity,visibility] duration-400 past-first:visible past-first:opacity-100 crossed:invisible crossed:opacity-0 max-xl:hidden"
    data-stalk
    aria-label="Progress through the page"
  >
    <StalkStem className="absolute inset-0 size-full overflow-visible" />
    <Ear />
    {NAV.map(([href, label], i) => (
      <Leaf key={href} href={href} label={label} at={0.2 + i * 0.22} right={i % 2 === 1} />
    ))}
  </nav>
);

export default Stalk;
