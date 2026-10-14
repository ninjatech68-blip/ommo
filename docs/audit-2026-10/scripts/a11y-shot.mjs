// Screenshot one element: node a11y-shot.mjs <path> <selector> <width> <out.png> [reduce]
import { chromium } from 'playwright-core';
const [path, sel, w, out, motion] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: +w, height: 844 }, reducedMotion: motion || 'reduce' });
await ctx.addInitScript(() => { try { localStorage.setItem('oco-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: new Date().toISOString() })); } catch (e) {} });
const p = await ctx.newPage(); await p.goto('http://127.0.0.1:4237' + path); await p.waitForTimeout(500);
const l = p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await l.screenshot({ path: out });
console.log(await l.evaluate((e) => { const c = getComputedStyle(e); return [c.color, c.backgroundColor, c.fontSize, e.outerHTML.slice(0, 300)]; }));
await b.close();
