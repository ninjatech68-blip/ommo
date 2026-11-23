// Phone (390, 4x CPU) LCP recheck, hosts interleaved per run, with the LCP element named.
import { chromium } from 'playwright-core';
const pages = ['/what-we-do/marketing-operations/', '/what-we-do/media-planning-operations/', '/case-studies/urology-whitespace-primary-care/', '/case-studies/'];
const hosts = { live: 'http://127.0.0.1:4173', next: 'http://127.0.0.1:4190' };
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const INIT = `window.__l={t:0,el:''};new PerformanceObserver(l=>{for(const e of l.getEntries()){__l.t=e.startTime;__l.el=(e.element&&(e.element.tagName+'.'+String(e.element.className).slice(0,30)))||e.url}}).observe({type:'largest-contentful-paint',buffered:true});`;
for (const p of pages) { const r = { live: [], next: [] }; let el = {};
  for (let i = 0; i < 3; i++) for (const [k, h] of Object.entries(hosts)) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const pg = await ctx.newPage();
    const cdp = await ctx.newCDPSession(pg); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await pg.addInitScript(INIT); await pg.goto(h + p, { waitUntil: 'load' }); await pg.waitForTimeout(1000);
    const x = await pg.evaluate(() => __l); r[k].push(Math.round(x.t)); el[k] = x.el; await ctx.close(); }
  const med = (a) => [...a].sort((x, y) => x - y)[1];
  console.log(p, 'live', r.live, 'med', med(r.live), el.live, '| next', r.next, 'med', med(r.next), el.next); }
await b.close();
