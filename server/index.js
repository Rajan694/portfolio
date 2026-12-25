// Serves the built site and the contact form endpoint.
// Mail is sent with Resend only when RESEND_API_KEY and CONTACT_TO are set in the environment.
import express from 'express';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
  });
  next();
});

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

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

app.post('/api/contact', express.json({ limit: '16kb' }), async (req, res) => {
  const { name = '', email = '', message = '', website = '' } = req.body || {};
  if (website) return res.json({ ok: true }); // honeypot: bots fill the hidden field
  const n = String(name).trim();
  const e = String(email).trim();
  const m = String(message).trim();
  if (!n || n.length > 80 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) || e.length > 120 || m.length < 10 || m.length > 3000) {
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

// send the Brotli or gzip copy made at build time when the browser accepts it
const types = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml' };
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const type = types[path.extname(req.path)];
  if (!type) return next();
  const file = path.join(dist, path.normalize(req.path));
  if (!file.startsWith(dist + path.sep)) return next();
  const accept = req.get('accept-encoding') || '';
  const enc = /\bbr\b/.test(accept) ? ['br', '.br'] : /\bgzip\b/.test(accept) ? ['gzip', '.gz'] : null;
  if (!enc || !existsSync(file + enc[1])) return next();
  res.set({ 'Content-Encoding': enc[0], 'Content-Type': type, Vary: 'Accept-Encoding' });
  if (file.includes(`${path.sep}assets${path.sep}`)) res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(file + enc[1]);
});

// hashed build files can be cached for a year; the page itself is revalidated
app.use(
  express.static(dist, {
    index: false,
    setHeaders(res, file) {
      if (file.includes(`${path.sep}assets${path.sep}`)) res.set('Cache-Control', 'public, max-age=31536000, immutable');
      else if (/\.(webp|png|jpg|svg|woff2)$/.test(file)) res.set('Cache-Control', 'public, max-age=604800');
    },
  }),
);
app.get(/.*/, (req, res) => {
  // one page, one address: a wrong link still shows the site, but search engines are told it is not a page
  if (path.extname(req.path) && req.path !== '/index.html') return res.status(404).type('txt').send('Not found');
  if (req.path !== '/' && req.path !== '/index.html') res.status(404);
  res.set({ 'Cache-Control': 'no-cache', Vary: 'Accept-Encoding' });
  const page = path.join(dist, 'index.html');
  const accept = req.get('accept-encoding') || '';
  if (/\bbr\b/.test(accept) && existsSync(page + '.br')) {
    res.set({ 'Content-Encoding': 'br', 'Content-Type': 'text/html; charset=utf-8' });
    return res.sendFile(page + '.br');
  }
  res.sendFile(page);
});

const port = Number(process.env.PORT) || 8787;
app.listen(port, () => console.log(`portfolio on http://localhost:${port}`));
