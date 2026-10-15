// Content editor field schema: which text inside each content document an editor
// may change. Editors change words, figures and image references; they cannot
// add, remove or reorder pages, sections, navigation or list items. That is
// enforced by construction: a form value is applied only to a path that already
// holds a string in the saved document, and every other key is copied unchanged.
// The one exception is a field of type "list" (FAQs), whose items may be added or
// removed up to a maximum.
//
// Pattern syntax: dot paths relative to the page root; "*" matches every existing
// array index ({n} in a label is that index + 1).
import { IMAGE_SLOTS } from '../src/templates/components.mjs';
import { TITLE_MAX, DESCRIPTION_MAX } from './case-schema.mjs';

const SEO = [
  { p: 'seo.title', label: 'Page title (search results)', max: TITLE_MAX, help: `${TITLE_MAX} characters or fewer; " | Indegene" is added.` },
  { p: 'seo.description', label: 'Meta description', max: DESCRIPTION_MAX, multiline: true, help: `${DESCRIPTION_MAX} characters or fewer.` },
];
const PROBLEMS = [
  { p: 'problem.*.title', label: 'Problem {n}: title', max: 60 },
  { p: 'problem.*.text', label: 'Problem {n}: what goes wrong', max: 300, multiline: true },
  { p: 'problem.*.change', label: 'Problem {n}: what changes', max: 300, multiline: true },
];
const FAQ = (max = 12) => ({ p: 'faq', type: 'list', label: 'Questions and answers', min: 1, max, item: [{ k: 'q', label: 'Question', max: 200 }, { k: 'a', label: 'Answer', max: 1000, multiline: true }], help: 'Add or remove questions here (up to the maximum). "{stages}" in an answer is replaced by the stage names.' });
const CTA = [{ p: 'cta.title', label: 'Closing call to action: heading', max: 80 }, { p: 'cta.text', label: 'Closing call to action: text', max: 300, multiline: true }];
const IMAGE = (p, label) => ({ p, label, type: 'image', help: 'Choose the photograph slot shown on the page.' });

