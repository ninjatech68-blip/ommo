// Is the kit draw-on composited? Traces the figure's fade and prints Chrome's compositing verdict per animation,
// plus main-thread Paint/Layout/RecalcStyle during the 1 s after the figure starts its fade. Usage: node anim-composite.mjs <url> [injectCss]
import { chromium } from 'playwright-core';
const [URL, CSS] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 1350, height: 940 }, bypassCSP: true });
if (CSS) await ctx.addInitScript((c) => document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = c; document.head.appendChild(st); }), CSS);
const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
await p.goto(URL, { waitUntil: 'load' }); await p.waitForTimeout(1500);
const ev = []; cdp.on('Tracing.dataCollected', (e) => ev.push(...e.value)); const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
await cdp.send('Tracing.start', { categories: 'devtools.timeline,blink.animations,disabled-by-default-devtools.timeline', transferMode: 'ReportEvents' });
await p.evaluate(() => document.querySelector('figure[data-k-draw]').scrollIntoView({ block: 'center' }));
await p.waitForTimeout(1500);
await cdp.send('Tracing.end'); await done;
const anims = ev.filter((e) => e.name === 'Animation' && e.args?.data);
for (const a of anims) console.log('Animation', a.ph, JSON.stringify(a.args.data).slice(0, 200));
const sum = (n) => Math.round(ev.filter((e) => e.name === n && e.ph === 'X').reduce((s, e) => s + e.dur / 1000, 0) * 10) / 10;
const cnt = (n) => ev.filter((e) => e.name === n && e.ph === 'X').length;
console.log('Paint', cnt('Paint'), sum('Paint'), 'ms; Layout', cnt('Layout'), sum('Layout'), 'ms; RecalcStyle', cnt('UpdateLayoutTree'), sum('UpdateLayoutTree'), 'ms; PrePaint', sum('PrePaint'), 'Layerize', sum('Layerize'), 'ms');
await b.close(); process.exit(0);
