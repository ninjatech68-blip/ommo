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
//   Security (Sprint 2, docs/audit-2026-10/sprint2-security-log.md):
//        Bot check: self-hosted proof of work by default (GET /api/pow, server/bot-check.mjs).
//          POW_SECRET (HMAC key; random per process if unset), POW_DIFFICULTY (16 bits),
//          BOT_CHECK_PROVIDER=turnstile|recaptcha + BOT_CHECK_SECRET (optional extra adapter),
//          BOT_CHECK=mock (development only; production refuses to start with it).
//        Cookies are Secure with the __Secure- prefix except on plain http to localhost; HSTS and
//          CSP upgrade-insecure-requests on HTTPS (TLS socket, or X-Forwarded-Proto behind TRUST_PROXY).
//          INSECURE_DEV_COOKIES=1 drops Secure on another plain-http dev host (ignored in production).
//        HEADERS_TIMEOUT_MS (15000), REQUEST_TIMEOUT_MS (30000), UPLOAD_TIMEOUT_MS (600000),
//          KEEPALIVE_TIMEOUT_MS (5000), MAX_CONNECTIONS (1024).
//        MFA_ENCRYPTION_KEY (TOTP secrets at rest), ADMIN_MFA_REQUIRED (1 = Admins must use two-step
//          verification; default on in production, 0 turns it off).
//        /.well-known/security.txt is generated here; CSP reports go to /api/csp-report.
import { createServer } from 'node:http';
import { readFile, stat, appendFile, mkdir } from 'node:fs/promises';
import { existsSync, readFileSync, statSync, createReadStream } from 'node:fs';
import { join, normalize, extname, dirname, sep, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { SECURITY_HEADERS, CSP_REPORT_PATH } from './security-headers.mjs';
import { decorateResponse } from './transport.mjs';
import { verifierFromEnv, assertProductionVerifier } from './bot-check.mjs';
import { getAdapter } from './crm-adapter.mjs';
import { createBackend } from './backend.mjs';
import { createPartnerPortal } from './partner.mjs';
import { handleLead, mockVerifier, verifyDownload } from './leads.mjs';
import { handleUnsubscribe, privacySecret } from './privacy.mjs';
import { createAdmin } from './admin.mjs';
import { rateKey } from './auth.mjs';
import { assertRuntime, assertProductionSecrets } from './runtime-check.mjs';
import { createObservability } from './log.mjs';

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
// CSP violation report (legacy application/csp-report or Reporting API application/reports+json)
// reduced to fields that carry no personal data: directive, the blocked resource's origin or
// keyword, the document and script paths without query strings, line and column.
export function sanitizeCspReports(raw) {
  let body; try { body = JSON.parse(raw); } catch { return []; }
  const items = Array.isArray(body) ? body.filter((r) => r && r.type === 'csp-violation').map((r) => r.body || {}) : body && typeof body === 'object' && body['csp-report'] ? [body['csp-report']] : [];
  const keyword = (v) => /^(inline|eval|data|blob|self|wasm-eval|trusted-types-policy|trusted-types-sink)$/i.test(String(v));
  const origin = (v) => { if (!v) return ''; if (keyword(v)) return String(v).toLowerCase(); try { const u = new URL(String(v)); return u.protocol === 'data:' || u.protocol === 'blob:' ? u.protocol.slice(0, -1) : u.origin; } catch { return 'other'; } };
  const path = (v) => { if (!v) return ''; try { return new URL(String(v), 'http://x').pathname.slice(0, 200); } catch { return ''; } };
  const word = (v) => String(v || '').replace(/[^a-z0-9-]/gi, '').slice(0, 40);
  return items.slice(0, 10).map((r) => ({
    directive: word(r.effectiveDirective || r['effective-directive'] || String(r['violated-directive'] || '').split(' ')[0]),
    blocked: origin(r.blockedURL || r['blocked-uri']),
    page: path(r.documentURL || r['document-uri']),
    source: path(r.sourceFile || r['source-file']),
    line: Number.isFinite(Number(r.lineNumber ?? r['line-number'])) ? Number(r.lineNumber ?? r['line-number']) : null,
    column: Number.isFinite(Number(r.columnNumber ?? r['column-number'])) ? Number(r.columnNumber ?? r['column-number']) : null,
    disposition: word(r.disposition) || 'enforce',
  }));
}

// RFC 9116 security.txt. Contact goes to the site's own contact form (no mailbox to publish);
// Expires is one year after the server started.
export function securityTxt(baseUrl, startedAt = Date.now()) {
  const base = String(baseUrl).replace(/\/$/, '');
  const expires = new Date(startedAt + 365 * 24 * 60 * 60 * 1000);
  expires.setUTCHours(0, 0, 0, 0);
  return [
    `Contact: ${base}/contact/?topic=other&src=security-txt`,
    `Expires: ${expires.toISOString()}`,
    'Preferred-Languages: en',
    `Canonical: ${base}/.well-known/security.txt`,
    '',
    '# Report a security issue through the contact form (choose "Something else").',
    '# Please do not include personal or health data in the report.',
    '',
  ].join('\n');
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
    // Past the limit, answer 413 at once and discard the rest; the handler closes the
    // connection shortly after the response if the client keeps sending (see BODY_GRACE_MS).
    req.on('data', (c) => { size += c.length; if (over) return; if (size > limit) { over = true; chunks.length = 0; reject(tooLarge()); } else chunks.push(c); });
    req.on('end', () => { if (!over) resolveBody(Buffer.concat(chunks).toString('utf8')); });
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
  const DOWNLOAD_MAIL_MAX = opts.downloadMailMax ?? 120;   // download-link emails per hour, site-wide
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
  // Base of the download links emailed to visitors (PUBLIC_BASE_URL, else site.baseUrl).
  const PUBLIC_BASE = opts.publicBaseUrl || process.env.PUBLIC_BASE_URL || site.baseUrl;
  const allowedOrigins = new Set([new URL(site.baseUrl).origin, ...(opts.allowedOrigins || [])].map((o) => o.toLowerCase().replace(/\/$/, '')));
  // Admin backend (/admin, /admin-assets) and partner portal (/partner/): created on first use. opts.admin = false disables both.
  let admin = null; let partner = null;
  const PRODUCTION = opts.production ?? process.env.NODE_ENV === 'production';
  // Bot check for public forms: the self-hosted proof of work by default (server/bot-check.mjs).
  // The always-pass mock is for tests only and is refused in production.
  const verifier = opts.verifier || verifierFromEnv(process.env, { mock: mockVerifier });
  if (PRODUCTION) assertProductionVerifier(verifier);
  const pow = verifier.pow || null;
  // Leads without a proof (no JavaScript) are kept but flagged, under a stricter per-IP limit
  // and a site-wide hourly cap, so a flood without the proof of work stays small.
  const UNVERIFIED_MAX = opts.leadsUnverifiedMax ?? Math.max(2, Math.ceil(LEADS_MAX / 4));
  const UNVERIFIED_GLOBAL_MAX = opts.leadsUnverifiedGlobalMax ?? 120;
  const startedAt = Date.now();
  const POW_ISSUE_MAX = opts.powIssueMax ?? 60;              // challenges per IP per 10 minutes
  const REQUEST_MS = opts.requestTimeoutMs ?? 30 * 1000;     // whole request body, ordinary routes
  const UPLOAD_MS = opts.uploadTimeoutMs ?? 10 * 60 * 1000;  // admin upload routes
  const BODY_GRACE_MS = opts.bodyGraceMs ?? 2000;            // after an early response, then the socket is closed
  // Cookies: Secure (+ __Secure- prefix) unless the request is plain http to localhost (server/transport.mjs).
  const getAdmin = () => (admin ||= createAdmin({ dataDir: DATA, dist: DIST, privateDir: PRIVATE, log, backend: getBackend(), trustProxyHops: HOPS, production: PRODUCTION, ...(opts.admin || {}) }));
  const getPartner = () => (partner ||= createPartnerPortal({ repo: getBackend().repo, uploadsDir: getBackend().uploadsDir, trustProxyHops: HOPS, pow, log, ...(opts.partner || {}) }));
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

  // Weak validator from size and modification time; good for 304s on every static file.
  const etagOf = (st) => `W/"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`;
  const etagMatches = (header, etag) => !!header && String(header).split(',').some((t) => { const v = t.trim(); return v === '*' || v.replace(/^W\//, '') === etag.replace(/^W\//, ''); });

  async function serveFile(res, file, status = 200, req = null) {
    const st = await stat(file).catch(() => null);
    if (!st || !st.isFile()) return send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
    const ext = extname(file);
    const immutable = file.includes(`${sep}assets${sep}`) && /\.[0-9a-f]{10}\./.test(file);
    const cacheControl = immutable ? 'public, max-age=31536000, immutable' : ext === '.html' ? 'no-cache' : 'public, max-age=3600';
    const etag = etagOf(st);
    const vary = req && TEXT_EXT.test(ext) ? { Vary: 'Accept-Encoding' } : {};
    if (req && status === 200 && etagMatches(req.headers['if-none-match'], etag)) return send(res, 304, undefined, { ETag: etag, 'Cache-Control': cacheControl, ...vary });
    // Video needs byte ranges (Safari will not play without them). Streamed from disk, never read whole.
    if (req && (ext === '.mp4' || ext === '.webm')) {
      const size = st.size;
      const headers = { ...SECURITY_HEADERS, 'Content-Type': TYPES[ext], 'Accept-Ranges': 'bytes', 'Cache-Control': cacheControl, ETag: etag };
      const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      let start = 0; let end = size - 1; let code = 200;
      if (m && (m[1] || m[2])) {
        start = m[1] ? Number(m[1]) : size - Number(m[2]);
        end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
        if (start < 0) start = 0;
        if (start >= size || start > end) return send(res, 416, 'Range not satisfiable', { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Range': `bytes */${size}` });
        code = 206;
      }
      res.writeHead(code, { ...headers, 'Content-Length': size ? end - start + 1 : 0, ...(code === 206 ? { 'Content-Range': `bytes ${start}-${end}/${size}` } : {}) });
      if (req.method === 'HEAD' || !size) return res.end();
      const stream = createReadStream(file, { start, end });
      stream.on('error', () => res.destroy());
      res.on('close', () => stream.destroy());
      return stream.pipe(res);
    }
    const body = await readFile(file).catch(() => null);
    if (!body) return send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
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
      ...vary,
      'Content-Type': TYPES[ext] || 'application/octet-stream',
      'Cache-Control': cacheControl,
      ...(status === 200 ? { ETag: etag } : {}),
    });
  }
  const notFound = (res) => serveFile(res, join(DIST, '404.html'), 404);

  // Behind a reverse proxy with TRUST_PROXY unset every visitor shares the proxy's address, so one
  // abuser exhausts the sign-in and lead limits for everyone (security review SR-04). Warn once.
  let proxyWarned = false;
  const handler = async (req, res) => {
    // Body deadline per request (Node's server.requestTimeout is the long backstop set for uploads):
    // ordinary requests must finish sending within REQUEST_MS, upload routes within UPLOAD_MS.
    const uploadRoute = req.method === 'POST' && /^\/admin\/(partner-resources\/(new|\d{1,10})|cases\/[a-z0-9-]+\/image)$/.test(String(req.url).split('?')[0]);
    const bodyTimer = req.complete ? null : setTimeout(() => { if (!req.complete) req.socket?.destroy(); }, uploadRoute ? UPLOAD_MS : REQUEST_MS);
    bodyTimer?.unref?.();
    req.once('end', () => clearTimeout(bodyTimer));
    // A response sent before the body was read (413, 403, 415...): close the connection soon instead of
    // draining whatever the client keeps sending (audit 03 #16).
    res.once('finish', () => { clearTimeout(bodyTimer); if (!req.complete) setTimeout(() => { if (!req.complete) req.socket?.destroy(); }, BODY_GRACE_MS).unref?.(); });
    try {
      if (!HOPS && !proxyWarned && req.headers['x-forwarded-for']) { proxyWarned = true; log.warn?.('[server] X-Forwarded-For received but TRUST_PROXY is not set: rate limits see the proxy address, not the client. Set TRUST_PROXY to the number of proxies in front of this server.'); }
      // HSTS and upgrade-insecure-requests on HTTPS; the CSP report endpoint everywhere (server/transport.mjs).
      decorateResponse(req, res, { trustProxyHops: HOPS });
      // Fixed base: the Host header is attacker-controlled and must not affect parsing.
      const url = new URL(req.url, 'http://localhost');
      const ip = clientIp(req.headers, req.socket.remoteAddress, HOPS);

      // ---------------------------------------------------------------- health (no PII, no disk access)
      if (url.pathname === '/healthz') {
        if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { ok: false });
        return json(res, 200, { ok: true });
      }

      // ---------------------------------------------------------------- security.txt (RFC 9116), the only /.well-known/ file
      if (url.pathname === '/.well-known/security.txt') {
        if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed', { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
        return send(res, 200, req.method === 'HEAD' ? undefined : securityTxt(site.baseUrl, startedAt), { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400' });
      }

      // ---------------------------------------------------------------- bot check: a fresh proof-of-work challenge
      if (url.pathname === '/api/pow') {
        if (req.method !== 'GET') return json(res, 405, { ok: false });
        if (!pow) return json(res, 404, { ok: false });
        if (limited(ip, 'pow', POW_ISSUE_MAX, 10 * 60 * 1000)) return json(res, 429, { ok: false, error: 'rate_limited' });
        const purpose = url.searchParams.get('for') === 'partner' ? 'partner' : 'lead';
        const c = pow.issue(purpose);
        return json(res, 200, { ok: true, challenge: c.challenge, difficulty: c.difficulty, expiresAt: c.expiresAt });
      }

      // ---------------------------------------------------------------- CSP violation reports (no personal data kept)
      if (url.pathname === CSP_REPORT_PATH) {
        if (req.method !== 'POST') return json(res, 405, { ok: false });
        if (limited(ip, 'csp', 20, 60 * 1000) || limited('*', 'csp-all', 600, 60 * 60 * 1000)) return send(res, 204, '');
        const type = String(req.headers['content-type'] || '');
        if (!/application\/(csp-report|reports\+json|json)/.test(type)) return send(res, 415, 'Unsupported media type', { 'Content-Type': 'text/plain; charset=utf-8' });
        const raw = await readBody(req, 8 * 1024);
        for (const r of sanitizeCspReports(raw)) log.warn?.(`[csp] ${JSON.stringify(r)}`);
        return send(res, 204, '');
      }

      // ---------------------------------------------------------------- admin (never cached, see server/admin.mjs)
      if (opts.admin !== false && isAdminPath(url.pathname)) return getAdmin()(req, res, url, ip);
      // Draft preview, isolated from the admin session (token-scoped, sandboxed: server/admin.mjs).
      if (opts.admin !== false && (url.pathname === '/preview' || url.pathname.startsWith('/preview/'))) return getAdmin().preview(req, res, url);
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
        }, sendDownloadLink: async (r, dl) => {
          // Download links go to the visitor's address: a site-wide hourly ceiling keeps the form from being
          // used to mail-bomb third parties (the per-IP lead limit and the bot check apply first).
          if (!baseAdapter.sendDownloadLink) return;
          if (limited('*', 'download-mail', DOWNLOAD_MAIL_MAX, 60 * 60 * 1000)) { log.warn?.(`[leads] download email ceiling (${DOWNLOAD_MAIL_MAX}/h) reached: ${r.reference} stored, link not sent`); return; }
          return baseAdapter.sendDownloadLink(r, dl);
        } };
        const result = await handleLead(input, { adapter, verifier, ip, limitUnverified: () => limited(ip, 'leads-unverified', UNVERIFIED_MAX, 10 * 60 * 1000) || limited('*', 'leads-unverified-all', UNVERIFIED_GLOBAL_MAX, 60 * 60 * 1000), downloads: liveDoc('resources').downloads, secret: SECRET, baseUrl: PUBLIC_BASE, consentVersion: live.consentText.version, userAgent: req.headers['user-agent'], referer: req.headers.referer });
        if (result.spam === 'honeypot') log.log('[leads] discarded (honeypot)');
        else if (result.record) log.log(`[leads] ${result.record.reference} ${result.record.formType} -> ${result.record.route}${result.record.nurture ? ' +nurture' : ''} (grade ${result.record.grade})${result.record.spam.suspect ? ' [flagged for review]' : ''}${result.record.spam.verified === false ? ' [no proof of work]' : ''}`);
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
        // Global Privacy Control: a browser that signals an opt-out is never recorded, even if a script sends.
        if (String(req.headers['sec-gpc'] || '').trim() === '1') return send(res, 204, '');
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
      // Marketing unsubscribe (signed token, no address in the URL): server/privacy.mjs.
      if (url.pathname === '/api/unsubscribe') {
        const repo = getBackend().repo;
        return handleUnsubscribe(req, res, { url, repo, secret: privacySecret(repo), send, readBody, limited: () => limited(ip, 'unsubscribe', 30, 10 * 60 * 1000) });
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
      // The 404 page is served with a 404 status, also when requested directly.
      if (segs[1] === '404.html') return notFound(res);
      // Review-build tools never answer in production, even if a review build was deployed by mistake.
      if (PRODUCTION && (segs[1] === '__review' || segs[1] === 'design-system')) return notFound(res);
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
      if (err instanceof URIError || err.code === 'ERR_INVALID_URL') return send(res, 400, 'Bad request', { 'Content-Type': 'text/plain; charset=utf-8' });
      log.error(err);
      if (!res.headersSent) return json(res, 500, { ok: false, error: 'server_error' });
      res.end();
    }
  };
  handler.close = () => { clearInterval(pruner); admin?.close(); partner?.close(); if (backend && !opts.backend) backend.close(); };
  handler.admin = () => getAdmin();
  handler.partner = () => getPartner();
  handler.backend = () => getBackend();
  handler.verifierPow = () => pow;
  return handler;
}

// ---------------------------------------------------------------- run as a program
const samePath = (a, b) => (process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b);
const isMain = !!process.argv[1] && samePath(resolve(process.argv[1]), fileURLToPath(import.meta.url));
if (isMain) {
  assertRuntime();
  const production = process.env.NODE_ENV === 'production';
  // Production refuses to start without DOWNLOAD_SECRET, ADMIN_SESSION_SECRET and PARTNER_SESSION_SECRET
  // (32+ characters, not a placeholder, all different): server/runtime-check.mjs. Development keeps the
  // generated fallbacks stored in the database.
  assertProductionSecrets();
  // A bot check must be active: the self-hosted proof of work is the default; BOT_CHECK=mock is refused here.
  let verifier;
  try { verifier = verifierFromEnv(process.env, { mock: mockVerifier }); if (production) assertProductionVerifier(verifier); } catch (e) { console.error(`[security] ${e.message}`); process.exit(1); }
  if (!production && verifier.name === 'mock') console.warn('[security] BOT_CHECK=mock: every lead passes the bot check (development only).');
  if (production && !process.env.POW_SECRET) console.warn('[security] POW_SECRET is not set: a random key is used, so open forms need a new challenge after a restart (handled automatically).');
  const PORT = Number(process.env.PORT || 4173);
  const HOST = process.env.HOST || '127.0.0.1';
  const DATA = process.env.DATA_DIR || join(ROOT, 'local-data');
  const hops = process.env.TRUST_PROXY ? Math.max(0, parseInt(process.env.TRUST_PROXY, 10) || 0) : 0;
  // Observability (server/log.mjs, SRE squad): JSON logs, access log, counters, /healthz, /readyz, /metrics
  // (/metrics: loopback without X-Forwarded-For, or Authorization: Bearer $METRICS_TOKEN).
  let handler;
  const obs = createObservability({ dataDir: DATA, getDb: () => handler.backend().repo.db });
  handler = createHandler({
    log: obs.logger,
    dist: process.env.SITE_DIR ? resolve(ROOT, process.env.SITE_DIR) : join(ROOT, 'dist'),   // absolute SITE_DIR accepted (container)
    privateDir: process.env.SITE_DIR ? resolve(ROOT, process.env.SITE_DIR + '.private') : join(ROOT, 'private'),
    dataDir: DATA,
    leadsMax: Number(process.env.LEADS_RATE_MAX || 8),
    leadAlertsMax: Number(process.env.LEAD_ALERTS_MAX || 60),
    eventsMaxMb: Number(process.env.EVENTS_MAX_MB || 50),
    trustProxyHops: hops,
    secret: process.env.DOWNLOAD_SECRET,
    adapterName: process.env.CRM_ADAPTER === 'jsonl' ? 'jsonl' : 'db',
    retention: true,
    verifier,
    requestTimeoutMs: Number(process.env.REQUEST_TIMEOUT_MS || 30000),
    uploadTimeoutMs: Number(process.env.UPLOAD_TIMEOUT_MS || 10 * 60 * 1000),
    allowedOrigins: [`http://${HOST}:${PORT}`, `http://127.0.0.1:${PORT}`, `http://localhost:${PORT}`, ...(process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean)],
  });
  // Open the database now: imports content on first run, migrates leads.jsonl, runs lead retention (then daily).
  const backend = handler.backend();
  const server = createServer(obs.wrap(handler));
  // Slow-client limits (audit 03 #16). Headers within 15 s; a request body within 30 s, enforced per
  // request by the handler (upload routes: 10 min); requestTimeout is the backstop for uploads.
  server.headersTimeout = Number(process.env.HEADERS_TIMEOUT_MS || 15000);
  server.requestTimeout = Number(process.env.UPLOAD_TIMEOUT_MS || 10 * 60 * 1000) + 5000;
  server.keepAliveTimeout = Number(process.env.KEEPALIVE_TIMEOUT_MS || 5000);
  server.maxConnections = Number(process.env.MAX_CONNECTIONS || 1024);
  server.maxRequestsPerSocket = 1000;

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
