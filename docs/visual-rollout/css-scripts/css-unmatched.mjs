// CSS consolidation (Nov 2026): selectors whose every token exists but that match nothing on any page.
//   node css-unmatched.mjs <base-url>... -- <paths...>
// Each selector is loosened before matching: pseudo-classes and pseudo-elements, attribute selectors and any class the
// site scripts mention (states the scripts toggle) are dropped, so a match is a "could ever match" lower bound.
// Prints the selectors that matched nothing on any page of any build (a candidate list, reviewed by hand).
import { chromium } from 'playwright-core';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, walk } from './css-lib.mjs';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const argv = process.argv.slice(2); const k = argv.indexOf('--');
const bases = argv.slice(0, k); const paths = argv.slice(k + 1);
const jsWords = new Set(); for (const f of readdirSync(join(ROOT, 'src/assets/js'))) for (const w of readFileSync(join(ROOT, 'src/assets/js', f), 'utf8').match(/[\w-]+/g) || []) jsWords.add(w);
const order = readFileSync(join(ROOT, 'src/build.mjs'), 'utf8').match(/const cssOrder = \[([^\]]*)\]/)[1].match(/'([^']+)'/g).map((s) => s.slice(1, -1));
const sels = [];
for (const f of order) walk(parse(readFileSync(join(ROOT, 'src/assets/css', f), 'utf8')), (it) => { if (it.type === 'rule' && !it.ctx.some((c) => c.startsWith('@keyframes'))) for (const s of it.selectors) sels.push([f, s]); });
const loosen = (s) => {
  let x = s;
  for (let i = 0; i < 3; i++) x = x.replace(/:(not|is|where|has|nth-child|nth-of-type|nth-last-child|lang|dir)\((?:[^()]|\([^()]*\))*\)/g, (m, fn) => (fn === 'is' || fn === 'where' ? ':is(' + m.slice(fn.length + 2, -1) + ')' : ''));
  x = x.replace(/::?[a-z-]+(?!\()/gi, '').replace(/\[[^\]]*\]/g, '').replace(/\.([\w-]+)/g, (m, c) => (jsWords.has(c) ? '' : m));
  x = x.replace(/(^|[\s>+~(,])(?=[\s>+~),]|$)/g, '$1*').trim();
  return x || '*';
};
const loose = [...new Set(sels.map(([, s]) => loosen(s)))];
const matched = new Set();
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await (await browser.newContext()).newPage();
for (const b of bases) for (const p of paths) {
  const r = await page.goto(b + p, { waitUntil: 'domcontentloaded' }).catch(() => null);
  if (!r || r.status() >= 400 && !p.includes('404')) continue;
  const hit = await page.evaluate((list) => list.filter((s) => { try { return !!document.querySelector(s); } catch { return true; } }), loose.filter((s) => !matched.has(s)));
  hit.forEach((s) => matched.add(s));
}
await browser.close();
for (const [f, s] of sels) if (!matched.has(loosen(s))) console.log(`${f}: ${s}    [${loosen(s)}]`);
