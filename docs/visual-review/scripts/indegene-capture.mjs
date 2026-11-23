import { chromium } from 'playwright-core';
import fs from 'node:fs';
const OUT = '../indegene';
const [,, slug, url] = process.argv;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const UAM = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
async function clearCookies(p){
  for (const sel of ['#onetrust-accept-btn-handler','button:has-text("Accept All")','button:has-text("Accept all")','button:has-text("Accept")','button:has-text("I Accept")','button:has-text("Got it")']) {
    try { const el = p.locator(sel).first(); if (await el.isVisible({timeout:500})) { await el.click(); await p.waitForTimeout(800); return sel; } } catch {}
  }
  return null;
}
async function scrollThrough(p){
  let h = await p.evaluate(()=>document.body.scrollHeight), y=0;
  while (y < h) { y += 500; await p.evaluate(v=>window.scrollTo(0,v), y); await p.waitForTimeout(350); h = await p.evaluate(()=>document.body.scrollHeight); if (y>30000) break; }
  await p.waitForTimeout(1000); await p.evaluate(()=>window.scrollTo(0,0)); await p.waitForTimeout(1200);
}
const report = { slug, url };
for (const [tag, vp, ua, mobile] of [['d',{width:1440,height:900},UA,false],['m',{width:390,height:844},UAM,true]]) {
  const ctx = await b.newContext({ viewport: vp, userAgent: ua, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const r = await p.goto(url, { waitUntil:'domcontentloaded', timeout:90000 });
  report[tag+'_status'] = r.status();
  await p.waitForTimeout(3500);
  report[tag+'_cookie'] = await clearCookies(p);
  await scrollThrough(p);
  await clearCookies(p);
  // hero viewport
  await p.screenshot({ path: `${OUT}/${slug}-${tag}-hero.png` });
  await p.screenshot({ path: `${OUT}/${slug}-${tag}-full.png`, fullPage: true });
  if (tag === 'd') {
    // section crops
    const secs = await p.evaluate(() => {
      const cand = [...document.querySelectorAll('main section, main > div > div, section, footer')];
      const out=[]; const seen=[];
      for (const el of cand) { const r = el.getBoundingClientRect(); const top = r.top + scrollY;
        if (r.height < 250 || r.width < 1000) continue;
        if (seen.some(s => Math.abs(s - top) < 120)) continue; seen.push(top);
        out.push({ top: Math.round(top), h: Math.round(Math.min(r.height, 1600)) }); }
      return out.sort((a,b)=>a.top-b.top).slice(0,14);
    });
    report.sections = secs;
    let i = 0;
    for (const s of secs) { i++;
      try { await p.screenshot({ path: `${OUT}/${slug}-d-s${String(i).padStart(2,'0')}.png`, fullPage: true, clip: { x:0, y:s.top, width:1440, height:s.h } }); } catch(e) {}
    }
    report.design = await p.evaluate(() => {
      const cs = el => el ? getComputedStyle(el) : null;
      const pick = sel => { const el = document.querySelector(sel); const s = cs(el); return s ? { sel, text:(el.innerText||'').slice(0,80), font:s.fontFamily, size:s.fontSize, weight:s.fontWeight, lh:s.lineHeight, color:s.color, ls:s.letterSpacing, tt:s.textTransform } : null; };
      const type = ['h1','h2','h3','h4','p','a.btn, button, [class*=btn]','nav a','[class*=eyebrow],[class*=tag],[class*=label]'].map(pick);
      const colors = {}, bgs = {}, grads = new Set(), radii = {}, shadows = {};
      for (const el of document.querySelectorAll('body *')) { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); if (r.width===0) continue;
        colors[s.color]=(colors[s.color]||0)+1;
        if (s.backgroundColor !== 'rgba(0, 0, 0, 0)') bgs[s.backgroundColor]=(bgs[s.backgroundColor]||0)+Math.round(r.width*r.height/1000);
        if (s.backgroundImage && s.backgroundImage !== 'none') grads.add(s.backgroundImage.slice(0,220));
        if (s.borderRadius !== '0px') radii[s.borderRadius]=(radii[s.borderRadius]||0)+1;
        if (s.boxShadow !== 'none') shadows[s.boxShadow]=(shadows[s.boxShadow]||0)+1;
      }
      const top = (o,n)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,n);
      const imgs = [...document.images].filter(i=>i.getBoundingClientRect().width>60).map(i=>({src:i.currentSrc.split('?')[0].split('/').slice(-1)[0], w:Math.round(i.getBoundingClientRect().width), h:Math.round(i.getBoundingClientRect().height), alt:i.alt.slice(0,60), fit:getComputedStyle(i).objectFit, radius:getComputedStyle(i).borderRadius}));
      const videos = [...document.querySelectorAll('video, iframe')].map(v=>({tag:v.tagName, src:(v.currentSrc||v.src||v.querySelector?.('source')?.src||'').split('?')[0].slice(-90), autoplay:v.autoplay, loop:v.loop, muted:v.muted, w:Math.round(v.getBoundingClientRect().width)}));
      const svgs = [...document.querySelectorAll('svg')].filter(s=>s.getBoundingClientRect().width>12).map(s=>{const r=s.getBoundingClientRect(); const pth=s.querySelector('path'); const ps=pth?getComputedStyle(pth):null; return `${Math.round(r.width)}x${Math.round(r.height)} fill=${ps?.fill} stroke=${ps?.stroke} sw=${ps?.strokeWidth}`;});
      const svgSummary = {}; svgs.forEach(s=>svgSummary[s]=(svgSummary[s]||0)+1);
      const anim = { lottie: document.querySelectorAll('lottie-player, [class*=lottie], dotlottie-player').length, canvas: document.querySelectorAll('canvas').length, aos: document.querySelectorAll('[data-aos]').length, swiper: document.querySelectorAll('.swiper, [class*=slick], [class*=carousel], [class*=marquee]').length, scripts: [...document.scripts].map(s=>s.src.split('/').slice(-1)[0]).filter(Boolean).filter(s=>/gsap|scroll|lottie|swiper|slick|aos|anim|three|lenis|framer/i.test(s)) };
      const fonts = [...new Set([...document.fonts].map(f=>f.family+' '+f.weight))];
      return { type, colors: top(colors,14), bgs: top(bgs,14), grads:[...grads].slice(0,30), radii: top(radii,10), shadows: top(shadows,6), imgs: imgs.slice(0,60), videos, svgSummary: top(svgSummary,25), anim, fonts, height: document.body.scrollHeight };
    });
  } else {
    report.m_height = await p.evaluate(()=>document.body.scrollHeight);
  }
  await ctx.close();
}
fs.writeFileSync(`${OUT}/${slug}-data.json`, JSON.stringify(report, null, 1));
console.log(slug, report.d_status, report.m_status, 'cookie', report.d_cookie, 'sections', report.sections?.length, 'h', report.design?.height);
await b.close();
