// Sprint 2 security tests (docs/audit-2026-10/sprint2-security-log.md):
// self-hosted bot check, secure-by-default transport, server hardening, CSP reporting,
// least privilege, admin two-step verification, password deny-list, partner forced
// password change, image metadata stripping and the SBOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { createServer, request } from 'node:http';
import { connect } from 'node:net';
import { mkdtempSync, writeFileSync, rmSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { hashPassword, passwordProblems } from '../server/auth.mjs';
import { createPow, createLeadVerifier, createTurnstileVerifier, createRecaptchaVerifier, assertProductionVerifier, leadingZeroBits } from '../server/bot-check.mjs';
import { mockVerifier } from '../server/leads.mjs';
import { cookieSecure, cookieJar, requestIsHttps, isLoopbackHost } from '../server/transport.mjs';
import { CSP, HTTPS_ONLY_HEADERS, SECURITY_HEADERS } from '../server/security-headers.mjs';
import { ADMIN_CSP } from '../server/admin-http.mjs';
import { base32Encode, base32Decode, hotp, totp, totpVerify, createMfa } from '../server/mfa.mjs';
import { run as mfaCli } from '../server/mfa-cli.mjs';
import { commonPasswordReason, COMMON_PASSWORD_COUNT } from '../server/password-policy.mjs';
import { stripJpeg, stripPng, stripWebp } from '../server/image-meta.mjs';
import { sanitizeCspReports, securityTxt } from '../server/server.mjs';
import { buildSbom } from '../scripts/sbom.mjs';

const call = (port, path, { method = 'GET', headers = {}, body } = {}) => new Promise((resolve, reject) => {
  const req = request({ host: '127.0.0.1', port, path, method, headers, agent: false }, (res) => { const chunks = []; res.on('data', (c) => chunks.push(c)); res.on('end', () => { const buf = Buffer.concat(chunks); resolve({ status: res.statusCode, headers: res.headers, body: buf.toString('utf8'), buf }); }); });
  req.on('error', reject);
  if (body) req.write(body);
  req.end();
});
const setCookies = (r) => [].concat(r.headers['set-cookie'] || []);
const cookieOf = (r, name) => setCookies(r).map((c) => c.split(';')[0]).find((c) => c.startsWith(`${name}=`));
const form = (o) => new URLSearchParams(o).toString();
const FORM = { 'content-type': 'application/x-www-form-urlencoded' };

async function site(extra = {}) {
  const { createHandler } = await import('../server/server.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'ommo-s2-site-'));
  const data = mkdtempSync(join(tmpdir(), 'ommo-s2-data-'));
  writeFileSync(join(dir, 'index.html'), '<h1>home</h1>'); writeFileSync(join(dir, '404.html'), 'missing page');
  mkdirSync(join(dir, '__review')); writeFileSync(join(dir, '__review', 'index.html'), 'review');
  mkdirSync(join(dir, 'assets', 'media'), { recursive: true });
  const video = Buffer.from(Array.from({ length: 5000 }, (_, i) => i % 251));
  writeFileSync(join(dir, 'assets', 'media', 'clip.0123456789.mp4'), video);
  const logs = [];
  const log = { log: (m) => logs.push(String(m)), error: (m) => logs.push(String(m?.stack || m)), warn: (m) => logs.push(String(m)) };
  const handler = createHandler({ dist: dir, privateDir: join(dir, 'private'), dataDir: data, secret: 'x', log, ...extra });
  const repo = handler.backend().repo;
  repo.users.create({ email: 'admin@ommo.local', name: 'Admin', passwordHash: await hashPassword('the right password'), mustChangePassword: false });
  repo.users.create({ email: 'editor@ommo.local', name: 'Editor', role: 'editor', passwordHash: await hashPassword('the right password'), mustChangePassword: false });
  const server = createServer(handler);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const consent = () => repo.content.get('site').published.consentText.version;
  const solve = async (purpose = 'lead') => { const r = await call(port, `/api/pow?for=${purpose}`); const j = JSON.parse(r.body); return handler.verifierPow().solve(j.challenge); };
  const lead = (fields = {}, headers = {}) => call(port, '/api/leads', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json', ...headers }, body: JSON.stringify({ formType: 'expert', fullName: 'Jo Buyer', email: 'jo@pharma.example', company: 'Pharma Co', role: 'director', topic: 'campaign-operations', message: 'Hello', privacy: true, privacyVersion: consent(), fillMs: 9000, ...fields }) });
  // Sign in (any headers, e.g. X-Forwarded-Proto) and return the session cookie and CSRF token.
  const signIn = async (email, headers = {}, prefix = '') => {
    const g = await call(port, '/admin/login', { headers });
    const token = /name="_login" value="([^"]+)"/.exec(g.body)[1];
    const r = await call(port, '/admin/login', { method: 'POST', headers: { ...FORM, ...headers, cookie: cookieOf(g, `${prefix}ommo_login`) }, body: form({ _login: token, email, password: 'the right password' }) });
    const c = cookieOf(r, `${prefix}ommo_admin`);
    const d = await call(port, '/admin', { headers: { ...headers, cookie: c } });
    return { c, csrf: /name="_csrf" value="([^"]+)"/.exec(d.body)?.[1], login: r, dash: d };
  };
  const close = async () => { await new Promise((r) => server.close(r)); handler.close(); rmSync(dir, { recursive: true, force: true }); rmSync(data, { recursive: true, force: true }); };
  return { handler, repo, port, lead, solve, signIn, close, logs, dir, data, video };
}

