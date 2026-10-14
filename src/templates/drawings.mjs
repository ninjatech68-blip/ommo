// Blueprint drawings (docs/blueprint/00-PLAN.md §3). Each returns a <figure>
// with the SVG drawing, its text equivalent and a caption. Geometry is computed
// from content where the content exists. Labels the practice has not confirmed
// are generic ("per client SOP") by design (docs/blueprint/03-sme-relevance.md).
import { html } from '../lib/html.mjs';
import { svg, figure, text, rect, path, line, span, hold, gate, zone, box, tie, pad, wrap } from './bp.mjs';

// Label above a horizontal connector, wrapped, bottom line 8 units above it.
const clabel = (x1, x2, y, t, max = 20) => {
  const lines = wrap(t, max);
  return lines.map((l, i) => text((x1 + x2) / 2, y - 8 - (lines.length - 1 - i) * 16, l, { cls: 'bp-small', anchor: 'middle' })).join('');
};
const steps = (items) => html`<ol class="bp-list">${items.map(([t, s], i) => html`<li><span class="bp-list__n" aria-hidden="true">${i + 1}</span><span class="bp-list__t">${t}</span>${s ? html`<span class="bp-list__s">${s}</span>` : ''}</li>`)}</ol>`;

// ---- D-06 release gates (Campaign Operations) -------------------------------------
export function activation(c) {
  const n = (id) => pad(c.stageMap[id].n);
  const W = 1216, H = 400, cy = 150;
  const outlets = ['Email and rep-triggered email', 'Web, microsites and HCP portals', 'Mobile, SMS and WhatsApp', 'Paid media setups'];
  const gates = [[420, 'G1', 'Proof against approved version'], [530, 'G2', 'Render and function QA'], [640, 'G3', 'Consent and suppression check']];
  const body = ({ arrow }) => [
    box(0, cy - 42, 150, 84, 'Intake', { sub: 'Brief and assets checked', max: 16, smax: 17 }),
    path(`M150 ${cy}H188`, { arrow }),
    box(190, cy - 42, 170, 84, 'Build', { sub: 'In your marketing automation or CRM', max: 18, smax: 20 }),
    span(190, 760, cy - 70, `Stage ${n('build')} · Build, QA and release`),
    line(360, cy, 832, cy),
    ...gates.map(([x, code, label]) => gate(x, cy, code, label, { max: 14 })),
    hold(745, cy), text(745, cy - 18, 'Release approval', { cls: 'bp-note', anchor: 'middle' }),
    line(832, 46, 832, 256),
    ...outlets.map((t, i) => { const y = 46 + i * 70; return path(`M832 ${y}H858`, { arrow }) + box(860, y - 29, 210, 58, t, { max: 22 }) + line(1070, y, 1094, y); }),
    span(860, 1070, 304, `Stage ${n('deploy')} · Go live`, { below: true }),
    line(1094, 46, 1094, 256),
    path(`M1094 ${cy}H1104`, { arrow }),
    box(1106, cy - 52, 110, 104, 'Optimize', { sub: 'Prune lists, refresh, geo-target', max: 12, smax: 12 }),
    path(`M1161 ${cy + 52}V362H275V${cy + 42}`, { cls: 'bp-return', arrow }),
    text(718, 386, 'Changes go back through build and the same gates', { cls: 'bp-small', anchor: 'middle' }),
  ].join('');
  return figure({
    title: 'Release gates',
    scope: 'Every campaign passes the same gates before release. Gates shown are a typical set; the checklist follows each client’s QA and release SOP.',
    drawing: svg(W, H, body),
    textEq: steps([
      ['Intake', 'The request is checked for brief, audience and approved assets before a build starts.'],
      ['Build', 'In your marketing automation platform or CRM.'],
      ['Gate 1: proof against the approved version', ''],
      ['Gate 2: render and function QA', ''],
      ['Gate 3: consent and suppression check on the audience', ''],
      ['Release approval', 'A named person on your side approves release.'],
      ['Go live', outlets.join('; ') + '.'],
      ['Optimize in flight', 'List pruning, content refresh and geo-targeting. Changes go back through build and the same gates.'],
    ]),
  });
}

