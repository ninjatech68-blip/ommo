// SEO helpers (Sprint 4, content + SEO squad): content dates for Article markup and sitemap
// <lastmod>, the Organization / practice entity, first-use abbreviation expansion and the
// terminology rules that tests/qa.mjs enforces.
//
// Dates come from the admin database when it exists (read-only, nothing is written):
//   modified  = content_docs.published_at of the document (what the admin last published)
//   published = the first time the document entered the admin (content.import audit row),
//               or its published_at when there is no older record
// With CONTENT_SOURCE=files, or without a database, the modification time of content/<key>.json is
// used; when that is unknown, the build time. In the admin publish pipeline (CONTENT_DIR set), a
// document whose exported draft differs from the published copy is being published now, so its
// modified date is the build time.
import { DatabaseSync } from 'node:sqlite';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveDbFile } from './db-file.mjs';
import { imageSize } from './image-size.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const BUILD_TIME = new Date();
let cache = null;

function fromDb(dbFile) {
  if (!existsSync(dbFile)) return null;
  let db;
  try {
    db = new DatabaseSync(dbFile, { readOnly: true });
    db.exec('PRAGMA busy_timeout = 5000');
    const rows = db.prepare('SELECT key, published_json, published_at, updated_at FROM content_docs').all();
    if (!rows.length) return null;
    let firstImport = null;
    try {
      const r = db.prepare("SELECT MIN(created_at) AS t FROM audit_log WHERE action = 'content.import'").get();
      firstImport = r && r.t ? Number(r.t) : null;
    } catch { /* no audit table */ }
    const out = {};
    for (const r of rows) {
      const modified = Number(r.published_at || r.updated_at);
      out[r.key] = { published: Math.min(modified, firstImport || modified), modified, json: r.published_json };
    }
    return out;
  } catch { return null; } finally { try { db && db.close(); } catch { /* closed */ } }
}

function fileTime(dir, key) {
  const f = join(dir, `${key}.json`);
  try { return existsSync(f) ? statSync(f).mtimeMs : null; } catch { return null; }
}

// { key: { published: ms, modified: ms } } for every content document, computed once per build.
export function contentDates(env = process.env) {
  if (cache) return cache;
  const mode = String(env.CONTENT_SOURCE || 'auto').toLowerCase();
  const dataDir = resolve(env.DATA_DIR || join(ROOT, 'local-data'));
  const db = mode === 'files' ? null : fromDb(resolveDbFile(dataDir, { writer: false }));
  const seed = join(ROOT, 'content');
  const exportDir = env.CONTENT_DIR ? resolve(env.CONTENT_DIR) : null;
  cache = new Proxy({}, {
    get(_, key) {
      if (typeof key !== 'string') return undefined;
      const d = db && db[key];
      if (d) {
        let modified = d.modified;
        if (exportDir) {
          try {
            const f = join(exportDir, `${key}.json`);
            if (existsSync(f) && JSON.stringify(JSON.parse(readFileSync(f, 'utf8'))) !== JSON.stringify(JSON.parse(d.json))) modified = BUILD_TIME.getTime();
          } catch { /* unreadable export: keep the database date */ }
        }
        return { published: Math.min(d.published, modified), modified };
      }
      const t = fileTime(exportDir || seed, key) || BUILD_TIME.getTime();
      return { published: t, modified: t };
    },
  });
  return cache;
}
export const resetDates = () => { cache = null; };

// Which content documents carry the main content of each page type (page.key). The header,
// footer and menus are left out: they change every page, which is not a content change.
const DOCS_BY_KEY = {
  home: ['site', 'offer', 'services', 'case-studies', 'credentials'],
  services: ['services', 'offer', 'site'],
  service: ['services', 'case-studies', 'lifecycle', 'industries'],
  eventops: ['eventops', 'services', 'case-studies'],
  ai: ['ai', 'services'],
  industries: ['industries', 'company', 'case-studies'],
  industry: ['industries', 'case-studies', 'services'],
  how: ['lifecycle', 'company', 'services'],
  about: ['company', 'credentials'],
  proof: ['case-studies'],
  case: ['case-studies'],   // fallback only: case pages carry per-case dates (caseDates)
  rfp: ['resources', 'company', 'credentials'],
  trust: ['trust', 'credentials'],
  contact: ['site'],
  legal: ['site'],
};

const iso = (ms) => new Date(ms).toISOString();
const day = (ms) => iso(ms).slice(0, 10);

// A stored case date: an ISO timestamp, or a date alone (YYYY-MM-DD) when only the day is known.
// A day stays a day (no invented time of day). Returns null for anything unparseable.
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
function normDate(v) {
  if (typeof v !== 'string' || !v) return null;
  if (DAY_RE.test(v)) return Number.isNaN(Date.parse(`${v}T00:00:00Z`)) ? null : v;
  const t = Date.parse(v);
  return Number.isNaN(t) ? null : iso(t);
}

