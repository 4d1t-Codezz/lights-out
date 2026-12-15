import { defineConfig } from 'vite';
// Relative base so the same build works from Electron (app://) and a local server.
export default defineConfig({
  base: './',
  server: { port: 5190, strictPort: true },
  build: { target: 'esnext', chunkSizeWarningLimit: 2000 },
});