// ---------------------------------------------------------------- 1. bot check
test('proof of work: signed, short-lived, single use, bound to its purpose and difficulty', () => {
  let t = Date.UTC(2026, 9, 14);
  const pow = createPow({ secret: 'k'.repeat(32), difficulty: 10, ttlMs: 60000, now: () => t });
  const c = pow.issue('lead');
  assert.equal(c.challenge.length, 46, 'fits one SHA-256 block with the nonce (client solver)');
  const token = pow.solve(c.challenge);
  assert.ok(leadingZeroBits(createHash('sha256').update(token).digest()) >= 10);
  assert.equal(pow.check('partner', token).reason, 'purpose');
  assert.deepEqual(pow.check('lead', token), { ok: true, reason: null });
  assert.equal(pow.check('lead', token).reason, 'replayed', 'single use');
  const c2 = pow.issue('lead');
  const t2 = pow.solve(c2.challenge);
  assert.equal(pow.check('lead', t2.replace(/\.[A-Za-z0-9_-]{16}:/, '.AAAAAAAAAAAAAAAA:')).reason, 'signature');
  // A nonce that does not meet the difficulty.
  let bad = 0; while (leadingZeroBits(createHash('sha256').update(`${c2.challenge}:${bad}`).digest()) >= 10) bad++;
  assert.equal(pow.check('lead', `${c2.challenge}:${bad}`).reason, 'work');
  assert.equal(pow.check('lead', '').reason, 'missing');
  assert.equal(pow.check('lead', 'x'.repeat(500)).reason, 'malformed');
  t += 61000;
  assert.equal(pow.check('lead', t2).reason, 'expired');
  // A challenge issued at a lower difficulty is refused after the difficulty is raised.
  const easy = createPow({ secret: 'k'.repeat(32), difficulty: 4, now: () => t });
  const hard = createPow({ secret: 'k'.repeat(32), difficulty: 12, now: () => t });
  assert.equal(hard.check('lead', easy.solve(easy.issue('lead').challenge)).reason, 'work');
});

test('lead verifier: valid proof verified, no proof flagged, bad proof refused; external adapters are optional', async () => {
  const pow = createPow({ difficulty: 8 });
  const v = createLeadVerifier({ pow });
  const good = await v.verify({ pow: pow.solve(pow.issue('lead').challenge) });
  assert.equal(good.ok, true); assert.equal(good.verified, true);
  const none = await v.verify({});
  assert.equal(none.ok, true); assert.equal(none.verified, false);
  assert.equal((await v.verify({ pow: 'v1.l.zzz.8.000000000000.AAAAAAAAAAAAAAAA:1' })).ok, false);
  const fetchOk = async (url, o) => ({ json: async () => ({ success: String(o.body).includes('response=tok'), score: 0.9 }) });
  const ts = createTurnstileVerifier({ secret: 's', fetchImpl: fetchOk });
  const both = createLeadVerifier({ pow, external: ts });
  assert.equal(both.name, 'pow+turnstile');
  assert.equal((await both.verify({ token: 'tok' })).verified, true, 'external token alone verifies');
  assert.equal((await both.verify({ token: 'nope' })).ok, false, 'a wrong external token is refused');
  const rc = createRecaptchaVerifier({ secret: 's', minScore: 0.95, fetchImpl: fetchOk });
  assert.equal((await rc.verify('tok')).ok, false, 'below the score threshold');
  const down = createTurnstileVerifier({ secret: 's', fetchImpl: async () => { throw new Error('offline'); } });
  assert.equal((await down.verify('tok')).ok, false, 'unreachable provider fails closed');
  assert.throws(() => assertProductionVerifier(mockVerifier), /No bot verifier/);
  assert.equal(assertProductionVerifier(v), true);
});

test('lead endpoint: proof of work end to end, flagged without it, stricter limit, mock refused in production', async () => {
  const { createHandler } = await import('../server/server.mjs');
  assert.throws(() => createHandler({ production: true, verifier: mockVerifier, admin: false, site: { baseUrl: 'https://x.example', consentText: { version: 'v' } } }), /No bot verifier/);
  const s = await site({ leadsMax: 50, leadsUnverifiedMax: 2 });
  try {
    let r = await call(s.port, '/api/pow');
    assert.equal(r.status, 200); assert.equal(r.headers['cache-control'], 'no-store');
    const ch = JSON.parse(r.body);
    assert.match(ch.challenge, /^v1\.l\./); assert.ok(ch.difficulty >= 4);
    assert.equal((await call(s.port, '/api/pow', { method: 'POST' })).status, 405);
    const token = s.handler.verifierPow().solve(ch.challenge);
    r = await s.lead({ pow: token });
    assert.equal(r.status, 200, r.body);
    let l = s.repo.leads.byReference(JSON.parse(r.body).reference);
    assert.equal(l.spam.verified, true); assert.equal(l.spam.suspect, false); assert.ok(!l.route.startsWith('review:'));
    r = await s.lead({ pow: token });
    assert.equal(r.status, 422, 'replayed proof refused'); assert.equal(JSON.parse(r.body).retry, 'pow');
    r = await s.lead({});
    assert.equal(r.status, 200, 'no JavaScript: still accepted');
    l = s.repo.leads.byReference(JSON.parse(r.body).reference);
    assert.equal(l.spam.verified, false); assert.equal(l.spam.suspect, true); assert.match(l.route, /^review:/);
    assert.ok(s.logs.some((m) => /no proof of work/.test(m)));
    assert.equal((await s.lead({})).status, 200);
    assert.equal((await s.lead({})).status, 429, 'stricter limit without a proof');
    assert.equal((await s.lead({ pow: await s.solve() })).status, 200, 'a proof still passes after the unverified limit');
  } finally { await s.close(); }
});

