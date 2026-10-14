// Viewport screenshot: node a11y-pageshot.mjs <path> <w> <h> <out.png> [state.json] [scrollY]
import { chromium } from 'playwright-core';
const [path, w, h, out, state, sy] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: +w, height: +h }, storageState: state && state !== '-' ? state : undefined });
const p = await ctx.newPage(); await p.goto('http://127.0.0.1:4237' + path); await p.waitForTimeout(600);
if (sy) { await p.evaluate((y) => scrollTo(0, y), +sy); await p.waitForTimeout(400); }
await p.screenshot({ path: out });
await b.close();