export const CONTENT_DOCS = {
  site: {
    title: 'Site facts', intro: 'Site name, positioning, headline figures, testimonials and form consent wording.', preview: '/',
    groups: [
      { title: 'Identity', fields: [
        { p: 'name', label: 'Site name', max: 80 }, { p: 'brand', label: 'Brand (short name)', max: 20 }, { p: 'practiceName', label: 'Practice name', max: 60 }, { p: 'descriptor', label: 'Descriptor', max: 120 },
        { p: 'positioning', label: 'Positioning line', max: 200, multiline: true, adminOnly: true },
        { p: 'positioningLong', label: 'Positioning (long)', max: 320, multiline: true, adminOnly: true },
        { p: 'ogImageAlt', label: 'Social share image: alt text', max: 140 },
      ] },
      { title: 'Scale figures', fields: [{ p: 'scale.*.value', label: 'Figure {n}: value', type: 'figure' }, { p: 'scale.*.label', label: 'Figure {n}: label', max: 60 }] },
      { title: 'Testimonials', fields: [{ p: 'testimonials.*.quote', label: 'Testimonial {n}: quote', max: 600, multiline: true }, { p: 'testimonials.*.role', label: 'Testimonial {n}: role', max: 80 }, { p: 'testimonials.*.org', label: 'Testimonial {n}: organisation', max: 80 }] },
      { title: 'Form consent wording (Admin only)', note: 'Changing the wording needs a new version, so each lead records exactly what the visitor agreed to.', fields: [
        { p: 'consentText.privacy', label: 'Privacy consent text', max: 400, multiline: true, adminOnly: true, help: 'Must contain the words "Privacy Policy" (they become the link).' },
        { p: 'consentText.marketing', label: 'Marketing opt-in text', max: 400, multiline: true, adminOnly: true },
        { p: 'consentText.version', label: 'Consent wording version', adminOnly: true, max: 20, pattern: /^\d{4}-\d{2}-v\d+$/, patternHelp: 'Use the form YYYY-MM-vN, for example 2026-10-v2.' },
      ] },
    ],
  },
  services: {
    title: 'Offering pages', intro: 'One page per offering under What we do.', itemKey: 'slug', itemLabel: (s) => s.name, preview: (s) => `/what-we-do/${s.slug}/`,
    groups: [
      { title: 'Names and search', fields: [{ p: 'name', label: 'Offering name', max: 40 }, { p: 'short', label: 'Short name', max: 24 }, { p: 'menuDesc', label: 'Menu description', max: 60 }, ...SEO] },
      { title: 'Hero', fields: [{ p: 'oneLiner', label: 'One-line summary (cards)', max: 300, multiline: true }, { p: 'problemLine', label: 'Problem line', max: 300, multiline: true }, { p: 'intro', label: 'Hero introduction', max: 400, multiline: true }, { p: 'stageLine', label: 'Lifecycle stages line', max: 120 }, IMAGE('imageId', 'Hero photograph')] },
      { title: 'Why', fields: PROBLEMS },
      { title: 'How', fields: [{ p: 'how.title', label: 'How: heading', max: 80 }, { p: 'how.lede', label: 'How: introduction', max: 300, multiline: true }, { p: 'how.ai.*', label: 'How: AI point {n}', max: 300, multiline: true }, { p: 'runBy', label: 'Who runs it', max: 500, multiline: true }] },
      { title: 'Content review band', fields: [{ p: 'contentReview.eyebrow', label: 'Eyebrow', max: 60 }, { p: 'contentReview.title', label: 'Heading', max: 80 }, { p: 'contentReview.text', label: 'Text', max: 600, multiline: true }, { p: 'contentReview.items.*', label: 'Point {n}', max: 160 }] },
      { title: 'What you get', fields: [{ p: 'whatWeDo.*.title', label: 'Item {n}: title', max: 60 }, { p: 'whatWeDo.*.text', label: 'Item {n}: text', max: 300, multiline: true }] },
      { title: 'FAQs', fields: [FAQ(12)] },
      { title: 'Closing', fields: [...CTA, { p: 'metricLabel', label: 'Metric label', max: 60 }] },
    ],
  },
  eventops: {
    title: 'EventOps page', preview: '/eventops/',
    groups: [
      { title: 'Search and hero', fields: [...SEO, { p: 'headline', label: 'Headline', max: 80 }, { p: 'problemLine', label: 'Problem line', max: 300, multiline: true }, { p: 'intro', label: 'Introduction', max: 400, multiline: true }, { p: 'stageLine', label: 'Lifecycle stages line', max: 120 }] },
      { title: 'Why', fields: PROBLEMS },
      { title: 'Formats and extras', fields: [{ p: 'formats.*.name', label: 'Format {n}: name', max: 60 }, { p: 'formats.*.text', label: 'Format {n}: text', max: 300, multiline: true }, { p: 'extras.*.title', label: 'Extra {n}: title', max: 60 }, { p: 'extras.*.text', label: 'Extra {n}: text', max: 300, multiline: true }] },
      { title: 'Phases', fields: [{ p: 'phases.*.items.*', label: 'Phase item', max: 160 }, { p: 'runBy', label: 'Who runs it', max: 500, multiline: true }, { p: 'partners.*.role', label: 'Platform partner {n}: role', max: 80 }, { p: 'platformsNote', label: 'Platforms note', max: 300, multiline: true }] },
      { title: 'FAQs', fields: [FAQ(12)] },
      { title: 'Connected offerings and closing', fields: [{ p: 'connected.*.why', label: 'Connected offering {n}: why', max: 200, multiline: true }, { p: 'proofNote', label: 'Proof note', max: 120 }, ...CTA] },
    ],
  },
  ai: {
    title: 'AI page', preview: '/ai/',
    groups: [
      { title: 'Search and hero', fields: [...SEO, { p: 'headline', label: 'Headline', max: 80 }, { p: 'intro', label: 'Introduction', max: 600, multiline: true }, { p: 'cortex.quote', label: 'Cortex quote', max: 300, multiline: true }] },
      { title: 'Layers', fields: [{ p: 'layers.*.name', label: 'Layer {n}: name', max: 60 }, { p: 'layers.*.short', label: 'Layer {n}: short name', max: 60 }, { p: 'layers.*.text', label: 'Layer {n}: text', max: 300, multiline: true }, { p: 'layers.*.items.*.name', label: 'Layer item: name', max: 60 }, { p: 'layers.*.items.*.text', label: 'Layer item: text', max: 200, multiline: true }] },
      { title: 'Principles and scenarios', fields: [{ p: 'principles.*.name', label: 'Principle {n}: name', max: 40 }, { p: 'principles.*.text', label: 'Principle {n}: text', max: 300, multiline: true }, { p: 'scenarios.*.name', label: 'Scenario {n}: name', max: 80 }, { p: 'scenarios.*.steps.*', label: 'Scenario step', max: 120 }, { p: 'scenariosNote', label: 'Scenarios note', max: 200 }] },
    ],
  },
  offer: {
    title: 'Offer cards (What we do)', intro: 'Group and card text in the menu and on What we do. Links and order are fixed.', preview: '/what-we-do/',
    groups: [
      { title: 'Heading', fields: [{ p: 'heading', label: 'Heading', max: 40 }] },
      { title: 'Groups', fields: [{ p: 'groups.*.name', label: 'Group {n}: name', max: 40 }, { p: 'groups.*.short', label: 'Group {n}: short name', max: 40 }, { p: 'groups.*.intro', label: 'Group {n}: introduction', max: 200, multiline: true }, IMAGE('groups.*.image', 'Group {n}: photograph')] },
      { title: 'Cards', fields: [{ p: 'groups.*.items.*.eyebrow', label: 'Card eyebrow', max: 40 }, { p: 'groups.*.items.*.title', label: 'Card title', max: 60 }, { p: 'groups.*.items.*.menuDesc', label: 'Card menu description', max: 60 }] },
    ],
  },
  industries: {
    title: 'Industry pages', intro: 'One page per industry under Who we serve.', itemKey: 'slug', itemLabel: (s) => s.name, preview: (s) => `/who-we-serve/${s.slug}/`,
    groups: [
      { title: 'Names and search', fields: [{ p: 'name', label: 'Industry name', max: 40 }, { p: 'h1', label: 'Page headline', max: 80 }, { p: 'menuDesc', label: 'Menu description', max: 60 }, { p: 'teamLabel', label: 'Team label', max: 30 }, ...SEO] },
      { title: 'Introduction', fields: [{ p: 'intro', label: 'Introduction', max: 400, multiline: true }, IMAGE('imageId', 'Hero photograph')] },
      { title: 'Pressures', fields: [{ p: 'pressures.*.title', label: 'Pressure {n}: title', max: 60 }, { p: 'pressures.*.text', label: 'Pressure {n}: text', max: 300, multiline: true }] },
      { title: 'Where to start and roles', fields: [{ p: 'start.*.whyHere', label: 'Starting point {n}: why here', max: 300, multiline: true }, { p: 'roles.*.name', label: 'Role {n}: name', max: 60 }, { p: 'roles.*.text', label: 'Role {n}: text', max: 300, multiline: true }] },
    ],
  },
  company: {
    title: 'About and team', preview: '/about/',
    groups: [
      { title: 'About', fields: [{ p: 'about.*', label: 'About paragraph {n}', max: 600, multiline: true }] },
      { title: 'Team', fields: [{ p: 'team.title', label: 'Team: heading', max: 80 }, { p: 'team.lede', label: 'Team: introduction', max: 300, multiline: true }, { p: 'team.roles.*.name', label: 'Role {n}: name', max: 60 }, { p: 'team.roles.*.role', label: 'Role {n}: title', max: 120 }, { p: 'team.roles.*.responsibilities.*', label: 'Role responsibility', max: 200 }, { p: 'team.note', label: 'Team: note', max: 300, multiline: true }, { p: 'people.*.role', label: 'Person {n}: role', max: 80 }] },
      { title: 'Footprint and buyers', fields: [{ p: 'footprint.facts.*.text', label: 'Footprint fact {n}', max: 300, multiline: true }, { p: 'buyerRoles.*.name', label: 'Buyer role {n}: name', max: 60 }, { p: 'buyerRoles.*.text', label: 'Buyer role {n}: text', max: 300, multiline: true }] },
    ],
  },
  credentials: {
    title: 'Credentials', intro: 'Endorsement, statistics, recognitions and why-us points.', preview: '/',
    groups: [
      { title: 'Endorsement', fields: [{ p: 'endorsement', label: 'Endorsement', max: 200, multiline: true }, { p: 'endorsementSource', label: 'Endorsement source', max: 80 }, { p: 'ticker.text', label: 'Ticker text', max: 80 }] },
      { title: 'Statistics', fields: [{ p: 'stats.*.value', label: 'Statistic {n}: value', type: 'figure' }, { p: 'stats.*.label', label: 'Statistic {n}: label', max: 80 }, { p: 'ommoStats.*.value', label: 'Practice figure {n}: value', type: 'figure' }, { p: 'ommoStats.*.label', label: 'Practice figure {n}: label', max: 60 }, { p: 'dataStats.*.value', label: 'Data figure {n}: value', type: 'figure' }, { p: 'dataStats.*.label', label: 'Data figure {n}: label', max: 80 }] },
      { title: 'Recognitions', fields: [{ p: 'badges.*.title', label: 'Recognition {n}: title', max: 40 }, { p: 'badges.*.detail', label: 'Recognition {n}: detail', max: 200, multiline: true }, { p: 'badges.*.year', label: 'Recognition {n}: year', max: 4, pattern: /^\d{4}$/, patternHelp: 'Use a four-digit year.' }, { p: 'badges.*.citation', label: 'Recognition {n}: citation', max: 200 }] },
      { title: 'Why us', fields: [{ p: 'whyOmmo.*.name', label: 'Point {n}: name', max: 60 }, { p: 'whyOmmo.*.text', label: 'Point {n}: text', max: 300, multiline: true }, { p: 'whyOmmo.*.points.*', label: 'Supporting point', max: 160 }] },
    ],
  },
  trust: {
    title: 'Trust and security', preview: '/rfp/',
    groups: [{ title: 'Sections', fields: [{ p: 'sections.*.title', label: 'Section {n}: title', max: 60 }, { p: 'sections.*.intro', label: 'Section {n}: introduction', max: 200, multiline: true }, { p: 'sections.*.placeholders.*.placeholder', label: 'Pending content brief', max: 200 }] }],
  },
  resources: {
    title: 'Resources and documents', intro: 'Download titles, video scripts, engagement models and the evaluator checklist.', preview: '/rfp/',
    groups: [
      { title: 'Downloads', fields: [{ p: 'downloads.*.title', label: 'Document {n}: title', max: 60 }, { p: 'downloads.*.description', label: 'Document {n}: description', max: 200, multiline: true }] },
      { title: 'Videos', fields: [{ p: 'videos.*.title', label: 'Video {n}: title', max: 60 }, { p: 'videos.*.script.*', label: 'Script line', max: 200 }] },
      { title: 'Engagement models', fields: [{ p: 'engagementModels.*.name', label: 'Model {n}: name', max: 60 }, { p: 'engagementModels.*.text', label: 'Model {n}: text', max: 300, multiline: true }, { p: 'engagementModels.*.evidence', label: 'Model {n}: evidence', max: 300, multiline: true }] },
      { title: 'Evaluator checklist', fields: [{ p: 'evaluatorChecklist.*.need', label: 'Checklist item {n}', max: 100 }] },
    ],
  },
};

