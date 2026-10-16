// Case study field schema for the admin: drives the edit form, parses a
// submitted form into the case model used by content/case-studies.json, and
// validates it with the same rules as the build (src/lib/content.mjs and the
// page templates) plus the admin's own limits.
import { STAGES, INDUSTRY_LABELS } from '../src/lib/content.mjs';

export const STATUSES = { published: 'Published', unpublished: 'Unpublished (hidden from the site)', archived: 'Archived' };
export const statusOf = (k) => (STATUSES[k?.adminStatus] ? k.adminStatus : 'published');
export const isVisible = (k) => statusOf(k) === 'published';

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const TITLE_MAX = 48;          // base <title>, card title and breadcrumb (layout.mjs aims for 48)
export const DESCRIPTION_MAX = 155;   // meta description (layout.mjs DESCRIPTION_MAX)
export const PARENT_PREFIX = 'https://www.indegene.com/';

// Field types: text, textarea, select, multi (checkboxes), tags (comma separated),
// lines (one item per line), number, url, figures, flags, visual.
// `array: true` keeps an empty list rather than deleting the key (templates read it directly).
export const CASE_GROUPS = [
  { id: 'identity', title: 'Identity', fields: [
    { key: 'slug', label: 'Slug', type: 'text', required: true, max: 80, help: 'Lower-case letters, numbers and hyphens. The page lives at /case-studies/<slug>/. Fixed once the case has been published.' },
    { key: 'cardTitle', label: 'Short title', type: 'text', required: true, max: TITLE_MAX, help: `Page title, card title and breadcrumb. ${TITLE_MAX} characters or fewer, no figures.` },
    { key: 'title', label: 'Headline (H1)', type: 'text', required: true, max: 120 },
    { key: 'summary', label: 'Descriptor', type: 'textarea', required: true, max: 400, help: 'The lead paragraph under the headline.' },
    { key: 'seoDescription', label: 'Meta description', type: 'textarea', required: true, max: DESCRIPTION_MAX, help: `${DESCRIPTION_MAX} characters or fewer. Search result snippet.` },
  ] },
  { id: 'classification', title: 'Classification', fields: [
    { key: 'client', label: 'Client descriptor', type: 'text', required: true, max: 120, help: 'Never the client name, for example "Global biopharma company".' },
    { key: 'industry', label: 'Industry', type: 'select', required: true, options: () => Object.entries(INDUSTRY_LABELS) },
    { key: 'therapyArea', label: 'Therapy area', type: 'text', required: true, max: 80 },
    { key: 'stage', label: 'Lifecycle stage', type: 'select', required: true, options: () => STAGES.map((s) => [s, s]) },
    { key: 'region', label: 'Region', type: 'text', nullable: true, max: 80, help: 'Optional.' },
    { key: 'services', label: 'Offerings', type: 'multi', required: true, array: true, options: (ctx) => ctx.services.map((s) => [s.slug, s.name]), help: 'Drives the offering pages, filters and related programs.' },
    { key: 'solutions', label: 'Solution tags', type: 'tags', array: true, help: 'Comma separated.' },
    { key: 'capabilities', label: 'Capability tags', type: 'tags', array: true, help: 'Comma separated.' },
    { key: 'channels', label: 'Channels', type: 'lines', array: true, help: 'One per line.' },
    { key: 'engagementModel', label: 'Engagement model', type: 'text', max: 160, help: 'Optional.' },
  ] },
  { id: 'story', title: 'Story', fields: [
    { key: 'context', label: 'Context', type: 'textarea', required: true, max: 2000 },
    { key: 'challenge', label: 'Challenge', type: 'lines', required: true, array: true, help: 'One point per line.' },
    { key: 'approach', label: 'Approach', type: 'lines', required: true, array: true, help: 'One step per line.' },
    { key: 'delivered', label: 'What we delivered', type: 'lines', help: 'Optional. One item per line.' },
    { key: 'results', label: 'Impact', type: 'lines', required: true, array: true, help: 'One result per line.' },
    { key: 'ip', label: 'Proprietary IP', type: 'lines', array: true, help: 'One per line.' },
  ] },
  { id: 'figures', title: 'Figures', fields: [
    { key: 'headline', label: 'Headline figures', type: 'figures', required: true, help: 'Each figure needs a value and a label. To take a figure off the case, use its "Remove figure" button. A verify note stays visible in review builds until it is deleted.' },
    { key: 'period', label: 'Timeframe', type: 'text', required: true, max: 160, help: 'For example "12 months". Use "Not stated" when the source gives none.' },
    { key: 'method', label: 'Measurement method', type: 'text', required: true, max: 240 },
    { key: 'usdIncremental', label: 'Incremental revenue (USD millions)', type: 'number', nullable: true, help: 'Optional. Counts toward the total on /case-studies/.' },
    { key: 'usdSavings', label: 'Savings (USD millions)', type: 'number', help: 'Optional.' },
    { key: 'savingsGroup', label: 'Savings group', type: 'text', max: 80, help: 'Optional. Cases sharing a group count a saving once.' },
  ] },
  { id: 'sources', title: 'Sources and verification', fields: [
    { key: 'parentUrl', label: 'indegene.com source URL', type: 'url', max: 300, help: `Optional. Must start with ${PARENT_PREFIX}` },
    { key: 'sourceFile', label: 'Legacy source file', type: 'text', max: 200, help: 'Optional. The old .html file name; it redirects to this case.' },
    { key: 'sourceRef', label: 'Internal source reference', type: 'textarea', max: 600, help: 'Optional. Not shown on the site.' },
    { key: 'flags', label: 'Verify flags', type: 'flags', help: 'Field (for example "results.2", "context", "publicity") and the note. Flags show in review builds and block a production build until deleted.' },
  ] },
  { id: 'visual', title: 'Visual brief', fields: [
    { key: 'visual', label: 'Visual brief', type: 'visual', help: 'Optional. Shown as a placeholder under "What we delivered" until artwork exists.' },
  ] },
];
export const CASE_FIELDS = CASE_GROUPS.flatMap((g) => g.fields);
const FIELD = Object.fromEntries(CASE_FIELDS.map((f) => [f.key, f]));
export const FIGURE_ROWS_EXTRA = 2;
export const FLAG_ROWS_EXTRA = 2;
// Parsed figures remember which stored figure they came from (not serialised: JSON ignores symbols),
// so a form re-rendered after an error still maps each row to the right stored figure.
export const FIG_SRC = Symbol('figure source index');