// ---- D-08 system context: who owns what ---------------------------------------
export function systemContext(c) {
  const W = 1216, H = 620, cw = 300;
  const X = { ind: 0, cli: 458, tp: 916 };
  const Y = [70, 162, 254, 346, 438, 530], bh = 56;
  const mid = (i) => Y[i] + bh / 2;
  const body = ({ arrow }) => [
    zone(-12, 30, cw + 24, 590, 'Indegene'), zone(X.cli - 12, 30, cw + 24, 590, 'Client-owned'), zone(X.tp - 12, 30, cw + 24, 590, 'Channels and event platforms', { dashed: true }),
    // Indegene
    box(X.ind, Y[0], cw, bh, 'Practice team', { sub: 'Works inside your systems', dashed: true, max: 30 }),
    box(X.ind, Y[1], cw, bh, 'Agentforce workflows', { sub: 'Built on Salesforce Agentforce', max: 30 }),
    box(X.ind, Y[2], cw, bh, 'Indegene Cortex', { sub: 'Decide, create, orchestrate', max: 30 }),
    box(X.ind, Y[4], cw, bh, 'Review packs and tracking', { sub: 'Jira', max: 30 }),
    box(X.ind, Y[5], cw, bh, 'NEXT Commercial Data Warehouse', { sub: 'HCP data and models', max: 32 }),
    // Client
    box(X.cli, Y[0], cw, bh, 'CRM', { sub: 'For example Salesforce', state: 'client', max: 30 }),
    box(X.cli, Y[1], cw, Y[2] + bh - Y[1], 'Marketing automation', { sub: 'For example Salesforce, Adobe', state: 'client', max: 30 }),
    box(X.cli, Y[3], cw, bh, 'Consent and preferences', { sub: 'Your source of record', state: 'client', max: 30 }),
    box(X.cli, Y[4], cw, bh, 'Client review system', { sub: 'MLR approval', state: 'client', max: 30 }),
    box(X.cli, Y[5], cw, bh, 'Data warehouse or CDP', { sub: 'Including licensed Rx data', state: 'client', max: 30 }),
    gate(X.cli + cw / 2, Y[3] - 18, 'C'), text(X.cli + cw / 2 + 22, Y[3] - 14, 'Consent check before audience build', { cls: 'bp-small' }),
    // Third parties
    box(X.tp, Y[0], cw, bh, 'Event platforms', { sub: 'Cvent, Zoom, Microsoft Teams, ON24, SpotMe', max: 30, smax: 44 }),
    box(X.tp, Y[1], cw, bh, 'Messaging', { sub: 'Infobip', max: 30 }),
    box(X.tp, Y[2], cw, bh, 'Media and HCP portals', { sub: 'Programmatic, EHR, search, social', max: 30, smax: 36 }),
    // flows Indegene <-> client
    path(`M${cw} ${mid(0)}H${X.cli - 2}`, { arrow }), clabel(cw, X.cli, mid(0), 'Operates in'),
    path(`M${cw} ${mid(1)}H${X.cli - 2}`, { arrow }), clabel(cw, X.cli, mid(1), 'Routing and checkpoints'),
    path(`M${cw} ${mid(2)}H${X.cli - 2}`, { arrow }), clabel(cw, X.cli, mid(2), 'Audiences, next best action'),
    path(`M${cw} ${mid(4)}H${X.cli - 2}`, { arrow }), clabel(cw, X.cli, mid(4), 'Submissions'),
    path(`M${cw + 2} ${mid(5)}H${X.cli - 2}`, { arrow, both: true }), clabel(cw, X.cli, mid(5), 'Connected HCP view'),
    // client <-> third parties
    path(`M${X.tp} ${mid(0)}H${X.cli + cw + 2}`, { arrow }), clabel(X.cli + cw, X.tp, mid(0), 'Registration, attendance'),
    path(`M${X.cli + cw} ${mid(1)}H${X.tp - 2}`, { arrow }), clabel(X.cli + cw, X.tp, mid(1), 'Sends'),
    path(`M${X.cli + cw} ${mid(2)}H${X.tp - 2}`, { arrow }), clabel(X.cli + cw, X.tp, mid(2), 'Placements'),
    path(`M${X.tp + cw / 2} ${Y[2] + bh}V${mid(5)}H${X.cli + cw + 2}`, { arrow }), text(X.tp + cw / 2 - 10, Y[4], 'Engagement data', { cls: 'bp-small', anchor: 'end' }), text(X.tp + cw / 2 - 10, Y[4] + 18, 'from channels and events', { cls: 'bp-small', anchor: 'end' }),
  ].join('');
  return figure({
    title: 'System context: who owns what',
    scope: 'We work in your systems. Vendor names are examples of platforms we work with; your stack may differ. Consent and data residency follow your policies.',
    drawing: svg(W, H, body),
    textEq: html`<p class="bp-phase">Client-owned</p>${steps([['CRM', 'For example Salesforce.'], ['Marketing automation', 'For example Salesforce or Adobe. Sends through messaging and places media.'], ['Consent and preferences', 'Checked before every audience build.'], ['Client review system', 'MLR approval.'], ['Data warehouse or CDP', 'Including licensed Rx data; receives engagement data.']])}
      <p class="bp-phase">Indegene</p>${steps([['Practice team', 'Operates in your systems.'], ['Agentforce workflows', 'Routing and checkpoints.'], ['Indegene Cortex', 'Audiences and next best action.'], ['Review packs and tracking', 'Submissions to your review system, tracked in Jira.'], ['NEXT Commercial Data Warehouse', 'A connected HCP view, with your data warehouse.']])}
      <p class="bp-phase">Channels and event platforms</p>${steps([['Event platforms', 'Cvent, Zoom, Microsoft Teams, ON24 and SpotMe: registration and attendance into CRM.'], ['Messaging', 'Infobip.'], ['Media and HCP portals', 'Programmatic, EHR, search, social.']])}`,
  });
}

