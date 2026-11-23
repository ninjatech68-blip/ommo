// Reusable UI components (v2 "Operations Engine"). All return SafeHtml via the
// `html` tag, which escapes interpolations by default.
import { html, raw, join } from '../lib/html.mjs';

// ---- build context -------------------------------------------------------
const ctx = { mode: 'review', idCounter: 0, flags: new Set() };
export const getVerifyFlags = () => [...ctx.flags];
export const setMode = (mode) => { ctx.mode = mode; };
export const isReview = () => ctx.mode === 'review';
export const setPreview = (on) => { ctx.preview = !!on; };
export const isPreview = () => !!ctx.preview;
// Static review copy (src/build.mjs --netlify-review): production markup for a static host with no Node server.
// Every page is noindex and carries a review banner; lead forms and the partner sign-in are switched off; no analytics.
export const setStaticReview = (on) => { ctx.staticReview = !!on; };
export const isStaticReview = () => !!ctx.staticReview;
export const resetIds = () => { ctx.idCounter = 0; };
export const uid = (p = 'id') => `${p}-${++ctx.idCounter}`;

// ---- icons v2 (style frame §07): our own line set on a 24 px grid. 1.5 px stroke at every size
// (non-scaling, set in v5-proof.css), round caps and joins, square-leaning shapes with 2.5 px corners.
// Same names and API as v1, so every caller keeps working; the channel set from the style frame is added.
const ICONS = {
  arrow: '<path d="M4.5 12h14.5M13.5 6.5 19 12l-5.5 5.5"/>',
  check: '<path d="m5 12.6 4.4 4.4L19 7.4"/>',
  download: '<path d="M12 3.5v11.5M7.2 10.5 12 15.2l4.8-4.7"/><path d="M4.5 16.5v1.5a2.5 2.5 0 0 0 2.5 2.5h10a2.5 2.5 0 0 0 2.5-2.5v-1.5"/>',
  play: '<path d="M8 5.8v12.4a.8.8 0 0 0 1.2.7l10-6.2a.8.8 0 0 0 0-1.4l-10-6.2A.8.8 0 0 0 8 5.8Z"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7M12 14.5v2"/>',
  external: '<path d="M14 4.5h5.5V10M19.5 4.5 11 13"/><path d="M18 14v3.5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 4 17.5v-9A2.5 2.5 0 0 1 6.5 6H10"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>',
  chevron: '<path d="m7 9.8 5 5 5-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  info: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 11v5.5M12 7.8h.01"/>',
  alert: '<path d="M10.3 4.6 3.2 17a2 2 0 0 0 1.7 3h14.2a2 2 0 0 0 1.7-3L13.7 4.6a2 2 0 0 0-3.4 0Z"/><path d="M12 9.5v4M12 16.8h.01"/>',
  doc: '<path d="M14 3.5H7.5A2.5 2.5 0 0 0 5 6v12a2.5 2.5 0 0 0 2.5 2.5h9A2.5 2.5 0 0 0 19 18V8.5Z"/><path d="M14 3.5v5h5M9 13h6M9 16.5h4"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.01"/>',
  layers: '<path d="m12 3.5 8.5 4.25L12 12 3.5 7.75Z"/><path d="m3.5 12 8.5 4.25L20.5 12M3.5 16.25 12 20.5l8.5-4.25"/>',
  send: '<path d="M20.5 3.5 3.5 10.2l7 3.3 3.3 7Z"/><path d="m10.5 13.5 4.6-4.6"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M7.5 14h3M7.5 17h6"/>',
  headset: '<path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2"/><rect x="3.5" y="13" width="4" height="6" rx="1.5"/><rect x="16.5" y="13" width="4" height="6" rx="1.5"/><path d="M18.5 19c0 1.3-1.8 2-5 2"/>',
  plug: '<path d="M9 3.5v4.5M15 3.5v4.5M6.5 8h11v3a5.5 5.5 0 0 1-11 0ZM12 16.5v4"/>',
  chart: '<path d="M4 20h16"/><path d="M7 16.5v-4M11 16.5V9M15 16.5v-6M19 16.5V5.5"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2.5"/><path d="M8.5 20h7M12 16v4"/><path d="M10.2 8.2v3.6l3.3-1.8Z"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.2 3.5 8.5s-1.1 6.1-3.5 8.5M12 3.5C9.6 5.9 8.5 8.7 8.5 12s1.1 6.1 3.5 8.5"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 19.5a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16.3 14.1a5 5 0 0 1 5.2 5.4"/>',
  app: '<rect x="6" y="3" width="12" height="18" rx="2.5"/><path d="M10.5 6h3M11 18h2"/>',
  flask: '<path d="M9 3.5h6M10 3.5v5.8L5.1 17.8A1.8 1.8 0 0 0 6.7 20.5h10.6a1.8 1.8 0 0 0 1.6-2.7L14 9.3V3.5"/><path d="M7.4 15h9.2"/>',
  shield: '<path d="M12 3.5 19 6v5.6c0 4.3-2.9 7.4-7 8.9-4.1-1.5-7-4.6-7-8.9V6Z"/><path d="m9 12 2.2 2.2L15.2 10"/>',
  network: '<rect x="9.5" y="3" width="5" height="5" rx="1.5"/><rect x="3" y="16" width="5" height="5" rx="1.5"/><rect x="16" y="16" width="5" height="5" rx="1.5"/><path d="M12 8v4M5.5 16v-2a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v2"/>',
  cpu: '<rect x="6.5" y="6.5" width="11" height="11" rx="2.5"/><path d="M10 3.5v3M14 3.5v3M10 17.5v3M14 17.5v3M3.5 10h3M3.5 14h3M17.5 10h3M17.5 14h3"/><rect x="10" y="10" width="4" height="4" rx="1"/>',
  spark: '<path d="M11 4.5 12.6 9 17 10.5 12.6 12 11 16.5 9.4 12 5 10.5 9.4 9Z"/><path d="M18 15.5v4M16 17.5h4"/>',
  route: '<rect x="3.5" y="15.5" width="5" height="5" rx="1.5"/><rect x="15.5" y="3.5" width="5" height="5" rx="1.5"/><path d="M8.5 18H14a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h5.5"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  award: '<circle cx="12" cy="9" r="5.5"/><path d="M8.6 13.4 7.5 20.5l4.5-2.3 4.5 2.3-1.1-7.1"/>',
  loop: '<path d="M4.5 11a7.5 7.5 0 0 1 13.4-4.2L19.5 8.5M19.5 4v4.5H15M19.5 13a7.5 7.5 0 0 1-13.4 4.2L4.5 15.5M4.5 20v-4.5H9"/>',
  megaphone: '<path d="M4 10v4a1 1 0 0 0 1 1h2.5l6.5 4V5L7.5 9H5a1 1 0 0 0-1 1Z"/><path d="M17.5 9.5a3.5 3.5 0 0 1 0 5"/>',
  trend: '<path d="m4 17.5 5.5-5.5 4 4L20 9.5"/><path d="M15 9.5h5v5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.4-4.4"/>',
  release: '<rect x="3" y="5" width="11" height="14" rx="2.5"/><path d="m6.2 10.6 1.7 1.7 3-3.1M6.5 15.5h4"/><path d="M14 12h6.5M17.8 9.3l2.7 2.7-2.7 2.7"/>',
  presenter: '<rect x="3" y="4" width="18" height="12" rx="2.5"/><circle cx="12" cy="8.6" r="2"/><path d="M8.6 13.6a3.6 3.6 0 0 1 6.8 0M8.5 20h7M12 16v4"/>',
  orchestrate: '<rect x="2.5" y="9.5" width="5" height="5" rx="1.5"/><rect x="16.5" y="3" width="5" height="4" rx="1.5"/><rect x="16.5" y="10" width="5" height="4" rx="1.5"/><rect x="16.5" y="17" width="5" height="4" rx="1.5"/><path d="M7.5 12h9M12 5v14M12 5h4.5M12 19h4.5"/>',
  golive: '<path d="M10.2 9.2v5.6l4.6-2.8Z"/><path d="M6.7 6.7a7.5 7.5 0 0 0 0 10.6M17.3 6.7a7.5 7.5 0 0 1 0 10.6M4 4a11.3 11.3 0 0 0 0 16M20 4a11.3 11.3 0 0 1 0 16"/>',
  ops: '<path d="M10.6 3.5h2.8l.5 2.2 1.6.7 1.9-1.2 2 2-1.2 1.9.7 1.6 2.2.5v2.8l-2.2.5-.7 1.6 1.2 1.9-2 2-1.9-1.2-1.6.7-.5 2.2h-2.8l-.5-2.2-1.6-.7-1.9 1.2-2-2 1.2-1.9-.7-1.6-2.2-.5v-2.8l2.2-.5.7-1.6-1.2-1.9 2-2 1.9 1.2 1.6-.7Z"/><circle cx="12" cy="12" r="3"/>',
  secondcurve: '<path d="M3.5 20.5h17"/><path d="M3.5 17.5c2.4 0 3.2-7.5 6.2-7.5 2.2 0 3.1 2.7 4.3 4.3"/><path d="M10 18c3.6 0 5.3-9 10-12.6"/><path d="M15.8 5.2H20v4.2"/>',
  aisearch: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.7-4.7"/><path d="m10.5 7.4.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9Z"/>',
  capsule: '<path d="M5.6 18.4a3.9 3.9 0 0 1 0-5.5l7.3-7.3a3.9 3.9 0 0 1 5.5 5.5l-7.3 7.3a3.9 3.9 0 0 1-5.5 0Z"/><path d="m9.3 9.3 5.4 5.4"/>',
  dna: '<path d="M8 3.5c0 5 8 4.5 8 8.5s-8 3.5-8 8.5M16 3.5c0 5-8 4.5-8 8.5s8 3.5 8 8.5"/><path d="M9.2 6h5.6M9.2 18h5.6M10.7 9.4h2.6M10.7 14.6h2.6"/>',
  diagnostic: '<rect x="3" y="4" width="18" height="13" rx="2.5"/><path d="M6 11h3l1.5-3 2.5 6 1.5-3H18M8.5 20.5h7M12 17v3.5"/>',
  paw: '<circle cx="6.5" cy="10" r="1.8"/><circle cx="10" cy="6.2" r="1.8"/><circle cx="14.5" cy="6.2" r="1.8"/><circle cx="18" cy="10" r="1.8"/><path d="M12.2 11.5c-3 0-5.4 3.6-5.4 5.7 0 1.6 1.2 2.6 2.8 2.6 1 0 1.7-.6 2.6-.6s1.6.6 2.6.6c1.6 0 2.8-1 2.8-2.6 0-2.1-2.4-5.7-5.4-5.7Z"/>',
  badge: '<path d="M9.5 3.5h5l-.6 3h-3.8Z"/><rect x="5.5" y="6.5" width="13" height="14" rx="2.5"/><circle cx="12" cy="12" r="2.2"/><path d="M9 17h6"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3M9 20.5h6"/>',
  ticket: '<path d="M5.5 6.5h13A2.5 2.5 0 0 1 21 9v1a2 2 0 0 0 0 4v1a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 15v-1a2 2 0 0 0 0-4V9a2.5 2.5 0 0 1 2.5-2.5Z"/><path d="M15.5 9v.8M15.5 11.6v.8M15.5 14.2v.8M7.5 12l1.6 1.6 2.8-3"/>',
  lead: '<circle cx="9.5" cy="8" r="3.5"/><path d="M3 20a6.5 6.5 0 0 1 10.6-5"/><path d="m15 17.2 2 2 4-4.2"/>',
  liaison: '<circle cx="5.5" cy="8.5" r="2.5"/><circle cx="18.5" cy="8.5" r="2.5"/><path d="M2 19a3.5 3.5 0 0 1 7 0M15 19a3.5 3.5 0 0 1 7 0"/><path d="M9.5 12.5h5M12.8 10.8l1.7 1.7-1.7 1.7"/>',
  evaluate: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V3h6v1"/><path d="m8.6 11.8 2.3 2.3 4.5-4.6M9 17.5h6"/>',
  // Channel and workflow set added with the style frame (Nov 2026).
  email: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.8 7.2 12 13l8.2-5.8"/>',
  sms: '<path d="M5 4.5h14a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-8.5L6 20.5V17H5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2Z"/><path d="M8 10.75h.01M12 10.75h.01M16 10.75h.01"/>',
  web: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18M6.5 6.5h.01M9 6.5h.01M7 13h5M7 16h3M15 13h2v3h-2Z"/>',
  paid: '<path d="M4 10v4a1 1 0 0 0 1 1h2.5l6.5 4V5L7.5 9H5a1 1 0 0 0-1 1Z"/><path d="M17.5 9.5a3.5 3.5 0 0 1 0 5M19.8 7a7 7 0 0 1 0 10"/>',
  events: '<rect x="3" y="4" width="18" height="12" rx="2.5"/><path d="M8.5 20h7M12 16v4"/><circle cx="12" cy="8.6" r="2"/><path d="M8.6 13.6a3.6 3.6 0 0 1 6.8 0"/>',
  crm: '<ellipse cx="12" cy="6" rx="7" ry="2.5"/><path d="M5 6v12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>',
  qa: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V3h6v1M8.6 12.8l2.3 2.3 4.5-4.6"/>',
  approval: '<circle cx="9.5" cy="8" r="3.5"/><path d="M3 20a6.5 6.5 0 0 1 10.6-5M15 17.2l2 2 4-4.2"/>',
  analytics: '<path d="M4 20h16M7 16.5v-3M12 16.5V10M17 16.5V7.5"/><path d="m5 10 5-4 4 2.5L19.5 4"/>',
  audience: '<circle cx="12" cy="8" r="3"/><path d="M6.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="5" cy="10.5" r="2"/><circle cx="19" cy="10.5" r="2"/><path d="M2 18a3 3 0 0 1 4.3-2.7M22 18a3 3 0 0 0-4.3-2.7"/>',
  stack: '<path d="m12 3.5 8.5 4.25L12 12 3.5 7.75Z"/><path d="m3.5 12 8.5 4.25L20.5 12M3.5 16.25 12 20.5l8.5-4.25"/>',
};
export const ICON_NAMES = Object.keys(ICONS);
export const icon = (name, cls = '') =>
  raw(`<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.info}</svg>`);

