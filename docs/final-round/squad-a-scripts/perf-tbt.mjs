// Squad A: TBT/FCP/LCP lab, median of N cold runs, DevTools Fast 4G, desktop (1350x940, 4x CPU) and mobile (412x823, DPR 1.75, 6x CPU).
//   node perf-tbt.mjs <base-url> <runs> <path> [path...]   -> prints a JSON line per page/config
// TBT here = sum(max(0, longtask - 50 ms)) for long tasks after FCP, observed until load + 5 s (an upper bound of Lighthouse TBT).
import { chromium } from 'playwright-core';
import { cpus } from 'node:os';
const cpuSnap = () => cpus().reduce((a, c) => { const t = Object.values(c.times).reduce((x, y) => x + y, 0); a.total += t; a.idle += c.times.idle; return a; }, { total: 0, idle: 0 });
const cpuLoad = (s0) => { const s1 = cpuSnap(); return Math.round(100 * (1 - (s1.idle - s0.idle) / ((s1.total - s0.total) || 1))); };
const [BASE, RUNS = '3', ...PATHS] = process.argv.slice(2);
const NET = { offline: false, latency: 165, downloadThroughput: 9000 * 1024 / 8, uploadThroughput: 1500 * 1024 / 8 };
const DEV = {
  desktop: { viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false, cpu: 4 },
  mobile: { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true, cpu: 6 },
};
const INIT = () => {
  const P = window.__p = { lt: [], fcp: 0, lcp: 0 };
  new PerformanceObserver((l) => l.getEntries().forEach((e) => P.lt.push([e.startTime, e.duration]))).observe({ type: 'longtask', buffered: true });
  new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (e.name === 'first-contentful-paint') P.fcp = e.startTime; })).observe({ type: 'paint', buffered: true });
  new PerformanceObserver((l) => l.getEntries().forEach((e) => { P.lcp = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true });
};
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const path of PATHS) for (const dk of ['desktop', 'mobile']) {
  const runs = [];
  for (let r = 0; r < +RUNS; r++) {
    const d = DEV[dk];
    const ctx = await browser.newContext({ viewport: d.viewport, deviceScaleFactor: d.deviceScaleFactor, isMobile: d.isMobile, hasTouch: d.hasTouch });
    await ctx.addInitScript(INIT);
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', NET);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: d.cpu });
    let bytes = 0, reqs = 0; cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; reqs++; });
    const s0 = cpuSnap();
    await page.goto(BASE + path, { waitUntil: 'load', timeout: 60000 });
    await page.waitForTimeout(5000);
    const p = await page.evaluate(() => window.__p);
    const tbt = p.lt.filter(([t]) => t >= p.fcp).reduce((a, [, dd]) => a + Math.max(0, dd - 50), 0);
    const all = p.lt.reduce((a, [, dd]) => a + Math.max(0, dd - 50), 0);
    runs.push({ tbt: Math.round(tbt), all: Math.round(all), longest: Math.round(Math.max(0, ...p.lt.map((x) => x[1]))), fcp: Math.round(p.fcp), lcp: Math.round(p.lcp), kb: Math.round(bytes / 1024), reqs, cpu: cpuLoad(s0) });
    await ctx.close();
  }
  const pick = (k) => med(runs.map((x) => x[k]));
  console.log(JSON.stringify({ path, dev: dk, tbt: pick('tbt'), allBlocking: pick('all'), longest: pick('longest'), fcp: pick('fcp'), lcp: pick('lcp'), kb: pick('kb'), reqs: pick('reqs'), runsTbt: runs.map((x) => x.tbt), machineCpu: runs.map((x) => x.cpu) }));
}
await browser.close();
