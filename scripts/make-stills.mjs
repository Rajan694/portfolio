// Photographs the live field with headless Chrome. Run it again whenever the look of the field changes,
// because the first paint has to match the first live frame.
//   1. npm run dev -- --port 5180      2. node scripts/make-stills.mjs desk|phone|share
//   desk, phone  public/images/field/*.webp: the first paint, and the pictures shown without WebGL
//   share        public/images/og.jpg and the README banner (needs ffmpeg)
// CHROME sets the browser to use, SITE the address of the dev server.
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const mode = process.argv[2];
const views = { desk: [1600, 900, 1.2], phone: [412, 860, 2], share: [1200, 630, 1] };
if (!views[mode]) {
  console.error('usage: node scripts/make-stills.mjs desk|phone|share');
  process.exit(1);
}
const [width, height, deviceScaleFactor] = views[mode];
const phone = mode === 'phone';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const profile = mkdtempSync(path.join(tmpdir(), 'stills-'));
const chrome = spawn(
  process.env.CHROME || 'google-chrome',
  [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--hide-scrollbars',
    '--ignore-gpu-blocklist',
    '--enable-gpu',
    '--use-angle=vulkan',
    '--enable-features=Vulkan',
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] },
);
try {
  const address = await new Promise((done, fail) => {
    chrome.on('error', fail);
    chrome.stderr.on('data', (d) => /ws:\/\/([^/]+)/.test(d) && done(RegExp.$1));
    setTimeout(() => fail(new Error('Chrome did not start')), 15000).unref();
  });
  const pages = await (await fetch(`http://${address}/json`)).json();
  const ws = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  const waiting = new Map();
  let id = 0;
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) waiting.get(d.id)(d);
  };
  const send = (method, params = {}) =>
    new Promise((ok, fail) => {
      waiting.set(++id, (d) => (d.error ? fail(new Error(d.error.message)) : ok(d.result)));
      ws.send(JSON.stringify({ id, method, params }));
    });
  const run = async (expression) => {
    const r = await send('Runtime.evaluate', { expression });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  };
  const save = async (file, format, quality) => {
    const { data } = await send('Page.captureScreenshot', { format, quality });
    writeFileSync(path.join(root, file), Buffer.from(data, 'base64'));
    console.log(file);
  };
  const css = (text) =>
    run(
      `(()=>{const s=document.createElement('style');s.textContent=${JSON.stringify(text)};document.head.append(s)})()`,
    );

  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: phone });
  if (phone) await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await send('Page.navigate', { url: process.env.SITE || 'http://localhost:5180/' });
  await sleep(6500);

  if (mode === 'share') {
    await css('header, [data-stalk], [data-ring], [data-hero-cta] { display: none !important }');
    await sleep(300);
    await save('public/images/og.jpg', 'jpeg', 86);
    // the banner: one view cut into five, a season each
    const ids = ['monsoon', 'green', 'flowering', 'ripe', 'harvest'];
    const cut = ids.map((_, i) => `[${i}]crop=iw/5:ih*0.62:${i}*iw/5:ih*0.2[c${i}]`).join(';');
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-y',
      ...ids.flatMap((n) => ['-i', path.join(root, `public/images/field/${n}.webp`)]),
      '-filter_complex',
      `${cut};${ids.map((_, i) => `[c${i}]`).join('')}hstack=5,scale=1600:-2`,
      '-c:v',
      'libwebp',
      '-quality',
      '80',
      path.join(root, 'docs/seasons.webp'),
    ]);
    console.log('docs/seasons.webp');
  } else {
    // only the field: no page, no letters; the size change makes the letters go
    await css(
      'body * { visibility: hidden !important } [data-backdrop-gl] { visibility: visible !important } h1 { display: none !important }',
    );
    await run(
      `document.querySelectorAll('h1 [data-word]').forEach(e=>e.removeAttribute('data-word'));document.querySelector('[data-backdrop]').style.width='calc(100% - 2px)'`,
    );
    await sleep(700);
    const grow = (k) => run(`__world.field.rice.uGrow.value=${k};__world.level=0`);
    await run(`document.querySelector('[data-backdrop]').style.width='';__world.level=0;__store.still=true`);
    await sleep(700);
    for (const [i, name] of ['monsoon', 'green', 'flowering', 'ripe', 'harvest'].entries()) {
      await run(`__store.seasonTarget=${i}`);
      await sleep(2200);
      if (i === 0) {
        await grow(0);
        await sleep(500);
        await save(`public/images/field/opening${phone ? '-m' : ''}.webp`, 'webp', 62);
        await grow(1);
        await sleep(500);
      }
      await save(`public/images/field/${name}${phone ? '-m' : ''}.webp`, 'webp', 58);
    }
  }
  await send('Browser.close').catch(() => {});
} finally {
  await sleep(300);
  chrome.kill();
  await sleep(300);
  rmSync(profile, { recursive: true, force: true });
}