// ---- content status markers ----------------------------------------------
export const ph = (p, { block = false } = {}) => {
  if (!p) return '';
  const text = typeof p === 'string' ? p : p.placeholder;
  const owner = typeof p === 'string' ? '' : p.owner;
  const tag = block ? 'div' : 'span';
  return html`<${raw(tag)} class="ph${block ? ' ph--block' : ''}" data-placeholder="${text}" data-owner="${owner || ''}"><span class="ph__label">Placeholder${owner ? html` · ${owner}` : ''}</span> <span class="ph__text">${text}</span></${raw(tag)}>`;
};
export const verify = (note) => {
  if (!note) return '';
  ctx.flags.add(note);              // recorded in every mode so the production gate can see it
  if (!isReview()) return '';
  const id = uid('vf');
  return html`<span class="vf"><button type="button" class="vf__btn" aria-describedby="${id}" data-tip>Verify</button><span class="tip" role="tooltip" id="${id}" data-verify="${note}">${note}</span></span>`;
};
const GLOSSARY = {
  HCP: 'Healthcare professional, such as a physician or nurse practitioner.',
  HCPs: 'Healthcare professionals, such as physicians or nurse practitioners.',
  TRx: 'Total prescriptions: new and refill prescriptions for a product.',
  NBRx: 'New-to-brand prescriptions: patients starting or switching to the brand.',
  DRE: 'Digital Rep Equivalence: a model that values each digital or virtual interaction in rep-call terms.',
  MLR: 'Medical, legal and regulatory review of promotional content.',
  LOE: 'Loss of exclusivity, when patent protection ends and generics can enter.',
  NPI: 'National Provider Identifier, the US identifier for healthcare providers.',
  EHR: 'Electronic health record systems used at the point of care.',
};
export const term = (word, display = word) => {
  const def = GLOSSARY[word];
  if (!def) return display;
  const id = uid('term');
  return html`<span class="term"><button type="button" class="term__btn" aria-describedby="${id}" data-tip>${display}</button><span class="tip" role="tooltip" id="${id}">${def}</span></span>`;
};

