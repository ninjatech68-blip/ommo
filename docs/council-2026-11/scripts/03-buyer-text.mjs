import { chromium } from 'playwright-core';
import fs from 'node:fs';
const base = process.argv[2] || 'http://127.0.0.1:4190';
const out = process.argv[3];
fs.mkdirSync(out, { recursive: true });
const b0 = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' }); const p0 = await b0.newPage(); const r0 = await p0.request.get(base + '/sitemap.xml'); const xml = await r0.text(); await b0.close();
const paths = [...xml.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map(m => m[1]);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const path of paths) {
  await p.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 20000 });
  const d = await p.evaluate(() => {
    const charts = [...document.querySelectorAll('[role=img][aria-label], svg title')].map(e => (e.getAttribute('aria-label') || e.textContent).trim());
    const caps = [...document.querySelectorAll('figcaption')].map(e => e.innerText.trim());
    return { text: document.body.innerText, charts, caps, title: document.title };
  });
  const name = (path.replace(/\//g, '_') || '_') ;
  fs.writeFileSync(`${out}/${name}.txt`, `TITLE: ${d.title}\n\n${d.text}\n\n=== CHARTS ===\n${d.charts.join('\n')}\n\n=== CAPTIONS ===\n${d.caps.join('\n---\n')}\n`);
}
await b.close();
console.log(paths.length);
