// Local server: serves dist/, applies security headers and legacy redirects,
// and provides the lead endpoint (/api/leads, stored in SQLite, see server/lead-store.mjs),
// mock analytics (/api/events), signed downloads, a health check, the admin (/admin)
// and the partner portal (/partner/).
// Binds to 127.0.0.1 by default.
//
//   node server/server.mjs
//   Env: PORT (4173), HOST (127.0.0.1), SITE_DIR (dist), DATA_DIR (local-data),
//        LEADS_RATE_MAX (8 per 10 min), LEAD_ALERTS_MAX (60 alert emails per hour, site-wide), EVENTS_MAX_MB (50, cap on events.jsonl),
//        DOWNLOAD_SECRET (required when NODE_ENV=production), CRM_ADAPTER (db; "mock" is an alias; "jsonl" = legacy file),
//        TRUST_PROXY=<n> number of trusted reverse proxies in front of this
//          server (1 = one proxy). The client IP is then read from the n-th
//          X-Forwarded-For entry counted from the right, never the left-most
//          entry, which the client controls.
//        ALLOWED_ORIGINS  extra comma-separated origins allowed to POST to /api/*
//          (site.baseUrl and this server's own loopback origin are always allowed).
//        ADMIN_SESSION_SECRET, PARTNER_SESSION_SECRET, PUBLISH_BUILD_ARGS, ADMIN_BASE_URL,
//        SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM: see docs/backend/ADMIN.md.
//        The wave-1 dev inbox (/__local/leads, LOCAL_INBOX=1) is retired: leads are at /admin/leads.
import { createServer } from 'node:http';
import { readFile, stat, appendFile, mkdir } from 'node:fs/promises';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, normalize, extname, dirname, sep, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { SECURITY_HEADERS } from './security-headers.mjs';
import { getAdapter } from './crm-adapter.mjs';
import { createBackend } from './backend.mjs';
import { createPartnerPortal } from './partner.mjs';
import { handleLead, mockVerifier, verifyDownload } from './leads.mjs';
import { createAdmin } from './admin.mjs';
import { rateKey } from './auth.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const TEXT_EXT = /^\.(html|css|js|svg|xml|txt|json|webmanifest)$/;   // served pre-compressed when available
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.webm': 'video/webm', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.pdf': 'application/pdf' };

