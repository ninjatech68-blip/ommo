// The exploded campaign assembly on /how-we-work/ (#workflow), in coloured blueprint,
// animated in CSS (v3.css, scroll-driven; no GSAP). The markup is the finished drawing, so it is
// complete without JavaScript or with reduced motion. The drawing carries labels
// only: the nine stages are written out once, in the stage list that follows it
// (pages-org.mjs), which is the drawing's text equivalent.
import { html, raw } from '../lib/html.mjs';
import { svg, text, path, balloon, leader, span, tie, pad, wrap } from './bp.mjs';

const HOLDS = { journey: 'Brand approves the plan', build: 'Release approval' };

// ---- exploded campaign assembly -----------------------------------------------------
// Oblique (cabinet) projection: depth runs up and to the right.
const DX = 30, DY = -18;
const block = (x, y, w, h, { cls = 'bp-obj', sideCls = 'bp-obj', topCls = 'bp-obj' } = {}) =>
  (topCls ? `<path class="${topCls}" d="M${x} ${y}l${DX} ${DY}h${w}l${-DX} ${-DY}Z"/>` : '')
  + `<path class="${sideCls}" d="M${x + w} ${y}l${DX} ${DY}v${h}l${-DX} ${-DY}Z"/>`
  + `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="1"/>`;
const faceName = (x, y, w, name) => {
  const lines = wrap(name, 11);
  return `<text class="xp-face" x="${x + w / 2}" y="${y}" text-anchor="middle">${lines.map((l, i) => `<tspan x="${x + w / 2}" dy="${i ? 17 : 0}">${l.replace(/&/g, '&amp;')}</tspan>`).join('')}</text>`;
};

