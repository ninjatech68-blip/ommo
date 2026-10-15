// Re-audit copy (15 Oct 2026) of docs/audit-2026-10/scripts/perf-lab.mjs. Target: own production build on :4761. Adds machine CPU load per run.
// Usage: node docs/audit-2026-10/scripts/perf-lab.mjs [runs=3] [--si]
// Writes docs/audit-2026-10/scripts/out/perf-raw.json
// Lab numbers: local server, Chrome with CDP CPU + network throttling. Not field data.
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync, appendFileSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cpus } from 'node:os';
const cpuSnap = () => cpus().reduce((a, c) => { const t = Object.values(c.times).reduce((x, y) => x + y, 0); a.total += t; a.idle += c.times.idle; return a; }, { total: 0, idle: 0 });
const cpuLoad = (s0) => { const s1 = cpuSnap(); return Math.round(100 * (1 - (s1.idle - s0.idle) / ((s1.total - s0.total) || 1))); };
import { clickOffer } from './offer-click.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'out'); mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:4761';
const RUNS = Number(process.argv[2] || 3);
const SI = process.argv.includes('--si');
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);

const PAGES = [
  '/', '/what-we-do/', '/what-we-do/campaign-operations/', '/eventops/', '/how-we-work/',
  '/case-studies/', '/case-studies/oncology-co-commercialized-launch/', '/contact/',
];
// DevTools presets (Chrome 2024+): Fast 4G 9 Mbps / 1.5 Mbps / 165 ms RTT; Slow 4G 1.6 Mbps / 750 kbps / 562.5 ms.
const NET = {
  fast4g: { latency: 165, downloadThroughput: 9000 * 1024 / 8, uploadThroughput: 1500 * 1024 / 8 },
  slow4g: { latency: 562.5, downloadThroughput: 1600 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 },
};
const DEVICES = {
  desktop: { viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false, cpu: 4 },
  mobile: { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true, cpu: 6,
    userAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' },
};
const CONFIGS = [['desktop', 'fast4g'], ['desktop', 'slow4g'], ['mobile', 'fast4g'], ['mobile', 'slow4g']];

const INIT = () => {
  const P = window.__perf = { lcp: [], shifts: [], longtasks: [], events: [], paints: [], frames: [] };
  const desc = (n) => {
    if (!n || !n.tagName) return n ? String(n.nodeName) : null;
    let s = n.tagName.toLowerCase();
    if (n.id) s += '#' + n.id;
    if (n.className && typeof n.className === 'string') s += '.' + n.className.trim().split(/\s+/).slice(0, 3).join('.');
    return s;
  };
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => P.lcp.push({ t: e.startTime, size: e.size, url: e.url || null, el: desc(e.element), text: e.element && !e.url ? (e.element.textContent || '').trim().slice(0, 60) : null }))).observe({ type: 'largest-contentful-paint', buffered: true }); } catch (e) {}
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => P.shifts.push({ t: e.startTime, v: e.value, input: e.hadRecentInput, src: (e.sources || []).slice(0, 3).map((s) => desc(s.node)) }))).observe({ type: 'layout-shift', buffered: true }); } catch (e) {}
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => P.longtasks.push({ t: e.startTime, d: e.duration }))).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => P.paints.push({ n: e.name, t: e.startTime }))).observe({ type: 'paint', buffered: true }); } catch (e) {}
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => P.events.push({ n: e.name, id: e.interactionId, t: e.startTime, d: e.duration, inDelay: e.processingStart - e.startTime, proc: e.processingEnd - e.processingStart, pres: e.startTime + e.duration - e.processingEnd, target: desc(e.target) }))).observe({ type: 'event', buffered: true, durationThreshold: 16 }); } catch (e) {}
};

