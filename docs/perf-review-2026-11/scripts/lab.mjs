// Perf review (25 Nov 2026): BEFORE (:4173, live build) vs AFTER (:4190, preview of 4324635).
// Read-only: both servers are only requested; /api/* writes are fulfilled locally and never reach them.
// Usage: node docs/perf-review-2026-11/scripts/lab.mjs [runs=3] [--only=desktop|mobile-fast4g|mobile-slow4g]
// Writes out/lab-raw.jsonl (one line per load). Summarise with summarize.mjs.
import { chromium } from 'playwright-core';
import { mkdirSync, appendFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cpus } from 'node:os';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'out'); mkdirSync(OUT, { recursive: true });
const RAW = join(OUT, `lab-raw${process.env.PERF_TAG ? '-' + process.env.PERF_TAG : ''}.jsonl`);
const RUNS = Number(process.argv[2] || 3);
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

export const VERSIONS = process.env.PERF_VERSIONS ? JSON.parse(process.env.PERF_VERSIONS) : { before: 'http://127.0.0.1:4173', after: 'http://127.0.0.1:4190' };
export const PAGES = {
  home: '/', whatwedo: '/what-we-do/', service: '/what-we-do/campaign-operations/', hww: '/how-we-work/',
  industry: '/who-we-serve/pharmaceuticals/', cases: '/case-studies/', case: '/case-studies/oncology-co-commercialized-launch/', contact: '/contact/',
};
// DevTools presets: Fast 4G 9 Mbps / 1.5 Mbps / 165 ms; Slow 4G 1.6 Mbps / 750 kbps / 562.5 ms.
const NET = {
  none: null,
  fast4g: { latency: 165, downloadThroughput: 9000 * 1024 / 8, uploadThroughput: 1500 * 1024 / 8 },
  slow4g: { latency: 562.5, downloadThroughput: 1600 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 },
};
const DESK = { viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false };
const MOB = { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' };
const CONFIGS = {
  desktop: { dev: DESK, cpu: 1, net: 'none' },
  'mobile-fast4g': { dev: MOB, cpu: 4, net: 'fast4g' },
  'mobile-slow4g': { dev: MOB, cpu: 4, net: 'slow4g' },
};

const cpuSnap = () => cpus().reduce((a, c) => { const t = Object.values(c.times).reduce((x, y) => x + y, 0); a.total += t; a.idle += c.times.idle; return a; }, { total: 0, idle: 0 });
const cpuLoad = (s0) => { const s1 = cpuSnap(); return Math.round(100 * (1 - (s1.idle - s0.idle) / ((s1.total - s0.total) || 1))); };

const INIT = () => {
  const P = window.__perf = { lcp: [], shifts: [], longtasks: [], paints: [] };
  const desc = (n) => { if (!n || !n.tagName) return null; let s = n.tagName.toLowerCase(); if (n.id) s += '#' + n.id; const c = n.getAttribute && n.getAttribute('class'); if (c) s += '.' + c.trim().split(/\s+/).slice(0, 2).join('.'); return s; };
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => P.lcp.push({ t: e.startTime, url: e.url || null, el: desc(e.element) }))).observe({ type: 'largest-contentful-paint', buffered: true }); } catch (e) {}
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => P.shifts.push({ t: e.startTime, v: e.value, input: e.hadRecentInput }))).observe({ type: 'layout-shift', buffered: true }); } catch (e) {}
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => P.longtasks.push({ t: e.startTime, d: e.duration }))).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => P.paints.push({ n: e.name, t: e.startTime }))).observe({ type: 'paint', buffered: true }); } catch (e) {}
};
function cls(shifts) {
  let best = 0, cur = 0, start = -1, last = -1;
  for (const s of shifts.filter((x) => !x.input)) { if (start < 0 || s.t - last > 1000 || s.t - start > 5000) { cur = 0; start = s.t; } cur += s.v; last = s.t; best = Math.max(best, cur); }
  return best;
}

