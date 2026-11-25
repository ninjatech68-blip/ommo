// Static site build.
//   node src/build.mjs                      review build (placeholders + verify flags visible, noindex)
//   node src/build.mjs --production         production build; fails if placeholders or verify flags remain
//   node src/build.mjs --production --allow-placeholders   production rendering for preview only
//   node src/build.mjs --production --netlify-review       static review copy in review-netlify/ (Netlify Drop):
//       production content, but every page noindex with a review banner, forms and the partner sign-in switched off,
//       no analytics or CSP reporting, no sitemap, no .br/.gz copies. dist/ is not touched.
// Generated reports (CONTENT-STATUS.md, nginx-site.conf) go to reports/ (git-ignored), or OMMO_REPORTS_DIR.
// A build into the live site folder (dist/, or SITE_DIR when it names this output) takes
// DATA_DIR/publish.lock first, the same lock the admin publish uses, and exits with code 5 while it is held.
import { assertRuntime } from '../server/runtime-check.mjs';
import { acquireLock, describeLock } from '../server/publish.mjs';
import { mkdirSync, rmSync, writeFileSync, readFileSync, copyFileSync, readdirSync, statSync, renameSync, existsSync, utimesSync } from 'node:fs';
import { join, dirname, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { brotliCompress, gzip, constants as zc } from 'node:zlib';
import { promisify } from 'node:util';
import { loadContent } from './lib/content.mjs';
import { resolveContentSource } from './lib/content-source.mjs';
import { imageSize } from './lib/image-size.mjs';
import { html, escape } from './lib/html.mjs';
import { makePdf } from './lib/pdf.mjs';
import { FORMS, SOLUTION_OPTIONS, LEGACY_TOPIC_ALIASES } from './lib/form-schema.mjs';
import { setMode, setPreview, setStaticReview, isPreview, isReview, getVerifyFlags, resetIds } from './templates/components.mjs';
import { layout, seoWarnings } from './templates/layout.mjs';
import * as H from './templates/pages-home.mjs';
import * as S from './templates/pages-services.mjs';
import * as O from './templates/pages-org.mjs';
import * as P from './templates/pages-proof.mjs';
import * as E from './templates/pages-evaluate.mjs';
import { nginxSiteConf } from './lib/nginx-conf.mjs';

assertRuntime();

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// OMMO_OUT=name builds into .out-name/ (isolated output for parallel work); default is dist/.
// OMMO_OUT_DIR=/absolute/path builds into that folder instead (used by the admin publish pipeline).
// Content source (src/lib/content-source.mjs): CONTENT_DIR=/absolute/path if set (the admin exports drafts there);
// otherwise the PUBLISHED content in DATA_DIR/ommo.db when the admin database exists, so a hand-run build never
// overwrites admin edits; otherwise content/*.json (the seed). CONTENT_SOURCE=files forces content/, =db requires the database.
// MEDIA_DIR: uploaded case images (default DATA_DIR/uploads/media), copied into assets/uploads/ with hashed names.
// --netlify-review always builds into review-netlify/ (OMMO_OUT and OMMO_OUT_DIR are ignored), never into dist/.
const NETLIFY_REVIEW = process.argv.includes('--netlify-review');
if (NETLIFY_REVIEW && !process.argv.includes('--production')) { console.error('--netlify-review needs --production (it renders the production site).'); process.exit(1); }
const OUT_DIR = !NETLIFY_REVIEW && process.env.OMMO_OUT_DIR ? resolve(process.env.OMMO_OUT_DIR) : null;
const OUT = NETLIFY_REVIEW ? 'review-netlify' : OUT_DIR ? basename(OUT_DIR) : process.env.OMMO_OUT ? `.out-${process.env.OMMO_OUT.replace(/[^a-z0-9-]/gi, '')}` : 'dist';
const ISOLATED = !!OUT_DIR || OUT !== 'dist';
const FINAL = OUT_DIR || join(ROOT, OUT);
const DIST = `${FINAL}.tmp`;           // built here, swapped in only on success
const PRIVATE = OUT_DIR ? `${OUT_DIR}.private` : join(ROOT, ISOLATED ? `${OUT}.private` : 'private');   // gated files: never inside the web root
const args = new Set(process.argv.slice(2));
const DATA_DIR = resolve(process.env.DATA_DIR || join(ROOT, 'local-data'));
// Generated reports: never into docs/ (hand-written only). Written by builds into dist/, or anywhere OMMO_REPORTS_DIR says.
const REPORTS = process.env.OMMO_REPORTS_DIR ? resolve(process.env.OMMO_REPORTS_DIR) : (!ISOLATED ? join(ROOT, 'reports') : null);
// One writer to the live site at a time (engineering audit P1-3).
const LIVE = !ISOLATED || (!!process.env.SITE_DIR && resolve(ROOT, process.env.SITE_DIR) === resolve(FINAL));
if (LIVE && !args.has('--no-lock')) {
  const l = acquireLock(DATA_DIR, { what: 'build (src/build.mjs)' });
  if (!l.ok) { console.error(`The live site is being built or published (${describeLock(l.holder)}). Try again when it has finished; ${OUT}/ is unchanged.`); process.exit(5); }
  process.on('exit', l.release);
}
const source = resolveContentSource({ root: ROOT, env: { ...process.env, ...(args.has('--content=files') ? { CONTENT_SOURCE: 'files' } : {}) } });
if (source.cleanup) process.on('exit', source.cleanup);
const CONTENT_DIR = source.dir;
const MEDIA_DIR = process.env.MEDIA_DIR ? resolve(process.env.MEDIA_DIR) : join(resolve(process.env.DATA_DIR || join(ROOT, 'local-data')), 'uploads', 'media');
console.log(`  content source: ${source.label}`);
const production = args.has('--production');
const allowPlaceholders = args.has('--allow-placeholders');
setMode(production ? 'production' : 'review');
setPreview(production && allowPlaceholders);
setStaticReview(NETLIFY_REVIEW);
if (NETLIFY_REVIEW) console.log('  netlify-review: static review copy -> review-netlify/');

const t0 = Date.now();
const c = loadContent(CONTENT_DIR);

// Schema/content consistency: every service must be selectable as a form topic.
// A retired service still in services.json is only a warning (its value is accepted as an alias).
for (const s of c.services) {
  if (SOLUTION_OPTIONS.some((o) => o[0] === s.slug)) continue;
  if (LEGACY_TOPIC_ALIASES[s.slug]) console.warn(`  Note: services.json still lists retired service ${s.slug} (form value maps to ${LEGACY_TOPIC_ALIASES[s.slug]}).`);
  else throw new Error(`form-schema SOLUTION_OPTIONS is missing service ${s.slug}`);
}
// Every offering in content/offer.json must be a selectable topic too.
for (const g of c.offer?.groups || []) for (const it of g.items) if (!it.kind && !SOLUTION_OPTIONS.some((o) => o[0] === it.slug)) throw new Error(`form-schema SOLUTION_OPTIONS is missing offering ${it.slug}`);

rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });

