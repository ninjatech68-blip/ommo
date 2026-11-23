// Front-end council evidence: section shots at 1440/390, print-before-scroll check, draw-on frame timing.
import { chromium } from 'playwright-core';
const OUT = '../shots-frontend/';
const N = 'http://127.0.0.1:4190', L = 'http://127.0.0.1:4173';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const shot = async (url, sel, name, w, opts = {}) => {
  const ctx = await b.newContext({ viewport: { width: w, height: w > 500 ? 900 : 844 }, reducedMotion: opts.rm ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage(); await p.goto(url, { waitUntil: 'load' });
  const el = p.locator(sel).first();
  await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(opts.wait ?? 3500);
  await el.screenshot({ path: OUT + name + '.png' }).catch((e) => console.log('miss', name, e.message.slice(0, 80)));
  await ctx.close();
};
for (const w of [1440, 390]) {
  await shot(N + '/', '#proof-h >> xpath=ancestor::section', `home-proof-${w}`, w);
  await shot(N + '/how-we-work/', '#workflow', `hww-workflow-${w}`, w, { rm: true });
  await shot(N + '/what-we-do/marketing-operations/', 'figure.bp--kit', `mo-kit-${w}`, w);
  await shot(N + '/what-we-do/omnichannel-strategy-orchestration/', '#measurement', `oso-measurement-${w}`, w);
  await shot(N + '/what-we-do/omnichannel-strategy-orchestration/', '#illustration', `oso-liftchart-${w}`, w);
  await shot(N + '/what-we-do/media-planning-operations/', 'figure.bp--kit', `mpo-kit-${w}`, w);
  await shot(N + '/what-we-do/media-planning-operations/', '#illustration', `mpo-flightchart-${w}`, w);
}
// Mid-animation frame: what a fast scroller sees 300 ms after the figure enters view.
{ const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage();
  await p.goto(N + '/what-we-do/marketing-operations/', { waitUntil: 'load' });
  const el = p.locator('figure.bp--kit').first(); await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
  await el.screenshot({ path: OUT + 'mo-kit-1440-at300ms.png' }); await ctx.close(); }
// Print before scrolling: are armed figures blank on paper / PDF?
{ const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage();
  await p.goto(N + '/what-we-do/marketing-operations/', { waitUntil: 'load' }); await p.waitForTimeout(800);
  const armed = await p.evaluate(() => [...document.querySelectorAll('[data-k-draw]')].map((f) => f.className));
  await p.emulateMedia({ media: 'print' });
  const op = await p.evaluate(() => { const g = document.querySelector('figure.bp--kit .k-svg--d .k-in'); return g ? getComputedStyle(g).opacity : 'n/a'; });
  console.log('print-before-scroll: classes', JSON.stringify(armed), 'first k-in opacity in print =', op);
  await p.locator('figure.bp--kit').first().screenshot({ path: OUT + 'mo-kit-print-before-scroll.png' });
  await p.pdf({ path: OUT + 'mo-print.pdf', format: 'A4' }).catch(() => {}); await ctx.close(); }
// Draw-on frame timing (rAF intervals for 3 s after the figure enters view), motion vs reduced motion.
for (const rm of [false, true]) for (const [h, host] of [['next', N], ['live', L]]) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: rm ? 'reduce' : 'no-preference' }); const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.goto(host + '/what-we-do/marketing-operations/', { waitUntil: 'load' }); await p.waitForTimeout(800);
  const r = await p.evaluate(async () => {
    const el = document.querySelector('figure.bp--kit, figure.bp'); const t = []; let last = performance.now();
    el.scrollIntoView({ block: 'center' });
    await new Promise((res) => { const end = last + 3000; const f = (n) => { t.push(n - last); last = n; n < end ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
    t.sort((a, b) => a - b); return { frames: t.length, p50: +t[Math.floor(t.length / 2)].toFixed(1), p95: +t[Math.floor(t.length * 0.95)].toFixed(1), max: +t[t.length - 1].toFixed(1), over33: t.filter((x) => x > 33.4).length };
  });
  console.log('frames', h, rm ? 'reduced' : 'motion', '(4x CPU)', JSON.stringify(r)); await ctx.close();
}
await b.close();