const str = (v) => (Array.isArray(v) ? v[v.length - 1] : v ?? '').toString();
const clean = (s) => str(s).replace(/\r\n?/g, '\n').trim();
const lines = (s) => clean(s).split('\n').map((x) => x.trim()).filter(Boolean);
const list = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]).map(String);

// Submitted form -> case object. Unknown keys of the existing case are kept, so
// fields the admin does not edit survive a save unchanged; key order is kept too.
export function parseCaseForm(body, existing = {}) {
  const out = { ...existing };
  const set = (key, value, f) => {
    const empty = value == null || value === '' || (Array.isArray(value) && !value.length) || (typeof value === 'object' && !Array.isArray(value) && !Object.keys(value).length);
    if (empty && f.array) out[key] = [];
    else if (empty && f.nullable) out[key] = null;
    else if (empty) delete out[key];
    else out[key] = value;
  };
  for (const f of CASE_FIELDS) {
    const name = `f_${f.key}`;
    switch (f.type) {
      case 'text': case 'textarea': case 'url': case 'select': set(f.key, f.type === 'textarea' ? clean(body[name]) : clean(body[name]).replace(/\s+/g, ' '), f); break;
      case 'multi': set(f.key, list(body[name]).map((x) => x.trim()).filter(Boolean), f); break;
      case 'tags': set(f.key, clean(body[name]).split(',').map((x) => x.trim()).filter(Boolean), f); break;
      case 'lines': set(f.key, lines(body[name]), f); break;
      case 'number': { const raw = clean(body[name]); set(f.key, raw === '' ? '' : Number(raw), f); if (raw !== '' && !Number.isFinite(Number(raw))) out[f.key] = raw; break; }
      case 'figures': {
        // A figure is removed only by its explicit "Remove figure" button (fig_remove_confirmed=<row>).
        // Clearing the boxes of an existing figure keeps an empty row, which validation refuses
        // ("Figure 2 needs a value"), so nothing is dropped or renumbered silently (audit 06 P1-1).
        const removed = clean(body.fig_remove_confirmed);
        const rows = [];
        for (let i = 0; i < 50; i++) {
          if (!(`fig_value_${i}` in body) && !(`fig_label_${i}` in body)) continue;
          if (removed !== '' && String(i) === removed) continue;
          const value = clean(body[`fig_value_${i}`]); const label = clean(body[`fig_label_${i}`]); const note = clean(body[`fig_verify_${i}`]);
          const rawIdx = clean(body[`fig_index_${i}`]);
          const src = rawIdx !== '' && Number.isInteger(Number(rawIdx)) ? Number(rawIdx) : null;
          const prev = src != null ? (existing.headline || [])[src] : undefined;
          if (!value && !label && !note && !prev) continue;   // an unused "new figure" row
          const fig = { ...(prev || {}), value, label };
          if (note) fig.verify = note; else delete fig.verify;
          Object.defineProperty(fig, FIG_SRC, { value: prev ? src : null, enumerable: false });
          rows.push(fig);
        }
        set(f.key, rows, f); break;
      }
      case 'flags': {
        const flags = {};
        for (let i = 0; i < 100; i++) {
          if (!(`flag_key_${i}` in body)) continue;
          const k = clean(body[`flag_key_${i}`]); const note = clean(body[`flag_text_${i}`]);
          if (k && note) flags[k] = note;
          else if (k || note) flags[k || `(missing field ${i + 1})`] = note;   // flagged by validation
        }
        // The case model always has a flags object.
        out.flags = flags; break;
      }
      case 'visual': {
        const placeholder = clean(body.f_visual_placeholder); const owner = clean(body.f_visual_owner);
        set(f.key, placeholder ? { ...(existing.visual || {}), placeholder, owner: owner || 'Design' } : null, f);
        if (!placeholder) delete out.visual;
        break;
      }
      default: break;
    }
  }
  if (body.f_adminStatus && STATUSES[str(body.f_adminStatus)]) out.adminStatus = str(body.f_adminStatus);
  return stampCaseDates(existing, out);
}

