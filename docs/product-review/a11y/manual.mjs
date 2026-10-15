import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const ROOT='C:/Users/Piyush.Sharma/Projects/oco-future-site';
const BASE='http://127.0.0.1:4173';
const sm=readFileSync(ROOT+'/dist/sitemap.xml','utf8');
const paths=[...new Set([...sm.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map(m=>m[1]).concat(['/thanks/','/no-such-page-404/']))];
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const R={};
const lum=String.raw`var __x=1;function L(c){const mm=String(c).match(/[\d.]+/g);if(!mm)return NaN;const m=mm.map(Number);const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2])}
function CR(a,b){const x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
function bgOf(el){while(el){const s=getComputedStyle(el);const bg=s.backgroundColor;if(bg&&!/rgba\(.*, 0\)$/.test(bg)&&bg!=='transparent'){return bg}
 if(s.backgroundImage&&s.backgroundImage!=='none'&&!s.backgroundClip.includes('text')){const m=s.backgroundImage.match(/#[0-9a-f]{6}|rgba?\([^)]*\)/i);if(m)return m[0]}el=el.parentElement}return 'rgb(255,255,255)'}
function hex(h){if(h.startsWith('#')){return 'rgb('+[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(',')+')'}return h}`;

// ---------- per-page sweeps at 1440: gradient text, target size, link text, focus visibility
const ctx=await b.newContext({viewport:{width:1440,height:900}});
await ctx.addInitScript(()=>{localStorage.setItem('ommo-consent',JSON.stringify({analytics:'denied',version:'2026-10-v1',at:'t'}))});
const page=await ctx.newPage();
R.grad=[];R.targets=[];R.links=[];R.focus=[];
for(const p of paths){
  await page.goto(BASE+p,{waitUntil:'load'});
  const res=await page.evaluate(lum+String.raw`;(()=>{
   const out={grad:[],targets:[],links:[]};
   for(const el of document.querySelectorAll('*')){const s=getComputedStyle(el);if(!s.backgroundClip.includes('text')||!el.offsetParent)continue;
     const stops=(s.backgroundImage.match(/rgba?\([^)]*\)|#[0-9a-f]{6}/gi)||[]).map(hex);const bg=bgOf(el.parentElement);
     const col=s.color; const transparent=/rgba\(0, 0, 0, 0\)/.test(col);
     const ratios=transparent?stops.map(st=>CR(st,bg).toFixed(2)):[CR(col,bg).toFixed(2)];
     out.grad.push({cls:el.className,txt:el.textContent.trim().slice(0,40),fs:s.fontSize,fw:s.fontWeight,bg,stops,transparent,ratios});}
   for(const el of document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex="-1"])')){
     const r=el.getBoundingClientRect(); if(!r.width||!el.checkVisibility||!el.checkVisibility())continue;
     let tgt=el; if(el.matches('input[type=radio],input[type=checkbox]')&&el.closest('label')) {tgt=el.closest('label')}
     const rr=tgt.getBoundingClientRect();
     if(rr.width<24||rr.height<24){
       const inline=getComputedStyle(el).display==='inline'&&el.parentElement&&/^(P|LI|SPAN|TD|DD|STRONG)$/.test(el.parentElement.tagName)&&el.parentElement.textContent.trim().length>el.textContent.trim().length+5;
       out.targets.push({tag:el.tagName,cls:(el.className&&el.className.baseVal===undefined?el.className:'')+'',txt:(el.textContent||el.getAttribute('aria-label')||'').trim().slice(0,40),w:Math.round(rr.width),h:Math.round(rr.height),inline});
     }}
   const vague=/^(read more|learn more|more|click here|here|details|view|see more|explore)$/i;
   const byText={};
   for(const a of document.querySelectorAll('main a[href]')){ if(!a.checkVisibility())continue; const t=(a.getAttribute('aria-label')||a.textContent).trim().replace(/\s+/g,' ');
     if(vague.test(t)||t.length<3) out.links.push({kind:'vague',t,href:a.getAttribute('href')});
     (byText[t]=byText[t]||new Set()).add(a.getAttribute('href').split('#')[0]);}
   for(const [t,s] of Object.entries(byText)) if(s.size>1) out.links.push({kind:'same-text-diff-href',t,hrefs:[...s].slice(0,4)});
   for(const a of document.querySelectorAll('a[target=_blank]')){ if(!/new tab|new window/i.test(a.textContent+a.getAttribute('aria-label'))) out.links.push({kind:'newtab-unannounced',t:a.textContent.trim(),href:a.href});}
   return out;})()`);
  res.grad.forEach(g=>R.grad.push({p,...g}));res.targets.forEach(t=>R.targets.push({p,...t}));res.links.forEach(l=>R.links.push({p,...l}));
}
// ---------- focus visibility: tab through first 60 stops on key pages
for(const p of ['/','/how-we-work/','/contact/','/rfp/','/case-studies/','/what-we-do/campaign-operations/','/who-we-serve/pharmaceuticals/','/trust/']){
  await page.goto(BASE+p,{waitUntil:'load'});
  await page.evaluate(()=>{document.activeElement&&document.activeElement.blur();window.scrollTo(0,0)});
  for(let i=0;i<70;i++){
    await page.keyboard.press('Tab');
    const f=await page.evaluate(lum+String.raw`;(()=>{const el=document.activeElement;if(!el||el===document.body)return null;const s=getComputedStyle(el);
      const r=el.getBoundingClientRect();
      // obscured check: is centre covered by a fixed/sticky element?
      const cx=r.left+r.width/2, cy=r.top+Math.min(r.height/2,10); let top=document.elementFromPoint(Math.max(0,Math.min(innerWidth-1,cx)),Math.max(0,Math.min(innerHeight-1,cy)));
      const covered = top && !el.contains(top) && !top.contains(el) && (top.closest('.hdr,.consent,.sticky-cta,.review-bar,.jump')||null);
      let ind=s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0?('outline '+s.outlineWidth+' '+s.outlineColor):(s.boxShadow!=='none'?'shadow '+s.boxShadow:'');
      if(!ind){const card=el.closest('.card');if(card&&getComputedStyle(card).outlineStyle!=='none')ind='card outline'; const ch=el.closest('.choice');if(ch&&getComputedStyle(ch).outlineStyle!=='none')ind='choice outline'}
      let oc=null; if(ind.startsWith('outline')){oc=CR(s.outlineColor,bgOf(el.parentElement)).toFixed(2)}
      return {tag:el.tagName,id:el.id,cls:(typeof el.className==='string'?el.className:'').slice(0,40),txt:(el.getAttribute('aria-label')||el.textContent||'').trim().replace(/\s+/g,' ').slice(0,40),ind,oc,covered:covered?covered.className.slice(0,30):'',y:Math.round(r.top),offscreen:r.bottom<0||r.top>innerHeight}})()`);
    if(!f)continue; R.focus.push({p,i,...f});
  }
}
await ctx.close();
writeFileSync(ROOT+'/docs/product-review/a11y/manual-results.json',JSON.stringify(R,null,1));
await b.close();
