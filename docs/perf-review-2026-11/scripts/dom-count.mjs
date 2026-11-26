// DOM size after load, as lab.mjs counts it (document elements, SVG elements, hidden SVG nodes), desktop 1350 and mobile 412.
// Usage: PERF_VERSIONS='{"a":"url"}' node dom-count.mjs
import { chromium } from 'playwright-core';
const V = JSON.parse(process.env.PERF_VERSIONS);
const PAGES = { home: '/', service: '/what-we-do/campaign-operations/', hww: '/how-we-work/', ai: '/ai/', industry: '/who-we-serve/pharmaceuticals/' };
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
for (const [dk, dev] of Object.entries({ desktop: { viewport: { width: 1350, height: 940 } }, mobile: { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true } }))
  for (const [pk, path] of Object.entries(PAGES)) {
    const out = [];
    for (const [v, base] of Object.entries(V)) {
      const ctx = await b.newContext(dev); const p = await ctx.newPage();
      await p.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 60000 }); await p.waitForTimeout(1500);
      const d = await p.evaluate(() => { const svgs = [...document.querySelectorAll('svg')]; const vis = (s) => s.getClientRects().length > 0; return { dom: document.getElementsByTagName('*').length, svgEls: svgs.reduce((s, x) => s + x.querySelectorAll('*').length + 1, 0), hiddenSvg: svgs.filter((s) => !vis(s)).reduce((s, x) => s + x.querySelectorAll('*').length + 1, 0), html: document.documentElement.outerHTML.length }; });
      out.push(`${v}: dom ${d.dom}, svg ${d.svgEls}, hidden svg ${d.hiddenSvg}`);
      await ctx.close();
    }
    console.log(dk.padEnd(8), pk.padEnd(9), out.join(' | '));
  }
await b.close(); process.exit(0);
