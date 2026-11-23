import { chromium } from 'playwright-core';
const [,,url,sel,name,w='1440'] = process.argv;
const b = await chromium.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await (await b.newContext({ viewport:{width:+w,height:900}, deviceScaleFactor:1.5, reducedMotion:'reduce' })).newPage();
await p.goto('http://127.0.0.1:4190/'+url,{waitUntil:'networkidle',timeout:30000});
const rj = p.getByRole('button',{name:'Reject'}); if (await rj.count()) await rj.first().click().catch(()=>{});
const el = p.locator(sel).first(); await el.scrollIntoViewIfNeeded();
await el.screenshot({ path:`docs/council-2026-11/shots-creative-director/zoom-${name}.png` });
await b.close();