// ---------------------------------------------------------------- assets
const hash = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 10);
const assetsDir = join(DIST, 'assets');
mkdirSync(join(assetsDir, 'img', 'partners'), { recursive: true });
mkdirSync(join(assetsDir, 'fonts'), { recursive: true });

const cssOrder = ['tokens.css', 'base.css', 'layout.css', 'components.css', 'pages.css', 'pages-services.css', 'pages-org.css', 'v3.css', 'blueprint.css', 'v4-offer.css', 'v4-services.css', 'v4-org.css', 'v4-proof.css', 'v4-platform.css', 'v4-viewport.css', 'v4-type.css', 'v5-kit.css', 'v5-proof.css', 'v5-hero.css'];
if (NETLIFY_REVIEW) cssOrder.push('review-netlify.css');   // banner and switched-off form styles, review copy only
const css = cssOrder.map((f) => readFileSync(join(ROOT, 'src/assets/css', f), 'utf8')).join('\n');
// The minifier below removes spaces before ":", which would turn a descendant
// selector such as ".a :focus" into ".a:focus". Warn so it can be written ".a *:focus".
{
  const risky = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^\s{};,(>+~*]\s+:[a-z-]+(?=[^{}]*\{)/g);
  if (risky) console.warn(`  CSS warning: descendant pseudo-class selectors the minifier would merge: ${[...new Set(risky)].slice(0, 5).join(' | ')}`);
}
const cssMin = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{}:;,>])\s*/g, '$1').replace(/;}/g, '}').trim();
const jsOrder = ['core.js', 'analytics.js', 'nav.js', 'ui.js', 'filter.js', 'forms.js', 'kit.js'];
const js = `(function(){'use strict';\n${jsOrder.map((f) => `// ${f}\n${readFileSync(join(ROOT, 'src/assets/js', f), 'utf8')}`).join('\n')}\n})();`;
// Fail the build on a script syntax error rather than shipping a page with no behavior.
try { new Function(js); } catch (e) { console.error('JS syntax error in the site bundle: ' + e.message); process.exit(1); }

