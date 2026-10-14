import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const ROOT='C:/Users/Piyush.Sharma/Projects/oco-future-site';
const BASE='http://127.0.0.1:4173';
const AXE=readFileSync(ROOT+'/node_modules/axe-core/axe.min.js','utf8');
const sm=readFileSync(ROOT+'/dist/sitemap.xml','utf8');
const paths=[...new Set([...sm.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map(m=>m[1]).concat(['/contact/','/rfp/','/thanks/','/no-such-page-404/']))];
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const out=[];
for (const w of [1440,390]) {
  const ctx=await b.newContext({viewport:{width:w,height:900}});
  const page=await ctx.newPage();
  for (const p of paths){
    const r=await page.goto(BASE+p,{waitUntil:'load'});
    await page.waitForTimeout(200);
    await page.evaluate(AXE);
    const res=await page.evaluate(async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}});
      return {v:r.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,nodes:v.nodes.slice(0,6).map(n=>({t:n.target.join(' '),s:n.failureSummary?.slice(0,300),h:n.html.slice(0,200)}))})), inc:r.incomplete.filter(v=>v.id==='color-contrast').map(v=>v.nodes.length)}});
    // headings, landmarks, lang
    const meta=await page.evaluate(()=>({lang:document.documentElement.lang,title:document.title,
      h:[...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(e=>e.offsetParent||getComputedStyle(e).position==='fixed').map(e=>e.tagName[1]+':'+e.textContent.trim().replace(/\s+/g,' ').slice(0,50)),
      land:[...document.querySelectorAll('header,nav,main,footer,aside,[role=banner],[role=navigation],[role=main],[role=contentinfo],[role=region],section[aria-label],section[aria-labelledby]')].map(e=>e.tagName.toLowerCase()+(e.getAttribute('role')?'[role='+e.getAttribute('role')+']':'')+(e.getAttribute('aria-label')?'['+e.getAttribute('aria-label')+']':'')),
      overflow:document.documentElement.scrollWidth-innerWidth}));
    out.push({w,p,status:r.status(),...res,...meta});
    console.log(w,p,r.status(),res.v.map(v=>v.id+'('+v.nodes.length+')').join(' '));
  }
  await ctx.close();
}
writeFileSync(ROOT+'/docs/product-review/a11y/axe-results.json',JSON.stringify(out,null,1));
await b.close();
