// Puts the server-rendered page into dist/index.html so search engines and the first paint see real content.
import { readFile, writeFile, rm } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { render } = await import(pathToFileURL(path.join(root, 'dist-ssr/entry-server.js')).href);
const file = path.join(root, 'dist/index.html');
const html = await readFile(file, 'utf8');
if (!html.includes('<!--app-->')) throw new Error('dist/index.html has no <!--app--> marker');
await writeFile(file, html.replace('<!--app-->', render()));
await rm(path.join(root, 'dist-ssr'), { recursive: true, force: true });
console.log('prerendered dist/index.html');

// Precompress text files so the server can send Brotli or gzip without compressing on every request.
const { readdir } = await import('node:fs/promises');
const zlib = await import('node:zlib');
const { promisify } = await import('node:util');
const brotli = promisify(zlib.brotliCompress);
const gzip = promisify(zlib.gzip);
const walk = async (dir) =>
  (await readdir(dir, { withFileTypes: true }))
    .flatMap((d) => (d.isDirectory() ? [] : [path.join(dir, d.name)]))
    .concat(
      ...(await Promise.all(
        (await readdir(dir, { withFileTypes: true }))
          .filter((d) => d.isDirectory())
          .map((d) => walk(path.join(dir, d.name))),
      )),
    );
let count = 0;
for (const f of await walk(path.join(root, 'dist'))) {
  if (!/\.(js|css|html|svg|json|txt|xml)$/.test(f)) continue;
  const buf = await readFile(f);
  if (buf.length < 1024) continue;
  await writeFile(f + '.br', await brotli(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } }));
  await writeFile(f + '.gz', await gzip(buf, { level: 9 }));
  count++;
}
console.log(`precompressed ${count} files`);
