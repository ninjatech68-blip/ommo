// Unit tests for the data visuals (src/templates/charts.mjs): honest captions, a loud failure when a
// configured chart cannot find its figures, no magenta in chart fills, and an unranked hub overview.
//   node --test tests/charts.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CASE_CHARTS, CASE_CHART_SKIPS, CaseChartError, caseChart, caseChartData, barRows, resultsOverview,
  lifecycleChart, liftChart, flightChart,
} from '../src/templates/charts.mjs';
import { gradLast } from '../src/templates/components.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CASES = JSON.parse(readFileSync(join(ROOT, 'content/case-studies.json'), 'utf8'));
const bySlug = Object.fromEntries(CASES.map((k) => [k.slug, k]));
const clone = (o) => JSON.parse(JSON.stringify(o));
const caption = (s) => String(s).match(/<figcaption>([\s\S]*?)<\/figcaption>/)?.[1] ?? '';
const MAGENTA = /#?(C5007C|ED0677|D4006F|B0005C|FF8FC0)\b|magenta/i;

test('every case is either charted or listed as a skip, never both', () => {
  for (const k of CASES) {
    const charted = k.slug in CASE_CHARTS; const skipped = k.slug in CASE_CHART_SKIPS;
    assert.ok(charted !== skipped, `${k.slug}: charted=${charted} skipped=${skipped}`);
  }
});

test('every configured chart renders from the content seed', () => {
  for (const slug of Object.keys(CASE_CHARTS)) {
    assert.ok(bySlug[slug], `CASE_CHARTS names a case that is not in content: ${slug}`);
    const out = String(caseChart(bySlug[slug]));
    assert.match(out, /chart-badge--real/, slug);
    assert.match(out, /role="img"/, slug);
  }
});

