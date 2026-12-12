import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  root: 'client',
  // Relative asset URLs: the bundle is served from the plugin's dist/
  // folder, not the site root, so the board art (client/src/art, emitted
  // to dist/assets/) has to resolve next to the CSS that names it. The
  // shortcode and the e2e harness both still find ./assets/index-*.js.
  base: './',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
  },
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
