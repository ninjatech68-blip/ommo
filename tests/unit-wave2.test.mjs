// Unit tests for the wave-2 backend: mailer, CSV export, multipart uploads,
// lead store (alerts, import, retention), partner portal access control and the
// content editor's structure guarantees.   node --test tests/unit-wave2.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer, request } from 'node:http';
import { createServer as createNetServer } from 'node:net';
import { Readable } from 'node:stream';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync, mkdirSync, readdirSync, utimesSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { openDb } from '../server/db.mjs';
import { hashPassword } from '../server/auth.mjs';
import { createMailer, buildMessage } from '../server/mailer.mjs';
import { csvCell, leadsCsv, createLeadStore, importLeadsJsonl, runRetention, alertMessage, offerGroupOf, DAY_MS } from '../server/lead-store.mjs';
import { parseMultipart, cleanFilename } from '../server/multipart.mjs';
import { detectType } from '../server/file-types.mjs';
import { createPartnerPortal, attemptPartnerLogin } from '../server/partner.mjs';
import { mockVerifier } from '../server/leads.mjs';
import { CONTENT_DOCS, applyContentForm, sameStructure, listPaths, pageFields, siteConsentProblems } from '../server/content-schema.mjs';
import { resolveContentSource } from '../src/lib/content-source.mjs';
import { imageSize } from '../src/lib/image-size.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const memRepo = (opts = {}) => openDb({ file: ':memory:', ...opts });
const call = (port, path, { method = 'GET', headers = {}, body } = {}) => new Promise((resolve, reject) => {
  const req = request({ host: '127.0.0.1', port, path, method, headers, agent: false }, (res) => { let data = ''; res.on('data', (c) => { data += c; }); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data })); });
  req.on('error', reject);
  if (body) req.write(body);
  req.end();
});

// A scripted SMTP server: records commands and the message, offers the given capabilities.
function mockSmtp({ caps = ['AUTH PLAIN LOGIN'], failRcpt = false } = {}) {
  const log = { commands: [], data: '' };
  const server = createNetServer((sock) => {
    let buf = ''; let inData = false; let loginStep = 0;
    sock.write('220 mock.smtp ESMTP\r\n');
    sock.on('data', (d) => {
      buf += d.toString('utf8');
      let i;
      while ((i = buf.indexOf('\r\n')) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 2);
        if (inData) { if (line === '.') { inData = false; sock.write('250 2.0.0 queued as 42\r\n'); } else log.data += `${line}\n`; continue; }
        log.commands.push(line);
        if (loginStep === 1) { loginStep = 2; sock.write('334 UGFzc3dvcmQ6\r\n'); continue; }
        if (loginStep === 2) { loginStep = 0; sock.write('235 ok\r\n'); continue; }
        const cmd = line.split(' ')[0].toUpperCase();
        if (cmd === 'EHLO') sock.write(['250-mock.smtp hello', ...caps.map((c, n) => `250${n === caps.length - 1 ? ' ' : '-'}${c}`)].join('\r\n') + '\r\n');
        else if (line.startsWith('AUTH PLAIN')) sock.write('235 2.7.0 ok\r\n');
        else if (line === 'AUTH LOGIN') { loginStep = 1; sock.write('334 VXNlcm5hbWU6\r\n'); }
        else if (cmd === 'MAIL') sock.write('250 ok\r\n');
        else if (cmd === 'RCPT') sock.write(failRcpt ? '550 no such user\r\n' : '250 ok\r\n');
        else if (cmd === 'DATA') { inData = true; sock.write('354 go ahead\r\n'); }
        else if (cmd === 'QUIT') { sock.write('221 bye\r\n'); sock.end(); }
        else sock.write('502 unknown\r\n');
      }
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, log, port: server.address().port })));
}

test('mailer: SMTP conversation with AUTH PLAIN, dot-stuffing and header injection removed', async () => {
  const { server, log, port } = await mockSmtp();
  try {
    const mailer = createMailer({ host: '127.0.0.1', port, user: 'u@x.io', pass: 'p4ss', from: 'alerts@site.example', allowInsecure: true });
    assert.equal(mailer.configured, true);
    const r = await mailer.send({ to: 'inbox@example.com', subject: 'New lead\r\nBcc: evil@x.io', text: 'line one\n.starts with a dot\nend' });
    assert.equal(r.ok, true);
    assert.ok(log.commands[0].startsWith('EHLO '));
    assert.equal(log.commands[1], `AUTH PLAIN ${Buffer.from('\0u@x.io\0p4ss').toString('base64')}`);
    assert.ok(log.commands.includes('MAIL FROM:<alerts@site.example>'));
    assert.ok(log.commands.includes('RCPT TO:<inbox@example.com>'));
    assert.ok(log.commands.includes('QUIT'));
    assert.match(log.data, /^Subject: New lead Bcc: evil@x\.io$/m, 'CR/LF stripped from the subject (no injected header)');
    assert.doesNotMatch(log.data, /^Bcc:/m);
    const body = Buffer.from(log.data.split('\n\n').slice(1).join('').replace(/\s+/g, ''), 'base64').toString('utf8');
    assert.equal(body, 'line one\r\n.starts with a dot\r\nend');
  } finally { server.close(); }
});

test('mailer: AUTH LOGIN fallback, refuses clear text without STARTTLS, reports SMTP errors, validates addresses', async () => {
  const a = await mockSmtp({ caps: ['AUTH LOGIN'] });
  try {
    await createMailer({ host: '127.0.0.1', port: a.port, user: 'user', pass: 'secret', from: 'a@site.example', allowInsecure: true }).send({ to: 'b@example.com', subject: 's', text: 't' });
    assert.deepEqual(a.log.commands.slice(1, 4), ['AUTH LOGIN', Buffer.from('user').toString('base64'), Buffer.from('secret').toString('base64')]);
  } finally { a.server.close(); }
  const b = await mockSmtp({ caps: ['AUTH PLAIN'] });
  try {
    await assert.rejects(createMailer({ host: '127.0.0.1', port: b.port, user: 'u', pass: 'p', from: 'a@site.example' }).send({ to: 'b@example.com', subject: 's', text: 't' }), /STARTTLS/);
    assert.ok(!b.log.commands.some((c) => c.startsWith('AUTH')), 'credentials never sent without TLS');
  } finally { b.server.close(); }
  const c = await mockSmtp({ failRcpt: true });
  try {
    await assert.rejects(createMailer({ host: '127.0.0.1', port: c.port, from: 'a@site.example', allowInsecure: true }).send({ to: 'b@example.com', subject: 's', text: 't' }), /RCPT TO failed: 550/);
  } finally { c.server.close(); }
  await assert.rejects(createMailer({ host: '127.0.0.1', port: 1, from: 'a@site.example' }).send({ to: 'bad address\r\nRCPT TO:<x@y.z>', subject: 's', text: 't' }), /Invalid recipient/);
  assert.equal(createMailer(null).configured, false);
  assert.equal(createMailer({ host: 'h', port: 25, from: 'not an address' }).configured, false);
  assert.match(buildMessage({ from: 'a@b.co', to: 'c@d.co', subject: 'Résumé', text: 'x' }), /^Subject: =\?UTF-8\?B\?/m, 'non-ASCII subject encoded');
});

