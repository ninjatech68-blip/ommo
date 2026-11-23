// Technical Blueprint kit (docs/blueprint/02-visual-language.md).
// Server-rendered SVG built from a small set of parts so every drawing shares
// one notation. Styling lives in assets/css/blueprint.css (classes only, no
// inline styles, CSP-safe). Text is real SVG text; sizes are in viewBox units
// chosen so labels stay readable down to the 1024px breakpoint.
import { html, raw, escape as e } from '../lib/html.mjs';
import { uid } from './components.mjs';

export const pad = (n) => String(n).padStart(2, '0');
const r1 = (n) => Math.round(n * 10) / 10;

// Greedy word wrap by an approximate character budget.
export const wrap = (text, max) => {
  const out = []; let line = '';
  for (const w of String(text).split(/\s+/)) {
    if (line && (line + ' ' + w).length > max) { out.push(line); line = w; } else line = line ? `${line} ${w}` : w;
  }
  if (line) out.push(line);
  return out;
};

// ---- primitives (return SVG strings) ------------------------------------------
// draw: optional draw-on order group (1..6) for figures that draw once.
const dcls = (draw) => (draw ? ` bp-d bp-d${draw}` : '');
const pl = (draw) => (draw ? ' pathLength="1"' : '');

export const text = (x, y, t, { cls = 'bp-label', anchor = 'start', lh = 19, max = 0, draw = 0 } = {}) => {
  const lines = max ? wrap(t, max) : [String(t)];
  const dy = (i) => (i === 0 ? 0 : lh);
  return `<text class="${cls}${draw ? ` bp-t bp-t${draw}` : ''}" x="${r1(x)}" y="${r1(y)}" text-anchor="${anchor}">${lines.map((l, i) => `<tspan x="${r1(x)}" dy="${dy(i)}">${e(l)}</tspan>`).join('')}</text>`;
};

export const rect = (x, y, w, h, { cls = 'bp-obj', draw = 0, rx = 1 } = {}) =>
  `<rect class="${cls}${dcls(draw)}" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${rx}"${pl(draw)}/>`;

export const path = (d, { cls = 'bp-flow', draw = 0, arrow = '', both = false } = {}) =>
  `<path class="${cls}${dcls(draw)}" d="${d}"${arrow ? ` marker-end="url(#${arrow})"` : ''}${arrow && both ? ` marker-start="url(#${arrow})"` : ''}${pl(draw)}/>`;

export const line = (x1, y1, x2, y2, opts = {}) => path(`M${r1(x1)} ${r1(y1)}L${r1(x2)} ${r1(y2)}`, opts);

// Callout balloon: 01–10 are lifecycle stages, letters are local callouts.
export const balloon = (cx, cy, label, { on = false, draw = 0, r = 13 } = {}) =>
  `<g class="bp-balloon${on ? ' is-on' : ''}${draw ? ` bp-t bp-t${draw}` : ''}"><circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r}"/><text x="${r1(cx)}" y="${r1(cy + 5)}" text-anchor="middle">${e(label)}</text></g>`;

// Leader: dot on the object, one segment (+ optional shoulder) to the label end.
export const leader = (x1, y1, x2, y2, { draw = 0 } = {}) =>
  `<circle class="bp-dot${draw ? ` bp-t bp-t${draw}` : ''}" cx="${r1(x1)}" cy="${r1(y1)}" r="3"/>${line(x1, y1, x2, y2, { cls: 'bp-sec', draw })}`;

// Dimension span with end ticks and a centred label (stage ranges, phases, scope).
export const span = (x1, x2, y, label, { below = false, draw = 0, cls = '' } = {}) => {
  const t = 7;
  const ly = below ? y + 22 : y - 9;
  return `<g class="bp-span ${cls}">${line(x1, y, x2, y, { cls: 'bp-dim', draw })}${line(x1, y - t, x1, y + t, { cls: 'bp-dim', draw })}${line(x2, y - t, x2, y + t, { cls: 'bp-dim', draw })}${text((x1 + x2) / 2, ly, label, { cls: 'bp-dimlabel', anchor: 'middle', draw })}</g>`;
};

// Human checkpoint ("hold point"): filled square on the flow, with a label.
export const hold = (x, y, label = '', { anchor = 'start', dx = 12, dy = 5, draw = 0, max = 0 } = {}) =>
  `<g class="bp-hold${draw ? ` bp-t bp-t${draw}` : ''}"><rect x="${r1(x - 5)}" y="${r1(y - 5)}" width="10" height="10"/>${label ? text(x + (anchor === 'end' ? -dx : dx), y + dy, label, { cls: 'bp-note', anchor, max }) : ''}</g>`;

