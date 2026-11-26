// Vercel Function: forwards /supershelf-proxy/* (see vercel.json) to SuperShelf
// and adds the API key on the server. Responses are streamed, so PDFs larger
// than Vercel's 4.5 MB buffered-response limit still go through.
import { Readable } from 'node:stream';
import {
  isAllowedSuperShelfRequest,
  superShelfServerConfig,
  MISSING_KEY_ERROR,
} from '../server/supershelfProxy.js';

// Request headers worth passing to SuperShelf. Everything else (cookies,
// a client-sent X-API-Key, …) is dropped.
const FORWARD_REQUEST_HEADERS = ['accept', 'content-type', 'x-viewer-token', 'range', 'user-agent'];
// Response headers worth passing back to the browser.
const FORWARD_RESPONSE_HEADERS = [
  'content-type',
  'content-length',
  'content-disposition',
  'cache-control',
  'accept-ranges',
  'content-range',
  'x-request-id',
];

export default async function handler(req, res) {
  const { apiKey, baseUrl } = superShelfServerConfig();

  // vercel.json rewrites /supershelf-proxy/:path* to ?__path=:path*
  const { __path, ...query } = req.query || {};
  const path = '/' + [].concat(__path || []).join('/').replace(/^\/+/, '');

  if (!isAllowedSuperShelfRequest(req.method, path)) {
    return res.status(404).json({ success: false, error: 'Not available through the LMS proxy' });
  }
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!apiKey) return res.status(503).json({ success: false, error: MISSING_KEY_ERROR });

  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) [].concat(v).forEach((item) => search.append(k, item));
  const target = `${baseUrl}${path}${search.toString() ? `?${search}` : ''}`;

  const headers = { 'x-api-key': apiKey };
  for (const h of FORWARD_REQUEST_HEADERS) if (req.headers[h]) headers[h] = req.headers[h];

  let body;
  if (req.method === 'POST') {
    body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {});
    headers['content-type'] = 'application/json';
  }

  let upstream;
  try {
    upstream = await fetch(target, { method: req.method, headers, body, redirect: 'manual' });
  } catch (err) {
    return res.status(502).json({ success: false, error: `Could not reach SuperShelf at ${baseUrl}` });
  }

  res.status(upstream.status);
  // fetch() decompresses gzip/br bodies, so an upstream Content-Length would be
  // the compressed size and the browser would get a truncated body. Only pass
  // it through when the upstream body was not encoded.
  const encoded = Boolean(upstream.headers.get('content-encoding'));
  for (const h of FORWARD_RESPONSE_HEADERS) {
    if (h === 'content-length' && encoded) continue;
    const v = upstream.headers.get(h);
    if (v) res.setHeader(h, v);
  }
  if (!upstream.body) return res.end();
  Readable.fromWeb(upstream.body).pipe(res);
}