// Fonts: each woff2 is fingerprinted; CSS references them through placeholders.
// Public site: Outfit only (24 Nov 2026). nunito-sans-latin-var.woff2 stays in src/assets/fonts for the admin and
// partner styles, which the server serves straight from that folder; the public build skips it.
const FONT_KEYS = { outfit: 'OUTFIT' };
const fontUrls = {};
for (const f of readdirSync(join(ROOT, 'src/assets/fonts')).filter((x) => x.endsWith('.woff2'))) {
  const buf = readFileSync(join(ROOT, 'src/assets/fonts', f));
  const key = Object.keys(FONT_KEYS).find((k) => f.startsWith(k));
  if (!key) continue;
  const name = `${key}.${hash(buf)}.woff2`;
  writeFileSync(join(assetsDir, 'fonts', name), buf);
  fontUrls[FONT_KEYS[key]] = `/assets/fonts/${name}`;
}
const cssFinal = cssMin.replace(/__FONT_(OUTFIT)__/g, (_, k) => fontUrls[k]);
if (/__FONT_[A-Z]+__/.test(cssFinal)) { console.error('Unknown font placeholder left in the CSS: ' + cssFinal.match(/__FONT_[A-Z]+__/)[0]); process.exit(1); }
const cssName = `site.${hash(cssFinal)}.css`;
const jsName = `site.${hash(js)}.js`;
writeFileSync(join(assetsDir, cssName), cssFinal);
writeFileSync(join(assetsDir, jsName), js);
// Motion: GSAP + ScrollTrigger (self-hosted vendor files) and the explode script, loaded only on pages with motion: true.
const motion = [['vendor', 'gsap.min.js'], ['vendor', 'ScrollTrigger.min.js'], ['js', 'explode.js']].map(([dir, f]) => {
  const buf = readFileSync(join(ROOT, 'src/assets', dir, f));
  const name = `${f.replace(/\.min\.js$|\.js$/, '')}.${hash(buf)}.js`;
  writeFileSync(join(assetsDir, name), buf);
  return `/assets/${name}`;
});
// Perf R3: no static motion <script> tags (layout.mjs renders none for an empty list). Pages with motion: true get
// <meta name="ommo-motion">, and ui.js fetches the three only on wide screens with motion allowed.
// Fonts: one preload (Outfit: body copy, banner titles and all headings since 24 Nov 2026).
const assets = { css: `/assets/${cssName}`, js: `/assets/${jsName}`, motion: [], fonts: [fontUrls.OUTFIT], font: fontUrls.OUTFIT };
const motionMeta = `<meta name="ommo-motion" content="${motion.join(' ')}">`;

