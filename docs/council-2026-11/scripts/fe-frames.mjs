// Draw-on frame timing repeat: kit figure on :4190 (motion vs reduced) and the How we work assembly, 4x CPU, 3 runs.
import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const cases = [['mo motion', '/what-we-do/marketing-operations/', false], ['mo reduced', '/what-we-do/marketing-operations/', true], ['ai motion', '/ai/', false], ['ai reduced', '/ai/', true]];
for (const [name, path, rm] of cases) { const out = [];
  for (let i = 0; i < 3; i++) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: rm ? 'reduce' : 'no-preference' }); const p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.goto('http://127.0.0.1:4190' + path, { waitUntil: 'load' }); await p.waitForTimeout(800);
    out.push(await p.evaluate(async () => { const el = document.querySelector('figure.bp--kit'); const t = []; let last = performance.now(); el.scrollIntoView({ block: 'center' });
      await new Promise((res) => { const end = last + 3000; const f = (n) => { t.push(n - last); last = n; n < end ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
      t.sort((a, b) => a - b); return `${t.length}f p95=${t[Math.floor(t.length * .95)].toFixed(0)} max=${t[t.length - 1].toFixed(0)} >33ms=${t.filter((x) => x > 33.4).length}`; }));
    await ctx.close(); }
  console.log(name, out.join(' | ')); }
await b.close();
