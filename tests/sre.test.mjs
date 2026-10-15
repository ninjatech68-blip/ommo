// SRE regression tests (Sprint 2): runtime check, publish lock, observability, backup/restore, nginx config.
//   node --test tests/sre.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir, hostname } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { checkRuntime, assertRuntime } from '../server/runtime-check.mjs';
import { acquireLock, readLock, lockIsStale, LOCK_FILE, createPublisher } from '../server/publish.mjs';
import { createObservability, createLogger, truncateIp, redact } from '../server/log.mjs';
import { tarCreate, tarExtract, createBackup, verifyBackup, restoreBackup, pruneBackups } from '../server/backup.mjs';
import { openDb } from '../server/db.mjs';
import { nginxSiteConf } from '../src/lib/nginx-conf.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = (p) => mkdtempSync(join(tmpdir(), `ommo-sre-${p}-`));
const sink = () => { const lines = []; return { lines, write: (s) => { lines.push(s); return true; } }; };

// ---------------------------------------------------------------- runtime
test('runtime check accepts 24.11+ below 25 and rejects the rest', () => {
  for (const v of ['24.11.0', '24.21.0', '24.99.1']) assert.equal(checkRuntime(v).ok, true, v);
  for (const v of ['20.18.0', '22.13.0', '24.10.9', '25.0.0', '26.1.0']) assert.equal(checkRuntime(v).ok, false, v);
  let code = null;
  assertRuntime({ version: '22.0.0', env: {}, exit: (c) => { code = c; }, log: { error: () => {} } });
  assert.equal(code, 1);
  code = null;
  assertRuntime({ version: '22.0.0', env: { OMMO_SKIP_NODE_CHECK: '1' }, exit: (c) => { code = c; }, log: { warn: () => {} } });
  assert.equal(code, null, 'the override turns the exit into a warning');
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.engines.node, '>=24.11 <25');
  assert.equal(readFileSync(join(ROOT, '.nvmrc'), 'utf8').trim(), '24.21.0');
  assert.equal(checkRuntime(readFileSync(join(ROOT, '.nvmrc'), 'utf8').trim()).ok, true);
});