// ---------------------------------------------------------------- 2. transport
test('transport: Secure cookies except plain http to localhost; HTTPS from TLS or a trusted proxy only', () => {
  const req = (host, headers = {}, encrypted = false) => ({ headers: { host, ...headers }, socket: { encrypted } });
  assert.equal(cookieSecure(req('127.0.0.1:4173')), false);
  assert.equal(cookieSecure(req('localhost')), false);
  assert.equal(cookieSecure(req('[::1]:8080')), false);
  assert.equal(cookieSecure(req('ommo.example')), true, 'any other host');
  assert.equal(cookieSecure(req('')), true, 'no Host header');
  assert.equal(cookieSecure(req('127.0.0.1', {}, true)), true, 'TLS socket');
  assert.equal(cookieSecure(req('10.0.0.5'), { env: { INSECURE_DEV_COOKIES: '1' } }), false, 'explicit dev opt-out');
  assert.equal(cookieSecure(req('10.0.0.5'), { env: { INSECURE_DEV_COOKIES: '1', NODE_ENV: 'production' } }), true, 'opt-out ignored in production');
  assert.equal(requestIsHttps(req('127.0.0.1', { 'x-forwarded-proto': 'https' })), false, 'XFP ignored without TRUST_PROXY');
  assert.equal(requestIsHttps(req('127.0.0.1', { 'x-forwarded-proto': 'https' }), 1), true);
  assert.equal(requestIsHttps(req('127.0.0.1', { 'x-forwarded-proto': 'https, http' }), 1), false, 'the nearest proxy decides');
  assert.ok(isLoopbackHost('127.0.0.5:80'));
  const jar = cookieJar(req('ommo.example'), { sameSite: 'Strict', defaultPath: '/admin' });
  assert.equal(jar.set('ommo_admin', 'v'), '__Secure-ommo_admin=v; Path=/admin; HttpOnly; SameSite=Strict; Secure');
  assert.equal(jar.read({ ommo_admin: 'old', '__Secure-ommo_admin': 'new' }, 'ommo_admin'), 'new');
});

test('transport over HTTPS (trusted proxy): HSTS, upgrade-insecure-requests, __Secure- cookies that work end to end', async () => {
  const s = await site({ trustProxyHops: 1 });
  try {
    const https = { 'x-forwarded-proto': 'https' };
    let r = await call(s.port, '/', { headers: https });
    assert.equal(r.headers['strict-transport-security'], 'max-age=31536000; includeSubDomains');
    assert.match(r.headers['content-security-policy'], /upgrade-insecure-requests$/);
    assert.match(r.headers['reporting-endpoints'], /csp="\/api\/csp-report"/);
    r = await call(s.port, '/');
    assert.equal(r.headers['strict-transport-security'], undefined, 'no HSTS over plain http');
    assert.doesNotMatch(r.headers['content-security-policy'], /upgrade-insecure-requests/);
    // Admin sign-in behind TLS: prefixed, Secure cookies, and the session works.
    const ad = await s.signIn('admin@ommo.local', https, '__Secure-');
    assert.ok(ad.c, 'session cookie issued with the __Secure- prefix');
    assert.ok(setCookies(ad.login).every((c) => / Secure/.test(c)), setCookies(ad.login).join(' | '));
    assert.equal(ad.dash.status, 200);
    assert.match(ad.dash.headers['content-security-policy'], /base-uri 'none'.*upgrade-insecure-requests/);
    r = await call(s.port, '/admin', { headers: { cookie: ad.c } });
    assert.equal(r.status, 303, 'a __Secure- cookie is not accepted on plain http');
    // Plain http to a non-loopback host name: still Secure.
    r = await call(s.port, '/admin/login', { headers: { host: 'ommo.example' } });
    assert.match(setCookies(r)[0], /^__Secure-ommo_login=.*; Secure/);
    r = await call(s.port, '/partner/login', { headers: https });
    assert.match(setCookies(r)[0], /^__Secure-ommo_plogin=.*SameSite=Lax; Secure/);
  } finally { await s.close(); }
});

// ---------------------------------------------------------------- 3. server hardening
test('static: 416 and 400 carry security headers and a type; ranges are streamed; ETag 304; /404.html is 404; security.txt', async () => {
  const s = await site();
  try {
    const v = '/assets/media/clip.0123456789.mp4';
    let r = await call(s.port, v, { headers: { range: 'bytes=100-199' } });
    assert.equal(r.status, 206); assert.equal(r.headers['content-range'], 'bytes 100-199/5000'); assert.deepEqual(r.buf, s.video.subarray(100, 200));
    r = await call(s.port, v, { headers: { range: 'bytes=-10' } });
    assert.equal(r.status, 206); assert.deepEqual(r.buf, s.video.subarray(4990));
    r = await call(s.port, v);
    assert.equal(r.status, 200); assert.equal(r.buf.length, 5000);
    r = await call(s.port, v, { headers: { range: 'bytes=999999-' } });
    assert.equal(r.status, 416); assert.equal(r.headers['content-range'], 'bytes */5000');
    assert.match(r.headers['content-security-policy'], /default-src 'self'/); assert.equal(r.headers['x-content-type-options'], 'nosniff'); assert.match(r.headers['content-type'], /^text\/plain/);
    r = await call(s.port, '/%E0%A4%A');
    assert.equal(r.status, 400); assert.match(r.headers['content-type'], /^text\/plain/); assert.ok(r.headers['content-security-policy']);
    r = await call(s.port, '/');
    const etag = r.headers.etag;
    assert.match(etag, /^W\/"[0-9a-f]+-[0-9a-f]+"$/);
    r = await call(s.port, '/', { headers: { 'if-none-match': etag } });
    assert.equal(r.status, 304); assert.equal(r.body, ''); assert.equal(r.headers.etag, etag); assert.ok(r.headers['content-security-policy']);
    r = await call(s.port, v, { headers: { 'if-none-match': `"x", ${(await call(s.port, v)).headers.etag}` } });
    assert.equal(r.status, 304);
    r = await call(s.port, '/404.html');
    assert.equal(r.status, 404); assert.equal(r.body, 'missing page');
    assert.equal((await call(s.port, '/__review/')).status, 200, 'review pages answer outside production');
    r = await call(s.port, '/.well-known/security.txt');
    assert.equal(r.status, 200); assert.match(r.headers['content-type'], /^text\/plain/);
    assert.match(r.body, /^Contact: https:\/\/.+\/contact\/\?topic=other&src=security-txt$/m);
    const exp = Date.parse(/^Expires: (.+)$/m.exec(r.body)[1]);
    assert.ok(exp > Date.now() + 360 * 864e5 && exp < Date.now() + 366 * 864e5, 'expires about a year out');
    assert.doesNotMatch(r.body, /@/, 'no email address published');
    assert.equal((await call(s.port, '/.well-known/other.txt')).status, 404);
  } finally { await s.close(); }
  const p = await site({ production: true });
  try {
    assert.equal((await call(p.port, '/__review/')).status, 404, 'review pages 404 in production');
    assert.equal((await call(p.port, '/design-system/')).status, 404);
  } finally { await p.close(); }
  assert.match(securityTxt('https://a.example/', Date.UTC(2026, 0, 1)), /Expires: 2027-01-01T00:00:00.000Z/);
});