export function assembly(c) {
  const st = c.lifecycle.stages;
  const foundation = st.find((s) => s.foundation);
  const ox = 52, sw = 112, sg = 14, pg = 44, top = 176, sh = 104;
  const slots = [];
  let x = ox;
  c.phases.forEach((p, pi) => {
    if (pi) x += pg - sg;
    for (const s of st.slice(p.from - 1, p.to)) {
      if (s.foundation) continue;
      if (s.parallel) { slots.find((o) => o.s.id === s.parallel).lane2 = s; continue; }
      slots.push({ s, x, phase: p.id }); x += sw + sg;
    }
  });
  const right = x - sg;
  const W = right + DX + 64;
  const packedX = (i) => ox + (right - ox - slots.length * sw) / 2 + i * sw;
  const cortexY = top + sh + 56, platY = cortexY + 78, loopY = platY + 104, H = loopY + 46;

  const phaseSpans = c.phases.map((p) => {
    const ss = slots.filter((o) => o.phase === p.id);
    return ss.length ? `<g class="xp-span--${p.id}">${span(ss[0].x, ss[ss.length - 1].x + sw, 30, `${p.name} · ${pad(p.from)}–${pad(p.to)}`)}</g>` : '';
  }).join('');

  const slabs = slots.map((o, i) => {
    const k = `xp-ph--${o.phase}${o.s.supporting ? " is-supporting" : ""}`;
    const opt = { cls: `bp-obj ${k}`, sideCls: `bp-obj ${k} is-side`, topCls: `bp-obj ${k} is-top` };
    let g;
    if (o.lane2) {
      const hh = sh / 2;
      g = block(o.x, top, sw, hh, opt) + block(o.x, top + hh, sw, hh, { ...opt, topCls: '' })
        + faceName(o.x, top + 30, sw, o.s.short || o.s.name) + faceName(o.x, top + hh + 24, sw, o.lane2.short || o.lane2.name)
        + (o.lane2.fieldTeam ? `<text class="xp-sub" x="${o.x + sw / 2}" y="${top + hh + 41}" text-anchor="middle">with your field team</text>` : "");
    } else g = block(o.x, top, sw, sh, opt) + faceName(o.x, top + 34, sw, o.s.short || o.s.name)
      // Supporting stage (05): drawn dashed and quieter, with who does it.
      + (o.s.supporting ? `<text class="xp-sub" x="${o.x + sw / 2}" y="${top + 64}" text-anchor="middle"><tspan x="${o.x + sw / 2}" dy="0">with Indegene</tspan><tspan x="${o.x + sw / 2}" dy="14">Content team</tspan></text>` : "");
    if (HOLDS[o.s.id]) g += `<g class="bp-hold"><rect x="${o.x + sw / 2 - 5}" y="${top + sh - 22}" width="10" height="10"/></g>`;
    return `<g class="xp-slab" data-dx="${(packedX(i) - o.x).toFixed(1)}">${g}</g>`;
  }).join('');

  const callouts = slots.map((o) => {
    const cx = o.x + sw / 2 + DX / 2;
    if (o.lane2) {
      return leader(o.x + 24, top + DY / 2, o.x + 24, 86) + balloon(o.x + 24, 72, pad(o.s.n))
        + leader(o.x + sw - 18, top + sh * 0.75, o.x + sw - 18, 86) + balloon(o.x + sw - 18, 72, pad(o.lane2.n));
    }
    return leader(cx, top + DY / 2, cx, 86) + balloon(cx, 72, pad(o.s.n));
  }).join('');

  const pw = right - ox;
  const cortex = `<g class="xp-plate xp-plate--ai" data-dy="${(top + sh - cortexY + 2).toFixed(1)}">${block(ox, cortexY, pw, 12, { cls: 'bp-ai-rail', sideCls: 'bp-ai-rail', topCls: 'bp-ai-rail' })}</g>`;
  const plat = `<g class="xp-plate xp-plate--plat" data-dy="${(top + sh + 14 - platY + 2).toFixed(1)}">${block(ox, platY, pw, 18, { cls: 'bp-plate', sideCls: 'bp-plate-side', topCls: 'bp-plate' })}</g>`;
  const ties = slots.flatMap((o) => {
    const both = [o.s, o.lane2].filter(Boolean);
    return both.filter((s) => s.ai).map((s) => tie(o.x + sw / 2 + (both.length > 1 ? (s === o.s ? -16 : 16) : 0), top + sh + 2, cortexY - 8));
  }).join('');
  const cortexLabel = `<g class="xp-label xp-label--ai">${balloon(ox - 24, cortexY + 6, 'A')}${text(ox, cortexY + 42, 'Indegene Cortex: AI drafts and orchestrates; people approve each release', { cls: 'bp-ai-label' })}</g>`;
  const platLabel = `<g class="xp-label xp-label--plat">${balloon(ox - 24, platY + 9, pad(foundation.n))}${text(ox, platY + 48, `${foundation.name}: set up once, checked before each build`, { cls: 'bp-label' })}${text(ox, platY + 70, 'Your platforms: Salesforce · Adobe · Microsoft · Infobip · Cvent · ON24 · SpotMe', { cls: 'bp-note' })}</g>`;

  const last = slots[slots.length - 1];
  const loop = (arrow) => `<g class="xp-loop">${path(`M${last.x + sw + DX / 2} ${top + sh / 2 + DY / 2}H${right + DX + 22}V${loopY}H8V${top + sh / 2}H${ox - 4}`, { cls: 'bp-return', arrow })}${text((ox + right) / 2, loopY + 26, c.lifecycle.loop.label, { cls: 'bp-note', anchor: 'middle' })}</g>`;

  const drawing = svg(W, H, ({ arrow }) => `<g class="xp-spans">${phaseSpans}</g>`
    + `<g class="xp-plates">${plat}${cortex}</g><g class="xp-ties">${ties}</g><g class="xp-slabs">${slabs}</g>`
    + `<g class="xp-core">${text((ox + right) / 2, 128, 'Your campaign: one brief to a measured result', { cls: 'bp-title', anchor: 'middle' })}</g>`
    + `<g class="xp-callouts">${callouts}</g>${cortexLabel}${platLabel}${loop(arrow)}`, { grid: true, cls: 'xp-svg' });

  const n = st.length;
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const steps = ['One campaign', `${words[n][0].toUpperCase()}${words[n].slice(1)} stages, three phases`, 'AI inside the work', 'On your platforms', 'Results feed the next brief'];
  // Must sit inside an element carrying data-xp (ui.js and v3.css key on it).
  return html`
  <div class="xp__pin" id="assembly">
    <div class="container xp__inner">
      <ol class="xp__steps" aria-hidden="true">${steps.map((s, i) => html`<li class="xp__step${i === steps.length - 1 ? ' is-on' : ''}"><span>${pad(i + 1)}</span>${s}</li>`)}</ol>
      <figure class="bp bp--dark xp__sheet">
        <div class="bp__draw">${raw(drawing)}</div>
        <figcaption class="bp__cap"><span class="bp__title">The campaign assembly</span> <span class="bp__scope">Schematic, not to scale. Parts are equal in size because no stage duration is implied. Squares mark human approvals; the dashed line is the return path; dotted ties mark where Indegene Cortex supports a stage; the dashed part is supporting work done with Indegene’s Content team; field follow-up runs with your field team. Every stage is described in the list below.</span></figcaption>
      </figure>
    </div>
  </div>`;
}
