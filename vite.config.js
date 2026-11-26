import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import {
  PROXY_PREFIX,
  isAllowedSuperShelfRequest,
  superShelfServerConfig,
  MISSING_KEY_ERROR,
} from './server/supershelfProxy.js';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load all .env values (not just VITE_*) — SUPERSHELF_API_KEY stays on the
  // server side and is only added to proxied requests, never bundled.
  const env = loadEnv(mode, process.cwd(), '');
  const { apiKey, baseUrl } = superShelfServerConfig(env);

  // Same rules as the Vercel function (api/supershelf-proxy.js), so
  // `npm run dev` and `npm run preview` behave like production.
  const supershelfProxy = {
    [PROXY_PREFIX]: {
      target: baseUrl,
      changeOrigin: true,
      secure: true,
      rewrite: (path) => path.slice(PROXY_PREFIX.length),
      bypass(req, res) {
        const path = req.url.slice(PROXY_PREFIX.length).split('?')[0];
        const reject = (status, error) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: false, error }));
          return false;
        };
        if (!isAllowedSuperShelfRequest(req.method, path)) return reject(404, 'Not available through the LMS proxy');
        if (!apiKey) return reject(503, MISSING_KEY_ERROR);
        return undefined; // continue to the proxy
      },
      configure(proxy) {
        proxy.on('proxyReq', (proxyReq) => {
          proxyReq.removeHeader('cookie');
          proxyReq.setHeader('x-api-key', apiKey);
        });
      },
    },
  };

  return {
    plugins: [react()],
    server: { port: 5174, proxy: supershelfProxy },
    preview: { port: 4174, proxy: supershelfProxy },
  };
});
