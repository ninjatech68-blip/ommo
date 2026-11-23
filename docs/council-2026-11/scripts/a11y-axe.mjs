// axe-core sweep of every public sitemap URL on :4190 at 1440 and 390.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:4190';
const AXE = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
import http from 'node:http';
const sm = await new Promise((res, rej) => http.get(BASE + '/sitemap.xml', (r) => { let d = ''; r.on('data', (c) => d += c); r.on('end', () => res(d)); }).on('error', rej));
const pub = [...sm.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]);
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const paths = only || pub;
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--explicitly-allowed-ports=4190'] });
const results = [];
for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  const ctx = await browser.newContext({ viewport: vp, bypassCSP: true });
  const page = await ctx.newPage();
  for (const p of paths) {
    const resp = await page.goto(BASE + p, { waitUntil: 'load', timeout: 30000 });
    // scroll through so draw-on figures settle
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } window.scrollTo(0, 0); });
    await page.waitForTimeout(1200);
    await page.addScriptTag({ content: AXE });
    const r = await page.evaluate(async () => {
      const res = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }, resultTypes: ['violations', 'incomplete'] });
      const slim = (a) => a.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, nodes: v.nodes.slice(0, 6).map((n) => ({ t: n.target.join(' '), s: (n.failureSummary || '').slice(0, 300), h: n.html.slice(0, 200) })) }));
      return { violations: slim(res.violations), incomplete: slim(res.incomplete) };
    });
    results.push({ path: p, vp: vp.width, status: resp && resp.status(), ...r });
    console.log(vp.width, p, resp && resp.status(), 'V:', r.violations.map((v) => `${v.id}(${v.n})`).join(' ') || '-', '| I:', r.incomplete.map((v) => `${v.id}(${v.n})`).join(' ') || '-');
  }
  await ctx.close();
}
mkdirSync('docs/council-2026-11/scripts/out', { recursive: true });
writeFileSync('docs/council-2026-11/scripts/out/axe-results.json', JSON.stringify(results, null, 1));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
