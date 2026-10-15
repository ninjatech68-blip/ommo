// Tab through the admin case editor; count focus stops whose centre is covered by the sticky save bar (2.4.11).
import { chromium } from 'playwright-core';
setTimeout(() => process.exit(2), 150000);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const c = await b.newContext({ storageState: 'docs/reaudit-2026-10/scripts/.state/admin.json', viewport: { width: 1440, height: 900 } });
const p = await c.newPage(); await p.goto('http://127.0.0.1:4247/' + (process.argv[2] || 'admin/cases/pain-relief-portfolio-market-share'));
let hidden = 0, part = 0, n = 0, shot = false;
for (let i = 0; i < 150; i++) {
  await p.keyboard.press('Tab'); await p.waitForTimeout(40); n++;
  const r = await p.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(), s = document.querySelector('.sticky-save'); if (!s || s.contains(e) || !r.height) return 0;
    const pts = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 4, r.top + 4], [r.right - 4, r.bottom - 4]]; const cov = pts.filter(([x, y]) => y >= innerHeight || s.contains(document.elementFromPoint(x, y))).length; return cov; });
  if (r === 3) { hidden++; if (!shot) { shot = true; console.log('first fully hidden:', await p.evaluate(() => document.activeElement.id)); await p.screenshot({ path: 'docs/reaudit-2026-10/a11y-shots/admin-sticky-save-focus.png' }); } } else if (r) part++;
}
console.log(JSON.stringify({ stops: n, fullyHidden: hidden, partly: part }));
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0); process.exit(0);