export const IMAGE_OPTIONS = Object.entries(IMAGE_SLOTS);
export const FIGURE_MAX = 12;

// ---------------------------------------------------------------- paths
export const getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
function setPath(obj, path, value) {
  const keys = path.split('.');
  let o = obj;
  for (const k of keys.slice(0, -1)) o = o[k];
  o[keys[keys.length - 1]] = value;
}
export const fieldId = (path) => path.replace(/[^A-Za-z0-9]/g, '-');

// Expand a pattern against the document: concrete string paths that exist now.
export function expand(root, pattern) {
  const out = [];
  const walk = (node, parts, done, idx) => {
    if (!parts.length) { if (typeof node === 'string') out.push({ path: done.join('.'), idx }); return; }
    const [head, ...rest] = parts;
    if (head === '*') { if (Array.isArray(node)) node.forEach((x, i) => walk(x, rest, [...done, String(i)], [...idx, i])); return; }
    if (node && typeof node === 'object' && !Array.isArray(node) && Object.prototype.hasOwnProperty.call(node, head)) walk(node[head], rest, [...done, head], idx);
  };
  walk(root, pattern.split('.'), [], []);
  return out;
}

// Concrete fields for one page (the document, or one item of an array document).
export function pageFields(spec, root) {
  return spec.groups.map((g) => ({
    ...g,
    fields: g.fields.flatMap((f) => {
      if (f.type === 'list') return Array.isArray(getPath(root, f.p)) ? [{ ...f, path: f.p, id: fieldId(f.p) }] : [];
      return expand(root, f.p).map(({ path, idx }) => ({ ...f, path, id: fieldId(path), label: f.label.replace('{n}', idx.length ? String(idx[idx.length - 1] + 1) : '') }));
    }),
  })).filter((g) => g.fields.length);
}