// Images: top-level files plus the partners/ folder. Each is copied under its own name (admin, partner portal,
// og:image and content links keep working) and as a fingerprinted copy (name.<hash>.ext), which the server and
// _headers mark immutable. Rendered pages are rewritten to the fingerprinted URLs (fingerprint() below).
const imgUrls = {};
const copyDir = (from, to, rel) => {
  mkdirSync(to, { recursive: true });
  for (const f of readdirSync(from)) {
    const p = join(from, f);
    if (!statSync(p).isFile()) continue;
    const buf = readFileSync(p);
    copyFileSync(p, join(to, f));
    const hashed = f.replace(/\.(\w+)$/, `.${hash(buf)}.$1`);
    writeFileSync(join(to, hashed), buf);
    imgUrls[`/assets/img/${rel}${f}`] = `/assets/img/${rel}${hashed}`;
  }
};
copyDir(join(ROOT, 'src/assets/img'), join(assetsDir, 'img'), '');
copyDir(join(ROOT, 'src/assets/img/partners'), join(assetsDir, 'img', 'partners'), 'partners/');
// Only site-relative references in attributes ("/assets/img/x" or url(/assets/img/x)); absolute og:image URLs stay as they are.
const fingerprint = (markup) => markup.replace(/(["'(])(\/assets\/img\/[\w./-]+?)(?=["')])/g, (m, pre, u) => (imgUrls[u] ? pre + imgUrls[u] : m));

// Media: hero video and poster, hashed for long-term caching.
const media = {};
for (const [key, f] of [['heroWebm', 'hero.webm'], ['heroMp4', 'hero.mp4'], ['heroWebmSd', 'hero-1080.webm'], ['heroMp4Sd', 'hero-1080.mp4'], ['heroPoster', 'hero-poster.webp']]) {
  const buf = readFileSync(join(ROOT, 'src/assets/media', f));
  const name = f.replace(/\.(\w+)$/, `.${hash(buf)}.$1`);
  mkdirSync(join(assetsDir, 'media'), { recursive: true });
  writeFileSync(join(assetsDir, 'media', name), buf);
  media[key] = `/assets/media/${name}`;
}
c.media = media;

// Uploaded case images (admin): copied from MEDIA_DIR with a content hash in the name.
for (const k of c.cases) {
  if (!k.image?.media) continue;
  const id = String(k.image.media);
  const found = /^[a-f0-9]{24}$/.test(id) && existsSync(MEDIA_DIR) ? readdirSync(MEDIA_DIR).find((f) => new RegExp(`^${id}\\.(png|jpg|webp)$`).test(f)) : null;
  if (!found || !k.image.alt) {
    const msg = `case ${k.slug}: image ${id} ${found ? 'has no alt text' : `not found in ${MEDIA_DIR}`}`;
    if (production) { console.error(`Build failed: ${msg}`); process.exit(1); }
    console.warn(`  Warning: ${msg} (image left out)`);
    delete k.image;
    continue;
  }
  const buf = readFileSync(join(MEDIA_DIR, found));
  const size = imageSize(buf) || {};
  const name = found.replace(/\.(\w+)$/, `.${hash(buf)}.$1`);
  mkdirSync(join(assetsDir, 'uploads'), { recursive: true });
  writeFileSync(join(assetsDir, 'uploads', name), buf);
  k.image = { ...k.image, src: `/assets/uploads/${name}`, width: size.width || null, height: size.height || null };
}

// ---------------------------------------------------------------- pages
// Each page is defined lazily so the id counter restarts per page: ids stay
// stable when pages are added or reordered, and ids referenced by aria-* are
// generated in the same pass as the markup that uses them.
const pages = [];
const redirectSources = new Set(Object.keys(c.redirects.map));
const add = (path, key, define) => {
  if (redirectSources.has(path)) return;          // retired URL: served as a 301, never rendered
  resetIds();
  pages.push({ path, key, ...define() });
};
// Insights stay out of the index and the sitemap until they are approved.
const isDraft = (a) => !/^(approved|published)$/i.test(String(a.status || '').trim());
add('/', 'home', () => H.home(c));
// What we do, EventOps, AI
add('/what-we-do/', 'services', () => S.servicesIndex(c));
c.services.filter((x) => !x.href).forEach((x) => add(`/what-we-do/${x.slug}/`, 'service', () => S.servicePage(c, x)));
add('/eventops/', 'eventops', () => S.eventopsPage(c));
add('/ai/', 'ai', () => S.aiPage(c));
// Who we serve, How we work, About
add('/who-we-serve/', 'industries', () => O.whoWeServe(c));
c.industries.forEach((i) => add(`/who-we-serve/${i.slug}/`, 'industry', () => O.industryPage(c, i)));
add('/how-we-work/', 'how', () => O.howWeWork(c));
add('/about/', 'about', () => O.aboutPage(c));
// Insights & proof (/case-studies/outcomes/ is folded into /case-studies/ and redirected)
add('/case-studies/', 'proof', () => P.proofIndex(c));
if (typeof P.outcomesPage === 'function') add('/case-studies/outcomes/', 'outcomes', () => P.outcomesPage(c));
c.cases.forEach((k) => add(`/case-studies/${k.slug}/`, 'case', () => P.casePage(c, k)));
add('/insights/', 'insights', () => P.insightsIndex(c));
c.insights.forEach((a) => add(`/insights/${a.slug}/`, 'insight', () => ({ ...P.insightPage(c, a), ...(isDraft(a) ? { noindex: true } : {}) })));
// Evaluate and contact
add('/rfp/', 'rfp', () => E.rfpPage(c));
add('/trust/', 'trust', () => E.trustPage(c));
add('/contact/', 'contact', () => E.contactPage(c));
add('/thanks/', 'thanks', () => E.thanksPage(c));
// /privacy/ redirects to the Indegene Privacy Policy. /cookies/ stays: it documents this site's own storage.
['privacy', 'cookies'].forEach((k) => add(`/${k}/`, 'legal', () => E.legalPage(c, k)));
add('/404.html', 'notfound', () => E.notFoundPage(c));
add('/partner-access/', 'partner-access', () => E.partnerAccessPage(c));
if (!production) add('/design-system/', 'design-system', () => E.designSystemPage(c));   // internal tool: review builds only

const outFile = (path) => (path.endsWith('.html') ? join(DIST, path) : join(DIST, path, 'index.html'));
const rendered = new Map();
for (const page of pages) {
  let markup = fingerprint(String(layout(c, assets, page)));
  if (page.motion) markup = markup.replace('</head>', `${motionMeta}\n</head>`);
  rendered.set(page.path, markup);
}
if (seoWarnings.length) console.warn(`  SEO notes (${seoWarnings.length}, not blocking):\n    ${seoWarnings.join('\n    ')}`);

// ---------------------------------------------------------------- downloads
const dlDir = join(DIST, 'downloads');
const privateDir = join(PRIVATE, 'downloads');
rmSync(privateDir, { recursive: true, force: true });
mkdirSync(dlDir, { recursive: true });
mkdirSync(privateDir, { recursive: true });
// A preview build renders production markup with unverified content, so its PDF keeps a banner too.
const reviewBanner = isReview() ? 'DRAFT - LOCAL REVIEW BUILD - verify all figures before external use'
  : isPreview() ? 'PREVIEW - NOT FOR DISTRIBUTION - figures not yet verified' : null;
for (const d of c.resources.downloads) {
  if (d.placeholder) continue;
  let pdf;
  if (d.generated) {
    const blocks = [
      { type: 'h1', text: 'Case-study compendium' },
      { type: 'meta', text: `Omnichannel Marketing & Media Operations, a practice of Indegene - ${c.cases.length} programs with measured outcomes` },
      { type: 'p', text: `Incremental sales documented across ${c.totals.incrementalPrograms} programs: $${c.totals.incrementalUsdM.toFixed(1)}M. This is a total of figures reported by each program; measurement methods differ by program, so the figures are not directly comparable. Clients are not named for confidentiality.` },
    ];
    for (const k of c.cases) {
      blocks.push({ type: 'h2', text: k.title });
      blocks.push({ type: 'meta', text: `${k.therapyArea} - ${k.stage} - ${k.client}` });
      blocks.push({ type: 'p', text: `Headline: ${k.headline.map((m) => `${m.value} ${m.label}`).join('; ')}.` });
      blocks.push({ type: 'p', text: k.context });
      k.approach.forEach((a) => blocks.push({ type: 'li', text: a }));
      (k.delivered || []).forEach((d) => blocks.push({ type: 'li', text: `Delivered: ${d}` }));
      k.results.forEach((r) => blocks.push({ type: 'li', text: `Result: ${r}` }));
    }
    pdf = makePdf({ title: 'Omnichannel Marketing & Media Operations - Case-study compendium', banner: reviewBanner, blocks });
  } else {
    pdf = makePdf({
      title: `Omnichannel Marketing & Media Operations - ${d.title}`,
      banner: 'PLACEHOLDER DOCUMENT - content to be supplied',
      blocks: [
        { type: 'h1', text: d.title },
        { type: 'p', text: d.description },
        { type: 'h2', text: 'This is a placeholder' },
        { type: 'p', text: `The approved version of this document will be supplied by ${d.owner}. It is generated by the local build so the download journey can be tested end to end.` },
      ],
    });
  }
  writeFileSync(join(d.gate === 'open' ? dlDir : privateDir, d.file), pdf);
}

// ---------------------------------------------------------------- content status (placeholders + verify flags)
const status = [];
for (const [path, markup] of rendered) {
  for (const m of markup.matchAll(/data-placeholder="([^"]*)" data-owner="([^"]*)"/g)) status.push({ kind: 'placeholder', path, text: m[1], owner: m[2] });
  for (const m of markup.matchAll(/data-verify="([^"]*)"/g)) status.push({ kind: 'verify', path, text: m[1] });
}
// Verify notes that live in content/*.json but are not rendered through verify()
// (unused testimonials, per-badge wording, ...). They count toward the gate too,
// so a note is cleared only by deleting it after sign-off.
const contentNotes = [];
const collectNotes = (node, where) => {
  if (Array.isArray(node)) node.forEach((x, i) => collectNotes(x, `${where}[${i}]`));
  else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) {
    if (k === 'verify' && typeof v === 'string' && v.trim()) contentNotes.push({ text: v, where });
    else if (k === 'flags' && v && typeof v === 'object' && !Array.isArray(v)) {
      for (const [fk, fv] of Object.entries(v)) if (typeof fv === 'string' && fv.trim()) contentNotes.push({ text: fv, where: `${where}.flags.${fk}` });
    } else collectNotes(v, `${where}.${k}`);
  }
};
for (const f of readdirSync(CONTENT_DIR).filter((x) => x.endsWith('.json'))) collectNotes(JSON.parse(readFileSync(join(CONTENT_DIR, f), 'utf8')), f.replace(/\.json$/, ''));
const renderedNotes = new Set(getVerifyFlags());
for (const n of contentNotes) if (!renderedNotes.has(n.text)) status.push({ kind: 'verify', path: `(not rendered) content/${n.where}`, text: escape(n.text) });
const uniq = (list) => [...new Map(list.map((x) => [`${x.kind}|${x.text}`, { ...x, pages: list.filter((y) => y.kind === x.kind && y.text === x.text).map((y) => y.path) }])).values()];
const items = uniq(status);
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const md = [
  '# Content status', '', `Generated by \`src/build.mjs\` (${production ? 'production' : 'review'} build). Do not edit by hand.`, '',
  `- Placeholders (content that does not exist yet): **${items.filter((i) => i.kind === 'placeholder').length}**`,
  `- Verification flags (real content needing confirmation): **${items.filter((i) => i.kind === 'verify').length}**`, '',
  '| Type | Owner | Item | Pages |', '|---|---|---|---|',
  ...items.sort((a, b) => a.kind.localeCompare(b.kind) || (a.owner || '').localeCompare(b.owner || '')).map((i) => `| ${i.kind} | ${i.owner || '-'} | ${decode(i.text).replace(/\|/g, '/')} | ${[...new Set(i.pages)].slice(0, 4).join(', ')}${new Set(i.pages).size > 4 ? ` +${new Set(i.pages).size - 4}` : ''} |`),
].join('\n');
if (REPORTS) { mkdirSync(REPORTS, { recursive: true }); writeFileSync(join(REPORTS, 'CONTENT-STATUS.md'), md + '\n'); }

if (isReview()) {
  const reviewPage = {
    path: '/__review/', key: 'review', title: 'Content status', description: 'Placeholders and verification flags in this build.', noindex: true, stickyCta: false,
    body: html`<section class="hero hero--page"><div class="container"><p class="eyebrow">Internal</p><h1>Content status</h1><p class="lede">${items.filter((i) => i.kind === 'placeholder').length} placeholders and ${items.filter((i) => i.kind === 'verify').length} verification flags must be resolved before a production build will pass.</p></div></section>
    <section class="section section--flush"><div class="container"><div class="table-wrap" tabindex="0" role="region" aria-label="Content status"><table class="table"><thead><tr><th scope="col">Type</th><th scope="col">Owner</th><th scope="col">Item</th><th scope="col">Pages</th></tr></thead><tbody>
    ${items.map((i) => html`<tr><td><span class="status status--${i.kind === 'verify' ? 'warn' : 'bad'}">${i.kind}</span></td><td>${i.owner || '-'}</td><td>${decode(i.text)}</td><td><ul class="link-list">${[...new Set(i.pages)].map((p) => (p.startsWith('/') ? html`<li><a href="${p}">${p}</a></li>` : html`<li>${p}</li>`))}</ul></td></tr>`)}
    </tbody></table></div></div></section>`,
  };
  rendered.set('/__review/', fingerprint(String(layout(c, assets, reviewPage))));
}

// Verify flags are not rendered in production, so count them from the registry the components fill,
// plus content notes that never pass through verify().
const unrenderedNotes = new Set(contentNotes.filter((n) => !renderedNotes.has(n.text)).map((n) => n.text));
const verifyCount = production ? new Set([...getVerifyFlags(), ...unrenderedNotes]).size : items.filter((i) => i.kind === 'verify').length;
const placeholderCount = items.filter((i) => i.kind === 'placeholder').length;
if (production && !allowPlaceholders && placeholderCount + verifyCount > 0) {
  rmSync(DIST, { recursive: true, force: true });
  console.error(`\nProduction build blocked: ${placeholderCount} placeholders and ${verifyCount} verification flags unresolved (run a review build to list them in reports/CONTENT-STATUS.md). ${OUT}/ was left unchanged.`);
  process.exit(2);
}

// ---------------------------------------------------------------- link check
const routes = new Set([...rendered.keys()]);
const files = new Set();
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.add('/' + p.slice(DIST.length + 1).replace(/\\/g, '/')); } };
const broken = [];
const toRedirect = [];
for (const [path, markup] of rendered) {
  for (const m of markup.matchAll(/(?:href|src)="(\/[^"#?]*)(?:[?#][^"]*)?"/g)) {
    const target = m[1];
    if (target.startsWith('/api/') || target.startsWith('/assets/') || target.startsWith('/downloads/')) continue;
    // A link to a retired URL still works (301), but the page owner should update it.
    if (!routes.has(target) && redirectSources.has(target)) toRedirect.push(`${path} -> ${target} (redirects to ${c.redirects.map[target]})`);
    else if (!routes.has(target)) broken.push(`${path} -> ${target}`);
  }
  for (const m of markup.matchAll(/href="#([^"]+)"/g)) {
    if (m[1] && !markup.includes(`id="${m[1]}"`)) broken.push(`${path} -> #${m[1]} (missing anchor)`);
  }
}
for (const [path, markup] of rendered) {
  for (const m of markup.matchAll(/href="(\/[^"#?]+)#([^"]+)"/g)) {
    const target = rendered.get(m[1]);
    if (target && !target.includes(`id="${m[2]}"`)) broken.push(`${path} -> ${m[1]}#${m[2]} (missing anchor)`);
  }
}
// Redirect targets: every internal target must be a rendered page (no chains), and a
// #fragment in the target must name an id on that page, so the 301 lands on the right section.
for (const [from, to] of Object.entries(c.redirects.map)) {
  if (!to.startsWith('/')) continue;
  const [pathPart, frag] = to.split('#');
  const targetPath = pathPart.split('?')[0];
  if (redirectSources.has(targetPath)) broken.push(`redirect ${from} -> ${to} (target is itself redirected; no chains)`);
  else if (!routes.has(targetPath)) broken.push(`redirect ${from} -> ${to} (target page is not built)`);
  else if (frag && !rendered.get(targetPath).includes(`id="${frag}"`)) broken.push(`redirect ${from} -> ${to} (missing anchor #${frag} on the target page)`);
}
if (toRedirect.length) console.warn(`  Links to redirected URLs (${new Set(toRedirect).size}, not blocking; update them):\n    ${[...new Set(toRedirect)].slice(0, 20).join('\n    ')}`);
if (broken.length && process.env.OMMO_LINKS_WARN) {
  console.warn(`  Warning: ${new Set(broken).size} broken internal links/anchors (OMMO_LINKS_WARN set; the default build fails on these).`);
} else if (broken.length) {
  rmSync(DIST, { recursive: true, force: true });
  console.error(`Broken internal links:\n  ${[...new Set(broken)].join('\n  ')}`);
  process.exit(3);
}

// ---------------------------------------------------------------- write
for (const [path, markup] of rendered) {
  const f = outFile(path);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, markup);
}