// Case pages are dated per case (re-audit 04 gap 2, 08 4b): addedAt is when the case entered this
// site's library, updatedAt the last change to the case itself (stamped by server/case-schema.mjs
// parseCaseForm when an admin save changes the case). Editing one case never moves another case's
// dates, and changes to other documents (industries, menus) are not changes to the case.
// A case without its own dates falls back to the case-studies document dates.
export function caseDates(k = {}) {
  const own = { published: normDate(k.addedAt), modified: normDate(k.updatedAt) };
  const doc = own.published && own.modified ? null : contentDates()['case-studies'];   // read only when needed
  const published = own.published || (doc && iso(doc.published));
  let modified = own.modified || (doc && iso(doc.modified));
  if (!published || !modified) return null;
  if (Date.parse(modified) < Date.parse(published)) modified = published;
  return { published, modified, lastmod: modified.slice(0, 10) };
}

// { published, modified } ISO strings for a page, or null when the page type has no mapping.
// A page object may carry its own dates (page.dates, for example a case page from caseDates()).
export function pageDates(page) {
  if (page.dates) return page.dates;
  const keys = DOCS_BY_KEY[page.key];
  if (!keys) return null;
  const d = contentDates();
  const list = keys.map((k) => d[k]).filter(Boolean);
  if (!list.length) return null;
  return {
    published: iso(Math.min(...list.map((x) => x.published))),
    modified: iso(Math.max(...list.map((x) => x.modified))),
    lastmod: day(Math.max(...list.map((x) => x.modified))),
  };
}

// Sitemap row. build.mjs (performance squad) calls this for each indexable page; layout() sets
// page.lastmod while rendering, so the page objects already carry it.
export const sitemapUrl = (baseUrl, p) => `  <url><loc>${baseUrl}${p.path}</loc>${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ''}</url>`;

// "12 Oct 2026"
export const displayDate = (isoString) => new Date(isoString).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

// ---------------------------------------------------------------- entity
// Indegene (the legal entity, @id on indegene.com so the parent site can use the same node) and
// the practice, a department of it with its own @id on this site. Only facts the site already states.
export function entityIds(site) {
  const base = site.baseUrl.replace(/\/$/, '');
  return {
    org: `${String(site.parentSite || 'https://www.indegene.com').replace(/\/$/, '')}/#organization`,
    practice: `${base}/#practice`,
    website: `${base}/#website`,
  };
}

