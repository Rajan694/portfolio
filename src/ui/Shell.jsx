import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { listen, setStill, store, toggleSound } from '../store';
import { SEASONS } from '../seasons';
import { LINKS } from '../data';
import { lockScroll, scrollToEl } from '../nav';

const NAV = [
  ['#work', 'Work'],
  ['#projects', 'Projects'],
  ['#about', 'About'],
  ['#contact', 'Contact'],
];
const PAGES = [['#top', 'Home'], ...NAV];
const AWAY = [
  ['Résumé (PDF)', LINKS.resume],
  ['GitHub', LINKS.github],
  ['LinkedIn', LINKS.linkedin],
].filter(([, href]) => href);

// the keyboard and screen readers follow the jump: the next Tab goes on from the heading of that section
const arrive = (href) => {
  const heading = document.getElementById(document.querySelector(href)?.getAttribute('aria-labelledby'));
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
};

export const go = (e, href) => {
  e.preventDefault();
  scrollToEl(href);
  arrive(href);
  history.replaceState(null, '', href);
};

function SeasonName() {
  const [i, setI] = useState(0);
  useEffect(() => listen((type, v) => type === 'season' && setI(v)), []);
  return <p className="side__season">{SEASONS[i].name}</p>;
}

// a switch in the store that several buttons can show at once
const useStore = (key) => useSyncExternalStore(listen, () => store[key], () => false);

function MotionButton() {
  const still = useStore('still');
  useEffect(() => {
    if (localStorage.getItem('still') === '1') setStill(true);
  }, []);
  const label = still ? 'Resume motion' : 'Pause motion';
  return (
    <button className="corner corner--late corner--motion" type="button" onClick={() => setStill(!still)} aria-label={label} title={label}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        {still ? <path d="M5 3.5v9l7-4.5z" fill="currentColor" /> : <path d="M5.5 4v8M10.5 4v8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
      </svg>
    </button>
  );
}

function SoundIcon({ on }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 6.2v3.6h2.3l3.2 2.7v-9L4.8 6.2z" fill="currentColor" />
      {on ? <path d="M10.5 5.8a3 3 0 010 4.4M12.4 4a5.6 5.6 0 010 8" /> : <path d="M11 6.3l3 3.4M14 6.3l-3 3.4" />}
    </svg>
  );
}

function SoundButton() {
  const on = useStore('sound');
  const label = on ? 'Turn sound off' : 'Turn sound on';
  return (
    <button className="corner corner--late" type="button" onClick={toggleSound} aria-label={label} title={label}>
      <SoundIcon on={on} />
    </button>
  );
}

/* The same switch in words, on the first screen, where it is raining. */
export function RainButton() {
  const on = useStore('sound');
  return (
    <button className="btn btn--light btn--rain" type="button" onClick={toggleSound} data-magnet>
      <SoundIcon on={on} />
      {on ? 'Quiet the rain' : 'Hear the rain'}
    </button>
  );
}

/* The three bars in the corner, and the sidebar they open. Its close button sits exactly where the bars were.
   The sound switch joins them once the first screen, with its own rain button, has gone. */
export function Nav() {
  const side = useRef();
  const timer = useRef();
  const [open, setOpen] = useState(false);
  const [here, setHere] = useState('#top');

  const show = () => {
    const d = side.current;
    clearTimeout(timer.current);
    const passed = PAGES.filter(([id]) => document.querySelector(id).getBoundingClientRect().top <= window.innerHeight / 2);
    setHere(passed.at(-1)?.[0] || '#top');
    if (!d.open) d.showModal();
    lockScroll(true);
    void d.offsetWidth; // lay it out closed first, so it slides in from there
    setOpen(true);
  };
  const hide = (href) => {
    setOpen(false);
    lockScroll(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () => {
        side.current?.close(); // this gives the focus back to the three bars
        if (href) arrive(href);
      },
      store.reduced ? 0 : 420,
    );
  };

  return (
    <header className="nav">
      {/* the pause button is hidden for good; to bring it back, put <MotionButton /> on this line */}
      <SoundButton />
      <button className="corner corner--menu" type="button" onClick={show} aria-label="Menu" aria-haspopup="dialog" data-magnet>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
      <dialog
        ref={side}
        className={open ? 'side is-in' : 'side'}
        aria-label="Menu"
        onCancel={(e) => {
          e.preventDefault();
          hide();
        }}
        onClose={() => {
          setOpen(false);
          lockScroll(false);
        }}
        onClick={(e) => e.target === side.current && hide()}
      >
        <div className="side__panel" data-lenis-prevent>
          <button className="side__close" type="button" onClick={() => hide()} aria-label="Close the menu">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
          <SeasonName />
          <nav aria-label="Sections">
            <ul>
              {PAGES.map(([href, label], i) => (
                <li key={href} style={{ '--i': i }}>
                  <a
                    href={href}
                    aria-current={here === href ? 'location' : undefined}
                    onClick={(e) => {
                      hide(href); // first: the page can only scroll once it is unlocked
                      go(e, href);
                    }}
                  >
                    {label}
                    <svg viewBox="0 0 30 16" aria-hidden="true">
                      <path d="M0 13C8 14 20 11 30 1 18 1 6 5 0 13z" />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="side__foot">
            <p className="side__away">
              {AWAY.map(([label, href]) => (
                <a key={label} className="link" href={href} target="_blank" rel="noopener">
                  {label}
                </a>
              ))}
            </p>
          </div>
        </div>
      </dialog>
    </header>
  );
}

/* The scroll bar of this field: a rice stalk that grows as you walk, one leaf for every section. */
export function Stalk() {
  return (
    <nav className="stalk" aria-label="Progress through the page">
      <svg viewBox="0 0 40 400" preserveAspectRatio="none" aria-hidden="true">
        <path className="stalk__ghost" d="M20 400V0" pathLength="1" />
        <path className="stalk__stem" d="M20 400V0" pathLength="1" />
      </svg>
      <span className="stalk__ear" aria-hidden="true">
        <svg viewBox="0 0 44 44">
          <path d="M8 44C9 24 16 10 34 7" />
          {[[12, 23, -62], [17, 15, -44], [24, 9.5, -26], [33, 6.5, -8], [16, 25, -36], [22.5, 17.5, -18], [30, 13, 4]].map(([x, y, a]) => (
            <ellipse key={x} cx={x} cy={y} rx="4.2" ry="1.9" transform={`rotate(${a} ${x} ${y})`} />
          ))}
        </svg>
      </span>
      {NAV.map(([href, label], i) => (
        <a key={href} href={href} data-to={href} onClick={(e) => go(e, href)} className={i % 2 ? 'is-right' : ''} style={{ '--at': 0.2 + i * 0.22 }}>
          <svg viewBox="0 0 30 16" aria-hidden="true">
            <path d="M30 13C22 14 10 11 0 1c12 0 24 4 30 12z" />
          </svg>
          <span>{label}</span>
        </a>
      ))}
    </nav>
  );
}
