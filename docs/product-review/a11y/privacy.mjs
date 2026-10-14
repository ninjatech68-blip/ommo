import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 320, height: 640 }, bypassCSP: true });
const page = await ctx.newPage();
for (const u of ['/privacy/','/rfp/']) {
await page.goto('http://127.0.0.1:4173'+u);
console.log(u, JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > 321 && e.checkVisibility()).slice(0, 8).map(e => e.tagName + '.' + String(e.className).slice(0,30) + ' r=' + Math.round(e.getBoundingClientRect().right) + ' ' + (e.textContent||'').trim().slice(0, 50) + ' | parentOverflow=' + getComputedStyle(e.parentElement).overflowX))));
}
for (const w of [1440, 390]) { await page.setViewportSize({ width: w, height: 900 });
 for (const u of ['/', '/how-we-work/', '/contact/', '/what-we-do/campaign-operations/']) { await page.goto('http://127.0.0.1:4173' + u);
  await page.addStyleTag({ content: '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}' });
  await page.waitForTimeout(60);
  console.log('TS', w, u, JSON.stringify(await page.evaluate(() => { const o=[]; for (const e of document.querySelectorAll('body *')) { if (!e.checkVisibility() || e.closest('.visually-hidden,.bp__text,svg,.hp,dialog,.mega,.skip')) continue; const r=e.getBoundingClientRect(); const pr=e.parentElement.getBoundingClientRect(); const ps=getComputedStyle(e.parentElement); if (e.children.length===0 && e.textContent.trim() && (ps.overflow!=='visible') && (r.right>pr.right+2||r.bottom>pr.bottom+2)) o.push(e.tagName+'.'+String(e.className).slice(0,25)+' in '+String(e.parentElement.className).slice(0,25)); } return {doc:document.documentElement.scrollWidth-innerWidth, o:[...new Set(o)].slice(0,6)}; })));
 } }
await b.close();