// Gate: diamond with a short code inside and a label beside.
export const gate = (x, y, code, label = '', { draw = 0, below = true, max = 16 } = {}) =>
  `<g class="bp-gate${draw ? ` bp-t bp-t${draw}` : ''}"><path d="M${r1(x)} ${r1(y - 15)}L${r1(x + 15)} ${r1(y)}L${r1(x)} ${r1(y + 15)}L${r1(x - 15)} ${r1(y)}Z"/><text class="bp-gate__code" x="${r1(x)}" y="${r1(y + 5)}" text-anchor="middle">${e(code)}</text>${label ? text(x, below ? y + 36 : y - 26, label, { cls: 'bp-note', anchor: 'middle', max }) : ''}</g>`;

// Zone: ownership or regulated area. dashed = outside our scope; hatch = client-controlled zone.
export const zone = (x, y, w, h, label, { dashed = false, hatch = '', draw = 0, labelPos = 'top' } = {}) =>
  `<g class="bp-zone">${hatch ? `<rect class="bp-hatch" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="url(#${hatch})"/>` : ''}${rect(x, y, w, h, { cls: dashed ? 'bp-zone__edge is-dashed' : 'bp-zone__edge', draw, rx: 0 })}${text(x + 12, labelPos === 'top' ? y + 22 : y + h - 12, label, { cls: 'bp-zone__label', draw })}</g>`;

// Build-time guard (03-ux-visual.md P1-2): warn when a wrapped label would run
// past its box. Widths are approximate (viewBox units per character).
const warned = new Set();
const fitCheck = (x, y, w, h, title, titleLines, subLines, ty) => {
  const lastTitle = ty + (titleLines.length - 1) * 19;
  const bottom = (subLines.length ? lastTitle + 21 + (subLines.length - 1) * 18 : lastTitle) + 5;
  const wide = Math.max(...titleLines.map((l) => l.length * 7.2), ...subLines.map((l) => l.length * 6.4)) + 18;
  const issues = [];
  if (bottom > y + h - 2) issues.push(`text bottom ${Math.round(bottom - y)} > box height ${h}`);
  if (wide > w + 4) issues.push(`text width ~${Math.round(wide)} > box width ${w}`);
  const key = `${title}|${issues.join()}`;
  if (issues.length && !warned.has(key)) { warned.add(key); console.warn(`  [bp] label overflow in "${title}": ${issues.join('; ')}`); }
};

// A labeled box (system, step or part) with optional balloon.
export const box = (x, y, w, h, title, { sub = '', n = '', state = '', dashed = false, draw = 0, max = 0, smax = 0, center = false } = {}) => {
  const cls = `bp-box${state ? ` is-${state}` : ''}${dashed ? ' is-dashed' : ''}`;
  const tx = center ? x + w / 2 : x + 14;
  const anchor = center ? 'middle' : 'start';
  const titleLines = max ? wrap(title, max) : [title];
  const ty = n ? y + 50 : y + 27;
  fitCheck(x, y, w, h, title, titleLines, sub ? ((smax || max) ? wrap(sub, smax || max) : [sub]) : [], ty);
  return `<g class="${cls}">${rect(x, y, w, h, { cls: 'bp-box__edge', draw, rx: 1 })}${n ? `<text class="bp-box__n${draw ? ` bp-t bp-t${draw}` : ''}" x="${r1(tx)}" y="${r1(y + 22)}" text-anchor="${anchor}">${e(n)}</text>` : ''}${text(tx, ty, title, { cls: 'bp-box__t', anchor, max, draw })}${sub ? text(tx, ty + titleLines.length * 19 + 2, sub, { cls: 'bp-box__s', anchor, max: smax || max, lh: 18, draw }) : ''}</g>`;
};

// Projection tie from a part down to a layer, ending in a node.
export const tie = (x, y1, y2, { draw = 0 } = {}) => `${line(x, y1, x, y2, { cls: 'bp-tie', draw })}<circle class="bp-node${draw ? ` bp-t bp-t${draw}` : ''}" cx="${r1(x)}" cy="${r1(y2)}" r="3.5"/>`;

