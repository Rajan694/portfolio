# Rajan Kumar · Portfolio

![One rice field through five seasons, from monsoon to harvest](docs/seasons.webp)

My personal site. A painted rice field sits behind the page and changes from monsoon to harvest as you scroll. The content stays on clean, frosted panels on top, so it reads like a normal portfolio while the background slowly ripens.

## What happens as you scroll

| Season | Background life | Page section |
| --- | --- | --- |
| Monsoon | Rain | Hello |
| Green | Birds | Work |
| Flowering | Butterflies | Projects |
| Ripe | Leaves falling from the tree | About |
| Harvest | Kites and drifting straw | Contact |

The accent colours and tint shift with the season too. Birds and kites fly *behind* the big tree: each painting has a cut-out mask of its tree, and the animation layer is erased wherever the tree is.

## Built with

- **React 19** and **Vite**, server-rendered at build time so search engines and the first paint get real HTML
- **three.js** with a custom shader that blends the five paintings, adds parallax and a soft paper grain
- **Canvas 2D** for the rain, birds, butterflies, leaves and kites
- **GSAP ScrollTrigger** and **Lenis** for smooth, scroll-driven motion
- **Motion** (Framer Motion) for UI transitions
- **Express** to serve the site (with precompressed Brotli and gzip) and the contact form, which sends mail through [Resend](https://resend.com)

### Kept fast

- The first painting is preloaded and shown as a plain image before any WebGL starts.
- three.js and the animation layer load after the page is interactive.
- Wide or high-density screens swap in 2560px paintings in the background; phones get a portrait crop instead.
- Animations pause when the tab is hidden, and respect `prefers-reduced-motion`.

## Run it

Needs Node 20.6 or later (for `--env-file-if-exists`).

```bash
npm install
cp .env.example .env
npm run dev
```

The dev server proxies `/api` to the Express server, so to try the contact form run `npm start` in a second terminal.

For production:

```bash
npm run build
npm start
```

The site runs on <http://localhost:8787>; set `PORT` to change it.

## Settings

Everything lives in `.env`. See [`.env.example`](.env.example) for the full list.

| Variable | What it is |
| --- | --- |
| `VITE_GITHUB_URL`, `VITE_LINKEDIN_URL`, `VITE_OPENVSX_URL`, `VITE_MARKETPLACE_URL`, `VITE_SONARE_URL` | Public profile and project links |
| `VITE_RESUME_URL` | Link to the résumé PDF. Leave it empty to hide the résumé buttons |
| `VITE_SITE_URL` | The site's address, used for the share-image link |
| `RESEND_API_KEY`, `CONTACT_TO`, `CONTACT_FROM` | Contact form mail settings. Without them the form points visitors to LinkedIn |
| `PORT` | Server port |

`VITE_` values are built into the page, so rebuild after changing one, and never put a secret in one. The rest are read only by the server.

## Project layout

```
src/
  data.js          all the text: roles, projects, about
  seasons.js       season list, colours, and where the painting sits on screen
  scroll.js        maps scroll position to the season
  stage/paint.js   three.js shader that paints the background
  stage/life.js    rain, birds, butterflies, leaves and kites
  ui/              React sections, header and backdrop
server/index.js    Express server and the contact form
scripts/
  prerender.mjs    writes the server-rendered HTML and precompresses files
  remove-watermark.mjs  removes the Gemini sparkle from the source paintings
  make-paintings.sh  builds every season image (desktop, phone, 2560px, share image)
  make-masks.mjs   builds the tree masks the animations hide behind
```

### Changing the paintings

The source paintings live outside the repo, in `../paintings/` as `monsoon.png`, `green.png`, `flowering.png`, `ripe.png` and `harvest.png` (set `SRC` to use another folder).

New paintings from Gemini carry its sparkle watermark in the bottom-right corner. Remove it first; the script works out the sparkle's exact shape and opacity from the images and undoes the blend, so the painting underneath is kept:

```bash
node scripts/remove-watermark.mjs ../paintings monsoon=new-monsoon.png green=new-green.png flowering=new-flowering.png ripe=new-ripe.png harvest=new-harvest.png
```

Then rebuild the site images and tree masks:

```bash
./scripts/make-paintings.sh
node scripts/make-masks.mjs
```

All three need `ffmpeg`.

## Credits

The season paintings were generated with Google Gemini, then cleaned of its watermark, upscaled and masked for the site. Code by Rajan Kumar, with help from Claude.
