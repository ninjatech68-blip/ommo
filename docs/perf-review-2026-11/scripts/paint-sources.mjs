// Which elements repaint while scrolling? Paint trace events grouped by their layer's owner node.
// Optional env INJECT_CSS: a stylesheet added at DOMContentLoaded (what-if test); ONLY=after limits to one version.
// Desktop 1350x940, 4x CPU, wheel 0 -> 4,000 px. Usage: node paint-sources.mjs [path=/what-we-do/campaign-operations/]
// After-fixes re-run (27 Nov 2026): env PERF_VERSIONS='{"fixed":"http://127.0.0.1:4186"}' replaces the version map and PERF_TAG=x writes *-x.jsonl.
import { chromium } from 'playwright-core';
const path = process.argv[2] || '/what-we-do/campaign-operations/';
const V = process.env.PERF_VERSIONS ? JSON.parse(process.env.PERF_VERSIONS) : { before: 'http://127.0.0.1:4173', after: 'http://127.0.0.1:4190' };
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
for (const v of (process.env.ONLY ? [process.env.ONLY] : Object.keys(V))) {
  const ctx = await b.newContext({ viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1, bypassCSP: true }); // the site CSP (style-src 'self') would otherwise block the injected <style>
  await ctx.route('**/api/**', (r) => r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 204, body: '' }));
  if (process.env.INJECT_CSS) await ctx.addInitScript((c) => document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = c; document.head.appendChild(st); }), process.env.INJECT_CSS);
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  await page.goto(V[v] + path, { waitUntil: 'load' }); await page.waitForTimeout(2000);
  await page.locator('[data-consent-choice]').first().click({ timeout: 1000 }).catch(() => {});
  await cdp.send('DOM.getDocument', { depth: -1 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await page.mouse.move(675, 470);
  const events = []; cdp.on('Tracing.dataCollected', (e) => events.push(...e.value));
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline', transferMode: 'ReportEvents' });
  await page.evaluate(() => { window.__gaps = []; let last = performance.now(); window.__run = true; const loop = (t) => { window.__gaps.push(t - last); last = t; if (window.__run) requestAnimationFrame(loop); }; requestAnimationFrame(loop); });
  for (let y = 0; y < 4000; y += 100) { await page.mouse.wheel(0, 100); await page.waitForTimeout(16); }
  await page.waitForTimeout(600);
  const fr = await page.evaluate(() => { window.__run = false; const x = window.__gaps.slice(2); return { fps: +(1000 * x.length / x.reduce((a, b) => a + b, 0)).toFixed(1), over33: x.filter((v) => v > 33.4).length }; });
  await cdp.send('Tracing.end'); await done;
  const paintMs = Math.round(events.filter((x) => x.name === 'Paint' && x.ph === 'X').reduce((a, e) => a + e.dur / 1000, 0));
  console.log(v, path, 'fps', fr.fps, 'frames>33ms', fr.over33, 'total Paint ms', paintMs);
  const by = {};
  for (const e of events.filter((x) => x.name === 'Paint' && x.ph === 'X')) {
    const id = e.args?.data?.nodeId; const k = id ?? 'none';
    by[k] ||= { ms: 0, n: 0, id }; by[k].ms += e.dur / 1000; by[k].n++;
  }
  const top = Object.values(by).sort((a, b) => b.ms - a.ms).slice(0, 6);
  for (const t of top) {
    let d = '?';
    if (t.id) { try { const { node } = await cdp.send('DOM.describeNode', { backendNodeId: t.id }); const a = node.attributes || []; const cls = a[a.indexOf('class') + 1]; d = `${node.nodeName.toLowerCase()}${a.includes('id') ? '#' + a[a.indexOf('id') + 1] : ''}${a.includes('class') ? '.' + cls.split(' ').slice(0, 3).join('.') : ''}`; } catch (e) { d = 'detached'; } }
    console.log(v, path, `${Math.round(t.ms)}ms`, `${t.n} paints`, d);
  }
  await ctx.close();
}
await b.close();
