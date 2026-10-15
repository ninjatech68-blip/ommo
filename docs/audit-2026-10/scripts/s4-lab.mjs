// Sprint 4 performance lab (front-end squad). Throttled, cold-cache lab runs against an isolated build.
//   BASE=http://127.0.0.1:4641 node docs/audit-2026-10/scripts/s4-lab.mjs <label> [runs=3] [--only=load|drawer|offer|how]
// Configs (01-performance.md): desktop 1350x940 DPR1 4x CPU Fast 4G; mobile 412x823 DPR1.75 6x CPU Slow 4G.
// Appends JSON lines to docs/audit-2026-10/scripts/out/s4-<label>.jsonl and prints medians.
import { chromium } from 'playwright-core';
import { mkdirSync, appendFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'out'); mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:4641';
const LABEL = process.argv[2] || 'run';
const RUNS = Number(process.argv[3] || 3);
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const NET = {
  fast4g: { latency: 165, downloadThroughput: 9000 * 1024 / 8, uploadThroughput: 1500 * 1024 / 8 },
  slow4g: { latency: 562.5, downloadThroughput: 1600 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 },
};
const DEV = {
  desktop: { viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false, cpu: 4, net: 'fast4g' },
  mobile: { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true, cpu: 6, net: 'slow4g',
    userAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' },
};
const PAGES = ['/', '/what-we-do/', '/how-we-work/', '/case-studies/', '/contact/'];

const INIT = () => {
  const P = window.__perf = { lcp: [], shifts: [], longtasks: [], events: [], paints: [] };
  const desc = (n) => { if (!n || !n.tagName) return null; let s = n.tagName.toLowerCase(); if (n.className && typeof n.className === 'string') s += '.' + n.className.trim().split(/\s+/)[0]; return s; };
  const po = (type, fn, o = {}) => { try { new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true, ...o }); } catch (e) { /* unsupported */ } };
  po('largest-contentful-paint', (e) => P.lcp.push({ t: e.startTime, el: desc(e.element) }));
  po('layout-shift', (e) => P.shifts.push({ t: e.startTime, v: e.value, input: e.hadRecentInput }));
  po('longtask', (e) => P.longtasks.push({ t: e.startTime, d: e.duration }));
  po('paint', (e) => P.paints.push({ n: e.name, t: e.startTime }));
  po('event', (e) => P.events.push({ n: e.name, id: e.interactionId, d: e.duration, inDelay: e.processingStart - e.startTime, proc: e.processingEnd - e.processingStart, pres: e.startTime + e.duration - e.processingEnd }), { durationThreshold: 16 });
};
const median = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const cls = (shifts) => { let best = 0, cur = 0, start = -1, last = -1; for (const s of shifts.filter((x) => !x.input)) { if (start < 0 || s.t - last > 1000 || s.t - start > 5000) { cur = 0; start = s.t; } cur += s.v; last = s.t; best = Math.max(best, cur); } return best; };

async function open(browser, dev, { reducedMotion } = {}) {
  const d = DEV[dev];
  const ctx = await browser.newContext({ viewport: d.viewport, deviceScaleFactor: d.deviceScaleFactor, isMobile: d.isMobile, hasTouch: d.hasTouch, userAgent: d.userAgent, reducedMotion: reducedMotion ? 'reduce' : 'no-preference' });
  await ctx.route('**/api/**', (r) => r.fulfill({ status: 204, body: '' }));
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, ...NET[d.net] });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: d.cpu });
  const reqs = new Map();
  cdp.on('Network.requestWillBeSent', (e) => reqs.set(e.requestId, { url: e.request.url.replace(BASE, '') }));
  cdp.on('Network.loadingFinished', (e) => { const r = reqs.get(e.requestId); if (r) r.bytes = e.encodedDataLength; });
  return { ctx, page, cdp, reqs };
}

