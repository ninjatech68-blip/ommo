// node tools/peek.mjs <path> <selector> <out.png> [width] [height]
import { chromium } from 'playwright-core';
const [path, sel, out, w = 1440, h = 900] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await b.newContext({ viewport: { width: +w, height: +h } });
await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: false, version: '2026-10-v1' })); } catch (e) {} });
const p = await ctx.newPage();
await p.goto('http://127.0.0.1:4173' + path, { waitUntil: 'networkidle' });
const el = p.locator(sel).first();
await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
await el.screenshot({ path: out });
await b.close();