// ---- D-07 measurement: three instruments ---------------------------------------
export function measurement(c) {
  const W = 1216, H = 380;
  const p1 = () => [
    text(0, 24, 'Test versus control', { cls: 'bp-title' }), text(0, 46, 'Experiment', { cls: 'bp-small' }),
    box(0, 140, 120, 64, 'Match groups', { sub: 'Before launch', max: 14 }),
    path('M120 172H140V108H158', { cls: 'bp-flow' }), path('M140 172V236H158', { cls: 'bp-flow' }),
    box(160, 80, 104, 56, 'Test', { sub: 'Exposed', max: 12 }), box(160, 208, 104, 56, 'Control', { sub: 'Holdout', max: 12 }),
    line(264, 108, 286, 108, { cls: 'bp-sec' }), line(264, 236, 286, 236, { cls: 'bp-sec' }),
    line(280, 108, 280, 236, { cls: 'bp-dim' }), line(273, 108, 287, 108, { cls: 'bp-dim' }), line(273, 236, 287, 236, { cls: 'bp-dim' }),
    text(292, 166, 'Lift', { cls: 'bp-dimlabel' }), text(292, 186, 'measured', { cls: 'bp-small' }), text(292, 204, 'per program', { cls: 'bp-small' }),
    text(0, 300, 'Incremental Rx or revenue is the difference', { cls: 'bp-small' }), text(0, 318, `between test and control at stage ${pad(c.stageMap.measure.n)}.`, { cls: 'bp-small' }),
  ].join('');
  const p2 = (arrow) => [
    text(418, 24, 'Digital Rep Equivalence', { cls: 'bp-title' }), text(418, 46, 'Modeled', { cls: 'bp-small' }),
    ...['Email', 'Webinar', 'Microsite visit', 'Portal visit'].map((t, i) => box(418, 76 + i * 50, 130, 40, t, { max: 16 }) + line(548, 96 + i * 50, 562, 96 + i * 50, { cls: 'bp-sec' })),
    line(562, 96, 562, 246, { cls: 'bp-sec' }), path('M562 172H580', { arrow }),
    box(582, 132, 112, 80, 'DRE model', { sub: 'Modeled', max: 12 }),
    path('M694 172H710', { arrow }),
    box(712, 132, 88, 80, 'Rep-call units', { max: 8, center: true }),
    text(418, 300, 'Each digital touch is valued in', { cls: 'bp-small' }), text(418, 318, 'rep-call terms, so field and digital share a unit.', { cls: 'bp-small' }),
  ].join('');
  const p3 = (arrow) => {
    const segs = [['Field', 56], ['Email', 44], ['Media', 36], ['Web', 30], ['Events', 32]];
    let yy = 76; const bars = segs.map(([t, h]) => { const r = rect(836, yy, 150, h, { cls: 'bp-obj' }) + text(848, yy + h / 2 + 5, t, { cls: 'bp-note' }); yy += h; return r; }).join('');
    return [text(836, 24, 'Channel effectiveness', { cls: 'bp-title' }), text(836, 46, 'Modeled contribution', { cls: 'bp-small' }), bars,
line(1004, 76, 1004, yy, { cls: 'bp-dim' }), line(997, 76, 1011, 76, { cls: 'bp-dim' }), line(997, yy, 1011, yy, { cls: 'bp-dim' }),
      text(1018, (76 + yy) / 2 - 4, 'Share of', { cls: 'bp-small' }), text(1018, (76 + yy) / 2 + 14, 'incremental sales', { cls: 'bp-small' }),
      path(`M986 ${yy - 24}H1096V${yy + 16}`, { cls: 'bp-flow', arrow }), box(1040, yy + 18, 176, 44, 'Scenario analysis', { max: 20 }),
      text(836, 360, 'Segment sizes are illustrative, not results.', { cls: 'bp-small' })].join('');
  };
  const body = ({ arrow }) => p1() + p2(arrow) + p3(arrow) + line(394, 0, 394, 340, { cls: 'bp-hidden' }) + line(812, 0, 812, 340, { cls: 'bp-hidden' });
  return figure({
    title: 'Three ways we measure',
    scope: 'Different instruments, kept separate: an experiment, a valuation model and a contribution model. Program results are reported in each case study with its method.',
    drawing: svg(W, H, body),
    textEq: steps([
      ['Test versus control (experiment)', 'Groups are matched before launch. Lift is the difference between test and control, measured per program.'],
      ['Digital Rep Equivalence (modeled)', 'Values each digital touch in rep-call terms, so field and digital share a planning unit.'],
      ['Channel effectiveness (modeled)', 'Each channel’s modeled contribution to incremental sales, with scenario analysis.'],
    ]),
  });
}

