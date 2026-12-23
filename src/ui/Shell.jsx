import { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { listen, store } from '../store';
import { SEASONS } from '../seasons';
import { LINKS } from '../data';
import { lockScroll, scrollToEl } from '../nav';

const NAV = [
  ['#work', 'Work'],
  ['#projects', 'Projects'],
  ['#about', 'About'],
  ['#contact', 'Contact'],
];

export const go = (e, href) => {
  e.preventDefault();
  scrollToEl(href);
  history.replaceState(null, '', href);
};

function SeasonChip() {
  const [i, setI] = useState(0);
  useEffect(() => listen((type, v) => type === 'season' && setI(v)), []);
  return (
    <span className="chip" aria-hidden="true">
      <AnimatePresence mode="popLayout" initial={false}>
        <m.span
          key={i}
          initial={{ y: '110%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={{ y: '-110%', opacity: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          {SEASONS[i].name}
        </m.span>
      </AnimatePresence>
    </span>
  );
}

function StillButton() {
  const [still, setStill] = useState(false);
  useEffect(() => {
    const v = localStorage.getItem('still') === '1';
    store.still = v;
    setStill(v);
  }, []);
  const toggle = () => {
    const v = !still;
    store.still = v;
    localStorage.setItem('still', v ? '1' : '0');
    setStill(v);
  };
  return (
    <button className="round" type="button" aria-pressed={still} onClick={toggle} title={still ? 'Let the wind blow again' : 'Pause the wind and rain'}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        {still ? <path d="M5 3.5v9l7-4.5z" fill="currentColor" /> : <path d="M5.5 4v8M10.5 4v8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
      </svg>
      <span className="sr-only">Pause the background animation</span>
    </button>
  );
}

function SoundButton() {
  const [on, setOn] = useState(false);
  const toggle = async () => {
    const v = !on;
    setOn(v);
    const { setSound } = await import('../sound');
    setSound(v);
  };
  return (
    <button className="round" type="button" aria-pressed={on} onClick={toggle} title={on ? 'Mute the field' : 'Hear the wind and rain'}>
      <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2.5 6.2v3.6h2.3l3.2 2.7v-9L4.8 6.2z" fill="currentColor" />
        {on ? <path d="M10.5 5.8a3 3 0 010 4.4M12.4 4a5.6 5.6 0 010 8" /> : <path d="M11 6.3l3 3.4M14 6.3l-3 3.4" />}
      </svg>
      <span className="sr-only">Sound of wind and rain</span>
    </button>
  );
}

function Menu() {
  const ref = useRef();
  const show = (on) => {
    lockScroll(on);
    if (on) ref.current.showModal();
    else ref.current.close();
  };
  return (
    <>
      <button className="menu-btn" type="button" onClick={() => show(true)} aria-haspopup="dialog">
        Menu
      </button>
      <dialog className="menu" ref={ref} aria-label="Menu" onClose={() => lockScroll(false)}>
        <button className="menu-btn" type="button" onClick={() => show(false)}>
          Close
        </button>
        <nav aria-label="Sections">
          {NAV.map(([href, label]) => (
            <a
              key={href}
              href={href}
              onClick={(e) => {
                show(false);
                go(e, href);
              }}
            >
              {label}
            </a>
          ))}
        </nav>
        {LINKS.resume ? (
          <a className="link" href={LINKS.resume} target="_blank" rel="noopener">
            Resume (PDF)
          </a>
        ) : null}
      </dialog>
    </>
  );
}

export function Nav() {
  return (
    <header className="nav">
      <a className="nav__brand" href="#top" onClick={(e) => go(e, '#top')} aria-label="Rajan Kumar, back to the top">
        <img src="/images/rk-logo-68.webp" alt="" width="36" height="36" decoding="async" />
      </a>
      <div className="nav__pill">
        <SeasonChip />
        <nav className="nav__links" aria-label="Sections">
          {NAV.map(([href, label]) => (
            <a key={href} href={href} onClick={(e) => go(e, href)}>
              {label}
            </a>
          ))}
          {LINKS.resume ? (
            <a href={LINKS.resume} target="_blank" rel="noopener">
              Resume
            </a>
          ) : null}
        </nav>
        <SoundButton />
        <StillButton />
        <Menu />
      </div>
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
