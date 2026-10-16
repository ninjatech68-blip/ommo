// Security review regression tests (docs/backend/SECURITY-REVIEW.md, SR-xx IDs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { createServer, request } from 'node:http';
import { mkdtempSync, writeFileSync, rmSync, statSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { validateSubmission } from '../src/lib/form-schema.mjs';
import { openDb } from '../server/db.mjs';
import { hashPassword, rateKey } from '../server/auth.mjs';
import { csvCell } from '../server/lead-store.mjs';
import { mockVerifier } from '../server/leads.mjs';

const call = (port, path, { method = 'GET', headers = {}, body } = {}) => new Promise((resolve, reject) => {
  const req = request({ host: '127.0.0.1', port, path, method, headers, agent: false }, (res) => { let data = ''; res.on('data', (c) => { data += c; }); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data })); });
  req.on('error', reject);
  if (body) req.write(body);
  req.end();
});
const cookieOf = (r, name) => [].concat(r.headers['set-cookie'] || []).map((c) => c.split(';')[0]).find((c) => c.startsWith(`${name}=`));
const XSS = `<img src=x onerror=alert(1)>"'`;

// A real handler on an ephemeral port, with an admin and an editor.
async function site(extra = {}) {
  const { createHandler } = await import('../server/server.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'ommo-sec-site-'));
  const data = mkdtempSync(join(tmpdir(), 'ommo-sec-data-'));
  writeFileSync(join(dir, 'index.html'), '<h1>home</h1>'); writeFileSync(join(dir, '404.html'), 'missing');
  const warnings = [];
  const handler = createHandler({ dist: dir, privateDir: join(dir, 'private'), dataDir: data, secret: 'x', verifier: mockVerifier, log: { log() {}, error() {}, warn: (m) => warnings.push(m) }, ...extra });
  const repo = handler.backend().repo;
  repo.users.create({ email: 'admin@ommo.local', name: 'Admin', passwordHash: await hashPassword('the right password'), mustChangePassword: false });
  repo.users.create({ email: 'editor@ommo.local', name: 'Editor', role: 'editor', passwordHash: await hashPassword('the right password'), mustChangePassword: false });
  const server = createServer(handler);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const signIn = async (email) => {
    const g = await call(port, '/admin/login');
    const token = /name="_login" value="([^"]+)"/.exec(g.body)[1];
    const r = await call(port, '/admin/login', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: cookieOf(g, 'ommo_login') }, body: new URLSearchParams({ _login: token, email, password: 'the right password' }).toString() });
    const c = cookieOf(r, 'ommo_admin');
    const d = await call(port, '/admin', { headers: { cookie: c } });
    return { c, csrf: /name="_csrf" value="([^"]+)"/.exec(d.body)[1] };
  };
  const lead = (fields) => {
    const consent = repo.content.get('site').published.consentText.version;
    return call(port, '/api/leads', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json', ...(fields.headers || {}) }, body: JSON.stringify({ formType: 'expert', fullName: 'Jo Buyer', email: 'jo@pharma.example', company: 'Pharma Co', role: 'director', topic: 'campaign-operations', message: 'Hello', privacy: true, privacyVersion: consent, fillMs: 9000, ...fields, headers: undefined }) });
  };
  const close = async () => { await new Promise((r) => server.close(r)); handler.close(); rmSync(dir, { recursive: true, force: true }); rmSync(data, { recursive: true, force: true }); };
  return { handler, repo, port, signIn, lead, close, warnings, dir, data };
}

test('SR-01: an over-long email is rejected before the regular expression runs (no ReDoS)', () => {
  const t = Date.now();
  const r = validateSubmission('expert', { email: `a@${'.'.repeat(30000)} `, fullName: 'x', company: 'y', role: 'director', topic: 'campaign-operations', privacy: true });
  assert.ok(Date.now() - t < 200, `validation took ${Date.now() - t} ms`);
  assert.equal(r.ok, false); assert.match(r.errors.email, /characters or fewer/);
  assert.equal(validateSubmission('expert', { email: 'jo@pharma.example' }).errors.email, undefined, 'valid email still accepted');
});