// ---------------------------------------------------------------- per-case dates
// Each case carries its own dates (re-audit 04 gap 2): addedAt, when it entered the library, and
// updatedAt, its last content change. src/lib/seo.mjs uses them for the case page's Article
// datePublished / dateModified, article:* meta and sitemap <lastmod>, so editing one case never
// re-dates the other cases. Neither is an editable field and neither is shown on the page.
// A save that changes nothing (only the status, or nothing at all) keeps the stored dates.
export const DATE_KEYS = ['addedAt', 'updatedAt'];
const IGNORED_FOR_DATES = new Set([...DATE_KEYS, 'adminStatus']);
const stable = (v) => JSON.stringify(v, (key, val) => (val && typeof val === 'object' && !Array.isArray(val)
  ? Object.fromEntries(Object.keys(val).sort().map((x) => [x, val[x]])) : val));
const contentOf = (k) => stable(Object.fromEntries(Object.entries(k || {}).filter(([key]) => !IGNORED_FOR_DATES.has(key))));
export function caseContentChanged(before, after) { return contentOf(before) !== contentOf(after); }
export function stampCaseDates(before = {}, after = {}, now = new Date()) {
  const out = { ...after };
  const at = now.toISOString();
  const isNew = !before || !before.slug;
  if (isNew) { out.addedAt = out.addedAt || at; out.updatedAt = at; return out; }
  if (before.addedAt) out.addedAt = before.addedAt;
  if (caseContentChanged(before, after)) out.updatedAt = at;
  else if (before.updatedAt) out.updatedAt = before.updatedAt;
  else delete out.updatedAt;
  return out;
}

