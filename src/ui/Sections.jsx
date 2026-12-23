import { useEffect, useRef, useState } from 'react';
import * as m from 'motion/react-m';
import { AnimatePresence, useMotionValue, useSpring } from 'motion/react';
import { ABOUT, EARLY, HERO, LINKS, PROJECTS, WORK } from '../data';
import { SEASONS } from '../seasons';
import { lockScroll } from '../nav';
import { go } from './Shell';

const ease = [0.22, 1, 0.36, 1];
const two = (n) => String(n).padStart(2, '0');

export function Reveal({ children, delay = 0, y = 32, className = '', as = 'div', ...rest }) {
  const Tag = m[as];
  return (
    <Tag
      className={`reveal ${className}`}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -10% 0px' }}
      transition={{ duration: 1, delay, ease }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/* An open stretch of painting between panels. The season turns while it passes. */
function Window({ n, words }) {
  const s = SEASONS[n];
  return (
    <div className="window">
      <div className="window__words on-paint">
        <p className="window__big serif">{words}</p>
        <p className="window__cap mono tag">
          {two(n + 1)} · {s.name} · {s.caption}
        </p>
      </div>
    </div>
  );
}

function Eyebrow({ n, children }) {
  return (
    <p className="eyebrow mono">
      {two(n)} / {children}
    </p>
  );
}

export function Hero() {
  return (
    <section className="sec hero" id="top" data-season="0" aria-labelledby="hero-title">
      <div className="hero__card glass">
        <p className="eyebrow mono rise">{HERO.hello}</p>
        <h1 id="hero-title" className="serif hero__name">
          <span className="rise" style={{ '--d': '.1s' }}>
            Rajan
          </span>{' '}
          <em className="rise" style={{ '--d': '.2s' }}>
            Kumar
          </em>
        </h1>
        <p className="hero__line rise" style={{ '--d': '.32s' }}>
          {HERO.line}
        </p>
        <div className="hero__cta rise" style={{ '--d': '.42s' }}>
          <a className="btn btn--ink" href="#projects" onClick={(e) => go(e, '#projects')}>
            See selected work
          </a>
          <a className="btn btn--line" href="#contact" onClick={(e) => go(e, '#contact')}>
            Get in touch
          </a>
        </div>
        <dl className="stats rise" style={{ '--d': '.52s' }}>
          {HERO.stats.map(([big, small]) => (
            <div key={big}>
              <dt className="serif">{big}</dt>
              <dd>{small}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="hero__foot on-paint mono">
        <span className="tag">01 · Monsoon · {SEASONS[0].caption}</span>
        <span className="hero__cue">
          Scroll, the season turns <i aria-hidden="true" />
        </span>
      </div>
    </section>
  );
}

export function Work() {
  return (
    <section className="sec" id="work" data-season="1" aria-labelledby="work-title">
      <Window n={1} words="Then the field turns green." />
      <Reveal className="panel glass work">
        <header className="work__head">
          <Eyebrow n={1}>Experience</Eyebrow>
          <h2 className="h2 serif" id="work-title">
            Two roles at <em>Argusoft</em>
          </h2>
          <p className="muted">
            {WORK.intro}
            {LINKS.resume ? (
              <>
                {' '}
                <a className="link" href={LINKS.resume} target="_blank" rel="noopener">
                  The full story is in my résumé <span aria-hidden="true">↗</span>
                </a>
              </>
            ) : null}
          </p>
        </header>
        <div className="work__roles">
          {WORK.roles.map((r, i) => (
            <Reveal as="article" className="role" key={r.title} delay={0.08 + i * 0.1} y={18}>
              <p className="role__when mono">{r.when}</p>
              <div>
                <h3 className="role__title">{r.title}</h3>
                <ul className="ticks">
                  {r.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
          <ul className="skills mono" aria-label="Skills">
            {WORK.skills.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}

/* A small screenshot that follows the cursor over the project list. */
function usePeek() {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 260, damping: 28, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 260, damping: 28, mass: 0.6 });
  const [shown, setShown] = useState(null);
  const bind = (p) => ({
    onPointerEnter: (e) => {
      if (e.pointerType !== 'mouse') return;
      x.jump(e.clientX);
      y.jump(e.clientY);
      sx.jump(e.clientX);
      sy.jump(e.clientY);
      setShown(p);
    },
    onPointerMove: (e) => {
      x.set(e.clientX);
      y.set(e.clientY);
    },
    onPointerLeave: () => setShown(null),
  });
  const node = (
    <AnimatePresence>
      {shown ? (
        <m.div
          key="peek"
          className="peek"
          style={{ left: sx, top: sy }}
          initial={{ opacity: 0, scale: 0.85, rotate: -5 }}
          animate={{ opacity: 1, scale: 1, rotate: -2 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.35, ease }}
          aria-hidden="true"
        >
          <img src={shown.shot} alt="" />
        </m.div>
      ) : null}
    </AnimatePresence>
  );
  return [bind, node];
}

export function Projects() {
  const [open, setOpen] = useState(null);
  const [bind, peek] = usePeek();
  const [lead, ...rest] = PROJECTS;
  return (
    <section className="sec" id="projects" data-season="2" aria-labelledby="projects-title">
      <Window n={2} words="The grain flowers." />
      <Reveal className="panel glass projects">
        <header className="projects__head">
          <div>
            <Eyebrow n={2}>Selected projects</Eyebrow>
            <h2 className="h2 serif" id="projects-title">
              Things I built on <em>my own time</em>
            </h2>
          </div>
          <p className="muted small">Each one opens a short case study.</p>
        </header>

        <article className="lead">
          <div className="lead__text">
            <p className="mono lead__kind">01 · Flagship · Music player</p>
            <h3 className="serif lead__name">{lead.name}</h3>
            <p className="lead__tag">{lead.short}</p>
            <p className="muted">{lead.hook}</p>
            <p className="mono lead__stack">React 19 · React Native · Express 5 · PostgreSQL · Redis</p>
            <button className="btn btn--ink" type="button" onClick={() => setOpen(lead)}>
              Read the case study <span aria-hidden="true">→</span>
            </button>
          </div>
          <button className="lead__shot" type="button" onClick={() => setOpen(lead)} aria-label="Open the Sonare case study">
            <img className="lead__desk" src={lead.shot} alt={lead.alt} width="1440" height="900" loading="lazy" decoding="async" />
            <img className="lead__phone" src={lead.shot2} alt={lead.alt2} width="720" height="1600" loading="lazy" decoding="async" />
          </button>
        </article>

        <ol className="rows">
          {rest.map((p, i) => (
            <li key={p.id}>
              <button className="row" type="button" onClick={() => setOpen(p)} {...bind(p)}>
                <span className="row__n mono">{two(i + 2)}</span>
                <span className="row__name serif">{p.name}</span>
                <span className="row__tag">{p.tag}</span>
                <span className="row__kind mono">{p.kind}</span>
                <span className="row__arrow" aria-hidden="true">
                  →
                </span>
              </button>
            </li>
          ))}
        </ol>
        <p className="muted small early">
          Also on GitHub:{' '}
          <a className="link" href={EARLY[0].href} target="_blank" rel="noopener">
            {EARLY[0].name}
          </a>
          , a tool that keeps OpenCode on the fastest NVIDIA models, plus the playlist downloaders where Sonare started.{' '}
          <a className="link" href={LINKS.github + '?tab=repositories'} target="_blank" rel="noopener">
            See all on GitHub
          </a>
        </p>
      </Reveal>
      {peek}
      <CaseSheet project={open} onClose={() => setOpen(null)} onNext={setOpen} />
    </section>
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
            <p className="mono">
              Case study {two(idx + 1)} · {p.kind}
            </p>
            <button className="sheet__close" type="button" onClick={close} aria-label="Close the case study">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <h2 id="sheet-title" className="serif sheet__title">
            {p.name}
          </h2>
          <p className="sheet__tag">{p.study ? p.short : p.tag}</p>
          <dl className="facts">
            {p.study ? (
              <>
                <div>
                  <dt className="mono">Role</dt>
                  <dd>{p.study.role}</dd>
                </div>
                <div>
                  <dt className="mono">Platforms</dt>
                  <dd>{p.study.platforms}</dd>
                </div>
              </>
            ) : null}
            <div>
              <dt className="mono">Stack</dt>
              <dd>{p.stack.join(', ')}</dd>
            </div>
            <div>
              <dt className="mono">Links</dt>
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
              <h3 className="serif sheet__h">The problem</h3>
              {p.study.problem.map((x) => (
                <p key={x}>{x}</p>
              ))}
              <h3 className="serif sheet__h">What I built</h3>
              <div className="built">
                {p.study.built.map(([h, x]) => (
                  <div key={h}>
                    <h4>{h}</h4>
                    <p>{x}</p>
                  </div>
                ))}
              </div>
              <h3 className="serif sheet__h">How it stays up</h3>
              <div className="flow" role="img" aria-label="The apps call an Express API with PostgreSQL and Redis. It calls a Piped backend on phone A, then phone B, then the PC if both fail.">
                <div className="flow__box">
                  <b>Apps</b>
                  <span className="mono">Web · desktop · Android</span>
                </div>
                <span className="flow__arrow" aria-hidden="true" />
                <div className="flow__box">
                  <b>Express 5 API</b>
                  <span className="mono">PostgreSQL · Redis</span>
                </div>
                <span className="flow__arrow" aria-hidden="true" />
                <div className="flow__stack">
                  <div className="flow__box is-on">
                    <b>Phone A</b>
                    <span className="mono">Active</span>
                  </div>
                  <div className="flow__box">
                    <b>Phone B</b>
                    <span className="mono">Standby</span>
                  </div>
                  <div className="flow__box">
                    <b>PC</b>
                    <span className="mono">Last resort</span>
                  </div>
                </div>
              </div>
              <p className="muted small">Piped runs on spare Android phones. If the active phone fails, the standby takes over, then the PC.</p>
            </>
          ) : (
            <>
              <h3 className="serif sheet__h">What it does</h3>
              <ul className="ticks">
                {p.points.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </>
          )}
          <button className="sheet__next" type="button" onClick={() => onNext(next)}>
            <span className="mono">Next · {two(PROJECTS.indexOf(next) + 1)}</span>
            <span className="serif">{next.name}</span>
            <span aria-hidden="true">→</span>
          </button>
        </m.div>
      ) : null}
    </dialog>
  );
}

export function About() {
  const repairs = ABOUT.repairs.map((r, i) => (i ? r.toLowerCase() : r)).join(', ');
  return (
    <section className="sec" id="about" data-season="3" aria-labelledby="about-title">
      <Window n={3} words="The rice ripens as you read." />
      <Reveal className="panel glass about">
        <div className="about__text">
          <Eyebrow n={3}>About</Eyebrow>
          <h2 className="h2 serif" id="about-title">
            {ABOUT.title[0]} <em>{ABOUT.title[1]}</em>
          </h2>
          {ABOUT.paras.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <aside className="about__side" aria-label="Hobbies">
          <figure className="dongle">
            <div className="dongle__img">
              <img src={ABOUT.dongle.img} alt="Illustration of the homemade Bluetooth audio dongle with a 3.5 mm jack" width="900" height="654" loading="lazy" decoding="async" />
              <span className="dongle__label mono">Illustration</span>
            </div>
            <figcaption>
              <b>{ABOUT.dongle.title}</b>
              <span>{ABOUT.dongle.text}</span>
            </figcaption>
          </figure>
          <div className="note">
            <p className="mono note__k">20+ repairs so far</p>
            <p>{repairs}.</p>
          </div>
          <div className="note">
            <p className="mono note__k">Right now</p>
            <p>{ABOUT.now}</p>
          </div>
        </aside>
      </Reveal>
    </section>
  );
}

export function Contact() {
  const [status, setStatus] = useState({ state: 'idle', msg: '' });
  const submit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setStatus({ state: 'sending', msg: 'Sending…' });
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'Something went wrong. Please try LinkedIn instead.');
      form.reset();
      setStatus({ state: 'done', msg: 'Thank you. Your message is on its way, and I will reply soon.' });
    } catch (err) {
      setStatus({ state: 'error', msg: err.message || 'Could not send. Please try LinkedIn instead.' });
    }
  };
  return (
    <section className="sec" id="contact" data-season="4" aria-labelledby="contact-title">
      <Window n={4} words="And then, the harvest." />
      <Reveal className="panel glass contact">
        <div className="contact__text">
          <Eyebrow n={4}>Contact</Eyebrow>
          <h2 className="h2 serif" id="contact-title">
            Let's build something <em>useful.</em>
          </h2>
          <p className="muted">Open to full-stack and AI product roles, and to interesting side projects.</p>
          <p className="contact__links">
            <a className="link" href={LINKS.linkedin} target="_blank" rel="noopener">
              LinkedIn <span aria-hidden="true">↗</span>
            </a>
            <a className="link" href={LINKS.github} target="_blank" rel="noopener">
              GitHub <span aria-hidden="true">↗</span>
            </a>
            {LINKS.resume ? (
              <a className="link" href={LINKS.resume} target="_blank" rel="noopener">
                Resume (PDF) <span aria-hidden="true">↗</span>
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
            <button className="btn btn--ink" type="submit" disabled={status.state === 'sending'}>
              Send message
            </button>
            <p className={`form__status is-${status.state}`} role="status">
              {status.msg}
            </p>
          </div>
        </form>
      </Reveal>
      <Footer />
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer glass">
      <div className="footer__top">
        <p className="mono footer__kicker">From monsoon to harvest</p>
        <p className="serif footer__big">
          Thanks for walking <em>the field.</em>
        </p>
      </div>
      <div className="footer__bottom">
        <span suppressHydrationWarning>© {new Date().getFullYear()} Rajan Kumar</span>
        <nav aria-label="Elsewhere" className="footer__links">
          <a href={LINKS.github} target="_blank" rel="noopener">
            GitHub
          </a>
          <a href={LINKS.linkedin} target="_blank" rel="noopener">
            LinkedIn
          </a>
          <a href={LINKS.openvsx} target="_blank" rel="noopener">
            Open VSX
          </a>
          <a href="#top" onClick={(e) => go(e, '#top')}>
            Back to top ↑
          </a>
        </nav>
      </div>
    </footer>
  );
}
