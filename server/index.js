// Serves the built site and the contact form endpoint (contact.js).
import express from 'express';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import contact from './contact.js';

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

app.use(contact);

// send the Brotli or gzip copy made at build time when the browser accepts it
const types = {
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
};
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
      if (file.includes(`${path.sep}assets${path.sep}`))
        res.set('Cache-Control', 'public, max-age=31536000, immutable');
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