async function load(browser, dev, path) {
  const { ctx, page, reqs } = await open(browser, dev);
  await page.goto(BASE + path, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(4000);
  const p = await page.evaluate(() => JSON.parse(JSON.stringify(window.__perf)));
  const fcp = (p.paints.find((x) => x.n === 'first-contentful-paint') || {}).t ?? null;
  const lcp = p.lcp[p.lcp.length - 1] || {};
  const list = [...reqs.values()];
  const r = {
    kind: 'load', dev, path, fcp: Math.round(fcp), lcp: Math.round(lcp.t), lcpEl: lcp.el,
    tbt: Math.round(p.longtasks.filter((l) => l.t >= fcp).reduce((s, l) => s + Math.max(0, l.d - 50), 0)),
    blockingAll: Math.round(p.longtasks.reduce((s, l) => s + Math.max(0, l.d - 50), 0)),
    cls: +cls(p.shifts).toFixed(4), kb: Math.round(list.reduce((s, x) => s + (x.bytes || 0), 0) / 1024), requests: list.length,
    scripts: list.filter((x) => /\.js$/.test(x.url)).map((x) => x.url.replace(/^\/assets\//, '')),
    fonts: list.filter((x) => /\.woff2$/.test(x.url)).map((x) => `${x.url.replace(/^.*\//, '')} ${Math.round((x.bytes || 0) / 1024)}KB`),
  };
  await ctx.close();
  return r;
}

async function drawer(browser, path) {
  const { ctx, page } = await open(browser, 'mobile');
  await page.goto(BASE + path, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(2500);
  const xs = [];
  for (let i = 0; i < 5; i++) {
    const before = await page.evaluate(() => window.__perf.events.length);
    await page.tap('.menu-btn');
    await page.waitForTimeout(800);
    const ev = await page.evaluate((b) => window.__perf.events.slice(b), before);
    const by = new Map(); for (const e of ev.filter((x) => x.id)) { const q = by.get(e.id); if (!q || e.d > q.d) by.set(e.id, e); }
    const w = [...by.values()].sort((a, b) => b.d - a.d)[0];
    xs.push(w ? { d: Math.round(w.d), proc: Math.round(w.proc), pres: Math.round(w.pres), n: w.n } : { d: 0 });
    await page.keyboard.press('Escape'); await page.waitForTimeout(600);
  }
  await ctx.close();
  return { kind: 'drawer', path, median: median(xs.map((x) => x.d)), worst: Math.max(...xs.map((x) => x.d)), samples: xs };
}

// Offer track: scroll through the track in small steps (as a wheel would) and record rAF frame gaps.
async function offer(browser, path) {
  const { ctx, page } = await open(browser, 'desktop');
  await page.goto(BASE + path, { waitUntil: 'load', timeout: 90000 });
  await page.waitForSelector('[data-offer][data-offer-ready]');
  await page.waitForTimeout(2500);
  const r = await page.evaluate(async () => {
    const t = document.querySelector('[data-offer-track]');
    const y0 = t.getBoundingClientRect().top + scrollY - 200, y1 = y0 + t.offsetHeight;
    window.scrollTo(0, y0); await new Promise((ok) => setTimeout(ok, 500));
    const gaps = []; let last = performance.now(), run = true, lt = 0;
    const ob = new PerformanceObserver((l) => { lt += l.getEntries().length; }); ob.observe({ type: 'longtask' });
    const loop = (ts) => { gaps.push(ts - last); last = ts; if (run) requestAnimationFrame(loop); };
    requestAnimationFrame((ts) => { last = ts; requestAnimationFrame(loop); });
    for (let y = y0; y <= y1; y += 40) { window.scrollTo(0, y); await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 0))); }
    await new Promise((ok) => setTimeout(ok, 600));
    run = false; ob.disconnect();
    const s = [...gaps].sort((a, b) => a - b);
    return { frames: gaps.length, p50: +s[Math.floor(s.length * 0.5)].toFixed(1), p95: +s[Math.floor(s.length * 0.95)].toFixed(1), over33: gaps.filter((g) => g > 33.4).length, over50: gaps.filter((g) => g > 50).length, longtasks: lt, mode: document.querySelector('[data-offer]').getAttribute('data-offer-mode') };
  });
  await ctx.close();
  return { kind: 'offer', path, ...r };
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const all = [];
const log = (r) => { all.push(r); appendFileSync(join(OUT, `s4-${LABEL}.jsonl`), JSON.stringify(r) + '\n'); };
for (let run = 0; run < RUNS; run++) {
  if (!ONLY || ONLY === 'load' || ONLY === 'how') for (const dev of ['desktop', 'mobile']) for (const p of (ONLY === 'how' ? ['/how-we-work/'] : PAGES)) log(await load(browser, dev, p));
  if (!ONLY || ONLY === 'drawer') for (const p of ['/', '/case-studies/', '/how-we-work/', '/contact/']) log(await drawer(browser, p));
  if (!ONLY || ONLY === 'offer') for (const p of ['/', '/what-we-do/']) log(await offer(browser, p));
}
await browser.close();

// Summary: medians across runs.
const groups = new Map();
for (const r of all) { const k = `${r.kind} ${r.dev || ''} ${r.path}`; (groups.get(k) || groups.set(k, []).get(k)).push(r); }
for (const [k, rs] of groups) {
  const m = (f) => median(rs.map((r) => r[f]));
  if (rs[0].kind === 'load') console.log(`${k.padEnd(30)} FCP ${m('fcp')} LCP ${m('lcp')} TBT ${m('tbt')} (all ${m('blockingAll')}) CLS ${m('cls')} ${m('kb')}KB/${m('requests')} lcpEl ${rs[0].lcpEl} js[${rs[0].scripts.join(',')}] fonts[${rs[0].fonts.join(',')}]`);
  else if (rs[0].kind === 'drawer') console.log(`${k.padEnd(30)} median ${median(rs.map((r) => r.median))} worst ${Math.max(...rs.map((r) => r.worst))} samples ${rs.map((r) => r.samples.map((s) => s.d).join('/')).join(' ')}`);
  else console.log(`${k.padEnd(30)} p50 ${m('p50')} p95 ${m('p95')} >33ms ${m('over33')}/${m('frames')} >50ms ${m('over50')} longtasks ${m('longtasks')} mode ${rs[0].mode}`);
}
