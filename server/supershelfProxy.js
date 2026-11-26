// Shared rules for the SuperShelf proxy, used by the Vite dev/preview server
// (vite.config.js) and the Vercel function (api/supershelf-proxy.js).
//
// The browser calls /supershelf-proxy/<SuperShelf path>. The proxy adds the
// organization API key on the server, so the key never ships to browsers.
// Only the calls the LMS needs are forwarded, so the proxy cannot be used to
// reach any other SuperShelf endpoint with the key.

export const PROXY_PREFIX = '/supershelf-proxy';

const ALLOWED = [
  { method: 'GET', path: /^\/api\/v1\/documents\/?$/ },
  { method: 'GET', path: /^\/api\/v1\/documents\/[\w-]+\/?$/ },
  { method: 'GET', path: /^\/api\/v1\/documents\/[\w-]+\/view\/?$/ },
  { method: 'GET', path: /^\/api\/v1\/documents\/[\w-]+\/download\/?$/ },
  { method: 'POST', path: /^\/api\/v1\/tokens\/generate\/?$/ },
];

/** True when this SuperShelf path (no query string) may be proxied. */
export function isAllowedSuperShelfRequest(method, path) {
  const m = String(method || 'GET').toUpperCase();
  if (m === 'OPTIONS') return true;
  return ALLOWED.some((rule) => rule.method === m && rule.path.test(path));
}

/** Server-side settings, read from the environment (never from the browser). */
export function superShelfServerConfig(env = process.env) {
  return {
    apiKey: env.SUPERSHELF_API_KEY || '',
    baseUrl: (env.SUPERSHELF_BASE_URL || env.VITE_SUPERSHELF_BASE_URL || 'http://localhost:4000').replace(/\/+$/, ''),
  };
}

export const MISSING_KEY_ERROR =
  'SUPERSHELF_API_KEY is not set on the LMS server. Add it to .env locally, or to the Vercel project\'s Environment Variables.';