// ---- svg + figure -------------------------------------------------------------
export function svg(w, h, body, { grid = false, cls = '' } = {}) {
  const id = uid('bp');
  const defs = `<defs>`
    + `<marker id="${id}-a" class="bp-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M1 1L9 5L1 9"/></marker>`
    + `<pattern id="${id}-h" class="bp-hatchp" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8"/></pattern>`
    + (grid ? `<pattern id="${id}-g1" width="8" height="8" patternUnits="userSpaceOnUse"><path class="bp-grid-minor" d="M8 0H0V8"/></pattern><pattern id="${id}-g8" width="64" height="64" patternUnits="userSpaceOnUse"><rect width="64" height="64" fill="url(#${id}-g1)"/><path class="bp-grid-major" d="M64 0H0V64"/></pattern>` : '')
    + `</defs>`;
  const b = typeof body === 'function' ? body({ arrow: `${id}-a`, hatch: `${id}-h` }) : body;
  return `<svg class="bp-svg ${cls}" viewBox="0 0 ${w} ${h}" focusable="false" aria-hidden="true">${defs}${grid ? `<rect class="bp-grid" width="${w}" height="${h}" fill="url(#${id}-g8)"/>` : ''}${b}</svg>`;
}

// Figure: drawing (hidden from assistive tech) + its text equivalent + caption.
// The text equivalent is the visible version below 64em.
export const figure = ({ id = '', title, scope = '', source = '', notes = [], drawing, textEq, cls = '', draw = false, dark = false }) => html`
<figure class="bp${dark ? ' bp--dark' : ''}${draw ? ' bp--draw' : ''}${cls ? ` ${cls}` : ''}"${id ? html` id="${id}"` : ''}${draw ? raw(' data-bp-draw') : ''}>
  <div class="bp__draw">${raw(drawing)}</div>
  <div class="bp__text">${textEq}</div>
  <figcaption class="bp__cap"><span class="bp__title">${title}</span>${scope ? html` <span class="bp__scope">${scope}</span>` : ''}${notes.length ? html`<span class="bp__notes">${notes.map((n) => html`<span>${n}</span>`)}</span>` : ''}${source ? html` <span class="bp__src">Source: ${source}</span>` : ''}</figcaption>
</figure>`;

// =============================================================================
// Diagram kit v2 (style frame v1 §02–04, approved Nov 2026). Seven node types,
// three connectors, phase tints, soft two-layer depth and draw-on motion.
// Colour carries one meaning each: cyan = flow, gradient = release gates,
// magenta = human checkpoint or approval ONLY, blue = systems and platforms.
// CSP-safe: classes and SVG presentation attributes only (no style attributes).
// Draw-on: groups carry .k-in / paths .k-draw plus a .kd-N delay class; kit.js arms
// a figure only when motion is allowed, so without JS the drawing is complete.
// =============================================================================
export const KC = {
  flow: '#007FA3', flowTile: '#E6F7FC', line: '#D5DCE8', ret: '#5D6A7E',
  blue: '#003EA1', blueFace: '#F3F7FD', bluePlate: '#DCE6F5',
  mag: '#D4006F', magText: '#C5007C', magFace: '#FFF0F7',
  ink: '#0F172A', slate: '#334155', muted: '#5D6A7E', team: '#7A87A1', midnight: '#0A1530', cyan5: '#00C0F3',
  phase: { plan: '#003EA1', build: '#007FA3', run: '#6B3FB0' },
};
// Zone tints: phase planes, ownership planes and lanes. [fill, stroke, dashed]
const ZT = {
  plan: ['#F1F6FD', '#C9D6EA'], build: ['#EFFAFD', '#BFE6F2'], run: ['#F6F2FC', '#D9CCEF'],
  ind: ['#EFFAFD', '#7FCDE3'], client: ['#F1F6FD', '#8FA9D6'], tp: ['#F7F8FA', '#A3AEC2', true],
  team: ['#F8F8F8', '#A3AEC2', true], white: ['#FFFFFF', '#D5DCE8'],
};