// ---- D-12 response sequencing and field coordination (Omnichannel Activation) ----------
export function fieldHandoff(c) {
  const n = (id) => pad(c.stageMap[id].n);
  const W = 1216, H = 470;
  const body = ({ arrow }) => [
    ...['Email engagement', 'Web or portal visit', 'Event attendance'].map((t, i) => box(0, 68 + i * 74, 200, 60, t, { max: 18 }) + line(200, 98 + i * 74, 228, 98 + i * 74, { cls: 'bp-sec' })),
    line(228, 98, 228, 246, { cls: 'bp-sec' }), path('M228 172H258', { arrow }),
    box(260, 130, 190, 84, 'Response read', { sub: 'Against rules your brand approved', max: 18, smax: 20 }),
    path('M450 172H476V96H508', { arrow }), path('M476 172V318H508', { arrow }),
    text(510, 40, 'Digital', { cls: 'bp-label' }),
    box(510, 58, 200, 76, 'Next digital touch', { sub: 'Sequence changes, within guardrails', max: 20, smax: 26 }),
    path('M710 96H988', { arrow }), clabel(710, 988, 96, 'Next response'),
    box(990, 58, 226, 76, 'Response feeds the plan', { sub: `Stage ${n('measure')} · Measure & optimize`, max: 24, smax: 30 }),
    line(490, 206, W, 206, { cls: 'bp-hidden' }), text(1080, 196, 'Field coverage stays with your team', { cls: 'bp-small', anchor: 'end' }),
    text(510, 262, 'Your field team', { cls: 'bp-label' }),
    box(510, 280, 200, 76, 'Alert to your field team', { sub: 'CRM suggestion or alert', max: 20, smax: 26 }), path('M710 318H748', { arrow }),
    box(750, 280, 200, 76, 'Rep-triggered email or call', { sub: 'Your rep decides', max: 20, smax: 26 }), path('M950 318H988', { arrow }),
    box(990, 280, 226, 76, 'Logged in your CRM', { sub: 'Field and digital share one history', max: 24, smax: 30 }),
    path('M1103 280V136', { arrow }),
    path('M355 214V415H508', { cls: 'bp-return', arrow }),
    box(510, 384, 520, 62, 'Medical request, adverse event or product complaint', { sub: 'To your medical team or pharmacovigilance process, per your SOP', dashed: true, max: 60, smax: 70 }),
    text(0, 440, 'Any channel can receive one.', { cls: 'bp-small' }),
  ].join('');
  return figure({
    title: 'Each response decides the next touch',
    scope: `Runs at stages ${n('deploy')} and ${n('field')}. Your field team decides what to do with each alert. Medical requests and safety reports leave the commercial flow from any channel.`,
    drawing: svg(W, H, body),
    textEq: steps([
      ['Channel response', 'Email engagement, web or portal visits and event attendance.'],
      ['Response read', 'Against rules and guardrails your brand team approved.'],
      ['Next digital touch', 'The sequence changes in your platforms.'],
      ['Or an alert to your field team', 'A CRM suggestion or alert. Your rep decides whether to send rep-triggered email or call, and the outcome is logged in your CRM.'],
      ['Response feeds the plan', `Stage ${n('measure')}: results go back into the plan.`],
      ['Medical requests and safety reports', 'From any channel, to your medical team or pharmacovigilance process, per your SOP.'],
    ]),
  });
}