test('SR-02: DATA_DIR is owner-only and the database file is 0600 (POSIX)', { skip: process.platform === 'win32' && 'POSIX permissions only' }, () => {
  const data = join(mkdtempSync(join(tmpdir(), 'ommo-perm-')), 'data');
  const repo = openDb({ dataDir: data });
  try {
    assert.equal(statSync(data).mode & 0o777, 0o700);
    assert.equal(statSync(join(data, 'ommo.db')).mode & 0o777, 0o600);
  } finally { repo.close(); rmSync(data, { recursive: true, force: true }); }
});

test('SR-05: rate-limit keys group an IPv6 /64 and unwrap IPv4-mapped addresses', () => {
  assert.equal(rateKey('2001:db8:1:2:aaaa::1'), rateKey('2001:db8:1:2:ffff:ffff:ffff:ffff'));
  assert.notEqual(rateKey('2001:db8:1:2::1'), rateKey('2001:db8:1:3::1'));
  assert.equal(rateKey('2001:db8::1'), '2001:db8:0:0::/64');
  assert.equal(rateKey('::ffff:203.0.113.9'), '203.0.113.9');
  assert.equal(rateKey('203.0.113.9'), '203.0.113.9');
  assert.equal(rateKey(undefined), 'unknown');
});

test('SR-09: CSV cells neutralise formulas after whitespace, line breaks and full-width signs', () => {
  for (const v of [' =1+1', '\n=1', '\t1', '＝1', '　@SUM(A1)', '+1', '-1', '@x', '=x']) assert.match(csvCell(v), /^"?'/, JSON.stringify(v));
  assert.equal(csvCell('a=1'), 'a=1');
  assert.equal(csvCell('Pharma Co'), 'Pharma Co');
});

test('stored XSS: lead, partner and case data are escaped in every admin view and the CSV is an attachment', async () => {
  const s = await site();
  try {
    let r = await s.lead({ fullName: `Jo ${XSS}`, company: `Co ${XSS}`, message: `Hi ${XSS}`, sourcePage: `/contact/?utm_source=${encodeURIComponent(XSS)}`, headers: { 'user-agent': `UA ${XSS}`, referer: `http://127.0.0.1/${XSS}` } });
    assert.equal(r.status, 200, r.body);
    const id = s.repo.leads.byReference(JSON.parse(r.body).reference).id;
    s.repo.partners.create({ name: `P ${XSS}`, organisation: `O ${XSS}`, username: 'p-xss', passwordHash: await hashPassword('x'.repeat(20)) });
    const cases = s.repo.content.get('case-studies').draft; const slug = cases[0].slug;
    s.repo.content.saveDraft('case-studies', cases.map((k, i) => (i ? k : { ...k, cardTitle: `T ${XSS}`, summary: `S ${XSS}` })), null);
    const ad = await s.signIn('admin@ommo.local');
    for (const p of ['/admin/cases', `/admin/cases/${slug}`, '/admin/featured', '/admin/publish', '/admin/leads', `/admin/leads/${id}`, '/admin/partners', '/admin/partner-access-log', '/admin/audit', '/admin/settings', '/admin']) {
      r = await call(s.port, p, { headers: { cookie: ad.c } });
      assert.equal(r.status, 200, p);
      assert.ok(!r.body.includes('<img src=x'), `raw payload in ${p}`);
      assert.match(r.headers['content-security-policy'], /script-src 'self'/); assert.match(r.headers['content-security-policy'], /frame-ancestors 'none'/);
      assert.equal(r.headers['cache-control'], 'no-store'); assert.match(r.headers['x-robots-tag'], /noindex/);
    }
    r = await call(s.port, `/admin/leads/${id}`, { headers: { cookie: ad.c } });
    assert.ok(r.body.includes('&lt;img src=x onerror=alert(1)&gt;&quot;&#39;'), 'payload shown as text');
    r = await call(s.port, '/admin/leads.csv', { headers: { cookie: ad.c } });
    assert.match(r.headers['content-disposition'], /^attachment;/); assert.equal(r.headers['x-content-type-options'], 'nosniff');
  } finally { await s.close(); }
});

test('SR-03, SR-04: lead alerts stop at the hourly ceiling (leads still stored); a proxy header without TRUST_PROXY is reported once', async () => {
  const s = await site({ leadAlertsMax: 2, leadsMax: 50 });
  try {
    for (let i = 0; i < 4; i++) assert.equal((await s.lead({ headers: { 'x-forwarded-for': '198.51.100.7' } })).status, 200);
    await s.handler.backend().leadStore.flush();
    assert.equal(s.repo.leads.count(), 4, 'every lead is stored');
    assert.equal(s.repo.outbox.count(), 2, 'only two alerts processed');
    assert.equal(s.warnings.filter((w) => /TRUST_PROXY/.test(w)).length, 1);
    assert.equal(s.warnings.filter((w) => /alert ceiling/.test(w)).length, 2);
  } finally { await s.close(); }
});

test('SR-06: the Account page limits current-password guesses', async () => {
  const s = await site();
  try {
    const ad = await s.signIn('admin@ommo.local');
    const post = () => call(s.port, '/admin/account', { method: 'POST', headers: { cookie: ad.c, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ _csrf: ad.csrf, current: 'wrong password!', password: 'a new long passphrase', confirm: 'a new long passphrase' }).toString() });
    for (let i = 0; i < 5; i++) assert.equal((await post()).status, 422);
    const r = await post();
    assert.equal(r.status, 429); assert.match(r.body, /Too many attempts/);
    assert.ok(s.repo.audit.list({ action: 'password.change_rate_limited' }).length >= 1);
  } finally { await s.close(); }
});