async function runOne(browser, version, cfgName, pageKey) {
  const base = VERSIONS[version], path = PAGES[pageKey], cfg = CONFIGS[cfgName];
  const ctx = await browser.newContext({ ...cfg.dev, serviceWorkers: 'block' });
  await ctx.route('**/api/**', (r) => r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 204, body: '' }));
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (NET[cfg.net]) await cdp.send('Network.emulateNetworkConditions', { offline: false, ...NET[cfg.net] });
  if (cfg.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cfg.cpu });
  const reqs = new Map();
  cdp.on('Network.requestWillBeSent', (e) => { if (!reqs.has(e.requestId)) reqs.set(e.requestId, { url: e.request.url, type: e.type, recv: 0 }); });
  cdp.on('Network.responseReceived', (e) => { const r = reqs.get(e.requestId); if (r) { r.type = e.type; r.status = e.response.status; r.enc = e.response.headers['content-encoding'] || null; r.cc = e.response.headers['cache-control'] || null; } });
  cdp.on('Network.dataReceived', (e) => { const r = reqs.get(e.requestId); if (r) r.recv += e.encodedDataLength || 0; });
  cdp.on('Network.loadingFinished', (e) => { const r = reqs.get(e.requestId); if (r) r.fin = e.encodedDataLength; });
  const cpu0 = cpuSnap();
  await page.goto(base + path, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(cfg.net === 'slow4g' ? 6000 : 4000);
  const machineCpu = cpuLoad(cpu0);
  const d = await page.evaluate(() => {
    const n = performance.getEntriesByType('navigation')[0];
    const svgs = [...document.querySelectorAll('svg')];
    const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const sizes = svgs.map((s) => ({ n: s.querySelectorAll('*').length, vis: vis(s), cls: (s.getAttribute('class') || '').slice(0, 40) })).sort((a, b) => b.n - a.n);
    return {
      ttfb: n.responseStart, dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd,
      dom: document.getElementsByTagName('*').length,
      svgCount: svgs.length, svgNodes: svgs.reduce((s, x) => s + x.querySelectorAll('*').length, 0),
      svgNodesHidden: sizes.filter((x) => !x.vis).reduce((s, x) => s + x.n + 1, 0),
      bigSvg: sizes.slice(0, 3),
      docH: document.documentElement.scrollHeight,
      fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.weight}`),
      perf: JSON.parse(JSON.stringify(window.__perf)),
    };
  });
  const p = d.perf;
  const fcp = (p.paints.find((x) => x.n === 'first-contentful-paint') || {}).t ?? null;
  const lcpE = p.lcp[p.lcp.length - 1] || null;
  const tbt = p.longtasks.filter((l) => fcp == null || l.t >= fcp).reduce((s, l) => s + Math.max(0, l.d - 50), 0);
  const list = [...reqs.values()].filter((r) => !r.url.startsWith('data:'));
  const byType = {};
  for (const r of list) { const b = Math.max(r.fin || 0, r.recv || 0); r.bytes = b; const k = r.type || 'Other'; byType[k] ||= { n: 0, bytes: 0 }; byType[k].n++; byType[k].bytes += b; }
  const res = {
    version, cfg: cfgName, page: pageKey, machineCpu,
    ttfb: Math.round(d.ttfb), fcp: fcp && Math.round(fcp), lcp: lcpE && Math.round(lcpE.t), lcpEl: lcpE ? (lcpE.url ? `${lcpE.el} ${lcpE.url.replace(base, '')}` : lcpE.el) : null,
    cls: +cls(p.shifts).toFixed(4), tbt: Math.round(tbt), longtasks: p.longtasks.length, longest: Math.round(Math.max(0, ...p.longtasks.map((l) => l.d))),
    dcl: Math.round(d.dcl), load: Math.round(d.load),
    requests: list.length, bytes: list.reduce((s, r) => s + r.bytes, 0), byType,
    dom: d.dom, svgCount: d.svgCount, svgNodes: d.svgNodes, svgNodesHidden: d.svgNodesHidden, bigSvg: d.bigSvg, docH: d.docH, fonts: d.fonts,
    reqList: list.map((r) => ({ u: r.url.replace(base, ''), t: r.type, s: r.status, b: r.bytes, enc: r.enc, cc: r.cc })),
  };
  await ctx.close();
  return res;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1].endsWith('lab.mjs')) {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const cfgs = Object.keys(CONFIGS).filter((c) => !ONLY || c === ONLY);
  for (let run = 0; run < RUNS; run++) {
    for (const cfg of cfgs) for (const pg of Object.keys(PAGES)) {
      // alternate which version goes first, so drifting machine load does not favour one side
      const order = (run + Object.keys(PAGES).indexOf(pg)) % 2 ? Object.keys(VERSIONS).reverse() : Object.keys(VERSIONS);
      for (const v of order) {
        try {
          const r = await runOne(browser, v, cfg, pg); r.run = run;
          appendFileSync(RAW, JSON.stringify(r) + '\n');
          console.log(`run${run} ${cfg} ${pg} ${v}: FCP ${r.fcp} LCP ${r.lcp} TBT ${r.tbt} CLS ${r.cls} ${Math.round(r.bytes / 1024)}KB/${r.requests} dom ${r.dom} cpu ${r.machineCpu}%`);
        } catch (e) { console.log(`run${run} ${cfg} ${pg} ${v}: ERROR ${e.message.slice(0, 120)}`); }
      }
    }
  }
  await browser.close();
}