// Page roots of a document: [{ id, label, root, index }].
export function pagesOf(key, doc) {
  const spec = CONTENT_DOCS[key];
  if (!spec) return [];
  if (spec.itemKey) return (Array.isArray(doc) ? doc : []).map((x, index) => ({ id: x[spec.itemKey], label: spec.itemLabel(x), root: x, index }));
  return [{ id: '', label: spec.title, root: doc, index: null }];
}

const cleanLine = (v) => String(v ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '').replace(/\s+/g, ' ').trim();
const cleanText = (v) => String(v ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '').replace(/\r\n?/g, '\n').replace(/[ \t]+\n/g, '\n').trim();
const last = (v) => (Array.isArray(v) ? v[v.length - 1] : v);

function checkValue(f, value, original, errors, id) {
  const required = f.required ?? (typeof original === 'string' && original.trim() !== '');
  if (required && !value) { errors[id] = `${f.label} is required.`; return; }
  if (!value) return;
  const max = f.type === 'figure' ? (f.max || FIGURE_MAX) : f.max;
  if (max && value.length > max) errors[id] = `${f.label} must be ${max} characters or fewer (now ${value.length}).`;
  else if (f.type === 'image' && !IMAGE_SLOTS[value]) errors[id] = `${f.label}: choose a photograph slot from the list.`;
  else if (f.pattern && !f.pattern.test(value)) errors[id] = `${f.label}: ${f.patternHelp || 'invalid format.'}`;
}