// sitemap + robots
const indexable = pages.filter((p) => !p.noindex && !['/404.html', '/design-system/', '/thanks/'].includes(p.path));
// <lastmod>: layout() sets p.lastmod (YYYY-MM-DD) from the content's publish dates (src/lib/seo.mjs), never the build date.
// The static review copy has no sitemap and a robots.txt that disallows everything.
if (!NETLIFY_REVIEW) writeFileSync(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexable.map((p) => `  <url><loc>${c.site.baseUrl}${p.path}</loc>${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
writeFileSync(join(DIST, 'robots.txt'), NETLIFY_REVIEW ? 'User-agent: *\nDisallow: /\n# Review copy: not for indexing.\n'
  : isReview() || isPreview()
  ? 'User-agent: *\nDisallow: /\n# Review build: not for indexing.\n'
  : `User-agent: *\nDisallow: /api/\nDisallow: /thanks/\nSitemap: ${c.site.baseUrl}/sitemap.xml\n`);

// redirects: content map + every source case-study file
const redirects = { ...c.redirects.map };
for (const k of c.cases) if (k.sourceFile) redirects['/' + encodeURI(k.sourceFile)] = `/case-studies/${k.slug}/`;
writeFileSync(join(DIST, '_redirects.json'), JSON.stringify(redirects, null, 2));
const backend = process.env.BACKEND_URL;
if (!backend) console.warn('  Note: BACKEND_URL not set, so _redirects has no /api proxy rule (forms need the Node server on static hosts).');
writeFileSync(join(DIST, '_redirects'), Object.entries(redirects).map(([a, b]) => `${a} ${b} 301`).join('\n') + (backend ? `\n/api/* ${backend.replace(/\/$/, '')}/api/:splat 200` : '') + '\n');

// security headers for static hosts (mirrors server/security-headers.mjs)
const { SECURITY_HEADERS: SH, HTTPS_ONLY_HEADERS, REPORTING_ENDPOINTS } = await import('../server/security-headers.mjs');
const SECURITY_HEADERS = { ...SH, ...HTTPS_ONLY_HEADERS };
if (NETLIFY_REVIEW) {
  // No /api on a static host: drop CSP reporting (report-uri, report-to) and the report-only policy, which exists
  // only to report; tell crawlers not to index anything.
  SECURITY_HEADERS['Content-Security-Policy'] = SECURITY_HEADERS['Content-Security-Policy'].split(/;\s*/).filter((d) => !/^report-(uri|to)\b/.test(d)).join('; ');
  delete SECURITY_HEADERS['Content-Security-Policy-Report-Only'];
  SECURITY_HEADERS['X-Robots-Tag'] = 'noindex, nofollow';
}
writeFileSync(join(DIST, '_headers'), `/*\n${Object.entries(SECURITY_HEADERS).map(([k, v]) => `  ${k}: ${v}`).join('\n')}\n/assets/site.*\n  Cache-Control: public, max-age=31536000, immutable\n/assets/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n/assets/media/*\n  Cache-Control: public, max-age=31536000, immutable\n${Object.values(imgUrls).map((u) => `${u}\n  Cache-Control: public, max-age=31536000, immutable\n`).join('')}${motion.map((m) => `${m}\n  Cache-Control: public, max-age=31536000, immutable\n`).join('')}`);
// Full nginx site config (TLS, HTTP/2, static + proxied routes, body limits, redirects). Reference copy: deploy/nginx.conf.
if (REPORTS) writeFileSync(join(REPORTS, 'nginx-site.conf'), nginxSiteConf({ headers: SECURITY_HEADERS, reportingEndpoints: REPORTING_ENDPOINTS, redirects, serverName: new URL(c.site.baseUrl).host }));

