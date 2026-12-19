import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// Static site: relative base so the build works from any sub-path (e.g. GitHub Pages).
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // Pre-bundle the lazily imported math libraries so the dev server does not
  // discover them on first use and reload the page.
  optimizeDeps: { include: ['mathlive', '@cortex-js/compute-engine/latex-syntax'] },
  server: {
    // Keep the watcher narrow: nothing outside src/ and index.html needs HMR.
    watch: { ignored: ['**/docs/**', '**/e2e/**', '**/test-results/**', '**/playwright-report/**'] },
  },
  build: {
    target: 'es2023',
    chunkSizeWarningLimit: 1500,
  },
});
