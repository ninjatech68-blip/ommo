// Partner portal: /partner/login, /partner/ (resource list), /partner/r/<id>
// (file stream or link redirect after an access check), /partner/logout.
// The public sign-in form lives on the static page /partner-access/ and posts here.
//
// Sessions: separate table and cookie from the admin (ommo_partner, HttpOnly,
// SameSite=Lax, Path=/partner), 30 min idle / 8 h absolute. Sign-in is rate
// limited per IP and per account, with lockout after 5 failures. Inactive and
// expired partners cannot sign in, and their open sessions stop working.
//
// Session timeout warning (WCAG 2.2.1, final round): signed-in pages carry a dialog that
// partner-assets/partner.js opens 5 minutes before the idle sign-out, with "Stay signed in"
// (POST /partner/session/keepalive) and "Sign out". GET /partner/session/status is read-only, so
// the warning reflects activity in every tab. PARTNER_IDLE_MS (10 s to 30 min) shortens the idle
// timeout for tests.
import { createReadStream, existsSync, statSync, readFileSync } from 'node:fs';
import { join, normalize, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { html, raw } from '../src/lib/html.mjs';
import { createSessions, csrfValid, createLimiter, verifyPassword, dummyVerify, safeEqual, rateKey, hashPassword, passwordProblems, sha256, LOCK_AFTER, LOCK_MS } from './auth.mjs';
import { cookieJar } from './transport.mjs';
import { ADMIN_HEADERS, parseCookies, readForm, one } from './admin-http.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CSS = join(ROOT, 'server', 'partner-assets', 'partner.css');
const JS = join(ROOT, 'server', 'partner-assets', 'partner.js');
const FONTS = join(ROOT, 'src', 'assets', 'fonts');
export const PARTNER_COOKIE = 'ommo_partner';
export const PARTNER_IDLE_MS = 30 * 60 * 1000;
export const PARTNER_ABSOLUTE_MS = 8 * 60 * 60 * 1000;
export const PARTNER_LOGIN_ERROR = 'Sign-in failed. Check your username and password. After repeated failures sign-in is paused for 15 minutes. If your access has expired, contact your Indegene representative.';
export const TYPE_LABELS = { deck: 'Deck', demo: 'Demo', document: 'Document', other: 'Other' };

const fmtDate = (t) => (t ? new Date(Number(t)).toISOString().slice(0, 10) : '');
const fmtSize = (n) => (!n ? '' : n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
export const partnerBlocked = (p, t = Date.now()) => !p || !p.active || (p.expires_at != null && p.expires_at <= t);

// Sign-in with rate limits and lockout; every failure returns the same message.
export async function attemptPartnerLogin({ repo, username, password, ip, ipLimiter, accountLimiter, now = () => Date.now() }) {
  const fail = (reason, partnerId = null) => ({ ok: false, error: PARTNER_LOGIN_ERROR, reason, partnerId });
  const name = String(username || '').trim().toLowerCase().slice(0, 100);
  if (ipLimiter && !ipLimiter.hit(rateKey(ip))) return fail('rate_limited');
  if (accountLimiter && name && !accountLimiter.hit(name)) { await dummyVerify(password); return fail('rate_limited'); }
  const p = name ? repo.partners.byUsername(name) : null;
  if (!p) { await dummyVerify(password); return fail('unknown'); }
  if (p.locked_until && p.locked_until > now()) { await dummyVerify(password); return fail('locked', p.id); }
  if (!(await verifyPassword(password, p.password_hash))) {
    const lock = p.failed_attempts + 1 >= LOCK_AFTER ? now() + LOCK_MS : null;
    repo.partners.recordFailure(p.id, lock);
    return fail(lock ? 'locked_now' : 'bad_password', p.id);
  }
  if (!p.active) return fail('inactive', p.id);
  if (p.expires_at != null && p.expires_at <= now()) return fail('expired', p.id);
  repo.partners.recordLogin(p.id);
  return { ok: true, partner: repo.partners.byId(p.id) };
}

// ---------------------------------------------------------------- views
// The idle warning dialog (signed-in pages only). Without JavaScript it never shows.
const idleDialog = (csrf) => html`<dialog class="idle" id="idle-dialog" aria-labelledby="idle-title" aria-describedby="idle-desc">
  <div data-idle-warn>
    <h2 id="idle-title">Are you still there?</h2>
    <p id="idle-desc">You have not used the portal for a while. To keep your account safe you will be signed out in <strong data-idle-left>5 minutes</strong>.</p>
    <div class="inline-actions">
      <form method="post" action="/partner/session/keepalive" data-keepalive><input type="hidden" name="_csrf" value="${csrf}"><button class="btn" type="submit" autofocus>Stay signed in</button></form>
      <form method="post" action="/partner/logout"><input type="hidden" name="_csrf" value="${csrf}"><button class="btn btn--quiet" type="submit">Sign out</button></form>
    </div>
  </div>
  <div data-idle-ended hidden>
    <h2 id="idle-ended-title" tabindex="-1">You have been signed out</h2>
    <p>You were signed out after a period without activity. Sign in again to see your resources.</p>
    <div class="inline-actions"><a class="btn" href="/partner/login">Sign in again</a></div>
  </div>
  <p class="visually-hidden" role="status" aria-live="polite" data-idle-live></p>
</dialog>`;

function shell({ title, body, csrf = '' }) {
  return String(html`<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${title} · Indegene partner portal</title>
<link rel="icon" href="/assets/img/favicon.png" type="image/png">
<link rel="stylesheet" href="/partner/assets/partner.css">
${csrf ? raw('<script src="/partner/assets/partner.js" defer></script>') : ''}
</head>
<body${csrf ? raw(' data-session="1"') : ''}>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><a class="brand" href="/"><span class="brand__mark" aria-hidden="true"></span>Omnichannel Marketing &amp; Media Operations</a><span class="top__label">Partner portal</span></header>
<main id="main" tabindex="-1">${body}</main>
<footer class="foot"><p>Private resources for Indegene clients and partners. Do not forward links or files without permission.</p></footer>
<div id="partner-status" class="visually-hidden" role="status" aria-live="polite" aria-atomic="true"></div>
${csrf ? idleDialog(csrf) : ''}
</body>
</html>`);
}

export function loginView({ error, username = '', token }) {
  return shell({ title: 'Sign in', body: html`
<div class="auth">
  <h1>Partner portal sign-in</h1>
  <p class="muted">Private program resources for clients and partners with an Indegene account.</p>
  ${error ? html`<div class="error-summary" role="alert" id="signin-error" tabindex="-1" autofocus><h2>Sign-in failed</h2><p>${error}</p></div>` : ''}
  <form method="post" action="/partner/login" class="form" novalidate>
    <input type="hidden" name="_login" value="${token}">
    <div class="field"><label for="p-username">Username</label><input id="p-username" name="username" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="100" value="${username}"${error ? raw(' aria-describedby="signin-error"') : ''}></div>
    <div class="field"><label for="p-password">Password</label><input id="p-password" name="password" type="password" autocomplete="current-password" required maxlength="200"></div>
    <button class="btn" type="submit">Sign in</button>
  </form>
  <p>No account yet? <a href="/contact/?topic=partner-access">Request access</a></p>
</div>` });
}

export function passwordView({ csrf, forced, errors = {} }) {
  const f = (id, label, ac, help) => html`<div class="field"><label for="p-${id}">${label}</label>${help ? html`<p class="muted" id="p-${id}-help">${help}</p>` : ''}${errors[id] ? html`<p class="field__error" id="p-${id}-err">${errors[id]}</p>` : ''}<input id="p-${id}" name="${id}" type="password" autocomplete="${ac}" required maxlength="200"${raw([errors[id] ? ' aria-invalid="true"' : '', errors[id] || help ? ` aria-describedby="${[errors[id] ? `p-${id}-err` : '', help ? `p-${id}-help` : ''].filter(Boolean).join(' ')}"` : ''].join(''))}></div>`;
  const list = Object.values(errors);
  return shell({ title: forced ? 'Choose your password' : 'Change password', body: html`
<div class="auth">
  <h1>${forced ? 'Choose your password' : 'Change password'}</h1>
  <p class="muted">${forced ? 'You signed in with a one-time password. Choose your own password to continue.' : 'Other sessions for your account will be signed out.'}</p>
  ${list.length ? html`<div class="error-summary" role="alert" id="pw-errors" tabindex="-1" autofocus><h2>Check the form</h2><ul>${list.map((e) => html`<li>${e}</li>`)}</ul></div>` : ''}
  <form method="post" action="/partner/password" class="form" novalidate>
    <input type="hidden" name="_csrf" value="${csrf}">
    ${f('current', forced ? 'One-time password' : 'Current password', 'current-password')}
    ${f('password', 'New password', 'new-password', 'At least 12 characters. A passphrase of several unrelated words works well.')}
    ${f('confirm', 'Confirm new password', 'new-password')}
    <button class="btn" type="submit">Save password</button>
  </form>
  ${forced ? '' : html`<p><a href="/partner/">Back to your resources</a></p>`}
</div>`, csrf });
}

export function listView({ partner, csrf, resources }) {
  return shell({ title: 'Your resources', body: html`
<div class="head"><div><h1>Your resources</h1><p class="muted">Signed in as ${partner.name}${partner.organisation ? html`, ${partner.organisation}` : ''}${partner.expires_at ? html` · access until ${fmtDate(partner.expires_at)}` : ''}</p></div>
<div class="head__actions"><a class="btn btn--quiet" href="/partner/password">Change password</a><form method="post" action="/partner/logout"><input type="hidden" name="_csrf" value="${csrf}"><button class="btn btn--quiet" type="submit">Sign out</button></form></div></div>
${resources.length ? html`<ul class="resources">${resources.map((r) => html`<li class="resource">
  <p class="resource__type"><span class="pill">${TYPE_LABELS[r.type] || r.type}</span>${r.kind === 'file' ? html` <span class="muted">${(r.original_name || '').split('.').pop().toUpperCase()} · ${fmtSize(r.size)}</span>` : html` <span class="muted">External link</span>`}</p>
  <h2 class="resource__title">${r.title}</h2>
  ${r.description ? html`<p>${r.description}</p>` : ''}
  <p><a class="btn btn--small" href="/partner/r/${r.id}"${r.kind === 'link' ? raw(' rel="noopener noreferrer"') : ''}>${r.kind === 'file' ? 'Download' : 'Open link'}<span class="visually-hidden">: ${r.title}</span></a></p>
</li>`)}</ul>` : html`<div class="empty"><p>No resources have been shared with you yet. Your Indegene contact can add them.</p></div>`}`, csrf });
}

const notFoundView = () => shell({ title: 'Not available', body: html`<h1>This resource is not available</h1><p>It may have been removed, or it has not been shared with your account.</p><p><a href="/partner/">Back to your resources</a></p>` });

// ---------------------------------------------------------------- handler
// secureCookies: undefined = decided per request (server/transport.mjs: Secure + __Secure- prefix except plain
// http to localhost); true/false force it. pow: the proof-of-work verifier (server/bot-check.mjs). A sign-in
// without a valid proof (no JavaScript, or the private /partner/login page) is held to a stricter per-IP limit.
export function createPartnerPortal({ repo, uploadsDir, secureCookies, trustProxyHops = 0, pow = null, log = console, sessionSecret, now = () => Date.now(), loginIpMax = 20, loginAccountMax = 10, unverifiedIpMax = 8, idleMs: idleOpt }) {
  const envIdle = Number(process.env.PARTNER_IDLE_MS);
  const idleMs = idleOpt ?? (envIdle >= 10 * 1000 && envIdle <= PARTNER_IDLE_MS ? envIdle : PARTNER_IDLE_MS);
  // The warning opens this long before the idle sign-out (5 minutes, or a third of a short timeout).
  const warnMs = Math.min(5 * 60 * 1000, Math.round(idleMs / 3));
  let secret = sessionSecret || process.env.PARTNER_SESSION_SECRET;
  if (!secret) { secret = repo.settings.get('partner_session_secret'); if (!secret) { secret = randomBytes(48).toString('base64url'); repo.settings.set('partner_session_secret', secret); } }
  const sessions = createSessions({ repo, secret, idleMs, absoluteMs: PARTNER_ABSOLUTE_MS, now, store: repo.partnerSessions, users: repo.partners });
  const ipLimiter = createLimiter({ max: loginIpMax, windowMs: 15 * 60 * 1000 });
  const accountLimiter = createLimiter({ max: loginAccountMax, windowMs: 15 * 60 * 1000 });
  const unverifiedLimiter = createLimiter({ max: unverifiedIpMax, windowMs: 15 * 60 * 1000 });
  const changeLimiter = createLimiter({ max: 5, windowMs: 15 * 60 * 1000 });
  const filesDir = join(uploadsDir, 'partner');
  const timer = setInterval(() => { sessions.purge(); ipLimiter.prune(); accountLimiter.prune(); unverifiedLimiter.prune(); changeLimiter.prune(); }, 5 * 60 * 1000);
  timer.unref();

  const send = (res, status, body, headers = {}) => { res.writeHead(status, { ...ADMIN_HEADERS, ...headers }); res.end(body); };
  const page = (res, status, body, headers = {}) => send(res, status, body, { 'Content-Type': 'text/html; charset=utf-8', ...headers });
  const redirect = (res, location, headers = {}) => send(res, 303, '', { Location: location, ...headers });
  const log_ = (partnerId, resourceId, action, ip, req) => repo.accessLog.add({ partnerId, resourceId, action, ip, ua: req.headers['user-agent'] });

  // Browsers send Sec-Fetch-Site (and Origin) on form posts. A cross-site post is refused;
  // a same-origin post from the static /partner-access/ page needs no extra token.
  const sameOrigin = (req) => {
    const sfs = req.headers['sec-fetch-site'];
    if (sfs) return sfs === 'same-origin';
    const origin = req.headers.origin;
    if (!origin) return false;
    try { return new URL(origin).host === req.headers.host; } catch { return false; }
  };
  const crossSite = (req) => {
    const sfs = req.headers['sec-fetch-site'];
    if (sfs) return sfs !== 'same-origin' && sfs !== 'none';
    const origin = req.headers.origin;
    if (!origin) return false;
    try { return new URL(origin).host !== req.headers.host; } catch { return true; }
  };

  // Valid session for an active, unexpired partner, else null (blocked sessions are ended).
  const current = (value) => {
    const auth = sessions.lookup(value);
    if (!auth) return null;
    if (partnerBlocked(auth.user, now())) { sessions.destroy(value); return null; }
    return auth;
  };

  async function handle(req, res, url, ip) {
    const path = url.pathname;
    const method = req.method;
    if (path === '/partner/assets/partner.css' || path === '/partner/assets/partner.js' || /^\/partner\/assets\/fonts\/(outfit-latin-var|nunito-sans-latin-var)\.woff2$/.test(path)) {
      if (method !== 'GET' && method !== 'HEAD') return send(res, 405, '');
      const file = path.endsWith('.css') ? CSS : path.endsWith('.js') ? JS : join(FONTS, path.split('/').pop());
      const body = readFileSync(file);
      return send(res, 200, method === 'HEAD' ? undefined : body, { 'Content-Type': path.endsWith('.css') ? 'text/css; charset=utf-8' : path.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'font/woff2', 'Cache-Control': 'public, max-age=3600' });
    }
    if (method !== 'GET' && method !== 'HEAD' && method !== 'POST') return send(res, 405, '', { Allow: 'GET, HEAD, POST' });
    if (method === 'POST' && crossSite(req)) return send(res, 403, 'Cross-site request refused', { 'Content-Type': 'text/plain; charset=utf-8' });
    const cookies = parseCookies(req.headers.cookie);
    const jar = cookieJar(req, { force: secureCookies, trustProxyHops, sameSite: 'Lax', defaultPath: '/partner' });
    const cookie = (name, value, o) => jar.set(name, value, o);
    const sessionCookie = jar.read(cookies, PARTNER_COOKIE);

    if (path === '/partner/login') {
      const fresh = (error, username = '', status = 200) => {
        const token = randomBytes(24).toString('base64url');
        return page(res, status, loginView({ error, username, token }), { 'Set-Cookie': cookie('ommo_plogin', token, { path: '/partner/login' }) });
      };
      if (method !== 'POST') { if (current(sessionCookie)) return redirect(res, '/partner/'); return fresh(''); }
      const body = await readForm(req, 16 * 1024);
      const username = one(body.username).slice(0, 100);
      const tokenOk = body._login !== undefined ? safeEqual(jar.read(cookies, 'ommo_plogin'), one(body._login)) : sameOrigin(req);
      if (!tokenOk) return fresh('Your sign-in form expired. Please try again.', username, 400);
      // Bot check: the public sign-in form sends a proof of work (src/assets/js/forms.js). Without a
      // valid one (no JavaScript, or this private page) sign-in still works, under a stricter IP limit.
      if (pow) {
        const proof = one(body.pow);
        const verified = !!proof && pow.check('partner', proof).ok;
        if (!verified && !unverifiedLimiter.hit(rateKey(ip))) { log_(null, null, 'login_failed:rate_limited_unverified', ip, req); return fresh(PARTNER_LOGIN_ERROR, username, 429); }
      }
      const r = await attemptPartnerLogin({ repo, username, password: one(body.password).slice(0, 400), ip, ipLimiter, accountLimiter, now });
      if (!r.ok) { log_(r.partnerId, null, `login_failed:${r.reason}`, ip, req); return fresh(r.error, username, r.reason === 'rate_limited' ? 429 : 401); }
      if (sessionCookie) sessions.destroy(sessionCookie);
      const s = sessions.create(r.partner.id, { ip, ua: req.headers['user-agent'] });
      log_(r.partner.id, null, 'login', ip, req);
      return redirect(res, r.partner.must_change_password ? '/partner/password' : '/partner/', { 'Set-Cookie': [cookie(PARTNER_COOKIE, s.cookie), cookie('ommo_plogin', '', { path: '/partner/login', maxAge: 0 })] });
    }

    // Session status for the timeout warning (partner.js). Read-only: it does not extend the session.
    const remaining = () => {
      const id = String(sessionCookie || '').split('.')[0];
      const row = id ? repo.partnerSessions.get(sha256(id)) : null;
      return row ? Math.max(0, Math.min(row.last_seen_at + idleMs, row.expires_at) - now()) : 0;
    };
    const statusJson = (r_, status = 200) => { const left = remaining(); return send(r_, status, JSON.stringify({ signedIn: left > 0, remainingMs: left, idleMs, warnMs }), { 'Content-Type': 'application/json; charset=utf-8' }); };
    if (path === '/partner/session/status' && method === 'GET') return statusJson(res);

    const auth = current(sessionCookie);
    if (!auth && path === '/partner/session/keepalive' && method === 'POST') { req.resume(); return statusJson(res, 401); }
    if (!auth) {
      const clear = sessionCookie ? { 'Set-Cookie': cookie(PARTNER_COOKIE, '', { maxAge: 0 }) } : {};
      if (method === 'POST') return send(res, 403, 'Session expired. Sign in again.', { 'Content-Type': 'text/plain; charset=utf-8', ...clear });
      return redirect(res, '/partner/login', clear);
    }
    const { user: partner, session } = auth;

    if (path === '/partner/logout') {
      if (method !== 'POST') return redirect(res, '/partner/');
      const body = await readForm(req, 16 * 1024);
      if (!csrfValid(session, one(body._csrf))) return page(res, 403, shell({ title: 'Form expired', body: html`<h1>Form expired</h1><p><a href="/partner/">Back to your resources</a></p>` }));
      sessions.destroy(sessionCookie);
      log_(partner.id, null, 'logout', ip, req);
      return redirect(res, '/partner-access/', { 'Set-Cookie': cookie(PARTNER_COOKIE, '', { maxAge: 0 }) });
    }

    // "Stay signed in": an explicit touch (lookup only touches after 15 s), then the new status.
    if (path === '/partner/session/keepalive') {
      if (method !== 'POST') return redirect(res, '/partner/');
      const body = await readForm(req, 16 * 1024);
      if (!csrfValid(session, one(body._csrf))) return send(res, 403, JSON.stringify({ signedIn: true, error: 'csrf' }), { 'Content-Type': 'application/json; charset=utf-8' });
      repo.partnerSessions.touch(sha256(String(sessionCookie).split('.')[0]), now());
      return statusJson(res);
    }

    // Password change: forced at the first sign-in with the one-time password (and after a reset),
    // available any time from the resource list.
    const forced = !!partner.must_change_password;
    if (path === '/partner/password') {
      if (method !== 'POST') return page(res, 200, passwordView({ csrf: session.csrf, forced }));
      const body = await readForm(req, 16 * 1024);
      if (!csrfValid(session, one(body._csrf))) return page(res, 403, passwordView({ csrf: session.csrf, forced, errors: { current: 'This form expired. Reload the page and try again.' } }));
      if (!changeLimiter.hit(String(partner.id))) return page(res, 429, passwordView({ csrf: session.csrf, forced, errors: { current: 'Too many attempts. Wait 15 minutes and try again.' } }));
      const current_ = one(body.current); const password = one(body.password); const confirm = one(body.confirm);
      const errors = {};
      if (!current_ || !(await verifyPassword(current_.slice(0, 400), partner.password_hash))) errors.current = forced ? 'The one-time password is not correct.' : 'Your current password is not correct.';
      const problems = passwordProblems(password, '', [partner.username, partner.name, partner.organisation]);
      if (problems.length) errors.password = problems.join(' ');
      else if (password === current_) errors.password = 'Choose a password different from the current one.';
      if (!errors.password && password !== confirm) errors.confirm = 'The two new passwords do not match.';
      if (Object.keys(errors).length) return page(res, 422, passwordView({ csrf: session.csrf, forced, errors }));
      repo.partners.setPassword(partner.id, await hashPassword(password), false);
      // A credential change ends every session for the account and starts a new one here.
      repo.partnerSessions.deleteForUser(partner.id);
      const s = sessions.create(partner.id, { ip, ua: req.headers['user-agent'] });
      log_(partner.id, null, forced ? 'password_set' : 'password_changed', ip, req);
      return redirect(res, '/partner/', { 'Set-Cookie': cookie(PARTNER_COOKIE, s.cookie) });
    }
    if (forced) return method === 'POST' ? send(res, 403, 'Choose a new password first.', { 'Content-Type': 'text/plain; charset=utf-8' }) : redirect(res, '/partner/password');
    if (method === 'POST') return send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });

    if (path === '/partner' || path === '/partner/') {
      if (path === '/partner') return redirect(res, '/partner/');
      return page(res, 200, listView({ partner, csrf: session.csrf, resources: repo.partnerResources.forPartner(partner.id) }));
    }

    const m = /^\/partner\/r\/(\d{1,10})$/.exec(path);
    if (m) {
      const r = repo.partnerResources.accessibleBy(partner.id, Number(m[1]));
      if (!r) { if (method === 'GET') log_(partner.id, null, `denied:${m[1]}`, ip, req); return page(res, 404, notFoundView()); }
      if (r.kind === 'link') {
        let u = null; try { u = new URL(r.url); } catch { /* invalid */ }
        if (!u || !['https:', 'http:'].includes(u.protocol)) return page(res, 404, notFoundView());
        if (method === 'GET') log_(partner.id, r.id, 'open_link', ip, req);
        return send(res, 303, '', { Location: u.href, 'Referrer-Policy': 'no-referrer' });
      }
      const file = normalize(join(filesDir, String(r.file_path || '')));
      if (!r.file_path || !file.startsWith(filesDir + sep) || !existsSync(file)) { log.error?.(`[partner] file missing for resource ${r.id}`); return page(res, 404, notFoundView()); }
      const size = statSync(file).size;
      const ascii = String(r.original_name || `resource-${r.id}`).replace(/[^\x20-\x7e]/g, '_').replace(/["\\;]/g, '_');
      const headers = {
        ...ADMIN_HEADERS,
        'Content-Type': r.mime || 'application/octet-stream',
        'Content-Length': size,
        'Content-Disposition': `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(r.original_name || ascii)}`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
        'Content-Security-Policy': "default-src 'none'; sandbox",
      };
      if (method === 'HEAD') { res.writeHead(200, headers); return res.end(); }
      log_(partner.id, r.id, 'download', ip, req);
      res.writeHead(200, headers);
      const stream = createReadStream(file);
      stream.on('error', () => res.destroy());
      return stream.pipe(res);
    }
    return page(res, 404, shell({ title: 'Not found', body: html`<h1>Page not found</h1><p><a href="/partner/">Back to your resources</a></p>` }));
  }

  const handler = async (req, res, url, ip) => {
    try { return await handle(req, res, url, ip); } catch (err) {
      if (err.status === 413) return send(res, 413, 'Too large', { 'Content-Type': 'text/plain; charset=utf-8' });
      log.error?.(err);
      if (!res.headersSent) return send(res, 500, 'Server error', { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end();
    }
  };
  handler.sessions = sessions;
  handler.close = () => clearInterval(timer);
  return handler;
}