test('CSV export: formula injection neutralised, quoting and BOM', () => {
  for (const v of ['=1+1', '+SUM(A1)', '-2+3', '@cmd', '\tx', '\rx']) assert.ok(csvCell(v).replace(/^"/, '').startsWith("'"), JSON.stringify(v));
  assert.equal(csvCell('plain'), 'plain');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('two\nlines'), '"two\nlines"');
  assert.equal(csvCell(['a', 'b']), 'a; b');
  assert.equal(csvCell(null), '');
  const csv = leadsCsv([{ reference: 'IND-1', receivedAt: 'x', status: 'new', formType: 'expert', route: 'r', data: { fullName: '=HYPERLINK("http://evil")', message: '-1' }, consent: {}, source: {}, spam: {}, notes: '' }]);
  assert.equal(csv.charCodeAt(0), 0xfeff, 'UTF-8 BOM for spreadsheet apps');
  assert.ok(csv.includes(`"'=HYPERLINK(""http://evil"")"`));
  assert.ok(csv.includes(",'-1,"));
});

const fakeReq = (body, boundary, extra = {}) => Object.assign(Readable.from([Buffer.from(body)]), { headers: { 'content-type': `multipart/form-data; boundary=${boundary}`, ...extra } });
const mp = (boundary, parts) => parts.map((p) => `--${boundary}\r\nContent-Disposition: form-data; name="${p.name}"${p.filename !== undefined ? `; filename="${p.filename}"` : ''}\r\n${p.type ? `Content-Type: ${p.type}\r\n` : ''}\r\n${p.value}\r\n`).join('') + `--${boundary}--\r\n`;

test('multipart: fields and files parsed, client filename and type distrusted, limits enforced, temp files cleaned up', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'ommo-mp-'));
  try {
    const B = 'xYz123';
    const ok = await parseMultipart(fakeReq(mp(B, [{ name: '_csrf', value: 'tok' }, { name: 'title', value: 'Déck' }, { name: 'file', filename: '..\\..\\evil/name.pdf', type: 'text/html', value: '%PDF-1.4 hello' }]), B), { tmpDir: tmp, maxFileBytes: 1024 });
    assert.equal(ok.fields._csrf, 'tok'); assert.equal(ok.fields.title, 'Déck');
    assert.equal(ok.files.length, 1);
    assert.equal(ok.files[0].filename, 'name.pdf', 'path parts dropped');
    assert.equal(ok.files[0].size, 14);
    assert.equal(readFileSync(ok.files[0].path, 'utf8'), '%PDF-1.4 hello');
    assert.equal(detectType(ok.files[0].path, ok.files[0].filename)?.mime, 'application/pdf', 'type from the bytes, not the client Content-Type');
    assert.equal(detectType(ok.files[0].path, 'name.docx'), null, 'extension must match the bytes');
    assert.equal(detectType(ok.files[0].path, 'name.html', ['pdf', 'html']), null, 'types outside the table are refused');
    rmSync(ok.files[0].path);
    const empty = await parseMultipart(fakeReq(mp(B, [{ name: 'file', filename: '', value: '' }]), B), { tmpDir: tmp });
    assert.equal(empty.files.length, 0, 'an empty file input is not a file');
    await assert.rejects(parseMultipart(fakeReq(mp(B, [{ name: 'file', filename: 'a.pdf', value: 'x'.repeat(2000) }]), B), { tmpDir: tmp, maxFileBytes: 1000 }), (e) => e.status === 413);
    await assert.rejects(parseMultipart(fakeReq(mp(B, [{ name: 'file', filename: 'a.pdf', value: 'a' }, { name: 'file', filename: 'b.pdf', value: 'b' }]), B), { tmpDir: tmp }), (e) => e.status === 413);
    await assert.rejects(parseMultipart(fakeReq(mp(B, Array.from({ length: 5 }, (_, i) => ({ name: `f${i}`, value: 'v' }))), B), { tmpDir: tmp, maxFields: 3 }), (e) => e.status === 413);
    await assert.rejects(parseMultipart(fakeReq(mp(B, [{ name: 'big', value: 'v'.repeat(100) }]), B), { tmpDir: tmp, maxFieldBytes: 50 }), (e) => e.status === 413);
    await assert.rejects(parseMultipart(fakeReq('x', B, { 'content-length': String(200 * 1024 * 1024) }), { tmpDir: tmp, maxFileBytes: 1024 }), (e) => e.status === 413);
    await assert.rejects(parseMultipart(fakeReq(`--${B}\r\nContent-Disposition: form-data; name="a"\r\n\r\nunterminated`, B), { tmpDir: tmp }), (e) => e.status === 400);
    await assert.rejects(parseMultipart(fakeReq(mp(B, [{ name: 'other', filename: 'a.pdf', value: 'x' }]), B), { tmpDir: tmp, fileFields: ['file'] }), (e) => e.status === 400);
    await assert.rejects(parseMultipart(Object.assign(Readable.from([]), { headers: { 'content-type': 'text/plain' } }), { tmpDir: tmp }), (e) => e.status === 400);
    assert.deepEqual(readdirSync(tmp), [], 'no temp files left after failures');
    assert.equal(cleanFilename('C:\\Users\\x\\"q".pdf'), 'q.pdf');
    // A body split across many small chunks parses the same.
    const raw = mp(B, [{ name: 'file', filename: 'c.pdf', value: '%PDF-' + 'z'.repeat(5000) }]);
    const chunks = raw.match(/[\s\S]{1,7}/g).map((s) => Buffer.from(s));
    const split = await parseMultipart(Object.assign(Readable.from(chunks), { headers: { 'content-type': `multipart/form-data; boundary=${B}` } }), { tmpDir: tmp, maxFileBytes: 10000 });
    assert.equal(split.files[0].size, 5005);
    rmSync(split.files[0].path);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});

