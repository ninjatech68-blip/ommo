// Re-audit SEO checks on a production build. Usage: node seo-ld-check.mjs <outDir>  (needs seo-prod.json from seo-crawl.mjs)
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const OUT = process.argv[2];
const R = JSON.parse(readFileSync(new URL('./seo-prod.json', import.meta.url)));
const dec = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&rsquo;|&#8217;/g, '\u2019').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const strip = (s) => dec(s.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const norm = (s) => s.replace(/[\u2019']/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
const fileOf = (p) => join(OUT, p.endsWith('/') ? p + 'index.html' : p);
const indexable = Object.keys(R).filter((p) => R[p].robots?.startsWith('index'));
const sm = readFileSync(join(OUT, 'sitemap.xml'), 'utf8');
const smUrls = [...sm.matchAll(/<url><loc>https:\/\/oco\.indegene\.com([^<]*)<\/loc>(?:<lastmod>([^<]*)<\/lastmod>)?/g)].map((m) => ({ p: m[1], lm: m[2] }));
const smSet = new Set(smUrls.map((u) => u.p));
console.log('indexable', indexable.length, 'sitemap', smUrls.length, 'missing', indexable.filter((p) => !smSet.has(p)), 'extra', [...smSet].filter((p) => !indexable.includes(p)), 'noLastmod', smUrls.filter((u) => !u.lm).length);
console.log('lastmod format bad', smUrls.filter((u) => u.lm && !/^\d{4}-\d{2}-\d{2}$/.test(u.lm)).length);
const lmCounts = {}; for (const u of smUrls) lmCounts[u.lm] = (lmCounts[u.lm] || 0) + 1;
console.log('lastmod values', lmCounts, 'on 2026-10-13:', smUrls.filter((u) => u.lm === '2026-10-13').map((u) => u.p));
let parseErr = 0; const ids = new Set(); const refs = [];
const walk = (o, page, path = '') => {
  if (Array.isArray(o)) return o.forEach((x, i) => walk(x, page, path + '[' + i + ']'));
  if (o && typeof o === 'object') { const keys = Object.keys(o); if (o['@id'] && keys.length === 1) refs.push({ page, id: o['@id'], path }); else if (o['@id']) ids.add(page + '|' + o['@id']); for (const k of keys) walk(o[k], page, path + '.' + k); }
};
const art = []; const faqIssues = []; const crumbIssues = []; const typesCount = {};
for (const p of Object.keys(R)) {
  const h = readFileSync(fileOf(p), 'utf8'); const vis = norm(strip((h.match(/<body[\s\S]*<\/body>/) || [''])[0]));
  for (const ld of R[p].ld) {
    if (ld.__parseError) parseErr++; walk(ld, p); typesCount[ld['@type']] = (typesCount[ld['@type']] || 0) + 1;
    if (ld['@type'] === 'Article') art.push({ p, ...ld, og: { pub: (h.match(/article:published_time" content="([^"]*)/) || [])[1], mod: (h.match(/article:modified_time" content="([^"]*)/) || [])[1] }, visiblePublished: (vis.match(/published\s+([a-z0-9 ,]+?\d{4})/) || [])[1] || null, lm: smUrls.find((u) => u.p === p)?.lm });
    if (ld['@type'] === 'FAQPage') for (const q of ld.mainEntity) { if (!vis.includes(norm(q.name))) faqIssues.push(p + ' Q: ' + q.name); if (!vis.includes(norm(q.acceptedAnswer.text).slice(0, 60))) faqIssues.push(p + ' A: ' + q.acceptedAnswer.text.slice(0, 60)); }
    if (ld['@type'] === 'BreadcrumbList') { const nav = (h.match(/<nav[^>]*aria-label="Breadcrumb"[\s\S]*?<\/nav>/) || [''])[0]; for (const i of ld.itemListElement) { if (!norm(strip(nav)).includes(norm(i.name))) crumbIssues.push(p + ' ' + i.name); if (!/^https:\/\//.test(i.item)) crumbIssues.push(p + ' rel item'); } }
  }
}
console.log('parse errors', parseErr, 'types', typesCount);
const unresolved = refs.filter((r) => !ids.has(r.page + '|' + r.id) && !r.id.startsWith('https://www.indegene.com/'));
console.log('@id refs', refs.length, 'unresolved on same page', unresolved.length, unresolved.slice(0, 5));
console.log('FAQ visibility issues', faqIssues.length, faqIssues.slice(0, 10));
console.log('Breadcrumb issues', crumbIssues.length, crumbIssues.slice(0, 5));
console.log('Articles', art.length);
const req = ['headline', 'author', 'datePublished', 'dateModified', 'image', 'publisher'];
for (const a of art) {
  const miss = req.filter((k) => !a[k]); const flags = [];
  if (miss.length) flags.push('missing ' + miss); if (a.headline.length > 110) flags.push('headline>110');
  if (a.og.pub !== a.datePublished || a.og.mod !== a.dateModified) flags.push('og/ld date mismatch');
  if (new Date(a.dateModified) < new Date(a.datePublished)) flags.push('mod<pub');
  if (a.lm && a.dateModified.slice(0, 10) !== a.lm) flags.push('lastmod ' + a.lm + ' != mod ' + a.dateModified.slice(0, 10));
  if (!/[zZ]$|[+-]\d\d:\d\d$/.test(a.datePublished)) flags.push('no tz');
  console.log(a.p, '| pub', a.datePublished, '| mod', a.dateModified, '| img', String(a.image).split('/').pop(), '| visible', a.visiblePublished, flags.length ? '| ' + flags.join('; ') : '');
}
const uniq = (k) => [...new Set(art.map((a) => (typeof a[k] === 'string' ? a[k] : JSON.stringify(a[k]))))];
console.log('distinct datePublished', uniq('datePublished'), 'distinct dateModified', uniq('dateModified'), 'distinct images', uniq('image').length);
const og = {}; for (const p of indexable) og[R[p].ogImage] = (og[R[p].ogImage] || 0) + 1; console.log('og images', og);
const params = new Set(); let insights = 0; let redirectedLinks = 0;
const redirects = existsSync(join(OUT, '_redirects')) ? readFileSync(join(OUT, '_redirects'), 'utf8').split('\n').map((l) => l.trim().split(/\s+/)[0]).filter((x) => x && !x.startsWith('#')) : [];
const rset = new Set(redirects); const nf = new Set();
for (const p of Object.keys(R)) {
  const h = readFileSync(fileOf(p), 'utf8');
  for (const m of h.matchAll(/href="([^"]*)"/g)) { const u = dec(m[1]); if (/^\/contact\/\?/.test(u)) params.add(u); if (/^\/insights\//.test(u)) insights++; if (u.startsWith('/') && rset.has(u.split('#')[0].split('?')[0])) redirectedLinks++; }
  for (const m of h.matchAll(/<a\b[^>]*href="(\/contact\/\?[^"]*)"[^>]*>/g)) if (!/rel="[^"]*nofollow/.test(m[0])) nf.add(m[1]);
}
console.log('distinct /contact/? URLs', params.size, 'insights links', insights, 'links to redirected URLs', redirectedLinks, 'redirect rules', rset.size);
console.log('/contact/? URLs linked without nofollow', nf.size);
const ext = indexable.map((p) => R[p].extIndegene); console.log('indegene.com links per indexable page min/max', Math.min(...ext), Math.max(...ext));
const home = strip(readFileSync(fileOf('/'), 'utf8')); console.log('home entity sentence', /Omnichannel Campaign Operations is Indegene.s practice/.test(home), 'practice of Indegene in main', /practice of Indegene/i.test(strip((readFileSync(fileOf('/'), 'utf8').match(/<main[\s\S]*<\/main>/) || [''])[0])));
const wwd = strip(readFileSync(fileOf('/what-we-do/'), 'utf8')); console.log('definitional FAQ', /What is omnichannel campaign operations\?/.test(wwd));
console.log('home h1', R['/'].h1);
console.log('lowest main inlinks', indexable.map((p) => [p, R[p].inlinksMain]).sort((a, b) => a[1] - b[1]).slice(0, 14));
console.log('max depth', Math.max(...indexable.map((p) => R[p].depth)), 'orphans', indexable.filter((p) => !R[p].inlinksAll && p !== '/'));
const sum = (f) => Object.values(R).reduce((s, r) => s + f(r), 0);
console.log('img total', sum((r) => r.imgs), 'noAlt', sum((r) => r.imgNoAlt.length), 'emptyAlt', sum((r) => r.imgEmptyAlt), 'generic', sum((r) => r.genericAnchors.length), 'empty', sum((r) => r.emptyAnchors.length), 'h1!=1', Object.keys(R).filter((p) => R[p].h1.length !== 1), 'skips', sum((r) => r.skips.length));
console.log('titles', Math.min(...indexable.map((p) => R[p].titleLen)), Math.max(...indexable.map((p) => R[p].titleLen)), 'brand once', indexable.every((p) => (R[p].title.match(/\| Indegene/g) || []).length === 1 && R[p].title.endsWith('| Indegene')));
console.log('descs', Math.min(...indexable.map((p) => R[p].descLen)), Math.max(...indexable.map((p) => R[p].descLen)));
console.log('canon self', indexable.every((p) => R[p].canonical === 'https://oco.indegene.com' + p), 'noindex with canonical', Object.keys(R).filter((p) => !indexable.includes(p) && R[p].canonical));
