// Re-audit 1.4.11 / 2.4.7: keyboard-focus each control, read the outline / border / box-shadow colours after
// transitions and compute contrast of the indicator against the adjacent ground (WCAG relative luminance).
import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:4247'; const ST = 'docs/reaudit-2026-10/scripts/.state';
const targets = [
  ['public', '/contact/', ['#expert-fullName', '#expert-role', '#expert-message', '#expert-privacy', '#expert-topic-0', 'form button[type=submit]']],
  ['public', '/case-studies/', ['.filter select', 'a.btn']],
  ['public', '/partner-access/', ['#pa-username', '#pa-password']],
  ['public', '/', ['.skip', 'header a', 'main a.btn']],
  ['anon', '/admin/login', ['#email', 'button[type=submit]']],
  ['anon', '/partner/login', ['input[name=username], #username', 'button[type=submit]']],
  ['admin', '/admin/cases/pain-relief-portfolio-market-share', ['input[type=text]', 'select', 'textarea', 'input[type=checkbox]', '.sticky-save button']],
  ['admin', '/admin/leads', ['a.mono', '.table-wrap']],
  ['partner', '/partner/', ['a', 'button']],
];
const lum = (c) => { const m = c.match(/[\d.]+/g); if (!m) return null; const [r, g, b] = m.slice(0, 3).map((v) => { v = +v / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const cr = (a, b) => { const x = lum(a), y = lum(b); if (x == null || y == null) return null; return +(((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05))).toFixed(2); };
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
for (const [surface, path, sels] of targets) {
  const c = await b.newContext({ storageState: surface === 'admin' ? `${ST}/admin.json` : surface === 'partner' ? `${ST}/partner.json` : undefined, viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await c.addInitScript(() => { try { localStorage.setItem('oco-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: new Date().toISOString() })); } catch {} });
  const p = await c.newPage(); await p.goto(BASE + path); await p.waitForTimeout(400);
  for (const sel of sels) {
    const loc = p.locator(sel).first(); if (!(await loc.count())) { console.log(surface, path, sel, 'not found'); continue; }
    // Keyboard focus: focus the previous focusable then Tab, so :focus-visible applies.
    await loc.evaluate((e) => { e.setAttribute('data-kbt', '1'); });
    await p.evaluate(() => { const all = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[tabindex]')].filter((e) => e.tabIndex >= 0 && e.getClientRects().length); const t = document.querySelector('[data-kbt]'); const i = all.indexOf(t); (all[i - 1] || document.body).focus(); });
    await p.keyboard.press('Tab'); await p.waitForTimeout(450);
    const r = await p.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); let g = e.parentElement, bg = 'rgb(255, 255, 255)'; while (g) { const c = getComputedStyle(g).backgroundColor; if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') { bg = c; break; } g = g.parentElement; }
      return { ok: e.hasAttribute('data-kbt'), tag: e.tagName + (e.type ? '[' + e.type + ']' : ''), fv: e.matches(':focus-visible'), outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor} off ${cs.outlineOffset}`, oc: cs.outlineColor, ow: cs.outlineWidth, os: cs.outlineStyle, border: cs.borderTopColor, shadow: cs.boxShadow, bg, ownBg: cs.backgroundColor }; });
    await loc.evaluate((e) => e.removeAttribute('data-kbt'));
    console.log(surface, path, sel, r.ok ? '' : '(focus elsewhere)', r.tag, 'fv=' + r.fv, '| outline', r.outline, '-> vs ground', r.os !== 'none' ? cr(r.oc, r.bg) : '-', '| border', r.border, cr(r.border, r.bg), '| shadow', r.shadow.slice(0, 60), '| ground', r.bg);
  }
  await c.close();
}
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