test('image size: PNG dimensions read from the header', () => {
  const png = Buffer.alloc(33); png.writeUInt32BE(0x89504e47, 0); png.writeUInt32BE(0x0d0a1a0a, 4); png.write('IHDR', 12, 'latin1'); png.writeUInt32BE(1200, 16); png.writeUInt32BE(675, 20);
  assert.deepEqual(imageSize(png), { type: 'png', width: 1200, height: 675 });
  assert.equal(imageSize(Buffer.from('not an image at all, really not')), null);
});

test('leads: stored in SQLite; alert has no PII; outbox when email is off; jsonl import; retention', async () => {
  const t = Date.UTC(2026, 9, 12);
  const repo = memRepo({ now: () => t });
  const store = createLeadStore({ repo, mailer: null, adminBase: 'https://admin.example' });
  const rec = { id: 'a1b2c3d4e5f60718', reference: 'IND-261012-AAAAAA', receivedAt: new Date(t).toISOString(), formType: 'expert', route: 'practice:campaign-operations', practiceGroup: 'operations', nurture: false, score: 55, grade: 'B',
    data: { fullName: 'Jo Buyer', email: 'jo@pharma.example', company: 'Pharma Co', message: 'Secret project details', topic: 'campaign-operations' }, consent: { privacy: { given: true, version: 'v1' } }, source: { page: '/contact/' }, spam: { suspect: false } };
  await store.createLead(rec);
  await store.notify(rec); await store.flush();
  const saved = repo.leads.byReference('IND-261012-AAAAAA');
  assert.equal(saved.offerGroup, 'operations'); assert.equal(saved.status, 'new'); assert.equal(saved.data.company, 'Pharma Co');
  assert.equal(repo.outbox.list()[0].status, 'no_recipient');
  repo.settings.set('lead_alert_to', 'leads@example.com');
  await store.notify(rec); await store.flush();
  const o2 = repo.outbox.list()[0];
  assert.equal(o2.status, 'not_configured');
  for (const pii of ['Jo Buyer', 'jo@pharma.example', 'Pharma Co', 'Secret project']) assert.ok(!o2.body.includes(pii) && !o2.subject.includes(pii), `alert must not contain ${pii}`);
  assert.ok(o2.body.includes('IND-261012-AAAAAA') && o2.body.includes('https://admin.example/admin/leads/a1b2c3d4e5f60718'));
  const sent = [];
  const ok = createLeadStore({ repo, mailer: { configured: true, send: async (m) => { sent.push(m); } } });
  await ok.notify(rec); await ok.flush();
  assert.equal(repo.outbox.list()[0].status, 'sent'); assert.equal(sent[0].to, 'leads@example.com');
  const bad = createLeadStore({ repo, mailer: { configured: true, send: async () => { throw new Error('relay down'); } }, log: { error() {} } });
  await bad.notify(rec); await bad.flush();
  assert.equal(repo.outbox.list()[0].status, 'failed');
  assert.equal(offerGroupOf({ formType: 'rfp', data: { scope: ['campaign-operations', 'ai-search-optimization'] } }), 'operations,growth');
  // Filters: search escapes LIKE wildcards; status; group.
  assert.equal(repo.leads.count({ q: 'pharma co' }), 1); assert.equal(repo.leads.count({ q: '100%' }), 0); assert.equal(repo.leads.count({ status: 'closed' }), 0);
  assert.equal(repo.leads.count({ group: 'operations' }), 1); assert.equal(repo.leads.count({ group: 'growth' }), 0);
  // Import of the wave-1 file: imported once, then moved out of DATA_DIR into backups/.
  const dir = mkdtempSync(join(tmpdir(), 'ommo-jsonl-'));
  try {
    const old = { ...rec, id: 'ffffffffffffffff', reference: 'IND-250101-OLD001', receivedAt: '2025-01-01T00:00:00.000Z' };
    writeFileSync(join(dir, 'leads.jsonl'), `${JSON.stringify(old)}\n${JSON.stringify(rec)}\nnot json\n`);
    const r1 = importLeadsJsonl(repo, dir, { now: t });
    assert.equal(r1.imported, 1); assert.equal(r1.skipped, 1);
    assert.ok(!existsSync(join(dir, 'leads.jsonl')), 'file moved out of DATA_DIR');
    assert.ok(existsSync(join(dir, 'backups', r1.archive)) && /^leads-imported-\d{8}T\d{6}Z\.jsonl\.bak$/.test(r1.archive));
    assert.deepEqual(importLeadsJsonl(repo, dir), { imported: 0, skipped: 0 }, 'nothing left to import');
    assert.equal(repo.leads.byReference('IND-250101-OLD001').importedFrom, 'leads.jsonl');
  } finally { rmSync(dir, { recursive: true, force: true }); }
  // Retention: older than the period deleted (legal hold kept), audit logged.
  repo.leads.insert({ ...rec, id: 'eeeeeeeeeeeeeeee', reference: 'IND-250101-HOLD01', receivedAt: '2025-01-02T00:00:00.000Z' });
  repo.leads.update('eeeeeeeeeeeeeeee', { legalHold: true });
  repo.settings.set('lead_retention_days', '365');
  const rr = runRetention(repo, { now: t });
  assert.deepEqual(rr.references, ['IND-250101-OLD001']);
  assert.ok(repo.leads.byReference('IND-250101-HOLD01'), 'legal hold kept');
  assert.ok(repo.leads.byReference('IND-261012-AAAAAA'), 'recent lead kept');
  assert.equal(repo.audit.list({ action: 'retention.run' }).length, 1, 'one audited run (every run is logged with its counts)');
  assert.equal(runRetention(repo, { now: t }).deleted, 0, 'second run deletes nothing');
  assert.ok(alertMessage({ id: 'x', reference: 'R', formType: 'rfp', offerGroup: 'operations,ai', grade: 'A' }, 'https://a').text.includes('Campaign & Event Operations, AI and Indegene Cortex'));
  repo.close();
});

