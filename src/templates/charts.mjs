// Data visuals (style frame §06, docs/visual-review/03-proposal.md D). Two kinds, never mixed:
// - ILLUSTRATIVE charts explain an idea. They are labelled "Illustrative", carry no numbers on any axis,
//   and are drawn in a hatched, neutral treatment so they never look like a result.
// - REAL-DATA charts use only figures present in the case content. Each figure is read from the case's
//   structured headline fields ({ value, label }) where one exists, otherwise from one result sentence.
//   If a configured chart cannot find a figure, the BUILD FAILS with a message naming the case and the
//   figure (CaseChartError). A chart never disappears silently and never shows a stale number.
// Every real-data chart carries its own measurement line (`basis`), written for the figures it plots.
// It never reuses the case's `method` field, which describes the headline result, not every figure.
// Colour: cyan and blue only. Magenta is reserved for human checkpoints and approvals (kit v2).
// Inline SVG and HTML only. Bars are drawn with SVG attributes (no inline style, strict CSP).
// Every chart has a text equivalent: role="img" plus an aria-label or title/desc, and a caption.
import { html, raw } from '../lib/html.mjs';
import { uid } from './components.mjs';

const r1 = (n) => Math.round(n * 10) / 10;
const WORDNUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const toNum = (s) => (WORDNUM[String(s).toLowerCase()] ?? parseFloat(String(s).replace(/,/g, '')));
const NUM_RE = /\d[\d,]*(?:\.\d+)?/g;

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

