import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Every app is a page of its own. To add one: create <name>/index.html and register it here.
const APPS = ['gym', 'viajes', 'biblioteca'];

export default defineConfig({
  // Relative base so the site works under any GitHub Pages sub-path (user.github.io/<repo>/).
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        ...Object.fromEntries(APPS.map((app) => [app, resolve(__dirname, app, 'index.html')])),
      },
    },
  },
});