test('slow or oversized bodies: 413 at once, the connection is closed; a stalled body is cut at the deadline', async () => {
  const s = await site({ bodyGraceMs: 150, requestTimeoutMs: 400 });
  try {
    // Chunked body past the 32 KB lead limit, and the client keeps the request open.
    const t0 = Date.now();
    const result = await new Promise((resolve) => {
      const sock = connect(s.port, '127.0.0.1', () => {
        sock.write('POST /api/leads HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Type: application/json\r\nTransfer-Encoding: chunked\r\n\r\n');
        const chunk = 'x'.repeat(40000);
        sock.write(`${chunk.length.toString(16)}\r\n${chunk}\r\n`);
      });
      let data = '';
      sock.on('data', (d) => { data += d; });
      sock.on('close', () => resolve({ data, ms: Date.now() - t0 }));
      sock.on('error', () => {});
    });
    assert.match(result.data, /^HTTP\/1\.1 413/);
    assert.ok(result.ms < 3000, `closed after ${result.ms} ms`);
    // A body that never finishes: the socket is destroyed after the request deadline.
    const t1 = Date.now();
    const stalled = await new Promise((resolve) => {
      const sock = connect(s.port, '127.0.0.1', () => sock.write('POST /api/events HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Type: application/json\r\nContent-Length: 100\r\n\r\n{"ev'));
      sock.on('close', () => resolve(Date.now() - t1));
      sock.on('error', () => {});
    });
    assert.ok(stalled >= 350 && stalled < 3000, `stalled body cut after ${stalled} ms`);
  } finally { await s.close(); }
});

// ---------------------------------------------------------------- 4. CSP reporting
test('CSP: report-uri/report-to everywhere, upgrade only for HTTPS hosts; reports are capped, rate limited and logged without personal data', async () => {
  assert.match(CSP, /report-uri \/api\/csp-report; report-to csp/);
  assert.match(ADMIN_CSP, /report-uri \/api\/csp-report/);
  assert.doesNotMatch(SECURITY_HEADERS['Content-Security-Policy'], /upgrade-insecure-requests/);
  assert.match(HTTPS_ONLY_HEADERS['Content-Security-Policy'], /upgrade-insecure-requests/);
  assert.doesNotMatch(CSP, /unsafe-inline|unsafe-eval|\*/);
  const legacy = JSON.stringify({ 'csp-report': { 'document-uri': 'https://ommo.example/contact/?email=jo@pharma.example', 'violated-directive': 'script-src-elem', 'blocked-uri': 'https://evil.example/x.js?u=jo@pharma.example', 'source-file': 'https://ommo.example/assets/site.js?v=1', 'line-number': 3 } });
  const [rep] = sanitizeCspReports(legacy);
  assert.deepEqual(rep, { directive: 'script-src-elem', blocked: 'https://evil.example', page: '/contact/', source: '/assets/site.js', line: 3, column: null, disposition: 'enforce' });
  const modern = JSON.stringify([{ type: 'csp-violation', body: { documentURL: 'https://ommo.example/', effectiveDirective: 'style-src-attr', blockedURL: 'inline', disposition: 'enforce' } }, { type: 'deprecation', body: {} }]);
  assert.deepEqual(sanitizeCspReports(modern).map((r) => r.blocked), ['inline']);
  assert.deepEqual(sanitizeCspReports('not json'), []);
  const s = await site();
  try {
    let r = await call(s.port, '/api/csp-report', { method: 'POST', headers: { 'content-type': 'application/csp-report' }, body: legacy });
    assert.equal(r.status, 204);
    const line = s.logs.find((m) => m.startsWith('[csp]'));
    assert.ok(line && !line.includes('jo@pharma.example') && !line.includes('127.0.0.1'), line);
    assert.equal((await call(s.port, '/api/csp-report', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: 'x' })).status, 415);
    assert.equal((await call(s.port, '/api/csp-report', { method: 'POST', headers: { 'content-type': 'application/csp-report' }, body: 'x'.repeat(9000) })).status, 413);
    assert.equal((await call(s.port, '/api/csp-report')).status, 405);
    for (let i = 0; i < 25; i++) await call(s.port, '/api/csp-report', { method: 'POST', headers: { 'content-type': 'application/csp-report' }, body: legacy });
    assert.ok(s.logs.filter((m) => m.startsWith('[csp]')).length <= 20, 'per-IP rate limit');
  } finally { await s.close(); }
});