// ---------------------------------------------------------------- publish lock
test('publish lock: one holder, release, stale detection', () => {
  const dir = tmp('lock');
  try {
    const a = acquireLock(dir, { what: 'test' });
    assert.equal(a.ok, true);
    const b = acquireLock(dir, { what: 'second' });
    assert.equal(b.ok, false, 'a live holder blocks a second writer');
    assert.equal(b.holder.what, 'test');
    a.release();
    assert.equal(existsSync(join(dir, LOCK_FILE)), false, 'release removes the file');
    // A dead pid on this host is stale; so is an old lock from anywhere.
    writeFileSync(join(dir, LOCK_FILE), JSON.stringify({ pid: 2 ** 30, host: hostname(), what: 'crashed', at: Date.now() }));
    assert.equal(lockIsStale(readLock(dir)), true);
    const c = acquireLock(dir, { what: 'takeover' });
    assert.equal(c.ok, true, 'a stale lock is taken over');
    c.release();
    writeFileSync(join(dir, LOCK_FILE), JSON.stringify({ pid: process.pid, host: 'other-host', what: 'remote', at: Date.now() - 16 * 60 * 1000 }));
    assert.equal(lockIsStale(readLock(dir)), true, 'older than 15 minutes');
    writeFileSync(join(dir, LOCK_FILE), JSON.stringify({ pid: process.pid, host: 'other-host', what: 'remote', at: Date.now() }));
    assert.equal(lockIsStale(readLock(dir)), false, 'a fresh lock from another host is respected');
    writeFileSync(join(dir, LOCK_FILE), 'not json');
    assert.equal(acquireLock(dir).ok, true, 'a corrupt lock file is stale');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('admin publish and rollback refuse while another process holds the live-site lock', async () => {
  const dir = tmp('publock');
  const repo = openDb({ dataDir: dir, contentDir: join(ROOT, 'content') });
  try {
    writeFileSync(join(dir, LOCK_FILE), JSON.stringify({ pid: process.pid, host: hostname(), what: 'build (src/build.mjs)', at: Date.now() }));
    const pub = createPublisher({ repo, dataDir: dir, liveDir: join(dir, 'live'), log: { error: () => {} } });
    const r = await pub.publish({ userId: null });
    assert.equal(r.ok, false);
    assert.match(r.error, /Another build of the live site is running/);
    const rb = await pub.rollback({ userId: null, id: 1 });
    assert.equal(rb.ok, false);
    assert.equal(readLock(dir).what, 'build (src/build.mjs)', 'the other holder keeps its lock');
  } finally { repo.close(); rmSync(dir, { recursive: true, force: true }); }
});

test('a build into the live site folder exits 5 while the lock is held', () => {
  const dir = tmp('buildlock');
  try {
    writeFileSync(join(dir, LOCK_FILE), JSON.stringify({ pid: process.pid, host: hostname(), what: 'publish', at: Date.now() }));
    const r = spawnSync(process.execPath, ['src/build.mjs'], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, OMMO_OUT: 'sre-locktest', OMMO_OUT_DIR: '', SITE_DIR: '.out-sre-locktest', DATA_DIR: dir, CONTENT_SOURCE: 'files' } });
    assert.equal(r.status, 5, r.stderr);
    assert.match(r.stderr, /being built or published \(publish by pid/);
    assert.equal(existsSync(join(ROOT, '.out-sre-locktest.tmp')), false, 'nothing was built');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// ---------------------------------------------------------------- observability
test('log privacy: truncated addresses, e-mails redacted, JSON lines', () => {
  assert.equal(truncateIp('203.0.113.77'), '203.0.113.0');
  assert.equal(truncateIp('::ffff:198.51.100.9'), '198.51.100.0');
  assert.equal(truncateIp('2001:db8:85a3:8d3:1319:8a2e:370:7348'), '2001:db8:85a3::/48');
  assert.equal(truncateIp(''), '');
  assert.equal(redact('lead from jane.doe@pharma.example failed'), 'lead from [email] failed');
  const out = sink();
  const log = createLogger({ stream: out, errStream: out, level: 'info' });
  log.debug('hidden');
  log.log('[leads] alert to ops@example.com sent');
  log.error(new Error('boom for x@y.io'));
  assert.equal(out.lines.length, 2, 'debug is below the level');
  const [a, b] = out.lines.map((l) => JSON.parse(l));
  assert.equal(a.level, 'info');
  assert.equal(a.msg, '[leads] alert to [email] sent');
  assert.equal(b.level, 'error');
  assert.doesNotMatch(JSON.stringify(b), /x@y\.io/);
  assert.ok(a.ts && !Number.isNaN(Date.parse(a.ts)));
});

async function withServer(handler, fn) {
  const server = createServer(handler);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try { return await fn(base); } finally { await new Promise((r) => server.close(r)); }
}

test('access log, counters, /healthz, /readyz and /metrics', async () => {
  const dir = tmp('obs');
  const dist = join(dir, 'site');
  mkdirSync(dist, { recursive: true });
  const priv = `${dist}.private`;
  mkdirSync(priv, { recursive: true });
  writeFileSync(join(priv, 'build-info.json'), JSON.stringify({ buildId: 'abc123def4567890', mode: 'production' }));
  const repo = openDb({ dataDir: dir });
  const out = sink();
  const obs = createObservability({ dataDir: dir, dist, privateDir: priv, getDb: () => repo.db, stream: out, errStream: out, minFreeMb: 1 });
  const app = async (req, res) => {
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/api/leads') {
      const body = await new Promise((r) => { let s = ''; req.on('data', (d) => { s += d; }); req.on('end', () => r(s)); });
      if (body.includes('website=bot')) { obs.logger.log('[leads] discarded (honeypot)'); res.writeHead(200); return res.end('{}'); }
      if (body.includes('bad')) { res.writeHead(422); return res.end('{}'); }
      if (req.headers.origin === 'https://evil.example') { res.writeHead(403); return res.end('{}'); }
      res.writeHead(200); return res.end('{}');
    }
    if (u.pathname === '/boom') throw new Error('kaput');
    res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('ok');
  };
  app.close = () => 'closed';
  const wrapped = obs.wrap(app);
  assert.equal(wrapped.close(), 'closed', 'handler helpers are kept');
  try {
    await withServer(wrapped, async (base) => {
      const r1 = await fetch(`${base}/case-studies/?email=jane@pharma.example&utm_source=x`, { headers: { 'X-Request-Id': 'req-12345678' } });
      assert.equal(r1.headers.get('x-request-id'), 'req-12345678');
      const post = (body, headers = {}) => fetch(`${base}/api/leads`, { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...headers } });
      await post('email=jane%40pharma.example');
      await post('website=bot');
      await post('bad=1');
      await post('ok=1', { Origin: 'https://evil.example' });
      const boom = await fetch(`${base}/boom`);
      assert.equal(boom.status, 500);
      assert.deepEqual(await boom.json(), { ok: false, error: 'server_error' });
      const h = await (await fetch(`${base}/healthz`)).json();
      assert.deepEqual(h, { ok: true, build: 'abc123def4567890' });
      // readiness: ok with the site present; 503 once index.html is missing
      writeFileSync(join(dist, 'index.html'), '<!doctype html>');
      const ready = await fetch(`${base}/readyz`);
      const rb = await ready.json();
      assert.equal(ready.status, 200, JSON.stringify(rb));
      assert.equal(rb.checks.db, 'ok');
      assert.equal(rb.checks.site, 'ok');
      assert.equal(rb.checks.disk, 'ok');
      assert.equal(rb.build, 'abc123def4567890');
      rmSync(join(dist, 'index.html'));
      assert.equal((await fetch(`${base}/readyz`)).status, 503);
      repo.audit.add({ action: 'login.locked' });
      repo.audit.add({ action: 'csrf.rejected' });
      repo.audit.add({ action: 'publish' });
      repo.audit.add({ action: 'publish.failed' });
      const m = await fetch(`${base}/metrics`);
      assert.equal(m.status, 200);
      const text = await m.text();
      assert.match(text, /ommo_http_requests_total\{class="2xx"\} \d+/);
      assert.match(text, /ommo_http_requests_total\{class="5xx"\} 2/, 'the 500 and the 503 from /readyz');
      assert.match(text, /ommo_leads_total\{result="accepted"\} 1/);
      assert.match(text, /ommo_leads_total\{result="spam"\} 1/);
      assert.match(text, /ommo_leads_total\{result="rejected"\} 2/);
      assert.match(text, /ommo_csrf_rejected_total 2/, 'API 403 + audit csrf.rejected');
      assert.match(text, /ommo_lockouts_total 1/);
      assert.match(text, /ommo_publish_total\{result="ok"\} 1/);
      assert.match(text, /ommo_publish_total\{result="failed"\} 1/);
      assert.match(text, /ommo_http_request_duration_seconds_bucket\{le="\+Inf"\} \d+/);
      assert.match(text, /ommo_build_info\{build_id="abc123def4567890",release="none"\} 1/);
      assert.equal((await fetch(`${base}/metrics`, { headers: { 'X-Forwarded-For': '203.0.113.5' } })).status, 404, 'proxied callers do not get metrics');
    });
    const lines = out.lines.map((l) => JSON.parse(l));
    const access = lines.filter((l) => l.msg === 'request');
    const first = access.find((l) => l.path === '/case-studies/');
    assert.equal(first.reqId, 'req-12345678');
    assert.equal(first.method, 'GET');
    assert.equal(first.status, 200);
    assert.equal(typeof first.ms, 'number');
    assert.equal(first.ip, '127.0.0.0');
    const all = out.lines.join('\n');
    assert.doesNotMatch(all, /jane|pharma\.example|utm_source|website=bot/, 'no query strings, bodies or e-mail addresses');
    assert.ok(lines.some((l) => l.level === 'error' && l.err && l.reqId), 'the 500 is logged with its request id');
    assert.ok(!access.some((l) => l.path === '/healthz'), 'successful probes are not access-logged');
  } finally { repo.close(); rmSync(dir, { recursive: true, force: true }); }
});

test('/metrics with METRICS_TOKEN requires the bearer token', async () => {
  const obs = createObservability({ metricsToken: 's3cret-token-value', stream: sink(), errStream: sink() });
  await withServer(obs.wrap((req, res) => res.end('x')), async (base) => {
    assert.equal((await fetch(`${base}/metrics`)).status, 404);
    assert.equal((await fetch(`${base}/metrics`, { headers: { Authorization: 'Bearer s3cret-token-value' } })).status, 200);
  });
});

// ---------------------------------------------------------------- backup / restore
test('tar round trip, long names, and refusal of unsafe paths', () => {
  const dir = tmp('tar');
  try {
    const src = join(dir, 'src');
    const long = join(src, 'a'.repeat(60), 'b'.repeat(60));
    mkdirSync(long, { recursive: true });
    writeFileSync(join(long, 'file.bin'), Buffer.from([0, 1, 2, 255]));
    writeFileSync(join(src, 'top.txt'), 'hello');
    assert.equal(tarCreate(src, join(dir, 'x.tar')), 4);   // 2 folders + 2 files
    tarExtract(join(dir, 'x.tar'), join(dir, 'out'));
    assert.deepEqual([...readFileSync(join(dir, 'out', 'a'.repeat(60), 'b'.repeat(60), 'file.bin'))], [0, 1, 2, 255]);
    assert.equal(readFileSync(join(dir, 'out', 'top.txt'), 'utf8'), 'hello');
    // Hand-made archive with ../ in the name.
    const evil = join(dir, 'evil');
    mkdirSync(join(evil, 'x'), { recursive: true });
    writeFileSync(join(evil, 'x', 'y'), 'z');
    tarCreate(evil, join(dir, 'evil.tar'));
    const buf = readFileSync(join(dir, 'evil.tar'));
    // Rename the second entry "x/y" to "../y" and fix its checksum.
    const off = 512;
    buf.write('../y\0', off, 'utf8');
    buf.fill(0x20, off + 148, off + 156);
    let sum = 0; for (let i = off; i < off + 512; i++) sum += buf[i];
    buf.write(sum.toString(8).padStart(6, '0') + '\0 ', off + 148, 8, 'ascii');
    writeFileSync(join(dir, 'evil.tar'), buf);
    assert.throws(() => tarExtract(join(dir, 'evil.tar'), join(dir, 'evil-out')), /unsafe path/);
    assert.equal(existsSync(join(dir, 'y')), false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('backup + verify + restore; tamper detection; overwrite refusal; pruning', () => {
  const dir = tmp('bk');
  try {
    const data = join(dir, 'data');
    const repo = openDb({ dataDir: data, contentDir: join(ROOT, 'content') });
    repo.users.create({ email: 'b@example.invalid', name: 'B', passwordHash: 'x' });
    repo.close();
    mkdirSync(join(data, 'uploads', 'media'), { recursive: true });
    writeFileSync(join(data, 'uploads', 'media', 'a.png'), 'png');
    const r = createBackup({ dataDir: data, outDir: join(dir, 'out') });
    assert.ok(existsSync(join(r.dir, 'SHA256SUMS')));
    assert.equal(r.manifest.counts.users, 1);
    assert.equal(verifyBackup(r.dir).ok, true);
    assert.throws(() => restoreBackup({ backupDir: r.dir, targetDir: data }), /--force/, 'the live database is not overwritten');
    const target = join(dir, 'restored');
    restoreBackup({ backupDir: r.dir, targetDir: target });
    assert.equal(readFileSync(join(target, 'uploads', 'media', 'a.png'), 'utf8'), 'png');
    writeFileSync(join(r.dir, 'ommo.db'), 'corrupted');
    const v = verifyBackup(r.dir);
    assert.equal(v.ok, false);
    assert.match(v.problems.join(' '), /ommo\.db/);
    assert.throws(() => restoreBackup({ backupDir: r.dir, targetDir: join(dir, 'other') }), /failed verification/);
    // Pruning by the stamp in the folder name.
    const outDir = join(dir, 'prune');
    for (const n of ['ommo-backup-20260101T000000Z', 'ommo-backup-20261001T000000Z', 'unrelated-folder']) mkdirSync(join(outDir, n), { recursive: true });
    const removed = pruneBackups({ outDir, keepDays: 30, now: Date.parse('2026-10-14T00:00:00Z') });
    assert.deepEqual(removed, ['ommo-backup-20260101T000000Z']);
    assert.ok(existsSync(join(outDir, 'unrelated-folder')));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// ---------------------------------------------------------------- nginx
test('nginx config: TLS + HTTP/2, proxied routes, body limits, brotli/gzip static, HSTS, XFF', () => {
  const conf = nginxSiteConf({ headers: { 'Content-Security-Policy': "default-src 'self'", 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' }, redirects: { '/old/': '/new/#x', '/index.html': '/' }, serverName: 'www.example.com', reportingEndpoints: 'csp="/api/csp-report"' });
  for (const s of ['listen 443 ssl http2;', 'gzip_static on;', '# brotli_static on;', 'client_max_body_size 1m;', 'client_max_body_size 51m;',
    'proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;', 'proxy_set_header X-Forwarded-Proto $scheme;', 'proxy_read_timeout 60s;',
    'location ^~ /admin {', 'location ^~ /partner/ {', 'location ^~ /api/ {', 'location = /healthz {', 'location = /readyz {', 'location = /metrics { return 404; }', 'location = /.well-known/security.txt {', "add_header Reporting-Endpoints 'csp=\"/api/csp-report\"' always;",
    'add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;', 'location = /old/ { return 301 "/new/#x"; }', 'return 301 https://$host$request_uri;']) {
    assert.ok(conf.includes(s), `missing: ${s}`);
  }
  // Upload limits are nested inside the ^~ /admin prefix location, where nginx evaluates them.
  const admin = conf.slice(conf.indexOf('location ^~ /admin {'), conf.indexOf('location = /admin/login'));
  assert.ok(admin.includes('client_max_body_size 51m;') && admin.includes('client_max_body_size 9m;'));
  const braces = [...conf].reduce((n, ch) => n + (ch === '{' ? 1 : ch === '}' ? -1 : 0), 0);
  assert.equal(braces, 0, 'balanced braces');
  const ref = readFileSync(join(ROOT, 'deploy', 'nginx.conf'), 'utf8');
  for (const s of ['listen 443 ssl http2;', 'location ^~ /admin {', 'client_max_body_size 51m;', 'location = /readyz {', 'location = /.well-known/security.txt {', 'add_header Reporting-Endpoints']) assert.ok(ref.includes(s), `deploy/nginx.conf is missing ${s}`);
});
