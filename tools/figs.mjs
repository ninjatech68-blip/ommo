// Capture each blueprint figure: node tools/figs.mjs
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
const OUT = 'qa-artifacts/figs'; mkdirSync(OUT, { recursive: true });
const list = [
  ['/what-we-do/content-mlr-operations/', '#how .bp', 'mlr'], ['/what-we-do/campaign-operations/', '#how .bp', 'activation'],
  ['/what-we-do/platform-integration-automation/', '#how .bp', 'system'], ['/what-we-do/measurement-analytics/', '#how .bp', 'measure'],
  ['/what-we-do/field-virtual-engagement/', '#how .bp', 'field'], ['/ai/', '#cortex .bp', 'ai-layers'], ['/eventops/', '#lifecycle .bp', 'events'],
  ['/what-we-do/campaign-operations/', '.bp--schematic', 'schematic'], ['/what-we-do/campaign-operations/', '.bp--locator', 'locator'],
  ['/how-we-work/', '#workflow', 'how-workflow'],
];
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: false, version: '2026-10-v1' })); } catch (e) {} });
const p = await ctx.newPage();
for (const [path, sel, name] of list) {
  await p.goto('http://127.0.0.1:4173' + path, { waitUntil: 'networkidle' });
  const el = p.locator(sel).first();
  await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(1800);
  await el.screenshot({ path: `${OUT}/${name}.png` });
}
await b.close(); console.log('done');