// ---- primitives ------------------------------------------------------------
export const button = ({ href, label, variant = 'primary', size = '', track, iconName = 'arrow', attrs: extra = '' }) =>
  html`<a class="btn btn--${variant}${size ? ` btn--${size}` : ''}" href="${href}"${track ? html` data-track="cta_click" data-cta="${track}"` : ''}${raw(extra)}><span>${label}</span>${iconName ? icon(iconName) : ''}</a>`;
// Contact links (re-audit 04 gap 4): the URL carries at most the topic to preselect
// (/contact/?topic=<slug>), never tracking context, so crawlers see a handful of contact URLs
// instead of 93. Where the click came from (src, case, industry, role) goes in data-contact-*
// attributes on the link; the analytics click event already records data-cta. Values are slugs.
export const CONTACT_CONTEXT = ['src', 'case', 'industry', 'role'];
const ctxSlug = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
export function contactLink(q = {}) {
  const topic = ctxSlug(q.topic);
  const attrs = CONTACT_CONTEXT.map((k) => [k, ctxSlug(q[k])]).filter(([, v]) => v).map(([k, v]) => ` data-contact-${k}="${v}"`).join('');
  return { href: `/contact/${topic ? `?topic=${topic}` : ''}`, attrs };
}
export const linkArrow = (href, label, track) => html`<a class="link-arrow" href="${href}"${track ? html` data-track="cta_click" data-cta="${track}"` : ''}>${label}${icon('arrow')}</a>`;
export const tag = (text, variant = '') => html`<span class="tag${variant ? ` tag--${variant}` : ''}">${text}</span>`;
export const stageChip = (label, href) => (href ? html`<a class="stage-chip" href="${href}">${label}</a>` : html`<span class="stage-chip">${label}</span>`);
export const stagesLabel = (ids, c) => {
  const nums = ids.map((id) => c.stageMap[id].n).sort((a, b) => a - b);
  const pad = (n) => String(n).padStart(2, '0');
  if (nums.length === 1) return `Stage ${pad(nums[0])}`;
  // Only write a range when every stage in it is covered.
  const contiguous = nums.every((n, i) => i === 0 || n === nums[i - 1] + 1);
  return contiguous ? `Stages ${pad(nums[0])}–${pad(nums[nums.length - 1])}` : `Stages ${nums.map(pad).join(' · ')}`;
};

