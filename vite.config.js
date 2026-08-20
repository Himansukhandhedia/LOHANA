import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
// One source of truth for the version. `sync-version.mjs` copies it into the
// Android project, and the running app compares itself against the published
// `version.json` using the build number below.
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const buildNumber = Number(process.env.VITE_APP_BUILD || pkg.androidVersionCode || 1);

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_BUILD__: JSON.stringify(buildNumber),
  },
  plugins: [
    react(),
    tailwindcss(),
  ],
  build: {
    // Cloudflare restores a cached dist/ before building, and wrangler's setup
    // reconfigures Vite in a way that leaves the directory unemptied. Stale
    // files then get deployed — which is how a deleted _redirects kept
    // failing the deploy. The build script also removes dist/ outright.
    emptyOutDir: true,
  },
  server: {
    host: true,
    port: 3000,
  },
});
