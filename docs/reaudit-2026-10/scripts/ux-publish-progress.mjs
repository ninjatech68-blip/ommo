// Observe the Publish page progress region while a preview build runs (private server, throwaway admin with TOTP).
import { chromium } from 'playwright-core';
import { createHmac } from 'node:crypto';
import fs from 'node:fs';
const [BASE, EMAIL, PW, KEY] = process.argv.slice(2); if (BASE.includes(':4173')) throw new Error('private only');
function b32(s) { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = ''; for (const ch of s.replace(/[\s=]/g, '').toUpperCase()) bits += A.indexOf(ch).toString(2).padStart(5, '0'); const o = []; for (let i = 0; i + 8 <= bits.length; i += 8) o.push(parseInt(bits.slice(i, i + 8), 2)); return Buffer.from(o); }
function totp(k) { const c = Buffer.alloc(8); c.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000))); const h = createHmac('sha1', b32(k)).update(c).digest(); const o = h[h.length - 1] & 15; return String(((h.readUInt32BE(o) & 0x7fffffff) % 1e6)).padStart(6, '0'); }
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await p.goto(BASE + '/admin/login'); await p.fill('#email', EMAIL); await p.fill('#password', PW); await p.click('button[type=submit]'); await p.waitForLoadState('load');
if (await p.locator('#code').count()) { await p.fill('#code', totp(KEY)); await p.click('button[type=submit]'); await p.waitForLoadState('load'); }
if (await p.locator('form[action="/admin/account/mfa"] button').count()) { await p.locator('form[action="/admin/account/mfa"] button').click(); await p.waitForLoadState('load'); const k = (await p.locator('.mono.secret').first().textContent()).trim(); await p.fill('#f_code', totp(k)); await p.locator('main form button[type=submit]').click(); await p.waitForLoadState('load'); }
await p.goto(BASE + '/admin/publish');
const t = Date.now();

const cdp = await p.context().newCDPSession(p);
cdp.send('Runtime.evaluate', { expression: "setTimeout(() => document.querySelector('form[action=\"/admin/publish/preview\"] button').click(), 50)" });
const samples = [];
for (let i = 0; i < 60; i++) {
  await new Promise((r) => setTimeout(r, 700));
  const r = await cdp.send('Runtime.evaluate', { expression: "(() => { const g = document.getElementById('build-progress'); return JSON.stringify(g && !g.hidden ? { live: g.querySelector('[data-progress-live]').textContent, steps: g.querySelector('[data-progress-steps]').innerText.replace(/\s+/g, ' '), elapsed: g.querySelector('[data-progress-elapsed]').textContent, focused: document.activeElement === g } : (/Preview built/.test(document.body.innerText) ? 'done' : null)); })()", returnByValue: true }).catch((e) => ({ result: { value: 'err ' + e.message } }));
  samples.push([Date.now() - t, r.result.value]);
  if (i === 4) { const shot = await cdp.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync('docs/reaudit-2026-10/shots/ux/admin-21b-preview-progress-live.png', Buffer.from(shot.data, 'base64')); }
  if (String(r.result.value).includes('done')) break;
}
console.log(JSON.stringify(samples));
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