const median = (a) => { const s = a.filter((x) => x != null && !Number.isNaN(x)).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
// CLS = largest session window (gap < 1 s, window <= 5 s), excluding shifts after recent input.
function cls(shifts) {
  let best = 0, cur = 0, start = -1, last = -1;
  for (const s of shifts.filter((x) => !x.input)) {
    if (start < 0 || s.t - last > 1000 || s.t - start > 5000) { cur = 0; start = s.t; }
    cur += s.v; last = s.t; best = Math.max(best, cur);
  }
  return best;
}
function inp(events) {
  const by = new Map();
  for (const e of events.filter((x) => x.id)) { const p = by.get(e.id); if (!p || e.d > p.d) by.set(e.id, e); }
  return [...by.values()];
}

async function speedIndex(browser, frames, t0) {
  if (frames.length < 2) return null;
  const pg = await browser.newPage();
  const hists = await pg.evaluate(async (fr) => {
    const out = [];
    const c = document.createElement('canvas'); const x = c.getContext('2d', { willReadFrequently: true });
    for (const f of fr) {
      const img = new Image(); img.src = 'data:image/jpeg;base64,' + f.data; await img.decode();
      c.width = img.width; c.height = img.height; x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data; const h = new Array(768).fill(0);
      for (let i = 0; i < d.length; i += 4) { h[d[i]]++; h[256 + d[i + 1]]++; h[512 + d[i + 2]]++; }
      out.push(h);
    }
    return out;
  }, frames);
  await pg.close();
  const fin = hists[hists.length - 1];
  const white = new Array(768).fill(0); const n = fin.slice(0, 256).reduce((a, b) => a + b, 0); white[255] = n; white[511] = n; white[767] = n;
  const dist = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0);
  const base = dist(white, fin) || 1;
  const prog = hists.map((h) => Math.max(0, Math.min(1, 1 - dist(h, fin) / base)));
  let si = 0, prevT = 0, prevP = 0;
  frames.forEach((f, i) => { const t = Math.max(0, f.ts * 1000 - t0); si += (1 - prevP) * (t - prevT); prevT = t; prevP = prog[i]; });
  return Math.round(si);
}

