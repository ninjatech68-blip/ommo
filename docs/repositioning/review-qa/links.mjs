// QA lead scratch: crawl every sitemap page, check every link/asset (internal GET, external HEAD),
// verify #fragments exist on their target, and probe old URLs / params / anchors.
// node docs/repositioning/review-qa/links.mjs > out
const BASE = 'http://127.0.0.1:4173';
const sm = await (await fetch(BASE + '/sitemap.xml')).text();
const pages = [...sm.matchAll(/<loc>https:\/\/ommo\.indegene\.com([^<]*)<\/loc>/g)].map((m) => m[1]);
// also crawl non-sitemap but linked pages
const extraPages = ['/insights/', '/404.html', '/thanks/', '/cookies/', '/partner-access/'];
const htmlCache = new Map();
async function get(path) {
  if (htmlCache.has(path)) return htmlCache.get(path);
  const r = await fetch(BASE + path, { redirect: 'manual' });
  const body = r.headers.get('content-type')?.includes('html') ? await r.text() : (await r.arrayBuffer(), '');
  const v = { status: r.status, location: r.headers.get('location'), body, ct: r.headers.get('content-type') };
  htmlCache.set(path, v);
  return v;
}
const ids = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const internal = new Map(); // url -> Set(fromPage)
const external = new Map();
const problems = [];
const allPages = [...new Set([...pages, ...extraPages])];
const queue = [...allPages];
const seen = new Set();
while (queue.length) {
  const p = queue.shift();
  if (seen.has(p)) continue; seen.add(p);
  const r = await get(p);
  if (r.status !== 200) { problems.push(`PAGE ${p} -> ${r.status} ${r.location || ''}`); continue; }
  const refs = [...r.body.matchAll(/\s(?:href|src|data-webm|data-mp4|data-poster|poster|action)="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  const srcsets = [...r.body.matchAll(/\ssrcset="([^"]+)"/g)].flatMap((m) => m[1].split(',').map((s) => s.trim().split(/\s+/)[0]));
  for (const ref of [...refs, ...srcsets]) {
    if (/^(mailto:|tel:|javascript:|data:)/.test(ref)) continue;
    if (ref.startsWith('#')) { if (ref.length > 1 && !ids(r.body).has(ref.slice(1))) problems.push(`FRAGMENT ${p} links ${ref}: no such id on page`); continue; }
    let u; try { u = new URL(ref, BASE + p); } catch { problems.push(`BADURL ${p} ${ref}`); continue; }
    if (u.origin === BASE || u.origin === 'https://ommo.indegene.com') {
      const key = u.pathname + u.search + u.hash;
      if (!internal.has(key)) internal.set(key, new Set());
      internal.get(key).add(p);
      // crawl non-sitemap internal html pages too
      if (!/\.[a-z0-9]+$/i.test(u.pathname) && u.pathname.endsWith('/') && !u.pathname.startsWith('/api') && !seen.has(u.pathname)) queue.push(u.pathname);
    } else if (/^https?:/.test(u.protocol)) {
      if (!external.has(u.href)) external.set(u.href, new Set());
      external.get(u.href).add(p);
    }
  }
}
// internal checks
for (const [key, from] of internal) {
  const u = new URL(key, BASE);
  if (u.pathname === '/api/leads') continue;
  const r = await get(u.pathname + u.search);
  const f = [...from].slice(0, 3).join(', ');
  if (r.status === 301 || r.status === 302) problems.push(`INTERNAL-REDIRECT ${key} -> ${r.status} ${r.location} (from ${f})`);
  else if (r.status !== 200) problems.push(`INTERNAL ${key} -> ${r.status} (from ${f})`);
  else if (u.hash && u.hash.length > 1 && r.body && !ids(r.body).has(decodeURIComponent(u.hash.slice(1)))) problems.push(`FRAGMENT ${key}: no id "${u.hash.slice(1)}" on target (from ${f})`);
}
// topic values on contact links
const contact = (await get('/contact/')).body;
const topicVals = new Set([...contact.matchAll(/name="topic"[^>]*value="([^"]+)"|value="([^"]+)"[^>]*name="topic"/g)].map((m) => m[1] || m[2]));
for (const key of internal.keys()) {
  const u = new URL(key, BASE);
  const t = u.searchParams.get('topic');
  if (t && !topicVals.has(t)) problems.push(`TOPIC ${key}: topic "${t}" not a contact option`);
}
console.log('Pages crawled:', seen.size, '| internal refs:', internal.size, '| external:', external.size);
console.log('Contact topic options:', [...topicVals].join(','));
console.log('\n== PROBLEMS ==\n' + (problems.join('\n') || 'none'));
// external HEAD, sequential, gentle
console.log('\n== EXTERNAL ==');
for (const [href, from] of external) {
  let out;
  try {
    const ctl = AbortSignal.timeout(10000);
    let r = await fetch(href, { method: 'HEAD', redirect: 'manual', signal: ctl });
    out = `${r.status}${r.headers.get('location') ? ' -> ' + r.headers.get('location') : ''}`;
  } catch (e) { out = 'ERR ' + (e.cause?.code || e.name); }
  console.log(`${out}\t${href}\t(${[...from].length} pages, e.g. ${[...from][0]})`);
  await new Promise((r) => setTimeout(r, 250));
}