// Apply a submitted form to one page root. Returns { root, errors, changes }.
// Only existing string leaves named by the schema change; list fields may grow
// or shrink within their limits; everything else is copied as it was.
export function applyContentForm(spec, root, body, { role = 'editor' } = {}) {
  const next = structuredClone(root);
  const errors = {};
  const changes = {};
  for (const g of pageFields(spec, root)) {
    for (const f of g.fields) {
      if (f.adminOnly && role !== 'admin') continue;
      if (f.type === 'list') {
        const original = getPath(root, f.path);
        // A form without this list (no row fields at all) leaves it unchanged.
        if (!Object.keys(body).some((k) => k.startsWith(`l:${f.path}.`))) continue;
        const rows = [];
        for (let i = 0; i < f.max + 10; i++) {
          const base = `l:${f.path}.${i}`;
          if (!f.item.some((it) => `${base}.${it.k}` in body)) continue;
          if (last(body[`${base}.remove`]) === '1') continue;
          const values = Object.fromEntries(f.item.map((it) => [it.k, it.multiline ? cleanText(last(body[`${base}.${it.k}`])) : cleanLine(last(body[`${base}.${it.k}`]))]));
          if (f.item.every((it) => !values[it.k])) continue;
          const from = Number(last(body[`${base}.idx`]));
          const prev = Number.isInteger(from) && original[from] && typeof original[from] === 'object' ? original[from] : {};
          const n = rows.length + 1;
          for (const it of f.item) checkValue({ ...it, label: `${f.label} ${n}: ${it.label.toLowerCase()}`, required: true }, values[it.k], null, errors, `${fieldId(base)}-${it.k}`);
          rows.push({ ...prev, ...values });
        }
        if (rows.length > f.max) errors[f.id] = `${f.label}: use ${f.max} or fewer.`;
        if (rows.length < (f.min || 0)) errors[f.id] = `${f.label}: keep at least ${f.min}.`;
        if (JSON.stringify(rows) !== JSON.stringify(original)) { setPath(next, f.path, rows); changes[f.path] = { from: `${original.length} item(s)`, to: `${rows.length} item(s)` }; }
        continue;
      }
      const name = `v:${f.path}`;
      if (!(name in body)) continue;
      const original = getPath(root, f.path);
      if (typeof original !== 'string') continue;
      const value = f.multiline ? cleanText(last(body[name])) : cleanLine(last(body[name]));
      checkValue(f, value, original, errors, f.id);
      if (value !== original) { setPath(next, f.path, value); changes[f.path] = { from: original, to: value }; }
    }
  }
  return { root: next, errors, changes };
}

