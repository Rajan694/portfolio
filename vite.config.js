import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The public links live in .env (see .env.example). These defaults keep the build working without one.
const DEFAULTS = {
  VITE_GITHUB_URL: 'https://github.com/Rajan694',
  VITE_LINKEDIN_URL: 'https://www.linkedin.com/in/rajan694',
  VITE_OPENVSX_URL: 'https://open-vsx.org/namespace/rajan694',
  VITE_MARKETPLACE_URL: 'https://marketplace.visualstudio.com/publishers/rajan694',
  VITE_SONARE_URL: 'https://sonare.vip',
  VITE_RESUME_URL: '',
  VITE_SITE_URL: '',
};

// The contact form's endpoint, answered by Vite itself while developing, so npm run dev needs no second server.
// Vite loads it again after a change to server/contact.js.
const contactForm = () => ({
  name: 'contact-form',
  apply: 'serve',
  configureServer(server) {
    // the mail settings have no VITE_ prefix, so Vite leaves them out; they stay on this side
    if (existsSync('.env')) process.loadEnvFile('.env');
    server.middlewares.use(async (req, res, next) => {
      if (!req.url.startsWith('/api/')) return next();
      try {
        const { default: contact } = await server.ssrLoadModule('/server/contact.js');
        contact(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  },
});

export default defineConfig(({ mode }) => {
  // an empty or missing value in .env falls back to the default, so index.html never shows a raw %VITE_…%
  // (values already in process.env beat .env in Vite, so set the merged value there)
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  for (const [k, v] of Object.entries(DEFAULTS)) process.env[k] = env[k] || v;
  if (mode === 'production' && !process.env.VITE_SITE_URL)
    console.warn(
      '\n  VITE_SITE_URL is empty: the preview picture will not show when someone shares the link. Put the address of the site in .env.\n',
    );
  return {
    plugins: [react(), tailwindcss(), contactForm()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    build: { target: 'es2022', cssCodeSplit: true, assetsInlineLimit: 2048 },
  };
});