// ---- D-13 media planning and operations: plan, buy, traffic, optimize ------------------
export function mediaFlow(c, steps4) {
  const st = (id) => c.stageMap[id];
  const lbl = (id) => `Stage ${pad(st(id).n)} · ${st(id).short || st(id).name}`;
  const W = 1216, H = 290, bw = 262, g = 56, y = 70, h = 100;
  const x = (i) => i * (bw + g);
  const subs = ['Audiences, channels, budget and flighting', 'Programmatic, EHR, search, social and endemic HCP platforms', 'Approved creative trafficked, tagged and checked', 'Pacing, bids and budgets adjusted while campaigns run'];
  const body = ({ arrow }) => [
    span(x(0), x(0) + bw, 46, lbl('journey')),
    span(x(1), x(2) + bw, 46, lbl('build')),
    span(x(3), x(3) + bw, 46, lbl('deploy')),
    ...steps4.map((s, i) => box(x(i), y, bw, h, s.title, { n: pad(i + 1), sub: subs[i], max: 30, smax: 34 })
      + (i < 3 ? path(`M${x(i) + bw} ${y + h / 2}H${x(i + 1) - 2}`, { arrow }) : '')),
    hold(x(2) - g / 2, y + h / 2), text(x(2) - g / 2, y + h + 22, 'Creative approved', { cls: 'bp-small', anchor: 'middle' }), text(x(2) - g / 2, y + h + 40, 'in your review system', { cls: 'bp-small', anchor: 'middle' }),
    path(`M${x(3) + bw / 2} ${y + h}V242H${x(0) + bw / 2}V${y + h + 2}`, { cls: 'bp-return', arrow }),
    text(W / 2 + 160, 266, 'Response data feeds pacing and the next plan', { cls: 'bp-small', anchor: 'middle' }),
  ].join('');
  return figure({
    title: 'Media planning and operations',
    scope: 'One team plans, buys, traffics and optimizes, in full or alongside your media agency. Creative runs only after approval in your review system.',
    drawing: svg(W, H, body),
    textEq: steps(steps4.map((s) => [s.title, s.text])),
  });
}

