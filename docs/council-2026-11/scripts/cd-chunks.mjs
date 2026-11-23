import { chromium } from 'playwright-core';
const base = 'http://127.0.0.1:4190';
const out = 'docs/council-2026-11/shots-creative-director/chunks';
import fs from 'node:fs'; fs.mkdirSync(out,{recursive:true});
const pages = JSON.parse(process.env.PAGES);
const w = Number(process.env.W||1440); const dsf = Number(process.env.DSF||0.6); const ch = Number(process.env.CH||2800);
const browser = await chromium.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await browser.newContext({ viewport:{ width:w, height:900 }, deviceScaleFactor:dsf, reducedMotion:'reduce' });
const p = await ctx.newPage();
for (const [k,u] of Object.entries(pages)) {
  await p.goto(base+u,{waitUntil:'networkidle',timeout:30000});
  const rj = p.getByRole('button',{name:'Reject'}); if (await rj.count()) { await rj.first().click().catch(()=>{}); await p.waitForTimeout(200); }
  const H = await p.evaluate(()=>document.documentElement.scrollHeight);
  for (let y=0,i=0;y<H;y+=ch,i++) await p.screenshot({path:`${out}/${k}-${w}-${i}.png`,fullPage:true,clip:{x:0,y,width:w,height:Math.min(ch,H-y)}});
  console.log(k,H);
}
await browser.close();
