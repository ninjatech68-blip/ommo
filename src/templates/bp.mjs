// Diagram kit v2 (style frame v1 §02–04, approved Nov 2026). Server-rendered SVG built from
// seven node types, three connectors, phase tints and soft two-layer depth, so every drawing on
// the site (service pages, AI, EventOps, How we work, home) shares one notation.
// Colour carries one meaning each: cyan = flow, gradient = release gates, magenta = human
// checkpoint or approval ONLY, blue = systems and platforms. Phase edges: plan blue, build cyan,
// run violet.
// CSP-safe: classes and SVG presentation attributes only (no style attributes).
// Draw-on (perf fix, 27 Nov 2026): the whole <svg> fades in as ONE composited layer (opacity
// only), so no SVG child is repainted per frame. kit.js arms a figure only on desktop
// widths with motion allowed, so phones, no JS, reduced motion and print show the drawing complete.
// Groups are therefore plain markup: K.group / G add no wrapper element (fewer DOM nodes).
// Depth is a flat two-layer offset shade drawn under each node, not an SVG filter, so the
// draw-on (one composited layer) never re-runs a filter or repaints the figure per frame.
// Type roles live in v5-kit.css: desktop labels are at least 14 viewBox units (12 px rendered at
// 1440), phone labels at least 12.75 units.
// The legacy blueprint primitives (svg, box, hold, balloon…) were retired in the Nov 2026 fix
// round, when How we work moved onto the kit (motion.mjs).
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

export const KC = {
  flow: '#007FA3', flowTile: '#E6F7FC', line: '#D5DCE8', ret: '#5D6A7E',
  blue: '#003EA1', blueFace: '#F3F7FD', bluePlate: '#DCE6F5',
  mag: '#D4006F', magText: '#C5007C', magFace: '#FFF0F7',
  ink: '#0F172A', slate: '#334155', muted: '#5D6A7E', team: '#7A87A1', midnight: '#0A1530', cyan5: '#00C0F3',
  phase: { plan: '#003EA1', build: '#007FA3', run: '#6B3FB0' },
};
// The same meanings on a midnight ground (home "How it runs"). Contrast checked on #0A1530.
const KD = {
  ...KC,
  flow: '#00C0F3', flowTile: '#0E2E45', line: '#3A4C78', ret: '#A9B6CF',
  blue: '#7FB7F0', blueFace: '#0F2148', bluePlate: '#1A2D58',
  mag: '#FF5CAA', magText: '#FF8FC0', magFace: '#33102C',
  ink: '#FFFFFF', slate: '#C3CDE0', muted: '#A9B6CF', team: '#8D99B3', midnight: '#050B1F',
  phase: { plan: '#7FB7F0', build: '#00C0F3', run: '#B79BE6' },
};
// Zone tints: phase planes, ownership planes and lanes. [fill, stroke, dashed]
const ZT = {
  plan: ['#F1F6FD', '#C9D6EA'], build: ['#EFFAFD', '#BFE6F2'], run: ['#F6F2FC', '#D9CCEF'],
  ind: ['#EFFAFD', '#7FCDE3'], client: ['#F1F6FD', '#8FA9D6'], tp: ['#F7F8FA', '#A3AEC2', true],
  team: ['#F8F8F8', '#A3AEC2', true], white: ['#FFFFFF', '#D5DCE8'],
};
const ZD = {
  plan: ['#0E1D40', '#2F4C82'], build: ['#0B2236', '#1F5A75'], run: ['#1A1640', '#4A3C85'],
  team: ['#0D1838', '#5A6A90', true], white: ['#0D1838', '#3A4C78'],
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
  brief: '<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="M8 8.5h8M8 12h8M8 15.5h5"/>',
  build: '<path d="m14.5 6.5 3-3 3 3-3 3M17.5 3.5 9 12"/><path d="M4 20l5-5M7 13l4 4"/>',
};
export const KICONS = Object.keys(ICONS);

const T = (x, y, s, cls, anchor = 'start', fill = '') => `<text class="${cls}" x="${r1(x)}" y="${r1(y)}" text-anchor="${anchor}"${fill ? ` fill="${fill}"` : ''}>${e(s)}</text>`;
const lines = (v) => (v == null || v === '' ? [] : Array.isArray(v) ? v : [v]);