// ---------------------------------------------------------------- 5. least privilege, MFA, passwords
test('least privilege: CSV export Admin only, audit details hidden from Editors', async () => {
  const s = await site({ verifier: mockVerifier });
  try {
    assert.equal((await s.lead({})).status, 200);
    // A failed sign-in records the IP in the audit log.
    await call(s.port, '/admin/login', { method: 'POST', headers: FORM, body: 'email=nobody@x.example&password=x' });
    s.repo.audit.add({ action: 'login.failed', entityType: 'ip', entityId: '203.0.113.9' });
    s.repo.audit.add({ action: 'settings.update', entityType: 'settings', entityId: 'leads', diff: { lead_alert_to: { from: 'old@pharma.example', to: 'new@pharma.example' } } });
    const ed = await s.signIn('editor@ommo.local');
    let r = await call(s.port, '/admin/leads.csv', { headers: { cookie: ed.c } });
    assert.equal(r.status, 403);
    assert.ok(s.repo.audit.list({ action: 'leads.export_denied' }).length === 1);
    r = await call(s.port, '/admin/leads', { headers: { cookie: ed.c } });
    assert.doesNotMatch(r.body, /leads\.csv/);
    r = await call(s.port, '/admin/audit', { headers: { cookie: ed.c } });
    assert.equal(r.status, 200);
    assert.doesNotMatch(r.body, /203\.0\.113\.9|new@pharma\.example/); assert.match(r.body, /Admins only/);
    const ad = await s.signIn('admin@ommo.local');
    r = await call(s.port, '/admin/audit', { headers: { cookie: ad.c } });
    assert.match(r.body, /203\.0\.113\.9/); assert.match(r.body, /new@pharma\.example/);
    r = await call(s.port, '/admin/leads', { headers: { cookie: ad.c } });
    assert.match(r.body, /leads\.csv/);
  } finally { await s.close(); }
});

test('TOTP: RFC 6238 / 4226 vectors, base32, replay and window', () => {
  const secret = Buffer.from('12345678901234567890');
  assert.equal(hotp(secret, 0), '755224'); assert.equal(hotp(secret, 9), '520489');   // RFC 4226 appendix D
  assert.equal(totp(secret, 59 * 1000), '287082');                                     // RFC 6238 (6 of 8 digits)
  assert.equal(totp(secret, 1111111109 * 1000), '081804');
  assert.equal(totp(secret, 2000000000 * 1000), '279037');
  assert.deepEqual(base32Decode(base32Encode(secret)), secret);
  assert.equal(base32Encode(Buffer.from('foobar')), 'MZXW6YTBOI');
  const now = 1111111109 * 1000;
  const ctr = totpVerify(secret, '081804', { now });
  assert.ok(ctr > 0);
  assert.equal(totpVerify(secret, '081804', { now, lastCounter: ctr }), -1, 'a code is accepted once');
  assert.ok(totpVerify(secret, totp(secret, now - 30000), { now }) > 0, 'one step of clock drift');
  assert.equal(totpVerify(secret, totp(secret, now - 90000), { now }), -1);
  assert.equal(totpVerify(secret, 'abcdef', { now }), -1);
});

