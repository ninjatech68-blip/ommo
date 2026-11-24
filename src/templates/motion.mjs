// The campaign assembly on /how-we-work/ (#workflow), drawn with diagram kit v2 (bp.mjs) so it
// speaks the same notation as the service pages: step cards with phase edges (plan blue, build
// cyan, run violet), magenta checkpoints for human approvals, gradient release gates, blue system
// plates for Indegene Cortex and your platforms, and a dashed return path.
// Motion: the owner-approved CSS scroll-driven assembly (blueprint.css, no GSAP, no JS measuring):
// on wide screens with motion allowed, the frame sticks and the parts assemble over the scroll
// track. Elsewhere the kit draw-on (kit.js) applies, and with reduced motion, no JS or in print
// the finished drawing shows. Phones get a designed vertical drawing. The stage list that follows
// (pages-org.mjs) describes every stage; the figure's own list covers what the drawing adds.
import { html } from '../lib/html.mjs';
import { ksvg, kfigure, KC, pad, wrap } from './bp.mjs';

const HOLDS = { journey: 'Brand approves the plan', build: 'Release approval' };
const GATES = [['G1', 'Proof against the approved version'], ['G2', 'Render and function QA'], ['G3', 'Consent and suppression check']];
const PLATFORMS = 'Salesforce · Adobe · Microsoft · Infobip · Cvent · ON24 · SpotMe';
const ICON = { brief: 'brief', audience: 'audience', journey: 'route', content: 'doc', build: 'build', deploy: 'play', field: 'person', measure: 'analytics' };

// Columns of the assembly: one per stage, except that a parallel stage (08 field) stacks under
// the stage it runs alongside (07 go live). The foundation stage (04) is the platform plate.
function columns(c) {
  const st = c.lifecycle.stages;
  const cols = [];
  c.phases.forEach((p) => {
    for (const s of st.slice(p.from - 1, p.to)) {
      if (s.foundation) continue;
      if (s.parallel) { const host = cols.find((o) => o.s.id === s.parallel); if (host) { host.lane2 = s; continue; } }
      cols.push({ s, phase: p.id });
    }
  });
  return cols;
}
const title = (s) => (s.short || s.name);

