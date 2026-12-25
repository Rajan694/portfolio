import { Fragment, useEffect, useRef, useState } from 'react';
import * as m from 'motion/react-m';
import { ABOUT, EARLY, HERO, INTRO, LINKS, PROJECTS, WORK } from '../data';
import { lockScroll } from '../nav';
import { go, RainButton } from './Shell';

const ease = [0.22, 1, 0.36, 1];

export function Reveal({ children, delay = 0, y = 28, className = '', as = 'div', ...rest }) {
  const Tag = m[as];
  return (
    <Tag
      className={`reveal ${className}`}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={{ duration: 1, delay, ease }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/* A heading whose words grow up out of the ground, one after another. */
function Rise({ children, as: Tag = 'h2', className = 'display', from = '10%', ...rest }) {
  const words = children.split(' ');
  return (
    <Tag className={className} {...rest}>
      <m.span className="rise" initial="down" whileInView="up" viewport={{ once: true, margin: `0px 0px -${from} 0px` }} transition={{ staggerChildren: 0.07 }}>
        {words.map((w, i) => (
          <Fragment key={i}>
            <span className="rise__clip">
              <m.span className="rise__word" variants={{ down: { y: '105%', rotate: 5 }, up: { y: '0%', rotate: 0 } }} transition={{ duration: 1.1, ease }}>
                {w}
              </m.span>
            </span>{' '}
          </Fragment>
        ))}
      </m.span>
    </Tag>
  );
}

/* Open field between two things to read. The season turns while it passes. */
const Open = () => <div className="open" data-turn aria-hidden="true" />;

export function Hero() {
  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero__stick" data-stick>
        <h1 id="hero-title" className="hero__name" data-gl-title aria-label={HERO.name}>
          {HERO.name.split(' ').map((w, i) => (
            <Fragment key={w}>
              {i ? ' ' : ''}
              <span data-word>{w}</span>
            </Fragment>
          ))}
        </h1>
        <div className="hero__foot" data-leave>
          <p className="hero__line">{HERO.line}</p>
          <div className="hero__cta">
            <a className="btn" href="#projects" data-magnet onClick={(e) => go(e, '#projects')}>
              See my projects
            </a>
            <a className="btn btn--light" href="#contact" data-magnet onClick={(e) => go(e, '#contact')}>
              Get in touch
            </a>
            <RainButton />
          </div>
        </div>
      </div>
    </section>
  );
}

export function Intro() {
  return (
    <>
      <section className="intro" data-mist aria-label="Introduction">
        <div className="intro__stick">
          <p className="intro__text" data-read>
            {INTRO.split(' ').map((w, i) => (
              <Fragment key={i}>
                <span>{w}</span>{' '}
              </Fragment>
            ))}
          </p>
        </div>
      </section>
      <Open />
    </>
  );
}

function Marquee({ items, dir }) {
  return (
    <div className="marquee" data-marquee={dir}>
      <div className="marquee__row">
        <ul>
          {items.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <ul aria-hidden="true">
          {items.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* Before and now, as two stalks of the right length, with the measured times or the ratio in words. */
function Change({ from, to, was, now, ratio }) {
  const most = Math.max(from, to);
  return (
    <dd className="change">
      {[
        ['Before', from, was],
        ['Now', to, now],
      ].map(([when, size, value]) => (
        <span className="change__row" key={when} aria-hidden={value ? undefined : true}>
          <span>{when}</span>
          <i style={{ '--size': size / most }} />
          {value ? <b>{value}</b> : null}
        </span>
      ))}
      {was && now ? null : <span className="change__ratio">{ratio}</span>}
    </dd>
  );
}

export function Work() {
  const half = Math.ceil(WORK.skills.length / 2);
  return (
    <>
      <section className="work" id="work" data-mist="thin" aria-labelledby="work-title">
        <div className="wrap">
          <Rise id="work-title">Two roles at Argusoft</Rise>
          <Reveal as="p" className="lede">
            {WORK.intro}
            {LINKS.resume ? (
              <>
                {' '}
                <a className="link" href={LINKS.resume} target="_blank" rel="noopener">
                  The full story is in my résumé
                </a>
              </>
            ) : null}
          </Reveal>
          {WORK.roles.map((r) => (
            <article className="role" key={r.title}>
              <div className="role__side">
                <h3>{r.title}</h3>
                <p className="role__when">{r.when}</p>
                <p>{r.text}</p>
                <p className="role__hard">{r.hard}</p>
              </div>
              <dl className="role__nums">
                {r.nums.map((x) => (
                  <Reveal className="num" key={x.label}>
                    <dt data-count={x.n}>
                      {x.about ? <span className="num__about">about</span> : null}
                      <span data-digits>{x.n}</span>
                      {x.unit}
                    </dt>
                    <dd>{x.label}</dd>
                    {x.to ? <Change {...x} /> : null}
                  </Reveal>
                ))}
              </dl>
            </article>
          ))}
        </div>
        <div className="skills" role="group" aria-label="Tools I use">
          <Marquee items={WORK.skills.slice(0, half)} dir={1} />
          <Marquee items={WORK.skills.slice(half)} dir={-1} />
        </div>
      </section>
      <Open />
    </>
  );
}

function Rope() {
  return (
    <svg className="rope" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 4C28 21 72 21 100 4" />
    </svg>
  );
}

function Sheet({ src, alt, w, h, className = '' }) {
  return (
    <span className={`cloth ${className}`} style={{ '--ar': w / h }}>
      <img src={src} alt={alt} width={w} height={h} loading="lazy" decoding="async" data-cloth />
      <i className="peg" />
      <i className="peg peg--r" />
    </span>
  );
}

export function Projects() {
  const [open, setOpen] = useState(null);
  return (
    <>
      <section className="projects" id="projects" data-rail data-mist="low" aria-labelledby="projects-title">
        <div className="projects__stick">
          <div className="track" data-track>
            <header className="track__head" data-panel>
              <Rope />
              <Rise id="projects-title">Built on my own time</Rise>
            </header>
            {PROJECTS.map((p) => (
              <article className={`hang${p.cover.tall ? ' hang--tall' : ''}`} key={p.id} data-hang>
                <Rope />
                <button type="button" className="hang__shots" onClick={() => setOpen(p)} data-cursor="Open" aria-label={`Open the ${p.name} case study`}>
                  <Sheet src={p.cover.src} alt={p.alt} w={p.cover.w} h={p.cover.h} />
                  {p.shot2 ? <Sheet src={p.shot2} alt={p.alt2} w={720} h={1600} className="cloth--phone" /> : null}
                </button>
                <div className="hang__text">
                  <h3>{p.name}</h3>
                  {p.study ? null : <p className="hang__kind">{p.kind}</p>}
                  <p>{p.short || p.tag}</p>
                  <button type="button" className="peek" onClick={() => setOpen(p)}>
                    <span>
                      Open<span className="sr-only"> the {p.name} case study</span>
                    </span>
                    <i aria-hidden="true">
                      <svg viewBox="0 0 16 16">
                        <path d="M4.5 11.5l7-7M5.5 4.5h6v6" />
                      </svg>
                    </i>
                  </button>
                </div>
              </article>
            ))}
            <div className="track__end" data-panel>
              <Rope />
              <p>
                There is more on GitHub, like{' '}
                <a className="link" href={EARLY[0].href} target="_blank" rel="noopener">
                  {EARLY[0].name}
                </a>{' '}
                and the playlist downloaders where Sonare started.
              </p>
              <a className="btn" href={LINKS.github + '?tab=repositories'} target="_blank" rel="noopener" data-magnet>
                All repositories
              </a>
            </div>
          </div>
        </div>
        <CaseSheet project={open} onClose={() => setOpen(null)} onNext={setOpen} />
      </section>
      <Open />
    </>
  );
}

function CaseSheet({ project, onClose, onNext }) {
  const dialog = useRef();
  const body = useRef();
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (project && !d.open) {
      d.showModal();
      lockScroll(true);
    }
    if (project && body.current) body.current.scrollTop = 0;
  }, [project]);
  const close = () => {
    lockScroll(false);
    dialog.current?.close();
    onClose();
  };
  const p = project;
  const idx = p ? PROJECTS.indexOf(p) : -1;
  const next = PROJECTS[(idx + 1) % PROJECTS.length];
  return (
    <dialog
      ref={dialog}
      className="sheet"
      aria-labelledby="sheet-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => e.target === dialog.current && close()}
    >
      {p ? (
        <m.div
          key={p.id}
          className="sheet__panel"
          initial={{ x: 80, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.6, ease }}
          ref={body}
          data-lenis-prevent
        >
          <div className="sheet__bar">
            <p>
              {p.kind}
            </p>
            <button className="sheet__close" type="button" onClick={close} aria-label="Close the case study">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <h2 id="sheet-title" className="sheet__title">
            {p.name}
          </h2>
          <p className="sheet__tag">{p.study ? p.short : p.tag}</p>
          <dl className="facts">
            {p.study ? (
              <>
                <div>
                  <dt>Role</dt>
                  <dd>{p.study.role}</dd>
                </div>
                <div>
                  <dt>Platforms</dt>
                  <dd>{p.study.platforms}</dd>
                </div>
              </>
            ) : null}
            <div>
              <dt>Stack</dt>
              <dd>{p.stack.join(', ')}</dd>
            </div>
            <div>
              <dt>Links</dt>
              <dd className="facts__links">
                {p.links.map((l) => (
                  <a key={l.href} className="link" href={l.href} target="_blank" rel="noopener">
                    {l.label} <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </dd>
            </div>
          </dl>
          <div className={`shots${p.shot2 ? ' shots--two' : ''}`}>
            <img src={p.shot} alt={p.alt} loading="lazy" decoding="async" />
            {p.shot2 ? <img src={p.shot2} alt={p.alt2} loading="lazy" decoding="async" /> : null}
          </div>
          {p.study ? (
            <>
              <h3 className="sheet__h">The problem</h3>
              {p.study.problem.map((x) => (
                <p key={x}>{x}</p>
              ))}
              <h3 className="sheet__h">What I built</h3>
              <div className="built">
                {p.study.built.map(([h, x]) => (
                  <div key={h}>
                    <h4>{h}</h4>
                    <p>{x}</p>
                  </div>
                ))}
              </div>
              <h3 className="sheet__h">How it stays up</h3>
              <div className="flow" role="img" aria-label="The apps call an Express API with PostgreSQL and Redis. It calls a Piped backend on phone A, then phone B, then the PC if both fail.">
                <div className="flow__box">
                  <b>Apps</b>
                  <span>Web · desktop · Android</span>
                </div>
                <span className="flow__arrow" aria-hidden="true" />
                <div className="flow__box">
                  <b>Express 5 API</b>
                  <span>PostgreSQL · Redis</span>
                </div>
                <span className="flow__arrow" aria-hidden="true" />
                <div className="flow__stack">
                  <div className="flow__box is-on">
                    <b>Phone A</b>
                    <span>Active</span>
                  </div>
                  <div className="flow__box">
                    <b>Phone B</b>
                    <span>Standby</span>
                  </div>
                  <div className="flow__box">
                    <b>PC</b>
                    <span>Last resort</span>
                  </div>
                </div>
              </div>
              <p className="muted small">Piped runs on spare Android phones. If the active phone fails, the standby takes over, then the PC.</p>
            </>
          ) : (
            <>
              <h3 className="sheet__h">What it does</h3>
              <ul className="ticks">
                {p.points.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <h3 className="sheet__h">What nearly stopped me</h3>
              <p>{p.hard}</p>
            </>
          )}
          <button className="sheet__next" type="button" onClick={() => onNext(next)}>
            <span>Next</span>
            <span className="sheet__name">{next.name}</span>
            <span aria-hidden="true">→</span>
          </button>
        </m.div>
      ) : null}
    </dialog>
  );
}

export function About() {
  const repairs = ABOUT.repairs.map((r, i) => (i ? r.toLowerCase() : r)).join(', ');
  const d = ABOUT.dongle;
  return (
    <>
      <section className="about" id="about" data-mist aria-labelledby="about-title">
        <div className="wrap about__top">
          <Rise id="about-title">{ABOUT.title.join(' ')}</Rise>
          <div className="about__text">
            {ABOUT.paras.map((p) => (
              <Reveal as="p" key={p}>
                {p}
              </Reveal>
            ))}
          </div>
        </div>
        <div className="dongle" data-dongle>
          <div className="dongle__stage" data-dongle-stage>
            <img src={d.img} alt="Illustration of the homemade Bluetooth audio dongle with a 3.5 mm jack" width="900" height="654" loading="lazy" decoding="async" draggable="false" />
            <ul className="dongle__parts" aria-label="What it is made of">
              {d.parts.map(([id, label]) => (
                <li key={id} data-part={id}>
                  <span>{label}</span>
                </li>
              ))}
            </ul>
            <div className="dongle__text">
              <h3>{d.title}</h3>
              <p>{d.text}</p>
              <p className="dongle__note">Illustration</p>
            </div>
          </div>
        </div>
        <div className="wrap about__more">
          <Reveal>
            <h3>Fixed so far, 20 and counting</h3>
            <p>{repairs}.</p>
          </Reveal>
          <Reveal delay={0.1}>
            <h3>On the bench now</h3>
            <p>{ABOUT.now}</p>
          </Reveal>
        </div>
      </section>
      <Open />
    </>
  );
}

// the browser's own words for a lost connection ("Failed to fetch") help nobody
const OFFLINE = 'Could not reach the server. Please check your connection and try again, or message me on LinkedIn.';

export function Contact() {
  const [status, setStatus] = useState({ state: 'idle', msg: '' });
  const result = useRef();
  const submit = async (e) => {
    e.preventDefault();
    if (status.state === 'sending') return;
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setStatus({ state: 'sending', msg: 'Sending…' });
    const tell = (state, msg) => {
      setStatus({ state, msg });
      result.current?.focus({ preventScroll: true }); // the keyboard goes on from the answer, not from the top of the page
    };
    let res;
    try {
      res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
    } catch {
      return tell('error', OFFLINE);
    }
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return tell('error', body.error || 'Something went wrong. Please try LinkedIn instead.');
    form.reset();
    tell('done', 'Thank you. Your message is on its way, and I will reply soon.');
  };
  return (
    <section className="contact" id="contact" aria-labelledby="contact-title">
      <div className="contact__sky" data-sky>
        <div className="wrap">
          <Rise id="contact-title" from="68%">Let's build something useful</Rise>
        </div>
      </div>
      <div className="contact__low" data-mist>
        <div className="wrap contact__grid">
          <div className="contact__text">
            <p className="lede">Open to full-stack and AI product roles, and to interesting side projects.</p>
            <p className="contact__links">
              <a className="link" href={LINKS.linkedin} target="_blank" rel="noopener">
                LinkedIn
              </a>
              <a className="link" href={LINKS.github} target="_blank" rel="noopener">
                GitHub
              </a>
              <a className="link" href={LINKS.openvsx} target="_blank" rel="noopener">
                Open VSX
              </a>
              {LINKS.resume ? (
                <a className="link" href={LINKS.resume} target="_blank" rel="noopener">
                  Résumé (PDF)
                </a>
              ) : null}
            </p>
          </div>
          <form className="form" onSubmit={submit}>
            <label>
              <span>Your name</span>
              <input name="name" required maxLength={80} autoComplete="name" />
            </label>
            <label>
              <span>Email</span>
              <input name="email" type="email" required maxLength={120} autoComplete="email" />
            </label>
            <label>
              <span>Message</span>
              <textarea name="message" required minLength={10} maxLength={3000} rows={4} />
            </label>
            <label className="hp" aria-hidden="true">
              Leave this empty
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
            <div className="form__end">
              <button className="btn" type="submit" data-magnet aria-disabled={status.state === 'sending'}>
                Send message
              </button>
              <p className={`form__status is-${status.state}`} role="status" ref={result} tabIndex={-1}>
                {status.msg}
              </p>
            </div>
          </form>
        </div>
        <footer className="footer wrap">
          <span suppressHydrationWarning>© {new Date().getFullYear()} Rajan Kumar</span>
          <a href="#top" className="link" onClick={(e) => go(e, '#top')}>
            Back to the first rain
          </a>
        </footer>
      </div>
    </section>
  );
}
