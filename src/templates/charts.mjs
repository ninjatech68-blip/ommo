// Data visuals (style frame §06, docs/visual-review/03-proposal.md D). Two kinds, never mixed:
// - ILLUSTRATIVE charts explain an idea. They are labelled "Illustrative" and carry no numbers on any axis.
// - REAL-DATA charts use only figures present in the case content. Each figure is read out of the
//   case's own headline or result text at build time; if any pattern no longer matches (an editor
//   changed the wording or the figure), the chart is skipped instead of showing a stale number.
// Inline SVG and HTML only. Bars are drawn with SVG attributes (no inline style, strict CSP).
// Every chart has a text equivalent: role="img" plus an aria-label or title/desc, and a caption.
import { html, raw } from '../lib/html.mjs';
import { uid } from './components.mjs';

const r1 = (n) => Math.round(n * 10) / 10;
const WORDNUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const toNum = (s) => (WORDNUM[String(s).toLowerCase()] ?? parseFloat(String(s).replace(/,/g, '')));

// ---- primitives ------------------------------------------------------------
// rows: [{ label, value (number, same unit in one chart), display (text as in the content), tone }]
// tone: 'base' (before / baseline / input) or 'neg' (a decrease); default is the result colour.
export const barRows = (rows, { label, diverging = false, scale = null } = {}) => {
  const max = Math.max(...rows.map((r) => Math.abs(r.value)));
  const top = scale || max;
  const aria = `${label}: ${rows.map((r) => `${r.label}, ${r.display}`).join('; ')}.`;
  const bar = (r) => {
    if (!diverging) {
      const w = r1(Math.max(0.6, (Math.abs(r.value) / top) * 100));
      return raw(`<svg class="bars__track" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect class="bars__bg" width="100" height="10"/><rect class="bars__fill${r.tone ? ` bars__fill--${r.tone}` : ''}" width="${w}" height="10"/></svg>`);
    }
    const w = r1(Math.max(0.6, (Math.abs(r.value) / top) * 96));
    const x = r.value < 0 ? r1(100 - w) : 100;
    return raw(`<svg class="bars__track bars__track--div" viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect class="bars__bg" width="200" height="10"/><rect class="bars__fill${r.value < 0 ? ' bars__fill--neg' : ''}" x="${x}" width="${w}" height="10"/><path class="bars__zero" d="M100 0V10"/></svg>`);
  };
  return html`<div class="bars${diverging ? ' bars--div' : ''}" role="img" aria-label="${aria}">${rows.map((r) => html`
    <div class="bars__row"><p class="bars__lab" aria-hidden="true"><span>${r.label}</span><strong>${r.display}</strong></p>${bar(r)}</div>`)}
    ${diverging ? html`<p class="bars__axis" aria-hidden="true"><span>Decrease</span><span>Increase</span></p>` : ''}
  </div>`;
};

export const chartCard = ({ title, real = false, body, caption, cls = '', headingLevel = 3 }) => {
  const h = raw(`h${headingLevel}`);
  return html`<figure class="chart-card${cls ? ` ${cls}` : ''}">
    <div class="chart-card__head"><${h} class="chart-card__title">${title}</${h}><span class="chart-badge${real ? ' chart-badge--real' : ''}">${real ? 'Case data' : 'Illustrative'}</span></div>
    ${body}
    ${caption ? html`<figcaption>${caption}</figcaption>` : ''}
  </figure>`;
};

