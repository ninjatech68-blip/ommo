import { readdirSync, statSync, readFileSync } from 'node:fs'; import { join } from 'node:path';
import { brotliCompressSync, gzipSync, constants as zc } from 'node:zlib';
const root = process.argv[2]; const TEXT = /\.(html|css|js|svg|xml|txt|json|webmanifest)$/; let t=0,g=0,n=0;
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); const st = statSync(p); if (st.isDirectory()) walk(p); else if (TEXT.test(f) && st.size >= 1024) { const b = readFileSync(p); let s=performance.now(); brotliCompressSync(b,{params:{[zc.BROTLI_PARAM_QUALITY]:11,[zc.BROTLI_PARAM_SIZE_HINT]:b.length}}); t+=performance.now()-s; s=performance.now(); gzipSync(b,{level:9}); g+=performance.now()-s; n++; } } };
walk(root); console.log({ files:n, brotliMs: Math.round(t), gzipMs: Math.round(g) });