test('admin two-step verification: enrol (secret shown once), code required at sign-in, recovery codes once, disable, required for Admins, CLI reset', async () => {
  let clock = Date.now();
  const s = await site({ admin: { now: () => clock } });
  try {
    let ad = await s.signIn('admin@ommo.local');
    let r = await call(s.port, '/admin/account', { headers: { cookie: ad.c } });
    assert.match(r.body, /Set up two-step verification/);
    r = await call(s.port, '/admin/account/mfa', { method: 'POST', headers: { ...FORM, cookie: ad.c }, body: form({ _csrf: ad.csrf, action: 'start' }) });
    assert.equal(r.status, 200);
    const secret = /<p class="mono secret">([A-Z2-7 ]+)<\/p>/.exec(r.body)[1].replace(/ /g, '');
    assert.match(r.body, /otpauth:\/\/totp\/OMMO%20admin:admin%40ommo\.local\?secret=/);
    const raw = s.repo.settings.get(`mfa:user:${s.repo.users.byEmail('admin@ommo.local').id}`);
    assert.ok(!raw.includes(secret), 'the secret is stored encrypted');
    r = await call(s.port, '/admin/account/mfa', { method: 'POST', headers: { ...FORM, cookie: ad.c }, body: form({ _csrf: ad.csrf, action: 'confirm', code: '000000' }) });
    assert.equal(r.status, 422);
    const key = base32Decode(secret);
    r = await call(s.port, '/admin/account/mfa', { method: 'POST', headers: { ...FORM, cookie: ad.c }, body: form({ _csrf: ad.csrf, action: 'confirm', code: totp(key, clock) }) });
    assert.equal(r.status, 200);
    const codes = [...r.body.matchAll(/<li class="mono secret">([a-z2-7-]+)<\/li>/g)].map((m) => m[1]);
    assert.equal(codes.length, 10);
    r = await call(s.port, '/admin/account/mfa', { headers: { cookie: ad.c } });
    assert.doesNotMatch(r.body, new RegExp(secret.slice(0, 8)), 'secret never shown again');
    assert.match(r.body, /10 recovery codes left/);

    // Sign-in now needs the code.
    const g = await call(s.port, '/admin/login');
    const token = /name="_login" value="([^"]+)"/.exec(g.body)[1];
    r = await call(s.port, '/admin/login', { method: 'POST', headers: { ...FORM, cookie: cookieOf(g, 'ommo_login') }, body: form({ _login: token, email: 'admin@ommo.local', password: 'the right password' }) });
    assert.equal(r.status, 200); assert.match(r.body, /Two-step verification/); assert.equal(cookieOf(r, 'ommo_admin'), undefined, 'no session before the code');
    const mfaCookie = cookieOf(r, 'ommo_mfa'); const t2 = /name="_login" value="([^"]+)"/.exec(r.body)[1];
    const step = (code, lt = t2, cookies = [mfaCookie, cookieOf(r, 'ommo_login')]) => call(s.port, '/admin/login', { method: 'POST', headers: { ...FORM, cookie: cookies.join('; ') }, body: form({ _login: lt, step: 'mfa', code }) });
    let w = await step('123456');
    assert.equal(w.status, 401); assert.match(w.body, /not correct/);
    assert.ok(s.repo.audit.list({ action: 'mfa.failed' }).length === 1);
    const t3 = /name="_login" value="([^"]+)"/.exec(w.body)[1];
    w = await step(totp(key, clock), t3, [mfaCookie, cookieOf(w, 'ommo_login')]);
    assert.equal(w.status, 401, 'the code used to enrol cannot be replayed in the same time step');
    clock += 30000;
    const t4 = /name="_login" value="([^"]+)"/.exec(w.body)[1];
    w = await step(totp(key, clock), t4, [mfaCookie, cookieOf(w, 'ommo_login')]);
    assert.equal(w.status, 303, w.body); assert.ok(cookieOf(w, 'ommo_admin'));
    assert.equal(JSON.parse(s.repo.audit.list({ action: 'login.success' })[0].diff_json).mfa, 'totp');
    // Recovery code: works once.
    const viaRecovery = async (code) => {
      const g2 = await call(s.port, '/admin/login');
      const lt = /name="_login" value="([^"]+)"/.exec(g2.body)[1];
      const p = await call(s.port, '/admin/login', { method: 'POST', headers: { ...FORM, cookie: cookieOf(g2, 'ommo_login') }, body: form({ _login: lt, email: 'admin@ommo.local', password: 'the right password' }) });
      return call(s.port, '/admin/login', { method: 'POST', headers: { ...FORM, cookie: [cookieOf(p, 'ommo_mfa'), cookieOf(p, 'ommo_login')].join('; ') }, body: form({ _login: /name="_login" value="([^"]+)"/.exec(p.body)[1], step: 'mfa', code }) });
    };
    assert.equal((await viaRecovery(codes[0].toUpperCase())).status, 303);
    assert.equal((await viaRecovery(codes[0])).status, 401, 'a recovery code works once');
    // The pending step expires / is not shared: without the ommo_mfa cookie the code step restarts.
    w = await call(s.port, '/admin/login', { method: 'POST', headers: { ...FORM, cookie: cookieOf(g, 'ommo_login') }, body: form({ _login: token, step: 'mfa', code: '000000' }) });
    assert.equal(w.status, 401); assert.match(w.body, /expired/);

    // Disable needs the password and a code.
    ad = { c: cookieOf((await viaRecovery(codes[1])), 'ommo_admin') };
    ad.csrf = /name="_csrf" value="([^"]+)"/.exec((await call(s.port, '/admin', { headers: { cookie: ad.c } })).body)[1];
    clock += 30000;
    r = await call(s.port, '/admin/account/mfa', { method: 'POST', headers: { ...FORM, cookie: ad.c }, body: form({ _csrf: ad.csrf, action: 'disable', password: 'wrong', code: totp(key, clock) }) });
    assert.equal(r.status, 422);
    r = await call(s.port, '/admin/account/mfa', { method: 'POST', headers: { ...FORM, cookie: ad.c }, body: form({ _csrf: ad.csrf, action: 'disable', password: 'the right password', code: totp(key, clock) }) });
    assert.equal(r.status, 303);
    assert.equal(createMfa({ repo: s.repo }).enabled(s.repo.users.byEmail('admin@ommo.local').id), false);
    // CLI reset (for a lost device): turns it off and signs the user out.
    const m = createMfa({ repo: s.repo });
    const uid = s.repo.users.byEmail('admin@ommo.local').id;
    const b = m.begin(uid, 'admin@ommo.local');
    m.confirm(uid, totp(base32Decode(b.secret)));
    assert.equal(m.enabled(uid), true);
    const out = []; const code = await mfaCli(['reset', '--email', 'admin@ommo.local'], { dataDir: s.data, out: { log: (x) => out.push(x), error: (x) => out.push(x) } });
    assert.equal(code, 0, out.join('\n'));
    assert.equal(m.enabled(uid), false);
    assert.ok(s.repo.audit.list({ action: 'mfa.reset' }).length === 1);
  } finally { await s.close(); }
  // Required for Admins: every page leads to the enrolment page until it is on; Editors are not forced.
  const q = await site({ admin: { mfaRequired: true } });
  try {
    const ad = await q.signIn('admin@ommo.local');
    assert.equal(ad.dash.status, 303); assert.equal(ad.dash.headers.location, '/admin/account/mfa');
    const r = await call(q.port, '/admin/account/mfa', { headers: { cookie: ad.c } });
    assert.equal(r.status, 200); assert.match(r.body, /Admin accounts need two-step verification/);
    assert.equal((await call(q.port, '/admin/leads', { headers: { cookie: ad.c } })).headers.location, '/admin/account/mfa');
    const ed = await q.signIn('editor@ommo.local');
    assert.equal(ed.dash.status, 200);
  } finally { await q.close(); }
});

