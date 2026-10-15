// axe-core sweep across public site, admin and partner portal at 1440 and 390 wide.
//   node docs/audit-2026-10/scripts/a11y-axe.mjs   (needs the throwaway server on BASE and a11y-setup.mjs run first)
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:4247';
const ST = 'docs/reaudit-2026-10/scripts/.state';
const AXE = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const sitemap = readFileSync('.out-reaudit-a11y/sitemap.xml', 'utf8');
const pub = [...sitemap.matchAll(/<loc>https:\/\/oco\.indegene\.com([^<]*)<\/loc>/g)].map((m) => m[1]);
for (const extra of ['/contact/', '/rfp/', '/partner-access/', '/cookies/', '/this-page-does-not-exist/']) if (!pub.includes(extra)) pub.push(extra);
const leadId = process.env.LEAD_ID || '';
const admin = ['/admin', '/admin/cases', '/admin/cases/pain-relief-portfolio-market-share', '/admin/cases/new', '/admin/featured', '/admin/content',
  '/admin/content/services/campaign-operations', '/admin/content/site', '/admin/leads', ...(leadId ? [`/admin/leads/${leadId}`] : []), '/admin/partners', '/admin/partners/new',
  '/admin/partners/1', '/admin/partner-resources', '/admin/partner-resources/new', '/admin/partner-resources/1', '/admin/partner-access-log', '/admin/publish',
  '/admin/settings', '/admin/audit', '/admin/account', '/admin/account/mfa', '/admin/leads/requests', '/admin/leads/requests/new'];
const anon = ['/admin/login', '/partner/login'];
const partner = ['/partner/'];
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const results = [];
async function scan(ctxOpts, paths, surface) {
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const ctx = await browser.newContext({ ...ctxOpts, viewport: vp, deviceScaleFactor: 1, bypassCSP: true });
    const page = await ctx.newPage();
    for (const p of paths) {
      const resp = await page.goto(BASE + p, { waitUntil: 'load' });
      await page.waitForTimeout(400);
      await page.addScriptTag({ content: AXE });
      const r = await page.evaluate(async () => {
        const res = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }, resultTypes: ['violations', 'incomplete'] });
        const slim = (a) => a.map((v) => ({ id: v.id, impact: v.impact, tags: v.tags.filter((t) => /^wcag|best/.test(t)), n: v.nodes.length, nodes: v.nodes.slice(0, 6).map((n) => ({ t: n.target.join(' '), s: (n.failureSummary || '').slice(0, 300), h: n.html.slice(0, 160) })) }));
        return { violations: slim(res.violations), incomplete: slim(res.incomplete) };
      });
      results.push({ surface, path: p, vp: vp.width, status: resp && resp.status(), url: page.url(), ...r });
      console.log(surface, vp.width, p, resp && resp.status(), 'violations:', r.violations.map((v) => `${v.id}(${v.n})`).join(' ') || '-');
    }
    await ctx.close();
  }
}
if(!process.env.ONLY) await scan({}, pub, 'public');
if(!process.env.ONLY) await scan({}, anon, 'anon');
await scan({ storageState: `${ST}/admin.json` }, admin, 'admin');
if(!process.env.ONLY) await scan({ storageState: `${ST}/partner.json` }, partner, 'partner');
writeFileSync('docs/reaudit-2026-10/scripts/.state/axe-results'+(process.env.ONLY||'')+'.json', JSON.stringify(results, null, 1));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
