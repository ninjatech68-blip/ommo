import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const AXE = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const [path, w] of [['/', 1440], ['/what-we-do/', 1440], ['/what-we-do/campaign-operations/', 1440]]) {
  const p = await (await b.newContext({ viewport: { width: w, height: 900 } })).newPage();
  await p.goto('http://127.0.0.1:4173' + path, { waitUntil: 'networkidle' });
  await p.evaluate(AXE);
  const r = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['color-contrast'] })).violations.flatMap((v) => v.nodes.map((n) => `${n.target.join(' ')} :: ${n.any[0]?.message.slice(0, 110)}`)));
  console.log(path, w, '\n  ' + r.slice(0, 6).join('\n  '));
}
await b.close();