test('partner portal: isolation between partners, hidden resources, expiry, deactivation, lockout, logout CSRF', async () => {
  let t = Date.UTC(2026, 9, 12, 12);
  const now = () => t;
  const repo = memRepo({ now });
  const up = mkdtempSync(join(tmpdir(), 'ommo-up-'));
  mkdirSync(join(up, 'partner'), { recursive: true });
  writeFileSync(join(up, 'partner', `${'a'.repeat(32)}.pdf`), '%PDF-A');
  writeFileSync(join(up, 'partner', `${'b'.repeat(32)}.pdf`), '%PDF-B');
  const hash = await hashPassword('partner password 1');
  const A = repo.partners.create({ name: 'A', username: 'alpha', passwordHash: hash });
  const Bp = repo.partners.create({ name: 'B', username: 'bravo', passwordHash: hash });
  const rA = repo.partnerResources.create({ title: 'A deck', type: 'deck', kind: 'file', file_path: `${'a'.repeat(32)}.pdf`, original_name: 'a.pdf', mime: 'application/pdf', size: 6 });
  const rB = repo.partnerResources.create({ title: 'B deck', type: 'deck', kind: 'file', file_path: `${'b'.repeat(32)}.pdf`, original_name: 'b.pdf', mime: 'application/pdf', size: 6 });
  const rHidden = repo.partnerResources.create({ title: 'Hidden', type: 'other', kind: 'link', url: 'https://example.com/x', visible: 0 });
  repo.partnerAccess.setForPartner(A, [rA, rHidden]); repo.partnerAccess.setForPartner(Bp, [rB]);
  const portal = createPartnerPortal({ repo, uploadsDir: up, sessionSecret: 's'.repeat(40), now, log: { error() {} } });
  const server = createServer((req, res) => portal(req, res, new URL(req.url, 'http://x'), '127.0.0.1'));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const login = (username, password, headers = { 'sec-fetch-site': 'same-origin' }) => call(port, '/partner/login', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers }, body: new URLSearchParams({ username, password }).toString() });
  const cookieOf = (r) => [].concat(r.headers['set-cookie'] || []).map((c) => c.split(';')[0]).find((c) => /^ommo_partner=.+/.test(c));
  try {
    let r = await login('alpha', 'partner password 1', { origin: 'https://evil.example' });
    assert.equal(r.status, 403, 'cross-site sign-in refused');
    r = await login('alpha', 'partner password 1', {});
    assert.equal(r.status, 400, 'no form token and no same-origin signal: refused');
    r = await login('alpha', 'partner password 1');
    assert.equal(r.status, 303); assert.equal(r.headers.location, '/partner/');
    assert.match([].concat(r.headers['set-cookie']).join(), /ommo_partner=[^;]+; Path=\/partner; HttpOnly; SameSite=Lax/);
    const cA = cookieOf(r);
    r = await call(port, '/partner/', { headers: { cookie: cA } });
    assert.equal(r.status, 200); assert.match(r.body, /A deck/); assert.doesNotMatch(r.body, /B deck/); assert.doesNotMatch(r.body, /Hidden/);
    assert.equal(r.headers['cache-control'], 'no-store'); assert.match(r.headers['x-robots-tag'], /noindex/);
    r = await call(port, `/partner/r/${rB}`, { headers: { cookie: cA } });
    assert.equal(r.status, 404, 'partner A cannot fetch partner B file by id');
    assert.ok(!r.body.includes('%PDF-B'));
    r = await call(port, `/partner/r/${rHidden}`, { headers: { cookie: cA } });
    assert.equal(r.status, 404, 'hidden resource not served');
    r = await call(port, `/partner/r/${rA}`, { headers: { cookie: cA } });
    assert.equal(r.status, 200); assert.equal(r.body, '%PDF-A');
    assert.match(r.headers['content-disposition'], /^attachment; filename="a\.pdf"/); assert.equal(r.headers['x-content-type-options'], 'nosniff');
    r = await call(port, `/partner/r/${rA}`);
    assert.equal(r.status, 303, 'anonymous download goes to sign-in'); assert.equal(r.headers.location, '/partner/login');
    const log = repo.accessLog.list();
    assert.ok(log.some((l) => l.action === 'download' && l.resource_id === rA && l.partner_id === A));
    assert.ok(log.some((l) => l.action === `denied:${rB}` && l.partner_id === A));
    // Deactivation and expiry end open sessions and block sign-in.
    repo.partners.update(A, { active: 0 });
    assert.equal((await call(port, '/partner/', { headers: { cookie: cA } })).status, 303, 'inactive partner session ends');
    assert.equal((await login('alpha', 'partner password 1')).status, 401);
    repo.partners.update(A, { active: 1, expiresAt: t + 1000 });
    const cA2 = cookieOf(await login('alpha', 'partner password 1'));
    assert.ok(cA2);
    t += 2000;
    assert.equal((await call(port, '/partner/', { headers: { cookie: cA2 } })).status, 303, 'expired partner session ends');
    const exp = await attemptPartnerLogin({ repo, username: 'alpha', password: 'partner password 1', now });
    assert.equal(exp.ok, false); assert.equal(exp.reason, 'expired');
    // Lockout after 5 failures, even with the right password; one generic message.
    for (let i = 0; i < 5; i++) assert.equal((await attemptPartnerLogin({ repo, username: 'bravo', password: 'wrong password', now })).ok, false);
    const locked = await attemptPartnerLogin({ repo, username: 'bravo', password: 'partner password 1', now });
    assert.equal(locked.reason, 'locked'); assert.equal(locked.error, exp.error);
    const unknown = await attemptPartnerLogin({ repo, username: 'nobody', password: 'x', now });
    assert.equal(unknown.error, exp.error, 'unknown user: same message');
    t += 16 * 60 * 1000;
    assert.equal((await attemptPartnerLogin({ repo, username: 'bravo', password: 'partner password 1', now })).ok, true, 'unlocked after 15 minutes');
    // Logout needs the session CSRF token.
    const cB = cookieOf(await login('bravo', 'partner password 1'));
    const pageB = await call(port, '/partner/', { headers: { cookie: cB } });
    const form = { 'content-type': 'application/x-www-form-urlencoded', 'sec-fetch-site': 'same-origin' };
    assert.equal((await call(port, '/partner/logout', { method: 'POST', headers: { cookie: cB, ...form }, body: '_csrf=wrong' })).status, 403);
    const csrf = /name="_csrf" value="([^"]+)"/.exec(pageB.body)[1];
    assert.equal((await call(port, '/partner/logout', { method: 'POST', headers: { cookie: cB, ...form }, body: `_csrf=${csrf}` })).status, 303);
    assert.equal((await call(port, '/partner/', { headers: { cookie: cB } })).status, 303, 'signed out');
  } finally {
    await new Promise((r) => server.close(r)); portal.close(); repo.close(); rmSync(up, { recursive: true, force: true });
  }
});

