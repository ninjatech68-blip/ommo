// Static CSS analysis at a git ref: per-file size, minified bundle size, and selectors that are
// redefined in more than one file (override layers). Usage: node css-layers.mjs <ref> [ref2 ...]
import { execSync } from 'node:child_process';
const sh = (c) => execSync(c, { encoding: 'utf8', maxBuffer: 64e6 });
for (const ref of process.argv.slice(2)) {
  const build = sh(`git show ${ref}:src/build.mjs`);
  const order = JSON.parse(build.match(/const cssOrder = (\[[^\]]+\])/)[1].replace(/'/g, '"'));
  const files = order.map((f) => ({ f, css: sh(`git show ${ref}:src/assets/css/${f}`) }));
  const css = files.map((x) => x.css).join('\n');
  const min = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{}:;,>])\s*/g, '$1').replace(/;}/g, '}').trim();
  const where = new Map(); let rules = 0, important = 0;
  for (const { f, css: c } of files) {
    const body = c.replace(/\/\*[\s\S]*?\*\//g, '');
    important += (body.match(/!important/g) || []).length;
    for (const m of body.matchAll(/([^{}@;]+)\{[^{}]*\}/g)) {
      rules++;
      for (const s of m[1].split(',').map((x) => x.trim().replace(/\s+/g, ' ')).filter(Boolean)) {
        if (/^(from|to|\d+%)$/.test(s)) continue;
        if (!where.has(s)) where.set(s, new Set()); where.get(s).add(f);
      }
    }
  }
  const multi = [...where.entries()].filter(([, v]) => v.size > 1);
  const deep = multi.filter(([, v]) => v.size >= 3).sort((a, b) => b[1].size - a[1].size);
  const rootRedef = files.filter((x) => /:root\s*\{/.test(x.css)).map((x) => x.f);
  console.log(JSON.stringify({ ref, files: files.length, rawBytes: css.length, minBytes: min.length, rules, selectors: where.size, selectorsIn2plusFiles: multi.length, selectorsIn3plusFiles: deep.length, important, rootBlocksIn: rootRedef,
    perFile: Object.fromEntries(files.map((x) => [x.f, x.css.length])), top: deep.slice(0, 12).map(([s, v]) => `${s} (${v.size}: ${[...v].join(' ')})`) }, null, 1));
}
