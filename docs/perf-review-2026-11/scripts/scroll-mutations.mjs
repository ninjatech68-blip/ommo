// Which DOM/style changes happen while scrolling? Records attribute mutations and running CSS transitions/animations.
// Desktop 1350x940, unthrottled, wheel 0 -> 4,000 px. Usage: node scroll-mutations.mjs [path]
import { chromium } from 'playwright-core';
const path = process.argv[2] || '/what-we-do/campaign-operations/';
const V = { before: 'http://127.0.0.1:4173', after: 'http://127.0.0.1:4190' };
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
for (const v of ['before', 'after']) {
  const ctx = await b.newContext({ viewport: { width: 1350, height: 940 } });
  await ctx.route('**/api/**', (r) => r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 204, body: '' }));
  const page = await ctx.newPage();
  await page.goto(V[v] + path, { waitUntil: 'load' }); await page.waitForTimeout(1500);
  await page.locator('[data-consent-choice]').first().click({ timeout: 1000 }).catch(() => {});
  await page.evaluate(() => {
    const d = (n) => n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (n.getAttribute('class') ? '.' + n.getAttribute('class').trim().split(/\s+/).slice(0, 2).join('.') : '');
    window.__mut = {}; window.__anim = {};
    new MutationObserver((ms) => ms.forEach((m) => { const k = `${d(m.target)} [${m.attributeName}]`; window.__mut[k] = (window.__mut[k] || 0) + 1; })).observe(document.documentElement, { attributes: true, subtree: true });
    document.addEventListener('transitionrun', (e) => { const k = `transition ${e.propertyName} on ${d(e.target)}`; window.__anim[k] = (window.__anim[k] || 0) + 1; }, true);
    document.addEventListener('animationstart', (e) => { const k = `animation ${e.animationName} on ${d(e.target)}`; window.__anim[k] = (window.__anim[k] || 0) + 1; }, true);
  });
  await page.mouse.move(675, 470);
  for (let y = 0; y < 4000; y += 100) { await page.mouse.wheel(0, 100); await page.waitForTimeout(16); }
  await page.waitForTimeout(800);
  const r = await page.evaluate(() => ({ mut: window.__mut, anim: window.__anim, running: document.getAnimations().length }));
  const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, n]) => `${n}x ${k}`);
  console.log(`== ${v} ${path} running animations at end: ${r.running}\n mutations: ${top(r.mut).join('\n   ') || 'none'}\n transitions/animations: ${top(r.anim).join('\n   ') || 'none'}`);
  await ctx.close();
}
await b.close();