// Returns { errors: { field: message }, warnings: [ message ] }.
export function validateCase(k, { cases = [], services = [], originalSlug = null } = {}) {
  const errors = {};
  const err = (key, msg) => { if (!errors[key]) errors[key] = msg; };
  for (const f of CASE_FIELDS) {
    const v = k[f.key];
    const empty = v == null || v === '' || (Array.isArray(v) && !v.length);
    if (f.required && empty) { err(f.key, `${f.label} is required.`); continue; }
    if (empty) continue;
    if (f.max && typeof v === 'string' && v.length > f.max) err(f.key, `${f.label} must be ${f.max} characters or fewer (now ${v.length}).`);
    if (f.type === 'number' && (typeof v !== 'number' || !Number.isFinite(v) || v < 0)) err(f.key, `${f.label} must be a number of 0 or more (millions of USD, for example 14.2).`);
    if ((f.type === 'lines' || f.type === 'tags') && v.some((x) => x.length > 1000)) err(f.key, `Each ${f.label.toLowerCase()} item must be 1000 characters or fewer.`);
  }
  if (k.slug && !SLUG_RE.test(k.slug)) err('slug', 'Slug must use lower-case letters, numbers and single hyphens only (for example "oncology-launch-uptake").');
  if (k.slug && cases.some((x) => x.slug === k.slug && x.slug !== originalSlug)) err('slug', `Slug "${k.slug}" is already used by another case study.`);
  if (k.industry && !INDUSTRY_LABELS[k.industry]) err('industry', 'Choose an industry from the list.');
  if (k.stage && !STAGES.includes(k.stage)) err('stage', 'Choose a lifecycle stage from the list.');
  const svc = new Set(services.map((s) => s.slug));
  if (Array.isArray(k.services)) for (const s of k.services) if (!svc.has(s)) err('services', `Unknown offering "${s}".`);
  if (Array.isArray(k.headline)) {
    if (k.headline.length > 6) err('headline', 'Use 6 headline figures or fewer.');
    k.headline.forEach((m, i) => {
      if (!m.value && !m.label) err('headline', `Figure ${i + 1} needs a value and a label. To take it off the case, use its "Remove figure" button.`);
      else if (!m.value) err('headline', `Figure ${i + 1} needs a value.`);
      else if (!m.label) err('headline', `Figure ${i + 1} (${m.value}) needs a label.`);
      else if (m.value.length > 24) err('headline', `Figure ${i + 1} value must be 24 characters or fewer.`);
      else if (m.label.length > 160) err('headline', `Figure ${i + 1} label must be 160 characters or fewer.`);
    });
    const values = k.headline.map((m) => m.value);
    if (new Set(values).size !== values.length) err('headline', 'Each headline figure value must be different (offering pages pick figures by value).');
  }
  if (k.parentUrl) {
    let u = null; try { u = new URL(k.parentUrl); } catch { /* invalid */ }
    if (!u || !k.parentUrl.startsWith(PARENT_PREFIX) || u.protocol !== 'https:' || u.hostname !== 'www.indegene.com' || u.username || u.password) err('parentUrl', `Source URL must start with ${PARENT_PREFIX}`);
  }
  if (k.image && (!k.image.media || !/^[a-f0-9]{24}$/.test(k.image.media))) err('image', 'The image reference is invalid. Upload the image again.');
  else if (k.image && !String(k.image.alt || '').trim()) err('image', 'The image needs alt text.');
  if (k.sourceFile && !/^[A-Za-z0-9._ ()-]+\.html$/.test(k.sourceFile)) err('sourceFile', 'Legacy source file must be a plain .html file name.');
  for (const [fk, note] of Object.entries(k.flags || {})) {
    if (!/^[a-zA-Z]+(\.\d+)?$/.test(fk)) err('flags', `Flag field "${fk}" must be a field name, optionally with an item number (for example "results.2").`);
    else if (!note) err('flags', `Flag "${fk}" needs a note.`);
    else if (note.length > 2000) err('flags', `Flag "${fk}" note must be 2000 characters or fewer.`);
  }
  const warnings = [];
  for (const [fk] of Object.entries(k.flags || {})) {
    const m = /^([a-zA-Z]+)\.(\d+)$/.exec(fk);
    if (m && Array.isArray(k[m[1]]) && Number(m[2]) >= k[m[1]].length) warnings.push(`Flag "${fk}" points at ${m[1]} item ${Number(m[2]) + 1}, which does not exist, so it will not be shown next to any item.`);
  }
  return { errors, warnings };
}

