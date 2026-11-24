// Drawings, diagram kit v2 (style frame v1 §03–04, approved Nov 2026). Each export returns a
// <figure> with a desktop drawing, a designed phone drawing (both aria-hidden), the text
// equivalent for screen readers and a caption. Content and data inputs are unchanged from the
// blueprint drawings; geometry is computed from content where the content exists. Labels the
// practice has not confirmed stay generic ("per client SOP") by design.
// Colour: cyan = flow, gradient = release gates, magenta = human checkpoint or approval ONLY,
// blue = systems and platforms. Phase tints: plan blue, build cyan, run violet.
import { html } from '../lib/html.mjs';
import { ksvg, kfigure, KC, pad, wrap } from './bp.mjs';

const steps = (items) => html`<ol class="bp-list">${items.map(([t, s], i) => html`<li><span class="bp-list__n" aria-hidden="true">${i + 1}</span><span class="bp-list__t">${t}</span>${s ? html`<span class="bp-list__s">${s}</span>` : ''}</li>`)}</ol>`;
const PH = { Plan: 'plan', 'Build & release': 'build', 'Run & measure': 'run' };

// ---- D-06 release gates (Campaign Operations): the approved style-frame redraw --------------
export function activation(c) {
  const n = (id) => pad(c.stageMap[id].n);
  const outlets = ['Email and rep-triggered email', 'Web, microsites and HCP portals', 'Mobile, SMS and WhatsApp', 'Paid media setups'];
  const ol = [['email', ['Email and', 'rep-triggered email']], ['web', ['Web, microsites', 'and HCP portals']], ['sms', ['Mobile, SMS', 'and WhatsApp']], ['paid', ['Paid media setups']]];
  const gates = [[410, 'G1', ['Proof against', 'approved version']], [520, 'G2', ['Render and', 'function QA']], [630, 'G3', ['Consent and', 'suppression check']]];
  const desktop = ksvg(1260, 470, (K) => [
    K.step(0, 166, 142, 88, 'Intake', ['Brief and assets', 'checked'], { phase: 'plan' }),
    K.flow('M142 210H170'),
    K.step(172, 166, 150, 88, 'Build', ['In your marketing', 'automation or CRM'], { phase: 'build' }),
    K.zone(352, 62, 478, 286, { kind: 'gate', rx: 18, label: `Stage ${n('build')} · Build, QA and release`, tag: 'Release gates', pad: 22, ly: 30 }),
    K.active('M322 210H870', K.grad('rl', 322, 0, 870, 0)),
    K.at(7),
    ...gates.map(([x, code, label]) => K.gate(x, 210, code, { label })),
    K.check(770, 210, 52, { label: ['Release', 'approval'], sub: ['Named person on', 'your side'], ty: 286 }),
    K.branch(870, 210, [80, 168, 256, 344], 888),
    K.group(K.kk(993, 36, `Stage ${n('deploy')} · Go live`, { anchor: 'middle' })),
    ...ol.map(([ic, l], i) => K.channel(890, 49 + i * 88, 206, 62, ic, l)),
    K.merge(1096, [80, 168, 256, 344], 1110, 210, 1118),
    K.step(1120, 150, 140, 120, 'Optimize', ['Prune lists', 'Refresh content', 'Geo-target'], { phase: 'run' }),
    K.ret('M1190 270V420H247V258'),
    K.group(K.text(700, 448, 'Changes go back through build and the same gates', 'k-s k-s--ink', { anchor: 'middle' })),
  ].join(''));
  const mobile = ksvg(340, 1050, (K) => [
    K.step(20, 0, 300, 70, 'Intake', 'Brief and assets checked', { phase: 'plan' }),
    K.flow('M66 70V92'),
    K.step(20, 94, 300, 70, 'Build', 'In your marketing automation or CRM', { phase: 'build' }),
    K.zone(20, 186, 300, 420, { kind: 'gate', vertical: true, label: `Stage ${n('build')} · Release gates`, pad: 66, ly: 26 }),
    K.active('M66 164V650', K.grad('rm', 0, 150, 0, 640, [['0', '#007FA3'], ['1', '#C5007C']])),
    K.at(6),
    ...gates.map(([, code, label], i) => K.gate(66, 250 + i * 88, code, { r: 26, label, pos: 'right' })),
    K.check(66, 526, 44, { pos: 'right', label: 'Release approval', sub: 'Named person on your side' }),
    K.group(K.kk(86, 640, `Stage ${n('deploy')} · Go live`) + `<path d="M66 650V658H32" fill="none" stroke="${KC.flow}" stroke-width="2"/>`),
    K.branch(32, 658, [688, 748, 808, 868], 44),
    ...ol.map(([ic, l], i) => K.channel(46, 662 + i * 60, 274, 52, ic, l.join(' '))),
    K.merge(320, [688, 748, 808, 868], 330, 958, 322),
    K.step(46, 920, 274, 76, 'Optimize', ['Prune lists, refresh content,', 'geo-target'], { phase: 'run' }),
    K.ret('M46 958H8V129H18'),
    K.group(K.text(46, 1022, ['Changes go back through build', 'and the same gates'], 'k-s k-s--ink')),
  ].join(''));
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
// Ownership is the message: three strongly tinted planes (Indegene, client, third party).
const SC = {
  ind: [
    ['team', 'Practice team', 'Works inside your systems'],
    ['system', 'Agentforce workflows', 'Built on Salesforce Agentforce', 'route'],
    ['system', 'Indegene Cortex', 'Decide, create, orchestrate', 'spark'],
    null,
    ['step', 'Review packs and tracking', 'Jira', 'doc'],
    ['system', ['NEXT Commercial', 'Data Warehouse'], 'HCP data and models', 'crm'],
  ],
  cli: [
    ['system', 'CRM', 'For example Salesforce', 'crm'],
    ['system', 'Marketing automation', ['For example Salesforce, Adobe', 'Sends messages and', 'places media'], 'stack'],
    null,
    ['system', 'Consent and preferences', 'Your source of record', 'shield'],
    ['system', 'Client review system', 'MLR approval', 'qa'],
    ['system', 'Data warehouse or CDP', 'Including licensed Rx data', 'crm'],
  ],
  tp: [
    ['events', 'Event platforms', ['Cvent, Zoom, Microsoft Teams,', 'ON24, SpotMe']],
    ['sms', 'Messaging', 'Infobip'],
    ['paid', 'Media and HCP portals', 'Programmatic, EHR, search, social'],
  ],
};
const scNode = (K, x, y, w, h, nd) => {
  const [kind, t, s, ic] = nd;
  if (kind === 'team') return K.team(x, y, w, h, t, s);
  if (kind === 'step') return K.step(x, y, w, h, t, s, { phase: 'build', icon: ic });
  return K.system(x, y, w, h, t, s, { icon: ic });
};
export function systemContext(c) {
  const desktop = ksvg(1260, 600, (K) => {
    const X = { ind: 0, cli: 460, tp: 920 }, zw = 340, bw = 300;
    const Y = [58, 144, 230, 316, 402, 488], bh = 64, mid = (i) => Y[i] + bh / 2;
    const bx = (z) => X[z] + 20;
    const out = [
      K.zone(X.ind, 0, zw, 580, { kind: 'ind', label: 'Indegene', ly: 32, sw: 1.5 }),
      K.zone(X.cli, 0, zw, 580, { kind: 'client', label: 'Client-owned', ly: 32, sw: 1.5 }),
      K.zone(X.tp, 0, zw, 580, { kind: 'tp', label: 'Channels and event platforms', ly: 32, sw: 1.5 }),
    ];
    SC.ind.forEach((nd, i) => { if (nd) out.push(scNode(K, bx('ind'), Y[i], bw, bh, nd)); });
    SC.cli.forEach((nd, i) => { if (nd) out.push(scNode(K, bx('cli'), Y[i], bw, i === 1 ? Y[2] + bh - Y[1] : bh, nd)); });
    // MLR approval happens in the client review system: a small human checkpoint on that plate.
    out.push(K.check(bx('cli') + bw - 26, mid(4), 22, {}));
    SC.tp.forEach(([ic, t, s], i) => out.push(K.channel(bx('tp'), Y[i], bw, bh, ic, t, { sub: s })));
    const gx = 400;   // consent gate sits on the audience flow, in the Indegene–client gap
    out.push(
      K.flow(`M320 ${mid(0)}H478`), K.group(K.clabel(gx, mid(0), 'Operates in')),
      K.flow(`M320 ${mid(1)}H478`), K.group(K.clabel(gx, mid(1), ['Routing and', 'checkpoints'])),
      K.flow(`M320 ${mid(2)}H${gx - 52}`, { arrow: false }), K.flow(`M${gx + 52} ${mid(2)}H478`),
      K.group(K.clabel(gx, mid(2) - 30, ['Audiences,', 'next best action'])),
      // The consent check runs in your consent system: a system node on the audience flow, not a release gate.
      K.system(gx - 52, mid(2) - 22, 98, 44, 'Consent', [], { tile: 0 }),
      K.flow(`M480 ${mid(3)}H${gx + 36}V${mid(2) + 30}`),
      K.group(K.text(gx + 28, mid(2) + 52, ['Checked', 'before', 'audience', 'build'], 'k-s k-s--ink', { anchor: 'end', lh: 17.5 })),
      K.flow(`M320 ${mid(4)}H478`), K.group(K.clabel(gx, mid(4), 'Submissions')),
      K.flow(`M322 ${mid(5)}H478`, { both: true }), K.group(K.clabel(gx, mid(5), ['Connected', 'HCP view'])),
      K.flow(`M940 ${mid(0)}H782`), K.group(K.clabel(860, mid(0), ['Registration,', 'attendance'])),
      K.flow(`M780 ${mid(1)}H938`), K.group(K.clabel(860, mid(1), 'Sends')),
      K.flow(`M780 ${mid(2)}H938`), K.group(K.clabel(860, mid(2), 'Placements')),
      K.flow(`M1090 ${Y[2] + bh}V${mid(5)}H782`),
      K.group(K.text(1106, Y[3] + 26, ['Engagement data', 'from channels', 'and events'], 'k-s k-s--ink', { lh: 16 })),
    );
    return out.join('');
  });
  const mobile = ksvg(340, 1306, (K) => {
    const out = []; let y = 0;
    const zoneOf = (kind, label, nodes, draw) => {
      const top = y; let yy = top + 46; const parts = [];
      nodes.forEach((nd) => { const h = draw.h(nd); parts.push(draw.f(16, yy, 302, h, nd)); yy += h + 12; });
      out.push(K.zone(0, top, 340, yy - top + 4, { kind, label, ly: 30, sw: 1.5 }), ...parts);
      y = yy + 4;
    };
    const sys = { h: (nd) => (Array.isArray(nd[1]) || (Array.isArray(nd[2]) && nd[2].length > 1) ? 70 : 58), f: (x, yy, w, h, nd) => scNode(K, x, yy, w - 6, h, nd) };
    zoneOf('ind', 'Indegene', SC.ind.filter(Boolean), sys);
    // flows Indegene → client
    let t = y;
    out.push(K.flow(`M36 ${t + 4}V${t + 112}`), K.group(`<rect x="23" y="${t + 39}" width="26" height="26" rx="6" fill="${KC.blue}"/>` + K.icon('shield', 27, t + 43, 18, '#fff')),
      K.group(K.text(68, t + 26, ['Operates in · Routing and checkpoints', 'Audiences and next best action,', 'through your consent system', 'Submissions · Connected HCP view'], 'k-s k-s--ink', { lh: 18 })));
    y = t + 120;
    const cliNodes = SC.cli.filter(Boolean);
    const cliStart = y;
    zoneOf('client', 'Client-owned', cliNodes, { h: (nd) => (nd[1] === 'Marketing automation' ? 86 : 58), f: (x, yy, w, h, nd) => scNode(K, x, yy, w - 6, h, nd) });
    // the review system plate carries the MLR approval checkpoint
    { let yy = cliStart + 46; for (const nd of cliNodes) { const h = nd[1] === 'Marketing automation' ? 86 : 58; if (nd[1] === 'Client review system') out.push(K.check(286, yy + h / 2, 20, {})); yy += h + 12; } }
    t = y;
    out.push(K.flow(`M30 ${t + 4}V${t + 88}`), K.flow(`M48 ${t + 88}V${t + 6}`),
      K.group(K.text(68, t + 24, ['Sends · Placements', 'Registration, attendance and', 'engagement data back to your', 'CRM and data warehouse'], 'k-s k-s--ink', { lh: 17 })));
    y = t + 98;
    const tpStart = y; let yy = tpStart + 46; const tps = [];
    SC.tp.forEach(([ic, tt, s]) => { const h = Array.isArray(s) ? 72 : 58; tps.push(K.channel(16, yy, 308, h, ic, tt, { sub: s })); yy += h + 12; });
    out.push(K.zone(0, tpStart, 340, yy - tpStart + 4, { kind: 'tp', label: 'Channels and event platforms', ly: 30, sw: 1.5 }), ...tps);
    return out.join('');
  });
  return kfigure({
    title: 'System context: who owns what',
    scope: 'We work in your systems. Vendor names are examples of platforms we work with; your stack may differ. Consent and data residency follow your policies.',
    desktop, mobile, cls: 'k-fig--sc',
    textEq: html`<p class="bp-phase">Client-owned</p>${steps([['CRM', 'For example Salesforce.'], ['Marketing automation', 'For example Salesforce or Adobe. Sends through messaging and places media.'], ['Consent and preferences', 'Checked before every audience build.'], ['Client review system', 'MLR approval.'], ['Data warehouse or CDP', 'Including licensed Rx data; receives engagement data.']])}
      <p class="bp-phase">Indegene</p>${steps([['Practice team', 'Operates in your systems.'], ['Agentforce workflows', 'Routing and checkpoints.'], ['Indegene Cortex', 'Audiences and next best action.'], ['Review packs and tracking', 'Submissions to your review system, tracked in Jira.'], ['NEXT Commercial Data Warehouse', 'A connected HCP view, with your data warehouse.']])}
      <p class="bp-phase">Channels and event platforms</p>${steps([['Event platforms', 'Cvent, Zoom, Microsoft Teams, ON24 and SpotMe: registration and attendance into CRM.'], ['Messaging', 'Infobip.'], ['Media and HCP portals', 'Programmatic, EHR, search, social.']])}`,
  });
}

// ---- D-07 measurement: three instruments, each drawn as the chart it is -------------------
// Illustrative: no numbers on any axis; the shapes are not results.
const card = (K, x, y, w, h) => K.group(K.card(x, y, w, h));
const axisCol = '#A3AEC2';
function mTest(K, ox, oy, pw, stage) {
  const L = ox + 24, R = ox + pw - 24, cw = R - L - 16;
  const X = (f) => L + 16 + f * cw, top = oy + 104, bot = oy + 290;
  const yv = (f) => bot - f * (bot - top);
  const launch = X(0.33);
  const ctl = `M${X(0)} ${yv(0.3)}C${X(0.15)} ${yv(0.33)} ${X(0.3)} ${yv(0.28)} ${launch} ${yv(0.31)}S${X(0.75)} ${yv(0.34)} ${X(1)} ${yv(0.35)}`;
  const tst = `M${X(0)} ${yv(0.3)}C${X(0.15)} ${yv(0.33)} ${X(0.3)} ${yv(0.28)} ${launch} ${yv(0.31)}S${X(0.7)} ${yv(0.72)} ${X(1)} ${yv(0.8)}`;
  return [
    card(K, ox, oy, pw, 410),
    K.group(K.text(L, oy + 44, 'Test versus control', 'k-t k-t--lg') + K.text(L, oy + 66, 'Experiment', 'k-s') + K.badge(R, oy + 26, 'Illustrative', { anchor: 'end' })),
    K.group(`<rect x="${L + 1}" y="${top}" width="${launch - L - 1}" height="${bot - top}" fill="#F1F6FD"/>`
      + K.text((L + launch) / 2, top + 22, 'Matched', 'k-s', { anchor: 'middle' })
      + `<path d="M${L} ${top - 6}V${bot}H${R}" fill="none" stroke="${axisCol}" stroke-width="1.5"/>`
      + `<path d="M${launch} ${top - 10}V${bot}" stroke="${KC.slate}" stroke-width="1.25" stroke-dasharray="4 4"/>`
      + K.text(launch + 6, top - 14, 'Launch', 'k-n k-n--ink') + K.text(L, top - 14, 'Rx or revenue', 'k-ax') + K.text(R, bot + 18, 'Time', 'k-ax', { anchor: 'end' })),
    K.group(`<path d="${ctl}" fill="none" stroke="${KC.slate}" stroke-width="2" stroke-dasharray="6 5"/>`),
    K.active(tst, KC.flow),
    K.group(`<path d="M${X(1) + 8} ${yv(0.8)}H${X(1) + 14}V${yv(0.35)}H${X(1) + 8}" fill="none" stroke="${KC.ink}" stroke-width="1.5"/>`
      + K.text(X(0.86), yv(0.6) + 2, 'Lift', 'k-t', { anchor: 'middle' })),
    K.group(`<path d="M${L} ${bot + 42}H${L + 26}" stroke="${KC.flow}" stroke-width="3"/>` + K.text(L + 34, bot + 47, 'Test (exposed)', 'k-c k-c--sm')
      + `<path d="M${L + 150} ${bot + 42}H${L + 176}" stroke="${KC.slate}" stroke-width="2" stroke-dasharray="6 5"/>` + K.text(L + 184, bot + 47, 'Control (holdout)', 'k-c k-c--sm')),
    K.group(K.text(L, pw > 360 ? oy + 370 : oy + 360, pw > 360 ? ['Incremental Rx or revenue is the difference', `between test and control at stage ${stage}.`] : ['Incremental Rx or revenue is the', `difference between test and control`, `at stage ${stage}.`], 'k-s k-s--ink')),
  ].join('');
}
function mDre(K, ox, oy, pw, narrow) {
  const L = ox + (narrow ? 16 : 24);
  const chans = [['email', 'Email'], ['events', 'Webinar'], ['web', 'Microsite visit'], ['display', 'Portal visit']];
  const out = [card(K, ox, oy, pw, 410), K.group(K.text(L, oy + 44, 'Digital Rep Equivalence', 'k-t k-t--lg') + K.text(L, oy + 66, 'Modeled', 'k-s'))];
  if (!narrow) {
    chans.forEach(([ic, t], i) => out.push(K.channel(L, oy + 96 + i * 54, 170, 44, ic, t, { tile: 30 })));
    out.push(K.merge(L + 170, chans.map((_, i) => oy + 118 + i * 54), L + 188, oy + 199, L + 202));
    out.push(K.system(L + 204, oy + 164, 152, 70, 'DRE model', [], { icon: 'analytics' }));
    out.push(K.flow(`M${L + 277} ${oy + 240}V${oy + 266}`));
    out.push(K.output(L + 204, oy + 270, 152, 56, 'Rep-call units', [], { mark: false }));
    out.push(K.group(K.text(L, oy + 370, ['Each digital touch is valued in rep-call', 'terms, so field and digital share a unit.'], 'k-s k-s--ink')));
  } else {
    const cw = (pw - 32 - 12) / 2;
    chans.forEach(([ic, t], i) => out.push(K.channel(L + (i % 2) * (cw + 12), oy + 92 + Math.floor(i / 2) * 52, cw, 42, ic, t, { tile: 28 })));
    out.push(K.flow(`M${ox + pw / 2} ${oy + 190}V${oy + 214}`));
    out.push(K.system(L, oy + 218, 150, 64, 'DRE model', [], { icon: 'analytics' }));
    out.push(K.flow(`M${L + 156} ${oy + 250}H${L + 176}`));
    out.push(K.output(L + 178, oy + 222, pw - 32 - 178, 56, ['Rep-call', 'units'], [], { mark: false }));
    out.push(K.group(K.text(L, oy + 330, ['Each digital touch is valued in', 'rep-call terms, so field and digital', 'share a unit.'], 'k-s k-s--ink')));
  }
  return out.join('');
}
function mChannel(K, ox, oy, pw) {
  const L = ox + 24, R = ox + pw - 24;
  const segs = [['Field', 56], ['Email', 44], ['Media', 36], ['Web', 30], ['Events', 32]];
  const bx = L + 66, bwMax = R - bx;
  const out = [card(K, ox, oy, pw, 410), K.group(K.text(L, oy + 44, 'Channel effectiveness', 'k-t k-t--lg') + K.text(L, oy + 66, 'Modeled contribution', 'k-s') + K.badge(R, pw < 360 ? oy + 48 : oy + 26, 'Illustrative', { anchor: 'end' }))];
  out.push(K.group(segs.map(([t, v], i) => {
    const y = oy + 96 + i * 34;
    return K.text(L, y + 15, t, 'k-c k-c--sm') + `<rect x="${bx}" y="${y}" width="${bwMax}" height="20" rx="4" fill="#EEF2F8"/><rect x="${bx}" y="${y}" width="${Math.round(bwMax * v / 60)}" height="20" rx="4" fill="${KC.flow}"/>`;
  }).join('') + `<path d="M${bx} ${oy + 270}H${R}" stroke="${axisCol}" stroke-width="1.5"/>` + K.text(R, oy + 288, 'Share of incremental sales', 'k-ax', { anchor: 'end' })));
  out.push(K.flow(`M${L + 40} ${oy + 270}V${oy + 314}`));
  out.push(K.step(L, oy + 318, R - L, 46, 'Scenario analysis', [], { phase: 'run', icon: 'tune' }));
  out.push(K.group(K.text(L, oy + 392, 'Segment sizes are illustrative, not results.', 'k-s k-s--ink')));
  return out.join('');
}
export function measurement(c) {
  const stage = pad(c.stageMap.measure.n);
  const desktop = ksvg(1260, 420, (K) => mTest(K, 0, 4, 400, stage) + mDre(K, 430, 4, 400, false) + mChannel(K, 860, 4, 400));
  const mobile = ksvg(340, 1290, (K) => mTest(K, 0, 4, 340, stage) + mDre(K, 0, 440, 340, true) + mChannel(K, 0, 876, 340));
  return kfigure({
    title: 'Three ways we measure',
    scope: 'Different instruments, kept separate: an experiment, a valuation model and a contribution model. Program results are reported in each case study with its method.',
    desktop, mobile,
    textEq: steps([
      ['Test versus control (experiment)', 'Groups are matched before launch. Lift is the difference between test and control, measured per program.'],
      ['Digital Rep Equivalence (modeled)', 'Values each digital touch in rep-call terms, so field and digital share a planning unit.'],
      ['Channel effectiveness (modeled)', 'Each channel’s modeled contribution to incremental sales, with scenario analysis.'],
    ]),
  });
}

// ---- D-12 response sequencing and field coordination (Omnichannel Activation) ---------------
export function fieldHandoff(c) {
  const n = (id) => pad(c.stageMap[id].n);
  const ins = [['email', 'Email engagement'], ['web', 'Web or portal visit'], ['events', 'Event attendance']];
  const desktop = ksvg(1260, 500, (K) => [
    K.zone(476, 40, 784, 168, { kind: 'build', label: 'Digital' }),
    K.zone(476, 222, 784, 168, { kind: 'team', label: 'Your field team' }),
    K.group(K.text(640, 250, 'Field coverage stays with your team', 'k-s')),
    ...ins.map(([ic, t], i) => K.channel(0, 112 + i * 76, 200, 58, ic, t)),
    K.merge(200, [141, 217, 293], 224, 217, 248),
    K.step(250, 171, 190, 92, 'Response read', ['Against rules your', 'brand approved'], { phase: 'build' }),
    K.flow('M440 217H462', { arrow: false }),
    K.branch(462, 217, [130, 306], 498),
    K.step(500, 92, 220, 76, 'Next digital touch', ['Sequence changes,', 'within guardrails'], { phase: 'build' }),
    K.flow('M720 130H1004'), K.group(K.clabel(862, 130, 'Next response')),
    K.step(1006, 92, 234, 76, 'Response feeds the plan', `Stage ${n('measure')} · Measure & optimize`, { phase: 'run' }),
    K.step(500, 268, 180, 76, ['Alert to your', 'field team'], 'CRM suggestion or alert', { phase: 'run' }),
    K.flow('M680 306H701'),
    K.check(730, 306, 40, { label: 'Rep decides' }),
    K.flow('M759 306H778'),
    K.team(780, 268, 196, 76, ['Rep-triggered', 'email or call'], [], { icon: 'person' }),
    K.flow('M976 306H1004'),
    K.system(1006, 268, 228, 76, 'Logged in your CRM', ['Field and digital share', 'one history'], { icon: 'crm' }),
    K.flow('M1123 268V172'),
    K.flow('M345 263V455H498', { color: KC.slate }),
    K.group(K.text(360, 418, ['Any channel can', 'receive one.'], 'k-s k-s--ink')),
    K.exit(500, 420, 560, 70, 'Medical request, adverse event or product complaint', 'To your medical team or pharmacovigilance process, per your SOP'),
  ].join(''));
  const mobile = ksvg(340, 1080, (K) => [
    ...ins.map(([ic, t], i) => K.channel(20, i * 56, 300, 48, ic, t)),
    K.merge(320, [24, 80, 136], 332, 215, 322),
    K.step(20, 180, 300, 70, 'Response read', 'Against rules your brand approved', { phase: 'build' }),
    K.flow('M170 250V286'),
    K.zone(20, 290, 300, 120, { kind: 'build', label: 'Digital', ly: 26 }),
    K.step(36, 330, 268, 62, 'Next digital touch', 'Sequence changes, within guardrails', { phase: 'build' }),
    K.group(K.text(318, 860, 'Next response', 'k-s k-s--ink', { anchor: 'end' })),
    K.zone(20, 434, 300, 400, { kind: 'team', label: 'Your field team', ly: 26 }),
    K.group(K.text(36, 478, 'Field coverage stays with your team', 'k-s')),
    K.step(36, 490, 268, 62, 'Alert to your field team', 'CRM suggestion or alert', { phase: 'run' }),
    K.flow('M76 552V577'),
    K.check(76, 606, 40, { pos: 'right', label: 'Rep decides' }),
    K.flow('M76 635V656'),
    K.team(36, 660, 268, 62, ['Rep-triggered', 'email or call'], [], { icon: 'person' }),
    K.flow('M76 722V742'),
    K.system(36, 746, 262, 70, 'Logged in your CRM', ['Field and digital share', 'one history'], { icon: 'crm' }),
    K.flow('M170 822V866'),
    K.flow('M304 361H332V905H322'),
    K.group(`<path d="M312 353V369" stroke="#fff" stroke-width="7"/><path d="M312 252V470H290V486" fill="none" stroke="${KC.flow}" stroke-width="2" stroke-linejoin="round" marker-end="${K.arrow}"/>`),
    K.step(20, 870, 300, 70, 'Response feeds the plan', `Stage ${n('measure')} · Measure & optimize`, { phase: 'run' }),
    K.flow('M20 230H8V1028H18', { color: KC.slate }),
    K.group(K.text(20, 966, 'Any channel can receive one.', 'k-s k-s--ink')),
    K.exit(20, 980, 300, 96, ['Medical request, adverse', 'event or product complaint'], ['To your medical team or', 'pharmacovigilance process,', 'per your SOP']),
  ].join(''));
  return kfigure({
    title: 'Each response decides the next touch',
    scope: `Runs at stages ${n('deploy')} and ${n('field')}. Your field team decides what to do with each alert. Medical requests and safety reports leave the commercial flow from any channel.`,
    desktop, mobile,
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

// ---- D-13 media planning and operations: plan, buy, traffic, optimize ----------------------
const MEDIA_CH = [['display', 'Programmatic'], ['ehr', 'EHR'], ['search', 'Search'], ['social', 'Social'], ['web', 'Endemic HCP']];
function pacing(K, x, y, w, h) {
  const X = (f) => x + f * w, Y = (f) => y + h - f * h;
  const actual = `M${X(0)} ${Y(0.02)}C${X(0.15)} ${Y(0.2)} ${X(0.25)} ${Y(0.08)} ${X(0.4)} ${Y(0.42)}S${X(0.6)} ${Y(0.5)} ${X(0.72)} ${Y(0.66)}S${X(0.9)} ${Y(0.8)} ${X(1)} ${Y(0.92)}`;
  return K.group(`<path d="M${x} ${y - 4}V${y + h}H${x + w}" fill="none" stroke="${axisCol}" stroke-width="1.5"/>`
    + `<path d="M${X(0)} ${Y(0)}L${X(1)} ${Y(0.95)}" stroke="${KC.slate}" stroke-width="1.75" stroke-dasharray="6 5"/>`
    + `<path d="${actual}" fill="none" stroke="${KC.flow}" stroke-width="3"/>`
    + K.text(x + 6, y + 8, 'Spend', 'k-ax') + K.text(x + w, y + h + 17, 'Flight', 'k-ax', { anchor: 'end' }));
}
export function mediaFlow(c, steps4) {
  const st = (id) => c.stageMap[id];
  const lbl = (id) => `Stage ${pad(st(id).n)} · ${st(id).short || st(id).name}`;
  const subs = [['Audiences, channels,', 'budget and flighting'], ['Inventory bought across', 'HCP media platforms'], ['Approved creative', 'trafficked, tagged, checked'], ['Pacing, bids and budgets', 'adjusted in flight']];
  const subsM = [['Audiences, channels, budget', 'and flighting'], ['Inventory bought across', 'HCP media platforms'], ['Approved creative trafficked,', 'tagged and checked'], ['Pacing, bids and budgets', 'adjusted while campaigns run']];
  const ph = ['plan', 'build', 'build', 'run'], ic = ['calendar', 'tag', 'qa', 'tune'];
  const desktop = ksvg(1260, 410, (K) => {
    const xs = [0, 300, 710, 1010], bw = 250;
    const span = (x1, x2, t, p) => K.group(`<path d="M${x1} 46H${x2}M${x1} 40V52M${x2} 40V52" stroke="${KC.phase[p]}" stroke-width="2" fill="none"/>` + K.kk((x1 + x2) / 2, 32, t, { anchor: 'middle' }));
    return [
      span(0, 250, lbl('journey'), 'plan'), span(300, 960, lbl('build'), 'build'), span(1010, 1260, lbl('deploy'), 'run'),
      ...steps4.map((s, i) => K.step(xs[i], 70, bw, 100, s.title, subs[i], { n: pad(i + 1), phase: ph[i], icon: ic[i] })),
      K.flow('M250 120H298'), K.flow('M550 120H599'),
      K.check(630, 120, 44, { label: 'Creative approved', sub: ['in your review', 'system'], ty: 174 }),
      K.flow('M661 120H708'), K.flow('M960 120H1008'),
      // Plan: flighting (illustrative)
      K.group(K.text(40, 214, 'Flighting', 'k-n k-n--ink')
        + [[0.0, 0.55], [0.2, 0.75], [0.45, 0.55], [0.1, 0.3]].map(([s, l], i) => `<rect x="${40 + s * 200}" y="${226 + i * 22}" width="${l * 200}" height="12" rx="3" fill="${i % 2 ? '#7FB0E0' : '#003EA1'}" fill-opacity="${i % 2 ? 1 : 0.85}"/>`).join('')
        + `<path d="M40 322H250" stroke="${axisCol}" stroke-width="1.5"/>` + K.text(250, 340, 'Time', 'k-ax', { anchor: 'end' })),
      // Buy: where inventory is bought
      K.flow('M425 170V196', { arrow: false }),
      ...MEDIA_CH.map(([i2, t], i) => K.chip(i % 2 ? 438 : 300, 200 + Math.floor(i / 2) * 42, 132, i2, t)),
      // Traffic: checks
      K.group(['Trafficked', 'Tagged', 'Checked before launch'].map((t, i) => K.icon('qa', 722, 202 + i * 34, 20, KC.flow) + K.text(750, 217 + i * 34, t, 'k-c k-c--sm')).join('')),
      // Optimize: pacing against budget (illustrative)
      K.group(K.text(1040, 214, 'Pacing against budget', 'k-n k-n--ink')),
      pacing(K, 1048, 232, 206, 86),
      K.group(K.badge(1040, 346, 'Illustrative') + K.badge(40, 346, 'Illustrative')),
      K.ret('M1022 170V378H20V174'),
      K.group(K.text(520, 400, 'Response data feeds pacing and the next plan', 'k-s k-s--ink', { anchor: 'middle' })),
    ].join('');
  });
  const mobile = ksvg(340, 906, (K) => [
    K.group(K.kk(40, 14, lbl('journey'))),
    K.step(20, 24, 300, 92, steps4[0].title, subsM[0], { n: '01', phase: 'plan', icon: ic[0] }),
    K.flow('M170 116V148'), K.group(K.kk(184, 140, lbl('build'))),
    K.step(20, 152, 300, 92, steps4[1].title, subsM[1], { n: '02', phase: 'build', icon: ic[1] }),
    ...MEDIA_CH.map(([i2, t], i) => K.chip(i % 2 ? 184 : 20, 256 + Math.floor(i / 2) * 42, 136, i2, t)),
    K.flow('M170 244V393'),
    K.check(170, 424, 44, { pos: 'right', label: ['Creative', 'approved'], sub: ['in your review', 'system'] }),
    K.flow('M170 453V484'),
    K.step(20, 488, 300, 92, steps4[2].title, subsM[2], { n: '03', phase: 'build', icon: ic[2] }),
    K.flow('M170 580V618'), K.group(K.kk(184, 606, lbl('deploy'))),
    K.step(20, 622, 300, 92, steps4[3].title, subsM[3], { n: '04', phase: 'run', icon: ic[3] }),
    K.group(K.text(40, 752, 'Pacing against budget', 'k-n k-n--ink') + K.badge(320, 734, 'Illustrative', { anchor: 'end' })),
    pacing(K, 48, 772, 266, 70),
    K.ret('M20 668H8V70H18'),
    K.group(K.text(20, 896, ['Response data feeds pacing and the next plan'], 'k-s k-s--ink')),
  ].join(''));
  return kfigure({
    title: 'Media planning and operations',
    scope: 'One team plans, buys, traffics and optimizes, in full or alongside your media agency. Creative runs only after approval in your review system. Flighting and pacing shapes are illustrative.',
    desktop, mobile,
    textEq: steps(steps4.map((s) => [s.title, s.text])),
  });
}

// ---- D-09 AI layers over the lifecycle, with human checkpoints (AI & Cortex) ---------------
const HC = { journey: 'Brand approves', content: 'Approved before use', build: 'Release approval', field: 'Rep decides', measure: 'Report reviewed' };
const layerSub = (l) => l.short || (l.name.split(':')[1] || '').trim();
export function aiLayers(c) {
  const st = c.lifecycle.stages;
  const layers = c.ai.layers;
  const desktop = ksvg(1260, 560, (K) => {
    const lx = 190, gap = 6, w = (1260 - lx - (st.length - 1) * gap) / st.length;
    const x = (s) => lx + (s.n - 1) * (w + gap), cx = (s) => x(s) + w / 2;
    const LY = Object.fromEntries(layers.map((l, i) => [l.id, 130 + i * 82])), BH = 62;
    const out = [];
    // stage cards
    for (const s of st) {
      if (s.ai) out.push(K.step(x(s), 20, w, 72, s.short || s.name, [], { n: pad(s.n), phase: PH[s.capability] }));
      else out.push(K.group(`<rect x="${x(s)}" y="20" width="${w}" height="72" rx="10" fill="#F8F8F8" stroke="${KC.team}" stroke-dasharray="5 4"/>` + K.text(x(s) + 14, 42, pad(s.n), 'k-n') + K.text(x(s) + 14, 62, s.short || s.name, 'k-t') + K.text(x(s) + 14, 80, 'People-led', 'k-s')));
    }
    // ties (drawn under the bands, so a tie breaks where it passes another layer)
    out.push(K.group(st.filter((s) => s.layer).map((s) => `<path d="M${cx(s)} 92V${LY[s.layer] + 10}" stroke="${KC.flow}" stroke-width="1.5"/>`).join('')));
    // layer bands
    for (const l of layers) {
      const y = LY[l.id];
      const lit = new Set(st.filter((s) => s.layer === l.id).map((s) => s.n));
      out.push(K.group(`<rect x="${lx - 8}" y="${y}" width="${1260 - lx + 8}" height="${BH}" rx="12" fill="#EFFAFD" stroke="#7FCDE3" stroke-width="1.25"/>`
        + K.icon('spark', 0, y + 4, 20, KC.flow) + K.text(26, y + 20, l.name.split(':')[0], 'k-t')
        + K.text(0, y + 40, wrap(layerSub(l), 22), 'k-s', { lh: 15.5 })
        + st.filter((s) => !lit.has(s.n) && !(l.id === "create" && s.n <= 3) && !(l.id === "orchestrate" && s.n >= 7)).map((s) => `<circle cx="${cx(s)}" cy="${y + BH / 2}" r="3" fill="#9ED8EA"/>`).join('')));
      for (const s of st.filter((s2) => s2.layer === l.id)) {
        const t = s.aiShort.includes(' · ') ? s.aiShort.split(' · ') : wrap(s.aiShort, 13);
        out.push(K.group(K.shade(x(s) + 6, y + 9, w - 12, 44, 8) + `<rect x="${x(s) + 6}" y="${y + 9}" width="${w - 12}" height="44" rx="8" fill="${KC.flow}"/>` + K.text(cx(s), y + 31 + 5 - (t.length - 1) * 8.25, t, 'k-ai', { anchor: 'middle', lh: 16.5 })));
      }
    }
    // checkpoints inside layers
    const create = layers.find((l) => l.id === 'create') || layers[1], orch = layers.find((l) => l.id === 'orchestrate') || layers[2];
    out.push(K.check(lx + 24, LY[create.id] + BH / 2, 24, { pos: 'right', label: 'Approved sources only', small: true }));
    const free = st.filter((s) => s.n >= 7)[0];
    out.push(K.check(x(free) + 24, LY[orch.id] + BH / 2, 24, { pos: 'right', label: 'Exceptions escalate to a named role', small: true }));
    // people approve rail
    const ry = 400;
    out.push(K.group(K.text(0, ry - 4, 'People approve', 'k-cp') + K.text(0, ry + 14, 'Human checkpoints', 'k-s')
      + `<path d="M${lx} ${ry}H1260" stroke="${KC.mag}" stroke-opacity=".35" stroke-width="2"/>`));
    const build = c.stageMap.build, deploy = c.stageMap.deploy;
    out.push(K.flow(`M${cx(build) + 26} ${ry}H${cx(deploy)}V${490}`));
    for (const s of st.filter((s2) => HC[s2.id])) out.push(K.check(cx(s), ry, 36, { label: wrap(HC[s.id], 11) }));
    out.push(K.output(x(deploy), 494, w * 2 + gap, 52, 'HCP and patient channels', [], { mark: false, center: true }));
    out.push(K.group(K.text(lx, 524, 'Nothing reaches an HCP or patient without MLR approval and release approval.', 'k-s k-s--ink')));
    return out.join('');
  });
  const mobile = ksvg(340, 1086, (K) => {
    const out = []; let y = 0;
    for (const s of st) {
      const hc = HC[s.id], h = 56;
      if (s.ai) out.push(K.step(0, y, 128, h, s.short || s.name, [], { n: pad(s.n), phase: PH[s.capability] }));
      else out.push(K.group(`<rect x="0" y="${y}" width="128" height="${h}" rx="10" fill="#F8F8F8" stroke="${KC.team}" stroke-dasharray="5 4"/>` + K.text(14, y + 22, pad(s.n), 'k-n') + K.text(14, y + 42, s.short || s.name, 'k-t')));
      if (s.layer) {
        const l = layers.find((l2) => l2.id === s.layer);
        out.push(K.group(`<path d="M128 ${y + h / 2}H140" stroke="${KC.flow}" stroke-width="2"/>` + K.shade(140, y, 200, h) + `<rect x="140" y="${y}" width="200" height="${h}" rx="10" fill="${KC.flow}"/>`
          + K.text(154, y + 22, l.name.split(':')[0].toUpperCase(), 'k-n k-n--on') + K.text(154, y + 42, s.aiShort, 'k-ai')));
      } else out.push(K.group(`<rect x="140" y="${y}" width="200" height="${h}" rx="10" fill="#fff" stroke="${KC.team}" stroke-dasharray="5 4"/>` + K.text(154, y + 33, 'People-led, no AI layer', 'k-s k-s--ink')));
      y += h + 8;
      if (hc) { out.push(K.check(158, y + 18, 22, { pos: 'right', label: hc, small: true })); y += 44; }
      y += 6;
    }
    y += 8;
    out.push(K.group(`<path d="M0 ${y}H340" stroke="${KC.line}"/>`));
    y += 30;
    out.push(K.check(18, y, 22, { pos: 'right', label: 'Approved sources only', sub: 'GenAI works from approved material', small: true }));
    y += 52;
    out.push(K.check(18, y, 22, { pos: 'right', label: 'Exceptions escalate to a named role', small: true }));
    y += 36;
    out.push(K.output(0, y, 340, 52, 'HCP and patient channels', [], { mark: false, icon: 'audience' }));
    y += 76;
    out.push(K.group(K.text(0, y, ['Nothing reaches an HCP or patient without', 'MLR approval and release approval.'], 'k-s k-s--ink')));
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
const EV_IC = { plan: ['audience', 'calendar', 'approval', 'display'], run: ['events', 'sms', 'analytics', 'bell'], measure: ['email', 'person', 'analytics', 'route'] };
const EV_TINT = { plan: 'plan', run: 'build', measure: 'run' };
function evItems(K, p, x, y, w, rowH, maxCh, fieldN) {
  return p.items.map((t, k) => {
    const yy = y + k * rowH;
    const review = /review/i.test(t), field = /field team/i.test(t);
    const ls = wrap(t, maxCh);
    const sub = review ? 'Approved before the event' : field ? `Stage ${fieldN} · Field` : '';
    const all = ls.length * 17 + (sub ? 16 : 0);
    const ty = yy + 15 - all / 2 + 12;
    const mark = review
      ? K.check(x + 15, yy + 15, 24, {})
      : `<rect x="${x}" y="${yy}" width="30" height="30" rx="7" fill="${field ? '#F1F1F3' : KC.flowTile}"/>` + K.icon((EV_IC[p.id] || [])[k] || 'doc', x + 4, yy + 4, 22, field ? KC.slate : KC.flow);
    return K.group(mark + K.text(x + 42, ty, ls, 'k-c', { lh: 17 }) + (sub ? K.text(x + 42, ty + ls.length * 17, sub, review ? 'k-cp k-cp--sm' : 'k-s') : ''));
  }).join('');
}
const loopNode = (K, i, x, y, w, h, t) => {
  if (i === 0) return K.output(x, y, w, h, t, [], { icon: 'events', mark: false });
  if (/field/i.test(t)) return K.team(x, y, w, h, w > 260 ? t : wrap(t, 12), []);
  if (/next event/i.test(t)) return K.step(x, y, w, h, t, [], { phase: 'plan', icon: 'calendar' });
  return K.channel(x, y, w, h, /demand/i.test(t) ? 'play' : 'email', t);
};
export function eventOps(c) {
  const ev = c.eventops;
  const fieldN = pad(c.stageMap.field.n);
  const desktop = ksvg(1260, 560, (K) => {
    const sw = 400, g = 30, sx = (i) => i * (sw + g);
    const dayX = sx(1) + sw / 2;
    const out = [
      K.group(`<path d="M0 44H1252" stroke="${axisCol}" stroke-width="2" marker-end="${K.arrow}"/>` + K.text(0, 30, 'Time', 'k-ax')),
      K.group(`<circle cx="${dayX}" cy="46" r="20" fill="#0B1630" fill-opacity=".1"/><circle cx="${dayX}" cy="44" r="20" fill="${KC.midnight}"/>` + K.icon('events', dayX - 11, 33, 22, KC.cyan5) + K.kk(dayX + 30, 30, 'Event day')),
    ];
    ev.phases.forEach((p, i) => {
      out.push(K.zone(sx(i), 80, sw, 296, { kind: EV_TINT[p.id] || 'build', label: `${p.when} the event · ${p.name}` }));
      out.push(evItems(K, p, sx(i) + 20, 124, sw - 40, 62, 40, fieldN));
      if (i < ev.phases.length - 1) out.push(K.flow(`M${sx(i) + sw} 228H${sx(i + 1) - 2}`));
    });
    out.push(K.group(K.kk(0, 414, 'The follow-up loop')));
    ev.loop.forEach((t, i) => {
      const x = i * 260;
      out.push(loopNode(K, i, x, 428, 220, 60, t));
      if (i < ev.loop.length - 1) out.push(K.flow(`M${x + 220} 458H${x + 258}`));
    });
    out.push(K.ret(`M${4 * 260 + 110} 488V522H110V492`));
    out.push(K.group(K.text(630, 548, 'Each event feeds the next', 'k-s k-s--ink', { anchor: 'middle' })));
    return out.join('');
  });
  const mobile = ksvg(340, 1250, (K) => {
    const out = []; const zh = 266; const zy = (i) => i * (zh + 20);
    out.push(K.group(`<path d="M12 0V${zy(3) - 24}" stroke="${axisCol}" stroke-width="2" marker-end="${K.arrow}"/>`));
    ev.phases.forEach((p, i) => {
      out.push(K.zone(28, zy(i), 312, zh, { kind: EV_TINT[p.id] || 'build', label: `${p.when} the event · ${p.name}`, pad: 16 }));
      out.push(evItems(K, p, 42, zy(i) + 50, 284, 54, 33, fieldN));
    });
    out.push(K.group(`<circle cx="12" cy="${zy(1) + 23}" r="12" fill="${KC.midnight}"/>` + K.icon('events', 4, zy(1) + 15, 16, KC.cyan5)));
    let y = zy(3) + 12;
    out.push(K.group(K.kk(28, y, 'The follow-up loop')));
    y += 14;
    const y0 = y;
    ev.loop.forEach((t, i) => {
      out.push(loopNode(K, i, 28, y, 300, 52, t));
      if (i < ev.loop.length - 1) out.push(K.flow(`M178 ${y + 52}V${y + 64}`));
      y += 66;
    });
    out.push(K.ret(`M28 ${y - 66 + 26}H12V${y0 + 26}H26`));
    out.push(K.group(K.text(28, y + 14, 'Each event feeds the next', 'k-s k-s--ink')));
    return out.join('');
  });
  return kfigure({
    title: 'Event operations: before, during, after',
    scope: 'Webinars, virtual and hybrid events, congress support and speaker programs run inside the campaign. Speaker materials are reviewed and approved before the event. Engaged HCPs go to your field team.',
    desktop, mobile,
    textEq: html`${ev.phases.map((p) => html`<p class="bp-phase">${p.when} the event · ${p.name}</p><ul class="bp-list">${p.items.map((t) => html`<li><span class="bp-list__n" aria-hidden="true">·</span><span class="bp-list__t">${t}</span></li>`)}</ul>`)}
      <p class="bp-phase">The follow-up loop</p>${steps(ev.loop.map((t) => [t, '']))}`,
  });
}

// ---- Home "How it runs" (midnight band): every release, the same checks, people approve ----------
// A compact gates-and-approval strip for the dark band. Release lines (channels) merge into one build,
// pass the same three release gates, and reach HCPs and patients only after a person approves.
// Wired into pages-home.mjs by the integrator: `drawings.homeRun(c)` inside `.home-run__fig`.
const HR_LINES = [['email', 'Email'], ['web', 'Web and portals'], ['paid', 'Media'], ['events', 'Events']];
const HR_GATES = [['G1', 'Proof'], ['G2', ['Render', 'and QA']], ['G3', 'Consent']];
export function homeRun(c) {
  const bn = c?.stageMap?.build?.n;
  const desktop = ksvg(1260, 252, (K) => [
    K.group(K.kk(0, 22, 'Every release')),
    ...HR_LINES.map(([ic, t], i) => K.chip(0, 40 + i * 48, 168, ic, t)),
    K.merge(168, HR_LINES.map((_, i) => 57 + i * 48), 190, 129, 212),
    K.step(214, 83, 196, 92, 'Build', ['Indegene Cortex helps', 'draft and route'], { phase: 'build', icon: 'spark' }),
    K.zone(440, 30, 500, 210, { kind: 'gate', rx: 18, label: bn ? `Stage ${pad(bn)} · Same checks, every release` : 'Same checks, every release', pad: 22, ly: 30 }),
    K.active('M410 129H1000', K.grad('hr', 410, 0, 1000, 0)),
    K.at(6),
    ...HR_GATES.map(([code, label], i) => K.gate(516 + i * 112, 129, code, { r: 26, label })),
    K.check(860, 129, 46, { label: 'People approve', sub: 'Your teams decide', ty: 196 }),
    K.output(1002, 94, 258, 70, ['HCP and patient', 'channels'], [], { icon: 'audience', mark: false }),
  ].join(''), { dark: true });
  let mH = 0;
  const mobile = ksvg(340, 9999, (K) => {
    const out = [K.group(K.kk(0, 16, 'Every release'))];
    HR_LINES.forEach(([ic, t], i) => out.push(K.chip(i % 2 ? 174 : 0, 30 + Math.floor(i / 2) * 44, 166, ic, t)));
    out.push(K.flow('M170 118V140'));
    out.push(K.step(0, 144, 340, 70, 'Build', 'Indegene Cortex helps draft and route', { phase: 'build', icon: 'spark' }));
    const z = 240;
    out.push(K.zone(0, z, 340, 300, { kind: 'gate', vertical: true, label: 'Same checks, every release', pad: 18, ly: 28 }));
    out.unshift(K.active(`M40 214V${z + 330}`, K.grad('hrm', 0, z, 0, z + 300, [['0', '#00C0F3'], ['1', '#FF5CAA']])));
    HR_GATES.forEach(([code, label], i) => out.push(K.gate(40, z + 76 + i * 62, code, { r: 18, label: [].concat(label).join(' '), pos: 'right' })));
    out.push(K.check(40, z + 76 + 3 * 62, 34, { pos: 'right', label: 'People approve', sub: 'Your teams decide', small: true }));
    out.push(K.output(0, z + 332, 340, 60, 'HCP and patient channels', [], { icon: 'audience', mark: false }));
    mH = z + 396;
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
