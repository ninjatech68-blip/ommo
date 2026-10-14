// Admin performance on a private server (never the live one): copies local-data/oco.db to a temp dir,
// seeds N synthetic leads into the COPY, creates a throwaway admin, signs in and measures every admin page:
// server time (TTFB), transfer, requests and LCP under desktop 4x CPU + Fast 4G. Also times the CSV export.
// Usage: node docs/audit-2026-10/scripts/perf-admin.mjs [port=4527] [seedLeads=5000]
import { chromium } from 'playwright-core';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, copyFileSync, existsSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..', '..');
const OUT = join(HERE, 'out'); mkdirSync(OUT, { recursive: true });
const PORT = Number(process.argv[2] || 4527);
const SEED = Number(process.argv[3] ?? 5000);
const NODE = process.execPath;
const DATA = mkdtempSync(join(tmpdir(), 'oco-perf-admin-'));
for (const f of ['oco.db', 'oco.db-wal', 'oco.db-shm']) if (existsSync(join(ROOT, 'local-data', f))) copyFileSync(join(ROOT, 'local-data', f), join(DATA, f));
const env = { ...process.env, DATA_DIR: DATA, PORT: String(PORT), NODE_ENV: '' };

// Seed synthetic leads into the copy.
const { openDb } = await import('file://' + join(ROOT, 'server', 'db.mjs').replace(/\\/g, '/'));
const repo = openDb({ dataDir: DATA, contentDir: join(ROOT, 'content') });
const before = repo.leads.count();
const t0 = Date.now();
for (let i = 0; i < SEED; i++) {
  repo.leads.insert({ id: `perf-${i}`, reference: `PERF-${String(i).padStart(6, '0')}`, receivedAt: new Date(Date.now() - i * 3600e3).toISOString(), formType: 'expert', route: 'expert', grade: 'B', score: 50,
    data: { email: `p${i}@example.org`, company: `Co ${i % 97}`, fullName: `Perf Lead ${i}`, topic: 'campaign-operations', message: 'x'.repeat(200) }, consent: { privacy: true }, source: { page: '/contact/' }, spam: { score: 0 } });
}
const seedMs = Date.now() - t0;
const after = repo.leads.count();
repo.close();