// ---- D-09 AI layers over the lifecycle, with human checkpoints --------------------
export function aiLayers(c) {
  const st = c.lifecycle.stages;
  const W = 1216, H = 576, lx = 168, gap = 6, w = (W - lx - (st.length - 1) * gap) / st.length;
  const x = (s) => lx + (s.n - 1) * (w + gap);
  const layers = c.ai.layers;
  const LY = { [layers[0].id]: 150, [layers[1].id]: 236, [layers[2].id]: 322 };
  const HC = { journey: 'Brand approves', content: 'Approved before use', build: 'Release approval', field: 'Rep decides', measure: 'Report reviewed' };
  const RAIL = 60;
  // A tie that passes through another layer's rail breaks around it, so it never
  // crosses that rail's labels.
  const tieTo = (cx, yEnd) => {
    const crossed = Object.values(LY).filter((ry) => ry + RAIL < yEnd).sort((a, b) => a - b);
    let y = 112; const segs = [];
    for (const ry of crossed) { segs.push(line(cx, y, cx, ry - 4, { cls: 'bp-tie' })); y = ry + RAIL + 4; }
    return segs.join('') + tie(cx, y, yEnd - 4);
  };
  // Rail labels: wrap to the column, centred vertically inside the rail.
  const railText = (cx, y, t) => { const n = wrap(t, 14).length; return text(cx, y + RAIL / 2 + 5 - (n - 1) * 8, t, { cls: 'bp-small', anchor: 'middle', max: 14, lh: 16 }); };
  const layerSub = (l) => l.short || (l.name.split(':')[1] || '').trim();
  const body = ({ arrow }) => [
    ...st.map((s) => box(x(s), 30, w, 82, s.short || s.name, { n: pad(s.n), state: s.ai ? '' : 'off', max: 10 })),
    ...layers.map((l) => {
      const y = LY[l.id];
      const name = l.name.split(':')[0];
      return rect(lx, y, W - lx, RAIL, { cls: 'bp-ai-rail', rx: 0 }) + text(0, y + 20, name, { cls: 'bp-ai-label' }) + text(0, y + 40, layerSub(l), { cls: 'bp-small', max: 20, lh: 16 });
    }),
    ...st.filter((s) => s.layer).map((s) => tieTo(x(s) + w / 2, LY[s.layer]) + railText(x(s) + w / 2, LY[s.layer], s.aiShort)),
    hold(lx + 10, LY[layers[1].id] - 10), text(lx + 22, LY[layers[1].id] - 6, 'Approved sources only', { cls: 'bp-small' }),
    hold(W - 10, LY[layers[2].id] + 74), text(W - 22, LY[layers[2].id] + 78, 'Exceptions escalate to a named role', { cls: 'bp-small', anchor: 'end' }),
    text(0, 436, 'People approve', { cls: 'bp-label' }),
    line(lx, 432, W, 432, { cls: 'bp-flow' }),
    ...st.filter((s) => HC[s.id]).map((s) => hold(x(s) + w / 2, 432) + (s.id === 'build'
      ? text(x(s) + w / 2, 420, HC[s.id], { cls: 'bp-small', anchor: 'middle' })
      : text(x(s) + w / 2, 460, HC[s.id], { cls: 'bp-small', anchor: 'middle', max: 13, lh: 16 }))),
    path(`M${x(c.stageMap.build) + w / 2} 438V510H${x(c.stageMap.deploy) + 4}`, { arrow }),
    box(x(c.stageMap.deploy) + 6, 490, w * 2 + gap - 6, 44, 'HCP and patient channels', { center: true }),
    text(lx, 560, 'Nothing reaches an HCP or patient without MLR approval and release approval.', { cls: 'bp-note' }),
  ].join('');
  return figure({
    title: 'Where AI works, and where people decide',
    scope: `Three AI layers, each touching only the stages where it applies. Squares mark human checkpoints. ${st.filter((s) => !s.ai).map((s) => `Stage ${pad(s.n)}`).join(', ')} is people-led.`,
    drawing: svg(W, H, body),
    textEq: html`${layers.map((l) => html`<p class="bp-phase">${l.name}</p>${steps(st.filter((s) => s.layer === l.id).map((s) => [`Stage ${pad(s.n)} · ${s.name}`, s.ai]))}`)}
      <p class="bp-phase">People approve</p>${steps([['Approved sources only', 'GenAI works from approved material.'], ...st.filter((s) => HC[s.id]).map((s) => [HC[s.id], `Stage ${pad(s.n)} · ${s.name}`]), ['Exceptions escalate to a named role', ''], ['Nothing reaches an HCP or patient without MLR approval and release approval', '']])}`,
  });
}

