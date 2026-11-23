// Front-end council: lab LCP / CLS / TBT, median of 3, :4173 vs :4190. Desktop 1440 (no throttle) and
// phone 390 (4x CPU throttle). CLS includes a slow scroll to the bottom (catches draw-on / late layout).
import { chromium } from 'playwright-core';
import os from 'node:os';
const pages = (process.argv[2] || '/,/how-we-work/,/what-we-do/marketing-operations/,/what-we-do/media-planning-operations/,/case-studies/urology-whitespace-primary-care/,/case-studies/').split(',');
const hosts = { live: 'http://127.0.0.1:4173', next: 'http://127.0.0.1:4190' };
const profiles = { desk: { w: 1440, h: 900, cpu: 1 }, phone: { w: 390, h: 844, cpu: 4 } };
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const INIT = `window.__m={lcp:0,cls:0,lt:[],shifts:[]};
new PerformanceObserver(l=>{for(const e of l.getEntries())__m.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});
new PerformanceObserver(l=>{for(const e of l.getEntries()){if(!e.hadRecentInput){__m.cls+=e.value;__m.shifts.push([Math.round(e.startTime),+e.value.toFixed(4),(e.sources||[]).map(s=>s.node&&s.node.className&&String(s.node.className).slice(0,40)).join('|')])}}}).observe({type:'layout-shift',buffered:true});
new PerformanceObserver(l=>{for(const e of l.getEntries())__m.lt.push([e.startTime,e.duration])}).observe({type:'longtask',buffered:true});`;
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const res = [];
console.error('load avg / cpus', os.loadavg(), os.cpus().length, 'freemem MB', Math.round(os.freemem() / 1e6));
for (const [pn, pr] of Object.entries(profiles)) for (const p of pages) for (const [hk, h] of Object.entries(hosts)) {
  const runs = [];
  for (let i = 0; i < 3; i++) {
    const ctx = await browser.newContext({ viewport: { width: pr.w, height: pr.h }, deviceScaleFactor: 1 });
    const pg = await ctx.newPage();
    const cdp = await ctx.newCDPSession(pg);
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    if (pr.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: pr.cpu });
    await pg.addInitScript(INIT);
    await pg.goto(h + p, { waitUntil: 'load', timeout: 30000 });
    await pg.waitForTimeout(1200);
    const pre = await pg.evaluate(() => ({ lcp: __m.lcp, cls: __m.cls, fcp: (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime || 0, lt: __m.lt, dom: document.getElementsByTagName('*').length, svgEls: document.querySelectorAll('svg *').length }));
    const tti = Math.max(pre.lcp, 5000);
    const tbt = pre.lt.filter(([s]) => s >= pre.fcp && s <= tti).reduce((a, [, d]) => a + Math.max(0, d - 50), 0);
    // scroll through for CLS during reading
    await pg.evaluate(async () => { const H = document.body.scrollHeight; for (let y = 0; y < H; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } });
    await pg.waitForTimeout(1500);
    const post = await pg.evaluate(() => ({ cls: __m.cls, shifts: __m.shifts }));
    runs.push({ lcp: pre.lcp, clsLoad: pre.cls, clsScroll: post.cls, tbt, dom: pre.dom, svgEls: pre.svgEls, shifts: post.shifts.slice(0, 6) });
    await ctx.close();
  }
  const r = { prof: pn, host: hk, page: p, lcp: Math.round(med(runs.map((x) => x.lcp))), tbt: Math.round(med(runs.map((x) => x.tbt))), clsLoad: +med(runs.map((x) => x.clsLoad)).toFixed(4), clsScroll: +med(runs.map((x) => x.clsScroll)).toFixed(4), dom: runs[0].dom, svgEls: runs[0].svgEls, shifts: runs.find((x) => x.shifts.length)?.shifts || [] };
  res.push(r); console.error(JSON.stringify(r));
}
console.error('load avg end', os.loadavg());
await browser.close();
console.log(JSON.stringify(res));
