/**
 * Same-origin API proxy for Vercel deployments.
 *
 * The deployed site calls /api/* on its own origin (see frontend/.env.production).
 * vercel.json rewrites that to /api/proxy?__path=..., and this function forwards
 * the request to the live Express backend while presenting the backend's own
 * origin in the CSRF headers. That keeps cookie/Bearer auth working without
 * depending on cross-origin CORS allow-lists.
 *
 * Configure the destination with API_PROXY_TARGET (defaults to https://ethiroli.net).
 */
const TARGET = (process.env.API_PROXY_TARGET || 'https://ethiroli.net').replace(/\/+$/, '');

const HOP_BY_HOP = new Set([
  'host',
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'content-length',
  'accept-encoding',
  'x-forwarded-host',
  'x-forwarded-proto',
  'x-forwarded-for',
]);

const SKIP_RESPONSE_HEADERS = new Set([
  'connection',
  'keep-alive',
  'transfer-encoding',
  'content-encoding',
  'content-length',
  'strict-transport-security',
  'set-cookie',
]);

const queryValue = (value) => (Array.isArray(value) ? value[0] : value) || '';

export default async function handler(req, res) {
  try {
    const requestUrl = new URL(req.url || '/api', 'http://vercel.local');
    let upstreamPath = queryValue(requestUrl.searchParams.get('__path'));
    requestUrl.searchParams.delete('__path');

    if (!upstreamPath && req.query) {
      upstreamPath = queryValue(req.query.__path);
    }

    upstreamPath = String(upstreamPath).replace(/^\/+/, '');
    const search = requestUrl.searchParams.toString();
    const targetUrl = `${TARGET}/api/${upstreamPath}${search ? `?${search}` : ''}`;

    const headers = {};
    for (const [key, value] of Object.entries(req.headers || {})) {
      const lower = key.toLowerCase();
      if (HOP_BY_HOP.has(lower)) continue;
      headers[lower] = Array.isArray(value) ? value.join(', ') : value;
    }

    // Present the backend's own origin so CSRF checks accept proxied writes.
    headers.origin = TARGET;
    headers.referer = `${TARGET}/`;
    headers['accept-encoding'] = 'identity';

    let body;
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      if (req.body !== undefined && req.body !== null) {
        if (Buffer.isBuffer(req.body)) body = req.body;
        else if (typeof req.body === 'string') body = req.body;
        else body = JSON.stringify(req.body);
      } else {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        body = Buffer.concat(chunks);
      }
    }

    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers,
      body,
      redirect: 'manual',
    });

    res.status(upstream.status);
    upstream.headers.forEach((value, key) => {
      if (SKIP_RESPONSE_HEADERS.has(key.toLowerCase())) return;
      res.setHeader(key, value);
    });

    const setCookies = typeof upstream.headers.getSetCookie === 'function'
      ? upstream.headers.getSetCookie()
      : [];
    if (setCookies.length) {
      // Strip any Domain attribute so cookies bind to the Vercel host.
      res.setHeader('set-cookie', setCookies.map((cookie) => cookie.replace(/;\s*domain=[^;]*/gi, '')));
    }

    if (req.method === 'HEAD' || !upstream.body) {
      res.end();
      return;
    }

    const { Readable } = await import('node:stream');
    Readable.fromWeb(upstream.body).pipe(res);
  } catch (error) {
    res.status(502).json({
      success: false,
      message: 'Upstream API unavailable',
      code: 'PROXY_ERROR',
    });
  }
}