export const fieldLabel = (key) => FIELD[key]?.label || key;

// Field-level diff for the audit log (values truncated).
export function diffObjects(before = {}, after = {}) {
  const cut = (v) => { const s = JSON.stringify(v); return s && s.length > 600 ? `${s.slice(0, 600)}…` : v; };
  const out = {};
  for (const key of new Set([...Object.keys(before || {}), ...Object.keys(after || {})])) {
    if (JSON.stringify(before?.[key]) !== JSON.stringify(after?.[key])) out[key] = { from: cut(before?.[key]), to: cut(after?.[key]) };
  }
  return out;
}

// Places in other content docs that name a case slug (proof, featured, also, lists).
export function findCaseRefs(docs, slug) {
  const refs = [];
  const walk = (node, where) => {
    if (typeof node === 'string') { if (node === slug) refs.push(where); return; }
    if (Array.isArray(node)) node.forEach((x, i) => walk(x, `${where}[${i}]`));
    else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) walk(v, `${where}.${k}`);
  };
  for (const [key, value] of Object.entries(docs)) if (key !== 'case-studies') walk(value, key);
  return refs;
}

// Figures that offering pages pick by value must exist on the case they point at.
export function figureRefProblems(docs) {
  const cases = Object.fromEntries((docs['case-studies'] || []).map((k) => [k.slug, k]));
  const out = [];
  const has = (slug, v) => (cases[slug]?.headline || []).some((h) => h.value === v);
  const walk = (node, where) => {
    if (Array.isArray(node)) return node.forEach((x, i) => walk(x, `${where}[${i}]`));
    if (!node || typeof node !== 'object') return;
    if (typeof node.featured === 'string' && cases[node.featured] && Array.isArray(node.figures)) {
      for (const v of node.figures) if (!has(node.featured, v)) out.push({ where, place: placeName(docs, where), slug: node.featured, value: v });
    }
    if (typeof node.slug === 'string' && cases[node.slug] && typeof node.value === 'string' && !has(node.slug, node.value)) out.push({ where, place: placeName(docs, where), slug: node.slug, value: node.value });
    for (const [k, v] of Object.entries(node)) walk(v, `${where}.${k}`);
  };
  for (const [key, value] of Object.entries(docs)) if (key !== 'case-studies') walk(value, key);
  return out;
}

// The case list the build sees: published cases only, without admin-only keys.
export function publicCases(cases) {
  return (cases || []).filter(isVisible).map((k) => { const { adminStatus, ...rest } = k; return rest; });
}

