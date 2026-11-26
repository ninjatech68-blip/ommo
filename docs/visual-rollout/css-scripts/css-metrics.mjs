// CSS consolidation (Nov 2026): size and structure metrics.
//   node css-metrics.mjs <buildDir> [cssDir=src/assets/css]
// Built CSS (assets/site.*.css): raw, Brotli (quality 11) and gzip bytes. Source: files, bytes, style rules
// (selector rules outside @keyframes), selectors, declarations.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, gzipSync, constants as zc } from 'node:zlib';
import { parse, walk } from './css-lib.mjs';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const [build, cssDir = 'src/assets/css'] = process.argv.slice(2);
const css = readdirSync(join(ROOT, build, 'assets')).find((f) => /^site\.[0-9a-f]+\.css$/.test(f));
const buf = readFileSync(join(ROOT, build, 'assets', css));
const br = brotliCompressSync(buf, { params: { [zc.BROTLI_PARAM_QUALITY]: 11 } }).length;
const gz = gzipSync(buf, { level: 9 }).length;
const order = readFileSync(join(ROOT, 'src/build.mjs'), 'utf8').match(/const cssOrder = \[([^\]]*)\]/)[1].match(/'([^']+)'/g).map((s) => s.slice(1, -1));
let rules = 0, sels = 0, decls = 0, src = 0;
for (const f of order) {
  const t = readFileSync(join(ROOT, cssDir, f), 'utf8'); src += t.length;
  walk(parse(t), (it) => { if (it.type === 'rule' && !it.ctx.some((c) => c.startsWith('@keyframes'))) { rules++; sels += it.selectors.length; decls += it.decls.length; } });
}
console.log(JSON.stringify({ build: css, raw: buf.length, brotli: br, gzip: gz, files: order.length, sourceBytes: src, rules, selectors: sels, declarations: decls }));
