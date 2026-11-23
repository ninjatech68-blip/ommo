import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const ctx = await b.newContext({ viewport:{width:1440,height:900}, userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' });
const p = await ctx.newPage();
for (const u of ['https://www.indegene.com/what-we-think','https://www.indegene.com/what-we-think/case-studies']) {
  try { const r = await p.goto(u,{waitUntil:'domcontentloaded',timeout:60000}); await p.waitForTimeout(3000);
  console.log('==',u,r.status());
  const links = await p.$$eval('a[href]', as => [...new Set(as.map(a=>a.href))].filter(h=>/case-stud|insights\/|what-we-think\//.test(h)));
  console.log(links.slice(0,40).join('\n')); } catch(e){console.log(u,e.message)}
}
await b.close();
