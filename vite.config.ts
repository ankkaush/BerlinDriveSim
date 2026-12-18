import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
  // Served from this machine: one file of about 370 kB gzipped, mostly Three.js, loads at once.
  build: { chunkSizeWarningLimit: 1500 },
});
