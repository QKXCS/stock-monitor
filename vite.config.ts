import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  root: 'src/renderer',
  base: './',
  build: {
    outDir: '../../dist/renderer',
    emptyOutDir: true,
  },
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname, 'src/shared'),
      '@renderer': path.resolve(__dirname, 'src/renderer'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3456',
        bypass(req) {
          const url = req.url || '';
          // Don't proxy Vite frontend source files that happen to be under /api/ path
          if (/\.(ts|tsx|js|jsx|css)(\?.*)?$/.test(url)) return false;
        },
      },
    },
  },
});
