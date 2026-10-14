// Read-only extractor: pulls case-study narratives and stat cards out of the
// SOURCE repository's static HTML into a raw JSON file. It never writes to the
// source tree. Run: node tools/extract-source.mjs <path-to-source-repo>
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const source = resolve(process.argv[2] || join(here, '..', '..', 'Indegene_website'));
const out = join(here, '..', 'content', '_source', 'case-studies.raw.json');

const decode = (s) => s
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&gt;/g, '>').replace(/&lt;/g, '<')
  .replace(/&#39;|&rsquo;|&lsquo;/g, "'").replace(/&quot;|&ldquo;|&rdquo;/g, '"')
  .replace(/&mdash;/g, '—').replace(/&ndash;/g, '–').replace(/&trade;/g, '™')
  .replace(/\s+/g, ' ').trim();

const files = readdirSync(source).filter((f) => /^case-study-.*\.html$|^indegene revitalizes\.html$/.test(f));
const records = files.map((file) => {
  const html = readFileSync(join(source, file), 'utf8');
  const main = (html.match(/<main[^>]*>([\s\S]*?)<\/main>/) || [, ''])[1];
  const title = decode((main.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [, ''])[1]);
  const description = decode((html.match(/<meta name="description"\s+content="([^"]*)"/) || [, ''])[1]);

  const stats = [...main.matchAll(/oco-stat-col__num">([\s\S]*?)<\/div>\s*<div class="oco-stat-col__text">([\s\S]*?)<\/div>/g)]
    .map((m) => ({ value: decode(m[1]), label: decode(m[2]) }));

  // Narrative: walk headings, paragraphs and list items in document order.
  const body = main.replace(/<div class="oco-outcomes-stats[\s\S]*$/, '');
  const sections = [];
  let current = null;
  for (const m of body.matchAll(/<(h2|h3|p|li)[^>]*>([\s\S]*?)<\/\1>/g)) {
    const text = decode(m[2]);
    if (!text) continue;
    if (m[1] === 'h2' || m[1] === 'h3') {
      current = { heading: text, blocks: [] };
      sections.push(current);
    } else if (current) {
      current.blocks.push({ type: m[1] === 'li' ? 'li' : 'p', text });
    }
  }
  return { sourceFile: file, title, description, stats, sections };
});

writeFileSync(out, JSON.stringify(records, null, 2));
console.log(`Extracted ${records.length} case studies from ${source} -> ${out}`);
