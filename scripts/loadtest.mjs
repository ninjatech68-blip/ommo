// Zero-dependency load test (re-audit 07, "Capacity planning"): runs against a local PRODUCTION server
// that it starts itself on a free port with a throwaway DATA_DIR, so nothing real is touched.
//
//   node scripts/loadtest.mjs --build                 build .out-loadtest (production) first, remove it after
//   node scripts/loadtest.mjs --site .out-x           use an existing production build
//   options: --duration 20 (seconds per scenario) --concurrency 16 --admin-concurrency 4
//            --only static,lead,admin   --json reports/loadtest.json
//
// Scenarios (one after the other, each for --duration seconds with --concurrency workers):
//   static   GET every page in the build's sitemap (Accept-Encoding: br, gzip, like a browser)
//   lead     GET /api/pow, then POST /api/leads with a valid proof of work. The proofs (16-bit, solved on
//            the visitor's device in real life) are solved before the timed run in worker threads, from
//            challenges fetched then (they stay valid 30 min), so the client's hashing does not limit the rps.
//            --lead-tokens 1500 proofs; the run ends early if they are used up.
//   admin    GET /admin/login -> POST the password (scrypt) for one of 200 seeded editor accounts
// Each simulated client sends its own X-Forwarded-For address (the server runs with TRUST_PROXY=1, as
// behind nginx), so per-IP limits behave as they would for many visitors. 429 answers are counted as
// "limited", not as errors. Reported per scenario: requests, rps, p50/p95/p99/max latency, errors.
// Also reported: the machine (CPUs, memory, OS) and how busy the CPUs were before and during each run.
// The client runs on the same machine, so the numbers are a lower bound for a dedicated server.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtempSync, rmSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir, cpus, totalmem, freemem, platform, release, arch } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { Worker } from 'node:worker_threads';
import { assertRuntime } from '../server/runtime-check.mjs';

assertRuntime();
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i === -1 ? dflt : args[i + 1]; };
const has = (name) => args.includes(`--${name}`);
const DURATION = Number(opt('duration', 20)) * 1000;
const CONC = Number(opt('concurrency', 16));
const ADMIN_CONC = Number(opt('admin-concurrency', 4));
const ONLY = new Set(String(opt('only', 'static,lead,admin')).split(','));
const JSON_OUT = opt('json', '');
let SITE = opt('site', '');
const BUILD = has('build');
const ADMIN_USERS = 200;
const LEAD_TOKENS = Number(opt('lead-tokens', 1500));
const PASSWORD = 'load test lantern harbour 7';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise((res, rej) => { const s = createServer(); s.unref(); s.on('error', rej); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => res(port)); }); });
const cpuSnap = () => cpus().map((c) => c.times);
const busyPct = (a, b) => { let busy = 0, total = 0; for (let i = 0; i < a.length; i++) { const d = (k) => b[i][k] - a[i][k]; const t = d('user') + d('nice') + d('sys') + d('idle') + d('irq'); total += t; busy += t - d('idle'); } return total ? Math.round((busy / total) * 100) : 0; };
const pct = (sorted, p) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)] : 0);

if (BUILD) {
  SITE = '.out-loadtest';
  console.log('Building .out-loadtest (production)...');
  const data = mkdtempSync(join(tmpdir(), 'ommo-load-build-'));
  const b = spawnSync(process.execPath, ['src/build.mjs', '--production'], { cwd: ROOT, env: { ...process.env, OMMO_OUT: 'loadtest', OMMO_OUT_DIR: '', CONTENT_DIR: '', CONTENT_SOURCE: 'files', DATA_DIR: data }, encoding: 'utf8', maxBuffer: 1 << 26 });
  rmSync(data, { recursive: true, force: true });
  if (b.status !== 0) { console.error(String(b.stdout).slice(-2000), String(b.stderr).slice(-2000)); process.exit(1); }
}
if (!SITE || !existsSync(join(ROOT, SITE, 'index.html'))) { console.error('Give --site <production build folder> or --build.'); process.exit(2); }
const siteDir = resolve(ROOT, SITE);
const paths = [...readFileSync(join(siteDir, 'sitemap.xml'), 'utf8').matchAll(/<loc>[^<]*?(\/[^<]*)<\/loc>/g)].map((m) => m[1].replace(/^https?:\/\/[^/]+/, '')).filter(Boolean);
if (!paths.length) paths.push('/');

