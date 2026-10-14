import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await p.goto('http://127.0.0.1:4173/?lens=focus', { waitUntil: 'networkidle' });
await p.waitForTimeout(4500);
console.log(await p.evaluate(() => [...document.querySelectorAll('.lens__lab')].slice(0, 6).map((e) => `${e.className} | ${e.style.transform} | ${getComputedStyle(e).opacity} | ${e.textContent}`).join('\n')));
await b.close();