export function assembly(c) {
  const st = c.lifecycle.stages;
  const foundation = st.find((s) => s.foundation);
  const cols = columns(c);
  const phases = c.phases.map((p) => ({ ...p, cols: cols.filter((o) => o.phase === p.id) }));
  const holdAfter = (o) => HOLDS[o.s.id] && o.s.id !== 'build';   // the release approval sits in the release zone
  const build = c.stageMap.build;

  // ---- desktop (1260 wide) ----
  const CW = 112, CG = 10, ZP = 14, ZY = 46, ZH = 196, CY = 92, CH = 128, MID = CY + CH / 2;
  const CORTEX_Y = 284, PLAT_Y = 368, H = 456;
  const desktop = ksvg(1260, H, (K) => {
    const out = [];
    const spans = []; const tieX = [];
    let x = 0;
    let firstCx = 0, lastCx = 0;
    const flowSegs = [];
    phases.forEach((p, pi) => {
      const zw = ZP * 2 + p.cols.length * CW + (p.cols.length - 1) * CG;
      const zx = x;
      const part = [];
      part.push(K.zone(zx, ZY, zw, ZH, { kind: p.id, label: pi === 0 ? '' : `${p.name} · ${pad(p.from)}–${pad(p.to)}`, tag: pi === 0 ? `${p.name} · ${pad(p.from)}–${pad(p.to)}` : '', pad: ZP + 2, ly: 28 }));
      p.cols.forEach((o, i) => {
        const cx0 = zx + ZP + i * (CW + CG);
        if (!firstCx) firstCx = cx0 + 26;
        if (o.lane2) {
          const hh = (CH - CG) / 2;
          part.push(K.step(cx0, CY, CW, hh, title(o.s), [], { n: pad(o.s.n), phase: p.id, icon: ICON[o.s.id] }));
          part.push(K.step(cx0, CY + hh + CG, CW, hh, title(o.lane2), [], { n: pad(o.lane2.n), phase: p.id, icon: ICON[o.lane2.id], dashed: true }));
          if (o.s.ai) tieX.push(cx0 + CW / 2 - 22);
          if (o.lane2.ai) tieX.push(cx0 + CW / 2 + 22);
        } else {
          const sub = o.s.supporting ? wrap(String(o.s.supportingLabel || 'With Indegene’s Content team'), 13) : [];
          part.push(K.step(cx0, CY, CW, CH, wrap(title(o.s), 9), sub, { n: pad(o.s.n), phase: p.id, icon: ICON[o.s.id], dashed: !!o.s.supporting }));
          if (o.s.ai) tieX.push(cx0 + CW / 2);
        }
        lastCx = cx0 + CW - 26;
      });
      spans.push(`<g class="hw-part hw-part--${p.id}">${part.join('')}</g>`);
      x = zx + zw;
      // between phases: the plan approval checkpoint, then the release zone after build
      const last = p.cols[p.cols.length - 1];
      if (last && holdAfter(last)) {
        const gx = x + 40;
        flowSegs.push([x, x + 80]);
        spans.push(`<g class="hw-hold">${K.check(gx, MID, 38, { label: wrap(HOLDS[last.s.id], 9), small: true })}</g>`);
        x += 80;
      } else if (p.id === 'build') {
        const rx = x + 16, rw = 224;
        flowSegs.push([x, rx]);
        const g = [K.zone(rx, ZY, rw, ZH, { kind: 'gate', pad: 16, ly: 28 }), K.group(K.kk(rx + 16, ZY + 28, 'Release gates', { g: true }))];
        GATES.forEach(([code], i) => g.push(K.gate(rx + 34 + i * 48, MID, code, { r: 16 })));
        g.push(K.group(K.text(rx + 82, MID + 50, ['Proof, QA,', 'consent'], 'k-s k-s--ink', { anchor: 'middle' })));
        g.push(K.check(rx + 184, MID, 36, { label: ['Release', 'approval'], small: true, ty: MID + 50 }));
        spans.push(`<g class="hw-gates">${K.active(`M${x} ${MID}H${rx + rw + 16}`, K.grad('rel', x, 0, rx + rw, 0))}${g.join('')}</g>`);
        x = rx + rw + 16;
      } else if (pi < phases.length - 1) { flowSegs.push([x, x + 16]); x += 16; }
    });
    // flow line through every column (visible in the gaps between cards)
    out.push(`<g class="hw-flow">${K.flow(`M${firstCx - 26} ${MID}H${x - 20}`, { arrow: false })}</g>`);
    out.push(...spans);
    // AI ties up from the stages Indegene Cortex supports to the Cortex plate
    out.push(`<g class="hw-ties">${K.group(tieX.map((tx) => `<path d="M${tx} ${CY + CH}V${CORTEX_Y - 4}" stroke="${KC.flow}" stroke-width="1.5" stroke-dasharray="4 3"/><circle cx="${tx}" cy="${CORTEX_Y - 4}" r="3.5" fill="${KC.flow}"/>`).join(''))}</g>`);
    out.push(`<g class="hw-plate hw-plate--ai">${K.system(0, CORTEX_Y, x - 6, 58, 'Indegene Cortex', 'AI drafts and orchestrates inside the stages it is tied to. People approve each release.', { icon: 'spark' })}</g>`);
    out.push(`<g class="hw-plate hw-plate--plat">${K.system(0, PLAT_Y, x - 6, 66, `${pad(foundation.n)} · ${foundation.name}`, `Set up once, checked before each build. Your platforms: ${PLATFORMS}`, { icon: 'stack' })}</g>`);
    // the return path: results feed the next brief
    out.push(`<g class="hw-loop">${K.ret(`M${lastCx} ${CY}V34H${firstCx}V${CY - 2}`)}${K.group(K.text((firstCx + lastCx) / 2, 24, c.lifecycle.loop.label, 'k-s k-s--ink', { anchor: 'middle' }))}</g>`);
    return out.join('');
  }, { cls: 'hw-svg' });

  // ---- phone (340 wide): the same parts, top to bottom ----
  let mH = 0;
  const mobile = ksvg(340, 9999, (K) => {
    const out = []; let y = 34; const SX = 60;
    const firstY = y + 40;
    let lastY = 0;
    const card = (s, phase, dashed, sub = []) => {
      const h = sub.length ? 54 + sub.length * 16.5 : 56;
      out.push(K.step(34, y, 292, h, title(s), sub, { n: pad(s.n), phase, icon: ICON[s.id], dashed }));
      if (s.ai) out.push(K.group(K.icon('spark', 34 + 292 - 62, y + 12, 20, KC.flow)));
      const my = y + h / 2; y += h + 8; return my;
    };
    const spine = [];
    phases.forEach((p) => {
      const top = y;
      const zparts = [];
      y += 40;
      const before = out.length;
      p.cols.forEach((o) => {
        const sub = o.s.supporting ? wrap(o.s.supportingLabel || 'With Indegene’s Content team', 30) : [];
        lastY = card(o.s, p.id, !!o.s.supporting, sub);
        if (o.lane2) lastY = card(o.lane2, p.id, true, o.lane2.fieldTeam ? wrap(String(o.lane2.fieldTeam), 30) : []);
      });
      zparts.push(...out.splice(before));
      out.push(K.zone(20, top, 320, y - top + 6, { kind: p.id, label: `${p.name} · ${pad(p.from)}–${pad(p.to)}`, pad: 14, ly: 26 }), ...zparts);
      y += 6;
      const last = p.cols[p.cols.length - 1];
      if (last && holdAfter(last)) {
        y += 34;
        out.push(K.check(SX, y, 34, { pos: 'right', label: HOLDS[last.s.id], small: true }));
        y += 40;
      } else if (p.id === 'build') {
        const top2 = y + 16;
        out.push(K.zone(20, top2, 320, 286, { kind: 'gate', vertical: true, pad: 14, ly: 26 }), K.group(K.kk(34, top2 + 26, 'Release gates', { g: true })));
        spine.push([top2, top2 + 286]);
        GATES.forEach(([code, lab], i) => out.push(K.gate(SX, top2 + 70 + i * 58, code, { r: 16, label: wrap(lab, 24), pos: 'right' })));
        out.push(K.check(SX, top2 + 70 + 3 * 58 + 6, 32, { pos: 'right', label: 'Release approval', sub: 'Named person on your side', small: true }));
        y = top2 + 286 + 16;
      } else y += 10;
    });
    const endY = y;
    // the release path runs down the spine: cyan, gradient through the release zone
    const [g0, g1] = spine[0] || [0, 0];
    out.unshift(K.flow(`M${SX} ${firstY}V${g0}`, { arrow: false }), K.active(`M${SX} ${g0 - 16}V${g1 + 16}`, K.grad('relm', 0, g0, 0, g1, [['0', '#007FA3'], ['1', '#C5007C']])), K.flow(`M${SX} ${g1 + 16}V${lastY}`, { arrow: false }));
    y = endY + 4;
    out.push(K.system(20, y, 314, 74, 'Indegene Cortex', ['AI inside the stages marked', 'with a spark. People approve.'], { icon: 'spark' }));
    y += 92;
    out.push(K.system(20, y, 314, 106, wrap(`${pad(foundation.n)} · ${foundation.name}`, 24), ['Set up once, checked before', 'each build, on your platforms', '(Salesforce, Adobe and more)'], { icon: 'stack', tileTop: true }));
    y += 126;
    out.push(K.ret(`M34 ${lastY}H8V${firstY}H32`));
    out.push(K.group(K.text(20, y, wrap(c.lifecycle.loop.label, 40), 'k-s k-s--ink')));
    mH = Math.ceil(y + 24);
    return out.join('');
  }).replace('viewBox="0 0 340 9999"', () => `viewBox="0 0 340 ${mH}"`);

  const n = st.length;
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const beats = ['One campaign', `${words[n][0].toUpperCase()}${words[n].slice(1)} stages, three phases`, 'People approve, gates release', 'AI inside the work, on your platforms', 'Results feed the next brief'];
  const fig = kfigure({
    id: 'assembly-fig',
    title: 'The campaign assembly',
    scope: 'Schematic, not to scale; no stage duration is implied. Magenta squares are human approvals, gradient diamonds are release gates, dashed cards are work done with a team (Indegene’s Content team, your field team), dotted ties mark where Indegene Cortex supports a stage, and the dashed line is the return path. Every stage is described in the list below.',
    desktop, mobile, cls: 'hw-fig',
    textEq: html`<ol class="bp-list">
      ${phases.map((p) => html`<li><span class="bp-list__n" aria-hidden="true">${p.from}</span><span class="bp-list__t">${p.name}: stages ${pad(p.from)} to ${pad(p.to)}</span><span class="bp-list__s">${p.cols.flatMap((o) => [o.s, o.lane2].filter(Boolean)).map((s) => `${pad(s.n)} ${s.name}`).join('; ')}.</span></li>`)}
      <li><span class="bp-list__n" aria-hidden="true">✓</span><span class="bp-list__t">Human approvals</span><span class="bp-list__s">Brand approves the plan before build. A named person on your side gives release approval after the gates.</span></li>
      <li><span class="bp-list__n" aria-hidden="true">◆</span><span class="bp-list__t">Release gates at stage ${pad(build.n)}</span><span class="bp-list__s">${GATES.map(([g, l]) => `${g}: ${l.toLowerCase()}`).join('; ')}.</span></li>
      <li><span class="bp-list__n" aria-hidden="true">A</span><span class="bp-list__t">Indegene Cortex</span><span class="bp-list__s">Supports the stages marked AI in the list below. People approve each release.</span></li>
      <li><span class="bp-list__n" aria-hidden="true">${pad(foundation.n)}</span><span class="bp-list__t">${foundation.name}</span><span class="bp-list__s">Set up once on your platforms and checked before each build.</span></li>
      <li><span class="bp-list__n" aria-hidden="true">↺</span><span class="bp-list__t">Return path</span><span class="bp-list__s">${c.lifecycle.loop.label}</span></li>
    </ol>`,
  });
  // Must sit inside the #workflow section (blueprint.css keys the scroll-driven assembly on .hw-pin).
  return html`
  <div class="hw-pin" id="assembly">
    <div class="container hw-inner">
      <ol class="hw-beats" aria-hidden="true">${beats.map((s, i) => html`<li class="hw-beat"><span>${pad(i + 1)}</span>${s}</li>`)}</ol>
      ${fig}
    </div>
  </div>`;
}
