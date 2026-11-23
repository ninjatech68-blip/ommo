// Front-end council: HTML/CSS/JS weight per page, :4173 vs :4190 (raw + gzip). Read-only GETs.
// node:http, not fetch: undici blocks port 4190 as a "bad port".
import { gzipSync } from 'node:zlib';
import http from 'node:http';
const hosts = { live: 'http://127.0.0.1:4173', next: 'http://127.0.0.1:4190' };
const get = (u) => new Promise((res, rej) => http.get(u, (r) => { const c = []; r.on('data', (x) => c.push(x)); r.on('end', () => res({ s: r.statusCode, b: Buffer.concat(c) })); }).on('error', rej));
const sm = (await get(hosts.next + '/sitemap.xml')).b.toString();
const paths = [...sm.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]);
const out = {}; const assets = {};
for (const [k, h] of Object.entries(hosts)) {
  out[k] = {};
  for (const p of paths) {
    const { s, b } = await get(h + p);
    const t = b.toString('utf8');
    const svg = (t.match(/<svg[\s>]/g) || []).length;
    const filt = (t.match(/<filter /g) || []).length;
    const inl = (t.match(/<svg[\s\S]*?<\/svg>/g) || []).reduce((a, x) => a + x.length, 0);
    out[k][p] = { s, raw: b.length, gz: gzipSync(b).length, svg, filt, svgBytes: inl };
    for (const m of t.matchAll(/(?:href|src)="(\/assets\/[^"]+\.(?:css|js))"/g)) assets[k + m[1]] = [k, m[1]];
  }
}
const aout = {};
for (const [key, [k, a]] of Object.entries(assets)) { const { b } = await get(hosts[k] + a); aout[key] = { raw: b.length, gz: gzipSync(b).length }; }
console.log(JSON.stringify({ pages: out, assets: aout }));
