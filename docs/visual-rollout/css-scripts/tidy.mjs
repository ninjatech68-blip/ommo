// CSS consolidation (Nov 2026): whitespace tidy after automated removals (no token changes).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const DIR = join(dirname(fileURLToPath(import.meta.url)), '../../../src/assets/css');
for (const f of readdirSync(DIR).filter((x) => x.endsWith('.css') && x !== 'review-netlify.css')) {
  const t = readFileSync(join(DIR, f), 'utf8');
  const out = t.replace(/;[ \t]{2,}(?=[^\s/])/g, '; ').replace(/\{[ \t]{2,}(?=[^\s/])/g, '{ ').replace(/^[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').replace(/\{\n\n+/g, '{\n').replace(/\n\n+([ \t]*\})/g, '\n$1').replace(/^\n+/, '');
  if (out !== t) writeFileSync(join(DIR, f), out);
}
