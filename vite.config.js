import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    proxy: {
      // Proxy requests to the SuperShelf local API server to avoid browser CORS during development
      '/supershelf-proxy': {
        target: 'http://localhost:4000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/supershelf-proxy/, ''),
      },
    },
  },
});