const cli = execFileSync(NODE, ['server/admin-cli.mjs', 'create-admin', '--email', 'perf@audit.local', '--name', 'Perf Audit'], { cwd: ROOT, env }).toString();
const otp = /One-time password[^:]*: (\S+)/.exec(cli)[1];
const srv = spawn(NODE, ['server/server.mjs'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
const BASE = `http://127.0.0.1:${PORT}`;
for (let i = 0; i < 50; i++) { try { if ((await fetch(BASE + '/healthz')).ok) break; } catch {} await new Promise((r) => setTimeout(r, 200)); }

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await browser.newContext({ viewport: { width: 1350, height: 940 } });
const page = await ctx.newPage();
await page.goto(BASE + '/admin/login');
await page.fill('#email', 'perf@audit.local');
await page.fill('#password', otp);
console.error('login page:', page.url());
await page.click('form button[type=submit]'); await page.waitForURL((u) => !u.pathname.endsWith('/login'), { timeout: 15000 }).catch(async () => console.error('login error:', await page.locator('.error-summary').textContent().catch(() => '?')));
const NEWPW = 'Perf-audit-' + Math.random().toString(36).slice(2) + '-Zq9!';
if (page.url().includes('/admin/account')) {
  await page.fill('#f_current', otp);
  await page.fill('#f_password', NEWPW);
  await page.fill('#f_confirm', NEWPW);
  await page.click('form.form button[type=submit]'); await page.waitForURL((u) => !u.pathname.endsWith('/account'), { timeout: 15000 }).catch(async () => console.error('account error:', await page.locator('.error-summary').textContent().catch(() => '?')));
}
console.error('after sign-in:', page.url(), await page.locator('h1').first().textContent().catch(() => ''), await page.locator('.error, [role=alert], .notice').first().textContent().catch(() => ''));
const cookies = (await ctx.cookies()).map((c) => `${c.name}=${c.value}`).join('; ');

const PAGES = ['/admin', '/admin/leads', '/admin/leads?page=50', '/admin/leads?q=Co%2042', '/admin/cases', '/admin/content', '/admin/featured', '/admin/partners', '/admin/partner-resources', '/admin/partner-access-log', '/admin/publish', '/admin/audit', '/admin/settings', '/admin/preview/'];
const results = [];
// 1. Server time: 5 sequential fetches each, unthrottled.
for (const p of PAGES) {
  const ts = []; let bytes = 0, status = 0, enc = null;
  for (let i = 0; i < 5; i++) {
    const s = performance.now();
    const r = await fetch(BASE + p, { headers: { cookie: cookies, 'accept-encoding': 'br, gzip' }, redirect: 'manual' });
    const b = await r.arrayBuffer(); ts.push(performance.now() - s); bytes = b.byteLength; status = r.status; enc = r.headers.get('content-encoding');
  }
  ts.sort((a, b) => a - b);
  results.push({ path: p, status, serverMsMedian: +ts[2].toFixed(1), serverMsMax: +ts[4].toFixed(1), htmlBytes: bytes, contentEncoding: enc });
}
// CSV export of every lead.
{
  const s = performance.now();
  const r = await fetch(BASE + '/admin/leads.csv', { headers: { cookie: cookies } });
  const b = await r.arrayBuffer();
  results.push({ path: '/admin/leads.csv', status: r.status, serverMsMedian: +(performance.now() - s).toFixed(1), htmlBytes: b.byteLength, contentEncoding: r.headers.get('content-encoding') });
}
// 2. Browser load under desktop 4x CPU + Fast 4G.
const cdp = await ctx.newCDPSession(page);
await cdp.send('Network.enable');
await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 165, downloadThroughput: 9000 * 1024 / 8, uploadThroughput: 1500 * 1024 / 8 });
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
const reqs = new Map();
cdp.on('Network.requestWillBeSent', (e) => reqs.set(e.requestId, { url: e.request.url }));
cdp.on('Network.responseReceived', (e) => { const r = reqs.get(e.requestId); if (r) { r.type = e.type; r.cc = e.response.headers['cache-control']; } });
cdp.on('Network.loadingFinished', (e) => { const r = reqs.get(e.requestId); if (r) r.bytes = e.encodedDataLength; });
await page.addInitScript(() => { window.__lcp = 0; window.__cls = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__lcp = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: 'layout-shift', buffered: true }); });
for (const p of PAGES.filter((x) => !x.includes('?'))) {
  reqs.clear();
  await page.goto(BASE + p, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const m = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { lcp: window.__lcp, cls: window.__cls, ttfb: n.responseStart, load: n.loadEventEnd, dom: document.querySelectorAll('*').length }; });
  const list = [...reqs.values()];
  const row = results.find((r) => r.path === p);
  Object.assign(row, { throttled: { lcp: Math.round(m.lcp), ttfb: Math.round(m.ttfb), load: Math.round(m.load), cls: +m.cls.toFixed(3), dom: m.dom, requests: list.length, bytes: list.reduce((s, r) => s + (r.bytes || 0), 0), assets: list.filter((r) => r.type !== 'Document').map((r) => `${r.url.replace(BASE, '')} ${r.bytes}B cc=${r.cc}`) } });
}
await browser.close();
srv.kill();
await new Promise((r) => setTimeout(r, 500));
try { rmSync(DATA, { recursive: true, force: true }); } catch {}
const out = { when: new Date().toISOString(), port: PORT, leadsBefore: before, leadsAfterSeed: after, seedMs, results };
writeFileSync(join(OUT, 'perf-admin.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