// ---------------------------------------------------------------- server (production mode, throwaway data)
const DATA = mkdtempSync(join(tmpdir(), 'ommo-load-data-'));
const { openDb } = await import('../server/db.mjs');
const { hashPassword } = await import('../server/auth.mjs');
{
  const repo = openDb({ dataDir: DATA });
  const hash = await hashPassword(PASSWORD);
  for (let i = 0; i < ADMIN_USERS; i++) repo.users.create({ email: `load${i}@ommo.local`, name: `Load ${i}`, role: 'editor', passwordHash: hash, mustChangePassword: false });
  repo.close();
}
const secret = () => randomBytes(32).toString('base64url');
const PORT = await freePort();
const BASE = `http://127.0.0.1:${PORT}`;
const server = spawn(process.execPath, ['server/server.mjs'], {
  cwd: ROOT, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, NODE_ENV: 'production', PORT: String(PORT), HOST: '127.0.0.1', SITE_DIR: siteDir, DATA_DIR: DATA, TRUST_PROXY: '1', LEADS_RATE_MAX: '1000000', LOG_LEVEL: 'warn', DOWNLOAD_SECRET: secret(), ADMIN_SESSION_SECRET: secret(), PARTNER_SESSION_SECRET: secret(), MFA_ENCRYPTION_KEY: secret(), POW_SECRET: secret() },
});
let serverLog = '';
server.stdout.on('data', (d) => { serverLog = (serverLog + d).slice(-20000); }); server.stderr.on('data', (d) => { serverLog = (serverLog + d).slice(-20000); });
let up = false;
for (const t0 = Date.now(); Date.now() - t0 < 60000 && server.exitCode === null;) { try { if ((await fetch(`${BASE}/readyz`)).ok) { up = true; break; } } catch { /* starting */ } await sleep(200); }
if (!up) { console.error('Server did not become ready:\n' + serverLog); server.kill(); process.exit(1); }

// ---------------------------------------------------------------- proof-of-work solver pool (off the timing thread)
const SOLVER = `const { parentPort } = require('node:worker_threads'); const { createHash } = require('node:crypto');
const lz = (b) => { let n = 0; for (const x of b) { if (x === 0) { n += 8; continue; } return n + Math.clz32(x) - 24; } return n; };
parentPort.on('message', ({ id, challenge, difficulty }) => { let nonce = 0; while (lz(createHash('sha256').update(challenge + ':' + nonce).digest()) < difficulty) nonce++; parentPort.postMessage({ id, token: challenge + ':' + nonce }); });`;
async function presolve(n) {
  const solvers = Array.from({ length: Math.max(1, cpus().length - 2) }, () => new Worker(SOLVER, { eval: true }));
  const pending = new Map(); let solveId = 0; let rr = 0;
  for (const w of solvers) w.on('message', ({ id, token }) => { pending.get(id)?.(token); pending.delete(id); });
  const solve = (challenge, difficulty) => new Promise((r) => { const id = ++solveId; pending.set(id, r); solvers[rr++ % solvers.length].postMessage({ id, challenge, difficulty }); });
  const t0 = Date.now();
  const out = [];
  try {
    for (let i = 0; i < n; i += 50) {
      const batch = await Promise.all(Array.from({ length: Math.min(50, n - i) }, async () => { const ch = await (await fetch(`${BASE}/api/pow`, { headers: { 'x-forwarded-for': nextIp() } })).json(); return solve(ch.challenge, ch.difficulty); }));
      out.push(...batch);
    }
  } finally { for (const w of solvers) await w.terminate(); }
  console.log(`(prepared ${out.length} proofs of work in ${((Date.now() - t0) / 1000).toFixed(1)} s, untimed)`);
  return out;
}
let leadTokens = [];

// ---------------------------------------------------------------- scenarios
let ipSeq = 0;
const nextIp = () => { const n = ++ipSeq; return `10.${(n >> 16) & 255}.${(n >> 8) & 255}.${n & 255 || 1}`; };
const consentVersion = JSON.parse(readFileSync(join(ROOT, 'content', 'site.json'), 'utf8')).consentText.version;
const timed = async (rec, name, fn, ok) => {
  const t0 = performance.now();
  try {
    const r = await fn();
    const body = await r.arrayBuffer().catch(() => null);
    const ms = performance.now() - t0;
    const s = rec(name);
    s.lat.push(ms); s.n++;
    if (r.status === 429) s.limited++; else if (!ok(r.status)) { s.errors++; s.codes[r.status] = (s.codes[r.status] || 0) + 1; }
    return { r, body };
  } catch (e) {
    const s = rec(name); s.n++; s.errors++; s.codes[e.cause?.code || e.name] = (s.codes[e.cause?.code || e.name] || 0) + 1;
    return { r: null, body: null };
  }
};
const SCENARIOS = {
  static: { conc: CONC, async step(rec, w) {
    const path = paths[(w.i++) % paths.length];
    await timed(rec, 'GET page', () => fetch(BASE + path, { headers: { 'accept-encoding': 'br, gzip', 'x-forwarded-for': w.ip } }), (s) => s === 200);
  } },
  lead: { conc: CONC, prepare: async () => { leadTokens = await presolve(LEAD_TOKENS); }, async step(rec, w) {
    const ip = nextIp();
    const { r, body } = await timed(rec, 'GET /api/pow', () => fetch(`${BASE}/api/pow`, { headers: { 'x-forwarded-for': ip } }), (s) => s === 200);
    if (!r || r.status !== 200) return;
    const token = leadTokens.pop();
    if (!token) { w.done = true; return; }
    const lead = { formType: 'expert', fullName: 'Load Test', email: `load${ipSeq}@example.com`, company: 'Example Co', role: 'director', topic: 'campaign-operations', message: 'Load test.', privacy: true, privacyVersion: consentVersion, fillMs: 9000, pow: token };
    await timed(rec, 'POST /api/leads', () => fetch(`${BASE}/api/leads`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json', 'x-forwarded-for': ip, origin: BASE }, body: JSON.stringify(lead) }), (s) => s === 200);
  } },
  admin: { conc: ADMIN_CONC, async step(rec, w) {
    const ip = nextIp();
    const { r, body } = await timed(rec, 'GET /admin/login', () => fetch(`${BASE}/admin/login`, { headers: { 'x-forwarded-for': ip } }), (s) => s === 200);
    if (!r || r.status !== 200) return;
    const token = /name="_login" value="([^"]+)"/.exec(Buffer.from(body).toString('utf8'))?.[1];
    const cookie = (r.headers.getSetCookie?.() || []).map((c) => c.split(';')[0]).join('; ');
    const email = `load${(w.i++ * ADMIN_CONC + w.k) % ADMIN_USERS}@ommo.local`;
    await timed(rec, 'POST /admin/login (sign-in)', () => fetch(`${BASE}/admin/login`, { method: 'POST', redirect: 'manual', headers: { 'content-type': 'application/x-www-form-urlencoded', cookie, 'x-forwarded-for': ip, origin: BASE }, body: new URLSearchParams({ _login: token, email, password: PASSWORD }).toString() }), (s) => s === 303);
  } },
};