// Parent convention: the last word of a section heading carries the signature gradient.
export const gradLast = (t) => { const s = String(t); const i = s.trimEnd().lastIndexOf(' '); return i < 0 ? html`<span class="grad-text">${s}</span>` : html`${s.slice(0, i + 1)}<span class="grad-text">${s.slice(i + 1)}</span>`; };
export const bandHead = ({ kicker, title, lede, id, split = false, center = false }) => html`
  <header class="band-head${split ? ' band-head--split' : ''}${center ? ' band-head--center' : ''}">
    <div class="stack">${kicker ? html`<p class="kicker">${kicker}</p>` : ''}<h2${id ? html` id="${id}"` : ''}>${gradLast(title)}</h2></div>
    ${lede ? html`<p class="lead">${lede}</p>` : ''}
  </header>`;

export const breadcrumbs = (items) => html`
  <nav class="crumbs" aria-label="Breadcrumb"><ol>
    ${items.map((it, i) => (i === items.length - 1 ? html`<li><span aria-current="page">${it.label}</span></li>` : html`<li><a href="${it.href}">${it.label}</a></li>`))}
  </ol></nav>`;

export const stat = (m, { size = '', src = '' } = {}) => html`
  <div class="stat${size ? ` stat--${size}` : ''}">
    <p class="stat__value">${m.value}</p>
    <p class="stat__label">${m.label}${verify(m.verify)}</p>
    ${src ? html`<p class="stat__src">${src}</p>` : ''}
  </div>`;

// ---- proof module (style frame §05) ------------------------------------------
// Gradient numerals in a 1.5 px gradient-bordered card labelled "Result on record". Figures are the
// case's own headline metrics (each keeps its verify note); no client names. `cls` lets a caller keep
// the class its tests and scripts look for (the service pages keep "card svp__feat").
export const proofCard = (k, { figures, line = '', title, href, headingLevel = 3, cls = 'proof', extra = '', flags = [], method = true, link = true } = {}) => {
  const figs = (figures && figures.length ? figures : k.headline).filter(Boolean);
  const [lead, ...rest] = figs;
  const h = raw(`h${headingLevel}`);
  const id = uid('proof');
  const name = title || k.cardTitle || k.title;
  const url = href || `/case-studies/${k.slug}/`;
  return html`
  <article class="${cls}" data-case="${k.slug}" data-proof="${rest.length ? 'stats' : 'solo'}" aria-labelledby="${id}">
    <p class="proof__label"><span class="proof__sq" aria-hidden="true"></span>Result on record</p>
    <div class="proof__main">
      <p class="proof__big"><span class="g-num g-num--xl">${lead.value}</span><span class="proof__unit">${lead.label}${verify(lead.verify)}</span></p>
      <${h} id="${id}" class="proof__h">${link ? html`<a href="${url}" data-track="case_card_click" data-case="${k.slug}">${name}</a>` : name}</${h}>
      ${line ? html`<p class="proof__ctx">${line}${flags.map((f) => verify(f))}</p>` : flags.map((f) => verify(f))}
      ${extra}
    </div>
    ${rest.length ? html`<dl class="proof__stats">${rest.map((m) => html`<div><dt>${m.label}${verify(m.verify)}</dt><dd class="g-num">${m.value}</dd></div>`)}</dl>` : ''}
    <p class="proof__src">From the case study${method && k.method ? html` · Measurement: ${k.method}` : ''}</p>
  </article>`;
};

