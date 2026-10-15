// Re-audit: submit one throwaway lead through /contact/ by keyboard-equivalent fills; print the result.
import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:4247';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
try {
  const p = await (await b.newContext()).newPage();
  await p.goto(`${BASE}/contact/`); await p.waitForTimeout(500);
  await p.check('#expert-topic-0'); await p.fill('#expert-fullName', 'Audit Tester');
  await p.fill('#expert-email', 'audit.tester@example.com'); await p.fill('#expert-company', 'Audit Co');
  await p.selectOption('#expert-role', { index: 1 }); await p.check('#expert-privacy');
  await p.waitForTimeout(3500);
  await p.click('form button[type=submit]'); await p.waitForTimeout(4000);
  console.log(p.url(), (await p.evaluate(() => (document.activeElement?.outerHTML || '').slice(0, 200))));
  console.log((await p.textContent('main')).replace(/\s+/g, ' ').match(/IND-[0-9A-Z-]+/)?.[0]);
} finally { await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0); }
