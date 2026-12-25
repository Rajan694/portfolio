import { useEffect, useState } from 'react';
import { CloseIcon, LeafIcon } from '@/components/icons';
import { Drawer, TextLink } from '@/components/ui';
import { AWAY, PAGES, SEASONS } from '@/content';
import { go, listen } from '@/lib';

const SeasonName = () => {
  const [i, setI] = useState(0);
  useEffect(() => listen((type, v) => type === 'season' && setI(v)), []);
  return <p className="flex h-(--logo) flex-none items-center font-bold text-accent">{SEASONS[i].name}</p>;
};

// the words blow in one after the other, and a leaf marks the one you are at or point at
const MenuItem = ({ href, label, i, current, onGo }) => (
  <li
    className="translate-x-[70px] opacity-0 [--wait:calc(0.1s_+_var(--i)_*_0.05s)] group-data-open/menu:translate-x-0 group-data-open/menu:opacity-100 motion-safe:group-data-open/menu:[transition:opacity_0.5s_var(--wait),translate_0.9s_var(--wait)_var(--ease-soft)]"
    style={{ '--i': i }}
  >
    <a
      className="group/item inline-flex items-start gap-1.5 pt-[0.06em] pb-[0.12em] text-[clamp(38px,min(13.5vw,8.6vh),66px)] leading-none font-[750] tracking-[-0.045em] no-underline transition-[color] duration-300 hover:text-accent aria-[current]:text-accent short:text-[34px]"
      href={href}
      aria-current={current ? 'location' : undefined}
      onClick={onGo}
    >
      {label}
      <LeafIcon className="mt-[0.06em] h-4 w-[30px] origin-[0_85%] scale-0 rotate-40 fill-current transition-transform duration-600 ease-soft group-[:is(:hover,:focus-visible,[aria-current])]/item:scale-100 group-[:is(:hover,:focus-visible,[aria-current])]/item:rotate-0" />
    </a>
  </li>
);

// The sidebar. Its close button sits exactly where the three bars were: --gap and --logo come from the header.
const Menu = ({ ref, open, here, onHide, onClose }) => (
  <Drawer
    ref={ref}
    className="group/menu w-[min(460px,86vw)] text-ink backdrop:bg-[rgb(12_16_14/0)] backdrop:transition-[background-color] backdrop:duration-420 motion-reduce:backdrop:transition-none data-open:backdrop:bg-[rgb(12_16_14/0.38)]"
    data-open={open ? '' : undefined}
    aria-label="Menu"
    onDismiss={() => onHide()}
    onClose={onClose}
  >
    <div
      className="flex h-full translate-x-[102%] flex-col overflow-x-hidden overflow-y-auto overscroll-contain bg-tint px-[clamp(26px,3.4vw,48px)] pt-(--gap) pb-[30px] transition-transform duration-420 ease-[cubic-bezier(0.5,0,0.75,0.4)] group-data-open/menu:translate-x-0 group-data-open/menu:duration-700 group-data-open/menu:ease-soft motion-reduce:transition-none short:pb-4"
      data-lenis-prevent
    >
      <button
        className="group/close absolute top-(--gap) right-(--gap) grid size-(--logo) cursor-pointer place-items-center rounded-full bg-ink text-white transition-[background-color] duration-300 hover:bg-accent"
        type="button"
        onClick={() => onHide()}
        aria-label="Close the menu"
      >
        <CloseIcon className="size-5 transition-transform duration-500 ease-soft group-hover/close:rotate-90" />
      </button>
      <SeasonName />
      <nav className="my-auto py-6 short:py-2" aria-label="Sections">
        <ul className="short:grid short:grid-flow-col short:grid-cols-[auto_auto] short:grid-rows-[repeat(3,auto)]">
          {PAGES.map(([href, label], i) => (
            <MenuItem
              key={href}
              href={href}
              label={label}
              i={i}
              current={here === href}
              onGo={(e) => {
                onHide(href); // first: the page can only scroll once it is unlocked
                go(e, href);
              }}
            />
          ))}
        </ul>
      </nav>
      <div className="grid flex-none gap-5 short:gap-3">
        <p className="flex flex-wrap gap-x-5.5 gap-y-1.5">
          {AWAY.map(([label, href]) => (
            <TextLink key={label} href={href} away>
              {label}
            </TextLink>
          ))}
        </p>
      </div>
    </div>
  </Drawer>
);

export default Menu;
