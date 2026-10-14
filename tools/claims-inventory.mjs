// Every figure the built site shows, with the pages it appears on: node tools/claims-inventory.mjs > docs/parent-audit/00-our-claims.md
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const walk = (d, acc = []) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) { if (!/assets|__review|design-system/.test(p)) walk(p, acc); } else if (f === 'index.html') acc.push(p); } return acc; };
const DIR = (process.env.CLAIMS_DIR || 'dist').replace(/[^a-z0-9._-]/gi, '');   // CLAIMS_DIR=.out-x reads an isolated build
const found = new Map();
for (const f of walk(DIR)) {
  const page = f.split('\\').join('/').slice(DIR.length).replace(/index\.html$/, '');
  const text = readFileSync(f, 'utf8').replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ');
  const re = /[^.!?]{0,60}?(?:[$€£]\s?\d[\d,.]*\s?(?:[MBK]n?|million|billion)?|\d[\d,.]*\s?(?:%|x\b|[MBK]\+?(?=\W)|\+|million|billion|markets|countries|languages|HCPs|brands|campaigns|clients|customers|years))[^.!?]{0,50}/g;
  for (const m of text.matchAll(re)) { const k = m[0].trim().replace(/\s+/g, ' '); if (!found.has(k)) found.set(k, new Set()); found.get(k).add(page); }
}
console.log(`# Figures shown on the built practice site\n\nGenerated from ${DIR}/ (review build). One row per distinct phrase, with the pages it appears on.\n\n| Phrase | Pages |\n|---|---|`);
for (const [k, v] of [...found].sort()) console.log(`| ${k.replace(/\|/g, '/')} | ${[...v].slice(0, 6).join(' ')}${v.size > 6 ? ` (+${v.size - 6})` : ''} |`);