// ---------------------------------------------------------------- plain-language places
// Editors never see JSON paths (audit 06 P1-2): "services[2].proof.also[0]" becomes
// "Omnichannel Strategy & Orchestration page: "Also see" tile 1".
const DOC_PLACES = { site: 'Site facts', services: 'Offering pages', eventops: 'EventOps page', ai: 'AI page', offer: 'Offer cards', industries: 'Industry pages', company: 'About and team', credentials: 'Credentials', trust: 'Trust Center', resources: 'Resources', lifecycle: 'Lifecycle stages', capabilities: 'Capabilities', insights: 'Insights', 'case-studies': 'Case studies' };
const pathParts = (where) => [...String(where).matchAll(/([^.[\]]+)|\[(\d+)\]/g)].map((m) => (m[2] !== undefined ? Number(m[2]) : m[1]));
const nameOf = (o) => (o && typeof o === 'object' ? o.name || o.title || o.label || o.cardTitle || '' : '');
export function placeName(docs, where) {
  const parts = pathParts(where);
  const [key, ...rest] = parts;
  const doc = docs?.[key];
  const at = (n) => { let x = doc; for (const p of rest.slice(0, n)) x = x?.[p]; return x; };
  const label = DOC_PLACES[key] || String(key || 'Content').replace(/[-_]/g, ' ').replace(/^./, (c) => c.toUpperCase());
  if (key === 'services' && typeof rest[0] === 'number') {
    const page = `${nameOf(at(1)) || 'Offering'} page`;
    if (rest[1] === 'proof' && rest[2] === 'also') return `${page}: "Also see" tile${typeof rest[3] === 'number' ? ` ${rest[3] + 1}` : 's'}`;
    if (rest[1] === 'proof') return `${page}: featured proof`;
    return page;
  }
  if (key === 'eventops') return rest[0] === 'featured' ? 'EventOps page: featured proof' : rest[0] === 'proof' ? 'EventOps page: proof list' : 'EventOps page';
  if (key === 'site' && rest[0] === 'featuredCases') return rest[1] === 'home' ? 'Home page: featured programs' : rest[1] === 'menu' ? 'Site menu: featured programs' : 'Featured programs list';
  if (key === 'offer' && rest[0] === 'groups') { const g = nameOf(at(2)); return `Offer card${g ? ` in "${g}"` : ''} (menu and What we do)`; }
  if (key === 'ai' && rest[0] === 'layers') { const item = nameOf(at(4)) || nameOf(at(2)); return `AI page${item ? `: ${item}` : ''}`; }
  if (key === 'company' && rest[0] === 'buyerRoles') { const r = nameOf(at(2)); return `Who we serve page${r ? `: ${r}` : ''}`; }
  if (key === 'lifecycle' && rest[0] === 'stages') { const st = nameOf(at(2)); return `Lifecycle stages${st ? `: ${st}` : ''}`; }
  // Fallback: the document plus the nearest named item, never the path itself.
  let named = '';
  for (let n = rest.length; n > 0 && !named; n--) named = nameOf(at(n));
  return named ? `${label}: ${named}` : label;
}
export const placeNames = (docs, wheres) => [...new Set((wheres || []).map((w) => placeName(docs, w)))];

// Where each headline figure of a case is shown outside the case page, in plain words:
// { byValue: { "65%": ["Campaign Operations page: featured proof", ...] }, caseOnly: [places that show the case] }.
// Offering proof blocks and "also see" tiles pick figures by value; home and menu cards show the
// case's first figure without a verify note; offer cards repeat the figure in their title text.
export function figureUsage(docs, slug) {
  const k = (docs?.['case-studies'] || []).find((x) => x.slug === slug);
  const byValue = {};
  const add = (value, place) => { if (!value) return; (byValue[value] ||= []); if (!byValue[value].includes(place)) byValue[value].push(place); };
  const head = k?.headline || [];
  const first = (head.find((m) => !m.verify) || head[0])?.value;
  for (const [i, sv] of (docs?.services || []).entries()) {
    const p = sv?.proof;
    if (!p) continue;
    if (p.featured === slug) for (const v of (p.figures?.length ? p.figures : [head[0]?.value])) add(v, placeName(docs, `services[${i}].proof`));
    (p.also || []).forEach((a, j) => { if (a?.slug === slug) add(a.value, placeName(docs, `services[${i}].proof.also[${j}]`)); });
  }
  const ev = docs?.eventops?.featured;
  if (ev && ev.featured === slug) for (const v of (ev.figures?.length ? ev.figures : [head[0]?.value])) add(v, placeName(docs, 'eventops.featured'));
  for (const [list, arr] of Object.entries(docs?.site?.featuredCases || {})) if (Array.isArray(arr) && arr.includes(slug)) add(first, placeName(docs, `site.featuredCases.${list}`));
  (docs?.offer?.groups || []).forEach((g, gi) => (g?.items || []).forEach((it, ii) => {
    if (it?.slug !== slug) return;
    for (const m of head) if (m.value && String(it.title || '').includes(m.value)) add(m.value, `${placeName(docs, `offer.groups[${gi}].items[${ii}]`)}, in its title text`);
  }));
  const caseOnly = placeNames(docs, findCaseRefs(docs, slug));
  return { byValue, caseOnly };
}
