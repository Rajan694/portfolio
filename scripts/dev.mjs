// npm run dev: Vite for the page, which updates in the browser as you save, and the Express server for the
// contact form, which restarts as you save. Anything after -- goes to Vite: npm run dev -- --port 5180
import { spawn } from 'node:child_process';
import { watch } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// its own port, so it can run next to the built site (node server/index.js)
const API_PORT = process.env.API_PORT || '8788';
const node = (args, options) => spawn(process.execPath, args, { cwd: root, ...options });

let api;
let stopped = false;
const startApi = () => {
  api = node(['--env-file-if-exists=.env', 'server/index.js'], {
    env: { ...process.env, PORT: API_PORT },
    stdio: ['ignore', 'ignore', 'inherit'], // errors only: its address serves the last build, not your changes
  });
};
startApi();

// not node --watch: that leaves its server running when it is stopped from here
let queued;
const watcher = watch(path.join(root, 'server'), () => {
  clearTimeout(queued);
  queued = setTimeout(() => {
    if (stopped) return;
    console.log('server changed, restarting it');
    if (api.exitCode !== null || api.signalCode) return startApi(); // it had crashed
    api.once('exit', () => stopped || startApi());
    api.kill();
  }, 120);
});

const vite = node(['node_modules/vite/bin/vite.js', ...process.argv.slice(2)], {
  env: { ...process.env, API_PORT },
  stdio: 'inherit',
});

const stop = () => {
  stopped = true;
  clearTimeout(queued);
  watcher.close();
  api.kill();
  vite.kill();
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
vite.on('exit', (code) => {
  stop();
  process.exitCode = code ?? 0;
});