test('password deny-list: common, breached-style and sequence passwords are refused; passphrases pass', async () => {
  assert.ok(COMMON_PASSWORD_COUNT >= 1000, `${COMMON_PASSWORD_COUNT} entries`);
  for (const p of ['password1234', 'Password123!', 'P@ssw0rd2024!', 'qwertyuiop12', 'Qwerty123456', '1q2w3e4r5t6y', 'iloveyou2026', 'SummerWinter2025', 'Indegene2026!', 'Omnichannel#1', 'football1234', 'monkeymonkey', '1234567890123']) {
    assert.ok(commonPasswordReason(p) || passwordProblems(p, 'x@y.example').length, `should refuse ${p}`);
  }
  for (const p of ['correct horse battery staple 42', 'zebra-violin-orbit-77', 'the right password', 'Plum tractor ocean 9']) assert.deepEqual(passwordProblems(p, 'jo@pharma.example'), [], p);
  assert.ok(commonPasswordReason('acmepharma2026', ['acmepharma']), 'context words (username, organisation) are refused');
  const s = await site();
  try {
    const ad = await s.signIn('admin@ommo.local');
    const r = await call(s.port, '/admin/account', { method: 'POST', headers: { ...FORM, cookie: ad.c }, body: form({ _csrf: ad.csrf, current: 'the right password', password: 'Password123!', confirm: 'Password123!' }) });
    assert.equal(r.status, 422); assert.match(r.body, /common or breached/);
  } finally { await s.close(); }
});

test('partner portal: forced password change at first sign-in; proof of work or a stricter limit', async () => {
  const s = await site({ partner: { unverifiedIpMax: 3 } });
  try {
    const pid = s.repo.partners.create({ name: 'Pat Partner', organisation: 'Acme Pharma', username: 'acme', passwordHash: await hashPassword('one time pass 123'), mustChangePassword: true });
    const login = async (password, pow) => call(s.port, '/partner/login', { method: 'POST', headers: { ...FORM, 'sec-fetch-site': 'same-origin' }, body: form({ username: 'acme', password, ...(pow ? { pow } : {}) }) });
    let r = await login('one time pass 123', await s.solve('partner'));
    assert.equal(r.status, 303); assert.equal(r.headers.location, '/partner/password');
    const c = cookieOf(r, 'ommo_partner');
    r = await call(s.port, '/partner/', { headers: { cookie: c } });
    assert.equal(r.status, 303); assert.equal(r.headers.location, '/partner/password', 'resources wait for the new password');
    r = await call(s.port, '/partner/password', { headers: { cookie: c } });
    assert.equal(r.status, 200); assert.match(r.body, /Choose your password/);
    const csrf = /name="_csrf" value="([^"]+)"/.exec(r.body)[1];
    const change = (current, password) => call(s.port, '/partner/password', { method: 'POST', headers: { ...FORM, 'sec-fetch-site': 'same-origin', cookie: c }, body: form({ _csrf: csrf, current, password, confirm: password }) });
    r = await change('one time pass 123', 'AcmePharma2026');
    assert.equal(r.status, 422, 'organisation name refused'); assert.match(r.body, /common or breached/);
    r = await change('wrong', 'violet harbour engine 58');
    assert.equal(r.status, 422);
    r = await change('one time pass 123', 'violet harbour engine 58');
    assert.equal(r.status, 303); assert.equal(r.headers.location, '/partner/');
    const c2 = cookieOf(r, 'ommo_partner');
    assert.equal((await call(s.port, '/partner/', { headers: { cookie: c2 } })).status, 200);
    assert.equal((await call(s.port, '/partner/', { headers: { cookie: c } })).status, 303, 'the old session ended');
    assert.equal(s.repo.partners.byId(pid).must_change_password, 0);
    assert.ok(s.repo.accessLog.list().some((l) => l.action === 'password_set'));
    // A replayed proof counts as no proof. Without a proof: 3 tries, then 429 (with a proof: normal limits).
    const used = await s.solve('partner');
    assert.equal((await login('violet harbour engine 58', used)).status, 303);
    for (let i = 0; i < 3; i++) assert.equal((await login('violet harbour engine 58', used)).status, 303);
    assert.equal((await login('violet harbour engine 58')).status, 429);
    assert.equal((await login('violet harbour engine 58', await s.solve('partner'))).status, 303);
  } finally { await s.close(); }
});

// ---------------------------------------------------------------- 6. image metadata
const seg = (marker, payload) => { const b = Buffer.alloc(4); b[0] = 0xff; b[1] = marker; b.writeUInt16BE(payload.length + 2, 2); return Buffer.concat([b, payload]); };
function jpeg(w = 640, h = 360) {
  const sof = Buffer.alloc(15); sof[0] = 8; sof.writeUInt16BE(h, 1); sof.writeUInt16BE(w, 3); sof[5] = 3;
  return Buffer.concat([Buffer.from([0xff, 0xd8]), seg(0xe0, Buffer.from('JFIF\0\x01\x01\0\0\x01\0\x01\0\0', 'latin1')),
    seg(0xe1, Buffer.from('Exif\0\0MM GPS 51.5072N 0.1276W Canon EOS serial 1234', 'latin1')), seg(0xe2, Buffer.from('ICC_PROFILE\0keep', 'latin1')),
    seg(0xed, Buffer.from('Photoshop 3.0\0IPTC by Jo Photographer', 'latin1')), seg(0xfe, Buffer.from('comment: Jo', 'latin1')),
    seg(0xc0, sof), seg(0xda, Buffer.from([0, 1, 2])), Buffer.from([0x11, 0x22, 0xff, 0x00, 0x33]), Buffer.from([0xff, 0xd9])]);
}
const pngChunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); return Buffer.concat([len, Buffer.from(type, 'latin1'), data, Buffer.alloc(4)]); };