export const alert = (kind, title, body) => html`
  <div class="alert alert--${kind}" role="${kind === 'error' ? 'alert' : 'status'}">
    ${icon(kind === 'error' ? 'alert' : kind === 'success' ? 'check' : 'info')}
    <div><p class="alert__title">${title}</p>${body ? html`<p>${body}</p>` : ''}</div>
  </div>`;

// Image slots: the old render pool is retired. Each slot names the photograph
// specified in docs/IMAGE-BRIEF.md and counts as a placeholder for the production gate.
export const IMAGE_SLOTS = {
  'IMG-02': 'Planning session: segmentation and journeys',
  'IMG-03': 'Approved content adapted and routed to review',
  'IMG-04': 'Campaign build and QA desk',
  'IMG-05': 'Field team reviewing campaign follow-up alerts',
  'IMG-06': 'Engineers connecting CRM and automation platforms',
  'IMG-07': 'Analyst reviewing test-versus-control results',
  'IMG-08': 'Webinar production control desk',
  'IMG-09': 'Congress support team in a venue',
  'IMG-10': 'Specialist checking AI-generated answers and drafts against approved content',
  'IMG-11': 'Pharmaceutical manufacturing corridor',
  'IMG-12': 'Veterinary clinic',
  'IMG-13': 'Biotech start-up lab office',
  'IMG-14': 'Device engineering bench',
  'IMG-15': 'Delivery team stand-up',
};
export const renderFrame = (id, { wide = false } = {}) => {
  const label = IMAGE_SLOTS[id];
  if (!label) return '';
  return html`<figure class="img-slot${wide ? ' img-slot--wide' : ''}" data-placeholder="Photograph ${id}: ${label}" data-owner="Brand and creative"><figcaption><span class="img-slot__id">${id}</span><span class="img-slot__label">${label}</span><span class="img-slot__note">Photograph to be produced · 4:3 · see docs/IMAGE-SPECS.md</span></figcaption></figure>`;
};

// ---- cards -----------------------------------------------------------------
export const serviceCard = (s, c) => html`
  <article class="card svc-card">
    <div class="svc-card__top"><span class="icon-tile">${icon(s.icon)}</span>${stageChip(stagesLabel(s.stages, c))}</div>
    <h3><a class="stretched" href="${s.href || `/what-we-do/${s.slug}/`}" data-track="solution_tile_click" data-solution="${s.slug}">${s.name}</a></h3>
    <p>${s.oneLiner}</p>
    <span class="svc-card__go">Explore${icon('arrow')}</span>
  </article>`;

export const aiServiceCard = () => html`
  <article class="card svc-card svc-card--ai">
    <div class="svc-card__top"><span class="icon-tile">${icon('spark')}</span>${stageChip('All stages')}</div>
    <h3><a class="stretched" href="/ai/" data-track="solution_tile_click" data-solution="ai">AI & Indegene Cortex</a></h3>
    <p>Indegene Cortex is the context layer that powers how modern life sciences operations run. Here it supports targeting, content adaptation and agentic workflows, with people approving each release.</p>
    <span class="svc-card__go">See how AI works here${icon('arrow')}</span>
  </article>`;

export const caseTile = (k, { glass = false, headingLevel = 3 } = {}) => {
  const h = raw(`h${headingLevel}`);
  const first = k.headline[0];
  return html`
  <article class="card case-tile${glass ? ' card--glass' : ''}" data-industry="${k.industry}" data-stage="${k.stage}" data-therapy="${k.therapyArea}" data-services="${k.services.join(' ')}">
    <div class="case-tile__metric"><span class="case-tile__value">${first.value}</span><span class="case-tile__label">${first.label}</span>${verify(first.verify)}</div>
    <${h}><a href="/case-studies/${k.slug}/" class="stretched" data-track="case_card_click" data-case="${k.slug}">${k.cardTitle || k.title}</a></${h}>
    <p class="case-tile__summary">${k.summary}</p>
    <div class="tags">${tag(k.therapyArea)}${tag(k.stage, 'muted')}</div>
  </article>`;
};

export const insightCard = (a, i = 0) => html`
  <article class="card insight-card">
    <p class="kicker">${a.topic} · ${a.readMinutes} min read</p>
    <h3><a href="/insights/${a.slug}/" class="stretched">${a.title}</a></h3>
    <p>${a.dek}</p>
    ${isReview() ? html`<p class="insight-card__status">${a.status}</p>` : ''}
  </article>`;

