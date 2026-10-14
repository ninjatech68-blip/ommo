import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const page = await (await b.newContext({ viewport: { width: 320, height: 640 } })).newPage();
await page.goto('http://127.0.0.1:4173/privacy/');
console.log(JSON.stringify(await page.evaluate(() => { const o=[]; const w=document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())){ const r=document.createRange(); r.selectNodeContents(n); const b=r.getBoundingClientRect(); if(b.right>322) o.push(Math.round(b.right)+' '+n.textContent.trim().slice(0,80)+' in '+n.parentElement.tagName+'.'+n.parentElement.className);} return {sw:document.documentElement.scrollWidth,o:o.slice(0,5)}; })));
await b.close();
