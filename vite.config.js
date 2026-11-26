import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // The dev proxy forwards to the SuperShelf server named in .env, so a hosted
  // SuperShelf works the same as a local one (and avoids browser CORS).
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const supershelfTarget = (env.VITE_SUPERSHELF_BASE_URL || 'http://localhost:4000').replace(/\/+$/, '');

  return {
    plugins: [react()],
    server: {
      port: 5174,
      proxy: {
        '/supershelf-proxy': {
          target: supershelfTarget,
          changeOrigin: true,
          secure: true,
          rewrite: (path) => path.replace(/^\/supershelf-proxy/, ''),
        },
      },
    },
  };
});
