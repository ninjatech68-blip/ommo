// SEO static crawl of a build folder. Usage: node seo-crawl.mjs <outDir> [jsonOut]
import { readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = process.argv[2];
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f.endsWith('.html')) files.push(p); } };
walk(OUT);
const dec = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const strip = (s) => dec(s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
const pages = {};
for (const f of files) {
  const rel = '/' + f.slice(OUT.length + 1).replace(/\\/g, '/');
  const path = rel.endsWith('/index.html') ? rel.slice(0, -10) : rel;
  const h = readFileSync(f, 'utf8');
  const meta = (n) => { const m = h.match(new RegExp(`<meta (?:name|property)="${n}" content="([^"]*)"`)); return m ? dec(m[1]) : null; };
  const title = dec((h.match(/<title>([^<]*)<\/title>/) || [])[1] || '');
  const main = (h.match(/<main[\s\S]*?<\/main>/) || [''])[0];
  const headings = [...h.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g)].map((m) => ({ l: +m[1], t: strip(m[2]).slice(0, 80) }));
  const mainHeadings = [...main.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g)].map((m) => ({ l: +m[1], t: strip(m[2]).slice(0, 80) }));
  const skips = []; let prev = 0; for (const x of mainHeadings) { if (prev && x.l > prev + 1) skips.push(`h${prev}->h${x.l} "${x.t}"`); prev = x.l; }
  const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => { try { return JSON.parse(m[1]); } catch (e) { return { __parseError: e.message }; } });
  const imgs = [...h.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  const imgNoAlt = imgs.filter((i) => !/\balt=/.test(i));
  const imgEmptyAlt = imgs.filter((i) => /\balt=""/.test(i));
  const linksAll = [...main.matchAll(/<a\b([^>]*)href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({ href: dec(m[2]), text: strip(m[3]), attrs: m[1] }));
  const allA = [...h.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({ href: dec(m[1]), text: strip(m[2]) }));
  const words = strip(main.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '')).split(' ').filter(Boolean).length;
  pages[path] = {
    title, titleLen: title.length, desc: meta('description'), descLen: (meta('description') || '').length,
    robots: meta('robots'), canonical: (h.match(/<link rel="canonical" href="([^"]*)"/) || [])[1] || null,
    ogTitle: meta('og:title'), ogImage: meta('og:image'), ogType: meta('og:type'),
    h1: headings.filter((x) => x.l === 1).map((x) => x.t), skips, headingCount: mainHeadings.length,
    ld, imgs: imgs.length, imgNoAlt, imgEmptyAlt: imgEmptyAlt.length, mainLinks: linksAll, allLinks: allA, words,
    hreflang: /hreflang=/.test(h), lang: (h.match(/<html lang="([^"]*)"/) || [])[1],
  };
}
// link graph (all <a> incl. nav/footer) and main-only
const internal = (href) => href.startsWith('/') && !href.startsWith('//') ? href.split('#')[0].split('?')[0] : null;
const inAll = {}, inMain = {};
for (const [p, d] of Object.entries(pages)) {
  for (const l of d.allLinks) { const t = internal(l.href); if (t && t !== p) (inAll[t] ||= new Set()).add(p); }
  for (const l of d.mainLinks) { const t = internal(l.href); if (t && t !== p) (inMain[t] ||= new Set()).add(p); }
}
// BFS depth from "/"
const depth = { '/': 0 }; const q = ['/'];
while (q.length) { const p = q.shift(); for (const l of (pages[p]?.allLinks || [])) { const t = internal(l.href); if (t && pages[t] && depth[t] === undefined) { depth[t] = depth[p] + 1; q.push(t); } } }
const generic = /^(learn more|read more|more|click here|here|view|see more|details|go|read|explore|view all|find out more)$/i;
const report = {};
for (const [p, d] of Object.entries(pages)) {
  report[p] = { ...d, inlinksAll: (inAll[p] || new Set()).size, inlinksMain: (inMain[p] || new Set()).size, depth: depth[p] ?? null,
    genericAnchors: d.mainLinks.filter((l) => generic.test(l.text)).map((l) => `${l.text} -> ${l.href}`),
    emptyAnchors: d.mainLinks.filter((l) => !l.text && !/aria-label=/.test(l.attrs)).map((l) => l.href),
    extIndegene: d.allLinks.filter((l) => /indegene\.com/.test(l.href)).length,
    extIndegeneMain: d.mainLinks.filter((l) => /indegene\.com/.test(l.href)).map((l) => l.href) };
  delete report[p].allLinks; delete report[p].mainLinks;
}
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(report, null, 1));
// summary table
const rows = Object.entries(report).sort(([a], [b]) => a.localeCompare(b));
const dupT = {}, dupD = {};
for (const [p, r] of rows) { (dupT[r.title] ||= []).push(p); (dupD[r.desc] ||= []).push(p); }
console.log('path | tLen | dLen | robots | canon | h1# | skips | ld types | inAll | inMain | depth | words | imgNoAlt | generic');
for (const [p, r] of rows) console.log([p, r.titleLen, r.descLen, r.robots, r.canonical ? (r.canonical.endsWith(p) ? 'self' : r.canonical) : '-', r.h1.length, r.skips.length, r.ld.map((o) => o['@type'] || (o['@graph'] ? 'graph' : '?')).join('+'), r.inlinksAll, r.inlinksMain, r.depth, r.words, r.imgNoAlt.length, r.genericAnchors.length].join(' | '));
console.log('\nDUP TITLES', Object.entries(dupT).filter(([, v]) => v.length > 1));
console.log('DUP DESCS', Object.entries(dupD).filter(([, v]) => v.length > 1));