// kit(id) returns the helpers bound to one SVG's defs (ids are unique per SVG).
// m: phone drawing (tighter line heights); dark: midnight ground.
function kit(id, { m = false, dark = false } = {}) {
  let seq = 0;
  const extra = [];
  const C = dark ? KD : KC;
  const Z = dark ? { ...ZT, ...ZD } : ZT;
  const CARD = dark ? '#0F1C3F' : '#fff';
  // Line heights per role (viewBox units), matched to the type roles in v5-kit.css.
  const TL = m ? 18 : 19.5, SL = m ? 16.5 : 17.5, NL = m ? 19 : 20.5, CL = m ? 16 : 17.5, PL = m ? 17 : 18.5;
  const D = (o = {}) => Math.max(0, Math.min(30, o.d ?? seq++));
  const G = (d, inner) => inner;
  // Soft two-layer depth: a hairline under-edge and a wider, lower wash (no filter).
  const shade = (x, y, w, h, rx = 10) => (dark ? '' : `<rect x="${r1(x)}" y="${r1(y + 1)}" width="${r1(w)}" height="${r1(h)}" rx="${rx}" fill="#0B1630" fill-opacity=".06"/><rect x="${r1(x + 3)}" y="${r1(y + 5)}" width="${r1(Math.max(0, w - 6))}" height="${r1(h)}" rx="${rx}" fill="#0B1630" fill-opacity=".05"/>`);
  const K = {
    id, m, dark, C, shade, TL, SL,
    sig: `url(#${id}-sg)`, deep: `url(#${id}-dg)`, zoneH: `url(#${id}-zh)`, zoneV: `url(#${id}-zv)`,
    arrow: `url(#${id}-ar)`, arrowRet: `url(#${id}-rr)`, arrowSlate: `url(#${id}-sr)`,
    defs: () => extra.join(''),
    // Set the next delay index of the auto sequence.
    at: (n) => { seq = n; return ''; },
    // userSpaceOnUse gradient for a release path (cyan 700 to magenta).
    grad: (name, x1, y1, x2, y2, stops = [['0', '#007FA3'], ['.5', '#0077B0'], ['1', '#C5007C']]) => {
      extra.push(`<linearGradient id="${id}-${name}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`);
      return `url(#${id}-${name})`;
    },
    text: (x, y, v, cls = 'k-s', { anchor = 'start', lh = m ? 17 : 18, fill = '' } = {}) => lines(v).map((l, i) => T(x, y + i * lh, l, cls, anchor, fill)).join(''),
    kk: (x, y, s, { anchor = 'start', g = false } = {}) => T(x, y, String(s).toUpperCase(), g ? 'k-k k-k--g' : 'k-k', anchor, g ? K.deep : ''),
    icon: (name, x, y, size = 24, color = C.flow) => `<g class="k-ic" transform="translate(${r1(x)} ${r1(y)}) scale(${Math.round(size / 24 * 1000) / 1000})" color="${color}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</g>`,
    group: (inner, o = {}) => G(D(o), inner),
    // A plain white card with soft depth (chart cards, frames inside a drawing).
    card: (x, y, w, h, rx = 16) => shade(x, y, w, h, rx) + `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${rx}" fill="${CARD}" stroke="${C.line}"/>`,

    // ---- nodes ----------------------------------------------------------------
    // Step: white card, soft depth, phase tint on the leading edge. dashed: people-run work
    // (a team's stage), drawn with the team outline.
    step: (x, y, w, h, title, sub = [], o = {}) => {
      const s = lines(sub), ts = lines(title), n = o.n ? 1 : 0;
      const tot = ts.length * TL - 2 + s.length * SL + n * NL;
      const top = y + (h - tot) / 2;
      const ty = top + 12 + n * NL;
      const face = o.dashed
        ? `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="10" fill="${dark ? '#0D1838' : '#F8F8F8'}" stroke="${C.team}" stroke-dasharray="5 4"/>`
        : shade(x, y, w, h) + `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="10" fill="${CARD}" stroke="${C.line}"/>`;
      return G(D(o), face
        + `<path d="M${r1(x + 1.5)} ${r1(y + 12)}V${r1(y + h - 12)}" stroke="${C.phase[o.phase || 'build']}" stroke-width="3" stroke-linecap="round"/>`
        + (n ? T(x + 16, top + 11, o.n, 'k-n') : '')
        + (o.icon ? K.icon(o.icon, x + w - 34, y + 12, 22, o.iconColor || C.phase[o.phase || 'build']) : '')
        + K.text(x + 16, ty, ts, 'k-t', { lh: TL }) + K.text(x + 16, ty + (ts.length - 1) * TL + TL + 1, s, 'k-s', { lh: SL }));
    },
    // System or platform: stacked blue plate with a platform icon tile.
    system: (x, y, w, h, title, sub = [], o = {}) => {
      const s = lines(sub), ts = lines(title);
      const tot = ts.length * TL - 2 + s.length * SL;
      const ty = y + (h - tot) / 2 + 12;
      const tile = o.tile ?? 30;
      const tyy = o.tileTop ? y + 12 : y + h / 2 - tile / 2;
      return G(D(o), `<rect x="${r1(x + 6)}" y="${r1(y + 6)}" width="${r1(w)}" height="${r1(h)}" rx="10" fill="${C.bluePlate}"/>`
        + `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="10" fill="${C.blueFace}" stroke="${C.blue}" stroke-width="1.5"/>`
        + (tile ? `<rect x="${r1(x + 12)}" y="${r1(tyy)}" width="${tile}" height="${tile}" rx="6" fill="${dark ? '#2B5BB0' : KC.blue}"/>` + K.icon(o.icon || 'stack', x + 12 + tile * 0.17, tyy + tile * 0.17, tile * 0.66, '#fff') : '')
        + K.text(x + (tile ? 24 + tile : 16), ty, ts, 'k-t', { lh: TL }) + K.text(x + (tile ? 24 + tile : 16), ty + (ts.length - 1) * TL + TL + 1, s, 'k-s k-s--ink', { lh: SL })
        + (o.extra || ''));
    },
    // Channel: white card with its icon in a cyan tile; label in k-c (or bold title + subs).
    channel: (x, y, w, h, icon, label, o = {}) => {
      const ls = lines(label), s = lines(o.sub);
      const tile = o.tile ?? 34;
      const tot = ls.length * CL - 2 + s.length * SL;
      const ty = y + (h - tot) / 2 + 11;
      const tx = x + 20 + tile;
      return G(D(o), shade(x, y, w, h) + `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="10" fill="${CARD}" stroke="${C.line}"/>`
        + `<rect x="${r1(x + 10)}" y="${r1(y + h / 2 - tile / 2)}" width="${tile}" height="${tile}" rx="7" fill="${C.flowTile}"/>` + K.icon(icon, x + 10 + tile * 0.147, y + h / 2 - tile * 0.353, tile * 0.706, C.flow)
        + K.text(tx, ty, ls, s.length ? 'k-c k-c--b' : 'k-c', { lh: CL }) + K.text(tx, ty + (ls.length - 1) * CL + CL + 2, s, 'k-s', { lh: SL }));
    },
    // Chip: small channel pill (icon + one short label).
    chip: (x, y, w, icon, label, o = {}) => G(D(o), `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="34" rx="17" fill="${dark ? '#0E2E45' : '#F1FAFE'}" stroke="${dark ? '#1F5A75' : '#BFE6F2'}"/>`
      + K.icon(icon, x + 9, y + 7, 20, C.flow) + T(x + 35, y + 22, label, 'k-c k-c--sm')),
    // Team: people, not systems. Dashed outline, neutral fill.
    team: (x, y, w, h, title, sub = [], o = {}) => {
      const s = lines(sub), ts = lines(title);
      const tot = ts.length * TL - 2 + s.length * SL;
      const ty = y + (h - tot) / 2 + 12;
      return G(D(o), `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="10" fill="${dark ? '#0D1838' : '#F8F8F8'}" stroke="${C.team}" stroke-dasharray="5 4"/>`
        + K.icon(o.icon || 'audience', x + 12, y + h / 2 - 13, 26, C.slate)
        + K.text(x + 48, ty, ts, 'k-t', { lh: TL }) + K.text(x + 48, ty + (ts.length - 1) * TL + TL + 1, s, 'k-s', { lh: SL }));
    },
    // Human checkpoint: magenta, and only here. s = inner square size.
    check: (cx, cy, s, o = {}) => {
      const h = s / 2, ic = s * 0.58;
      const lab = lines(o.label), sub = lines(o.sub), pos = o.pos || 'below';
      const n = lab.length * PL + sub.length * SL;
      let tx = cx, ty = cy + h + 30, anchor = 'middle';
      if (pos === 'right') { tx = cx + h + 18; anchor = 'start'; ty = cy - n / 2 + 13; }
      if (pos === 'left') { tx = cx - h - 18; anchor = 'end'; ty = cy - n / 2 + 13; }
      if (pos === 'above') { ty = cy - h - 20 - (n - PL); }
      if (o.ty != null) ty = o.ty;
      return G(D(o), `<rect x="${r1(cx - h - 7)}" y="${r1(cy - h - 7)}" width="${r1(s + 14)}" height="${r1(s + 14)}" rx="10" fill="none" stroke="${C.mag}" stroke-opacity="${dark ? '.5' : '.35'}"/>`
        + shade(cx - h, cy - h, s, s, s > 30 ? 8 : 6) + `<rect x="${r1(cx - h)}" y="${r1(cy - h)}" width="${r1(s)}" height="${r1(s)}" rx="${s > 30 ? 8 : 6}" fill="${C.magFace}" stroke="${C.mag}" stroke-width="2"/>`
        + K.icon('approval', cx - ic / 2, cy - ic / 2, ic, C.magText)
        + K.text(tx, ty, lab, o.small ? 'k-cp k-cp--sm' : 'k-cp', { anchor, lh: PL }) + K.text(tx, ty + (lab.length ? (lab.length - 1) * PL + PL + 1 : 0), sub, 'k-s', { anchor, lh: SL }));
    },
    // Release gate: gradient diamond, code inside, check named beside or below.
    gate: (cx, cy, code, o = {}) => {
      const r = o.r ?? 34, R = r + 10, lab = lines(o.label);
      const pos = o.pos || 'below';
      const lt = pos === 'right' ? K.text(cx + R + 12, cy - (lab.length * SL) / 2 + 12, lab, 'k-s k-s--ink', { lh: SL }) : K.text(cx, cy + R + 32, lab, 'k-s k-s--ink', { anchor: 'middle', lh: SL });
      const dia = (q, dy = 0) => `M${r1(cx)} ${r1(cy - q + dy)}L${r1(cx + q)} ${r1(cy + dy)}L${r1(cx)} ${r1(cy + q + dy)}L${r1(cx - q)} ${r1(cy + dy)}Z`;
      return G(D(o), `<path d="${dia(R)}" fill="none" stroke="${K.sig}" stroke-width="1.5" stroke-opacity="${dark ? '.8' : '.5'}"/>`
        + (dark ? '' : `<path d="${dia(r, 4)}" fill="#0B1630" fill-opacity=".08"/>`)
        + `<path d="${dia(r)}" fill="${K.deep}"/>`
        + T(cx, cy + (r < 26 ? 5 : 6), code, r < 26 ? 'k-gate k-gate--sm' : 'k-gate', 'middle') + lt);
    },
    // Output: the result, set on midnight with a nested-arch mark.
    output: (x, y, w, h, title, sub = [], o = {}) => {
      const s = lines(sub), ts = lines(title);
      const tot = ts.length * TL - 2 + s.length * SL;
      const ty = y + (h - tot) / 2 + 12;
      const ax = x + w - 32, ay = y + h - 12;
      const tx = x + (o.icon ? 48 : 16);
      return G(D(o), shade(x, y, w, h) + `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="10" fill="${C.midnight}"${dark ? ` stroke="${KD.line}"` : ''}/>`
        + (o.icon ? K.icon(o.icon, x + 14, y + h / 2 - 12, 24, KC.cyan5) : '')
        + K.text(o.center ? x + w / 2 : tx, ty, ts, 'k-t k-t--on', { lh: TL, anchor: o.center ? 'middle' : 'start' }) + K.text(tx, ty + (ts.length - 1) * TL + TL + 1, s, 'k-s k-s--on', { lh: SL })
        + (o.mark === false || h < 50 ? '' : `<path d="M${ax} ${ay}V${ay - 16}H${ax + 16}V${ay}M${ax + 5} ${ay}V${ay - 11}H${ax + 11}V${ay}" fill="none" stroke="${KC.cyan5}" stroke-width="1.5"/>`));
    },
    // Exit: a solid, distinct path out of the commercial flow (safety, medical).
    exit: (x, y, w, h, title, sub = [], o = {}) => {
      const s = lines(sub), ts = lines(title);
      const tot = ts.length * TL - 2 + s.length * SL;
      const ty = y + (h - tot) / 2 + 12;
      return G(D(o), shade(x, y, w, h) + `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="10" fill="${CARD}" stroke="${C.slate}" stroke-width="2"/>`
        + `<rect x="${r1(x + 12)}" y="${r1(y + h / 2 - 17)}" width="34" height="34" rx="7" fill="${KC.slate}"/>` + K.icon(o.icon || 'shield', x + 17, y + h / 2 - 12, 24, '#fff')
        + K.text(x + 58, ty, ts, 'k-t', { lh: TL }) + K.text(x + 58, ty + (ts.length - 1) * TL + TL + 1, s, 'k-s k-s--ink', { lh: SL }));
    },
    // Zone: phase plane, ownership plane, lane, or the gradient-edged release zone.
    zone: (x, y, w, h, o = {}) => {
      const kind = o.kind || 'build';
      const rx = o.rx ?? 16;
      const z = Z[kind] || Z.build;
      const body = kind === 'gate'
        ? `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${rx}" fill="${dark ? '#0E1A3A' : (o.vertical ? K.zoneV : K.zoneH)}" stroke="${K.sig}" stroke-width="1.5"/>`
        : `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${rx}" fill="${z[0]}" stroke="${z[1]}" stroke-width="${o.sw || 1.25}"${z[2] ? ' stroke-dasharray="6 5"' : ''}/>`;
      const p = o.pad ?? 20, ly = y + (o.ly ?? 28);
      return G(D(o), body + (o.label ? K.kk(x + p, ly, o.label) : '') + (o.tag ? K.kk(x + w - p, ly, o.tag, { anchor: 'end', g: kind === 'gate' }) : '') + (o.note ? K.text(x + w - p, ly, o.note, 'k-s', { anchor: 'end' }) : ''));
    },

    // ---- connectors ------------------------------------------------------------
    flow: (d, o = {}) => G(D(o), `<path d="${d}" fill="none" stroke="${o.color || C.flow}" stroke-width="${o.w || 2}" stroke-linejoin="round"${o.arrow === false ? '' : ` marker-end="${o.color === KC.slate ? K.arrowSlate : K.arrow}"`}${o.both ? ` marker-start="${K.arrow}"` : ''}/>`),
    // Active path, drawn on as the figure enters view (gradient through gates, or cyan).
    active: (d, stroke, o = {}) => (D(o), `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${o.w || 3}" stroke-linejoin="round"/>`),
    ret: (d, o = {}) => G(D(o), `<path d="${d}" fill="none" stroke="${C.ret}" stroke-width="1.75" stroke-dasharray="6 5" stroke-linejoin="round" marker-end="${K.arrowRet}"/>`),
    // Branch: a bus at x with a square junction at (x, jy), arrows on to x2 at each y.
    branch: (x, jy, ys, x2, o = {}) => {
      const lo = Math.min(jy, ...ys), hi = Math.max(jy, ...ys);
      return G(D(o), `<path d="M${x} ${lo}V${hi}" stroke="${C.flow}" stroke-width="2" fill="none"/>`
        + ys.map((y) => `<path d="M${x} ${y}H${x2}" stroke="${C.flow}" stroke-width="2" fill="none"${o.arrow === false ? '' : ` marker-end="${K.arrow}"`}/>`).join('')
        + `<rect x="${x - 5}" y="${jy - 5}" width="10" height="10" fill="${C.flow}"/>`);
    },
    // Merge: lines from x1 at each y into a bus at x, then on to x2 at jy.
    merge: (x1, ys, x, jy, x2, o = {}) => {
      const lo = Math.min(jy, ...ys), hi = Math.max(jy, ...ys);
      return G(D(o), ys.map((y) => `<path d="M${x1} ${y}H${x}" stroke="${C.flow}" stroke-width="2" fill="none"/>`).join('')
        + `<path d="M${x} ${lo}V${hi}" stroke="${C.flow}" stroke-width="2" fill="none"/><path d="M${x} ${jy}H${x2}" stroke="${C.flow}" stroke-width="2" fill="none" marker-end="${K.arrow}"/>`
        + `<rect x="${x - 5}" y="${jy - 5}" width="10" height="10" fill="${C.flow}"/>`);
    },
    junction: (x, y) => `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" fill="${C.flow}"/>`,
    // Connector label: centred on x, its bottom line 8 units above y.
    clabel: (x, y, v, o = {}) => { const l = lines(v); return K.text(x, y - 8 - (l.length - 1) * SL, l, o.cls || 'k-s k-s--ink', { anchor: o.anchor || 'middle', lh: SL }); },
    // Pill badge ("Illustrative", method names).
    badge: (x, y, label = 'Illustrative', o = {}) => { const w = o.w ?? Math.round(label.length * (m ? 7.6 : 8.4) + 24); const bx = o.anchor === 'end' ? x - w : x; return `<g class="k-badge"><rect x="${r1(bx)}" y="${r1(y)}" width="${w}" height="26" rx="13" fill="${CARD}" stroke="#7A87A1"/>${T(bx + w / 2, y + 17.5, label, 'k-n k-n--ink', 'middle')}</g>`; },
  };
  return K;
}

