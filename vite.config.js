import { defineConfig } from 'vite';

// Relative base so the same build runs inside the iOS shell (capacitor://)
// and from any folder on a web host.
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    outDir: 'dist',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1500,
  },
  server: { host: true },
});