test('content editor: text changes only, structure cannot change, FAQ list within limits, admin-only fields', () => {
  const services = JSON.parse(readFileSync(join(ROOT, 'content', 'services.json'), 'utf8'));
  const spec = CONTENT_DOCS.services;
  const s = services[0];
  const body = {
    'v:seo.title': 'New title for the page',
    'v:problem.0.title': 'Changed problem title',
    'v:problem.9.title': 'index that does not exist',
    'v:slug': 'hacked-slug', 'v:stages.0': 'hacked', 'v:proof.featured': 'other-case', 'v:newKey': 'x', 'v:related.0': 'x',
    'l:faq.0.idx': '0', 'l:faq.0.q': 'Edited question?', 'l:faq.0.a': 'Edited answer.',
    'l:faq.1.idx': '1', 'l:faq.1.q': s.faq[1].q, 'l:faq.1.a': s.faq[1].a, 'l:faq.1.remove': '1',
    'l:faq.7.idx': '', 'l:faq.7.q': 'A brand new question?', 'l:faq.7.a': 'And its answer.',
  };
  const r = applyContentForm(spec, s, body, { role: 'editor' });
  assert.deepEqual(r.errors, {});
  assert.equal(r.root.seo.title, 'New title for the page');
  assert.equal(r.root.problem[0].title, 'Changed problem title');
  assert.equal(r.root.slug, s.slug); assert.deepEqual(r.root.stages, s.stages); assert.equal(r.root.proof.featured, s.proof.featured); assert.deepEqual(r.root.related, s.related);
  assert.equal(r.root.newKey, undefined); assert.equal(r.root.problem.length, s.problem.length);
  assert.equal(r.root.faq[0].q, 'Edited question?');
  assert.ok(!r.root.faq.some((f) => f.q === s.faq[1].q), 'FAQ removed');
  assert.equal(r.root.faq.at(-1).q, 'A brand new question?');
  assert.ok(sameStructure(s, r.root, listPaths(spec)), 'structure unchanged apart from the FAQ list');
  assert.ok(!sameStructure(s, { ...r.root, extra: 1 }, listPaths(spec)));
  assert.ok(!sameStructure(s, { ...r.root, problem: r.root.problem.slice(1) }, listPaths(spec)));
  assert.ok(Object.keys(r.changes).every((p) => ['seo.title', 'problem.0.title', 'faq'].includes(p)), Object.keys(r.changes).join());
  // Validation: same limits as the build; required fields stay required.
  const bad = applyContentForm(spec, s, { 'v:seo.title': 'x'.repeat(49), 'v:seo.description': 'y'.repeat(156), 'v:oneLiner': '   ', 'v:imageId': 'IMG-99' });
  assert.match(bad.errors['seo-title'], /48 characters/); assert.match(bad.errors['seo-description'], /155 characters/);
  assert.match(bad.errors.oneLiner, /required/); assert.match(bad.errors.imageId, /photograph slot/);
  const many = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [[`l:faq.${i}.idx`, ''], [`l:faq.${i}.q`, `Q${i}?`], [`l:faq.${i}.a`, `A${i}.`]]).flat());
  assert.match(applyContentForm(spec, s, many).errors.faq, /12 or fewer/);
  // Arrays of documents (offer cards) keep their length and order.
  const offer = JSON.parse(readFileSync(join(ROOT, 'content', 'offer.json'), 'utf8'));
  const o = applyContentForm(CONTENT_DOCS.offer, offer, { 'v:groups.0.items.0.title': 'Renamed card', 'v:groups.0.items.0.href': '/evil/', 'v:groups.0.items.0.slug': 'x' });
  assert.equal(o.root.groups[0].items[0].title, 'Renamed card'); assert.equal(o.root.groups[0].items[0].href, offer.groups[0].items[0].href); assert.equal(o.root.groups[0].items[0].slug, offer.groups[0].items[0].slug);
  assert.ok(sameStructure(offer, o.root, []));
  // Admin-only site fields are ignored for editors and checked for admins.
  const site = JSON.parse(readFileSync(join(ROOT, 'content', 'site.json'), 'utf8'));
  const ed = applyContentForm(CONTENT_DOCS.site, site, { 'v:positioning': 'Editor tries', 'v:consentText.privacy': 'x', 'v:name': 'New name' }, { role: 'editor' });
  assert.equal(ed.root.positioning, site.positioning); assert.equal(ed.root.consentText.privacy, site.consentText.privacy); assert.equal(ed.root.name, 'New name');
  const ad = applyContentForm(CONTENT_DOCS.site, site, { 'v:consentText.privacy': 'I agree to the Privacy Policy, changed.' }, { role: 'admin' });
  assert.match(siteConsentProblems(site, ad.root)['consentText-version'], /new version/);
  // Every schema group finds fields in the real content (no dead schema).
  for (const [key, sp] of Object.entries(CONTENT_DOCS)) {
    const doc = JSON.parse(readFileSync(join(ROOT, 'content', `${key}.json`), 'utf8'));
    const root = sp.itemKey ? doc[0] : doc;
    assert.ok(pageFields(sp, root).flatMap((g) => g.fields).length > 3, key);
    // Applying the unchanged values is a no-op.
    const echo = Object.fromEntries(pageFields(sp, root).flatMap((g) => g.fields).filter((f) => f.type !== 'list').map((f) => [`v:${f.path}`, f.path.split('.').reduce((x, k) => x[k], root)]));
    const res = applyContentForm(sp, root, echo, { role: 'admin' });
    assert.deepEqual(res.errors, {}, `${key}: current content passes validation`);
    assert.deepEqual(Object.keys(res.changes).filter((p) => (p.split('.').reduce((x, k) => x[k], root) || '').trim() === (p.split('.').reduce((x, k) => x[k], root) || '')), [], `${key}: no-op`);
  }
});