// ksvg: one kit drawing. body(K) returns markup; defs are per SVG, so ids never clash.
// A drawing narrower than 600 units is a phone drawing (tighter line heights).
export function ksvg(w, h, body, { cls = '', dark = false } = {}) {
  const id = uid('k');
  const K = kit(id, { m: w < 600, dark });
  const b = body(K);
  const C = dark ? KD : KC;
  const defs = `<defs>`
    + `<linearGradient id="${id}-sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00C0F3"/><stop offset="1" stop-color="#ED0677"/></linearGradient>`
    + `<linearGradient id="${id}-dg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0077B0"/><stop offset="1" stop-color="#C5007C"/></linearGradient>`
    + `<linearGradient id="${id}-zh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F1FAFE"/><stop offset="1" stop-color="#FDF3F8"/></linearGradient>`
    + `<linearGradient id="${id}-zv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F1FAFE"/><stop offset="1" stop-color="#FDF3F8"/></linearGradient>`
    + `<marker id="${id}-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M1 1L9 5L1 9Z" fill="${C.flow}"/></marker>`
    + `<marker id="${id}-rr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M1 1L9 5L1 9" fill="none" stroke="${C.ret}" stroke-width="1.6"/></marker>`
    + `<marker id="${id}-sr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path d="M1 1L9 5L1 9Z" fill="#334155"/></marker>`
    + K.defs() + `</defs>`;
  return `<svg class="k-svg ${dark ? 'k-svg--dark ' : ''}${cls}" viewBox="0 0 ${w} ${h}" focusable="false" aria-hidden="true">${defs}${b}</svg>`;
}

