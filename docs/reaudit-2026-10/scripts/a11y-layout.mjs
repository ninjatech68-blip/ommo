// Reflow (320 / 720 CSS px), text spacing (WCAG 1.4.12), target size (2.5.8, own measurement),
// headings outline and landmarks, across every public page plus admin and partner pages.
//   node docs/audit-2026-10/scripts/a11y-layout.mjs
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:4247';
const ST = 'docs/reaudit-2026-10/scripts/.state';
const sitemap = readFileSync('.out-reaudit-a11y/sitemap.xml', 'utf8');
const pub = [...sitemap.matchAll(/<loc>https:\/\/oco\.indegene\.com([^<]*)<\/loc>/g)].map((m) => m[1]);
for (const extra of ['/partner-access/', '/cookies/', '/nope-404/']) pub.push(extra);
const admin = ['/admin', '/admin/cases', '/admin/cases/pain-relief-portfolio-market-share', '/admin/featured', '/admin/content', '/admin/content/services/campaign-operations',
  '/admin/leads', '/admin/leads/2a76de132c7a85d3', '/admin/partners', '/admin/partners/1', '/admin/partner-resources', '/admin/partner-resources/1', '/admin/partner-access-log', '/admin/publish', '/admin/settings', '/admin/audit', '/admin/account', '/admin/account/mfa', '/admin/cases/new', '/admin/content/site', '/admin/partners/new', '/admin/partner-resources/new', '/admin/leads/requests'];
