// Compare the two icon tables (components.mjs vs bp.mjs kit) by name and path data. Read-only.
import { readFileSync } from 'node:fs';
const grab = (f) => { const s = readFileSync(f, 'utf8'); const m = s.match(/const ICONS = \{([\s\S]*?)\n\};/); return Object.fromEntries([...m[1].matchAll(/^\s*([a-z0-9]+): '([^']*)'/gm)].map((x) => [x[1], x[2]])); };
const a = grab('src/templates/components.mjs'), b = grab('src/templates/bp.mjs');
const both = Object.keys(b).filter((k) => k in a);
console.log('components:', Object.keys(a).length, 'kit:', Object.keys(b).length, 'shared names:', both.length);
console.log('identical:', both.filter((k) => a[k] === b[k]).join(','));
console.log('differ:', both.filter((k) => a[k] !== b[k]).join(','));
console.log('kit-only:', Object.keys(b).filter((k) => !(k in a)).join(','));