export const personCard = (p) => html`
  <article class="card person-card">
    <div><p class="person-card__role">${p.role}</p>${ph(p)}</div>
  </article>`;

export const ctaBand = ({ title, text, primary, secondary }) => html`
  <section class="cta-band" aria-label="${title}">
    <div class="container cta-band__inner">
      <h2>${title}</h2>${text ? html`<p>${text}</p>` : ''}
      <div class="actions">${primary ? button({ size: 'lg', ...primary }) : ''}${secondary ? button({ variant: 'secondary-dark', size: 'lg', iconName: '', ...secondary }) : ''}</div>
    </div>
  </section>`;

export const faqList = (faqs) => html`
  <div class="faq">${faqs.map((f) => html`
    <details class="faq__item" data-track-toggle="faq_toggle">
      <summary><span>${f.q}</span>${icon('plus')}</summary>
      <div class="faq__body"><p>${f.a}</p></div>
    </details>`)}</div>`;

// ---- third-party platforms ---------------------------------------------------
// Platform names are shown as plain text, never logos: a logo wall implies a
// partnership or endorsement that has not been confirmed. Every list of
// third-party names carries the trademark line.
export const TRADEMARK_NOTE = 'Product names are trademarks of their respective owners. Their use does not imply endorsement by, or partnership with, those companies unless stated.';
export const trademarkNote = () => html`<p class="tm-note">${TRADEMARK_NOTE}</p>`;
export const platformList = (names, { label = 'Platforms', note = true } = {}) => html`
  <ul class="platforms" aria-label="${label}">${names.map((n) => html`<li>${n}</li>`)}</ul>${note ? trademarkNote() : ''}`;

// Signature unchanged for existing callers; the second argument is no longer needed.
export const logoWall = (groups, _partnersByName) => html`
  <div class="logo-wall logo-wall--text">${groups.map((g) => html`
    <div class="logo-group"><p class="logo-group__label">${g.label}</p>
      <ul class="platforms">${g.names.map((n) => html`<li>${n}</li>`)}</ul>
    </div>`)}</div>
  ${trademarkNote()}`;

// A figure with an open verify note keeps its flag on every surface. Prefer a
// headline metric without one; fall back to the first metric, flagged.
export const cleanHeadline = (k) => k.headline.find((m) => !m.verify) || k.headline[0];
export const proofChip = (k) => {
  if (!k) return '';
  const m = cleanHeadline(k);
  return html`<a class="proof-chip" href="/case-studies/${k.slug}/"><strong>${m.value}</strong><span>${m.label}</span><span>${k.therapyArea} · read case</span></a>${verify(m.verify)}`;
};

// ---- certifications, as Indegene states them -------------------------------
// ISO/IEC 27001, 27701 and SOC 2 appear only in Indegene's Technical and Organizational
// Measures (listed on indegene.com/policies; the PDF refuses direct links), CMMI Level 5 on
// the Recognition page. One sentence, used wherever the site mentions them.
export const certLine = (c) => {
  const cert = c.credentials.badges.find((b) => b.title === 'Certified');
  return html`Indegene is certified to ISO/IEC 27001:2022 and ISO/IEC 27701:2019 by BSI, as its Technical and Organizational Measures state (indegene.com policies). The same document lists SOC 2 among its security audits. CMMI Level 5 is on Indegene's recognition page.${verify(cert?.verify)}`;
};