// ---- real-data case charts ---------------------------------------------------
// Each spec lists the rows and the pattern that finds each figure in the case text. `src` is
// 'h' (headline "value label" lines) or 'r' (result sentences). A capture group yields the number.
const CASE_CHARTS = {
  'cardiovascular-digital-first-transition': {
    title: 'Growth while field promotion was resized', src: 'h',
    rows: [
      { re: /^(\d+(?:\.\d+)?)% larger prescribing base/, label: 'Prescribing base', show: (v) => `+${v}%` },
      { re: /^(\d+(?:\.\d+)?)% TRx growth year on year/, label: 'TRx, year on year', show: (v) => `+${v}%` },
    ],
  },
  'urology-whitespace-primary-care': {
    title: 'Reach and engagement across targeted HCPs', src: 'r', scale: 100, axis: true,
    rows: [
      { re: /(\d+(?:\.\d+)?)% reach and \d+(?:\.\d+)?% engagement across targeted HCPs/, label: 'Reach across targeted HCPs', show: (v) => `${v}%` },
      { re: /\d+(?:\.\d+)?% reach and (\d+(?:\.\d+)?)% engagement across targeted HCPs/, label: 'Engagement across targeted HCPs', show: (v) => `${v}%` },
    ],
  },
  'multiple-sclerosis-launch-whitespace': {
    title: 'Sales and marketing cost as a share of revenue', src: 'h', scale: 100, axis: true,
    rows: [
      { re: /^(\d+(?:\.\d+)?)% → \d+(?:\.\d+)?% sales and marketing cost/, label: 'Before the program', show: (v) => `${v}%`, tone: 'base' },
      { re: /^\d+(?:\.\d+)?% → (\d+(?:\.\d+)?)% sales and marketing cost/, label: 'After the program', show: (v) => `${v}%` },
    ],
  },
  'pain-relief-portfolio-market-share': {
    title: 'Incremental sales by program year', src: 'r',
    rows: [
      { re: /\$(\d+(?:\.\d+)?) million incremental sales in year one/, label: 'Year one', show: (v) => `$${v}M`, tone: 'base' },
      { re: /year two delivered \$(\d+(?:\.\d+)?) million incremental sales/, label: 'Year two', show: (v) => `$${v}M` },
    ],
  },
  'restless-legs-syndrome-mature-brand': {
    title: 'Market share change by segment', src: 'r', diverging: true,
    rows: [
      { re: /Market share up (\d+)% in the whitespace segment/, label: 'Whitespace segment', show: (v) => `+${v}%` },
      { re: /and (\d+)% in the greyspace segment/, label: 'Greyspace segment', show: (v) => `+${v}%` },
      { re: /against a (\d+)% decrease among segments Indegene did not engage/, label: 'Segments not engaged', show: (v) => `−${v}%`, sign: -1 },
    ],
  },
  'eu-channel-mix-optimization': {
    title: 'Spend and sales across three brands', src: 'r', diverging: true,
    rows: [
      { re: /Marketing spend about (\d+)% lower/, label: 'Marketing spend', show: (v) => `about −${v}%`, sign: -1 },
      { re: /brand sales about (\d+)% higher/, label: 'Brand sales', show: (v) => `about +${v}%` },
    ],
  },
  'oncology-co-commercialized-launch': {
    title: 'Engagement and field adoption', src: 'r',
    rows: [
      { re: /Engagement index up (\d+(?:\.\d+)?)% on average/, label: 'Engagement index, average increase', show: (v) => `+${v}%` },
      { re: /next best action adoption in the field up (\d+(?:\.\d+)?)%/, label: 'Next best action adoption in the field', show: (v) => `+${v}%` },
    ],
  },
  'mid-year-vendor-transition': {
    title: 'Improvements reported after the transition', src: 'h',
    rows: [
      { re: /^(\d+(?:\.\d+)?)% improvement in lead intake quality/, label: 'Lead intake quality', show: (v) => `+${v}%` },
      { re: /^(\d+(?:\.\d+)?)% faster time to market/, label: 'Time to market (faster)', show: (v) => `${v}%` },
      { re: /^(\d+(?:\.\d+)?)% increase in MAP utilization/, label: 'MAP utilization', show: (v) => `+${v}%` },
    ],
  },
  'segment-led-hcp-journeys': {
    title: 'Email send-outs by wave', src: 'r',
    rows: [1, 2, 3, 4].map((n) => ({ re: new RegExp(`\\(${'([\\d,]+)(?: \\+ )?'.repeat(4)}\\)`), group: n, label: `Wave ${n}`, show: (v, s) => s })),
  },
  'integrated-hcp-event-framework': {
    title: 'Event campaign rates', src: 'r', scale: 100, axis: true,
    rows: [
      { re: /(\d+(?:\.\d+)?)% email open rate/, label: 'Email open rate', show: (v) => `${v}%` },
      { re: /(\d+(?:\.\d+)?)% click rate/, label: 'Click rate', show: (v) => `${v}%` },
      { re: /(\d+(?:\.\d+)?)% registration rate/, label: 'Registration rate', show: (v) => `${v}%` },
      { re: /(\d+(?:\.\d+)?)% attendance rate/, label: 'Attendance rate', show: (v) => `${v}%` },
    ],
  },
  'white-space-npp-mature-respiratory': {
    title: 'Investment and total return', src: 'r',
    rows: [
      { re: /total return of \$[\d.]+M from a \$(\d+(?:\.\d+)?)K investment/, label: 'Investment', show: (v) => `$${v}K`, unit: 0.001, tone: 'base' },
      { re: /total return of \$(\d+(?:\.\d+)?)M from a \$[\d.]+K investment/, label: 'Total return', show: (v) => `$${v}M` },
    ],
  },
};
// Cases left without a chart, and why (also in docs/visual-rollout/proof-log.md).
export const CASE_CHART_SKIPS = {
  'type-2-diabetes-nbrx-whitespace': 'Two figures in different units (revenue, writers); nothing comparable.',
  'pediatric-rare-disease-awareness': 'HCPs identified and HCPs engaged are not stated as one funnel; revenue and cost of sales are not comparable.',
  'metastatic-breast-cancer-reactivation': 'The control comparison is a single figure (20.6% above control); a chart would need an invented baseline.',
  'ppi-mature-brand-revitalization': 'Prescribers, targets and prescriptions are different units.',
  'campaign-operations-hub-european-markets': 'One figure only (25+ markets).',
  'launch-ready-marketing-operations': 'Delivery volumes of different things (projects, templates, blocks).',
  'npi-level-media-eye-care-launch': 'Data providers and HCP universe are not comparable.',
  'hcp-consents-paid-social': 'Impressions, clicks and consents differ by orders of magnitude; a to-scale funnel would hide the consents, and conversion rates are not stated.',
};