test('image metadata: EXIF, IPTC, XMP, comments and text chunks are removed; pixels and colour profile kept', () => {
  const j = jpeg();
  const sj = stripJpeg(j);
  const t = sj.toString('latin1');
  assert.ok(!/Exif|GPS|Canon|Photoshop|IPTC|comment/.test(t), t);
  assert.ok(t.includes('JFIF') && t.includes('ICC_PROFILE'), 'JFIF and ICC kept');
  assert.deepEqual(sj.subarray(-7), j.subarray(-7), 'scan data unchanged');
  assert.equal(stripJpeg(Buffer.from('not a jpeg')), null);
  assert.equal(stripJpeg(j.subarray(0, 30)), null, 'truncated');
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(640, 0); ihdr.writeUInt32BE(360, 4);
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), pngChunk('IHDR', ihdr), pngChunk('tEXt', Buffer.from('Author\0Jo')), pngChunk('iTXt', Buffer.from('XML:com.adobe.xmp\0\0\0\0\0<x/>')), pngChunk('eXIf', Buffer.from('MM')), pngChunk('iCCP', Buffer.from('p')), pngChunk('IDAT', Buffer.from('d')), pngChunk('IEND', Buffer.alloc(0))]);
  const sp = stripPng(png).toString('latin1');
  assert.ok(!/tEXt|iTXt|eXIf|Author|xmp/.test(sp)); assert.ok(sp.includes('IHDR') && sp.includes('iCCP') && sp.includes('IDAT') && sp.includes('IEND'));
  const vp8x = Buffer.alloc(10); vp8x[0] = 0x08 | 0x04; vp8x.writeUIntLE(639, 4, 3); vp8x.writeUIntLE(359, 7, 3);
  const riff = (chunks) => { const body = Buffer.concat(chunks); const h = Buffer.alloc(12); h.write('RIFF'); h.writeUInt32LE(body.length + 4, 4); h.write('WEBP', 8); return Buffer.concat([h, body]); };
  const wc = (type, data) => { const h = Buffer.alloc(8); h.write(type, 0, 'latin1'); h.writeUInt32LE(data.length, 4); return Buffer.concat([h, data, data.length & 1 ? Buffer.alloc(1) : Buffer.alloc(0)]); };
  const webp = riff([wc('VP8X', vp8x), wc('VP8 ', Buffer.from('frame')), wc('EXIF', Buffer.from('GPS data')), wc('XMP ', Buffer.from('<xmp/>'))]);
  const sw = stripWebp(webp);
  assert.ok(!/EXIF|XMP|GPS/.test(sw.toString('latin1')));
  assert.equal(sw.readUInt32LE(4), sw.length - 8, 'RIFF size updated');
  assert.equal(sw[20] & 0x0c, 0, 'VP8X EXIF/XMP flags cleared');
});

test('case image upload strips metadata before it is stored', async () => {
  const s = await site();
  try {
    const ad = await s.signIn('admin@ommo.local');
    const slug = s.repo.content.get('case-studies').draft[0].slug;
    const B = 'b0und4ry';
    const body = Buffer.concat([
      Buffer.from(`--${B}\r\nContent-Disposition: form-data; name="_csrf"\r\n\r\n${ad.csrf}\r\n--${B}\r\nContent-Disposition: form-data; name="alt"\r\n\r\nTeam at work\r\n--${B}\r\nContent-Disposition: form-data; name="action"\r\n\r\nsave\r\n--${B}\r\nContent-Disposition: form-data; name="file"; filename="photo.jpg"\r\nContent-Type: image/jpeg\r\n\r\n`),
      jpeg(), Buffer.from(`\r\n--${B}--\r\n`)]);
    const r = await call(s.port, `/admin/cases/${slug}/image`, { method: 'POST', headers: { cookie: ad.c, 'content-type': `multipart/form-data; boundary=${B}` }, body });
    assert.equal(r.status, 303); assert.match(r.headers.location, /flash=image/);
    const dir = join(s.data, 'uploads', 'media');
    const files = readdirSync(dir);
    assert.equal(files.length, 1);
    const stored = readFileSync(join(dir, files[0]));
    assert.ok(!/Exif|GPS|Photoshop/.test(stored.toString('latin1')), 'no metadata on disk');
    const m = s.repo.media.get(files[0].split('.')[0]);
    assert.equal(m.size, stored.length); assert.equal(m.sha256, createHash('sha256').update(stored).digest('hex'));
  } finally { await s.close(); }
});

// ---------------------------------------------------------------- 8. SBOM
test('SBOM: CycloneDX 1.5 with every lockfile package and the vendored GSAP files hashed', () => {
  const bom = buildSbom({ now: new Date('2026-10-14T00:00:00Z'), serial: '00000000-0000-4000-8000-000000000000' });
  assert.equal(bom.bomFormat, 'CycloneDX'); assert.equal(bom.specVersion, '1.5');
  const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
  for (const [path, p] of Object.entries(lock.packages)) if (path) assert.ok(bom.components.some((c) => c.version === p.version && c.purl.includes(path.split('node_modules/').pop())), path);
  const gsap = bom.components.find((c) => c.name === 'gsap');
  const file = readFileSync(new URL('../src/assets/vendor/gsap.min.js', import.meta.url));
  assert.equal(gsap.components[0].hashes[0].content, createHash('sha256').update(file).digest('hex'));
  assert.ok(bom.components.filter((c) => c.scope === 'excluded').every((c) => c.properties.some((x) => x.name === 'cdx:npm:package:development')));
  assert.ok(bom.components.every((c) => c.type !== 'library' || c.hashes?.length || c.components?.every((f) => f.hashes.length)));
});