test('build content source: published database content wins over content/, hidden cases and drafts never built; files on request', () => {
  const data = mkdtempSync(join(tmpdir(), 'ommo-src-'));
  try {
    assert.equal(resolveContentSource({ root: ROOT, env: { DATA_DIR: data } }).kind, 'files', 'no database yet: content/');
    assert.throws(() => resolveContentSource({ root: ROOT, env: { DATA_DIR: data, CONTENT_SOURCE: 'db' } }), /no content/);
    const repo = openDb({ dataDir: data, contentDir: join(ROOT, 'content') });
    const cases = repo.content.get('case-studies').published;
    repo.content.setPublished('case-studies', [{ ...cases[0], adminStatus: 'archived' }, ...cases.slice(1)], null, true);
    repo.content.saveDraft('site', { ...repo.content.get('site').draft, name: 'DRAFT ONLY' }, null);
    repo.close();
    const src = resolveContentSource({ root: ROOT, env: { DATA_DIR: data } });
    try {
      assert.equal(src.kind, 'db'); assert.match(src.label, /^database \(published\)/);
      const built = JSON.parse(readFileSync(join(src.dir, 'case-studies.json'), 'utf8'));
      assert.equal(built.length, cases.length - 1, 'archived case left out');
      assert.ok(!built.some((k) => 'adminStatus' in k));
      assert.notEqual(JSON.parse(readFileSync(join(src.dir, 'site.json'), 'utf8')).name, 'DRAFT ONLY', 'drafts never reach a plain build');
    } finally { src.cleanup(); }
    assert.equal(resolveContentSource({ root: ROOT, env: { DATA_DIR: data, CONTENT_SOURCE: 'files' } }).kind, 'files');
    assert.equal(resolveContentSource({ root: ROOT, env: { DATA_DIR: data, CONTENT_DIR: join(ROOT, 'content') } }).kind, 'dir');
  } finally { rmSync(data, { recursive: true, force: true }); }
});