const textOf = (k, src) => (src === 'h' ? k.headline.map((m) => `${m.value} ${m.label}`) : k.results);

export const caseChartData = (k) => {
  const spec = CASE_CHARTS[k.slug];
  if (!spec) return null;
  const lines = textOf(k, spec.src);
  const rows = [];
  for (const row of spec.rows) {
    let m = null;
    for (const t of lines) { m = String(t).match(row.re); if (m) break; }
    if (!m) return null;                       // wording changed: skip rather than show a stale figure
    const raw1 = m[row.group || 1];
    const v = toNum(raw1);
    if (!Number.isFinite(v)) return null;
    rows.push({ label: row.label, value: v * (row.sign || 1) * (row.unit || 1), display: row.show(raw1, raw1), tone: row.tone });
  }
  return { ...spec, rows };
};

export const caseChart = (k, { headingLevel = 3, cls = '' } = {}) => {
  const d = caseChartData(k);
  if (!d) return '';
  return chartCard({
    title: d.title, real: true, headingLevel, cls,
    body: barRows(d.rows, { label: `Bar chart from the case study. ${d.title}`, diverging: d.diverging, scale: d.scale }),
    caption: html`From the case study. ${d.axis ? 'Bars on a 0 to 100% scale. ' : 'Bars drawn to scale from zero. '}Measurement: ${k.method}.`,
  });
};