// Analytics: allowed events and, for all events, allowed parameter keys.
export const EVENT_NAMES = new Set(['page_view', 'cta_click', 'nav_click', 'outbound_click', 'form_start', 'form_submit', 'form_error', 'form_abandon', 'download_request', 'download_complete', 'case_view', 'case_read_75', 'case_card_click', 'case_filter', 'solution_tile_click', 'video_open', 'diagram_interact', 'faq_toggle', 'rfp_hub_view', 'scroll_depth', 'consent_update', 'offer_panel_open']);
const EVENT_KEYS = new Set(['event', 'group', 'position', 'method', 'page', 'ts', 'title', 'referrer', 'page_type', 'cta', 'case', 'solution', 'asset', 'video', 'label', 'href', 'url', 'step', 'form', 'fields', 'route', 'results', 'percent', 'analytics', 'therapy', 'stage', 'industry', 'network', 'server']);
const stripQuery = (u) => String(u).split(/[?#]/)[0];

// Keep only allow-listed events and keys; strip query strings from URL-like values.
export function sanitizeEvents(body) {
  return (Array.isArray(body?.events) ? body.events : []).slice(0, 50)
    .filter((e) => e && typeof e === 'object' && EVENT_NAMES.has(e.event))
    .map((e) => {
      const out = {};
      for (const [k, v] of Object.entries(e)) {
        if (!EVENT_KEYS.has(k) || !['string', 'number', 'boolean'].includes(typeof v)) continue;
        out[k] = typeof v === 'string' ? (['referrer', 'url', 'href', 'page'].includes(k) ? stripQuery(v) : v).slice(0, 300) : v;
      }
      return out;
    });
}

// Client IP. Behind `hops` trusted proxies, each proxy appends the address it
// saw, so the client is the hops-th entry from the right. Entries further left
// were supplied by the client and are ignored.
export function clientIp(headers, socketAddress, hops = 0) {
  const xff = headers['x-forwarded-for'];
  if (hops > 0 && xff) {
    const parts = String(xff).split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length >= hops) return parts[parts.length - hops];
  }
  return socketAddress || 'unknown';
}

// Cross-site POST check. Browsers send Sec-Fetch-Site and Origin on POST; a
// same-origin form or fetch passes, and so does a non-browser client that
// sends neither (rate limits and validation still apply to it).
export function crossSiteBlocked(headers, allowedOrigins) {
  const sfs = headers['sec-fetch-site'];
  if (sfs && sfs !== 'same-origin' && sfs !== 'none') return true;
  const origin = headers.origin;
  if (origin && !allowedOrigins.has(String(origin).toLowerCase())) return true;
  return false;
}

export function parseBody(raw, type) {
  const out = Object.create(null);
  if ((type || '').includes('application/json')) {
    const src = JSON.parse(raw || '{}');
    if (!src || typeof src !== 'object' || Array.isArray(src)) return out;
    for (const k of Object.keys(src)) if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype') out[k] = src[k];
    return out;
  }
  for (const [k, v] of new URLSearchParams(raw)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    out[k] = out[k] === undefined ? v : [].concat(out[k], v);
  }
  return out;
}
// Redirect lookup: the exact path, its encoded form, or the slash-less form of a
// retired directory URL (/what-we-do/measurement-analytics has the same target).
// Also, so old inbound links keep working in one hop (QA D9):
//   - /retired/index.html is looked up as /retired/ (not 301 to /retired/ and then 301 again);
//   - case is ignored when no exact key matches (the legacy .html host was case-insensitive).
const lowerKeys = new WeakMap();
export function findRedirect(map, pathname) {
  const has = (k) => Object.prototype.hasOwnProperty.call(map, k);
  const variants = (p) => {
    let encoded = p;
    try { encoded = encodeURI(decodeURIComponent(p)); } catch { /* malformed: exact match only */ }
    return [p, encoded, p.endsWith('/') ? null : `${p}/`];
  };
  const tries = [pathname];
  if (pathname !== '/index.html' && /\/index\.html$/i.test(pathname)) tries.push(pathname.slice(0, -'index.html'.length));
  for (const p of tries) for (const k of variants(p)) if (k && has(k)) return map[k];
  let lower = lowerKeys.get(map);
  if (!lower) { lower = new Map(); for (const k of Object.keys(map)) { const l = k.toLowerCase(); if (!lower.has(l)) lower.set(l, k); } lowerKeys.set(map, lower); }
  for (const p of tries) for (const k of variants(p)) if (k && lower.has(k.toLowerCase())) return map[lower.get(k.toLowerCase())];
  return null;
}
// Location header for a redirect. The visitor's query string is carried over (so
// ?topic= and utm_ parameters survive) and placed before any #fragment in the target.
export function redirectLocation(target, search = '') {
  if (!search || search === '?') return target;
  const hash = target.indexOf('#');
  const base = hash === -1 ? target : target.slice(0, hash);
  const frag = hash === -1 ? '' : target.slice(hash);
  return base + (base.includes('?') ? `&${search.slice(1)}` : search) + frag;
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Same-origin path for "go back" links; never an external URL.
function safeBackPath(referer) {
  try { const u = new URL(referer); return u.pathname.startsWith('/') && !u.pathname.startsWith('//') ? u.pathname : '/contact/'; } catch { return '/contact/'; }
}

async function readBody(req, limit) {
  const tooLarge = () => Object.assign(new Error('too large'), { status: 413 });
  if (Number(req.headers['content-length'] || 0) > limit) { req.resume(); return Promise.reject(tooLarge()); }
  return new Promise((resolveBody, reject) => {
    let size = 0; let over = false; const chunks = [];
    // Past the limit, keep draining (discarding) so a clean 413 can be sent.
    req.on('data', (c) => { size += c.length; if (size > limit) over = true; else if (!over) chunks.push(c); });
    req.on('end', () => (over ? reject(tooLarge()) : resolveBody(Buffer.concat(chunks).toString('utf8'))));
    req.on('error', reject);
  });
}

// Build a request handler. Everything environment-specific comes in through
// `opts`, so tests can run the real routing on an ephemeral port.
export function createHandler(opts = {}) {
  const DIST = opts.dist || join(ROOT, 'dist');
  const PRIVATE = opts.privateDir || join(ROOT, 'private');           // gated files live outside the web root
  const DATA = opts.dataDir || join(ROOT, 'local-data');
  const LEADS_MAX = opts.leadsMax ?? 8;
  // Site-wide ceiling on lead alert emails per hour (security review SR-03): past it, leads are
  // still stored (and listed in the admin inbox) but no alert is sent, so a bot flood cannot flood the inbox.
  const ALERTS_MAX = opts.leadAlertsMax ?? 60;
  const EVENTS_MAX_BYTES = (opts.eventsMaxMb ?? 50) * 1024 * 1024;
  const HOPS = opts.trustProxyHops || 0;
  const SECRET = opts.secret || randomBytes(32).toString('hex');
  const log = opts.log || console;
  // Shared backend (database, lead store, mailer): opened on first use (a lead, an admin or partner URL),
  // or at start-up by the program below, which also runs the retention job.
  let backend = opts.backend || null;
  const getBackend = () => (backend ||= createBackend({ dataDir: DATA, contentDir: join(ROOT, 'content'), log, retention: !!opts.retention, mailer: opts.mailer, adminBase: process.env.ADMIN_BASE_URL || site.baseUrl }));
  const adapterNow = () => opts.adapter || getAdapter(opts.adapterName || 'db', { dataDir: DATA, backend: opts.adapterName === 'jsonl' ? null : getBackend() });
  // Site facts and downloads as published (database), so a published consent-wording change applies at once.
  const fileDoc = (name) => JSON.parse(readFileSync(join(ROOT, 'content', `${name}.json`), 'utf8'));
  const liveDoc = (name) => {
    if (opts[name]) return opts[name];
    try { const d = getBackend().repo.content.get(name)?.published; if (d) return d; } catch (e) { log.error?.(`[server] reading published ${name} failed: ${e.message}`); }
    return fileDoc(name);
  };
  const site = opts.site || fileDoc('site');
  const allowedOrigins = new Set([new URL(site.baseUrl).origin, ...(opts.allowedOrigins || [])].map((o) => o.toLowerCase().replace(/\/$/, '')));
  // Admin backend (/admin, /admin-assets) and partner portal (/partner/): created on first use. opts.admin = false disables both.
  let admin = null; let partner = null;
  const getAdmin = () => (admin ||= createAdmin({ dataDir: DATA, dist: DIST, privateDir: PRIVATE, log, backend: getBackend(), ...(opts.admin || {}) }));
  const getPartner = () => (partner ||= createPartnerPortal({ repo: getBackend().repo, uploadsDir: getBackend().uploadsDir, secureCookies: process.env.NODE_ENV === 'production', log, ...(opts.partner || {}) }));
  const isAdminPath = (p) => p === '/admin' || p.startsWith('/admin/') || p.startsWith('/admin-assets/');
  const isPartnerPath = (p) => p === '/partner' || p.startsWith('/partner/');

  // Redirects are re-read when the build replaces _redirects.json (checked at most every 2 s).
  const redirectsFile = join(DIST, '_redirects.json');
  let redirects = {}; let redirectsMtime = -1; let redirectsChecked = 0;
  const currentRedirects = () => {
    const now = Date.now();
    if (now - redirectsChecked < 2000) return redirects;
    redirectsChecked = now;
    try {
      const m = statSync(redirectsFile).mtimeMs;
      if (m !== redirectsMtime) { redirects = JSON.parse(readFileSync(redirectsFile, 'utf8')); redirectsMtime = m; }
    } catch { redirects = {}; redirectsMtime = -1; }
    return redirects;
  };

  // Rate limiting: sliding window per IP+bucket; blocked hits are not counted; pruned every minute.
  const hits = new Map();
  const limited = (ip, bucket, max, windowMs) => {
    const key = `${bucket}|${rateKey(ip)}`;
    const now = Date.now();
    const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (list.length >= max) { hits.set(key, list); return true; }
    list.push(now);
    hits.set(key, list);
    return false;
  };
  const pruner = setInterval(() => {
    const now = Date.now();
    for (const [k, list] of hits) { const keep = list.filter((t) => now - t < 60 * 60 * 1000); keep.length ? hits.set(k, keep) : hits.delete(k); }
  }, 60 * 1000);
  pruner.unref();

  const send = (res, status, body, headers = {}) => { res.writeHead(status, { ...SECURITY_HEADERS, ...headers }); res.end(body); };
  const json = (res, status, obj) => send(res, status, JSON.stringify(obj), { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });

  async function serveFile(res, file, status = 200, req = null) {
    const body = await readFile(file).catch(() => null);
    if (!body) return send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
    const ext = extname(file);
    const immutable = file.includes(`${sep}assets${sep}`) && /\.[0-9a-f]{10}\./.test(file);
    // Video needs byte ranges (Safari will not play without them).
    if (req && (ext === '.mp4' || ext === '.webm')) {
      const headers = { ...SECURITY_HEADERS, 'Content-Type': TYPES[ext], 'Accept-Ranges': 'bytes', 'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'public, max-age=3600' };
      const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      if (m && (m[1] || m[2])) {
        let start = m[1] ? Number(m[1]) : body.length - Number(m[2]);
        const end = m[1] && m[2] ? Math.min(Number(m[2]), body.length - 1) : body.length - 1;
        if (start < 0) start = 0;
        if (start >= body.length || start > end) { res.writeHead(416, { 'Content-Range': `bytes */${body.length}` }); return res.end(); }
        res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${body.length}`, 'Content-Length': end - start + 1 });
        return res.end(req.method === 'HEAD' ? undefined : body.subarray(start, end + 1));
      }
      res.writeHead(200, { ...headers, 'Content-Length': body.length });
      return res.end(req.method === 'HEAD' ? undefined : body);
    }
    // Serve a pre-compressed copy when the browser accepts it (built by src/build.mjs).
    let out = body, enc = null;
    if (req && TEXT_EXT.test(ext)) {
      // Accept-Encoding tokens with a non-zero q value.
      const ok = new Set(String(req.headers['accept-encoding'] || '').split(',').map((x) => x.trim().split(';')).filter(([, q]) => !q || parseFloat(q.split('=')[1]) > 0).map(([t]) => t.trim().toLowerCase()));
      for (const [token, suffix] of [['br', '.br'], ['gzip', '.gz']]) {
        if (ok.has(token)) {
          const alt = await readFile(file + suffix).catch(() => null);
          if (alt) { out = alt; enc = token; break; }
        }
      }
    }
    send(res, status, req && req.method === 'HEAD' ? undefined : out, {
      ...(enc ? { 'Content-Encoding': enc } : {}),
      ...(req && TEXT_EXT.test(ext) ? { Vary: 'Accept-Encoding' } : {}),
      'Content-Type': TYPES[ext] || 'application/octet-stream',
      'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    });
  }
  const notFound = (res) => serveFile(res, join(DIST, '404.html'), 404);

  // Behind a reverse proxy with TRUST_PROXY unset every visitor shares the proxy's address, so one
  // abuser exhausts the sign-in and lead limits for everyone (security review SR-04). Warn once.
  let proxyWarned = false;
  const handler = async (req, res) => {
    try {
      if (!HOPS && !proxyWarned && req.headers['x-forwarded-for']) { proxyWarned = true; log.warn?.('[server] X-Forwarded-For received but TRUST_PROXY is not set: rate limits see the proxy address, not the client. Set TRUST_PROXY to the number of proxies in front of this server.'); }
      // Fixed base: the Host header is attacker-controlled and must not affect parsing.
      const url = new URL(req.url, 'http://localhost');
      const ip = clientIp(req.headers, req.socket.remoteAddress, HOPS);

      // ---------------------------------------------------------------- health (no PII, no disk access)
      if (url.pathname === '/healthz') {
        if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { ok: false });
        return json(res, 200, { ok: true });
      }

      // ---------------------------------------------------------------- admin (never cached, see server/admin.mjs)
      if (opts.admin !== false && isAdminPath(url.pathname)) return getAdmin()(req, res, url, ip);
      // ---------------------------------------------------------------- partner portal (sessions separate from the admin)
      if (opts.admin !== false && isPartnerPath(url.pathname)) return getPartner()(req, res, url, ip);

      // ---------------------------------------------------------------- API
      if (url.pathname === '/api/leads' || url.pathname === '/api/events') {
        if (req.method !== 'POST') return json(res, 405, { ok: false });
        if (crossSiteBlocked(req.headers, allowedOrigins)) return json(res, 403, { ok: false, error: 'cross_site_request' });
      }
      if (url.pathname === '/api/leads') {
        if (limited(ip, 'leads', LEADS_MAX, 10 * 60 * 1000)) return json(res, 429, { ok: false, error: 'rate_limited' });
        const raw = await readBody(req, 32 * 1024);
        let input;
        try { input = parseBody(raw, req.headers['content-type']); } catch { return json(res, 400, { ok: false, error: 'bad_request' }); }
        const live = liveDoc('site');
        const baseAdapter = adapterNow();
        // Alert ceiling: count every lead that would alert; past the ceiling it is stored without an email.
        const adapter = { ...baseAdapter, createLead: (r) => baseAdapter.createLead(r), notify: async (r) => {
          if (limited('*', 'lead-alerts', ALERTS_MAX, 60 * 60 * 1000)) { log.warn?.(`[leads] alert ceiling (${ALERTS_MAX}/h) reached: ${r.reference} stored without an alert`); return; }
          return baseAdapter.notify(r);
        } };
        const result = await handleLead(input, { adapter, verifier: mockVerifier, downloads: liveDoc('resources').downloads, secret: SECRET, consentVersion: live.consentText.version, userAgent: req.headers['user-agent'], referer: req.headers.referer });
        if (result.spam === 'honeypot') log.log('[leads] discarded (honeypot)');
        else if (result.record) log.log(`[leads] ${result.record.reference} ${result.record.formType} -> ${result.record.route}${result.record.nurture ? ' +nurture' : ''} (grade ${result.record.grade})${result.record.spam.suspect ? ' [flagged for review]' : ''}`);
        const wantsHtml = !(req.headers.accept || '').includes('application/json') && !(req.headers['content-type'] || '').includes('application/json');
        if (wantsHtml) {
          if (result.status === 200) return send(res, 303, '', { Location: '/thanks/' });
          return send(res, result.status, `<!doctype html><html lang="en-US"><meta charset="utf-8"><title>Check your details</title><body><h1>Some details need fixing</h1><ul>${Object.values(result.body.errors || {}).map((e) => `<li>${esc(e)}</li>`).join('')}</ul><p><a href="${esc(safeBackPath(req.headers.referer))}">Go back to the form</a></p></body></html>`, { 'Content-Type': 'text/html; charset=utf-8' });
        }
        return json(res, result.status, result.body);
      }
      if (url.pathname === '/api/events') {
        if (limited(ip, 'events', 240, 60 * 1000)) return json(res, 429, { ok: false });
        const raw = await readBody(req, 64 * 1024);
        let body; try { body = JSON.parse(raw); } catch { return json(res, 400, { ok: false }); }
        const events = sanitizeEvents(body);
        if (events.length) {
          const file = join(DATA, 'events.jsonl');
          const size = await stat(file).then((s) => s.size).catch(() => 0);
          // Local stand-in for an analytics vendor: stop appending past the cap rather than fill the disk.
          if (size < EVENTS_MAX_BYTES) { await mkdir(DATA, { recursive: true }); await appendFile(file, events.map((e) => JSON.stringify(e)).join('\n') + '\n'); }
        }
        return send(res, 204, '');
      }
      const dl = url.pathname.match(/^\/api\/download\/([a-z0-9-]+)$/);
      if (dl) {
        const asset = liveDoc('resources').downloads.find((d) => d.id === dl[1] && d.gate === 'email');
        if (!asset || !verifyDownload(SECRET, asset.id, url.searchParams.get('exp'), url.searchParams.get('sig'))) return json(res, 403, { ok: false, error: 'link_expired_or_invalid' });
        const body = await readFile(join(PRIVATE, 'downloads', asset.file));
        return send(res, 200, body, { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${asset.file}"`, 'Cache-Control': 'private, no-store' });
      }
      if (url.pathname.startsWith('/api/')) return json(res, 404, { ok: false });

      // ---------------------------------------------------------------- static
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed', { Allow: 'GET, HEAD' });
      const map = currentRedirects();
      const legacy = findRedirect(map, url.pathname);
      if (legacy) return send(res, 301, '', { Location: redirectLocation(legacy, url.search) });
      const p = decodeURIComponent(url.pathname);
      // Reject separators and encodings that could confuse path handling or produce off-site redirects.
      if (p.includes('\\') || p.includes('\0') || p.includes('//') || !p.startsWith('/')) return notFound(res);
      const segs = p.split('/').map((s) => s.toLowerCase());
      if (segs.some((seg) => seg.startsWith('.') || seg.startsWith('_redirects') || seg === '_headers' || seg === '_private')) return notFound(res);
      // One URL per page: /path/index.html -> /path/ (the canonical form).
      if (/\/index\.html$/i.test(p)) return send(res, 301, '', { Location: url.pathname.slice(0, -'index.html'.length).toLowerCase() + url.search });
      // Page URLs are lower case: /WHAT-WE-DO/ goes to /what-we-do/ in one hop (assets keep their exact names).
      if (p !== p.toLowerCase() && !p.startsWith('/assets/') && !p.startsWith('/downloads/')) {
        const low = p.toLowerCase();
        const lt = normalize(join(DIST, low));
        if (lt.startsWith(DIST + sep) && (existsSync(join(lt, 'index.html')) || (low.endsWith('.html') && existsSync(lt)))) return send(res, 301, '', { Location: encodeURI(low.endsWith('/') || low.endsWith('.html') ? low : `${low}/`) + url.search });
      }
      const target = normalize(join(DIST, p));
      if (!target.startsWith(DIST + sep) && target !== DIST) return notFound(res);
      let file = target;
      const st = await stat(file).catch(() => null);
      if (st && st.isDirectory()) {
        if (!p.endsWith('/')) return send(res, 301, '', { Location: url.pathname + '/' + url.search });
        file = join(file, 'index.html');
      }
      if (!existsSync(file)) return notFound(res);
      return serveFile(res, file, 200, req);
    } catch (err) {
      if (err.status === 413) return json(res, 413, { ok: false, error: 'payload_too_large' });
      if (err instanceof URIError || err.code === 'ERR_INVALID_URL') return send(res, 400, 'Bad request');
      log.error(err);
      if (!res.headersSent) return json(res, 500, { ok: false, error: 'server_error' });
      res.end();
    }
  };
  handler.close = () => { clearInterval(pruner); admin?.close(); partner?.close(); if (backend && !opts.backend) backend.close(); };
  handler.admin = () => getAdmin();
  handler.partner = () => getPartner();
  handler.backend = () => getBackend();
  return handler;
}

// ---------------------------------------------------------------- run as a program
const samePath = (a, b) => (process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b);
const isMain = !!process.argv[1] && samePath(resolve(process.argv[1]), fileURLToPath(import.meta.url));
if (isMain) {
  const production = process.env.NODE_ENV === 'production';
  if (production && !process.env.DOWNLOAD_SECRET) {
    console.error('DOWNLOAD_SECRET must be set in production (download links must survive restarts and work across instances).');
    process.exit(1);
  }
  // Production configuration checks (security review SR-03, SR-11).
  if (production) {
    for (const k of ['ADMIN_SESSION_SECRET', 'PARTNER_SESSION_SECRET']) if (!process.env[k] || process.env[k].length < 32) console.warn(`[security] ${k} is not set (32+ characters): a generated key stored in the database is used. Set it from the secret store.`);
    console.warn('[security] The lead bot check is the mock verifier (always passes). Wire Turnstile or reCAPTCHA Enterprise into server/leads.mjs before launch.');
  }
  const PORT = Number(process.env.PORT || 4173);
  const HOST = process.env.HOST || '127.0.0.1';
  const DATA = process.env.DATA_DIR || join(ROOT, 'local-data');
  const hops = process.env.TRUST_PROXY ? Math.max(0, parseInt(process.env.TRUST_PROXY, 10) || 0) : 0;
  const handler = createHandler({
    dist: process.env.SITE_DIR ? join(ROOT, process.env.SITE_DIR) : join(ROOT, 'dist'),
    privateDir: process.env.SITE_DIR ? join(ROOT, process.env.SITE_DIR + '.private') : join(ROOT, 'private'),
    dataDir: DATA,
    leadsMax: Number(process.env.LEADS_RATE_MAX || 8),
    leadAlertsMax: Number(process.env.LEAD_ALERTS_MAX || 60),
    eventsMaxMb: Number(process.env.EVENTS_MAX_MB || 50),
    trustProxyHops: hops,
    secret: process.env.DOWNLOAD_SECRET,
    adapterName: process.env.CRM_ADAPTER === 'jsonl' ? 'jsonl' : 'db',
    retention: true,
    allowedOrigins: [`http://${HOST}:${PORT}`, `http://127.0.0.1:${PORT}`, `http://localhost:${PORT}`, ...(process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean)],
  });
  // Open the database now: imports content on first run, migrates leads.jsonl, runs lead retention (then daily).
  const backend = handler.backend();
  const server = createServer(handler);

  // Crash on programming errors: log, then exit so the supervisor restarts a clean process.
  process.on('unhandledRejection', (e) => { console.error('[fatal] unhandledRejection', e); process.exit(1); });
  process.on('uncaughtException', (e) => { console.error('[fatal] uncaughtException', e); process.exit(1); });
  // Graceful shutdown: stop accepting connections, let in-flight requests finish (10 s cap).
  const shutdown = (sig) => {
    console.log(`[server] ${sig} received, closing`);
    handler.close();
    server.close(() => process.exit(0));
    server.closeIdleConnections?.();
    setTimeout(() => process.exit(0), 10000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  server.listen(PORT, HOST, () => {
    console.log(`Local site: http://${HOST}:${PORT}/   (health: /healthz)`);
    console.log(`Leads: ${process.env.CRM_ADAPTER === 'jsonl' ? 'local file (legacy jsonl)' : 'database'} · admin inbox http://${HOST}:${PORT}/admin/leads · email alerts: ${backend.mailer.configured ? backend.mailer.describe() : 'not configured (logged to the outbox)'}`);
    if (process.env.LOCAL_INBOX) console.warn('LOCAL_INBOX is retired: leads are in the admin at /admin/leads.');
  });
}
