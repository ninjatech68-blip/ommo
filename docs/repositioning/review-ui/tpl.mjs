// Offering template block inventory (7-block rhythm, drawings, orphans).
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:4173';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const offs = ['campaign-operations', 'omnichannel-strategy-orchestration', 'omnichannel-activation', 'media-planning-operations', 'marketing-operations', 'lifecycle-optimization', 'ai-search-optimization'].map((x) => '/what-we-do/' + x + '/').concat(['/eventops/', '/ai/']);
const R = {};
for (const vw of [1440, 390]) for (const o of offs) {
  const ctx = await browser.newContext({ viewport: { width: vw, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1' })); } catch (e) {} });
  const page = await ctx.newPage();
  await page.goto(BASE + o, { waitUntil: 'networkidle' });
  R[vw + o] = await page.evaluate(() => {
    const svx = document.querySelector('.svx');
    const blocks = [...svx.children].map((s) => { const r = s.getBoundingClientRect(); const cs = getComputedStyle(s); const h = s.querySelector('h1,h2'); return [String(s.className).split(' ').slice(0, 2).join('.'), Math.round(r.height), cs.backgroundColor === 'rgba(0, 0, 0, 0)' ? (cs.backgroundImage !== 'none' ? 'grad' : '-') : cs.backgroundColor, Math.round(parseFloat(cs.paddingTop)) + '/' + Math.round(parseFloat(cs.paddingBottom)), h ? h.tagName + ' ' + h.textContent.trim().slice(0, 45) : '']; });
    const drawings = svx.querySelectorAll('.bp-svg, [data-bp-draw]').length;
    const orphans = [];
    for (const el of svx.querySelectorAll('h1,h2,h3,p')) {
      if (!el.offsetParent) continue;
      const range = document.createRange(); range.selectNodeContents(el); const rects = [...range.getClientRects()].filter((r) => r.width > 0);
      if (rects.length < 2) continue;
      const lastTop = Math.round(rects[rects.length - 1].bottom); const lastLine = rects.filter((r) => Math.abs(Math.round(r.bottom) - lastTop) < 3);
      const w = lastLine.reduce((a, r) => a + r.width, 0); const words = el.textContent.trim().split(/\s+/);
      if (words.length > 4 && lastLine.length && w < (el.tagName === 'P' ? 40 : 70)) orphans.push(el.tagName + ': ...' + words.slice(-2).join(' ') + ' (' + Math.round(w) + 'px)');
    }
    return { blocks, drawings, orphans: orphans.slice(0, 8) };
  });
  await ctx.close();
}
await browser.close();
writeFileSync('docs/repositioning/review-ui/tpl.json', JSON.stringify(R, null, 1));
for (const k of Object.keys(R)) { console.log(k, 'drawings=' + R[k].drawings, 'orphans=' + JSON.stringify(R[k].orphans)); for (const b of R[k].blocks) console.log('   ', JSON.stringify(b)); }
