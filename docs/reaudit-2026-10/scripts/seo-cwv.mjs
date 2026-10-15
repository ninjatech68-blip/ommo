// Lab LCP/CLS/TBT-proxy on the live local server, mobile 412x915, 4x CPU, ~1.6 Mbps/150 ms RTT. Local lab only.
import { chromium } from 'playwright-core';
const B = 'http://127.0.0.1:4291';
const paths = ['/', '/what-we-do/campaign-operations/', '/case-studies/', '/case-studies/urology-whitespace-primary-care/', '/about/'];
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const p of paths) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.addInitScript(() => {
    window.__lcp = 0; window.__cls = 0; window.__lt = 0; window.__lcpEl = '';
    new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__lcp = e.startTime; window.__lcpEl = (e.element && (e.element.tagName + '.' + e.element.className).slice(0, 60)) || e.url; } }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt += Math.max(0, e.duration - 50); }).observe({ type: 'longtask', buffered: true });
  });
  const t0 = Date.now();
  await page.goto(B + p, { waitUntil: 'load', timeout: 90000 });
  const load = Date.now() - t0;
  await page.waitForTimeout(3000);
  const r = await page.evaluate(() => ({ lcp: Math.round(window.__lcp), el: window.__lcpEl, cls: +window.__cls.toFixed(3), tbt: Math.round(window.__lt), fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0), bytes: Math.round(performance.getEntriesByType('resource').reduce((a, e) => a + (e.transferSize || 0), 0) + (performance.getEntriesByType('navigation')[0]?.transferSize || 0)) }));
  console.log(JSON.stringify({ path: p, loadMs: load, ...r }));
  await ctx.close();
}
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