// ---- results overview for /case-studies/ ----------------------------------------
// The incremental revenue and sales each program reports (usdIncremental, the same figures as the
// outcomes table). Bars to scale from zero; the caveat that methods differ travels with it.
export const resultsOverview = (c) => {
  const rows = c.cases.filter((k) => typeof k.usdIncremental === 'number').sort((a, b) => b.usdIncremental - a.usdIncremental);
  if (rows.length < 2) return '';
  const data = rows.map((k) => ({ label: k.cardTitle || k.title, value: k.usdIncremental, display: `$${k.usdIncremental}M`, slug: k.slug }));
  return chartCard({
    title: 'Incremental revenue and sales, by program', real: true, cls: 'chart-card--overview',
    body: barRows(data, { label: 'Bar chart of incremental revenue and sales reported by each program' }),
    caption: html`From the case studies: ${rows.length} programs that report incremental revenue or sales in US dollars, ${'$'}${c.totals.incrementalUsdM.toFixed(1)}M in total. Measurement methods differ by program, so the bars are not directly comparable. Periods and methods are in the table below.`,
  });
};

// ---- illustrative charts (no numbers on any axis) -----------------------------------
// Each draws a desktop and a phone version (chart--d / chart--m), as in the style frame.
const svgOpen = (id, cls, vb, title, desc) => raw(`<svg class="chart ${cls}" viewBox="${vb}" role="img" aria-labelledby="${id}-t ${id}-d"><title id="${id}-t">${title}</title><desc id="${id}-d">${desc}</desc>`);

const LC_DESC = 'Illustrative only, no data. Brand sales rise through launch and growth, plateau at maturity and fall after loss of exclusivity. A second line, starting late in maturity, shows a program bending the decline so sales fall more slowly. The axes carry no numbers.';
const lifecycleSvg = (id, m) => {
  // m: phone geometry. x0..x1 plot, phases at fractions.
  const W = m ? 340 : 720; const x0 = m ? 30 : 60; const x1 = m ? 246 : 600; const lab = m ? 258 : 612;
  const X = (f) => r1(x0 + (x1 - x0) * f);
  const curve = `M${X(0)} 292C${X(0.107)} 284 ${X(0.179)} 220 ${X(0.286)} 150C${X(0.357)} 104 ${X(0.464)} 92 ${X(0.571)} 94C${X(0.661)} 96 ${X(0.732)} 112 ${X(0.821)} 186C${X(0.893)} 236 ${X(0.946)} 254 ${X(1)} 262`;
  const prog = `M${X(0.625)} 104C${X(0.732)} 112 ${X(0.821)} 140 ${X(1)} 168`;
  const phases = [['Launch', 0, 0.197], ['Growth', 0.197, 0.447], ['Maturity', 0.447, 0.714], ['Loss of exclusivity', 0.714, 1]];
  const ph = phases.map(([t, a, b], i) => {
    const cx = X((a + b) / 2);
    const label = m && t === 'Loss of exclusivity' ? `<text x="${cx}" y="324" class="c-ax" text-anchor="middle">Loss of</text><text x="${cx}" y="340" class="c-ax" text-anchor="middle">exclusivity</text>` : `<text x="${cx}" y="324" class="c-ax" text-anchor="middle">${t}</text>`;
    return `${label}${i < 3 ? `<path d="M${X(b)} 40V300" stroke="#D5DCE8" stroke-dasharray="3 4"/>` : ''}`;
  }).join('');
  return `${svgOpen(id, m ? 'chart--m' : 'chart--d', `0 0 ${W} 372`, 'Illustrative brand lifecycle curve', LC_DESC)}
<defs><linearGradient id="${id}-g" gradientUnits="userSpaceOnUse" x1="${X(0.625)}" y1="0" x2="${X(1)}" y2="0"><stop offset="0" stop-color="#0077B0"/><stop offset="1" stop-color="#C5007C"/></linearGradient><linearGradient id="${id}-a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#00C0F3" stop-opacity=".16"/><stop offset="1" stop-color="#ED0677" stop-opacity=".18"/></linearGradient></defs>
<path d="${prog}L${X(1)} 300L${X(0.625)} 300Z" fill="url(#${id}-a)"/>
<path d="${curve}L${X(1)} 300L${X(0)} 300Z" fill="#fff"/>
${ph}
<path d="M${x0} 300H${x1}M${x0} 300V40" stroke="#7A87A1" stroke-width="1.25" fill="none"/>
<text class="c-ax" transform="translate(${x0 - 14} 170) rotate(-90)" text-anchor="middle">Brand sales</text><text x="${x1}" y="${m ? 366 : 350}" class="c-ax" text-anchor="end">Time</text>
<path d="${curve}" fill="none" stroke="#5D6A7E" stroke-width="2" stroke-dasharray="6 5"/>
<path d="${prog}" fill="none" stroke="url(#${id}-g)" stroke-width="3"/>
<rect x="${X(0.625) - 6}" y="98" width="12" height="12" fill="#fff" stroke="#007FA3" stroke-width="2.5"/>
<path d="M${X(0.625)} 90V64" stroke="#007FA3" stroke-width="1.25"/><text x="${X(0.625)}" y="56" class="c-lab" text-anchor="middle">Program starts</text>
<text x="${lab}" y="166" class="c-lab">With the</text><text x="${lab}" y="183" class="c-lab">program</text>
<text x="${lab}" y="266" class="c-lab c-lab--m">Without</text>
<path d="M${lab + 4} 196V238M${lab} 196h8M${lab} 238h8" stroke="#334155" stroke-width="1.25" fill="none"/><text x="${lab + 14}" y="213" class="c-ax c-ax--ink">Decline</text><text x="${lab + 14}" y="229" class="c-ax c-ax--ink">bent</text>
</svg>`;
};
export const lifecycleChart = () => {
  const id = uid('lc');
  return chartCard({
    title: 'Where a program bends the decline',
    body: raw(lifecycleSvg(`${id}d`, false) + lifecycleSvg(`${id}m`, true)),
    caption: 'Illustrative shape, not data. No numbers on either axis.',
  });
};

