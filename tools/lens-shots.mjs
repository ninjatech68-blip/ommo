// Stills of the "In focus" hero for review: node tools/lens-shots.mjs
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
const OUT = 'qa-artifacts/lens'; mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errs = [];
async function shot(q, name, vp = { width: 1440, height: 900 }, wait = 3500, fn) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: false, version: '2026-10-v1' })); } catch (e) {} });
  const p = await ctx.newPage();
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(`${name}: ${m.text()}`); });
  p.on('pageerror', (e) => errs.push(`${name}: ${e.message}`));
  await p.goto('http://127.0.0.1:4173/' + q, { waitUntil: 'networkidle' });
  await p.waitForTimeout(wait);
  if (fn) await fn(p);
  const live = await p.evaluate(() => !!document.querySelector('.lens__canvas.is-live'));
  await p.screenshot({ path: `${OUT}/${name}.png` });
  await ctx.close();
  return live;
}
console.log('poster', await shot('', 'poster', undefined, 100));
console.log('idle', await shot('', 'idle'));
console.log('hover', await shot('', 'hover', undefined, 3500, async (p) => { await p.mouse.move(1000, 520); await p.waitForTimeout(600); }));
console.log('focus', await shot('?lens=focus', 'focus', undefined, 4500));
console.log('panel', await shot('?lens=focus&stage=build', 'panel', undefined, 4500));
console.log('mobile', await shot('', 'mobile', { width: 390, height: 844 }, 1500));
await b.close();
console.log(errs.length ? errs.join('\n') : 'no console errors');
