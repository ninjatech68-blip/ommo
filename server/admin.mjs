// Admin backend: /admin/* (signed-in pages) and /admin-assets/* (CSS, JS, fonts).
// Mounted by server/server.mjs. Sessions, CSRF and lockout live in auth.mjs,
// storage in db.mjs, the case model in case-schema.mjs, builds in publish.mjs.
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname, normalize, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { SECURITY_HEADERS } from './security-headers.mjs';
import { ADMIN_CSP, ADMIN_HEADERS, parseCookies, readForm, one, many } from './admin-http.mjs';
export { ADMIN_CSP, ADMIN_HEADERS, parseCookies };
import { openDb } from './db.mjs';
import {
  SESSION_COOKIE, createSessions, csrfValid, attemptLogin, createLimiter, hashPassword, verifyPassword, passwordProblems, safeEqual, sha256, GENERIC_LOGIN_ERROR, LOCK_AFTER, LOCK_MS, IDLE_MS,
} from './auth.mjs';
import { parseCaseForm, validateCase, diffObjects, findCaseRefs, figureRefProblems, statusOf, STATUSES, isVisible, fieldLabel, figureUsage, placeNames, placeName } from './case-schema.mjs';
import { createPublisher, checkDocs, docsOf } from './publish.mjs';
import * as V from './admin-views.mjs';
import { parseMultipart, discardFiles } from './multipart.mjs';
import { leadRoutes } from './admin-leads.mjs';
import { partnerAdminRoutes, PARTNER_MAX_BYTES } from './admin-partners.mjs';
import { contentRoutes } from './admin-content.mjs';
import { mediaRoutes, MEDIA_MAX_BYTES, IMAGE_ERRORS, featuredExtras, parseFeaturedExtras } from './admin-media.mjs';
import { cookieJar } from './transport.mjs';
import { createMfa } from './mfa.mjs';
import { mfaRoute, mfaLoginPage } from './admin-mfa.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = join(ROOT, 'server', 'admin-assets');
const FONTS = join(ROOT, 'src', 'assets', 'fonts');

const ASSET_TYPES = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2' };
const SITE_TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.webm': 'video/webm', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.pdf': 'application/pdf' };

const FLASH = {
  saved: 'Draft saved. It goes live when you publish.', created: 'Case study created as a draft.', status: 'Status changed in the draft.',
  published: 'Published. The live site now shows the drafts.', rolledback: 'Rolled back. The selected release is live again.',
  preview: 'Preview built.', discarded: 'Draft discarded.', featured: 'Featured cases saved as a draft.', image: 'Image saved as a draft. It goes live when you publish.', welcome: 'Password changed. Welcome.',
};