// Swap the finished build into place only now that every check has passed.
// Rename the old build aside, move the new one in, then delete the old one. On
// Windows a running server can briefly lock files (EPERM/EBUSY), so each step
// retries; the live output is never deleted before its replacement is in place.
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const retry = (fn, tries = 12) => {
  for (let i = 0; ; i++) {
    try { return fn(); } catch (e) {
      if (i >= tries || !['EPERM', 'EBUSY', 'EACCES', 'ENOTEMPTY'].includes(e.code)) throw e;
      sleep(150 * (i + 1));
    }
  }
};
// Pre-compress text files (Brotli and gzip) so any host can serve them without on-the-fly work.
// The Node server picks the smallest encoding the browser accepts; nginx can use brotli_static/gzip_static.
// Brotli quality 11 for fingerprinted and static assets, 9 for HTML and other per-build files (about the
// same ratio, many times faster). Results are cached by content hash (OMMO_CACHE_DIR, else
// DATA_DIR/cache/compress when DATA_DIR is set, else .cache/compress), so an unchanged file is never
// compressed twice. Compression runs in parallel on the libuv thread pool. The same walk hashes every
// output file into a build id (private build-info.json, reported by /readyz).
const buildHash = createHash('sha256');
{
  const TEXT = /\.(html|css|js|svg|xml|txt|json|webmanifest)$/;
  const ASSETS = join(DIST, 'assets');
  const CACHE = process.env.OMMO_CACHE_DIR ? resolve(process.env.OMMO_CACHE_DIR) : process.env.DATA_DIR ? join(DATA_DIR, 'cache', 'compress') : join(ROOT, '.cache', 'compress');
  const br = promisify(brotliCompress), gz = promisify(gzip);
  let raw = 0, brBytes = 0, n = 0, hits = 0;
  const cached = async (key, make) => {
    const p = join(CACHE, key.slice(0, 2), key);
    try {
      const out = readFileSync(p);
      try { const t = new Date(); utimesSync(p, t, t); } catch { /* read-only cache */ }
      hits++;
      return out;
    } catch { /* miss */ }
    const out = await make();
    try { mkdirSync(dirname(p), { recursive: true }); const tmp = `${p}.${process.pid}.tmp`; writeFileSync(tmp, out); renameSync(tmp, p); } catch { /* the cache is best effort */ }
    return out;
  };
  const all = [];
  const walk = (d) => { for (const f of readdirSync(d).sort()) { const p = join(d, f); const st = statSync(p); if (st.isDirectory()) walk(p); else all.push({ p, f, size: st.size }); } };
  walk(DIST);
  const jobs = [];
  for (const { p, f, size } of all) {
    const buf = readFileSync(p);
    const sha = createHash('sha256').update(buf).digest('hex');
    buildHash.update(`${p.slice(DIST.length + 1).replace(/\\/g, '/')}\0${sha}\n`);
    if (NETLIFY_REVIEW || !TEXT.test(f) || size < 1024) continue;   // Netlify compresses on its own
    const quality = !f.endsWith('.html') && p.startsWith(ASSETS) ? 11 : 9;
    jobs.push(async () => {
      const [b1, g1] = await Promise.all([
        cached(`${sha}.q${quality}.br`, () => br(buf, { params: { [zc.BROTLI_PARAM_QUALITY]: quality, [zc.BROTLI_PARAM_SIZE_HINT]: buf.length } })),
        cached(`${sha}.9.gz`, () => gz(buf, { level: 9 })),
      ]);
      writeFileSync(p + '.br', b1); writeFileSync(p + '.gz', g1);
      raw += buf.length; brBytes += b1.length; n++;
    });
  }
  const tc = Date.now();
  let next = 0;
  await Promise.all(Array.from({ length: 8 }, async () => { while (next < jobs.length) await jobs[next++](); }));
  console.log(`  Pre-compressed ${n} text files: ${(raw / 1024).toFixed(0)} KB -> ${(brBytes / 1024).toFixed(0)} KB (Brotli) in ${Date.now() - tc} ms; ${hits} of ${n * 2} from the cache`);
  // Drop cache entries unused for 30 days (checked at most once a day).
  try {
    const mark = join(CACHE, '.pruned');
    if (!existsSync(mark) || Date.now() - statSync(mark).mtimeMs > 864e5) {
      const cutoff = Date.now() - 30 * 864e5;
      for (const d of readdirSync(CACHE)) {
        const dp = join(CACHE, d);
        if (!statSync(dp).isDirectory()) continue;
        for (const e of readdirSync(dp)) if (statSync(join(dp, e)).mtimeMs < cutoff) rmSync(join(dp, e), { force: true });
      }
      writeFileSync(mark, String(Date.now()));
    }
  } catch { /* best effort */ }
}
const OLD = `${FINAL}.old-${process.pid}`;
const hadFinal = existsSync(FINAL);
if (hadFinal) retry(() => renameSync(FINAL, OLD));
try { retry(() => renameSync(DIST, FINAL)); } catch (e) {
  if (hadFinal && !existsSync(FINAL)) renameSync(OLD, FINAL);   // put the previous build back
  console.error(`Could not move the new build into ${OUT}/ (${e.code}). The previous build is unchanged; the new one is in ${OUT}.tmp/.`);
  process.exit(4);
}
if (hadFinal) { try { retry(() => rmSync(OLD, { recursive: true, force: true })); } catch { console.warn(`  Could not remove the previous build at ${OLD}; delete it manually.`); } }
const size = (p) => statSync(join(FINAL, p)).size;
// Build identity for /readyz and the runbook (in the private folder, never served).
const buildInfo = { buildId: buildHash.digest('hex').slice(0, 16), mode: production ? (allowPlaceholders ? 'production-preview' : 'production') : 'review', builtAt: new Date().toISOString(), node: process.versions.node, pages: rendered.size };
try { mkdirSync(PRIVATE, { recursive: true }); writeFileSync(join(PRIVATE, 'build-info.json'), JSON.stringify(buildInfo, null, 2) + '\n'); } catch (e) { console.warn(`  Could not write build-info.json: ${e.message}`); }
console.log(`Built ${rendered.size} pages in ${Date.now() - t0} ms (${production ? 'production' : 'review'} mode), build ${buildInfo.buildId}`);
console.log(`  CSS ${(size(assets.css) / 1024).toFixed(1)} KB · JS ${(size(assets.js) / 1024).toFixed(1)} KB · font ${(size(assets.font) / 1024).toFixed(1)} KB`);
console.log(`  ${placeholderCount} placeholders, ${verifyCount} verification flags${REPORTS ? ` -> ${REPORTS === join(ROOT, 'reports') ? 'reports' : REPORTS}/CONTENT-STATUS.md` : ''}`);
console.log(`  Forms: ${Object.keys(FORMS).join(', ')}`);