const SPACING = '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important} p{margin-bottom:2em!important}';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const consent = () => { try { localStorage.setItem('oco-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: new Date().toISOString() })); } catch (e) {} };
const out = { reflow: [], spacing: [], targets: [], structure: [] };

const overflowProbe = () => {
  const vw = document.documentElement.clientWidth;
  const sw = document.documentElement.scrollWidth;
  const offenders = [];
  if (sw > vw + 1) {
    for (const e of document.querySelectorAll('body *')) {
      const r = e.getBoundingClientRect();
      if (r.right <= vw + 1 || r.width === 0) continue;
      let p = e.parentElement, scrolled = false;
      while (p && p !== document.body) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') { scrolled = true; break; } p = p.parentElement; }
      if (scrolled) continue;
      offenders.push(`${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} right=${Math.round(r.right)}`);
      if (offenders.length > 6) break;
    }
  }
  // Fixed / sticky chrome height at this viewport
  let chrome = 0;
  for (const e of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(e); if (cs.position !== 'fixed' && cs.position !== 'sticky') continue;
    const r = e.getBoundingClientRect(); if (!r.height || cs.visibility === 'hidden' || cs.display === 'none' || r.bottom <= 0 || r.top >= innerHeight) continue;
    if (r.width < innerWidth * 0.6) continue;
    chrome += Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
  }
  return { vw, sw, offenders, chromePx: Math.round(chrome), vh: innerHeight };
};
const clipProbe = () => {
  const res = [];
  for (const e of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility !== 'visible') continue;
    if (!(e.innerText || '').trim()) continue;
    const oy = cs.overflowY, ox = cs.overflowX;
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    if (e.closest('[hidden],.sr-only,.visually-hidden,.skip')) continue;
    if (/^(hidden|clip)$/.test(oy) && e.scrollHeight > e.clientHeight + 2) res.push(`${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} y+${e.scrollHeight - e.clientHeight} "${e.innerText.trim().slice(0, 30)}"`);
    else if (/^(hidden|clip)$/.test(ox) && e.scrollWidth > e.clientWidth + 2) res.push(`${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} x+${e.scrollWidth - e.clientWidth} "${e.innerText.trim().slice(0, 30)}"`);
  }
  return res;
};
const targetProbe = () => {
  const sel = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [tabindex="0"]';
  const els = [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility === 'visible' && !e.closest('[hidden],[inert]') && !e.classList.contains('skip'); });
  const rects = els.map((e) => e.getBoundingClientRect());
  const small = [];
  els.forEach((e, i) => {
    const r = rects[i];
    if (r.width >= 24 && r.height >= 24) return;
    const cs = getComputedStyle(e);
    // Inline exception: an inline link inside a run of text.
    if (cs.display === 'inline' && e.parentElement && (e.parentElement.innerText || '').trim().length > (e.innerText || '').trim().length + 3) return;
    if (e.type === 'checkbox' || e.type === 'radio') { const l = e.closest('label') || (e.id && document.querySelector(`label[for="${e.id}"]`)); if (l) { const lr = l.getBoundingClientRect(); if (lr.width >= 24 && lr.height >= 24) return; } }
    // Spacing exception: a 24px circle on the target's centre must not touch another target or its circle.
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const clash = rects.some((q, j) => {
      if (j === i || els[j].contains(e) || e.contains(els[j])) return false;
      const qx = q.left + q.width / 2, qy = q.top + q.height / 2;
      const qsmall = q.width < 24 || q.height < 24;
      if (qsmall) return Math.hypot(cx - qx, cy - qy) < 24;
      const dx = Math.max(q.left - cx, 0, cx - q.right), dy = Math.max(q.top - cy, 0, cy - q.bottom);
      return Math.hypot(dx, dy) < 12;
    });
    if (clash) small.push(`${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} ${Math.round(r.width)}x${Math.round(r.height)} "${(e.innerText || e.getAttribute('aria-label') || e.value || '').trim().slice(0, 30)}"`);
  });
  return small;
};
const structProbe = () => {
  const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter((h) => !h.closest('[hidden]') && getComputedStyle(h).display !== 'none');
  const levels = hs.map((h) => +h.tagName[1]);
  const skips = []; for (let i = 1; i < levels.length; i++) if (levels[i] > levels[i - 1] + 1) skips.push(`h${levels[i - 1]}->h${levels[i]} "${hs[i].textContent.trim().slice(0, 40)}"`);
  const lm = { header: document.querySelectorAll('header, [role=banner]').length, main: document.querySelectorAll('main, [role=main]').length, footer: document.querySelectorAll('body > footer, [role=contentinfo]').length,
    navs: [...document.querySelectorAll('nav, [role=navigation]')].map((n) => n.getAttribute('aria-label') || (n.getAttribute('aria-labelledby') && document.getElementById(n.getAttribute('aria-labelledby'))?.textContent.trim()) || '(unnamed)') };
  return { title: document.title, lang: document.documentElement.lang, h1: levels.filter((l) => l === 1).length, firstH1: (hs.find((h) => h.tagName === 'H1') || {}).textContent?.trim().slice(0, 60), skips, lm, headings: hs.length };
};

async function run(paths, storage, surface) {
  // Reflow at 320 x 256 (1280 x 1024 at 400%) and 720 x 450 (1440 x 900 at 200%).
  for (const vp of [{ width: 320, height: 256 }, { width: 720, height: 450 }]) {
    const ctx = await browser.newContext({ viewport: vp, storageState: storage, bypassCSP: true });
    await ctx.addInitScript(consent);
    const page = await ctx.newPage();
    for (const p of paths) { await page.goto(BASE + p, { waitUntil: 'load' }); await page.waitForTimeout(250); const r = await page.evaluate(overflowProbe); out.reflow.push({ surface, p, vp: vp.width, ...r }); if (r.sw > r.vw + 1 || r.chromePx > r.vh * 0.5) console.log('REFLOW', surface, vp.width, p, JSON.stringify(r)); }
    await ctx.close();
  }
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const ctx = await browser.newContext({ viewport: vp, storageState: storage, bypassCSP: true });
    await ctx.addInitScript(consent);
    const page = await ctx.newPage();
    for (const p of paths) {
      await page.goto(BASE + p, { waitUntil: 'load' }); await page.waitForTimeout(250);
      const base = await page.evaluate(clipProbe);
      const baseOv = await page.evaluate(overflowProbe);
      const t = await page.evaluate(targetProbe);
      if (vp.width === 1440) out.structure.push({ surface, p, ...(await page.evaluate(structProbe)) });
      await page.addStyleTag({ content: SPACING }); await page.waitForTimeout(150);
      const after = await page.evaluate(clipProbe);
      const ov = await page.evaluate(overflowProbe);
      const added = after.filter((x) => !base.some((b) => b.split(' ')[0] === x.split(' ')[0] && b.split('"')[1] === x.split('"')[1]));
      out.spacing.push({ surface, p, vp: vp.width, added, overflow: ov.sw > ov.vw + 1 && !(baseOv.sw > baseOv.vw + 1) ? ov.offenders : [] });
      out.targets.push({ surface, p, vp: vp.width, small: t });
      if (added.length || (ov.sw > ov.vw + 1)) console.log('SPACING', surface, vp.width, p, added.slice(0, 5).join(' | '), ov.sw > ov.vw + 1 ? 'OVERFLOW ' + ov.offenders.join(',') : '');
      if (t.length) console.log('TARGET', surface, vp.width, p, t.slice(0, 6).join(' | '));
    }
    await ctx.close();
  }
}
await run(pub, undefined, 'public');
await run(['/admin/login'], undefined, 'anon');
await run(admin, `${ST}/admin.json`, 'admin');
await run(['/partner/', '/partner/password'], `${ST}/partner.json`, 'partner'); await run(['/partner/login'], undefined, 'anon2');
for (const s of out.structure) if (s.h1 !== 1 || s.skips.length || s.lm.main !== 1 || !s.lang) console.log('STRUCT', s.surface, s.p, 'h1=' + s.h1, s.skips.join('; '), 'main=' + s.lm.main, 'lang=' + s.lang);
const navNames = new Set(out.structure.filter((s) => s.surface === 'public').map((s) => s.lm.navs.join(',')));
console.log('nav label sets (public):', [...navNames]);
console.log('titles unique:', new Set(out.structure.filter((s) => s.surface === 'public').map((s) => s.title)).size, 'of', out.structure.filter((s) => s.surface === 'public').length);
writeFileSync(`${ST}/layout.json`, JSON.stringify(out, null, 1));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
