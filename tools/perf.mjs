import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const pages = ['/', '/what-we-do/', '/what-we-do/campaign-operations/', '/eventops/', '/ai/', '/how-we-work/', '/who-we-serve/pharmaceuticals/', '/case-studies/', '/about/', '/contact/'];
for (const u of pages) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  let bytes = 0; p.on('response', async (r) => { try { const h = r.headers()['content-length']; bytes += h ? +h : (await r.body()).length; } catch (e) {} });
  await p.addInitScript(() => { window.__lcp = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); });
  await p.goto('http://127.0.0.1:4173' + u, { waitUntil: 'networkidle' });
  await p.waitForTimeout(400);
  const m = await p.evaluate(() => ({ lcp: Math.round(window.__lcp), words: document.querySelector('main').innerText.split(/\s+/).filter(Boolean).length, sections: document.querySelectorAll('main section').length, ph: document.querySelectorAll('[data-placeholder]').length }));
  console.log(u.padEnd(34), `LCP ${m.lcp}ms`, `weight ${(bytes / 1024).toFixed(0)}KB`, `words ${m.words}`, `sections ${m.sections}`, `placeholders ${m.ph}`);
  await ctx.close();
}
await b.close();
