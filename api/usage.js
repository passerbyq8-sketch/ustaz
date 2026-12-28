import { applyCorsOrigin, ALLOWED_ORIGINS, checkUsageLimit } from '../lib/ratelimit.js';
import { validUsageEvent, writeUsage } from '../lib/usage.js';

// Anonymous, best effort and deliberately silent. Never read an account, IP or user-agent.
// PANEL 2026-12-28: AN IPHONE NAMES ITS OWN PAGE "null". The site sends Referrer-Policy: no-referrer (SEC-006, live since
// 6 November), and under that policy WebKit writes `Origin: null` on a Beacon where Chromium writes the real origin. The
// list below then dropped every iPhone event: 168 app opens on 5 November, 0 on every day read after it. A null origin is
// ours when the browser itself says the request is same-origin (Sec-Fetch-Site, which no page can set) or says nothing.
function ownOrigin(headers = {}) {
  const origin = headers.origin;
  if (!origin || ALLOWED_ORIGINS.includes(origin)) return true;
  const site = headers['sec-fetch-site'];
  return origin === 'null' && (site === undefined || site === 'same-origin');
}

export async function handleUsage(req, res, { limit = checkUsageLimit, write = writeUsage } = {}) {
  res.setHeader('Cache-Control', 'no-store');
  applyCorsOrigin(req, res);
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).end();
  }
  try {
    if (!ownOrigin(req.headers)) return res.status(204).end();
    let body = req.body;
    if (typeof body === 'string') {
      if (body.length > 256) return res.status(204).end();
      body = JSON.parse(body);
    }
    if (!validUsageEvent(body)) return res.status(204).end();
    const allowed = await limit(body.anon);
    if (allowed.ok) await write(body);
  } catch { /* No request content or identifying header is ever logged. */ }
  return res.status(204).end();
}

export default handleUsage;