// kfigure: desktop drawing + designed phone drawing (both aria-hidden), the text equivalent
// (read by screen readers at every width) and the caption.
// Lean DOM (perf fix, 27 Nov 2026): only the desktop drawing is in the document. The phone drawing
// ships inert in a <template> (no nodes, no style or layout work); below 64em kit.js swaps it in for
// the desktop one, and swaps back for print. Without JS, phones keep the visible text list.
// On phones a "Show as list" button reveals the text equivalent. The button is rendered hidden
// and kit.js shows it; without JS the list is simply visible on phones, so it stays reachable.
export const kfigure = ({ id = '', title, scope = '', desktop, mobile, textEq, cls = '', dark = false, attrs = '' }) => {
  const fid = id || uid('kf');
  return html`
<figure class="bp bp--kit k-fig${dark ? ' bp--dark k-fig--dark' : ''}${cls ? ` ${cls}` : ''}" id="${fid}" data-k-draw${raw(attrs ? ` ${attrs}` : '')}>
  <div class="bp__draw k-frame">${raw(desktop.replace('class="k-svg ', 'class="k-svg k-svg--d '))}<template class="k-tpl">${raw(mobile.replace('class="k-svg ', 'class="k-svg k-svg--m '))}</template></div>
  <button type="button" class="k-listbtn" aria-expanded="false" aria-controls="${fid}-list" hidden>Show as list</button>
  <div class="bp__text" id="${fid}-list">${textEq}</div>
  <figcaption class="bp__cap"><span class="bp__title">${title}</span>${scope ? html` <span class="bp__scope">${scope}</span>` : ''}</figcaption>
</figure>`;
};
