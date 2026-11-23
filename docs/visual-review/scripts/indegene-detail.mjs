import { chromium } from 'playwright-core';
const OUT='../indegene';
const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const b = await chromium.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true });
const ctx = await b.newContext({ viewport:{width:1440,height:900}, userAgent:UA, deviceScaleFactor:2 });
const p = await ctx.newPage();
await p.goto('https://www.indegene.com/', {waitUntil:'domcontentloaded', timeout:90000}); await p.waitForTimeout(4000);
const logo = p.locator('img[src*="indegene-logo"]').first();
await logo.screenshot({ path:`${OUT}/detail-logo.png` }).catch(e=>console.log('logo',e.message));
// open menu
try { await p.locator('button').first().click(); await p.waitForTimeout(1500); await p.screenshot({path:`${OUT}/detail-home-menu-open.png`}); await p.keyboard.press('Escape'); } catch(e){console.log('menu',e.message)}
// hover on proof card
await p.goto('https://www.indegene.com/', {waitUntil:'domcontentloaded'}); await p.waitForTimeout(3000);
for (let y=0;y<4000;y+=500){ await p.evaluate(v=>scrollTo(0,v),y); await p.waitForTimeout(300); }
const h2 = p.locator('h2:has-text("Proof")').first(); await h2.scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
const box = await h2.boundingBox();
await p.screenshot({ path:`${OUT}/detail-proof-cards-rest.png`, clip:{x:0,y:box.y-20,width:1440,height:620} });
await p.mouse.move(330, box.y+250); await p.waitForTimeout(900);
await p.screenshot({ path:`${OUT}/detail-proof-cards-hover.png`, clip:{x:0,y:box.y-20,width:1440,height:620} });
// blog listing -> first blog article
await p.goto('https://www.indegene.com/insights/blogs', {waitUntil:'domcontentloaded'}); await p.waitForTimeout(3500);
await p.screenshot({ path:`${OUT}/detail-blogs-listing.png`, fullPage:false });
const art = await p.$$eval('a[href*="/insights/blogs/"]', as=>as.map(a=>a.href).filter(h=>h.split('/').length>5)[0]);
console.log('blog', art);
if (art) { await p.goto(art, {waitUntil:'domcontentloaded'}); await p.waitForTimeout(3500);
  for (let y=0;y<9000;y+=600){ await p.evaluate(v=>scrollTo(0,v),y); await p.waitForTimeout(250); }
  await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(800);
  await ctx.close();
  const c2 = await b.newContext({ viewport:{width:1440,height:900}, userAgent:UA });
  const q = await c2.newPage(); await q.goto(art,{waitUntil:'domcontentloaded'}); await q.waitForTimeout(3500);
  for (let y=0;y<9000;y+=600){ await q.evaluate(v=>scrollTo(0,v),y); await q.waitForTimeout(250); }
  await q.evaluate(()=>scrollTo(0,0)); await q.waitForTimeout(800);
  await q.screenshot({ path:`${OUT}/blog-article-d-hero.png` });
  await q.screenshot({ path:`${OUT}/blog-article-d-full.png`, fullPage:true });
  const c3 = await b.newContext({ viewport:{width:390,height:844}, userAgent:UA, isMobile:true, hasTouch:true });
  const m = await c3.newPage(); await m.goto(art,{waitUntil:'domcontentloaded'}); await m.waitForTimeout(3500);
  for (let y=0;y<14000;y+=700){ await m.evaluate(v=>scrollTo(0,v),y); await m.waitForTimeout(200); }
  await m.evaluate(()=>scrollTo(0,0)); await m.waitForTimeout(800);
  await m.screenshot({ path:`${OUT}/blog-article-m-full.png`, fullPage:true });
}
await b.close();