// Line icons on a 24 px grid (style frame §07 set plus a few drawing-only marks).
const ICONS = {
  email: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.8 7.2 12 13l8.2-5.8"/>',
  sms: '<path d="M5 4.5h14a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-8.5L6 20.5v-3.5H5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2Z"/><path d="M8 10.75h.01M12 10.75h.01M16 10.75h.01" stroke-width="2.2"/>',
  web: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18M6.5 6.5h.01M9 6.5h.01"/><path d="M7 13h5M7 16h3M15 13h2v3h-2z"/>',
  paid: '<path d="M4 10v4a1 1 0 0 0 1 1h2.5l6.5 4V5L7.5 9H5a1 1 0 0 0-1 1Z"/><path d="M17.5 9.5a3.5 3.5 0 0 1 0 5M19.8 7a7 7 0 0 1 0 10"/>',
  events: '<rect x="3" y="4" width="18" height="12" rx="2.5"/><path d="M8.5 20h7M12 16v4"/><circle cx="12" cy="8.6" r="2"/><path d="M8.6 13.6a3.6 3.6 0 0 1 6.8 0"/>',
  crm: '<ellipse cx="12" cy="6" rx="7" ry="2.5"/><path d="M5 6v12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6"/><path d="M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>',
  qa: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V3h6v1"/><path d="m8.6 12.8 2.3 2.3 4.5-4.6"/>',
  approval: '<circle cx="9.5" cy="8" r="3.5"/><path d="M3 20a6.5 6.5 0 0 1 10.6-5"/><path d="m15 17.2 2 2 4-4.2"/>',
  analytics: '<path d="M4 20h16"/><path d="M7 16.5v-3M12 16.5V10M17 16.5V7.5"/><path d="m5 10 5-4 4 2.5L19.5 4"/>',
  audience: '<circle cx="12" cy="8" r="3"/><path d="M6.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="5" cy="10.5" r="2"/><circle cx="19" cy="10.5" r="2"/><path d="M2 18a3 3 0 0 1 4.3-2.7M22 18a3 3 0 0 0-4.3-2.7"/>',
  stack: '<path d="m12 3.5 8.5 4.25L12 12 3.5 7.75Z"/><path d="m3.5 12 8.5 4.25L20.5 12M3.5 16.25 12 20.5l8.5-4.25"/>',
  shield: '<path d="M12 3.5 19 6v5.5c0 4.2-3 7.6-7 9-4-1.4-7-4.8-7-9V6Z"/><path d="M12 8.5v4.5M12 16h.01"/>',
  person: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  spark: '<path d="M12 3.5c.6 4.4 2.4 6.3 7 7-4.6.7-6.4 2.6-7 7-.6-4.4-2.4-6.3-7-7 4.6-.7 6.4-2.6 7-7Z"/><path d="M19 3.5v3M17.5 5h3"/>',
  route: '<circle cx="6" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="M8 6h7a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h7"/>',
  doc: '<path d="M7 3.5h7l4 4v12.5a.5.5 0 0 1-.5.5h-10.5a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5Z"/><path d="M14 3.5V8h4M9 12h6M9 15.5h6"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  play: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m10 9 5 3-5 3Z"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
  social: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.3 10.8 7.4-3.6M8.3 13.2l7.4 3.6"/>',
  ehr: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V3h6v1M12 9.5v6M9 12.5h6"/>',
  display: '<rect x="3.5" y="4" width="17" height="12" rx="2"/><path d="M8.5 20h7M12 16v4M7 12.5l3-3 2.5 2.5L17 7.5"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15Z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  tag: '<path d="M3.5 12.5v-8a1 1 0 0 1 1-1h8l8 8-9 9Z"/><circle cx="8" cy="8" r="1.3"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 12h.01" stroke-width="2.4"/>',
  tune: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
};
export const KICONS = Object.keys(ICONS);

const T = (x, y, s, cls, anchor = 'start', fill = '') => `<text class="${cls}" x="${r1(x)}" y="${r1(y)}" text-anchor="${anchor}"${fill ? ` fill="${fill}"` : ''}>${e(s)}</text>`;
const lines = (v) => (v == null || v === '' ? [] : Array.isArray(v) ? v : [v]);