test('admin HTTP: roles, upload guards (route, CSRF, type) and leads through the real handler', async () => {
  const { createHandler } = await import('../server/server.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'ommo-site-'));
  const data = mkdtempSync(join(tmpdir(), 'ommo-w2-'));
  writeFileSync(join(dir, 'index.html'), '<h1>home</h1>'); writeFileSync(join(dir, '404.html'), 'missing');
  const handler = createHandler({ dist: dir, privateDir: join(dir, 'private'), dataDir: data, secret: 'x', verifier: mockVerifier, log: { log() {}, error() {} } });
  const repo = handler.backend().repo;
  const consent = repo.content.get('site').published.consentText.version;
  repo.users.create({ email: 'admin@ommo.local', name: 'Admin', passwordHash: await hashPassword('the right password'), mustChangePassword: false });
  repo.users.create({ email: 'editor@ommo.local', name: 'Editor', role: 'editor', passwordHash: await hashPassword('the right password'), mustChangePassword: false });
  const server = createServer(handler);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const cookieOf = (r, name) => [].concat(r.headers['set-cookie'] || []).map((c) => c.split(';')[0]).find((c) => c.startsWith(`${name}=`));
  const signIn = async (email) => {
    const g = await call(port, '/admin/login');
    const token = /name="_login" value="([^"]+)"/.exec(g.body)[1];
    const r = await call(port, '/admin/login', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: cookieOf(g, 'ommo_login') }, body: new URLSearchParams({ _login: token, email, password: 'the right password' }).toString() });
    const c = cookieOf(r, 'ommo_admin');
    const d = await call(port, '/admin', { headers: { cookie: c } });
    return { c, csrf: /name="_csrf" value="([^"]+)"/.exec(d.body)[1] };
  };
  const multipart = (fields, file) => {
    const B = 'b0und4ry';
    const parts = Object.entries(fields).map(([k, v]) => `--${B}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`);
    if (file) parts.push(`--${B}\r\nContent-Disposition: form-data; name="file"; filename="${file.name}"\r\nContent-Type: application/pdf\r\n\r\n${file.body}\r\n`);
    return { body: parts.join('') + `--${B}--\r\n`, type: `multipart/form-data; boundary=${B}` };
  };
  try {
    // A public lead lands in the database and the admin inbox.
    const lead = { formType: 'expert', fullName: 'Jo Buyer', email: 'jo@pharma.example', company: 'Pharma Co', role: 'director', topic: 'campaign-operations', message: '=1+2', privacy: true, privacyVersion: consent, fillMs: 9000 };
    let r = await call(port, '/api/leads', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(lead) });
    assert.equal(r.status, 200, r.body);
    const ref = JSON.parse(r.body).reference;
    assert.match(ref, /^IND-\d{6}-[0-9A-F]{6}$/, 'reference format unchanged');
    const ed = await signIn('editor@ommo.local');
    r = await call(port, '/admin/leads', { headers: { cookie: ed.c } });
    assert.equal(r.status, 200); assert.ok(r.body.includes(ref));
    r = await call(port, '/admin/leads.csv', { headers: { cookie: ed.c } });
    assert.equal(r.status, 403, 'CSV export is Admin only (audit 03 #8)');
    assert.ok(!(await call(port, '/admin/leads', { headers: { cookie: ed.c } })).body.includes('/admin/leads.csv'), 'editors do not see the export button');
    const adm = await signIn('admin@ommo.local');
    r = await call(port, '/admin/leads.csv', { headers: { cookie: adm.c } });
    assert.equal(r.status, 200); assert.match(r.headers['content-type'], /^text\/csv/); assert.ok(r.body.includes(`'=1+2`), 'formula prefixed');
    const id = repo.leads.byReference(ref).id;
    assert.equal((await call(port, `/admin/leads/${id}/delete`, { method: 'POST', headers: { cookie: ed.c, 'content-type': 'application/x-www-form-urlencoded' }, body: `_csrf=${ed.csrf}` })).status, 404, 'editors cannot delete leads');
    for (const p of ['/admin/partners', '/admin/partner-resources', '/admin/partner-access-log', '/admin/settings']) assert.equal((await call(port, p, { headers: { cookie: ed.c } })).status, 404, `editor: ${p}`);
    assert.equal((await call(port, '/admin/content', { headers: { cookie: ed.c } })).status, 200);
    // Uploads: only on upload routes; CSRF checked; type from the bytes.
    const ad = await signIn('admin@ommo.local');
    let m = multipart({ _csrf: ad.csrf, notes: 'x' }, { name: 'a.pdf', body: '%PDF-1.4' });
    assert.equal((await call(port, `/admin/leads/${id}/notes`, { method: 'POST', headers: { cookie: ad.c, 'content-type': m.type }, body: m.body })).status, 415);
    m = multipart({ _csrf: 'wrong', title: 'T', type: 'deck', kind: 'file' }, { name: 'a.pdf', body: '%PDF-1.4' });
    assert.equal((await call(port, '/admin/partner-resources/new', { method: 'POST', headers: { cookie: ad.c, 'content-type': m.type }, body: m.body })).status, 403);
    m = multipart({ _csrf: ad.csrf, title: 'T', type: 'deck', kind: 'file' }, { name: 'tool.pdf', body: 'MZ this is a program' });
    r = await call(port, '/admin/partner-resources/new', { method: 'POST', headers: { cookie: ad.c, 'content-type': m.type }, body: m.body });
    assert.equal(r.status, 422); assert.match(r.body, /not allowed or its contents do not match/);
    m = multipart({ _csrf: ad.csrf, title: 'Deck', type: 'deck', kind: 'file' }, { name: 'My deck.pdf', body: '%PDF-1.4 ok' });
    r = await call(port, '/admin/partner-resources/new', { method: 'POST', headers: { cookie: ad.c, 'content-type': m.type }, body: m.body });
    assert.equal(r.status, 303);
    const res = repo.partnerResources.list()[0];
    assert.match(res.file_path, /^[a-f0-9]{32}\.pdf$/); assert.equal(res.original_name, 'My deck.pdf'); assert.equal(res.mime, 'application/pdf');
    assert.ok(existsSync(join(data, 'uploads', 'partner', res.file_path)));
    assert.deepEqual(readdirSync(join(data, 'uploads', 'tmp')), [], 'temp uploads cleaned up');
    assert.ok(repo.audit.list({ action: 'partner_resource.create' }).length === 1);
    // Partner files are never reachable from the public site.
    assert.equal((await call(port, `/uploads/partner/${res.file_path}`)).status, 404);
  } finally {
    await new Promise((r) => server.close(r));
    handler.close();
    rmSync(dir, { recursive: true, force: true }); rmSync(data, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------- Sprint 1 regressions
test('db: tx is re-entrant (nested tx becomes a SAVEPOINT; inner failure rolls back only itself)', () => {
  const repo = memRepo();
  repo.tx(() => { repo.settings.set('a', '1'); repo.tx(() => repo.settings.set('b', '2')); });
  assert.equal(repo.settings.get('a'), '1'); assert.equal(repo.settings.get('b'), '2');
  repo.tx(() => {
    repo.settings.set('c', '3');
    assert.throws(() => repo.tx(() => { repo.settings.set('d', '4'); throw new Error('inner'); }), /inner/);
  });
  assert.equal(repo.settings.get('c'), '3'); assert.equal(repo.settings.get('d'), null, 'inner work rolled back');
  assert.throws(() => repo.tx(() => { repo.settings.set('e', '5'); repo.tx(() => repo.settings.set('f', '6')); throw new Error('outer'); }), /outer/);
  assert.equal(repo.settings.get('e'), null); assert.equal(repo.settings.get('f'), null, 'outer failure rolls back nested work');
  // The repo helpers that open their own tx work inside a caller's tx (the partner-edit 500).
  const p = repo.partners.create({ name: 'P', username: 'pp', passwordHash: 'x' });
  const r = repo.partnerResources.create({ title: 'L', type: 'other', kind: 'link', url: 'https://example.com/' });
  repo.tx(() => { repo.partnerAccess.setForPartner(p, [r]); repo.partnerAccess.setForResource(r, [p]); });
  assert.deepEqual(repo.partnerAccess.resourcesOf(p), [r]);
  repo.tx(() => repo.tx(() => repo.tx(() => repo.settings.set('deep', 'ok'))));
  assert.equal(repo.settings.get('deep'), 'ok');
  repo.tx(() => repo.settings.set('after', 'ok')); // depth fully unwound: a new top-level tx works
  repo.close();
});

test('leads.jsonl: a deleted lead stays deleted after the archive is touched, restored and the server restarts; retention purges archives', async () => {
  const { createBackend } = await import('../server/backend.mjs');
  const data = mkdtempSync(join(tmpdir(), 'ommo-resurrect-'));
  const silent = { log() {}, error(e) { throw new Error(String(e)); } };
  const t0 = Date.UTC(2026, 9, 13);
  const lead = (n) => ({ id: n.repeat(16), reference: `IND-261012-${n.repeat(6).toUpperCase()}`, receivedAt: new Date(t0 - DAY_MS).toISOString(), formType: 'expert', route: 'practice:x', data: { email: `${n}@example.com` }, consent: {}, source: {}, spam: {} });
  const A = lead('a'); const B = lead('b');
  writeFileSync(join(data, 'leads.jsonl'), `${JSON.stringify(A)}\n${JSON.stringify(B)}\n`);
  writeFileSync(join(data, 'notifications.jsonl'), '{"subject":"lead from Pharma Co"}\n');
  const boot = (t = t0) => createBackend({ dataDir: data, contentDir: join(ROOT, 'content'), log: silent, mailer: { configured: false }, now: () => t });
  let b = null;
  try {
    b = boot();
    assert.ok(b.repo.leads.byReference(A.reference) && b.repo.leads.byReference(B.reference), 'imported');
    assert.ok(!existsSync(join(data, 'leads.jsonl')) && !existsSync(join(data, 'notifications.jsonl')), 'both files left DATA_DIR');
    const archives = readdirSync(join(data, 'backups'));
    assert.equal(archives.length, 2);
    const leadsArchive = archives.find((f) => f.startsWith('leads-imported-'));
    assert.ok(archives.some((f) => f.startsWith('notifications-archived-')));
    b.repo.leads.delete(b.repo.leads.byReference(A.reference).id); // erasure
    b.close();
    // Touch the archive (a copy, restore or redeploy changes the mtime) and restart.
    utimesSync(join(data, 'backups', leadsArchive), new Date(), new Date());
    b = boot();
    assert.equal(b.repo.leads.byReference(A.reference), null, 'deleted lead stays deleted after restart');
    b.close();
    // Restore the archive into DATA_DIR as leads.jsonl (fresh mtime) and restart: the hash marker refuses it.
    copyFileSync(join(data, 'backups', leadsArchive), join(data, 'leads.jsonl'));
    b = boot();
    assert.equal(b.repo.leads.byReference(A.reference), null, 'restored file does not resurrect the lead');
    assert.ok(b.repo.leads.byReference(B.reference), 'other lead untouched');
    assert.ok(!existsSync(join(data, 'leads.jsonl')), 'restored file archived again');
    assert.equal(b.repo.audit.list({ action: 'leads.import' }).length, 1, 'imported exactly once');
    b.close();
    // A genuinely new file (new content) is still imported, once.
    const C = lead('c');
    writeFileSync(join(data, 'leads.jsonl'), `${JSON.stringify(C)}\n`);
    b = boot();
    assert.ok(b.repo.leads.byReference(C.reference));
    // Retention removes archives past the period (1 day): kept now, purged when run 3 days later.
    b.repo.settings.set('lead_retention_days', '1');
    assert.equal(b.runRetention().archivesDeleted.length, 0, 'archives inside the period are kept');
    b.close();
    b = boot(t0 + 3 * DAY_MS);
    assert.deepEqual(readdirSync(join(data, 'backups')).filter((f) => f.endsWith('.jsonl.bak')), [], 'all archives purged by retention');
    assert.ok(b.repo.audit.list({ action: 'retention.run' }).some((a) => JSON.stringify(a).includes('leads-imported-')), 'purge audited');
    b.close();
    // Legacy marker (wave-2 size:mtime stamp): the file was imported before, so it is archived, not imported again.
    const legacy = mkdtempSync(join(tmpdir(), 'ommo-legacy-'));
    try {
      const repo = openDb({ dataDir: legacy, contentDir: join(ROOT, 'content') });
      repo.settings.set('leads_jsonl_imported', '123:456'); repo.close();
      writeFileSync(join(legacy, 'leads.jsonl'), `${JSON.stringify(A)}\n`);
      const lb = createBackend({ dataDir: legacy, contentDir: join(ROOT, 'content'), log: silent, mailer: { configured: false } });
      assert.equal(lb.repo.leads.byReference(A.reference), null, 'legacy-imported file not imported again');
      assert.ok(!existsSync(join(legacy, 'leads.jsonl')));
      lb.close();
    } finally { rmSync(legacy, { recursive: true, force: true }); }
  } finally { try { b?.close(); } catch { /* closed */ } rmSync(data, { recursive: true, force: true }); }
});

test('admin HTTP: edit partner (deactivate, expiry, assign resources) and edit resource return 303, not 500', async () => {
  const { createHandler } = await import('../server/server.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'ommo-site-'));
  const data = mkdtempSync(join(tmpdir(), 'ommo-pe-'));
  writeFileSync(join(dir, 'index.html'), '<h1>home</h1>'); writeFileSync(join(dir, '404.html'), 'missing');
  const handler = createHandler({ dist: dir, privateDir: join(dir, 'private'), dataDir: data, secret: 'x', verifier: mockVerifier, log: { log() {}, error() {} } });
  const repo = handler.backend().repo;
  repo.users.create({ email: 'admin@ommo.local', name: 'Admin', passwordHash: await hashPassword('the right password'), mustChangePassword: false });
  const server = createServer(handler);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const cookieOf = (r, name) => [].concat(r.headers['set-cookie'] || []).map((c) => c.split(';')[0]).find((c) => c.startsWith(`${name}=`));
  try {
    const g = await call(port, '/admin/login');
    const token = /name="_login" value="([^"]+)"/.exec(g.body)[1];
    const li = await call(port, '/admin/login', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: cookieOf(g, 'ommo_login') }, body: new URLSearchParams({ _login: token, email: 'admin@ommo.local', password: 'the right password' }).toString() });
    const c = cookieOf(li, 'ommo_admin');
    const csrf = /name="_csrf" value="([^"]+)"/.exec((await call(port, '/admin', { headers: { cookie: c } })).body)[1];
    const post = (path, fields) => call(port, path, { method: 'POST', headers: { cookie: c, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams([['_csrf', csrf], ...fields]).toString() });
    const P = repo.partners.create({ name: 'Partner A', username: 'parta', passwordHash: 'x' });
    const P2 = repo.partners.create({ name: 'Partner B', username: 'partb', passwordHash: 'x' });
    const r1 = repo.partnerResources.create({ title: 'Link one', type: 'other', kind: 'link', url: 'https://example.com/1' });
    const r2 = repo.partnerResources.create({ title: 'Link two', type: 'other', kind: 'link', url: 'https://example.com/2' });
    repo.partnerSessions.create({ idHash: 'sess-a', userId: P, csrf: 'c', expiresAt: Date.now() + 3600e3 });
    // Assign two resources and set an expiry; partner stays active.
    let r = await post(`/admin/partners/${P}`, [['name', 'Partner A'], ['organisation', 'Org'], ['active', '1'], ['expires', '2099-01-31'], ['resources', String(r1)], ['resources', String(r2)]]);
    assert.equal(r.status, 303, `partner edit: ${r.status} ${r.body.slice(0, 200)}`);
    assert.deepEqual(repo.partnerAccess.resourcesOf(P).sort(), [r1, r2].sort());
    assert.equal(repo.partners.byId(P).expires_at, Date.UTC(2099, 0, 31, 23, 59, 59, 999));
    assert.ok(repo.partnerSessions.get('sess-a'), 'active partner keeps its session');
    assert.ok(JSON.stringify(repo.audit.list({ action: 'partner.update' })[0]).includes('added'), 'assignment audited');
    // Deactivate and unassign one: sessions end.
    r = await post(`/admin/partners/${P}`, [['name', 'Partner A'], ['organisation', 'Org'], ['expires', '2099-01-31'], ['resources', String(r2)]]);
    assert.equal(r.status, 303);
    assert.equal(repo.partners.byId(P).active, 0, 'deactivated');
    assert.deepEqual(repo.partnerAccess.resourcesOf(P), [r2]);
    assert.equal(repo.partnerSessions.get('sess-a'), null, 'deactivation signs the partner out');
    // Edit a resource: retitle, hide (visible unticked), reorder, assign to both partners.
    r = await post(`/admin/partner-resources/${r1}`, [['title', 'Link one (v2)'], ['type', 'other'], ['description', ''], ['sort', '2'], ['url', 'https://example.com/1b'], ['partners', String(P)], ['partners', String(P2)]]);
    assert.equal(r.status, 303, `resource edit: ${r.status} ${r.body.slice(0, 200)}`);
    const rr = repo.partnerResources.get(r1);
    assert.equal(rr.title, 'Link one (v2)'); assert.equal(rr.visible, 0); assert.equal(rr.sort_order, 2);
    assert.deepEqual(repo.partnerAccess.partnersOf(r1).sort(), [P, P2].sort());
    assert.equal(repo.audit.list({ action: 'partner_resource.update' }).length, 1);
    // A validation error still renders 422 and changes nothing.
    r = await post(`/admin/partner-resources/${r1}`, [['title', ''], ['type', 'other'], ['url', 'https://example.com/1b']]);
    assert.equal(r.status, 422); assert.equal(repo.partnerResources.get(r1).title, 'Link one (v2)');
  } finally {
    await new Promise((r) => server.close(r));
    handler.close();
    rmSync(dir, { recursive: true, force: true }); rmSync(data, { recursive: true, force: true });
  }
});