// Test against control: the gap after the program starts is the lift the plan measures.
const LIFT_DESC = 'Illustrative only, no data. Two lines track prescriptions over time for a test group and a matched control group. They move together until the program starts; after that the test group rises above the control, and the shaded gap between them is the lift. The axes carry no numbers.';
const liftSvg = (id, m) => {
  const W = m ? 340 : 720; const x0 = m ? 30 : 60; const x1 = m ? 250 : 600; const lab = m ? 258 : 612;
  const X = (f) => r1(x0 + (x1 - x0) * f);
  const start = X(0.42);
  const ctrl = `M${X(0)} 214C${X(0.12)} 208 ${X(0.24)} 220 ${start} 210C${X(0.6)} 202 ${X(0.8)} 214 ${X(1)} 206`;
  const test = `M${X(0)} 218C${X(0.12)} 212 ${X(0.24)} 222 ${start} 212C${X(0.6)} 170 ${X(0.8)} 128 ${X(1)} 112`;
  const gap = `M${start} 212C${X(0.6)} 170 ${X(0.8)} 128 ${X(1)} 112L${X(1)} 206C${X(0.8)} 214 ${X(0.6)} 202 ${start} 210Z`;
  return `${svgOpen(id, m ? 'chart--m' : 'chart--d', `0 0 ${W} 372`, 'Illustrative lift chart: test group against control', LIFT_DESC)}
<defs><linearGradient id="${id}-g" gradientUnits="userSpaceOnUse" x1="${start}" y1="0" x2="${X(1)}" y2="0"><stop offset="0" stop-color="#0077B0"/><stop offset="1" stop-color="#C5007C"/></linearGradient><linearGradient id="${id}-a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#00C0F3" stop-opacity=".16"/><stop offset="1" stop-color="#ED0677" stop-opacity=".2"/></linearGradient></defs>
<rect x="${x0}" y="40" width="${r1(start - x0)}" height="260" fill="#F6F7FA"/>
<text x="${r1((x0 + start) / 2)}" y="324" class="c-ax" text-anchor="middle">Baseline</text><text x="${r1((start + x1) / 2)}" y="324" class="c-ax" text-anchor="middle">Program running</text>
<path d="${gap}" fill="url(#${id}-a)"/>
<path d="M${x0} 300H${x1}M${x0} 300V40" stroke="#7A87A1" stroke-width="1.25" fill="none"/>
<text class="c-ax" transform="translate(${x0 - 14} 170) rotate(-90)" text-anchor="middle">Prescriptions</text><text x="${x1}" y="${m ? 366 : 350}" class="c-ax" text-anchor="end">Time</text>
<path d="${ctrl}" fill="none" stroke="#5D6A7E" stroke-width="2" stroke-dasharray="6 5"/>
<path d="${test}" fill="none" stroke="url(#${id}-g)" stroke-width="3"/>
<path d="M${start} 40V300" stroke="#007FA3" stroke-width="1.25" stroke-dasharray="2 3"/>
<rect x="${start - 6}" y="206" width="12" height="12" fill="#fff" stroke="#007FA3" stroke-width="2.5"/>
<text x="${start}" y="${m ? 30 : 32}" class="c-lab" text-anchor="middle">Program starts</text>
<text x="${lab}" y="116" class="c-lab">Test</text><text x="${lab}" y="133" class="c-lab">group</text>
<text x="${lab}" y="204" class="c-lab c-lab--m">Control</text>
<path d="M${lab + 4} 144V186M${lab} 144h8M${lab} 186h8" stroke="#334155" stroke-width="1.25" fill="none"/><text x="${lab + 14}" y="170" class="c-ax c-ax--ink">Lift</text>
</svg>`;
};
export const liftChart = () => {
  const id = uid('lift');
  return chartCard({
    title: 'Test group against control',
    body: raw(liftSvg(`${id}d`, false) + liftSvg(`${id}m`, true)),
    caption: 'Illustrative shape, not data. No numbers on either axis.',
  });
};