// kit(id) returns the helpers bound to one SVG's defs (ids are unique per SVG).
function kit(id) {
  let seq = 0;
  const extra = [];
  const D = (o = {}) => Math.max(0, Math.min(30, o.d ?? seq++));
  const G = (d, inner) => `<g class="k-in kd-${d}">${inner}</g>`;
  const depth = `url(#${id}-dp)`;
  const K = {
    id, depth, sig: `url(#${id}-sg)`, deep: `url(#${id}-dg)`, zoneH: `url(#${id}-zh)`, zoneV: `url(#${id}-zv)`,
    arrow: `url(#${id}-ar)`, arrowRet: `url(#${id}-rr)`, arrowSlate: `url(#${id}-sr)`,
    defs: () => extra.join(''),
    // Set the next delay index of the auto sequence.
    at: (n) => { seq = n; return ''; },
    // userSpaceOnUse gradient for a release path (cyan 700 to magenta).
    grad: (name, x1, y1, x2, y2, stops = [['0', '#007FA3'], ['.5', '#0077B0'], ['1', '#C5007C']]) => {
      extra.push(`<linearGradient id="${id}-${name}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`);
      return `url(#${id}-${name})`;
    },
    text: (x, y, v, cls = 'k-s', { anchor = 'start', lh = 17, fill = '' } = {}) => lines(v).map((l, i) => T(x, y + i * lh, l, cls, anchor, fill)).join(''),
    kk: (x, y, s, { anchor = 'start', g = false } = {}) => T(x, y, String(s).toUpperCase(), g ? 'k-k k-k--g' : 'k-k', anchor, g ? K.deep : ''),
    icon: (name, x, y, size = 24, color = KC.flow) => `<g class="k-ic" transform="translate(${r1(x)} ${r1(y)}) scale(${Math.round(size / 24 * 1000) / 1000})" color="${color}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</g>`,
    group: (inner, o = {}) => G(D(o), inner),

    // ---- nodes ----------------------------------------------------------------
    // Step: white card, soft depth, phase tint on the leading edge.
    step: (x, y, w, h, title, sub = [], o = {}) => {
      const s = lines(sub), ts = lines(title), n = o.n ? 1 : 0;
      const tot = ts.length * 18 - 2 + s.length * 16.5 + n * 19;
      const top = y + (h - tot) / 2;
      const ty = top + 12 + n * 19;
      return G(D(o), `<g filter="${depth}"><rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="10" fill="#fff" stroke="${KC.line}"/></g>`
        + `<path d="M${r1(x + 1.5)} ${r1(y + 12)}V${r1(y + h - 12)}" stroke="${KC.phase[o.phase || 'build']}" stroke-width="3" stroke-linecap="round"/>`
        + (n ? T(x + 16, top + 11, o.n, 'k-n') : '')
        + (o.icon ? K.icon(o.icon, x + w - 34, y + 12, 22, KC.phase[o.phase || 'build']) : '')
        + K.text(x + 16, ty, ts, 'k-t', { lh: 18 }) + K.text(x + 16, ty + (ts.length - 1) * 18 + 19, s, 'k-s', { lh: 16.5 }));
    },
    // System or platform: stacked blue plate with a platform icon tile.
    system: (x, y, w, h, title, sub = [], o = {}) => {
      const s = lines(sub), ts = lines(title);
      const tot = ts.length * 18 - 2 + s.length * 16.5;
      const ty = y + (h - tot) / 2 + 12;
      const tile = o.tile ?? 30;
      const tyy = o.tileTop ? y + 12 : y + h / 2 - tile / 2;
      return G(D(o), `<rect x="${r1(x + 6)}" y="${r1(y + 6)}" width="${r1(w)}" height="${r1(h)}" rx="10" fill="${KC.bluePlate}"/>`
        + `<g filter="${depth}"><rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="10" fill="${KC.blueFace}" stroke="${KC.blue}" stroke-width="1.5"/></g>`
        + (tile ? `<rect x="${r1(x + 12)}" y="${r1(tyy)}" width="${tile}" height="${tile}" rx="6" fill="${KC.blue}"/>` + K.icon(o.icon || 'stack', x + 12 + tile * 0.17, tyy + tile * 0.17, tile * 0.66, '#fff') : '')
        + K.text(x + (tile ? 24 + tile : 16), ty, ts, 'k-t', { lh: 18 }) + K.text(x + (tile ? 24 + tile : 16), ty + (ts.length - 1) * 18 + 19, s, 'k-s k-s--ink', { lh: 16.5 })
        + (o.extra || ''));
    },
    // Channel: white card with its icon in a cyan tile; label in k-c (or bold title + subs).
    channel: (x, y, w, h, icon, label, o = {}) => {
      const ls = lines(label), s = lines(o.sub);
      const tile = o.tile ?? 34;
      const tot = ls.length * 16 - 2 + s.length * 16.5;
      const ty = y + (h - tot) / 2 + 11;
      const tx = x + 20 + tile;
      return G(D(o), `<g filter="${depth}"><rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="10" fill="#fff" stroke="${KC.line}"/></g>`
        + `<rect x="${r1(x + 10)}" y="${r1(y + h / 2 - tile / 2)}" width="${tile}" height="${tile}" rx="7" fill="${KC.flowTile}"/>` + K.icon(icon, x + 10 + tile * 0.147, y + h / 2 - tile * 0.353, tile * 0.706, KC.flow)
        + K.text(tx, ty, ls, s.length ? 'k-c k-c--b' : 'k-c', { lh: 16 }) + K.text(tx, ty + (ls.length - 1) * 16 + 18, s, 'k-s', { lh: 16.5 }));
    },
    // Chip: small channel pill (icon + one short label).
    chip: (x, y, w, icon, label, o = {}) => G(D(o), `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="34" rx="17" fill="#F1FAFE" stroke="#BFE6F2"/>`
      + K.icon(icon, x + 9, y + 7, 20, KC.flow) + T(x + 35, y + 22, label, 'k-c k-c--sm')),
    // Team: people, not systems. Dashed outline, neutral fill.
    team: (x, y, w, h, title, sub = [], o = {}) => {
      const s = lines(sub), ts = lines(title);
      const tot = ts.length * 18 - 2 + s.length * 16.5;
      const ty = y + (h - tot) / 2 + 12;
      return G(D(o), `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="10" fill="#F8F8F8" stroke="${KC.team}" stroke-dasharray="5 4"/>`
        + K.icon(o.icon || 'audience', x + 12, y + h / 2 - 13, 26, KC.slate)
        + K.text(x + 48, ty, ts, 'k-t', { lh: 18 }) + K.text(x + 48, ty + (ts.length - 1) * 18 + 19, s, 'k-s', { lh: 16.5 }));
    },
    // Human checkpoint: magenta, and only here. s = inner square size.
    check: (cx, cy, s, o = {}) => {
      const h = s / 2, ic = s * 0.58;
      const lab = lines(o.label), sub = lines(o.sub), pos = o.pos || 'below';
      const n = lab.length * 17 + sub.length * 16;
      let tx = cx, ty = cy + h + 30, anchor = 'middle';
      if (pos === 'right') { tx = cx + h + 18; anchor = 'start'; ty = cy - n / 2 + 13; }
      if (pos === 'left') { tx = cx - h - 18; anchor = 'end'; ty = cy - n / 2 + 13; }
      if (pos === 'above') { ty = cy - h - 20 - (n - 17); }
      if (o.ty != null) ty = o.ty;
      return G(D(o), `<rect x="${r1(cx - h - 7)}" y="${r1(cy - h - 7)}" width="${r1(s + 14)}" height="${r1(s + 14)}" rx="10" fill="none" stroke="${KC.mag}" stroke-opacity=".35"/>`
        + `<g filter="${depth}"><rect x="${r1(cx - h)}" y="${r1(cy - h)}" width="${r1(s)}" height="${r1(s)}" rx="${s > 30 ? 8 : 6}" fill="${KC.magFace}" stroke="${KC.mag}" stroke-width="2"/></g>`
        + K.icon('approval', cx - ic / 2, cy - ic / 2, ic, KC.magText)
        + K.text(tx, ty, lab, o.small ? 'k-cp k-cp--sm' : 'k-cp', { anchor, lh: 17 }) + K.text(tx, ty + (lab.length ? (lab.length - 1) * 17 + 18 : 0), sub, 'k-s', { anchor, lh: 16 }));
    },
    // Release gate: gradient diamond, code inside, check named beside or below.
    gate: (cx, cy, code, o = {}) => {
      const r = o.r ?? 34, R = r + 10, lab = lines(o.label);
      const pos = o.pos || 'below';
      const lt = pos === 'right' ? K.text(cx + R + 12, cy - (lab.length * 17) / 2 + 12, lab, 'k-s k-s--ink') : K.text(cx, cy + R + 32, lab, 'k-s k-s--ink', { anchor: 'middle' });
      return G(D(o), `<path d="M${cx} ${cy - R}L${cx + R} ${cy}L${cx} ${cy + R}L${cx - R} ${cy}Z" fill="none" stroke="${K.sig}" stroke-width="1.5" stroke-opacity=".5"/>`
        + `<g filter="${depth}"><path d="M${cx} ${cy - r}L${cx + r} ${cy}L${cx} ${cy + r}L${cx - r} ${cy}Z" fill="${K.deep}"/></g>`
        + T(cx, cy + (r < 26 ? 5 : 6), code, r < 26 ? 'k-gate k-gate--sm' : 'k-gate', 'middle') + lt);
    },
    // Output: the result, set on midnight with a nested-arch mark.
    output: (x, y, w, h, title, sub = [], o = {}) => {
      const s = lines(sub), ts = lines(title);
      const tot = ts.length * 18 - 2 + s.length * 16.5;
      const ty = y + (h - tot) / 2 + 12;
      const ax = x + w - 32, ay = y + h - 12;
      const tx = x + (o.icon ? 48 : 16);
      return G(D(o), `<g filter="${depth}"><rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="10" fill="${KC.midnight}"/></g>`
        + (o.icon ? K.icon(o.icon, x + 14, y + h / 2 - 12, 24, KC.cyan5) : '')
        + K.text(o.center ? x + w / 2 : tx, ty, ts, 'k-t k-t--on', { lh: 18, anchor: o.center ? 'middle' : 'start' }) + K.text(tx, ty + (ts.length - 1) * 18 + 19, s, 'k-s k-s--on', { lh: 16.5 })
        + (o.mark === false || h < 50 ? '' : `<path d="M${ax} ${ay}V${ay - 16}H${ax + 16}V${ay}M${ax + 5} ${ay}V${ay - 11}H${ax + 11}V${ay}" fill="none" stroke="${KC.cyan5}" stroke-width="1.5"/>`));
    },
    // Exit: a solid, distinct path out of the commercial flow (safety, medical).
    exit: (x, y, w, h, title, sub = [], o = {}) => {
      const s = lines(sub), ts = lines(title);
      const tot = ts.length * 18 - 2 + s.length * 16.5;
      const ty = y + (h - tot) / 2 + 12;
      return G(D(o), `<g filter="${depth}"><rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="10" fill="#fff" stroke="${KC.slate}" stroke-width="2"/></g>`
        + `<rect x="${r1(x + 12)}" y="${r1(y + h / 2 - 17)}" width="34" height="34" rx="7" fill="${KC.slate}"/>` + K.icon(o.icon || 'shield', x + 17, y + h / 2 - 12, 24, '#fff')
        + K.text(x + 58, ty, ts, 'k-t', { lh: 18 }) + K.text(x + 58, ty + (ts.length - 1) * 18 + 19, s, 'k-s k-s--ink', { lh: 16.5 }));
    },
    // Zone: phase plane, ownership plane, lane, or the gradient-edged release zone.
    zone: (x, y, w, h, o = {}) => {
      const kind = o.kind || 'build';
      const rx = o.rx ?? 16;
      const z = ZT[kind] || ZT.build;
      const body = kind === 'gate'
        ? `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${rx}" fill="${o.vertical ? K.zoneV : K.zoneH}" stroke="${K.sig}" stroke-width="1.5"/>`
        : `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${rx}" fill="${z[0]}" stroke="${z[1]}" stroke-width="${o.sw || 1.25}"${z[2] ? ' stroke-dasharray="6 5"' : ''}/>`;
      const p = o.pad ?? 20, ly = y + (o.ly ?? 28);
      return G(D(o), body + (o.label ? K.kk(x + p, ly, o.label) : '') + (o.tag ? K.kk(x + w - p, ly, o.tag, { anchor: 'end', g: kind === 'gate' }) : '') + (o.note ? K.text(x + w - p, ly, o.note, 'k-s', { anchor: 'end' }) : ''));
    },

    // ---- connectors ------------------------------------------------------------
    flow: (d, o = {}) => G(D(o), `<path d="${d}" fill="none" stroke="${o.color || KC.flow}" stroke-width="${o.w || 2}" stroke-linejoin="round"${o.arrow === false ? '' : ` marker-end="${o.color === KC.slate ? K.arrowSlate : K.arrow}"`}${o.both ? ` marker-start="${K.arrow}"` : ''}/>`),
    // Active path, drawn on as the figure enters view (gradient through gates, or cyan).
    active: (d, stroke, o = {}) => `<path class="k-draw kd-${D(o)}" pathLength="1" d="${d}" fill="none" stroke="${stroke}" stroke-width="${o.w || 3}" stroke-linejoin="round"/>`,
    ret: (d, o = {}) => G(D(o), `<path d="${d}" fill="none" stroke="${KC.ret}" stroke-width="1.75" stroke-dasharray="6 5" stroke-linejoin="round" marker-end="${K.arrowRet}"/>`),
    // Branch: a bus at x with a square junction at (x, jy), arrows on to x2 at each y.
    branch: (x, jy, ys, x2, o = {}) => {
      const lo = Math.min(jy, ...ys), hi = Math.max(jy, ...ys);
      return G(D(o), `<path d="M${x} ${lo}V${hi}" stroke="${KC.flow}" stroke-width="2" fill="none"/>`
        + ys.map((y) => `<path d="M${x} ${y}H${x2}" stroke="${KC.flow}" stroke-width="2" fill="none"${o.arrow === false ? '' : ` marker-end="${K.arrow}"`}/>`).join('')
        + `<rect x="${x - 5}" y="${jy - 5}" width="10" height="10" fill="${KC.flow}"/>`);
    },
    // Merge: lines from x1 at each y into a bus at x, then on to x2 at jy.
    merge: (x1, ys, x, jy, x2, o = {}) => {
      const lo = Math.min(jy, ...ys), hi = Math.max(jy, ...ys);
      return G(D(o), ys.map((y) => `<path d="M${x1} ${y}H${x}" stroke="${KC.flow}" stroke-width="2" fill="none"/>`).join('')
        + `<path d="M${x} ${lo}V${hi}" stroke="${KC.flow}" stroke-width="2" fill="none"/><path d="M${x} ${jy}H${x2}" stroke="${KC.flow}" stroke-width="2" fill="none" marker-end="${K.arrow}"/>`
        + `<rect x="${x - 5}" y="${jy - 5}" width="10" height="10" fill="${KC.flow}"/>`);
    },
    junction: (x, y) => `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" fill="${KC.flow}"/>`,
    // Connector label: centred on x, its bottom line 8 units above y.
    clabel: (x, y, v, o = {}) => { const l = lines(v); return K.text(x, y - 8 - (l.length - 1) * 16, l, o.cls || 'k-s k-s--ink', { anchor: o.anchor || 'middle', lh: 16 }); },
    // Pill badge ("Illustrative", method names).
    badge: (x, y, label = 'Illustrative', o = {}) => { const w = o.w ?? Math.round(label.length * 7.4 + 22); const bx = o.anchor === 'end' ? x - w : x; return `<g class="k-badge"><rect x="${r1(bx)}" y="${r1(y)}" width="${w}" height="24" rx="12" fill="#fff" stroke="#7A87A1"/>${T(bx + w / 2, y + 16.5, label, 'k-n k-n--ink', 'middle')}</g>`; },
  };
  return K;
}

