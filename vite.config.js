import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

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

export default defineConfig(({ mode }) => {
  // an empty or missing value in .env falls back to the default, so index.html never shows a raw %VITE_…%
  // (values already in process.env beat .env in Vite, so set the merged value there)
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  for (const [k, v] of Object.entries(DEFAULTS)) process.env[k] = env[k] || v;
  return {
    plugins: [react()],
    build: { target: 'es2022', cssCodeSplit: true, assetsInlineLimit: 2048 },
    server: { proxy: { '/api': `http://localhost:${process.env.API_PORT || 8787}` } },
  };
});