export function createAdmin(opts = {}) {
  const DATA = opts.dataDir || join(ROOT, 'local-data');
  const production = opts.production ?? process.env.NODE_ENV === 'production';
  // Cookies are Secure (with the __Secure- prefix) on every request except plain http to localhost
  // (server/transport.mjs). opts.secureCookies true/false forces it (tests).
  const secureCookies = opts.secureCookies;
  const HOPS = opts.trustProxyHops || 0;
  const mfaRequired = opts.mfaRequired ?? (process.env.ADMIN_MFA_REQUIRED === '1' || (production && process.env.ADMIN_MFA_REQUIRED !== '0'));
  const mfaPending = new Map();   // sign-in token -> { userId, exp, tries } between the password and the code step
  const mfaLimiter = createLimiter({ max: opts.mfaMax ?? 10, windowMs: 15 * 60 * 1000 });
  const log = opts.log || console;
  // The server passes its shared backend (one database connection, mailer, lead store).
  const ownRepo = !opts.repo && !opts.backend;
  const repo = opts.repo || opts.backend?.repo || openDb({ dataDir: DATA, contentDir: opts.contentDir || join(ROOT, 'content') });
  const backend = opts.backend || { repo, mailer: { configured: false, describe: () => 'not configured' }, leadStore: { notify: async () => {}, flush: async () => {} }, uploadsDir: join(DATA, 'uploads') };
  // Two-step verification (TOTP). Admins must enrol when ADMIN_MFA_REQUIRED=1, or in production unless ADMIN_MFA_REQUIRED=0.
  const mfa = createMfa({ repo, masterKey: opts.mfaKey ?? process.env.MFA_ENCRYPTION_KEY, now: opts.now });
  let secret = opts.sessionSecret || process.env.ADMIN_SESSION_SECRET;
  if (!secret) { secret = repo.settings.get('session_secret'); if (!secret) { secret = randomBytes(48).toString('base64url'); repo.settings.set('session_secret', secret); } }
  // ADMIN_IDLE_MS shortens the idle sign-out (tests of the timeout warning); it cannot exceed 30 minutes.
  const envIdle = Number(process.env.ADMIN_IDLE_MS);
  const idleMs = opts.idleMs ?? (envIdle >= 10 * 1000 && envIdle <= IDLE_MS ? envIdle : undefined);
  const sessions = createSessions({ repo, secret, idleMs, absoluteMs: opts.absoluteMs, now: opts.now });
  // The warning dialog opens this long before the idle sign-out (5 minutes, or a third of a short timeout).
  const warnMs = Math.min(5 * 60 * 1000, Math.round(sessions.idleMs / 3));

  // Form recovery after the session ends (audit 06 P1-3, 02 #4): a POST that arrives after the idle
  // sign-out keeps its fields (never passwords or tokens) in memory for 30 minutes under a random
  // token in an HttpOnly cookie. After signing in again, the same page opens with ?restore=1 and
  // admin.js puts the values back from GET /admin/restore (same user, once).
  const STASH_MS = 30 * 60 * 1000;
  const stash = new Map();
  const lastResult = new Map();   // userId -> result of their last publish / preview / rollback (shown once)   // token -> { path, fields: [[name, value]], userId, exp }
  const RESUME_COOKIE = 'ommo_resume';
  const NO_STASH_PATH = /^\/admin\/(login|logout|account|session|restore|publish)(\/|$)/;
  const SECRET_FIELD = /^(_csrf|_login|password|current|confirm|code|step)$/;
  const pruneStash = () => { const t = Date.now(); for (const [k, v] of stash) if (v.exp <= t) stash.delete(k); while (stash.size > 500) stash.delete(stash.keys().next().value); };
  const stashFor = (token) => { const e = token && stash.get(token); return e && e.exp > Date.now() ? e : null; };
  const ipLimiter = createLimiter({ max: opts.loginIpMax ?? 20, windowMs: 15 * 60 * 1000 });
  const accountLimiter = createLimiter({ max: opts.loginAccountMax ?? 10, windowMs: 15 * 60 * 1000 });
  // Current-password checks on the Account page (security review SR-06): 5 per user per 15 minutes.
  const changeLimiter = createLimiter({ max: opts.passwordChangeMax ?? 5, windowMs: 15 * 60 * 1000 });
  const buildArgs = opts.buildArgs ?? (process.env.PUBLISH_BUILD_ARGS != null ? process.env.PUBLISH_BUILD_ARGS.split(/\s+/).filter(Boolean) : production ? ['--production'] : []);
  const publisher = createPublisher({ repo, dataDir: DATA, liveDir: opts.dist, livePrivateDir: opts.privateDir, buildArgs, buildScript: opts.buildScript, log });
  const timer = setInterval(() => { sessions.purge(); ipLimiter.prune(); accountLimiter.prune(); changeLimiter.prune(); mfaLimiter.prune(); const t = Date.now(); for (const [k, v] of mfaPending) if (v.exp <= t) mfaPending.delete(k); pruneStash(); }, 5 * 60 * 1000);
  timer.unref();

  // ---------------------------------------------------------------- responses
  const send = (res, status, body, headers = {}) => { res.writeHead(status, { ...ADMIN_HEADERS, ...headers }); res.end(body); };
  const htmlRes = (res, status, body, headers = {}) => send(res, status, body, { 'Content-Type': 'text/html; charset=utf-8', ...headers });
  const redirect = (res, location, headers = {}) => send(res, 303, '', { Location: location, ...headers });
  const notFound = (res, auth) => htmlRes(res, 404, V.errorPage({ title: 'Not found', text: 'There is no admin page at this address.', user: auth?.user, csrf: auth?.session.csrf }));
  const routeCtx = { repo, backend, send, htmlRes, redirect, notFound, log, publisher };
  const sectionRoutes = [leadRoutes(routeCtx), partnerAdminRoutes(routeCtx), contentRoutes(routeCtx), mediaRoutes(routeCtx)];

  // A cross-site POST is refused before anything else (SameSite=Strict and CSRF tokens also apply).
  const crossSite = (req) => {
    // Browsers send Sec-Fetch-Site; when present it decides. Otherwise fall back to Origin.
    const sfs = req.headers['sec-fetch-site'];
    if (sfs) return sfs !== 'same-origin' && sfs !== 'none';
    const origin = req.headers.origin;
    if (!origin) return false;   // non-browser client: the CSRF token still applies
    try { return new URL(origin).host !== req.headers.host; } catch { return true; }
  };

  async function serveAsset(res, file, types, extra = {}) {
    const ext = extname(file);
    const body = await readFile(file).catch(() => null);
    if (!body || !types[ext]) return false;
    send(res, 200, body, { 'Content-Type': types[ext], ...extra });
    return true;
  }

  // Preview isolation (final round B1, security re-audit #3). Draft pages run the site's own scripts, so they
  // must not run with the admin's credentials. A signed-in GET of /admin/preview/<path> redirects to
  // /preview/<token>/<path>: outside the admin cookie's Path=/admin, authorised by a random token bound to
  // the admin session (it stops working at sign-out, session end or after PREVIEW_TOKEN_MS), and served with
  // CSP `sandbox` without allow-same-origin, so the page runs in an opaque origin: it cannot read /admin
  // responses or send the SameSite=Strict session cookie, even if a draft carried a script.
  const PREVIEW_TOKEN_MS = 30 * 60 * 1000;
  const previewTokens = new Map();   // token -> { sid (session id hash), exp }
  const previewTokenFor = (sid) => {
    const t = Date.now();
    for (const [k, v] of previewTokens) if (v.exp <= t) previewTokens.delete(k);
    for (const [k, v] of previewTokens) if (v.sid === sid && v.exp - t > 5 * 60 * 1000) return k;
    const token = randomBytes(24).toString('base64url');
    previewTokens.set(token, { sid, exp: t + PREVIEW_TOKEN_MS });
    while (previewTokens.size > 1000) previewTokens.delete(previewTokens.keys().next().value);
    return token;
  };
  const previewTokenValid = (token) => {
    const e = previewTokens.get(token);
    if (!e || e.exp <= Date.now()) { previewTokens.delete(token); return false; }
    const s = repo.sessions.get(e.sid);
    const t = Date.now();
    if (!s || s.expires_at <= t || s.last_seen_at + sessions.idleMs <= t) { previewTokens.delete(token); return false; }
    return true;
  };
  const PREVIEW_CSP = `${SECURITY_HEADERS['Content-Security-Policy']}; sandbox allow-scripts allow-popups allow-forms`;
  const previewHeaders = (ext) => ({
    ...SECURITY_HEADERS,
    'Content-Security-Policy': PREVIEW_CSP,
    'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer',
    'Content-Type': SITE_TYPES[ext] || 'application/octet-stream',
    // The sandboxed page has an opaque origin, so its own CSS, fonts and images are cross-origin loads.
    'Cross-Origin-Resource-Policy': 'cross-origin',
    ...(ext !== '.html' ? { 'Access-Control-Allow-Origin': '*' } : {}),
  });

  // Preview pages: the review build of the drafts, links rewritten to stay inside /preview/<token>/.
  async function servePreview(req, res, rest, token) {
    const base = publisher.previewSite;
    const root = `/preview/${token}`;
    if (rest === '/__preview.css') {
      const css = await readFile(join(ASSETS, 'preview.css')).catch(() => null);
      res.writeHead(css ? 200 : 404, previewHeaders('.css'));
      return res.end(req.method === 'HEAD' ? undefined : css || '');
    }
    let p; try { p = decodeURIComponent(rest || '/'); } catch { return send(res, 400, 'Bad request'); }
    if (p.includes('\\') || p.includes('\0') || p.includes('//') || p.split('/').some((s) => s.startsWith('.'))) return send(res, 404, 'Not found');
    let file = normalize(join(base, p));
    if (!file.startsWith(base + sep) && file !== base) return send(res, 404, 'Not found');
    const st = await stat(file).catch(() => null);
    if (st?.isDirectory()) { if (!p.endsWith('/')) return send(res, 303, '', { Location: `${root}${encodeURI(p)}/`, 'Referrer-Policy': 'no-referrer' }); file = join(file, 'index.html'); }
    if (!existsSync(file)) {
      if (!existsSync(base)) return htmlRes(res, 404, V.errorPage({ title: 'No preview yet', text: 'Build a preview from the Publish page first.' }));
      file = join(base, '404.html');
    }
    const ext = extname(file);
    let body = await readFile(file).catch(() => null);
    if (!body) return send(res, 404, 'Not found');
    if (ext === '.html') {
      body = body.toString('utf8')
        .replace(/(\s(?:href|src|poster|action|data-src)=")\/(?!\/|api\/|admin)/g, `$1${root}/`)
        .replace(/(srcset="[^"]*)/g, (m) => m.replace(/(^|[\s,"])\/assets\//g, `$1${root}/assets/`))
        .replace('</head>', `<link rel="stylesheet" href="${root}/__preview.css"></head>`)
        .replace(/<\/body>/, '<p class="ommo-admin-preview" role="note">Admin preview: draft content, not live</p></body>');
    }
    res.writeHead(200, previewHeaders(ext));
    res.end(req.method === 'HEAD' ? undefined : body);
  }
  // /preview/<token>/... (mounted by server/server.mjs). No cookie is read here.
  async function previewHandler(req, res, url) {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, '', { Allow: 'GET, HEAD' });
      const m = /^\/preview\/([A-Za-z0-9_-]{32})(\/.*)?$/.exec(url.pathname);
      if (!m || !previewTokenValid(m[1])) return send(res, 404, 'Preview link expired. Open the preview again from the admin.', { 'Content-Type': 'text/plain; charset=utf-8', 'Referrer-Policy': 'no-referrer' });
      if (!m[2]) return send(res, 303, '', { Location: `/preview/${m[1]}/`, 'Referrer-Policy': 'no-referrer' });
      return await servePreview(req, res, m[2], m[1]);
    } catch (err) {
      log.error?.(err);
      if (!res.headersSent) return send(res, 500, 'Server error', { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end();
    }
  }

  // ---------------------------------------------------------------- content helpers
  const casesDraft = () => repo.content.get('case-studies')?.draft || [];
  const casesPublished = () => repo.content.get('case-studies')?.published || [];
  const servicesDraft = () => repo.content.get('services')?.draft || [];
  const ctxFor = (originalSlug) => ({ services: servicesDraft(), originalSlug });
  const saveDoc = (key, value, user, action, entityId, diff) => {
    repo.tx(() => {
      repo.content.saveDraft(key, value, user.id);
      repo.audit.add({ userId: user.id, action, entityType: key, entityId, diff });
    });
  };

  function caseWarnings(k, docs) {
    const out = validateCase(k, { cases: [], services: servicesDraft() }).warnings;
    for (const p of figureRefProblems({ ...docs, 'case-studies': [...(docs['case-studies'] || []).filter((x) => x.slug !== k.slug), k] })) {
      if (p.slug === k.slug) out.push(`${p.place || placeName(docs, p.where)} shows the figure "${p.value}", which this case no longer has. Choose its figures again on the Featured cases page before publishing.`);
    }
    return out;
  }

  function publishSummary() {
    const out = [];
    for (const p of repo.content.pending()) {
      const d = repo.content.get(p.key);
      if (p.key === 'case-studies') {
        const before = Object.fromEntries(d.published.map((k) => [k.slug, k]));
        const after = Object.fromEntries(d.draft.map((k) => [k.slug, k]));
        const items = [];
        for (const [slug, k] of Object.entries(after)) {
          if (!before[slug]) items.push(`New: ${k.cardTitle || slug} (${statusOf(k)})`);
          else if (JSON.stringify(before[slug]) !== JSON.stringify(k)) {
            const fields = Object.keys(diffObjects(before[slug], k));
            items.push(`Changed: ${k.cardTitle || slug} (${fields.map((f) => (f === 'adminStatus' ? `status → ${statusOf(k)}` : fieldLabel(f))).join(', ')})`);
          }
        }
        for (const slug of Object.keys(before)) if (!after[slug]) items.push(`Removed: ${before[slug].cardTitle || slug}`);
        out.push({ key: p.key, label: V.docLabel(p.key), text: `${items.length} case stud${items.length === 1 ? 'y' : 'ies'} changed`, items });
      } else if (Array.isArray(d.draft) && d.draft.every((x) => x && typeof x.slug === 'string')) {
        const before = Object.fromEntries((d.published || []).map((x) => [x.slug, x]));
        const items = d.draft.filter((x) => JSON.stringify(before[x.slug]) !== JSON.stringify(x)).map((x) => `Changed: ${x.name || x.slug} (${Object.keys(diffObjects(before[x.slug] || {}, x)).map(V.humanKey).join(', ')})`);
        out.push({ key: p.key, label: V.docLabel(p.key), text: `${items.length} page${items.length === 1 ? '' : 's'} changed`, items });
      } else {
        const top = Array.isArray(d.draft) ? null : Object.keys(diffObjects(d.published, d.draft));
        out.push({ key: p.key, label: V.docLabel(p.key), text: top ? `changed: ${top.map(V.humanKey).join(', ')}` : 'changed', items: [] });
      }
    }
    return out;
  }

  // Featured proof blocks: every service, plus EventOps.
  function featuredItems(docs) {
    const items = (docs.services || []).map((s) => ({ id: `svc-${s.slug}`, name: s.name, featured: s.proof?.featured || '', figures: s.proof?.figures || [], line: s.proof?.line || '', verify: s.proof?.verify || '', pending: !!s.proof?.pending }));
    const ev = docs.eventops?.featured;
    if (ev && typeof ev === 'object') items.push({ id: 'eventops', name: 'EventOps page (/eventops/)', featured: ev.featured || '', figures: ev.figures || [], line: ev.line || '', verify: ev.verify || '' });
    return items;
  }

  // ---------------------------------------------------------------- routes
  async function handle(req, res, url, ip) {
    const path = url.pathname;
    const method = req.method;

    if (path.startsWith('/admin-assets/')) {
      if (method !== 'GET' && method !== 'HEAD') return send(res, 405, '');
      const name = path.slice('/admin-assets/'.length);
      if (/^(admin\.css|admin\.js|preview\.css)$/.test(name) && await serveAsset(res, join(ASSETS, name), ASSET_TYPES, { 'Cache-Control': 'no-cache' })) return;
      const font = /^fonts\/(outfit-latin-var|nunito-sans-latin-var)\.woff2$/.exec(name);
      if (font && await serveAsset(res, join(FONTS, `${font[1]}.woff2`), ASSET_TYPES, { 'Cache-Control': 'public, max-age=86400' })) return;
      return send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
    }

    if (method !== 'GET' && method !== 'HEAD' && method !== 'POST') return send(res, 405, '', { Allow: 'GET, HEAD, POST' });
    if (method === 'POST' && crossSite(req)) return send(res, 403, 'Cross-site request refused', { 'Content-Type': 'text/plain; charset=utf-8' });
    const cookies = parseCookies(req.headers.cookie);
    const jar = cookieJar(req, { force: secureCookies, trustProxyHops: HOPS, sameSite: 'Strict', defaultPath: '/admin' });
    const cookie = (name, value, o) => jar.set(name, value, o);
    const clearCookie = (name, path) => jar.clear(name, path);
    const sessionCookie = jar.read(cookies, SESSION_COOKIE);

    // ---------- sign-in (no session needed)
    if (path === '/admin/login') {
      if (method === 'GET') {
        const existing = sessions.lookup(sessionCookie);
        if (existing) return redirect(res, '/admin');
        const token = randomBytes(24).toString('base64url');
        return htmlRes(res, 200, V.loginPage({ token, resume: !!stashFor(jar.read(cookies, RESUME_COOKIE)) }), { 'Set-Cookie': cookie('ommo_login', token, { path: '/admin/login' }) });
      }
      const body = await readForm(req, 16 * 1024);
      const token = randomBytes(24).toString('base64url');
      const again = (error, status = 401) => htmlRes(res, status, V.loginPage({ error, email: one(body.email).slice(0, 254), token }), { 'Set-Cookie': cookie('ommo_login', token, { path: '/admin/login' }) });
      if (!safeEqual(jar.read(cookies, 'ommo_login'), one(body._login))) return again('Your sign-in form expired. Please try again.', 400);
      const startSession = (u) => {
        // Rotate: drop any session presented with this request, then issue a new one.
        if (sessionCookie) sessions.destroy(sessionCookie);
        const s = sessions.create(u.id, { ip, ua: req.headers['user-agent'] });
        // Work kept from a save after the session ended: back to that page, which restores it.
        const kept = stashFor(jar.read(cookies, RESUME_COOKIE));
        const back = !u.must_change_password && kept && (kept.userId == null || kept.userId === u.id) ? `${kept.path}?restore=1` : null;
        return redirect(res, u.must_change_password ? '/admin/account' : back || '/admin', { 'Set-Cookie': [cookie(SESSION_COOKIE, s.cookie), clearCookie('ommo_login', '/admin/login'), clearCookie('ommo_mfa', '/admin/login')] });
      };

      // Second step: the code from the authenticator app (or a recovery code).
      if (one(body.step) === 'mfa') {
        const pendingId = jar.read(cookies, 'ommo_mfa');
        const p = pendingId && mfaPending.get(pendingId);
        const restart = (msg) => { if (pendingId) mfaPending.delete(pendingId); return htmlRes(res, 401, V.loginPage({ error: msg, token }), { 'Set-Cookie': [cookie('ommo_login', token, { path: '/admin/login' }), clearCookie('ommo_mfa', '/admin/login')] }); };
        if (!p || p.exp <= Date.now()) return restart('Your sign-in expired. Enter your email address and password again.');
        const u = repo.users.byId(p.userId);
        if (!u || (u.locked_until && u.locked_until > Date.now())) return restart(GENERIC_LOGIN_ERROR);
        const codeAgain = (msg, status = 401) => htmlRes(res, status, mfaLoginPage({ token, error: msg }), { 'Set-Cookie': cookie('ommo_login', token, { path: '/admin/login' }) });
        if (!mfaLimiter.hit(`login:${u.id}`)) { repo.audit.add({ userId: u.id, action: 'mfa.rate_limited', entityType: 'user', entityId: u.id }); return codeAgain('Too many attempts. Wait 15 minutes and try again.', 429); }
        const v = mfa.verify(u.id, one(body.code));
        if (!v.ok) {
          p.tries++;
          // Wrong codes count towards the same lockout as wrong passwords.
          const lock = u.failed_attempts + 1 >= LOCK_AFTER ? Date.now() + LOCK_MS : null;
          repo.users.recordFailure(u.id, lock);
          repo.audit.add({ userId: u.id, action: lock ? 'account.locked' : 'mfa.failed', entityType: 'user', entityId: u.id, diff: { ip } });
          if (lock || p.tries >= 5) return restart(GENERIC_LOGIN_ERROR);
          return codeAgain('That code is not correct. Type the newest code from your app.');
        }
        mfaPending.delete(pendingId);
        repo.users.recordLogin(u.id);
        repo.audit.add({ userId: u.id, action: 'login.success', entityType: 'user', entityId: u.id, diff: { ip, mfa: v.method, ...(v.method === 'recovery' ? { recoveryLeft: v.left } : {}) } });
        return startSession(repo.users.byId(u.id));
      }

      const r = await attemptLogin({ repo, email: one(body.email), password: one(body.password).slice(0, 400), ip, ipLimiter, accountLimiter, secondFactor: (u) => mfa.enabled(u.id) });
      if (!r.ok) return again(r.error, r.reason === 'rate_limited' ? 429 : 401);
      if (r.secondFactor) {
        const pendingId = randomBytes(24).toString('base64url');
        mfaPending.set(pendingId, { userId: r.user.id, exp: Date.now() + 5 * 60 * 1000, tries: 0 });
        return htmlRes(res, 200, mfaLoginPage({ token }), { 'Set-Cookie': [cookie('ommo_login', token, { path: '/admin/login' }), cookie('ommo_mfa', pendingId, { path: '/admin/login' })] });
      }
      return startSession(r.user);
    }

    // ---------- session status for the timeout warning (admin.js). Read-only: it does not extend
    // the session, so the warning reflects activity in every tab.
    const storedSession = () => { const id = String(sessionCookie || '').split('.')[0]; return id ? repo.sessions.get(sha256(id)) : null; };
    if (path === '/admin/session/status' && method === 'GET') {
      const row = storedSession();
      const t = Date.now();
      const remainingMs = row ? Math.max(0, Math.min(row.last_seen_at + sessions.idleMs, row.expires_at) - t) : 0;
      return send(res, 200, JSON.stringify({ signedIn: remainingMs > 0, remainingMs, idleMs: sessions.idleMs, warnMs }), { 'Content-Type': 'application/json; charset=utf-8' });
    }

    // ---------- everything else needs a session
    const expiredOwner = method === 'POST' ? storedSession()?.user_id ?? null : null;   // read before lookup deletes it
    const auth = sessions.lookup(sessionCookie);
    if (!auth) {
      const clear = sessionCookie ? [clearCookie(SESSION_COOKIE)] : [];
      if (method === 'GET' && (path === '/admin' || path === '/admin/')) return redirect(res, '/admin/login', clear.length ? { 'Set-Cookie': clear } : {});
      if (method === 'GET' && !path.startsWith('/admin/preview')) return redirect(res, '/admin/login', clear.length ? { 'Set-Cookie': clear } : {});
      if (method !== 'POST') return send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8', ...(clear.length ? { 'Set-Cookie': clear } : {}) });
      // A POST after the session ended: never a plain-text 403. Script calls get JSON; forms get a
      // page that explains, and their fields are kept to be restored after signing in again.
      if (path === '/admin/session/keepalive' || /application\/json/.test(req.headers.accept || '')) {
        req.resume();
        return send(res, 401, JSON.stringify({ signedIn: false }), { 'Content-Type': 'application/json; charset=utf-8', ...(clear.length ? { 'Set-Cookie': clear } : {}) });
      }
      if (/^multipart\/form-data/i.test(req.headers['content-type'] || '')) { req.resume(); return htmlRes(res, 401, V.sessionEndedPage({ files: true }), clear.length ? { 'Set-Cookie': clear } : {}); }
      let fields = [];
      try {
        const form = await readForm(req);
        fields = Object.entries(form).filter(([k]) => !SECRET_FIELD.test(k)).flatMap(([k, v]) => [].concat(v).map((x) => [k, String(x)]));
      } catch { /* too large: nothing kept */ }
      let kept = false;
      if (fields.length && !NO_STASH_PATH.test(path) && /^\/admin\/[a-z0-9/-]*$/.test(path)) {
        pruneStash();
        const token = randomBytes(24).toString('base64url');
        stash.set(token, { path, fields, userId: expiredOwner, exp: Date.now() + STASH_MS });
        clear.push(cookie(RESUME_COOKIE, token, { maxAge: STASH_MS / 1000 }));
        kept = true;
      }
      return htmlRes(res, 401, V.sessionEndedPage({ kept }), clear.length ? { 'Set-Cookie': clear } : {});
    }
    const { user, session } = auth;
    const csrf = session.csrf;
    let body = null;
    if (method === 'POST') {
      // File uploads (multipart) are accepted only on the routes that take them, with per-route size limits.
      // Partner resources are Admin only: an Editor's upload is refused before it is streamed to disk (SR-07).
      const uploadLimit = /^\/admin\/partner-resources\/(new|\d{1,10})$/.test(path) ? (user.role === 'admin' ? PARTNER_MAX_BYTES : 0) : /^\/admin\/cases\/[a-z0-9-]+\/image$/.test(path) ? MEDIA_MAX_BYTES : 0;
      if (/^multipart\/form-data/i.test(req.headers['content-type'] || '')) {
        if (!uploadLimit || user.must_change_password) { req.resume(); return send(res, 415, 'Uploads are not accepted here', { 'Content-Type': 'text/plain; charset=utf-8' }); }
        const { fields, files } = await parseMultipart(req, { tmpDir: join(backend.uploadsDir, 'tmp'), maxFileBytes: uploadLimit, fileFields: ['file'] });
        body = fields; body.__files = files;
      } else body = await readForm(req);
      if (!csrfValid(session, one(body._csrf))) {
        discardFiles(body.__files);
        repo.audit.add({ userId: user.id, action: 'csrf.rejected', entityType: 'route', entityId: path });
        return htmlRes(res, 403, V.errorPage({ title: 'Form expired', text: 'This form was open too long or came from another page. Go back, reload the page and try again.', user, csrf }));
      }
    }

    if (path === '/admin/logout') {
      if (method !== 'POST') return notFound(res, auth);
      sessions.destroy(sessionCookie);
      repo.audit.add({ userId: user.id, action: 'logout', entityType: 'user', entityId: user.id });
      return redirect(res, '/admin/login', { 'Set-Cookie': clearCookie(SESSION_COOKIE) });
    }

    // "Stay signed in" from the timeout warning: the lookup above already counts as activity;
    // touch explicitly so a keep-alive within 15 s of the last request still extends the session.
    if (path === '/admin/session/keepalive') {
      if (method !== 'POST') return notFound(res, auth);
      repo.sessions.touch?.(sha256(String(sessionCookie).split('.')[0]), Date.now());
      if (/application\/json/.test(req.headers.accept || '')) return send(res, 200, JSON.stringify({ signedIn: true, remainingMs: sessions.idleMs, idleMs: sessions.idleMs, warnMs }), { 'Content-Type': 'application/json; charset=utf-8' });
      return redirect(res, '/admin');
    }
    // Restore the fields kept from a save after the session ended (one time, same user, same page).
    if (path === '/admin/restore' && method === 'GET') {
      const token = jar.read(cookies, RESUME_COOKIE);
      const kept = stashFor(token);
      const ok = kept && (kept.userId == null || kept.userId === user.id) && kept.path === one(url.searchParams.get('p'));
      if (ok) { stash.delete(token); repo.audit.add({ userId: user.id, action: 'form.restored', entityType: 'route', entityId: kept.path }); }
      return send(res, 200, JSON.stringify(ok ? { path: kept.path, fields: kept.fields } : { fields: [] }), { 'Content-Type': 'application/json; charset=utf-8', ...(ok || (token && !kept) ? { 'Set-Cookie': clearCookie(RESUME_COOKIE) } : {}) });
    }

    // ---------- account (and the forced first-login password change)
    const forced = !!user.must_change_password;
    if (path === '/admin/account') {
      if (method === 'GET') return htmlRes(res, 200, V.accountPage({ user, csrf, forced, saved: url.searchParams.has('saved'), mfa: mfa.status(user.id) }));
      const errors = {};
      const current = one(body.current); const password = one(body.password); const confirm = one(body.confirm);
      if (!changeLimiter.hit(String(user.id))) {
        repo.audit.add({ userId: user.id, action: 'password.change_rate_limited', entityType: 'user', entityId: user.id });
        return htmlRes(res, 429, V.accountPage({ user, csrf, forced, errors: { current: 'Too many attempts. Wait 15 minutes and try again.' } }));
      }
      if (!current || !(await verifyPassword(current.slice(0, 400), user.password_hash))) errors.current = forced ? 'The one-time password is not correct.' : 'Your current password is not correct.';
      const problems = passwordProblems(password, user.email, [user.name]);
      if (problems.length) errors.password = problems.join(' ');
      else if (password === current) errors.password = 'Choose a password different from the current one.';
      if (!errors.password && password !== confirm) errors.confirm = 'The two new passwords do not match.';
      if (Object.keys(errors).length) return htmlRes(res, 422, V.accountPage({ user, csrf, forced, errors }));
      repo.users.setPassword(user.id, await hashPassword(password), false);
      // New session id after a credential change; every other session for the account ends.
      sessions.destroy(sessionCookie);
      repo.sessions.deleteForUser(user.id);
      const s = sessions.create(user.id, { ip, ua: req.headers['user-agent'] });
      repo.audit.add({ userId: user.id, action: 'password.changed', entityType: 'user', entityId: user.id, diff: { forced } });
      return redirect(res, forced ? '/admin?flash=welcome' : '/admin/account?saved=1', { 'Set-Cookie': cookie(SESSION_COOKIE, s.cookie) });
    }
    if (forced) return redirect(res, '/admin/account');
    // Two-step verification settings; an Admin who must enrol sees only this page until it is on.
    const mustEnroll = mfaRequired && user.role === 'admin' && !mfa.enabled(user.id);
    if (await mfaRoute(req, res, { path, method, body, user, csrf, mfa, repo, htmlRes, redirect, forced: mustEnroll, limiter: mfaLimiter })) return;
    if (mustEnroll) return redirect(res, '/admin/account/mfa');
    if (user.role !== 'admin' && user.role !== 'editor') return notFound(res, auth);
    const flash = FLASH[url.searchParams.get('flash')] || '';

    // ---------- wave-2 sections: leads and settings, partner portal, content editor, case media
    try {
      for (const route of sectionRoutes) if ((await route(req, res, { path, method, url, body, user, csrf, auth, ip })) !== false) return;
    } finally { if (body?.__files) discardFiles(body.__files); }

    // ---------- preview (signed-in only): redirect to the isolated, token-scoped /preview/<token>/ (see above)
    if (path === '/admin/preview' || path.startsWith('/admin/preview/')) {
      if (method !== 'GET' && method !== 'HEAD') return send(res, 405, '');
      const token = previewTokenFor(sha256(String(sessionCookie).split('.')[0]));
      const rest = path.slice('/admin/preview'.length) || '/';
      return redirect(res, `/preview/${token}${rest}${url.search}`);
    }

    // ---------- dashboard
    if (path === '/admin' || path === '/admin/') {
      const cases = casesDraft();
      const counts = { published: 0, unpublished: 0, archived: 0, audit: repo.audit.count(), users: repo.users.count(), leadsNew: repo.leads.countByStatus().new || 0, leadsTotal: repo.leads.count(), partners: repo.partners.count() };
      for (const k of cases) counts[statusOf(k)]++;
      return htmlRes(res, 200, V.dashboardPage({ user, csrf, last: repo.publishes.lastLive(), pending: repo.content.pending(), counts, preview: publisher.previewMeta(), flash }));
    }

    // ---------- case list
    if (path === '/admin/cases') {
      const all = casesDraft();
      const pub = Object.fromEntries(casesPublished().map((k) => [k.slug, JSON.stringify(k)]));
      const filters = { q: one(url.searchParams.get('q')).slice(0, 100), industry: one(url.searchParams.get('industry')), offering: one(url.searchParams.get('offering')), status: one(url.searchParams.get('status')) };
      const q = filters.q.toLowerCase();
      const rows = all.filter((k) => (!q || [k.slug, k.title, k.cardTitle, k.therapyArea, k.summary].join(' ').toLowerCase().includes(q))
        && (!filters.industry || k.industry === filters.industry) && (!filters.offering || (k.services || []).includes(filters.offering))
        && (!filters.status || statusOf(k) === filters.status)).map((k) => ({ k, changed: pub[k.slug] !== JSON.stringify(k) }));
      return htmlRes(res, 200, V.casesPage({ user, csrf, rows, filters, services: servicesDraft(), flash, total: all.length }));
    }

    if (path === '/admin/cases/new') {
      const blank = { adminStatus: 'unpublished', headline: [], flags: {}, region: null, usdIncremental: null, channels: [], ip: [], solutions: [], capabilities: [] };
      if (method === 'GET') return htmlRes(res, 200, V.caseEditPage({ user, csrf, k: blank, isNew: true, ctx: ctxFor(null) }));
      const all = casesDraft();
      const k = parseCaseForm(body, blank);
      const { errors } = validateCase(k, { cases: all, services: servicesDraft() });
      if (Object.keys(errors).length) return htmlRes(res, 422, V.caseEditPage({ user, csrf, k, isNew: true, errors, ctx: ctxFor(null) }));
      saveDoc('case-studies', [...all, k], user, 'case.create', k.slug, diffObjects({}, k));
      return redirect(res, `/admin/cases/${encodeURIComponent(k.slug)}?flash=created`);
    }

    const cm = /^\/admin\/cases\/([a-z0-9-]+)(\/status)?$/.exec(path);
    if (cm) {
      const slug = cm[1];
      const all = casesDraft();
      const idx = all.findIndex((k) => k.slug === slug);
      if (idx === -1) return notFound(res, auth);
      const existing = all[idx];
      const docs = docsOf(repo, 'draft');
      const live = casesPublished().some((k) => k.slug === slug && isVisible(k));
      const wasPublished = casesPublished().some((k) => k.slug === slug);
      const changed = JSON.stringify(casesPublished().find((k) => k.slug === slug)) !== JSON.stringify(existing);
      const places = placeNames(docs, findCaseRefs(docs, slug));
      const usage = { ...figureUsage(docs, slug), original: existing.headline || [] };
      const view = (extra) => V.caseEditPage({ user, csrf, k: existing, ctx: ctxFor(slug), places, usage, live, changed, warnings: caseWarnings(existing, docs), imgErr: IMAGE_ERRORS[url.searchParams.get('imgerr')] || '', ...extra });

      if (cm[2]) {   // status change
        if (method !== 'POST') return notFound(res, auth);
        const status = one(body.status);
        if (!STATUSES[status]) return redirect(res, `/admin/cases/${slug}`);
        if (status !== 'published') {
          const refs = findCaseRefs(docs, slug);
          if (refs.length) return htmlRes(res, 409, view({ errors: { slug: `This case is shown on: ${placeNames(docs, refs).join('; ')}. Choose another case there first (Featured cases page), then ${status === 'archived' ? 'archive' : 'unpublish'} it.` } }));
        }
        const next = { ...existing, adminStatus: status };
        if (status === 'published') delete next.adminStatus;
        const list = all.slice(); list[idx] = next;
        saveDoc('case-studies', list, user, `case.${status === 'published' ? 'publish' : status === 'archived' ? 'archive' : 'unpublish'}`, slug, { status: { from: statusOf(existing), to: status } });
        return redirect(res, `/admin/cases/${slug}?flash=status`);
      }

      if (method === 'GET') return htmlRes(res, 200, view({ flash }));
      const k = parseCaseForm(body, existing);
      // Without JavaScript, "Remove figure" asks for confirmation on a re-rendered form (nothing saved yet);
      // "Keep figure" goes back to the form with the input as typed.
      const removeAsk = one(body.fig_remove); const keep = one(body.fig_keep);
      if ((removeAsk !== '' || keep !== '') && !one(body.fig_remove_confirmed)) {
        const i = Number(removeAsk);
        return htmlRes(res, 200, view({ k, usage: { ...usage, confirmRemove: removeAsk !== '' && Number.isInteger(i) && i < (k.headline || []).length ? i : undefined }, warnings: [] }));
      }
      const { errors } = validateCase(k, { cases: all, services: servicesDraft(), originalSlug: slug });
      if (k.slug !== slug && wasPublished) errors.slug = 'The slug cannot change after a case has been published (its URL is live). Create a new case instead.';
      if (k.slug !== slug && findCaseRefs(docs, slug).length) errors.slug = errors.slug || 'The slug cannot change while other content refers to this case.';
      if (Object.keys(errors).length) return htmlRes(res, 422, V.caseEditPage({ user, csrf, k, errors, ctx: ctxFor(slug), places, usage, live, changed }));
      const diff = diffObjects(existing, k);
      if (!Object.keys(diff).length) return redirect(res, `/admin/cases/${encodeURIComponent(k.slug)}?flash=saved`);
      const list = all.slice(); list[idx] = k;
      saveDoc('case-studies', list, user, 'case.update', k.slug, diff);
      return redirect(res, `/admin/cases/${encodeURIComponent(k.slug)}?flash=saved`);
    }

    // ---------- featured cases
    if (path === '/admin/featured') {
      const docs = docsOf(repo, 'draft');
      const cases = docs['case-studies'] || [];
      const items = featuredItems(docs);
      if (method === 'GET') return htmlRes(res, 200, V.featuredPage({ user, csrf, items, cases, flash, extras: featuredExtras(docs) }));
      const errors = {};
      const services = structuredClone(docs.services || []);
      const eventops = structuredClone(docs.eventops || {});
      for (const it of items) {
        const slug = one(body[`${it.id}_case`]);
        const k = cases.find((x) => x.slug === slug);
        if (slug && !k) { errors[`${it.id}_case`] = 'Choose a case from the list.'; continue; }
        if (k && !isVisible(k)) errors[`${it.id}_case`] = `${k.cardTitle || slug} is ${statusOf(k)}. Publish it first or choose another case.`;
        let figures = [].concat(body[`${it.id}_figures`] || []).map(String);
        if (slug !== it.featured) figures = figures.filter((v) => (k?.headline || []).some((m) => m.value === v));
        const bad = figures.filter((v) => !(k?.headline || []).some((m) => m.value === v));
        if (bad.length) errors[`${it.id}_figures`] = `Not a figure of this case: ${bad.join(', ')}.`;
        if (figures.length > 3) errors[`${it.id}_figures`] = 'Choose 3 figures or fewer.';
        const line = one(body[`${it.id}_line`]).replace(/\s+/g, ' ').trim().slice(0, 600);
        const note = one(body[`${it.id}_verify`]).trim().slice(0, 2000);
        if (slug && !line) errors[`${it.id}_case`] = errors[`${it.id}_case`] || 'Add a proof line for the featured case.';
        const apply = (proof) => {
          const p = { ...(proof || {}) };
          if (!slug) { delete p.featured; delete p.figures; delete p.line; delete p.verify; return Object.keys(p).length ? p : undefined; }
          p.featured = slug; p.figures = figures; p.line = line;
          if (note) p.verify = note; else delete p.verify;
          if (p.pending && slug) delete p.pending;
          return p;
        };
        if (it.id === 'eventops') eventops.featured = apply(eventops.featured) || {};
        else { const s = services.find((x) => `svc-${x.slug}` === it.id); const p = apply(s.proof); if (p) s.proof = p; else delete s.proof; }
      }
      const extra = parseFeaturedExtras(body, { services, site: docs.site, cases });
      Object.assign(errors, extra.errors);
      if (Object.keys(errors).length) return htmlRes(res, 422, V.featuredPage({ user, csrf, items, cases, errors, extras: featuredExtras({ services, site: extra.site }) }));
      const siteDiff = diffObjects({ featuredCases: docs.site?.featuredCases }, { featuredCases: extra.site?.featuredCases });
      const sDiff = diffObjects(Object.fromEntries((docs.services || []).map((s) => [s.slug, s.proof])), Object.fromEntries(services.map((s) => [s.slug, s.proof])));
      const eDiff = diffObjects({ featured: docs.eventops?.featured }, { featured: eventops.featured });
      repo.tx(() => {
        if (Object.keys(sDiff).length) { repo.content.saveDraft('services', services, user.id); repo.audit.add({ userId: user.id, action: 'featured.update', entityType: 'services', entityId: 'proof', diff: sDiff }); }
        if (Object.keys(siteDiff).length && docs.site) { repo.content.saveDraft('site', extra.site, user.id); repo.audit.add({ userId: user.id, action: 'featured.update', entityType: 'site', entityId: 'featuredCases', diff: siteDiff }); }
        if (Object.keys(eDiff).length && docs.eventops) { repo.content.saveDraft('eventops', eventops, user.id); repo.audit.add({ userId: user.id, action: 'featured.update', entityType: 'eventops', entityId: 'featured', diff: eDiff }); }
      });
      return redirect(res, '/admin/featured?flash=featured');
    }

    // ---------- publish, preview build, rollback, discard
    // Progress of the running build, polled by admin.js for the Publish page's progress region.
    if (path === '/admin/publish/status' && method === 'GET') {
      return send(res, 200, JSON.stringify({ busy: publisher.isBusy(), progress: publisher.progress?.() || null }), { 'Content-Type': 'application/json; charset=utf-8' });
    }
    // The plain-language result of this user's last build is shown once after the redirect.
    const renderPublish = (status, extra = {}) => {
      const done = lastResult.get(user.id);
      const kind = { published: 'published', preview: 'preview', rolledback: 'rolledback' }[url.searchParams.get('flash')];
      const result = done && kind === done.kind ? done : null;
      if (result) lastResult.delete(user.id);
      return htmlRes(res, status, V.publishPage({ user, csrf, summary: publishSummary(), issues: checkDocs(docsOf(repo, 'draft')), history: repo.publishes.list(20), preview: publisher.previewMeta(), busy: publisher.isBusy(), flash, result, ...extra }));
    };
    const buildFailed = (r, what) => ({ title: r.error || `The ${what} failed.`, text: r.output ? `Nothing changed on the live site. The build stopped with an error${/validation/i.test(r.output) ? ' in the content checks' : ''}; the details below are for a developer. Fix the drafts, or ask for help with the build output.` : '', issues: r.issues, output: r.output ? r.output.slice(-8000) : '' });
    if (path === '/admin/publish') {
      if (method === 'GET') return renderPublish(200);
      const r = await publisher.publish({ userId: user.id, note: one(body.note).trim() });
      if (r.ok) { lastResult.set(user.id, { kind: 'published', id: r.id, ms: r.ms, changed: (r.changed || []).map(V.docLabel) }); return redirect(res, '/admin/publish?flash=published'); }
      return renderPublish(r.output ? 500 : 409, { flash: '', error: buildFailed(r, 'publish') });
    }
    if (path === '/admin/publish/preview' && method === 'POST') {
      const r = await publisher.preview({ userId: user.id });
      if (r.ok) { lastResult.set(user.id, { kind: 'preview', ms: r.ms }); return redirect(res, '/admin/publish?flash=preview'); }
      return renderPublish(500, { flash: '', error: buildFailed({ ...r, error: r.error || 'The preview build failed. The live site is unchanged.' }, 'preview build') });
    }
    if (path === '/admin/publish/rollback' && method === 'POST') {
      const r = await publisher.rollback({ userId: user.id, id: one(body.id) });
      if (r.ok) { lastResult.set(user.id, { kind: 'rolledback', id: r.id, restored: r.restored }); return redirect(res, '/admin/publish?flash=rolledback'); }
      return renderPublish(409, { flash: '', error: { title: r.error } });
    }
    if (path === '/admin/publish/discard' && method === 'POST') {
      const key = one(body.key);
      const d = repo.content.get(key);
      if (d && d.draft_json !== d.published_json) {
        repo.tx(() => { repo.content.saveDraft(key, d.published, user.id); repo.audit.add({ userId: user.id, action: 'draft.discard', entityType: key, entityId: key, diff: Array.isArray(d.draft) ? null : diffObjects(d.draft, d.published) }); });
      }
      return redirect(res, '/admin/publish?flash=discarded');
    }

    // ---------- audit
    if (path === '/admin/audit') {
      const pageNo = Math.max(1, Math.min(10000, parseInt(url.searchParams.get('page') || '1', 10) || 1));
      const rows = repo.audit.list({ limit: 51, offset: (pageNo - 1) * 50 });
      return htmlRes(res, 200, V.auditPage({ user, csrf, rows: rows.slice(0, 50), pageNo, hasMore: rows.length > 50, redact: user.role !== 'admin' }));
    }

    return notFound(res, auth);
  }

  const handler = async (req, res, url, ip) => {
    try { return await handle(req, res, url, ip); } catch (err) {
      if (err.status === 413) return send(res, 413, 'Too large', { 'Content-Type': 'text/plain; charset=utf-8' });
      log.error?.(err);
      if (!res.headersSent) return send(res, 500, 'Server error', { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end();
    }
  };
  handler.repo = repo;
  handler.preview = previewHandler;
  handler.publisher = publisher;
  handler.sessions = sessions;
  handler.close = () => { clearInterval(timer); if (ownRepo) repo.close(); };
  return handler;
}
