// Drawings on the quiet kit (pare-back, 24 Nov 2026). Each export returns a <figure> with a desktop
// drawing, a designed phone drawing (both aria-hidden), the text equivalent for screen readers and
// "Show as list", and a caption. The canvas carries few words: the caption and the list carry the
// detail. Labels the practice has not confirmed stay generic ("per client SOP") by design.
// Colour: thin cyan = flow, gradient = release gates, magenta = human checkpoint or approval ONLY.
// Everything else is white with hairline borders. No chart shapes in any drawing.
import { html } from '../lib/html.mjs';
import { ksvg, kfigure, KC, pad, wrap } from './bp.mjs';

const steps = (items) => html`<ol class="bp-list">${items.map(([t, s], i) => html`<li><span class="bp-list__n" aria-hidden="true">${i + 1}</span><span class="bp-list__t">${t}</span>${s ? html`<span class="bp-list__s">${s}</span>` : ''}</li>`)}</ol>`;

// ---- D-06 release gates (Campaign Operations) ------------------------------------------------
export function activation(c) {
  const n = (id) => pad(c.stageMap[id].n);
  const outlets = ['Email and rep-triggered email', 'Web, microsites and HCP portals', 'Mobile, SMS and WhatsApp', 'Paid media setups'];
  const ol = [['email', 'Email'], ['web', 'Web and portals'], ['sms', 'SMS and WhatsApp'], ['paid', 'Paid media']];
  const gates = [[460, 'G1', 'Proof'], [570, 'G2', ['Render', 'and QA']], [680, 'G3', 'Consent']];
  const ys = [92, 162, 232, 302], MID = 197;
  const desktop = ksvg(1260, 420, (K) => [
    K.step(0, MID - 32, 150, 64, 'Intake'),
    K.flow(`M150 ${MID}H192`),
    K.step(194, MID - 32, 150, 64, 'Build'),
    K.zone(392, 64, 448, 270, { kind: 'gate', label: `Stage ${n('build')} · Release gates`, pad: 24, ly: 34 }),
    K.active(`M344 ${MID}H906`, K.grad('rl', 344, 0, 906, 0)),
    ...gates.map(([x, code, label]) => K.gate(x, MID, code, { r: 24, label })),
    K.check(780, MID, 40, { label: ['Release', 'approval'], ty: MID + 59 }),
    K.branch(906, MID, ys, 928),
    K.group(K.kk(930, 44, `Stage ${n('deploy')} · Go live`)),
    ...ol.map(([ic, l], i) => K.channel(930, ys[i] - 25, 186, 50, ic, l)),
    K.merge(1116, ys, 1134, MID, 1150),
    K.step(1152, MID - 32, 108, 64, 'Optimize'),
    K.ret(`M1206 ${MID + 32}V370H269V${MID + 36}`),
    K.group(K.text(737, 400, 'Changes go back through build and the same gates', 'k-s', { anchor: 'middle' })),
  ].join(''));
  const mobile = ksvg(340, 940, (K) => {
    const mys = [612, 670, 728, 786];
    return [
      K.step(24, 0, 296, 52, 'Intake'),
      K.flow('M66 52V80'),
      K.step(24, 82, 296, 52, 'Build'),
      K.zone(24, 164, 296, 336, { kind: 'gate', label: `Stage ${n('build')} · Release gates`, pad: 74, ly: 32 }),
      K.active('M66 134V536', K.grad('rm', 0, 150, 0, 520, [['0', '#007FA3'], ['1', '#C5007C']])),
      ...gates.map(([, code, label], i) => K.gate(66, 232 + i * 74, code, { r: 20, label: [].concat(label).join(' '), pos: 'right' })),
      K.check(66, 452, 34, { pos: 'right', label: 'Release approval' }),
      K.group(K.kk(80, 568, `Stage ${n('deploy')} · Go live`) + `<path d="M66 536V588H32" fill="none" stroke="${KC.flow}" stroke-width="1.5"/>`),
      K.branch(32, 588, mys, 46),
      ...ol.map(([ic, l], i) => K.channel(48, mys[i] - 22, 272, 44, ic, l)),
      K.merge(320, mys, 332, 868, 322),
      K.step(48, 842, 272, 52, 'Optimize'),
      K.ret('M48 868H8V108H22'),
      K.group(K.text(48, 926, 'Changes go back through the same gates', 'k-s')),
    ].join('');
  });
  return kfigure({
    title: 'Release gates',
    scope: 'Every campaign passes the same gates before release. Gates shown are a typical set; the checklist follows each client’s QA and release SOP.',
    desktop, mobile,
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

// ---- D-08 system context: who owns what (Marketing Operations) -----------------------------
// Ownership is the message: three hairline lanes (Indegene, client, channels and event platforms).
const SC = {
  ind: [['team', 'Practice team'], ['system', 'Agentforce workflows'], ['system', 'Indegene Cortex'], null, ['step', 'Review packs and tracking'], ['system', ['NEXT Commercial', 'Data Warehouse']]],
  cli: [['system', 'CRM'], ['system', 'Marketing automation'], null, ['system', 'Consent and preferences'], ['system', 'Client review system'], ['system', 'Data warehouse or CDP']],
  tp: [['events', 'Event platforms'], ['sms', 'Messaging'], ['paid', 'Media and HCP portals']],
};
const scNode = (K, x, y, w, h, nd) => {
  const [kind, t] = nd;
  if (kind === 'team') return K.team(x, y, w, h, t);
  if (kind === 'step') return K.step(x, y, w, h, t);
  return K.system(x, y, w, h, t);
};
export function systemContext(c) {
  const desktop = ksvg(1260, 640, (K) => {
    const X = { ind: 0, cli: 460, tp: 920 }, zw = 340, bw = 292;
    const Y = [74, 166, 258, 350, 442, 534], bh = 56, mid = (i) => Y[i] + bh / 2;
    const bx = (z) => X[z] + 24;
    const out = [
      K.zone(X.ind, 0, zw, 630, { kind: 'ind', label: 'Indegene', pad: 24, ly: 36 }),
      K.zone(X.cli, 0, zw, 630, { kind: 'client', label: 'Client-owned', pad: 24, ly: 36 }),
      K.zone(X.tp, 0, zw, 630, { kind: 'tp', label: 'Channels and event platforms', pad: 24, ly: 36 }),
    ];
    SC.ind.forEach((nd, i) => { if (nd) out.push(scNode(K, bx('ind'), Y[i], bw, bh, nd)); });
    SC.cli.forEach((nd, i) => { if (nd) out.push(scNode(K, bx('cli'), Y[i], bw, i === 1 ? Y[2] + bh - Y[1] : bh, nd)); });
    // MLR approval happens in the client review system: a small human checkpoint on that card.
    out.push(K.check(bx('cli') + bw - 28, mid(4), 20, {}));
    SC.tp.forEach(([ic, t], i) => out.push(K.channel(bx('tp'), Y[i], bw, bh, ic, t)));
    const gx = 400, L = 316, R = 484;
    out.push(
      K.flow(`M${L} ${mid(0)}H${R - 2}`), K.group(K.clabel(gx, mid(0), 'Operates in')),
      K.flow(`M${L} ${mid(1)}H${R - 2}`), K.group(K.clabel(gx, mid(1), 'Routing')),
      K.flow(`M${L} ${mid(2)}H${R - 2}`), K.group(K.clabel(gx, mid(2), 'Audiences')),
      // consent is checked in your consent system before every audience build
      K.flow(`M${bx('cli') + 36} ${Y[3]}V${Y[2] + bh + 3}`),
      K.group(K.text(bx('cli') + 52, Y[3] - 13, 'Checked before each audience', 'k-s')),
      K.flow(`M${L} ${mid(4)}H${R - 2}`), K.group(K.clabel(gx, mid(4), 'Submissions')),
      K.flow(`M${L + 2} ${mid(5)}H${R - 2}`, { both: true }), K.group(K.clabel(gx, mid(5), 'HCP view')),
      K.flow(`M944 ${mid(0)}H778`), K.group(K.clabel(860, mid(0), 'Attendance')),
      K.flow(`M776 ${mid(1)}H942`), K.group(K.clabel(860, mid(1), 'Sends')),
      K.flow(`M776 ${mid(2)}H942`), K.group(K.clabel(860, mid(2), 'Placements')),
      K.flow(`M1090 ${Y[2] + bh}V${mid(5)}H778`),
      K.group(K.text(1104, Y[4] - 4, ['Engagement', 'data'], 'k-s')),
    );
    return out.join('');
  });
  let scH = 0;
  const mobile = ksvg(340, 9999, (K) => {
    const out = []; let y = 0;
    const lane = (kind, label, nodes, draw) => {
      const top = y; let yy = top + 50; const parts = [];
      nodes.forEach((nd) => { parts.push(draw(20, yy, 300, 46, nd)); yy += 56; });
      out.push(K.zone(0, top, 340, yy - top + 8, { kind, label, pad: 20, ly: 32 }), ...parts);
      y = yy + 8;
      return top;
    };
    lane('ind', 'Indegene', SC.ind.filter(Boolean), (x, yy, w, h, nd) => scNode(K, x, yy, w, h, nd));
    let t = y;
    out.push(K.flow(`M36 ${t + 6}V${t + 92}`),
      K.group(K.text(60, t + 30, ['Operates in, routes and submits', 'Audiences, after a consent check', 'A connected HCP view'], 'k-s', { lh: 19 })));
    y = t + 100;
    const cli = SC.cli.filter(Boolean);
    const cliTop = lane('client', 'Client-owned', cli, (x, yy, w, h, nd) => scNode(K, x, yy, w, h, nd));
    out.push(K.check(290, cliTop + 50 + cli.findIndex((nd) => nd[1] === 'Client review system') * 56 + 23, 18, {}));
    t = y;
    out.push(K.flow(`M30 ${t + 6}V${t + 92}`), K.flow(`M44 ${t + 92}V${t + 8}`),
      K.group(K.text(66, t + 30, ['Sends and placements', 'Registration, attendance and', 'engagement data come back'], 'k-s', { lh: 19 })));
    y = t + 100;
    const tpTop = y; let yy = tpTop + 50; const tps = [];
    SC.tp.forEach(([ic, tt]) => { tps.push(K.channel(20, yy, 300, 46, ic, tt)); yy += 56; });
    out.push(K.zone(0, tpTop, 340, yy - tpTop + 8, { kind: 'tp', label: 'Channels and event platforms', pad: 20, ly: 32 }), ...tps);
    scH = yy + 10;
    return out.join('');
  }).replace('viewBox="0 0 340 9999"', () => `viewBox="0 0 340 ${scH}"`);
  return kfigure({
    title: 'System context: who owns what',
    scope: 'We work in your systems. Vendor names are examples of platforms we work with; your stack may differ. Consent and data residency follow your policies.',
    desktop, mobile, cls: 'k-fig--sc',
    textEq: html`<p class="bp-phase">Client-owned</p>${steps([['CRM', 'For example Salesforce.'], ['Marketing automation', 'For example Salesforce or Adobe. Sends through messaging and places media.'], ['Consent and preferences', 'Your source of record, checked before every audience build.'], ['Client review system', 'MLR approval.'], ['Data warehouse or CDP', 'Including licensed Rx data; receives engagement data.']])}
      <p class="bp-phase">Indegene</p>${steps([['Practice team', 'Works inside your systems.'], ['Agentforce workflows', 'Built on Salesforce Agentforce: routing and checkpoints.'], ['Indegene Cortex', 'Decide, create, orchestrate: audiences and next best action.'], ['Review packs and tracking', 'Submissions to your review system, tracked in Jira.'], ['NEXT Commercial Data Warehouse', 'HCP data and models: a connected HCP view, with your data warehouse.']])}
      <p class="bp-phase">Channels and event platforms</p>${steps([['Event platforms', 'Cvent, Zoom, Microsoft Teams, ON24 and SpotMe: registration and attendance into CRM.'], ['Messaging', 'Infobip.'], ['Media and HCP portals', 'Programmatic, EHR, search, social.']])}`,
  });
}

// ---- D-07 measurement: three instruments, kept separate --------------------------------------
// A calm diagram of the instruments themselves: what goes in, what each one produces. No chart
// shapes and no illustrative results.
const INSTR = [
  ['Test versus control', 'Experiment', 'Incremental Rx or revenue'],
  ['Digital Rep Equivalence', 'Modeled', 'Rep-call units'],
  ['Channel effectiveness', 'Modeled', 'Share of incremental sales'],
];
export function measurement(c) {
  const stage = pad(c.stageMap.measure.n);
  const desktop = ksvg(1260, 380, (K) => {
    const ys = [100, 210, 320], MID = 210;
    return [
      K.group(K.kk(0, 24, `Stage ${stage} · Measure`)),
      K.step(0, MID - 32, 196, 64, 'Program data'),
      K.flow(`M196 ${MID}H236`, { arrow: false }),
      K.branch(236, MID, ys, 290),
      ...INSTR.map(([t, mth], i) => K.step(292, ys[i] - 36, 330, 72, t, mth)),
      ...INSTR.map((_, i) => K.flow(`M622 ${ys[i]}H690`)),
      ...INSTR.map(([, , r], i) => K.output(692, ys[i] - 30, 290, 60, r)),
      K.merge(982, ys, 1022, MID, 1062),
      K.step(1064, MID - 32, 196, 64, 'Next plan'),
    ].join('');
  });
  const mobile = ksvg(340, 700, (K) => {
    const top = (i) => 92 + i * 170, cm = (i) => top(i) + 32, om = (i) => top(i) + 108;
    const out = [K.group(K.kk(24, 14, `Stage ${stage} · Measure`)), K.step(24, 28, 296, 48, 'Program data')];
    out.push(K.flow('M24 52H8', { arrow: false }), K.branch(8, 52, INSTR.map((_, i) => cm(i)), 22));
    INSTR.forEach(([t, mth, r], i) => {
      out.push(K.step(24, top(i), 296, 64, t, mth), K.flow(`M172 ${top(i) + 64}V${om(i) - 26}`), K.output(24, om(i) - 24, 296, 48, r));
    });
    out.push(K.merge(320, INSTR.map((_, i) => om(i)), 332, 648, 322));
    out.push(K.step(24, 624, 296, 48, 'Next plan'));
    return out.join('');
  });
  return kfigure({
    title: 'Three ways we measure',
    scope: 'Different instruments, kept separate: an experiment, a valuation model and a contribution model. Program results are reported in each case study with its method.',
    desktop, mobile,
    textEq: steps([
      ['Test versus control (experiment)', `Groups are matched before launch. Incremental Rx or revenue is the difference between test and control at stage ${stage}, measured per program.`],
      ['Digital Rep Equivalence (modeled)', 'Values each digital touch in rep-call terms, so field and digital share a planning unit.'],
      ['Channel effectiveness (modeled)', 'Each channel’s modeled share of incremental sales, with scenario analysis.'],
      ['Next plan', 'Each instrument informs the next plan on its own terms.'],
    ]),
  });
}

// ---- D-12 response sequencing and field coordination (Omnichannel Activation) ---------------
export function fieldHandoff(c) {
  const n = (id) => pad(c.stageMap[id].n);
  const ins = [['email', 'Email'], ['web', 'Web or portal'], ['events', 'Event attendance']];
  const desktop = ksvg(1260, 520, (K) => [
    K.zone(476, 30, 784, 176, { kind: 'white', label: 'Digital', pad: 24, ly: 34 }),
    K.zone(476, 226, 784, 176, { kind: 'white', label: 'Your field team', pad: 24, ly: 34 }),
    ...ins.map(([ic, t], i) => K.channel(0, 132 + i * 72, 196, 52, ic, t)),
    K.merge(196, [158, 230, 302], 222, 230, 246),
    K.step(248, 196, 190, 68, 'Response read', 'Against approved rules'),
    K.flow('M438 230H462', { arrow: false }),
    K.branch(462, 230, [128, 324], 498),
    K.step(500, 96, 220, 64, 'Next digital touch'),
    K.flow('M720 128H1004'), K.group(K.clabel(862, 128, 'Next response')),
    K.step(1006, 96, 230, 64, 'Feeds the plan', `Stage ${n('measure')}`),
    K.step(500, 292, 180, 64, 'Alert to your rep'),
    K.flow('M680 324H703'),
    K.check(730, 324, 36, { label: 'Rep decides', ty: 382 }),
    K.flow('M757 324H778'),
    K.team(780, 292, 196, 64, ['Rep-triggered', 'email or call']),
    K.flow('M976 324H1004'),
    K.system(1006, 292, 230, 64, 'Logged in your CRM'),
    K.flow('M1121 292V162'),
    K.flow('M343 264V466H498', { color: KC.slate }),
    K.group(K.text(358, 436, ['From any', 'channel'], 'k-s')),
    K.exit(500, 432, 560, 68, 'Medical request, adverse event or product complaint', 'To your medical team or pharmacovigilance, per your SOP'),
  ].join(''));
  const mobile = ksvg(340, 1040, (K) => [
    ...ins.map(([ic, t], i) => K.channel(24, i * 54, 296, 44, ic, t)),
    K.merge(320, [22, 76, 130], 332, 200, 322),
    K.step(24, 174, 296, 56, 'Response read', 'Against approved rules'),
    K.flow('M172 230V312'),
    K.zone(24, 274, 296, 118, { kind: 'white', label: 'Digital', pad: 16, ly: 28 }),
    K.step(40, 314, 264, 56, 'Next digital touch'),
    K.zone(24, 418, 296, 380, { kind: 'white', label: 'Your field team', pad: 16, ly: 28 }),
    K.step(40, 458, 264, 52, 'Alert to your rep'),
    K.flow('M80 510V538'),
    K.check(80, 564, 34, { pos: 'right', label: 'Rep decides' }),
    K.flow('M80 590V616'),
    K.team(40, 620, 264, 56, ['Rep-triggered', 'email or call']),
    K.flow('M80 676V700'),
    K.system(40, 704, 264, 52, 'Logged in your CRM'),
    K.flow('M172 756V832'),
    K.flow('M304 342H332V860H322'),
    K.group(`<path d="M312 336V348" stroke="#fff" stroke-width="7"/><path d="M312 232V444H290V456" fill="none" stroke="${KC.flow}" stroke-width="1.5" stroke-linejoin="round" marker-end="${K.arrow}"/>`),
    K.step(24, 834, 296, 52, 'Feeds the plan', `Stage ${n('measure')}`),
    K.flow('M24 202H8V986H22', { color: KC.slate }),
    K.group(K.text(24, 920, 'From any channel', 'k-s')),
    K.exit(24, 940, 296, 92, ['Medical request, adverse', 'event or product complaint'], ['To your medical team or', 'pharmacovigilance, per your SOP']),
  ].join(''));
  return kfigure({
    title: 'Each response decides the next touch',
    scope: `Runs at stages ${n('deploy')} and ${n('field')}. Your field team decides what to do with each alert. Medical requests and safety reports leave the commercial flow from any channel.`,
    desktop, mobile,
    textEq: steps([
      ['Channel response', 'Email engagement, web or portal visits and event attendance.'],
      ['Response read', 'Against rules and guardrails your brand team approved.'],
      ['Next digital touch', 'The sequence changes in your platforms, within guardrails.'],
      ['Or an alert to your field team', 'A CRM suggestion or alert. Your rep decides whether to send rep-triggered email or call, and the outcome is logged in your CRM, so field and digital share one history. Field coverage stays with your team.'],
      ['Response feeds the plan', `Stage ${n('measure')}: results go back into the plan.`],
      ['Medical requests and safety reports', 'From any channel, to your medical team or pharmacovigilance process, per your SOP.'],
    ]),
  });
}

// ---- D-13 media planning and operations: plan, buy, traffic, optimize ----------------------
export function mediaFlow(c, steps4) {
  const st = (id) => c.stageMap[id];
  const lbl = (id) => `Stage ${pad(st(id).n)} · ${st(id).short || st(id).name}`;
  const subs = ['Audiences, budget, flighting', 'Across HCP media platforms', 'Tagged and checked', 'Pacing, bids, budgets'];
  const desktop = ksvg(1260, 300, (K) => {
    const xs = [0, 300, 710, 1010], bw = 250, Y = 72, H = 92, MID = Y + H / 2;
    const span = (x1, x2, t) => K.group(`<path d="M${x1} 44H${x2}" stroke="${KC.line}" fill="none"/>` + K.kk(x1, 30, t));
    return [
      span(0, 250, lbl('journey')), span(300, 960, lbl('build')), span(1010, 1260, lbl('deploy')),
      ...steps4.map((s, i) => K.step(xs[i], Y, bw, H, s.title, subs[i], { n: pad(i + 1) })),
      K.flow(`M250 ${MID}H298`), K.flow(`M550 ${MID}H${630 - 30}`),
      K.check(630, MID, 38, { label: ['Creative', 'approved'], ty: MID + 50 }),
      K.flow(`M${630 + 30} ${MID}H708`), K.flow(`M960 ${MID}H1008`),
      K.ret(`M1135 ${Y + H}V236H125V${Y + H + 4}`),
      K.group(K.text(630, 272, 'Response data feeds pacing and the next plan', 'k-s', { anchor: 'middle' })),
    ].join('');
  });
  const mobile = ksvg(340, 650, (K) => {
    const out = []; const ys = [24, 168, 344, 488];
    const sec = { 0: lbl('journey'), 1: lbl('build'), 3: lbl('deploy') };
    steps4.forEach((s, i) => {
      if (sec[i]) out.push(K.group(K.kk(24, ys[i] - 10, sec[i])));
      out.push(K.step(24, ys[i], 296, 84, s.title, subs[i], { n: pad(i + 1) }));
    });
    out.push(K.flow('M172 108V140'), K.flow('M172 252V266'));
    out.push(K.check(172, 290, 34, { pos: 'right', label: 'Creative approved' }));
    out.push(K.flow('M172 312V342'), K.flow('M172 428V460'));
    out.push(K.ret('M24 530H8V66H22'));
    out.push(K.group(K.text(24, 614, ['Response data feeds pacing', 'and the next plan'], 'k-s')));
    return out.join('');
  });
  return kfigure({
    title: 'Media planning and operations',
    scope: 'One team plans, buys, traffics and optimizes, in full or alongside your media agency. Creative runs only after approval in your review system.',
    desktop, mobile,
    textEq: steps([...steps4.map((s) => [s.title, s.text]), ['Creative approved', 'In your review system, before trafficking.']]),
  });
}

// ---- D-09 AI layers over the lifecycle, with human checkpoints (AI & Cortex) ---------------
const HC = { journey: 'Brand approves', content: 'Approved before use', build: 'Release approval', field: 'Rep decides', measure: 'Report reviewed' };
const AIF = '#F2FAFD', AIS = '#A9DCEB';
export function aiLayers(c) {
  const st = c.lifecycle.stages;
  const layers = c.ai.layers;
  const desktop = ksvg(1260, 600, (K) => {
    const lx = 190, gap = 8, w = (1260 - lx - (st.length - 1) * gap) / st.length;
    const x = (s) => lx + (s.n - 1) * (w + gap), cx = (s) => x(s) + w / 2;
    const LY = Object.fromEntries(layers.map((l, i) => [l.id, 140 + i * 88])), BH = 62;
    const out = [];
    for (const s of st) out.push(K.step(x(s), 20, w, 72, s.short || s.name, s.ai ? [] : 'People-led', { n: pad(s.n), dashed: !s.ai }));
    // ties from a stage down to its layer (drawn under the bands)
    out.push(K.group(st.filter((s) => s.layer).map((s) => `<path d="M${cx(s)} 92V${LY[s.layer] + 10}" stroke="${KC.flow}" stroke-opacity=".55"/>`).join('')));
    for (const l of layers) {
      const y = LY[l.id];
      out.push(K.group(`<rect x="${lx - 8}" y="${y}" width="${1260 - lx + 8}" height="${BH}" rx="12" fill="#fff" stroke="${KC.line}"/>`
        + K.text(0, y + 37, l.name.split(':')[0], 'k-t')));
      for (const s of st.filter((s2) => s2.layer === l.id)) {
        const t = s.aiShort.includes(' · ') ? s.aiShort.split(' · ') : wrap(s.aiShort, 13);
        out.push(K.group(`<rect x="${x(s) + 6}" y="${y + 9}" width="${w - 12}" height="44" rx="8" fill="${AIF}" stroke="${AIS}"/>` + K.text(cx(s), y + 31 + 5 - (t.length - 1) * 8.25, t, 'k-ai', { anchor: 'middle', lh: 16.5 })));
      }
    }
    const create = layers.find((l) => l.id === 'create') || layers[1], orch = layers.find((l) => l.id === 'orchestrate') || layers[2];
    out.push(K.check(lx + 24, LY[create.id] + BH / 2, 20, { pos: 'right', label: 'Approved sources only', small: true }));
    const free = st.filter((s) => s.n >= 7)[0];
    out.push(K.check(x(free) + 24, LY[orch.id] + BH / 2, 20, { pos: 'right', label: 'Exceptions escalate to a named role', small: true }));
    const ry = 430;
    out.push(K.group(K.text(0, ry + 5, 'People approve', 'k-cp')
      + `<path d="M${lx} ${ry}H1260" stroke="${KC.line}"/>`));
    const build = c.stageMap.build, deploy = c.stageMap.deploy;
    out.push(K.flow(`M${cx(build) + 24} ${ry}H${cx(deploy)}V${528}`));
    for (const s of st.filter((s2) => HC[s2.id])) out.push(K.check(cx(s), ry, 30, { label: wrap(HC[s.id], 11), small: true }));
    out.push(K.output(x(deploy), 532, w * 2 + gap, 52, 'HCP and patient channels', [], { center: true }));
    out.push(K.group(K.text(lx, 564, 'Nothing reaches an HCP or patient without MLR and release approval.', 'k-s')));
    return out.join('');
  });
  const mobile = ksvg(340, 1100, (K) => {
    const out = []; let y = 0;
    for (const s of st) {
      const hc = HC[s.id], h = 52;
      out.push(K.step(0, y, 128, h, s.short || s.name, [], { n: pad(s.n), dashed: !s.ai }));
      if (s.layer) {
        const l = layers.find((l2) => l2.id === s.layer);
        out.push(K.group(`<path d="M128 ${y + h / 2}H140" stroke="${KC.flow}" stroke-opacity=".55"/><rect x="140" y="${y}" width="200" height="${h}" rx="8" fill="${AIF}" stroke="${AIS}"/>`
          + K.text(154, y + 21, l.name.split(':')[0].toUpperCase(), 'k-n') + K.text(154, y + 40, s.aiShort, 'k-ai')));
      } else out.push(K.group(`<rect x="140" y="${y}" width="200" height="${h}" rx="8" fill="#fff" stroke="${KC.team}" stroke-dasharray="4 4"/>` + K.text(154, y + 31, 'People-led, no AI layer', 'k-s')));
      y += h + 8;
      if (hc) { out.push(K.check(158, y + 16, 18, { pos: 'right', label: hc, small: true })); y += 40; }
      y += 8;
    }
    y += 8;
    out.push(K.group(`<path d="M0 ${y}H340" stroke="${KC.line}"/>`));
    y += 32;
    out.push(K.check(16, y, 18, { pos: 'right', label: 'Approved sources only', small: true }));
    y += 40;
    out.push(K.check(16, y, 18, { pos: 'right', label: 'Exceptions escalate to a named role', small: true }));
    y += 36;
    out.push(K.output(0, y, 340, 50, 'HCP and patient channels'));
    y += 78;
    out.push(K.group(K.text(0, y, ['Nothing reaches an HCP or patient without', 'MLR and release approval.'], 'k-s')));
    return out.join('');
  });
  return kfigure({
    title: 'Where AI works, and where people decide',
    scope: `Three AI layers, each touching only the stages where it applies. Magenta squares mark human checkpoints. ${st.filter((s) => !s.ai).map((s) => `Stage ${pad(s.n)}`).join(', ')} is people-led.`,
    desktop, mobile,
    textEq: html`${layers.map((l) => html`<p class="bp-phase">${l.name}</p>${steps(st.filter((s) => s.layer === l.id).map((s) => [`Stage ${pad(s.n)} · ${s.name}`, s.ai]))}`)}
      <p class="bp-phase">People approve</p>${steps([['Approved sources only', 'GenAI works from approved material.'], ...st.filter((s) => HC[s.id]).map((s) => [HC[s.id], `Stage ${pad(s.n)} · ${s.name}`]), ['Exceptions escalate to a named role', ''], ['Nothing reaches an HCP or patient without MLR approval and release approval', '']])}`,
  });
}

// ---- D-11 event operations: before, during, after, and the follow-up loop (EventOps) ------
function evItems(K, p, x, y, rowH, maxCh, fieldN) {
  return p.items.map((t, k) => {
    const yy = y + k * rowH;
    const review = /review/i.test(t), field = /field team/i.test(t);
    const ls = wrap(t, maxCh);
    const sub = review ? 'Approved before the event' : field ? `Stage ${fieldN} · Field` : '';
    const all = ls.length * 17 + (sub ? 16 : 0);
    const ty = yy + 15 - all / 2 + 12;
    const my = ty - 5;
    const mark = review ? K.check(x + 7, my, 14, {}) : `<circle cx="${x + 7}" cy="${my}" r="3" fill="${KC.flow}"/>`;
    return K.group(mark + K.text(x + 28, ty, ls, 'k-c', { lh: 17 }) + (sub ? K.text(x + 28, ty + ls.length * 17, sub, review ? 'k-cp k-cp--sm' : 'k-s') : ''));
  }).join('');
}
const loopNode = (K, i, x, y, w, h, t) => {
  if (i === 0) return K.output(x, y, w, h, t);
  if (/field/i.test(t)) return K.team(x, y, w, h, w > 260 ? t : wrap(t, 14));
  return K.step(x, y, w, h, t);
};
export function eventOps(c) {
  const ev = c.eventops;
  const fieldN = pad(c.stageMap.field.n);
  const desktop = ksvg(1260, 590, (K) => {
    const sw = 400, g = 30, sx = (i) => i * (sw + g);
    const dayX = sx(1) + sw / 2;
    const out = [
      K.group(`<path d="M0 40H1260" stroke="${KC.line}"/><circle cx="${dayX}" cy="40" r="5" fill="${KC.ink}"/>` + K.kk(dayX + 16, 26, 'Event day')),
    ];
    ev.phases.forEach((p, i) => {
      out.push(K.zone(sx(i), 72, sw, 316, { kind: 'white', label: `${p.when} the event · ${p.name}`, pad: 24, ly: 36 }));
      out.push(evItems(K, p, sx(i) + 24, 134, 62, 40, fieldN));
      if (i < ev.phases.length - 1) out.push(K.flow(`M${sx(i) + sw} 230H${sx(i + 1) - 2}`));
    });
    out.push(K.group(K.kk(0, 436, 'The follow-up loop')));
    ev.loop.forEach((t, i) => {
      const x = i * 260;
      out.push(loopNode(K, i, x, 452, 220, 56, t));
      if (i < ev.loop.length - 1) out.push(K.flow(`M${x + 220} 480H${x + 258}`));
    });
    out.push(K.ret(`M${(ev.loop.length - 1) * 260 + 110} 508V544H110V512`));
    out.push(K.group(K.text(630, 574, 'Each event feeds the next', 'k-s', { anchor: 'middle' })));
    return out.join('');
  });
  let evH = 0;
  const mobile = ksvg(340, 9999, (K) => {
    const out = []; const zh = 280; const zy = (i) => i * (zh + 22);
    out.push(K.group(`<path d="M10 0V${zy(3) - 26}" stroke="${KC.line}"/><circle cx="10" cy="${zy(1) + 24}" r="4.5" fill="${KC.ink}"/>`));
    ev.phases.forEach((p, i) => {
      out.push(K.zone(26, zy(i), 314, zh, { kind: 'white', label: `${p.when} the event · ${p.name}`, pad: 16, ly: 30 }));
      out.push(evItems(K, p, 42, zy(i) + 58, 54, 34, fieldN));
    });
    let y = zy(3) + 10;
    out.push(K.group(K.kk(26, y, 'The follow-up loop')));
    y += 14;
    const y0 = y;
    ev.loop.forEach((t, i) => {
      out.push(loopNode(K, i, 26, y, 300, 48, t));
      if (i < ev.loop.length - 1) out.push(K.flow(`M176 ${y + 48}V${y + 62}`));
      y += 64;
    });
    out.push(K.ret(`M26 ${y - 64 + 24}H10V${y0 + 24}H24`));
    out.push(K.group(K.text(26, y + 16, 'Each event feeds the next', 'k-s')));
    evH = y + 30;
    return out.join('');
  }).replace('viewBox="0 0 340 9999"', () => `viewBox="0 0 340 ${evH}"`);
  return kfigure({
    title: 'Event operations: before, during, after',
    scope: 'Webinars, virtual and hybrid events, congress support and speaker programs run inside the campaign. Speaker materials are reviewed and approved before the event. Engaged HCPs go to your field team.',
    desktop, mobile,
    textEq: html`${ev.phases.map((p) => html`<p class="bp-phase">${p.when} the event · ${p.name}</p><ul class="bp-list">${p.items.map((t) => html`<li><span class="bp-list__n" aria-hidden="true">·</span><span class="bp-list__t">${t}</span></li>`)}</ul>`)}
      <p class="bp-phase">The follow-up loop</p>${steps(ev.loop.map((t) => [t, '']))}`,
  });
}

// ---- Home "How it runs" (midnight band): every release, the same checks, people approve ----------
// Release lines merge into one build, pass the same three release gates, and reach HCPs and patients
// only after a person approves. Wired into pages-home.mjs: `drawings.homeRun(c)` inside `.home-run__fig`.
const HR_LINES = [['email', 'Email'], ['web', 'Web and portals'], ['paid', 'Media'], ['events', 'Events']];
const HR_GATES = [['G1', 'Proof'], ['G2', ['Render', 'and QA']], ['G3', 'Consent']];
export function homeRun(c) {
  const bn = c?.stageMap?.build?.n;
  const desktop = ksvg(1260, 252, (K) => [
    K.group(K.kk(0, 22, 'Every release')),
    ...HR_LINES.map(([ic, t], i) => K.chip(0, 40 + i * 48, 168, ic, t)),
    K.merge(168, HR_LINES.map((_, i) => 57 + i * 48), 190, 129, 212),
    K.step(214, 97, 196, 64, 'Build', 'Indegene Cortex helps'),
    K.zone(440, 30, 500, 210, { kind: 'gate', rx: 16, label: bn ? `Stage ${pad(bn)} · Same checks, every release` : 'Same checks, every release', pad: 22, ly: 32 }),
    K.active('M410 129H1000', K.grad('hr', 410, 0, 1000, 0)),
    ...HR_GATES.map(([code, label], i) => K.gate(516 + i * 112, 129, code, { r: 24, label })),
    K.check(860, 129, 40, { label: 'People approve', ty: 190 }),
    K.output(1002, 101, 258, 56, 'HCP and patient channels'),
  ].join(''), { dark: true });
  let mH = 0;
  const mobile = ksvg(340, 9999, (K) => {
    const out = [K.group(K.kk(0, 16, 'Every release'))];
    HR_LINES.forEach(([ic, t], i) => out.push(K.chip(i % 2 ? 174 : 0, 30 + Math.floor(i / 2) * 44, 166, ic, t)));
    out.push(K.flow('M170 118V140'));
    out.push(K.step(0, 144, 340, 56, 'Build', 'Indegene Cortex helps'));
    const z = 228;
    out.push(K.zone(0, z, 340, 300, { kind: 'gate', label: 'Same checks, every release', pad: 18, ly: 28 }));
    out.unshift(K.active(`M40 200V${z + 330}`, K.grad('hrm', 0, z, 0, z + 300, [['0', '#00C0F3'], ['1', '#FF5CAA']])));
    HR_GATES.forEach(([code, label], i) => out.push(K.gate(40, z + 76 + i * 62, code, { r: 18, label: [].concat(label).join(' '), pos: 'right' })));
    out.push(K.check(40, z + 76 + 3 * 62, 30, { pos: 'right', label: 'People approve', small: true }));
    out.push(K.output(0, z + 332, 340, 52, 'HCP and patient channels'));
    mH = z + 388;
    return out.join('');
  }, { dark: true }).replace('viewBox="0 0 340 9999"', () => `viewBox="0 0 340 ${mH}"`);
  return kfigure({
    title: 'How every release runs',
    scope: 'Every release line passes the same checks, and a person on your side approves before anything reaches an HCP or patient. Gates shown are a typical set; the checklist follows each client’s SOP.',
    desktop, mobile, dark: true, cls: 'k-fig--home-run',
    textEq: steps([
      ['Every release line', 'Email, web and portals, media and events.'],
      ['Build', 'Indegene Cortex helps draft and route the work.'],
      ['Gate 1: proof against the approved version', ''],
      ['Gate 2: render and function QA', ''],
      ['Gate 3: consent and suppression check', ''],
      ['People approve', 'Your teams approve content and journeys before release.'],
      ['HCP and patient channels', 'Nothing reaches an HCP or patient before approval.'],
    ]),
  });
}