const logoSizes = new Map();
function logoSize(path) {
  if (!logoSizes.has(path)) {
    let size = null;
    try { size = imageSize(readFileSync(join(ROOT, 'src', path.replace(/^\//, '')))); } catch { /* missing file: no size */ }
    logoSizes.set(path, size);
  }
  return logoSizes.get(path);
}

export function organizationLd(site) {
  const ids = entityIds(site);
  const base = site.baseUrl.replace(/\/$/, '');
  // Google wants an Organization logo of at least 112x112: the square lockup (tools/logo-image.mjs --square).
  // Width and height are read from the file itself, so the markup always matches the real image.
  const logoPath = site.logoSquare || '/assets/img/logo-square.png';
  const size = logoSize(logoPath);
  const logo = { '@type': 'ImageObject', url: `${base}${logoPath}`, ...(size ? { width: size.width, height: size.height } : {}) };
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ids.org,
    name: 'Indegene',
    url: site.parentSite,
    ...(site.legalName ? { legalName: site.legalName } : {}),
    ...(site.sameAs?.length ? { sameAs: site.sameAs } : {}),
    department: {
      '@type': 'Organization',
      '@id': ids.practice,
      name: site.practiceName || 'Omnichannel Marketing & Media Operations',
      alternateName: site.brand || 'OMMO',
      url: `${base}/`,
      logo,
      description: site.positioning,
      parentOrganization: { '@id': ids.org },
    },
  };
}

// ---------------------------------------------------------------- abbreviations
// Expanded inline on first use in each page's running text (p, li, dd), never in headings, links,
// buttons, figures or labels. Later uses on the page stay short.
export const ABBREVIATIONS = [
  ['HCPs', 'healthcare professionals'],
  ['HCP', 'healthcare professional'],
  ['NBRx', 'new-to-brand prescriptions'],
  ['TRx', 'total prescriptions'],
  ['NPI', 'National Provider Identifier'],
  ['LOE', 'loss of exclusivity'],
];
const SKIP_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'a', 'button', 'summary', 'script', 'style', 'svg', 'code', 'abbr', 'title', 'dt', 'th', 'label', 'option', 'select', 'textarea', 'figcaption', 'strong']);
const SKIP_CLASS = /\b(stat|tile|chip|tag|badge|kicker|label|metric|crumb|btn|offer-card|mega|tip|term|snapshot|proof-chip|case-tile|visually-hidden|h-label|lead|org-case)/;
const PROSE = new Set(['p', 'li', 'dd']);
const VOID = new Set(['br', 'img', 'input', 'meta', 'link', 'hr', 'source', 'wbr', 'col', 'area', 'base', 'embed', 'track', 'param']);

// Returns the markup with the first prose use of each abbreviation expanded:
// "HCPs" -> "healthcare professionals (HCPs)". An abbreviation already explained in the same
// text node (followed by "(" or preceded by its expansion) is left alone.
export function expandAbbreviations(markup) {
  const s = String(markup);
  const done = new Set();
  const stack = [];
  let out = '';
  let i = 0;
  const pattern = new RegExp(`\\b(${ABBREVIATIONS.map(([a]) => a).join('|')})\\b(?![-/])`, 'g');
  while (i < s.length) {
    if (s[i] === '<') {
      const end = s.indexOf('>', i);
      if (end < 0) { out += s.slice(i); break; }
      const tag = s.slice(i, end + 1);
      const m = tag.match(/^<\s*(\/)?\s*([a-zA-Z0-9-]+)([^>]*)>$/);
      if (m) {
        const name = m[2].toLowerCase();
        if (m[1]) {
          const at = stack.map((x) => x.name).lastIndexOf(name);
          if (at >= 0) stack.length = at;
        } else if (!VOID.has(name) && !/\/\s*>$/.test(tag)) {
          const cls = (m[3].match(/class="([^"]*)"/) || [])[1] || '';
          const hidden = /aria-hidden="true"|\shidden(\s|>|=)/.test(m[3]);
          stack.push({ name, skip: SKIP_TAGS.has(name) || SKIP_CLASS.test(cls) || hidden });
          if (name === 'script' || name === 'style') {
            const close = s.toLowerCase().indexOf(`</${name}`, end);
            const stop = close < 0 ? s.length : close;
            out += tag + s.slice(end + 1, stop);
            i = stop;
            continue;
          }
        }
      }
      out += tag;
      i = end + 1;
      continue;
    }
    const next = s.indexOf('<', i);
    const text = s.slice(i, next < 0 ? s.length : next);
    i = next < 0 ? s.length : next;
    const inProse = stack.some((x) => PROSE.has(x.name)) && !stack.some((x) => x.skip);
    if (!inProse) { out += text; continue; }
    // "an HCP" reads right, but "an healthcare professional (HCP)" does not: every expansion starts with a
    // consonant sound, so the article before an expanded abbreviation becomes "a".
    const first = new Set();   // only the first use of each abbreviation is expanded, so only it changes
    out += text.replace(/\b([Aa])n (?=(HCPs?|NBRx|TRx|NPI|LOE)\b(?![-/]))/g, (m, a, abbr, offset, whole) => {
      const base = abbr.replace(/s$/, '') === 'HCP' ? 'HCP' : abbr;
      if (done.has(base) || first.has(base) || new RegExp(`\\b${base}s?\\b(?![-/])`).test(whole.slice(0, offset))) return m;
      first.add(base);
      if (/^\s*\(/.test(whole.slice(offset + m.length + abbr.length))) return m;   // already explained here
      return `${a} `;
    }).replace(pattern, (word, abbr, offset, whole) => {
      const base = abbr.replace(/s$/, '') === 'HCP' ? 'HCP' : abbr;
      if (done.has(base)) return word;
      const def = ABBREVIATIONS.find(([a]) => a === abbr)[1];
      const before = whole.slice(Math.max(0, offset - def.length - 2), offset).toLowerCase();
      done.add(base);
      if (whole[offset + word.length] === ')' || /^\s*\(/.test(whole.slice(offset + word.length)) || before.includes(def.toLowerCase())) return word;
      return `${def} (${abbr})`;
    });
  }
  return out;
}

// ---------------------------------------------------------------- terminology
// One form of each term on the public site (UX P2-2). tests/qa.mjs fails on any banned variant in
// visible text. The URL slug white-space-npp-mature-respiratory is an address, not copy.
export const TERMINOLOGY = [
  { use: 'whitespace', banned: /\bwhite space\b/i },
  { use: 'Talk to our team', banned: /\bTalk to (?:the team|an expert|a specialist|us today)\b/i },
  { use: 'healthcare professional', banned: /\bhealth care professionals?\b/i },
  { use: 'Trust Center', banned: /\bTrust Centre\b|\btrust center\b/ },
];
