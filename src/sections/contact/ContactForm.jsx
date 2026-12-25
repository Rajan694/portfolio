import { useId, useRef, useState } from 'react';
import { Button } from '@/components/ui';
import { cn } from '@/lib';

// the browser's own words for a lost connection ("Failed to fetch") help nobody
const OFFLINE = 'Could not reach the server. Please check your connection and try again, or message me on LinkedIn.';

const LABEL = 'grid gap-1.5 text-[16px] font-semibold text-ink';
const INPUT =
  'resize-y rounded-[10px] border border-[rgb(21_23_26/0.16)] bg-white/70 px-[15px] py-[13px] text-[16px] font-normal text-ink transition-[border-color,box-shadow] duration-250 focus:border-accent focus:shadow-[0_0_0_4px_rgb(var(--accent)/0.16)] focus:outline-none aria-invalid:border-[#a3341f] aria-invalid:focus:shadow-[0_0_0_4px_rgb(163_52_31/0.16)]';
const TONES = { done: 'font-semibold text-[#1f6b3a]', error: 'text-[#a3341f]' };

// what is wrong with an answer, in the page's own words; the same rules as in server/contact.js
const CHECKS = {
  name: (v) => (v ? '' : 'Please tell me your name.'),
  email: (v) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'I need an email address to reply to, such as you@example.com.',
  message: (v) => (v.length >= 10 ? '' : 'Please write a little more, at least 10 characters.'),
};
const check = (field) => CHECKS[field.name](field.value.trim());

const Field = ({ label, error, as: Tag = 'input', ...rest }) => {
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <label className={LABEL}>
        <span>{label}</span>
        <Tag
          className={INPUT}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? id : undefined}
          {...rest}
        />
      </label>
      {error ? (
        <p className={cn('text-[16px] leading-[1.35]', TONES.error)} id={id}>
          {error}
        </p>
      ) : null}
    </div>
  );
};

const ContactForm = () => {
  const [status, setStatus] = useState({ state: 'idle', msg: '' });
  const [errors, setErrors] = useState({});
  const result = useRef();
  // a complaint goes as soon as the answer is right, and new ones wait for the next try
  const onInput = ({ target }) => {
    if (errors[target.name]) setErrors({ ...errors, [target.name]: check(target) });
  };
  const submit = async (e) => {
    e.preventDefault();
    if (status.state === 'sending') return;
    const form = e.currentTarget;
    const wrong = Object.keys(CHECKS).filter((name) => check(form.elements[name]));
    setErrors(Object.fromEntries(wrong.map((name) => [name, check(form.elements[name])])));
    if (wrong.length) {
      setStatus({ state: 'idle', msg: '' });
      form.elements[wrong[0]].focus();
      return;
    }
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
    <form className="grid gap-3.5" onSubmit={submit} onInput={onInput} noValidate>
      <Field label="Your name" name="name" error={errors.name} maxLength={80} autoComplete="name" />
      <Field label="Email" name="email" error={errors.email} type="email" maxLength={120} autoComplete="email" />
      <Field label="Message" as="textarea" name="message" error={errors.message} maxLength={3000} rows={4} />
      {/* a trap for bots: people never see it */}
      <label className={cn(LABEL, 'absolute -left-[9999px]')} aria-hidden="true">
        Leave this empty
        <input className={INPUT} name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" aria-disabled={status.state === 'sending'}>
          Send message
        </Button>
        <p className={cn('text-[16px]', TONES[status.state])} role="status" ref={result} tabIndex={-1}>
          {status.msg}
        </p>
      </div>
    </form>
  );
};

export default ContactForm;