// ---- D-11 event operations: before, during, after, and the follow-up loop ------------
export function eventOps(c) {
  const ev = c.eventops;
  const W = 1216, H = 476, sw = 380, g = 38;
  const sx = (i) => i * (sw + g);
  const body = ({ arrow }) => [
    ...ev.phases.map((p, i) => {
      const items = p.items.map((t, k) => text(sx(i) + 16, 100 + k * 44, t, { cls: 'bp-note', max: 42, lh: 18 })).join('');
      return zone(sx(i), 40, sw, 250, `${p.when} the event · ${p.name}`) + items;
    }),
    path(`M${sx(0) + sw} 165H${sx(1) - 2}`, { arrow }), path(`M${sx(1) + sw} 165H${sx(2) - 2}`, { arrow }),
    text(0, 22, 'Speaker materials are reviewed and approved before the event', { cls: 'bp-small' }),
    text(W, 22, `Handoff to your field team (stage ${pad(c.stageMap.field.n)})`, { cls: 'bp-small', anchor: 'end' }),
    ...ev.loop.map((t, i, a) => {
      const bw = 210, bx = i * (bw + 41);
      return box(bx, 348, bw, 56, t, { max: 22 }) + (i < a.length - 1 ? path(`M${bx + bw} 376H${bx + bw + 39}`, { arrow }) : '');
    }),
    path(`M${4 * 251 + 105} 404V440H105V406`, { cls: 'bp-return', arrow }),
    text(W / 2, 462, 'Each event feeds the next', { cls: 'bp-small', anchor: 'middle' }),
  ].join('');
  return figure({
    title: 'Event operations: before, during, after',
    scope: 'Webinars, virtual and hybrid events, congress support and speaker programs run inside the campaign. Engaged HCPs go to your field team.',
    drawing: svg(W, H, body),
    textEq: html`${ev.phases.map((p) => html`<p class="bp-phase">${p.when} the event · ${p.name}</p><ul class="bp-list">${p.items.map((t) => html`<li><span class="bp-list__n" aria-hidden="true">·</span><span class="bp-list__t">${t}</span></li>`)}</ul>`)}
      <p class="bp-phase">The follow-up loop</p>${steps(ev.loop.map((t) => [t, '']))}`,
  });
}