test('each chart caption is its own measurement line, not the case method', () => {
  for (const slug of Object.keys(CASE_CHARTS)) {
    const k = bySlug[slug];
    const cap = caption(caseChart(k));
    assert.match(cap, /Measurement: /, slug);
    assert.ok(CASE_CHARTS[slug].basis, `${slug} has no basis line`);
    assert.ok(!cap.includes(`Measurement: ${k.method}`), `${slug} reuses the case method "${k.method}"`);
  }
  // The two the council named.
  const uro = caption(caseChart(bySlug['urology-whitespace-primary-care']));
  assert.doesNotMatch(uro, /ROI|TRx|Digital Rep/, 'urology reach chart must not carry the ROI/TRx method');
  assert.match(uro, /[Rr]each and engagement/);
  const ms = caption(caseChart(bySlug['multiple-sclerosis-launch-whitespace']));
  assert.doesNotMatch(ms, /[Tt]est group|control group \(/, 'MS cost chart is before/after, not controlled');
  assert.match(ms, /Before and after/);
  assert.match(ms, /Not a control-group comparison/);
  const rls = caption(caseChart(bySlug['restless-legs-syndrome-mature-brand']));
  assert.match(rls, /Not a randomized control/);
});

test('the respiratory case shows the stated ROI range, not investment against return', () => {
  const k = bySlug['white-space-npp-mature-respiratory'];
  const d = caseChartData(k);
  assert.equal(d.kind, 'range');
  assert.equal(d.lo, 4.7); assert.equal(d.hi, 7);
  const out = String(caseChart(k));
  assert.match(out, /4\.7:1/); assert.match(out, /7:1/);
  assert.doesNotMatch(out, /597K|\$2\.4M|Investment|Total return/);
});

test('charts the council found misleading are not drawn', () => {
  for (const slug of ['mid-year-vendor-transition', 'segment-led-hcp-journeys', 'integrated-hcp-event-framework']) {
    assert.equal(caseChart(bySlug[slug]), '', slug);
    assert.ok(CASE_CHART_SKIPS[slug], slug);
  }
});

test('figures come from the structured headline fields where one exists', () => {
  const k = clone(bySlug['multiple-sclerosis-launch-whitespace']);
  k.results = [];                     // results text gone: the headline still carries 28% → 10.7%
  const d = caseChartData(k);
  assert.deepEqual(d.rows.map((r) => r.display), ['28%', '10.7%']);
  const e = clone(bySlug['eu-channel-mix-optimization']);
  e.results = [];
  assert.deepEqual(caseChartData(e).rows.map((r) => r.value), [-20, 10]);
});

test('a configured chart that cannot find a figure fails loudly (CaseChartError), not silently', () => {
  const k = clone(bySlug['urology-whitespace-primary-care']);
  k.results = k.results.map((t) => t.replace(/engagement across targeted HCPs/, 'engaged HCPs'));
  assert.throws(() => caseChart(k), (e) => e instanceof CaseChartError && /urology-whitespace-primary-care/.test(e.message) && /Engagement across targeted HCPs/.test(e.message));
  const h = clone(bySlug['cardiovascular-digital-first-transition']);
  h.headline = h.headline.filter((m) => !/prescribing base/.test(m.label));
  assert.throws(() => caseChartData(h), CaseChartError);
  const r = clone(bySlug['white-space-npp-mature-respiratory']);
  r.headline = r.headline.map((m) => (/return on investment/.test(m.label) ? { ...m, value: '7:1' } : m));
  assert.throws(() => caseChartData(r), CaseChartError);
});

test('no chart uses magenta (reserved for human approvals)', () => {
  const outs = [
    ...Object.keys(CASE_CHARTS).map((s) => String(caseChart(bySlug[s]))),
    String(lifecycleChart()), String(liftChart()), String(flightChart()),
    String(resultsOverview({ cases: CASES, totals: { incrementalUsdM: 176.2 } })),
  ];
  for (const o of outs) assert.doesNotMatch(o, MAGENTA);
  const css = readFileSync(join(ROOT, 'src/assets/css/v5-proof.css'), 'utf8');
  const chartCss = css.slice(css.indexOf('/* ============ data visuals'), css.indexOf('/* ============ icon set v2'));
  assert.ok(chartCss.length > 100);
  assert.doesNotMatch(chartCss, /magenta|grad-signature|C5007C|ED0677/);
});

test('illustrative charts carry no numbers on any axis and are hatched, not result-filled', () => {
  for (const o of [lifecycleChart(), liftChart(), flightChart()].map(String)) {
    assert.match(o, /Illustrative/);
    const texts = [...o.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
    for (const t of texts) assert.doesNotMatch(t, /\d/, `number in illustrative label "${t}"`);
  }
  assert.match(String(liftChart()), /<pattern /);
});

test('hub overview: figures with different periods are tiles, unranked, each with its period', () => {
  const rows = CASES.filter((k) => typeof k.usdIncremental === 'number');
  const out = String(resultsOverview({ cases: CASES, totals: { incrementalUsdM: 176.2 } }));
  assert.doesNotMatch(out, /class="bars/, 'no ranked bars');
  const order = [...out.matchAll(/out-tile__val[^>]*>\$([\d.]+)M/g)].map((m) => Number(m[1]));
  assert.deepEqual(order, rows.map((k) => k.usdIncremental), 'library order, not sorted by size');
  for (const k of rows) if (!/^not stated/i.test(k.period)) assert.ok(out.includes(k.period.replace(/&/g, '&amp;')), `period missing for ${k.slug}`);
  assert.match(out, /not directly comparable/);
});

test('bar widths are to scale', () => {
  const s = String(barRows([{ label: 'A', value: 99, display: '99%' }, { label: 'B', value: 50, display: '50%' }], { label: 'x', scale: 100 }));
  assert.match(s, /bars__fill" width="99"/); assert.match(s, /bars__fill" width="50"/);
  const d = String(barRows([{ label: 'Up', value: 25, display: '+25%' }, { label: 'Down', value: -14, display: '−14%' }], { label: 'x', diverging: true }));
  assert.match(d, /x="100" width="96"/);                 // largest bar fills its half
  assert.match(d, /bars__fill--neg" x="46.2" width="53.8"/);
});

test('section headings no longer get a gradient last word', () => {
  assert.doesNotMatch(String(gradLast('One team runs the whole operation')), /grad-text/);
  const home = readFileSync(join(ROOT, 'src/templates/pages-home.mjs'), 'utf8');
  const h2s = home.match(/<h2[^>]*>[\s\S]*?<\/h2>/g) || [];
  for (const h of h2s) assert.doesNotMatch(h, /grad-text|grad\(/, h);
});