// A stated range on a scale from zero: one band from `lo` to `hi`, both labelled as in the content.
// Nothing is computed from the two ends; the band is the claim, exactly as published.
export const rangeBar = ({ lo, hi, loText, hiText, label, unitLabel }) => {
  const top = Math.ceil(hi * 1.15);
  const X = (v) => r1((v / top) * 100);
  const aria = `${label}: a stated range from ${loText} to ${hiText}${unitLabel ? `, ${unitLabel}` : ''}. Scale from zero.`;
  return html`<div class="range" role="img" aria-label="${aria}">
    <p class="range__val" aria-hidden="true"><strong class="g-num">${loText}</strong><span>to</span><strong class="g-num">${hiText}</strong></p>
    ${raw(`<svg class="range__track" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect class="bars__bg" width="100" height="10"/><rect class="range__band" x="${X(lo)}" width="${r1(X(hi) - X(lo))}" height="10"/></svg>`)}
    <p class="range__axis" aria-hidden="true"><span>0</span><span>Scale from zero</span></p>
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
// Each row finds one figure:
//   h: a pattern for the LABEL of a structured headline field; the number is taken from its value
//      (n picks the nth number in the value, default 0, e.g. "28% → 10.7%").
//   r: a pattern over the result sentences, used only where no headline field holds the figure;
//      its first capture group is the number.
// `basis` is the chart's own measurement line. Audit notes per chart: docs/visual-rollout/fix-b-log.md.
export const CASE_CHARTS = {
  'cardiovascular-digital-first-transition': {
    title: 'Growth while field promotion was resized',
    basis: 'Two different growth measures as reported in the case: growth in the prescribing base, and year-on-year TRx growth. Not a control-group comparison.',
    rows: [
      { h: /larger prescribing base/i, label: 'Prescribing base', show: (v) => `+${v}%` },
      { h: /TRx growth year on year/i, label: 'TRx, year on year', show: (v) => `+${v}%` },
    ],
  },
  'urology-whitespace-primary-care': {
    title: 'Reach and engagement across targeted HCPs', scale: 100,
    basis: 'Reach and engagement across the targeted HCPs, as reported in the case. Not a control-group comparison.',
    rows: [
      { h: /reach across targeted HCPs/i, label: 'Reach across targeted HCPs', show: (v) => `${v}%` },
      { r: /(\d+(?:\.\d+)?)% engagement across targeted HCPs/, label: 'Engagement across targeted HCPs', show: (v) => `${v}%` },
    ],
  },
  'multiple-sclerosis-launch-whitespace': {
    title: 'Sales and marketing cost as a share of revenue', scale: 100,
    basis: 'Before and after the program, as reported. Not a control-group comparison.',
    rows: [
      { h: /sales and marketing cost/i, n: 0, label: 'Before the program', show: (v) => `${v}%`, tone: 'base' },
      { h: /sales and marketing cost/i, n: 1, label: 'After the program', show: (v) => `${v}%` },
    ],
  },
  'pain-relief-portfolio-market-share': {
    title: 'Incremental sales by program year',
    basis: 'Incremental sales for each program year, as reported under the gain-share model. The two years make up the $45M over 2 years; the sales force was realigned after year one.',
    rows: [
      { r: /\$(\d+(?:\.\d+)?) million incremental sales in year one/, label: 'Year one', show: (v) => `$${v}M`, tone: 'base' },
      { r: /year two delivered \$(\d+(?:\.\d+)?) million incremental sales/, label: 'Year two', show: (v) => `$${v}M` },
    ],
  },
  'restless-legs-syndrome-mature-brand': {
    title: 'Market share change by segment', diverging: true,
    basis: 'Engaged segments against segments Indegene did not engage, as reported. Not a randomized control.',
    rows: [
      { h: /share growth in the whitespace segment/i, label: 'Whitespace segment', show: (v) => `+${v}%` },
      { r: /and (\d+)% in the greyspace segment/, label: 'Greyspace segment', show: (v) => `+${v}%` },
      { r: /against a (\d+)% decrease among segments Indegene did not engage/, label: 'Segments not engaged', show: (v) => `−${v}%`, sign: -1 },
    ],
  },
  'eu-channel-mix-optimization': {
    title: 'Spend and sales across three brands', diverging: true,
    basis: 'Approximate changes across three brands, as reported in the case. Not a control-group comparison.',
    rows: [
      { h: /lower marketing spend/i, label: 'Marketing spend', show: (v) => `about −${v}%`, sign: -1 },
      { h: /higher brand sales/i, label: 'Brand sales', show: (v) => `about +${v}%` },
    ],
  },
  'oncology-co-commercialized-launch': {
    title: 'Engagement and field adoption',
    basis: 'Two different measures as reported in the case: the average increase in the engagement index, and the increase in next best action adoption. Not a control-group comparison.',
    rows: [
      { h: /increase in engagement index/i, label: 'Engagement index, average increase', show: (v) => `+${v}%` },
      { h: /next best action adoption/i, label: 'Next best action adoption in the field', show: (v) => `+${v}%` },
    ],
  },
  // M1: the investment/total-return bars implied about 4:1 against the stated 4.7–7:1. The chart now
  // shows only the stated ROI range; nothing is divided or derived.
  'white-space-npp-mature-respiratory': {
    title: 'Return on investment, as a stated range', kind: 'range',
    basis: 'Return on investment against a holdout control, as stated in the case. The source gives a range, not a single figure.',
    range: { h: /return on investment/i, show: (v) => `${v}:1`, unitLabel: 'return on investment' },
  },
};
// Cases left without a chart, and why (also in docs/visual-rollout/proof-log.md and fix-b-log.md).
export const CASE_CHART_SKIPS = {
  'type-2-diabetes-nbrx-whitespace': 'Two figures in different units (revenue, writers); nothing comparable.',
  'pediatric-rare-disease-awareness': 'HCPs identified and HCPs engaged are not stated as one funnel; revenue and cost of sales are not comparable.',
  'metastatic-breast-cancer-reactivation': 'The control comparison is a single figure (20.6% above control); a chart would need an invented baseline.',
  'ppi-mature-brand-revitalization': 'Prescribers, targets and prescriptions are different units.',
  'campaign-operations-hub-european-markets': 'One figure only (25+ markets).',
  'launch-ready-marketing-operations': 'Delivery volumes of different things (projects, templates, blocks).',
  'npi-level-media-eye-care-launch': 'Data providers and HCP universe are not comparable.',
  'hcp-consents-paid-social': 'Impressions, clicks and consents differ by orders of magnitude; a to-scale funnel would hide the consents, and conversion rates are not stated.',
  'mid-year-vendor-transition': 'Three different measures with no baselines (council M6); bars would suggest a comparison the source does not make.',
  'segment-led-hcp-journeys': 'Send-outs per wave are activity volume, not an outcome (council m7).',
  'integrated-hcp-event-framework': 'The four rates have different bases; as bars they read as a funnel the source does not describe (council M6).',
};

export class CaseChartError extends Error {
  constructor(slug, what) {
    super(`Case chart for "${slug}": ${what}. The case wording or figures changed. Update CASE_CHARTS in src/templates/charts.mjs, or move the case to CASE_CHART_SKIPS.`);
    this.name = 'CaseChartError';
  }
}

const findHeadline = (k, re) => (k.headline || []).find((m) => re.test(String(m.label)));

// Returns the figures for one row as { raw } or throws CaseChartError.
const figure = (k, row, what) => {
  if (row.h) {
    const m = findHeadline(k, row.h);
    const nums = m ? String(m.value).match(NUM_RE) : null;
    const raw1 = nums?.[row.n || 0];
    if (raw1 === undefined) throw new CaseChartError(k.slug, `no headline field matching ${row.h} with a figure for "${what}"`);
    return raw1;
  }
  for (const t of k.results || []) { const m = String(t).match(row.r); if (m) return m[1]; }
  throw new CaseChartError(k.slug, `no result sentence matching ${row.r} for "${what}"`);
};

export const caseChartData = (k) => {
  const spec = CASE_CHARTS[k.slug];
  if (!spec) return null;
  if (spec.kind === 'range') {
    const m = findHeadline(k, spec.range.h);
    const nums = m ? String(m.value).match(NUM_RE) : null;
    if (!nums || nums.length < 2) throw new CaseChartError(k.slug, `no headline field matching ${spec.range.h} with a stated range`);
    const [lo, hi] = nums.slice(0, 2).map(toNum);
    if (!(Number.isFinite(lo) && Number.isFinite(hi) && hi > lo)) throw new CaseChartError(k.slug, `the range "${m.value}" is not low to high`);
    return { ...spec, lo, hi, loText: spec.range.show(nums[0]), hiText: spec.range.show(nums[1]) };
  }
  const rows = spec.rows.map((row) => {
    const raw1 = figure(k, row, row.label);
    const v = toNum(raw1);
    if (!Number.isFinite(v)) throw new CaseChartError(k.slug, `"${raw1}" is not a number for "${row.label}"`);
    return { label: row.label, value: v * (row.sign || 1) * (row.unit || 1), display: row.show(raw1, raw1), tone: row.tone };
  });
  return { ...spec, rows };
};

export const caseChart = (k, { headingLevel = 3, cls = '' } = {}) => {
  const d = caseChartData(k);
  if (!d) return '';
  if (d.kind === 'range') {
    return chartCard({
      title: d.title, real: true, headingLevel, cls: `chart-card--range${cls ? ` ${cls}` : ''}`,
      body: rangeBar({ ...d, label: `From the case study. ${d.title}`, unitLabel: d.range.unitLabel }),
      caption: html`From the case study. Band drawn to scale from zero. Measurement: ${d.basis}`,
    });
  }
  return chartCard({
    title: d.title, real: true, headingLevel, cls,
    body: barRows(d.rows, { label: `Bar chart from the case study. ${d.title}`, diverging: d.diverging, scale: d.scale }),
    caption: html`From the case study. ${d.scale === 100 ? 'Bars on a 0 to 100% scale. ' : d.diverging ? 'Bars drawn to scale from a zero line. ' : 'Bars drawn to scale from zero. '}Measurement: ${d.basis}`,
  });
};

// ---- results overview for /case-studies/ ----------------------------------------
// The incremental revenue and sales each program reports (the structured usdIncremental field, the
// same figures as the outcomes table). The periods differ (10 months to 24 months), so the figures are
// shown as tiles in library order, each with its own period and method, and are NOT ranked on a scale.
const periodOf = (k) => (!k.period || /^not stated/i.test(k.period) ? 'Period not reported in the case study' : k.period);
export const resultsOverview = (c) => {
  const rows = c.cases.filter((k) => typeof k.usdIncremental === 'number');
  if (rows.length < 2) return '';
  return chartCard({
    title: 'Incremental revenue and sales, by program', real: true, cls: 'chart-card--overview',
    body: html`<ul class="out-tiles">${rows.map((k) => html`
      <li class="out-tile"><a class="out-tile__link" href="/case-studies/${k.slug}/" data-track="case_card_click" data-case="${k.slug}">
        <span class="out-tile__val g-num">${'$'}${k.usdIncremental}M</span>
        <span class="out-tile__per">${periodOf(k)}</span>
        <span class="out-tile__name">${k.cardTitle || k.title}</span>
        <span class="out-tile__how">Measurement: ${k.method || 'as reported'}</span>
      </a></li>`)}</ul>`,
    caption: html`From the case studies: ${rows.length} programs that report incremental revenue or sales in US dollars, ${'$'}${c.totals.incrementalUsdM.toFixed(1)}M in total. Periods and measurement methods differ by program, so the figures are not directly comparable and are not ranked.`,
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
<defs><pattern id="${id}-a" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="c-hatch-bg" width="7" height="7" fill="#EAF6FB"/><path class="c-hatch" d="M0 0V7" stroke="#8FD0E3" stroke-width="2"/></pattern></defs>
<path d="${prog}L${X(1)} 300L${X(0.625)} 300Z" fill="url(#${id}-a)"/>
<path d="${curve}L${X(1)} 300L${X(0)} 300Z" fill="#fff"/>
${ph}
<path d="M${x0} 300H${x1}M${x0} 300V40" stroke="#7A87A1" stroke-width="1.25" fill="none"/>
<text class="c-ax" transform="translate(${x0 - 14} 170) rotate(-90)" text-anchor="middle">Brand sales</text><text x="${x1}" y="${m ? 366 : 350}" class="c-ax" text-anchor="end">Time</text>
<path d="${curve}" fill="none" stroke="#5D6A7E" stroke-width="2" stroke-dasharray="6 5"/>
<path d="${prog}" fill="none" class="c-line" stroke="#0077B0" stroke-width="3"/>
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
<defs><pattern id="${id}-a" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="c-hatch-bg" width="7" height="7" fill="#EAF6FB"/><path class="c-hatch" d="M0 0V7" stroke="#8FD0E3" stroke-width="2"/></pattern></defs>
<rect x="${x0}" y="40" width="${r1(start - x0)}" height="260" fill="#F6F7FA"/>
<text x="${r1((x0 + start) / 2)}" y="324" class="c-ax" text-anchor="middle">Baseline</text><text x="${r1((start + x1) / 2)}" y="324" class="c-ax" text-anchor="middle">Program running</text>
<path d="${gap}" fill="url(#${id}-a)"/>
<path d="M${x0} 300H${x1}M${x0} 300V40" stroke="#7A87A1" stroke-width="1.25" fill="none"/>
<text class="c-ax" transform="translate(${x0 - 14} 170) rotate(-90)" text-anchor="middle">Prescriptions</text><text x="${x1}" y="${m ? 366 : 350}" class="c-ax" text-anchor="end">Time</text>
<path d="${ctrl}" fill="none" stroke="#5D6A7E" stroke-width="2" stroke-dasharray="6 5"/>
<path d="${test}" fill="none" class="c-line" stroke="#0077B0" stroke-width="3"/>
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
