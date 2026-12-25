// The contact form endpoint, used by the built site's server (index.js) and by npm run dev (vite.config.js).
// Mail is sent with Resend only when RESEND_API_KEY and CONTACT_TO are set in the environment.
import express from 'express';

const app = express();
app.disable('x-powered-by');

// a small in-memory rate limit: 5 messages per IP per 10 minutes
const hits = new Map();
const limited = (ip) => {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > 10 * 60 * 1000) hits.delete(k);
  return list.length > 5;
};

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

app.post('/api/contact', express.json({ limit: '16kb' }), async (req, res) => {
  const { name = '', email = '', message = '', website = '' } = req.body || {};
  if (website) return res.json({ ok: true }); // honeypot: bots fill the hidden field
  const n = String(name).trim();
  const e = String(email).trim();
  const m = String(message).trim();
  if (
    !n ||
    n.length > 80 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ||
    e.length > 120 ||
    m.length < 10 ||
    m.length > 3000
  ) {
    return res.status(400).json({ error: 'Please check your name, email and message.' });
  }
  if (limited(req.ip)) return res.status(429).json({ error: 'Too many messages. Please try again later.' });

  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO;
  if (!key || !to) return res.status(503).json({ error: 'The form is not set up yet. Please message me on LinkedIn.' });

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM || 'Portfolio <onboarding@resend.dev>',
        to: [to],
        reply_to: e,
        subject: `Portfolio message from ${n}`,
        html: `<p><b>${esc(n)}</b> &lt;${esc(e)}&gt;</p><p style="white-space:pre-wrap">${esc(m)}</p>`,
      }),
    });
    if (!r.ok) throw new Error(`Resend ${r.status}`);
    res.json({ ok: true });
  } catch (err) {
    console.error('contact:', err.message);
    res.status(502).json({ error: 'Could not send right now. Please try LinkedIn.' });
  }
});

export default app;