// Media flight plan: flights per channel across the phases of a plan, with planned against
// delivered pacing underneath and the point where the plan is re-weighted.
const FLIGHT_DESC = 'Illustrative only, no data. A media flight plan with four channel rows across four phases: pre-launch, launch, sustain and optimize. Each channel runs in flights, with heavier weight at launch. Below, a pacing line compares planned delivery with actual delivery; where actual falls behind plan, budget is re-weighted and delivery returns to plan. No numbers on any axis.';
const FLIGHTS = [
  ['Programmatic', [[0.22, 0.56, 2], [0.62, 1, 1]]],
  ['Paid social', [[0.05, 0.22, 1], [0.25, 0.5, 2], [0.7, 0.95, 1]]],
  ['Paid search', [[0.25, 1, 1]]],
  ['EHR messaging', [[0.3, 0.48, 2], [0.66, 0.9, 1]]],
];
const flightSvg = (id, m) => {
  const W = m ? 340 : 720; const x0 = m ? 98 : 150; const x1 = m ? 330 : 700;
  const X = (f) => r1(x0 + (x1 - x0) * f);
  const rowH = m ? 30 : 34; const top = 44;
  const phases = [['Pre-launch', 0, 0.22], ['Launch', 0.22, 0.5], ['Sustain', 0.5, 0.75], ['Optimize', 0.75, 1]];
  const ph = phases.map(([t, a, b], i) => `<text x="${X((a + b) / 2)}" y="30" class="c-ax${m ? ' c-ax--sm' : ''}" text-anchor="middle">${t}</text>${i ? `<path d="M${X(a)} 38V${top + rowH * 4 + 160}" stroke="#D5DCE8" stroke-dasharray="3 4"/>` : ''}`).join('');
  const rows = FLIGHTS.map(([name, fl], i) => {
    const y = top + i * rowH;
    return `<text x="${x0 - 10}" y="${y + rowH / 2 + 5}" class="c-lab${m ? ' c-lab--sm' : ''}" text-anchor="end">${name}</text><path d="M${x0} ${y + rowH}H${x1}" stroke="#EEF2F8"/>${fl.map(([a, b, w]) => `<rect x="${X(a)}" y="${y + (w === 2 ? 7 : 11)}" width="${r1(X(b) - X(a))}" height="${w === 2 ? rowH - 14 : rowH - 22}" rx="3" fill="${w === 2 ? '#007FA3' : '#7FCBE0'}"/>`).join('')}`;
  }).join('');
  const py0 = top + rowH * 4 + 24; const py1 = py0 + 120;
  const Y = (f) => r1(py1 - (py1 - py0) * f);
  const plan = `M${X(0)} ${Y(0)}L${X(1)} ${Y(1)}`;
  const actual = `M${X(0)} ${Y(0)}C${X(0.25)} ${Y(0.22)} ${X(0.45)} ${Y(0.36)} ${X(0.58)} ${Y(0.44)}C${X(0.7)} ${Y(0.62)} ${X(0.85)} ${Y(0.85)} ${X(1)} ${Y(1)}`;
  return `${svgOpen(id, m ? 'chart--m' : 'chart--d', `0 0 ${W} ${py1 + 44}`, 'Illustrative media flight and pacing plan', FLIGHT_DESC)}
${ph}${rows}
<text x="${x0 - 10}" y="${py0 + 12}" class="c-lab${m ? ' c-lab--sm' : ''}" text-anchor="end">Pacing</text>
<path d="M${x0} ${py1}H${x1}M${x0} ${py1}V${py0}" stroke="#7A87A1" stroke-width="1.25" fill="none"/>
<text class="c-ax${m ? ' c-ax--sm' : ''}" x="${x0 - 10}" y="${py0 + 30}" text-anchor="end">Delivery</text>
<path d="${plan}" fill="none" stroke="#5D6A7E" stroke-width="2" stroke-dasharray="6 5"/>
<path d="${actual}" fill="none" stroke="#007FA3" stroke-width="3"/>
<rect x="${X(0.58) - 6}" y="${Y(0.44) - 6}" width="12" height="12" fill="#fff" stroke="#007FA3" stroke-width="2.5"/>
<text x="${X(0.58) + 12}" y="${Y(0.44) + 22}" class="c-lab${m ? ' c-lab--sm' : ''}">Budget re-weighted</text>
<text x="${X(0.14)}" y="${py1 + 22}" class="c-ax${m ? ' c-ax--sm' : ''}" text-anchor="middle">Time</text>
<path d="M${m ? X(0.3) : X(0.36)} ${py1 + 30}h18" stroke="#5D6A7E" stroke-width="2" stroke-dasharray="6 5"/><text x="${(m ? X(0.3) : X(0.36)) + 24}" y="${py1 + 35}" class="c-ax${m ? ' c-ax--sm' : ''}">Planned</text>
<path d="M${m ? X(0.66) : X(0.6)} ${py1 + 30}h18" stroke="#007FA3" stroke-width="3"/><text x="${(m ? X(0.66) : X(0.6)) + 24}" y="${py1 + 35}" class="c-ax${m ? ' c-ax--sm' : ''}">Delivered</text>
</svg>`;
};
export const flightChart = () => {
  const id = uid('fl');
  return chartCard({
    title: 'A flight plan, and pacing against it',
    body: raw(flightSvg(`${id}d`, false) + flightSvg(`${id}m`, true)),
    caption: 'Illustrative plan, not data. No numbers on any axis. Darker bars are heavier flights.',
  });
};