async function run(name) {
  const sc = SCENARIOS[name];
  const stats = new Map();
  const rec = (k) => { if (!stats.has(k)) stats.set(k, { n: 0, errors: 0, limited: 0, lat: [], codes: {} }); return stats.get(k); };
  if (sc.prepare) await sc.prepare();
  const before = cpuSnap();
  const t0 = performance.now(); const end = t0 + DURATION;
  await Promise.all(Array.from({ length: sc.conc }, async (_, k) => { const w = { i: k, k, ip: nextIp(), done: false }; while (!w.done && performance.now() < end) await sc.step(rec, w); }));
  const secs = (performance.now() - t0) / 1000;
  const cpu = busyPct(before, cpuSnap());
  const rows = [...stats.entries()].map(([k, s]) => { const l = s.lat.sort((a, b) => a - b); return { scenario: name, request: k, concurrency: sc.conc, requests: s.n, rps: +(s.n / secs).toFixed(1), p50: +pct(l, 50).toFixed(1), p95: +pct(l, 95).toFixed(1), p99: +pct(l, 99).toFixed(1), max: +(l[l.length - 1] || 0).toFixed(1), errors: s.errors, limited: s.limited, codes: s.codes, cpuBusyPct: cpu, seconds: +secs.toFixed(1) }; });
  for (const r of rows) console.log(`${r.request.padEnd(30)} c=${String(r.concurrency).padStart(2)} ${String(r.requests).padStart(6)} req ${String(r.rps).padStart(7)} rps  p50 ${String(r.p50).padStart(7)}  p95 ${String(r.p95).padStart(7)}  p99 ${String(r.p99).padStart(7)}  max ${String(r.max).padStart(7)} ms  errors ${r.errors}${r.limited ? `  429 ${r.limited}` : ''}${Object.keys(r.codes).length ? ` ${JSON.stringify(r.codes)}` : ''}  cpu ${r.cpuBusyPct}%`);
  return rows;
}

const machine = { os: `${platform()} ${release()} ${arch()}`, cpu: cpus()[0]?.model?.trim(), logicalCpus: cpus().length, memGb: +(totalmem() / 2 ** 30).toFixed(1), freeMemGb: +(freemem() / 2 ** 30).toFixed(1), node: process.version };
const idle0 = cpuSnap(); await sleep(2000); machine.cpuBusyBeforePct = busyPct(idle0, cpuSnap());
console.log(`Machine: ${machine.os}, ${machine.cpu}, ${machine.logicalCpus} logical CPUs, ${machine.memGb} GB (${machine.freeMemGb} free), Node ${machine.node}; CPU busy before the test: ${machine.cpuBusyBeforePct}%`);
console.log(`Server: production mode on ${BASE}, site ${SITE} (${paths.length} pages), ${DURATION / 1000} s per scenario\n`);
const results = [];
try {
  for (const name of ['static', 'lead', 'admin']) if (ONLY.has(name)) { console.log(`--- ${name}`); results.push(...await run(name)); }
} finally {
  server.kill();
  await sleep(500);
  rmSync(DATA, { recursive: true, force: true });
  if (BUILD) for (const d of ['.out-loadtest', '.out-loadtest.private']) rmSync(join(ROOT, d), { recursive: true, force: true });
}
if (JSON_OUT) { mkdirSync(dirname(resolve(ROOT, JSON_OUT)), { recursive: true }); writeFileSync(resolve(ROOT, JSON_OUT), JSON.stringify({ at: new Date().toISOString(), machine, durationS: DURATION / 1000, results }, null, 2)); console.log(`\nWritten ${JSON_OUT}`); }
const bad = results.filter((r) => r.errors > 0);
process.exit(bad.length ? 1 : 0);