test('SR-07, SR-08: editors cannot stream uploads to Admin-only routes; partner links must be https', async () => {
  const s = await site();
  try {
    const B = 'b0und4ry';
    const ed = await s.signIn('editor@ommo.local');
    const body = `--${B}\r\nContent-Disposition: form-data; name="_csrf"\r\n\r\n${ed.csrf}\r\n--${B}\r\nContent-Disposition: form-data; name="file"; filename="a.pdf"\r\n\r\n%PDF-1.4 ${'x'.repeat(4096)}\r\n--${B}--\r\n`;
    const r = await call(s.port, '/admin/partner-resources/new', { method: 'POST', headers: { cookie: ed.c, 'content-type': `multipart/form-data; boundary=${B}` }, body });
    assert.equal(r.status, 415);
    assert.ok(!existsSync(join(s.data, 'uploads', 'tmp')) || readdirSync(join(s.data, 'uploads', 'tmp')).length === 0, 'nothing written to disk');
    const ad = await s.signIn('admin@ommo.local');
    const link = (url) => `--${B}\r\nContent-Disposition: form-data; name="_csrf"\r\n\r\n${ad.csrf}\r\n` + Object.entries({ title: 'Demo', type: 'demo', kind: 'link', url }).map(([k, v]) => `--${B}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`).join('') + `--${B}--\r\n`;
    for (const url of ['http://demo.example/x', 'javascript:alert(1)', 'https://user:pw@demo.example/']) {
      const x = await call(s.port, '/admin/partner-resources/new', { method: 'POST', headers: { cookie: ad.c, 'content-type': `multipart/form-data; boundary=${B}` }, body: link(url) });
      assert.equal(x.status, 422, url);
    }
    assert.equal((await call(s.port, '/admin/partner-resources/new', { method: 'POST', headers: { cookie: ad.c, 'content-type': `multipart/form-data; boundary=${B}` }, body: link('https://demo.example/x') })).status, 303);
  } finally { await s.close(); }
});

test('SR-10: published JPEG case images are served as image/jpeg with nosniff', async () => {
  const s = await site();
  try {
    writeFileSync(join(s.dir, 'pic.jpg'), Buffer.from([0xff, 0xd8, 0xff, 0xe0]));
    const r = await call(s.port, '/pic.jpg');
    assert.equal(r.status, 200); assert.equal(r.headers['content-type'], 'image/jpeg'); assert.equal(r.headers['x-content-type-options'], 'nosniff');
  } finally { await s.close(); }
});
