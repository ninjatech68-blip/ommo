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
