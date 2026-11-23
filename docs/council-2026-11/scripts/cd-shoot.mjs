import { chromium } from 'playwright-core';
const base = process.env.BASE || 'http://127.0.0.1:4190';
const out = 'docs/council-2026-11/shots-creative-director';
const pages = {
  home:'/', wwd:'/what-we-do/',
  'svc-campaign':'/what-we-do/campaign-operations/',
  'svc-strategy':'/what-we-do/omnichannel-strategy-orchestration/',
  'svc-activation':'/what-we-do/omnichannel-activation/',
  'svc-media':'/what-we-do/media-planning-operations/',
  'svc-mops':'/what-we-do/marketing-operations/',
  'svc-lifecycle':'/what-we-do/lifecycle-optimization/',
  'svc-aiso':'/what-we-do/ai-search-optimization/',
  hww:'/how-we-work/', eventops:'/eventops/', ai:'/ai/',
  wws:'/who-we-serve/', pharma:'/who-we-serve/pharmaceuticals/',
  cases:'/case-studies/', 'case-urology':'/case-studies/urology-whitespace-primary-care/',
  'case-rls':'/case-studies/restless-legs-syndrome-mature-brand/',
  about:'/about/', trust:'/trust/'
};
const only = process.argv[2] ? process.argv[2].split(',') : Object.keys(pages);
const widths = (process.env.W||'1440,390').split(',').map(Number);
const browser = await chromium.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const w of widths) {
  const ctx = await browser.newContext({ viewport:{ width:w, height: w>800?900:844 }, reducedMotion:'reduce' });
  const p = await ctx.newPage();
  for (const k of only) {
    await p.goto(base+pages[k], { waitUntil:'networkidle', timeout:30000 });
    await p.evaluate(async()=>{ for(let y=0;y<document.body.scrollHeight;y+=600){window.scrollTo(0,y);await new Promise(r=>setTimeout(r,60));} window.scrollTo(0,0);});
    await p.waitForTimeout(300);
    await p.screenshot({ path:`${out}/${k}--${w}.png`, fullPage:true });
    const h = await p.evaluate(()=>document.body.scrollHeight);
    console.log(k,w,h);
  }
  await ctx.close();
}
await browser.close();