async function runOne(browser, devName, netName, path, { si = false, interact = true } = {}) {
  const dev = DEVICES[devName];
  const ctx = await browser.newContext({ viewport: dev.viewport, deviceScaleFactor: dev.deviceScaleFactor, isMobile: dev.isMobile, hasTouch: dev.hasTouch, userAgent: dev.userAgent, serviceWorkers: 'block' });
  // Read-only: never let a lead or analytics event reach the live server.
  await ctx.route('**/api/leads', (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, route: "expert", reference: "AUDIT-0000" }) }));
  await ctx.route('**/api/events', (r) => r.fulfill({ status: 204, body: '' }));
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, ...NET[netName] });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: dev.cpu });
  const reqs = new Map();
  cdp.on('Network.requestWillBeSent', (e) => reqs.set(e.requestId, { url: e.request.url, t: e.timestamp, type: e.type, ae: e.request.headers['Accept-Encoding'] || e.request.headers['accept-encoding'] }));
  cdp.on('Network.responseReceived', (e) => { const r = reqs.get(e.requestId); if (r) { r.type = e.type; r.status = e.response.status; r.mime = e.response.mimeType; r.enc = e.response.headers['content-encoding'] || e.response.headers['Content-Encoding'] || null; r.cc = e.response.headers['cache-control'] || e.response.headers['Cache-Control'] || null; r.proto = e.response.protocol; } });
  cdp.on('Network.requestWillBeSentExtraInfo', (e) => { const r = reqs.get(e.requestId); if (r && e.headers) r.ae = e.headers['accept-encoding'] || r.ae; });
  cdp.on('Network.loadingFinished', (e) => { const r = reqs.get(e.requestId); if (r) { r.bytes = e.encodedDataLength; r.end = e.timestamp; } });
  const frames = [];
  if (si) {
    cdp.on('Page.screencastFrame', async (e) => { frames.push({ ts: e.metadata.timestamp, data: e.data }); cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}); });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 40, maxWidth: 360, maxHeight: 640, everyNthFrame: 1 });
  }
  const cpu0 = cpuSnap();
  const tWall = Date.now();
  await page.goto(BASE + path, { waitUntil: 'load', timeout: 60000 });
  const loadWall = Date.now() - tWall;
  await page.waitForTimeout(5000); // settle: hero video loads after load + idle on desktop
  if (si) await cdp.send('Page.stopScreencast');
  const machineCpu = cpuLoad(cpu0);
  const nav = await page.evaluate(() => {
    const n = performance.getEntriesByType('navigation')[0];
    return { timeOrigin: performance.timeOrigin, ttfb: n.responseStart, dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd, dom: document.querySelectorAll('*').length, docH: document.documentElement.scrollHeight, fontsOk: document.fonts.status };
  });
  const p1 = await page.evaluate(() => JSON.parse(JSON.stringify(window.__perf)));
  const fcp = (p1.paints.find((x) => x.n === 'first-contentful-paint') || {}).t ?? null;
  const lcpE = p1.lcp[p1.lcp.length - 1] || null;
  const tbt = p1.longtasks.filter((l) => fcp == null || l.t >= fcp).reduce((s, l) => s + Math.max(0, l.d - 50), 0);
  const loadReqs = [...reqs.values()];
  const byType = {};
  for (const r of loadReqs) { const k = r.type || 'Other'; byType[k] ||= { n: 0, bytes: 0 }; byType[k].n++; byType[k].bytes += r.bytes || 0; }
  const res = {
    machineCpu, dev: devName, net: netName, path, ttfb: nav.ttfb, fcp, lcp: lcpE?.t ?? null, lcpEl: lcpE ? (lcpE.url ? `${lcpE.el} ${lcpE.url.replace(BASE, '')}` : `${lcpE.el} "${lcpE.text || ''}"`) : null,
    lcpCandidates: p1.lcp.map((x) => `${Math.round(x.t)}ms ${x.el}`), dcl: nav.dcl, load: nav.load, loadWall,
    clsLoad: cls(p1.shifts), shiftsLoad: p1.shifts.filter((s) => s.v > 0.001).map((s) => ({ t: Math.round(s.t), v: +s.v.toFixed(4), src: s.src })),
    tbt: Math.round(tbt), blockingAll: Math.round(p1.longtasks.reduce((s, l) => s + Math.max(0, l.d - 50), 0)), longtasks: p1.longtasks.length, longestTask: Math.round(Math.max(0, ...p1.longtasks.map((l) => l.d))),
    requests: loadReqs.length, bytes: loadReqs.reduce((s, r) => s + (r.bytes || 0), 0), byType,
    encodings: [...new Set(loadReqs.filter((r) => /Document|Stylesheet|Script/.test(r.type)).map((r) => `${r.type}:${r.enc}`))], acceptEnc: loadReqs[0]?.ae, proto: loadReqs[0]?.proto,
    dom: nav.dom, docH: nav.docH,
    reqList: loadReqs.map((r) => ({ u: r.url.replace(BASE, ''), type: r.type, s: r.status, b: r.bytes, enc: r.enc, cc: r.cc, ms: r.end && r.t ? Math.round((r.end - r.t) * 1000) : null })),
  };
  if (si) res.speedIndex = await speedIndex(browser, frames, nav.timeOrigin);

  if (interact) {
    // ---- scroll through the page (scroll-driven sections, GSAP pin), collect CLS + long tasks + frame gaps
    const shiftMark = p1.shifts.length, ltMark = p1.longtasks.length;
    const sc = await page.evaluate(async () => {
      const gaps = []; let last = performance.now(), run = true;
      const loop = (t) => { gaps.push(t - last); last = t; if (run) requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
      const H = document.documentElement.scrollHeight, step = Math.round(innerHeight * 0.4);
      for (let y = 0; y <= H; y += step) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
      await new Promise((r) => setTimeout(r, 1200));
      run = false;
      return { frames: gaps.length, over50: gaps.filter((g) => g > 50).length, p95: gaps.sort((a, b) => a - b)[Math.floor(gaps.length * 0.95)] };
    });
    const p2 = await page.evaluate(() => JSON.parse(JSON.stringify(window.__perf)));
    const sShifts = p2.shifts.slice(shiftMark);
    res.clsScroll = cls(sShifts);
    res.shiftsScroll = sShifts.filter((s) => s.v > 0.001).map((s) => ({ t: Math.round(s.t), v: +s.v.toFixed(4), input: s.input, src: s.src }));
    res.scrollLongTasks = p2.longtasks.slice(ltMark).length;
    res.scrollLongestTask = Math.round(Math.max(0, ...p2.longtasks.slice(ltMark).map((l) => l.d)));
    res.scrollFrames = sc;
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(600);

    // ---- interactions (Event Timing approximates INP). Each repeated 5x; median and worst reported.
    const inter = {};
    const once = async (fn) => {
      const before = await page.evaluate(() => window.__perf.events.length);
      await fn();
      await page.waitForTimeout(700);
      const ev = await page.evaluate((b) => window.__perf.events.slice(b), before);
      const w = inp(ev).sort((x, y) => y.d - x.d)[0];
      return w ? { d: Math.round(w.d), inDelay: Math.round(w.inDelay), proc: Math.round(w.proc), pres: Math.round(w.pres), ev: w.n, target: w.target } : { d: 0, note: '<16ms' };
    };
    const measure = async (name, fn, reset, n = 5) => {
      const xs = [];
      for (let i = 0; i < n; i++) { try { xs.push(await once(() => fn(i))); } catch (e) { xs.push({ error: String(e.message).slice(0, 100) }); } if (reset) await reset(i); }
      const ok = xs.filter((x) => typeof x.d === 'number');
      const sorted = [...ok].sort((p, q) => p.d - q.d);
      inter[name] = { median: median(ok.map((x) => x.d)), worst: sorted[sorted.length - 1] || null, samples: ok.map((x) => x.d), errors: xs.filter((x) => x.error).map((x) => x.error) };
    };
    if (devName === 'desktop') {
      await measure('menuOpen', () => page.click('[data-mega]'), async () => { await page.keyboard.press('Escape'); await page.mouse.move(5, 600); await page.waitForTimeout(400); });
    } else {
      await measure('menuOpen', () => page.tap('[data-dialog-open="drawer"]'), async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(500); });
    }
    if ((path === '/' || path === '/what-we-do/') && devName === 'desktop') {
      await measure('offerClick', (i) => clickOffer(page, [1, 2, 3, 0, 2][i]), async () => { await page.waitForTimeout(900); });
    }
    if (path === '/contact/') {
      await measure('submitInvalid', async () => {
        const btn = page.locator('form[data-lead-form="expert"] button[type="submit"]');
        await btn.scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await btn.click();
      }, async () => { await page.waitForTimeout(300); }, 3);
      await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500);
      const f = page.locator('form[data-lead-form="expert"]');
      await f.locator('label[for="expert-topic-0"]').click().catch(() => f.locator('#expert-topic-0').check({ force: true }));
      await f.locator('#expert-fullName').fill('Audit Perf');
      await f.locator('#expert-email').fill('audit@example.org');
      await f.locator('#expert-company').fill('Audit Co');
      await f.locator('#expert-role').selectOption({ index: 1 });
      await f.locator('#expert-privacy').check({ force: true });
      await page.waitForTimeout(3500);
      await measure('submitValid', () => f.locator('button[type="submit"]').click(), null, 1);
      inter.submitOutcome = await page.evaluate(() => { const s = document.querySelector('form[data-lead-form="expert"] .form__success'); return s && !s.hidden ? 'success panel shown (mocked 200)' : (document.querySelector('#expert-status') || {}).textContent; });
    }
    // Session INP approximation: worst interaction over everything this page saw (fewer than 50 interactions, so p98 = max).
    const allEv = await page.evaluate(() => window.__perf.events);
    const allInts = inp(allEv).sort((x, y) => y.d - x.d);
    inter.sessionWorst = allInts[0] ? { d: Math.round(allInts[0].d), ev: allInts[0].n, target: allInts[0].target } : null;
    inter.sessionInteractions = allInts.length;
    res.interactions = inter;
  }
  await ctx.close();
  return res;
}

let browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--disable-extensions'] });
// Incremental + resumable: every run is appended to perf-runs.jsonl; finished (dev, net, path, run) combos are skipped.
const RUNFILE = join(OUT, 'perf-runs.jsonl');
const keyOf = (dev, net, path, run) => [dev, net, path, run].join('|');
const readRuns = () => (existsSync(RUNFILE) ? readFileSync(RUNFILE, 'utf8').split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l)) : []);
const seen = new Set(readRuns().map((r) => keyOf(r.dev, r.net, r.path, r.run)));
const attempt = async (fn) => { for (let k = 0; k < 3; k++) { try { return await fn(); } catch (e) { console.log('retry', k, String(e.message).slice(0, 80)); try { await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0); } catch {} browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--disable-extensions'] }); } } return null; };
for (const [dev, net] of CONFIGS) {
  for (const path of PAGES) {
    if (ONLY && !path.includes(ONLY)) continue;
    for (let i = 0; i < RUNS; i++) {
      if (seen.has(keyOf(dev, net, path, i))) continue;
      const r = await attempt(() => runOne(browser, dev, net, path, { si: false, interact: i === 0 }));
      if (!r) continue;
      r.run = i;
      if (SI && i === RUNS - 1) {
        // Separate pass: screencast capture adds main-thread cost, so Speed Index never shares a run with the other metrics.
        const s = await attempt(() => runOne(browser, dev, net, path, { si: true, interact: false }));
        if (s) { r.speedIndex = s.speedIndex; r.siLcp = s.lcp; }
      }
      appendFileSync(RUNFILE, JSON.stringify(r) + '\n');
      console.log(dev + '/' + net, path, '#' + i, 'cpu%', r.machineCpu, 'LCP', Math.round(r.lcp), 'FCP', Math.round(r.fcp), 'TBT', r.tbt, 'CLS', r.clsLoad.toFixed(3), r.clsScroll != null ? 'scrollCLS ' + r.clsScroll.toFixed(3) : '', Math.round(r.bytes / 1024) + 'KB/' + r.requests + 'req', r.speedIndex != null ? 'SI ' + r.speedIndex : '');
    }
  }
}
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
const all = readRuns();
// Summaries: median over runs per (dev, net, path)
const groups = {};
for (const r of all) (groups[`${r.dev}|${r.net}|${r.path}`] ||= []).push(r);
const summary = Object.entries(groups).map(([k, rs]) => ({
  key: k, lcp: median(rs.map((r) => r.lcp)), fcp: median(rs.map((r) => r.fcp)), tbt: median(rs.map((r) => r.tbt)), ttfb: median(rs.map((r) => r.ttfb)),
  clsLoad: median(rs.map((r) => r.clsLoad)), clsScroll: rs[0].clsScroll, si: rs.find((r) => r.speedIndex != null)?.speedIndex ?? null, bytes: median(rs.map((r) => r.bytes)), requests: median(rs.map((r) => r.requests)),
  lcpEl: rs[0].lcpEl, interactions: rs[0].interactions, scrollFrames: rs[0].scrollFrames, dom: rs[0].dom,
}));
writeFileSync(join(OUT, `perf-raw${ONLY ? '-' + ONLY.replace(/\W/g, '') : ''}.json`), JSON.stringify({ when: new Date().toISOString(), runs: RUNS, all, summary }, null, 1));
console.log('done');