// ---- trust strip -----------------------------------------------------------
export const trustStrip = (c) => {
  const cr = c.credentials;
  const sources = [...new Set([cr.endorsementSource, ...cr.stats.map((s) => s.source), ...cr.badges.map((b) => b.source)])];
  const n = (src) => sources.indexOf(src) + 1;
  return html`
  <section class="trust" aria-labelledby="trust-h">
    <div class="container">
      <h2 id="trust-h" class="visually-hidden">Part of Indegene</h2>
      <div class="trust__row">
        <p class="trust__endorse">Omnichannel Marketing &amp; Media Operations is <strong>a practice of Indegene</strong>, the AI-native operating partner for modern life sciences.${verify(cr.verify)}</p>
        <div class="stats stats--4 on-dark">${cr.stats.map((s) => stat(s, { src: `Indegene · source ${n(s.source)}` }))}</div>
      </div>
      <div class="badges-wrap" tabindex="0" role="region" aria-label="Indegene recognitions and certifications (scrollable)"><ul class="badges">${cr.badges.map((b) => html`<li class="badge">${b.citation ? html`<span class="visually-hidden">${b.citation}. </span>` : ''}<span class="badge__title"${b.citation ? raw(' aria-hidden="true"') : ''}>${icon(b.title === 'Certified' || b.title.startsWith('CMMI') ? 'shield' : 'award')}${b.title}</span><span class="badge__detail"${b.citation ? raw(' aria-hidden="true"') : ''}>${b.detail}</span><span class="badge__year">${b.year ? `${b.year} · ` : ''}Indegene · source ${n(b.source)}</span>${verify(b.verify)}</li>`)}</ul></div>
      <p class="badges-hint">Swipe to see all recognitions</p>
      <details class="sources"><summary>${icon('info')}Sources and notes</summary>
        <ol>${sources.map((s) => html`<li>${String(s).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</li>`)}</ol>
        <p>Figures and recognitions belong to Indegene, the parent company, as published on its website. Figures for the Omnichannel Marketing &amp; Media Operations practice are labeled as such.</p>
      </details>
    </div>
  </section>`;
};

// ---- exploded workflow -------------------------------------------------------
export const workflow = (c, { id = 'wf' } = {}) => {
  const st = c.lifecycle.stages;
  const svcNames = (ids) => ids.map((s) => c.serviceMap[s]).filter(Boolean);
  // The phase (Plan / Build & release / Run & measure) is the buyer-facing label; capabilities are not shown.
  const phaseName = (s) => (c.phaseOfStage && c.phaseOfStage(s.n) ? c.phaseOfStage(s.n).name : s.capability);
  const facet = (s) => html`
    <div class="stack"><span class="kicker">Stage ${String(s.n).padStart(2, '0')} · ${phaseName(s)}</span><h3>${s.name}</h3><p>${s.role}</p></div>
    <div><span class="h-label">Services</span><ul class="tags">${svcNames(s.services).map((x) => html`<li><a class="tag" href="${x.href || `/what-we-do/${x.slug}/`}">${x.name}</a></li>`)}</ul></div>
    <div><span class="h-label">Platforms & IP</span><ul class="chips">${s.tools.map((t) => html`<li>${t}</li>`)}</ul>${s.ai ? html`<p class="small muted">${s.ai}</p>` : ''}</div>
    <div><span class="h-label">Proof</span>${s.proof ? proofChip(c.caseMap[s.proof]) : html`<p class="small muted">${s.proofNote}</p>`}</div>`;
  return html`
  <div class="wf wf--desk" data-tabs data-track-tabs="diagram_interact">
    <div class="wf__groups" aria-hidden="true">${c.phases.map((p) => html`<span class="wf__group wf__group--${p.id}">${p.name} · ${String(p.from).padStart(2, '0')}–${String(p.to).padStart(2, '0')}</span>`)}</div>
    <div class="wf__track">
      <div class="wf__loop" aria-hidden="true"><svg viewBox="0 0 1000 40" preserveAspectRatio="none"><path d="M994 40 V6 H6 V40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="5 6" vector-effect="non-scaling-stroke"/></svg><span class="wf__loop-label">${c.lifecycle.loop.label}</span></div>
      <div class="wf__line" aria-hidden="true"></div>
      <div class="wf__nodes" role="tablist" aria-label="Campaign lifecycle stages">
        ${st.map((s, i) => html`<button type="button" role="tab" class="wf__node" id="${id}-tab-${s.id}" aria-controls="${id}-panel-${s.id}" aria-selected="${i === 0 ? 'true' : 'false'}" tabindex="${i === 0 ? '0' : '-1'}" data-step="${s.id}"><span class="wf__dot" aria-hidden="true">${String(s.n).padStart(2, '0')}</span><span class="wf__name">${s.name}</span></button>`)}
      </div>
    </div>
    <div class="wf__layers" aria-hidden="true">
      <div class="wf__layer wf__layer--ai"><span class="wf__layer-label">Indegene Cortex · AI layer</span>${st.map((s) => html`<span class="wf__cell">${s.ai ? html`<span class="wf__node-ai" aria-hidden="true"></span><span class="wf__ai-label">${s.aiShort}</span>` : html`<span class="wf__ai-label">People-led</span>`}</span>`)}</div>
    </div>
    <div class="wf__panels">
      ${st.map((s, i) => html`<div role="tabpanel" tabindex="0" class="wf__panel" id="${id}-panel-${s.id}" aria-labelledby="${id}-tab-${s.id}"${i === 0 ? '' : raw(' hidden')}>${facet(s)}</div>`)}
    </div>
  </div>
  <div class="wf wf--mob">
    <ol class="wf-m">${st.map((s) => html`<li class="wf-m__item"><details><summary><span class="wf-m__n" aria-hidden="true">${String(s.n).padStart(2, '0')}</span><span class="wf-m__name">${s.name}</span><span class="wf-m__role">${phaseName(s)}</span></summary><div class="wf-m__body">${facet(s)}</div></details></li>`)}</ol>
    <p class="wf-m__loop">${c.lifecycle.loop.label}</p>
  </div>`;
};

// ---- video placeholder ---------------------------------------------------------
export const videoDialog = (v) => {
  const dlg = `video-${v.id}`;
  return html`<dialog class="dialog" id="${dlg}" aria-labelledby="${dlg}-t">
    <div class="dialog__head"><h2 id="${dlg}-t">${v.title}</h2><button type="button" class="icon-btn" data-dialog-close aria-label="Close">${icon('close')}</button></div>
    <p class="dialog__note">${v.status}. Storyboard shown in place of the video.</p>
    <ol class="storyboard">${v.script.map((line) => html`<li>${line}</li>`)}</ol>
    ${ph({ placeholder: `Video not yet produced. ${v.status}.`, owner: 'Marketing' }, { block: true })}
  </dialog>`;
};
export const videoCard = (v, poster = 'campops') => {
  const dlg = `video-${v.id}`;
  return html`
  <figure class="video">
    <button type="button" class="video__poster" data-dialog-open="${dlg}" data-track="video_open" data-video="${v.id}">
      <span class="video__play">${icon('play')}</span>
      <span class="video__meta"><span class="video__title">${v.title}</span><span class="video__dur">${v.duration} · Storyboard</span></span>
    </button>
    <figcaption>${ph({ placeholder: `Video not yet produced. ${v.status}.`, owner: 'Marketing' })}</figcaption>
  </figure>
  <dialog class="dialog" id="${dlg}" aria-labelledby="${dlg}-t">
    <div class="dialog__head"><h2 id="${dlg}-t">${v.title}</h2><button type="button" class="icon-btn" data-dialog-close aria-label="Close">${icon('close')}</button></div>
    <p class="dialog__note">${v.status}. Storyboard shown in place of the video.</p>
    <ol class="storyboard">${v.script.map((line) => html`<li>${line}</li>`)}</ol>
  </dialog>`;
};

// ---- Digital Rep Equivalence chart (to scale: 800 rep-equivalents = full width) ----

// Program years only where the case's own period names them ("October 2021 to October 2022" -> 2021–2022);
// a period that is not stated never gets a year. No "Published" line: the 19 cases share one import date, which
// is not a publication date (re-audit 08 4b). Each case is dated in its Article markup instead (caseDates, seo.mjs).
export const programYears = (period) => {
  const p = String(period || '');
  if (!p || /^not stated/i.test(p)) return '';
  const ys = [...new Set((p.match(/\b(?:19|20)\d{2}\b/g) || []).map(Number))].sort();
  return ys.length ? (ys.length === 1 ? String(ys[0]) : `${ys[0]}–${ys[ys.length - 1]}`) : '';
};
export const snapshot = (k) => html`
  <dl class="snapshot">
    <div><dt>Client</dt><dd>${k.client}</dd></div>
    <div><dt>Therapy area</dt><dd>${k.therapyArea}</dd></div>
    <div><dt>Lifecycle stage</dt><dd>${k.stage}</dd></div>
    ${k.region ? html`<div><dt>Region</dt><dd>${k.region}</dd></div>` : ''}
    ${k.period && k.period !== 'Not stated' ? html`<div><dt>Period</dt><dd>${k.period}</dd></div>` : ''}
    ${programYears(k.period) ? html`<div><dt>Program years</dt><dd>${programYears(k.period)}</dd></div>` : ''}
    <div><dt>Measurement</dt><dd>${k.method}</dd></div>
    ${k.engagementModel ? html`<div><dt>Engagement model</dt><dd>${k.engagementModel}</dd></div>` : ''}
    <div><dt>Channels</dt><dd><ul class="chips">${k.channels.map((ch) => html`<li>${ch}</li>`)}</ul></dd></div>
  </dl>`;

export { html, raw, join };

// ---- offer panels (indegene.com "What We Offer" pattern) ----------------------
// Spec: docs/repositioning/02-offer-component-spec.md. Every group ships open and
// each group title is a plain heading, so the content reads without JS. ui.js
// then picks a mode: desktop scroll-driven unfold (a tall track with a sticky
// frame), desktop click accordion (reduced motion or short viewports, where the
// heading text is upgraded to a button), or stacked and all open below 64em.
// groups: [{ id, name, items: [{ eyebrow, title, href, slug }], image: 'IMG-xx' }]
const ARROW = raw('<svg class="offer-card__arrow" aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7"/></svg>');
// External cells (indegene.com) get an arrow up-right, so the hand-off to another site is visible.
const ARROW_EXT = raw('<svg class="offer-card__arrow offer-card__arrow--ext" aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24"><path d="M7 17L17 7M9 7h8v8"/></svg>');
const PLUS = raw('<svg class="offer__plus" aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg>');
export const offerPanels = (groups, { prefix = 'offer', track = 'offer_panel_open', open = 0 } = {}) => html`
  <div class="offer__track" data-offer-track><div class="offer__frame">
  <div class="offer__row" data-offer data-track-open="${track}">${groups.map((g, i) => {
    const id = `${prefix}-${g.id}`;
    const label = g.image && IMAGE_SLOTS[g.image];
    return html`
    <div class="offer__item${i === open ? ' is-open' : ''}" id="${id}">
      <h3 class="offer__h"><span class="offer__trigger" id="${id}-btn" data-controls="${id}-panel" data-group="${g.id}"><span class="offer__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span class="offer__label">${g.name}</span>${PLUS}</span></h3>
      <div class="offer__panel" id="${id}-panel" role="region" aria-labelledby="${id}-btn">
        ${g.lede ? html`<p class="offer__lede">${g.lede}</p>` : ''}
        <ul class="offer__cards">${g.items.map((it) => html`
          <li><a class="offer-card${it.kind ? ` offer-card--${it.kind}` : ''}" href="${it.href}"${it.external ? raw(' rel="noopener" data-track="outbound_click"') : html` data-track="solution_tile_click" data-solution="${it.slug || ''}"`}><span class="offer-card__eyebrow">${it.eyebrow}</span><span class="offer-card__title">${it.title}${it.verify ? verify(it.verify) : ''}</span>${it.external ? html`<span class="visually-hidden"> (indegene.com)</span>` : ''}${it.external ? ARROW_EXT : ARROW}</a></li>`)}
        </ul>
        ${label ? html`<figure class="img-slot offer__strip" data-placeholder="Photograph ${g.image}: ${label}" data-owner="Brand and creative"><figcaption><span class="img-slot__id">${g.image}</span><span class="img-slot__label">${label}</span><span class="img-slot__note">Photograph to be produced · strip crop 4:1 · see docs/IMAGE-SPECS.md</span></figcaption></figure>` : ''}
      </div>
    </div>`; })}
  </div>
  </div></div>`;
