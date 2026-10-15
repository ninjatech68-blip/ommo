// Contrast sampler for text that axe could not judge (gradient backgrounds, SVG drawings).
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
await ctx.addInitScript(() => localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: 't' })));
const page = await ctx.newPage();
const sm = readFileSync('dist/sitemap.xml', 'utf8');
const paths = [...sm.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]);
const agg = {};
for (const u of paths) {
  await page.goto('http://127.0.0.1:4173' + u);
  const r = await page.evaluate(() => {
    const parse = (c) => { const m = String(c).match(/[\d.]+/g); if (!m) return null; const v = m.map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
    const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
    const blend = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
    const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    // background candidates: walk ancestors; collect solid colour or gradient stops
    const bgs = (el) => {
      let layers = [];
      for (let e = el; e; e = e.parentElement) {
        const s = getComputedStyle(e);
        if (s.backgroundImage !== 'none' && !s.backgroundClip.includes('text') && /gradient/.test(s.backgroundImage)) {
          const stops = (s.backgroundImage.match(/rgba?\([^)]*\)/g) || []).map(parse).filter((x) => x && x.a > 0.5);
          if (stops.length) { layers.push(stops); break; }
        }
        const c = parse(s.backgroundColor);
        if (c && c.a > 0) { if (c.a >= 1) { layers.push([c]); break; } layers.push([c]); }
      }
      // compose: last layer is opaque base
      let base = (layers.pop() || [{ r: 255, g: 255, b: 255, a: 1 }]);
      while (layers.length) { const top = layers.pop()[0]; base = base.map((bb) => blend(top, bb)); }
      return base;
    };
    const out = [];
    const sel = '.hero *, .phero *, .band--midnight *, .band--navy *, .band--deep *, .cta-band *, .xp *, .trust *, .case-results *, .footer *, .bp svg text, .bp svg tspan, .chips li, .tag, .h-label, .muted, .small, .field__hint, .optional, .crumbs a, .crumbs span';
    for (const el of document.querySelectorAll(sel)) {
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!own || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      if (el.closest('.visually-hidden,.bp__text,.mega,dialog,[hidden]')) continue;
      const s = getComputedStyle(el);
      if (s.backgroundClip.includes('text')) continue;
      let fg = parse(el instanceof SVGElement ? s.fill : s.color); if (!fg) continue;
      if (el instanceof SVGElement && s.fill === 'none') continue;
      let op = 1; for (let e = el; e; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
      const base = bgs(el);
      const ratios = base.map((bg) => cr(blend({ ...fg, a: fg.a * op }, bg), bg));
      const min = Math.min(...ratios);
      const px = parseFloat(s.fontSize); const bold = parseInt(s.fontWeight) >= 700;
      const large = px >= 24 || (bold && px >= 18.66);
      const need = large ? 3 : 4.5;
      if (min < need) out.push({ k: (el.tagName + '.' + String(el.className.baseVal ?? el.className).split(' ')[0]), txt: el.textContent.trim().slice(0, 30), fs: Math.round(px * 10) / 10, fw: s.fontWeight, fg: s.color, fill: el instanceof SVGElement ? s.fill : '', op: Math.round(op * 100) / 100, min: Math.round(min * 100) / 100, need, svg: el instanceof SVGElement, ctx: String(el.closest('section,figure,footer,header')?.className || '').split(' ')[0] });
    }
    return out;
  });
  for (const x of r) { const k = x.k + '|' + x.ctx + '|' + x.min + '|' + x.fs; (agg[k] = agg[k] || { ...x, pages: [] }).pages.push(u); }
}
for (const v of Object.values(agg).sort((a, b) => b.pages.length - a.pages.length)) console.log(v.k, '|', v.ctx, '|', JSON.stringify(v.txt), '| fs', v.fs, v.fw, '| fg', v.fg, v.fill, 'op', v.op, '| min', v.min, 'need', v.need, '| svg', v.svg, '| n', v.pages.length, v.pages.slice(0, 3).join(' '));
await b.close();
