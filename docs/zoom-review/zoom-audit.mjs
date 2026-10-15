// Audit at real "100% zoom" laptop viewports (screen size / Windows scaling, minus browser chrome).
import { chromium } from 'playwright-core';
const out = process.argv[2] || 'docs/zoom-review';
const BASE = 'http://127.0.0.1:4173';
const VPS = [
  ['1080p@125% (1536x730)', 1536, 730, 1.25],
  ['1080p@150% (1280x600)', 1280, 600, 1.5],
  ['1366x768@100% (1366x625)', 1366, 625, 1],
  ['1440x900@100% (1440x760)', 1440, 760, 1],
  ['1080p@100% (1920x950)', 1920, 950, 1],
  ['80% zoom ref (1920x910)', 1920, 912, 1],
];
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--autoplay-policy=no-user-gesture-required'] });
for (const [name, w, h, dpr] of VPS) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: 'x' })); } catch (e) {} });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/', { waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
  const home = await p.evaluate(() => {
    const hero = document.querySelector('.hero'), hdr = document.querySelector('.hdr');
    const v = document.querySelector('[data-hero-video]'); const lead = document.querySelector('.hero .lead');
    const acts = document.querySelector('.hero .actions');
    return { hdrH: Math.round(hdr.getBoundingClientRect().height), heroBottom: Math.round(hero.getBoundingClientRect().bottom), actionsBottom: Math.round(acts.getBoundingClientRect().bottom), vh: innerHeight,
      video: v ? (!v.paused ? 'playing' : (v.classList.contains('is-ready') ? 'still' : 'not started')) : 'none',
      offerMode: document.querySelector('[data-offer]').getAttribute('data-offer-mode'), docW: document.documentElement.scrollWidth, vw: document.documentElement.clientWidth };
  });
  await p.screenshot({ path: `${out}/${w}x${h}-home.png` });
  await p.goto(BASE + '/how-we-work/', { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
  const how = await p.evaluate(() => { const xp = document.querySelector('[data-xp]'); return { xp: xp ? xp.className : 'none', gsap: !!window.gsap, pin: !!document.querySelector('.pin-spacer'), docW: document.documentElement.scrollWidth }; });
  // scroll through the exploded drawing and capture mid-way
  const xpTop = await p.evaluate(() => { const x = document.querySelector('[data-xp]'); return x ? x.getBoundingClientRect().top + scrollY : 0; });
  await p.evaluate((y) => scrollTo(0, y), xpTop + 600); await p.waitForTimeout(700);
  await p.screenshot({ path: `${out}/${w}x${h}-how.png` });
  console.log(name, JSON.stringify({ ...home, how, errs }));
  await ctx.close();
}
await b.close();
