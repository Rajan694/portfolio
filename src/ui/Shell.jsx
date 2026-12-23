import { useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { listen, store } from '../store';
import { SEASONS } from '../seasons';
import { LINKS } from '../data';
import { scrollToEl } from '../nav';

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
    <div className="chip mono" aria-live="off">
      <span className="chip__dot" />
      <span className="chip__name">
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
      <span className="chip__count">{i + 1} / 5</span>
    </div>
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
    <button className="still" type="button" aria-pressed={still} onClick={toggle} title={still ? 'Let the painting move again' : 'Pause the rain, wind and birds'}>
      {still ? (
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M5 3.5v9l7-4.5z" fill="currentColor" />
        </svg>
      ) : (
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M5 3.5v9M11 3.5v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
      <span className="sr-only">{still ? 'Play the background animation' : 'Pause the background animation'}</span>
    </button>
  );
}

export function Nav() {
  return (
    <header className="nav glass">
      <a className="nav__brand" href="#top" onClick={(e) => go(e, '#top')} aria-label="Rajan Kumar, back to the top">
        <img src="/images/rk-logo-68.webp" alt="" width="34" height="34" decoding="async" />
        <span>Rajan Kumar</span>
      </a>
      <nav className="nav__links" aria-label="Sections">
        {NAV.map(([href, label]) => (
          <a key={href} href={href} onClick={(e) => go(e, href)}>
            {label}
          </a>
        ))}
      </nav>
      <div className="nav__end">
        <SeasonChip />
        <StillButton />
        {LINKS.resume ? (
          <a className="btn btn--line btn--sm" href={LINKS.resume} target="_blank" rel="noopener">
            Resume
          </a>
        ) : (
          <a className="btn btn--line btn--sm nav__contact" href="#contact" onClick={(e) => go(e, '#contact')}>
            Say hello
          </a>
        )}
      </div>
      <div className="nav__progress" aria-hidden="true" />
    </header>
  );
}