// ksvg: one kit drawing. body(K) returns markup; defs are per SVG, so ids never clash.
export function ksvg(w, h, body, { cls = '' } = {}) {
  const id = uid('k');
  const K = kit(id);
  const b = body(K);
  const defs = `<defs>`
    + `<filter id="${id}-dp" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="1" stdDeviation="1" flood-color="#0B1630" flood-opacity=".07"/><feDropShadow dx="0" dy="8" stdDeviation="9" flood-color="#0B1630" flood-opacity=".08"/></filter>`
    + `<linearGradient id="${id}-sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00C0F3"/><stop offset="1" stop-color="#ED0677"/></linearGradient>`
    + `<linearGradient id="${id}-dg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0077B0"/><stop offset="1" stop-color="#C5007C"/></linearGradient>`
    + `<linearGradient id="${id}-zh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F1FAFE"/><stop offset="1" stop-color="#FDF3F8"/></linearGradient>`
    + `<linearGradient id="${id}-zv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F1FAFE"/><stop offset="1" stop-color="#FDF3F8"/></linearGradient>`
    + `<marker id="${id}-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M1 1L9 5L1 9Z" fill="#007FA3"/></marker>`
    + `<marker id="${id}-rr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M1 1L9 5L1 9" fill="none" stroke="#5D6A7E" stroke-width="1.6"/></marker>`
    + `<marker id="${id}-sr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path d="M1 1L9 5L1 9Z" fill="#334155"/></marker>`
    + K.defs() + `</defs>`;
  return `<svg class="k-svg ${cls}" viewBox="0 0 ${w} ${h}" focusable="false" aria-hidden="true">${defs}${b}</svg>`;
}

// kfigure: desktop drawing + designed phone drawing (both aria-hidden), the text
// equivalent (read by screen readers at every width) and the caption.
export const kfigure = ({ id = '', title, scope = '', desktop, mobile, textEq, cls = '' }) => html`
<figure class="bp bp--kit k-fig${cls ? ` ${cls}` : ''}"${id ? html` id="${id}"` : ''} data-k-draw>
  <div class="bp__draw k-frame">${raw(desktop.replace('class="k-svg ', 'class="k-svg k-svg--d '))}${raw(mobile.replace('class="k-svg ', 'class="k-svg k-svg--m '))}</div>
  <div class="bp__text">${textEq}</div>
  <figcaption class="bp__cap"><span class="bp__title">${title}</span>${scope ? html` <span class="bp__scope">${scope}</span>` : ''}</figcaption>
</figure>`;
