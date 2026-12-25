# Rajan Kumar · Portfolio

![One rice field through five seasons, from monsoon to harvest](docs/seasons.webp)

My personal site. The page is one walk through a rice field, from monsoon to harvest. One wind blows through all of it, and your cursor (or finger) and your scrolling push that wind.

## What happens as you scroll

| Season    | In the air                                                   | Page section |
| --------- | ------------------------------------------------------------ | ------------ |
| Monsoon   | Rain, and my name standing in the paddy                      | Hello        |
| Green     | Birds, seeds                                                 | Work         |
| Flowering | Petals, butterflies, project screenshots pegged to a line    | Projects     |
| Ripe      | Falling leaves, a homemade Bluetooth dongle that comes apart | About        |
| Harvest   | Straw, and a kite that follows you                           | Contact      |

Things to try:

- Sweep the cursor over the rice, the letters or the hanging screenshots.
- Click anywhere for a gust.
- Drag the dongle to turn it.
- Click the three bars in the corner to open the sidebar.
- Press "Hear the rain". Once the first screen has gone, the same switch waits in the corner. Each season has its own: rain, frogs and thunder, then birds, then bees and a dove, then dry rice and finches, then crickets. They fade into each other as you scroll, and all of it is made in the browser, so there are no audio files.

## Built with

- **React 19** and **Vite**, rendered to HTML at build time so search engines and the first paint get the real page
- **three.js** and custom shaders for the field: instanced rice plants in front of a painted distance, water, mist, cloth, and the dongle model
- A small **fluid simulation** for the wind, which the rice, letters, cloth, leaves and kite all read
- **GSAP ScrollTrigger** and **Lenis** for scroll-driven motion
- **Motion** (Framer Motion) for the text reveals, dialogs and buttons
- **Express** to serve the site (with precompressed Brotli and gzip) and the contact form, which sends mail through [Resend](https://resend.com)

### Kept fast, and kept usable

- The first paint is a still photograph of the field's own first frame. three.js loads afterwards and fades in over it.
- Resolution and the number of rice plants drop by themselves if frames get slow.
- Drawing stops when the tab is hidden.
- With `prefers-reduced-motion` the field holds still and scrolling is the browser's own.
- Without WebGL the page shows a still of each season instead.

## Run it

Needs Node 20.19 or later (Vite 8 asks for it).

```bash
npm install
cp .env.example .env
npm run dev
```

Open <http://localhost:5173>. This runs Vite: the page updates in the browser as you save, and Vite answers the contact form too, so there is no second server. After changing `.env`, stop it and run it again.

For production:

```bash
npm run build
node --env-file-if-exists=.env server/index.js
```

The site runs on <http://localhost:8787>; set `PORT` to change it. It serves the last build, so changes show up there only after another `npm run build`.

## Settings

Everything lives in `.env`. See [`.env.example`](.env.example) for the full list.

| Variable                                                                                              | What it is                                                                    |
| ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `VITE_GITHUB_URL`, `VITE_LINKEDIN_URL`, `VITE_OPENVSX_URL`, `VITE_MARKETPLACE_URL`, `VITE_SONARE_URL` | Public profile and project links                                              |
| `VITE_RESUME_URL`                                                                                     | Link to the résumé PDF. Leave it empty to hide the résumé buttons             |
| `VITE_SITE_URL`                                                                                       | The site's address, used for the share-image link                             |
| `RESEND_API_KEY`, `CONTACT_TO`, `CONTACT_FROM`                                                        | Contact form mail settings. Without them the form points visitors to LinkedIn |
| `PORT`                                                                                                | Server port                                                                   |

`VITE_` values are built into the page, so rebuild after changing one, and never put a secret in one. The rest are read only by the server.

## Project layout

```
src/
  App.jsx           the page: backdrop, header, sections
  sections/         one folder per part of the page: hero, intro, work, projects, about, contact
  components/
    icons/          every svg drawing, one per file
    layout/         what stays on screen: backdrop, header with the sidebar, stalk
    ui/             the pieces that the sections share: Button, TextLink, Reveal, Rise, Mist, Drawer …
  hooks/            season clock, live field, phone crop, pointer wind, store
  content/
    data.js         all the text: roles, projects, about
    navigation.js   the links in the sidebar and on the stalk
    seasons.js      the five seasons: page colours, and how the rice looks in each
  lib/
    scroll.js       smooth scroll, and the map from scroll position to season and camera
    cursor.js       the ring that trails the cursor, and buttons that lean towards it
    sound.js        the sound of each season, and the fades between them
    store.js        the values that the page and the live field share
  stage/            the live field in three.js
    world.js        the canvas: camera, mist, quality steps, and the frame loop
    wind.js         the wind simulation
    field.js        painted distance, ground, water and rice
    title.js        the name standing in the field
    air.js          rain, seeds, petals, leaves, straw and the cursor's trail
    branch.js       the mango branch in the corner
    cloth.js        project screenshots on the line
    dongle3d.js     the dongle model
    kite.js         the harvest kite
  styles/index.css  Tailwind's settings: colours, breakpoints and the page's own variants
server/
  index.js          Express server for the built site
  contact.js        the contact form, used by that server and by `npm run dev`
scripts/
  prerender.mjs     writes the server-rendered HTML and precompresses files
  make-plates.sh    builds the painted backgrounds from the source paintings
  make-stills.mjs   photographs the live field for the first paint and the share image
  remove-watermark.mjs  removes the Gemini sparkle from the source paintings
```

`components/icons`, `components/layout`, `components/ui`, `content`, `hooks`, `lib` and `sections` each have an `index.js` that exports what the other folders use, so import from the folder: `import { Button, Rise } from '@/components/ui'`. Three exceptions:

- Files in the same folder import each other directly (`./CornerButton`), or the imports would go round in a circle.
- `scroll.js`, `cursor.js`, `sound.js` and `motionFeatures.js` in `lib/`, and everything in `stage/`, load after the page is up. Import those from their own file; in an `index.js` they would join the first download.
- The live field, `Backdrop.jsx` and `useSeasonClock.js` import `@/content/seasons`, or every text edit in `data.js` would restart the field while you work.

`npm run format` formats the code with Prettier, and `npm run format:check` only reports. Styles are Tailwind classes in the components. `@/` in an import means `src/`.

### Changing the look

**The paintings.** The sources live outside the repo, in `../paintings/plates/` as `monsoon.png`, `green.png`, `flowering.png`, `ripe.png` and `harvest.png` (set `SRC` to use another folder). They hold the sky, hills and far fields only. Rebuild the site images with:

```bash
bash scripts/make-plates.sh
```

**The stills.** Any change to the field's look also needs new stills, or the first paint won't match the live field. With `npm run dev -- --port 5180` running in another terminal:

```bash
node scripts/make-stills.mjs desk
node scripts/make-stills.mjs phone
node scripts/make-stills.mjs share
```

These scripts need `ffmpeg`, and the stills also need Google Chrome.

## Credits

The season paintings were generated with Google Gemini, then cleaned of its watermark and cropped for the site. Code by Rajan Kumar, with help from Claude.
