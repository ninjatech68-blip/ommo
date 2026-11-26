// Grading 2026-11: crawl every sitemap URL on the preview (:4190) with plain fetch (no browser).
// Checks title/description/canonical/H1/robots, parses every JSON-LD block, and checks basic schema shapes.
// Read-only. Usage: node docs/grading-2026-11/scripts/grade-seo.mjs [base]
import { writeFileSync, mkdirSync } from 'node:fs';
import http from 'node:http';
// WHATWG fetch refuses port 4190 (a "bad port"), so use node:http.
const fetch = (url) => new Promise((res, rej) => { http.get(url, r => { let b = ''; r.setEncoding('utf8'); r.on('data', c => b += c); r.on('end', () => res({ status: r.statusCode, headers: { get: k => r.headers[k.toLowerCase()] }, text: async () => b })); }).on('error', rej); });
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const BASE = process.argv[2] || 'http://127.0.0.1:4190';
const ORIGIN = 'https://ommo.indegene.com';
const sm = await (await fetch(BASE + '/sitemap.xml')).text();
const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const pick = (h, re) => (h.match(re) || [])[1];
const rows = []; const problems = []; const titles = new Map(); const descs = new Map();
let paramLinks = 0; let ldBlocks = 0; let ldErrors = 0; const types = {};
for (const loc of locs) {
  const path = loc.replace(ORIGIN, '');
  const r = await fetch(BASE + path, { redirect: 'manual' });
  const h = await r.text();
  const title = pick(h, /<title>([^<]*)<\/title>/);
  const desc = pick(h, /<meta name="description" content="([^"]*)"/);
  const canon = pick(h, /<link rel="canonical" href="([^"]*)"/);
  const robots = pick(h, /<meta name="robots" content="([^"]*)"/);
  const ogImg = pick(h, /<meta property="og:image" content="([^"]*)"/);
  const h1s = [...h.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map(m => m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
  const lds = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]);
  const ldTypes = [];
  for (const raw of lds) {
    ldBlocks++;
    try {
      const j = JSON.parse(raw);
      const nodes = j['@graph'] || (Array.isArray(j) ? j : [j]);
      for (const n of nodes) {
        const t = [].concat(n['@type']).join('/'); ldTypes.push(t); types[t] = (types[t] || 0) + 1;
        if (!j['@context'] && !n['@context']) problems.push(`${path}: LD node ${t} without @context`);
        if (t === 'Organization' && n.logo) { const lg = typeof n.logo === 'string' ? { url: n.logo } : n.logo; if (lg.width && lg.width < 112) problems.push(`${path}: Organization logo width ${lg.width} < 112`); }
        if (t === 'Article') { for (const k of ['headline', 'datePublished', 'dateModified', 'author', 'publisher', 'image']) if (!n[k]) problems.push(`${path}: Article missing ${k}`); }
        if (t === 'BreadcrumbList') { (n.itemListElement || []).forEach((it, i) => { if (it.position !== i + 1) problems.push(`${path}: breadcrumb position`); }); }
        if (t === 'FAQPage') { (n.mainEntity || []).forEach(q => { if (!q.name || !q.acceptedAnswer?.text) problems.push(`${path}: FAQ entry incomplete`); }); }
        if (t === 'ContactPage' && !n.url) problems.push(`${path}: ContactPage without url`);
      }
    } catch (e) { ldErrors++; problems.push(`${path}: JSON-LD parse error ${e.message}`); }
  }
  const links = [...h.matchAll(/<a [^>]*href="(\/[^"]*)"/g)].map(m => m[1]);
  paramLinks += links.filter(l => l.includes('?')).length;
  if (r.status !== 200) problems.push(`${path}: status ${r.status}`);
  if (canon !== loc) problems.push(`${path}: canonical ${canon}`);
  if (h1s.length !== 1) problems.push(`${path}: ${h1s.length} H1`);
  if (!title || title.length > 65 || title.length < 20) problems.push(`${path}: title length ${title?.length}`);
  if (!desc || desc.length > 165 || desc.length < 70) problems.push(`${path}: description length ${desc?.length}`);
  if (robots && /noindex/.test(robots)) problems.push(`${path}: noindex`);
  titles.set(title, (titles.get(title) || 0) + 1); descs.set(desc, (descs.get(desc) || 0) + 1);
  rows.push({ path, status: r.status, title, tlen: title?.length, dlen: desc?.length, h1: h1s, ogImg, ldTypes, paramLinks: links.filter(l => l.includes('?')).length });
}
for (const [t, n] of titles) if (n > 1) problems.push(`duplicate title x${n}: ${t}`);
for (const [d, n] of descs) if (n > 1) problems.push(`duplicate description x${n}`);
const ogDistinct = new Set(rows.map(r => r.ogImg)).size;
// 404 and retired routes
const extra = {};
for (const p of ['/nope-404/', '/insights/', '/insights/whitespace/', '/index.html', '/what-we-do']) { const r = await fetch(BASE + p, { redirect: 'manual' }); extra[p] = `${r.status} ${r.headers.get('location') || ''}`.trim(); }
const summary = { urls: locs.length, ldBlocks, ldErrors, types, paramLinksTotal: paramLinks, ogImagesDistinct: ogDistinct, extra, problems };
mkdirSync(join(here, 'out'), { recursive: true });
writeFileSync(join(here, 'out/seo.json'), JSON.stringify({ summary, rows }, null, 1));
console.log(JSON.stringify(summary, null, 1));
