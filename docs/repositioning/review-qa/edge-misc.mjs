// QA scratch: Edge redirect-fragment landing, download dialog at 320, legacy scope via API.
import { chromium } from 'playwright-core';
const exe = process.env.BROWSER === 'msedge' ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const b = await chromium.launch({ executablePath: exe });
const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
await c.addInitScript(() => localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: new Date().toISOString() })));
const p = await c.newPage();
for (const u of ['/what-we-do/content-mlr-operations/', '/what-we-do/field-virtual-engagement/?utm_source=x', '/measurement.html', '/what-we-do/measurement-analytics']) {
  await p.goto('http://127.0.0.1:4173' + u); await p.waitForTimeout(700);
  const h = new URL(p.url()).hash;
  const top = h ? await p.$eval(h, (e) => Math.round(e.getBoundingClientRect().top)).catch(() => 'missing') : '-';
  console.log(process.env.BROWSER, u, '->', p.url().replace('http://127.0.0.1:4173', ''), 'section top', top);
}
const m = await b.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
await m.addInitScript(() => localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: new Date().toISOString() })));
const mp = await m.newPage();
await mp.goto('http://127.0.0.1:4191/rfp/');
await mp.tap('[data-download-gate]'); await mp.waitForTimeout(400);
const d = await mp.$eval('#download-dialog', (e) => { const r = e.getBoundingClientRect(); const btn = e.querySelector('button[type=submit]').getBoundingClientRect(); return { x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height), sh: e.scrollHeight, ch: e.clientHeight, sw: e.scrollWidth, cw: e.clientWidth, submitBottom: Math.round(btn.bottom) }; });
console.log('download dialog @320:', JSON.stringify(d));
await mp.tap('#download-dialog button[type=submit]'); await mp.waitForTimeout(400);
console.log('dl empty submit summary:', await mp.$$eval('#download-dialog .form__summary li', (x) => x.map((l) => l.textContent).join(' / ')));
// legacy scope through API
const r = await (await fetch('http://127.0.0.1:4191/api/leads', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ formType: 'rfp', fullName: 'Api Test', email: 'api@examplepharma.com', company: 'Example', role: 'director', rfpStage: 'rfi', timeline: '3-6', scope: ['content-mlr-operations', 'measurement-analytics', 'omnichannel-activation'], privacy: true, fillMs: 9000, sourcePage: '/rfp/' }) })).json();
console.log('legacy scope via API:', JSON.stringify(r));
await b.close();
