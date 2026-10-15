// Pixel-measured contrast for text axe could not decide (gradient / image / overlapping backgrounds),
// including gradient-clipped text. For each node: screenshot with the text, screenshot with the text
// hidden (visibility:hidden), then per-pixel WCAG contrast between glyph pixels and the background
// pixels under them. Reported value = minimum over 6 horizontal bins of the 90th-percentile pixel contrast.
//   node docs/audit-2026-10/scripts/a11y-contrast.mjs
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:4247';
const AXE = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const pages = (process.env.PAGES || '/,/what-we-do/,/what-we-do/campaign-operations/,/what-we-do/marketing-operations/,/eventops/,/ai/,/who-we-serve/,/who-we-serve/pharmaceuticals/,/how-we-work/,/about/,/case-studies/,/case-studies/pain-relief-portfolio-market-share/,/rfp/,/trust/,/contact/,/partner-access/,/cookies/,/nope-404/').split(',');
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const calc = await (await browser.newContext()).newPage();
await calc.setContent('<canvas id=c></canvas>');
async function measure(a, b) {
  return calc.evaluate(async ([a, b]) => {
    const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const w = ia.width, h = ia.height; const c = document.getElementById('c'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.drawImage(ia, 0, 0); const da = x.getImageData(0, 0, w, h).data; x.clearRect(0, 0, w, h); x.drawImage(ib, 0, 0); const db = x.getImageData(0, 0, w, h).data;
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const L = (d, i) => 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
    const bins = Array.from({ length: 6 }, () => []); let bgMin = 1, bgMax = 0;
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
      const i = (y * w + xx) * 4; const lb = L(db, i); if (lb < bgMin) bgMin = lb; if (lb > bgMax) bgMax = lb;
      const diff = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]);
      if (diff < 30) continue;
      const la = L(da, i); const cr = (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
      bins[Math.min(5, Math.floor(xx / w * 6))].push(cr);
    }
    const p = (arr, q) => { arr.sort((m, n) => m - n); return arr[Math.floor((arr.length - 1) * q)]; };
    const per = bins.filter((b) => b.length >= 15).map((b) => p(b, 0.9));
    const all = bins.flat();
    return { min: per.length ? Math.min(...per) : null, p90: all.length ? p(all, 0.9) : null, px: all.length, bgRange: [bgMin, bgMax].map((v) => +v.toFixed(3)) };
  }, [a, b]);
}
const out = [];
for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  const ctx = await browser.newContext({ viewport: vp, bypassCSP: true, reducedMotion: process.env.MOTION ? 'no-preference' : 'reduce' });
  // Dismiss the consent banner first so it does not overlap content.
  await ctx.addInitScript(() => { try { localStorage.setItem('oco-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: new Date().toISOString() })); } catch (e) {} });
  const page = await ctx.newPage();
  for (const path of pages) {
    await page.goto(BASE + path, { waitUntil: 'load' });
    await page.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important} [data-cc-hide],[data-cc-hide] *{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important} [data-cc-hide=g],[data-cc-hide] .grad-text{background-image:none!important}' });
    await page.waitForTimeout(300);
    await page.addScriptTag({ content: AXE });
    const targets = await page.evaluate(async () => {
      const res = await window.axe.run(document, { runOnly: ['color-contrast'], resultTypes: ['incomplete'] });
      const inc = res.incomplete.find((v) => v.id === 'color-contrast');
      const grad = [...document.querySelectorAll('.grad-text, .offer__accent')].map((e, i) => { e.setAttribute('data-cc', 'g' + i); return '[data-cc="g' + i + '"]'; });
      return [...new Set([...(inc ? inc.nodes.map((n) => n.target[0]) : []), ...grad])];
    });
    const seen = new Set();
    for (const sel of targets) {
      const loc = page.locator(sel).first();
      try { await loc.scrollIntoViewIfNeeded({ timeout: 1500 }); } catch { continue; }
      const info = await loc.evaluate((e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return { text: (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60), fs: parseFloat(cs.fontSize), fw: +cs.fontWeight, color: cs.color, cls: e.className && e.className.baseVal === undefined ? e.className : '', r: { x: r.x, y: r.y, w: r.width, h: r.height }, vis: cs.visibility, grad: cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text' }; });
      if (!info.text || info.r.w < 2 || info.r.h < 2 || info.vis !== 'visible') continue;
      const key = info.cls + '|' + info.text;
      if (seen.has(key)) continue; seen.add(key);
      const clip = { x: Math.max(0, info.r.x), y: Math.max(0, info.r.y), width: Math.min(info.r.w, vp.width - Math.max(0, info.r.x)), height: Math.min(info.r.h, vp.height - Math.max(0, info.r.y)) };
      if (clip.width < 2 || clip.height < 2) continue;
      const a = (await page.screenshot({ clip })).toString('base64');
      await loc.evaluate((e) => { const g = getComputedStyle(e).backgroundClip === 'text'; e.setAttribute('data-cc-hide', g ? 'g' : '1'); });
      const b = (await page.screenshot({ clip })).toString('base64');
      await loc.evaluate((e) => e.removeAttribute('data-cc-hide'));
      const m = await measure(a, b);
      const large = info.fs >= 24 || (info.fs >= 18.66 && info.fw >= 700);
      const need = large ? 3 : 4.5;
      const rec = { vp: vp.width, path, sel, text: info.text, fs: info.fs, fw: info.fw, grad: info.grad, need, ...m, verdict: m.min == null ? 'n/a' : m.min >= need ? 'pass' : 'FAIL' };
      out.push(rec);
      if (rec.verdict !== 'pass') console.log(rec.verdict, vp.width, path, JSON.stringify(info.text), info.fs + 'px/' + info.fw, 'min', m.min && m.min.toFixed(2), 'p90', m.p90 && m.p90.toFixed(2), 'px', m.px);
    }
    console.log('done', vp.width, path, seen.size);
  }
  await ctx.close();
}
writeFileSync('docs/reaudit-2026-10/scripts/.state/contrast' + (process.env.MOTION ? '-motion' : '') + '.json', JSON.stringify(out, null, 1));
const fails = out.filter((o) => o.verdict === 'FAIL');
console.log('measured', out.length, 'fails', fails.length, 'lowest', out.filter((o) => o.min).sort((x, y) => x.min / x.need - y.min / y.need).slice(0, 12).map((o) => `${o.vp} ${o.path} "${o.text.slice(0, 30)}" ${o.min.toFixed(2)}/${o.need}`).join('\n'));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
