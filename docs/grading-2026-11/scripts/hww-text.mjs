// Grading 2026-11: which How we work diagram labels are hidden on screen, in print and in forced colors. Read-only.
import { chromium } from 'playwright-core';
const BASE = process.argv[2] || 'http://127.0.0.1:4190';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await (await b.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
await p.goto(BASE + '/how-we-work/', { waitUntil: 'load' });
const q = () => p.evaluate(() => [...document.querySelectorAll('main svg text')].map(t => { const cs = getComputedStyle(t); const hid = cs.opacity === '0' || cs.visibility === 'hidden' || cs.fill === 'none' || cs.fill === 'transparent' || cs.display === 'none'; let a = t, anc = ''; while ((a = a.parentElement) && a.tagName !== 'svg') { const s = getComputedStyle(a); if (s.opacity === '0' || s.display === 'none' || s.visibility === 'hidden') { anc = a.getAttribute('class') || a.tagName; break; } } return { t: t.textContent.trim().slice(0, 30), hid, anc, cls: t.getAttribute('class') }; }).filter(x => x.hid || x.anc));
console.log('screen-top', JSON.stringify(await q()).slice(0, 900));
await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } });
await p.waitForTimeout(800);
console.log('screen-scrolled', JSON.stringify(await q()).slice(0, 900));
await p.emulateMedia({ media: 'print' }); await p.waitForTimeout(300);
console.log('print', JSON.stringify(await q()).slice(0, 900));
await Promise.race([b.close(), new Promise(r => setTimeout(r, 4000))]); process.exit(0);