// Cross-field rules for site.json consent wording.
export function siteConsentProblems(before, after) {
  const errors = {};
  const b = before?.consentText || {}; const a = after?.consentText || {};
  if ((a.privacy !== b.privacy || a.marketing !== b.marketing) && a.version === b.version) errors[fieldId('consentText.version')] = 'The consent wording changed: give it a new version (for example 2026-10-v2) so every lead records exactly what was shown.';
  if (a.privacy && !a.privacy.includes('Privacy Policy')) errors[fieldId('consentText.privacy')] = 'Privacy consent text must contain the words "Privacy Policy".';
  return errors;
}

// Structure check used by tests and as a guard before saving: same keys, same
// array lengths and same non-string values everywhere except list fields.
export function sameStructure(a, b, allowPaths = [], path = '') {
  if (allowPaths.includes(path)) return Array.isArray(a) && Array.isArray(b);
  if (typeof a === 'string' && typeof b === 'string') return true;
  if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => sameStructure(x, b[i], allowPaths, path ? `${path}.${i}` : String(i)));
  if (a && typeof a === 'object' && b && typeof b === 'object') {
    const ka = Object.keys(a); const kb = Object.keys(b);
    return ka.length === kb.length && ka.every((k, i) => k === kb[i] && sameStructure(a[k], b[k], allowPaths, path ? `${path}.${k}` : k));
  }
  return a === b;
}
export const listPaths = (spec) => spec.groups.flatMap((g) => g.fields.filter((f) => f.type === 'list').map((f) => f.p));
