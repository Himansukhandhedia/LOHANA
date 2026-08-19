import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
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
