// Diagram kit (fix round, squad A; pare-back round, squad D): structural guards for every drawing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as D from '../src/templates/drawings.mjs';
import { assembly } from '../src/templates/motion.mjs';
import { ksvg } from '../src/templates/bp.mjs';

const lc = JSON.parse(readFileSync(new URL('../content/lifecycle.json', import.meta.url), 'utf8'));
const ai = JSON.parse(readFileSync(new URL('../content/ai.json', import.meta.url), 'utf8'));
const ev = JSON.parse(readFileSync(new URL('../content/eventops.json', import.meta.url), 'utf8'));
const c = { lifecycle: lc, phases: lc.phases, stageMap: Object.fromEntries(lc.stages.map((s) => [s.id, s])), ai: ai.ai || ai, eventops: ev.eventops || ev };
const steps4 = [1, 2, 3, 4].map((i) => ({ title: `Step ${i}`, text: `Text ${i}` }));
const figures = {
  activation: () => D.activation(c), systemContext: () => D.systemContext(c), measurement: () => D.measurement(c),
  fieldHandoff: () => D.fieldHandoff(c), mediaFlow: () => D.mediaFlow(c, steps4), homeRun: () => D.homeRun(c), assembly: () => assembly(c),
  aiLayers: () => D.aiLayers(c), eventOps: () => D.eventOps(c),
};

for (const [name, fn] of Object.entries(figures)) {
  test(`kit ${name}: two aria-hidden drawings, a list button tied to the text equivalent, no filters`, () => {
    const out = String(fn());
    assert.equal((out.match(/<svg class="k-svg/g) || []).length, 2, 'desktop + phone drawing');
    assert.equal((out.match(/<svg [^>]*aria-hidden="true"/g) || []).length, 2);
    const ctl = out.match(/class="k-listbtn" aria-expanded="false" aria-controls="([^"]+)" hidden/);
    assert.ok(ctl, 'Show as list button, hidden until kit.js runs');
    assert.match(out, new RegExp(`class="bp__text" id="${ctl[1]}"`));
    assert.doesNotMatch(out, /filter=|feDropShadow/, 'no SVG filters (draw-on performance)');
    assert.doesNotMatch(out, /style="/, 'CSP: no style attributes');
  });
}

test('kit: magenta is drawn only by checkpoints', () => {
  // Every magenta face carries the approval icon, and every magenta stroke belongs to a checkpoint (ring + face).
  for (const [name, fn] of Object.entries(figures)) {
    const out = String(fn());
    const faces = (out.match(/fill="#(FFF0F7|33102C)"/gi) || []).length;
    const icons = (out.match(/<circle cx="9.5" cy="8" r="3.5"\/>/g) || []).length;
    const strokes = (out.match(/stroke="#(D4006F|FF5CAA)"/gi) || []).length;
    assert.equal(faces, icons, `${name}: magenta face without the approval mark`);
    assert.equal(strokes, faces * 2, `${name}: magenta stroke outside a checkpoint`);
  }
});

test('kit: phone drawings get tighter line heights; dark drawings use the midnight palette', () => {
  const m = ksvg(340, 100, (K) => String(K.m));
  const d = ksvg(1260, 100, (K) => String(K.m), { dark: true });
  assert.match(m, />true</);
  assert.match(d, /k-svg--dark/);
  assert.match(d, />false</);
});

test('pare-back: the quiet kit draws no chart shapes, no depth shades and no illustrative badges', () => {
  for (const [name, fn] of Object.entries(figures)) {
    const out = String(fn());
    assert.doesNotMatch(out, /Illustrative|k-badge|k-ax/, `${name}: chart furniture (badge or axis label)`);
    assert.doesNotMatch(out, /fill="#0B1630" fill-opacity/, `${name}: depth shade`);
  }
  // Strategy measurement: the three instruments, as a calm diagram (no plotted curves or bars).
  const m = String(D.measurement(c));
  for (const t of ['Test versus control', 'Digital Rep Equivalence', 'Channel effectiveness']) assert.ok(m.includes(t), t);
  assert.doesNotMatch(m, /<path d="M[\d.]+ [\d.]+C/, 'no curves');
});

test('pare-back: every kit label is at least 12 px (desktop roles >= 14 units at 1260, phone roles >= 12.75 units)', () => {
  const css = readFileSync(new URL('../src/assets/css/v5-kit.css', import.meta.url), 'utf8');
  for (const [, sel, size] of css.matchAll(/(\.k-svg(?:--m)?[^{]*)\{[^}]*font-size:\s*([\d.]+)px/g)) {
    const min = /k-svg--m/.test(sel) ? 12.75 : 14;
    assert.ok(Number(size) >= min, `${sel.trim()} ${size}px`);
  }
});

test('pare-back: motion is one short fade, and reduced motion and print show the drawing complete', () => {
  const css = readFileSync(new URL('../src/assets/css/v5-kit.css', import.meta.url), 'utf8');
  assert.match(css, /\.k-armed\.is-in \.bp__draw \.k-svg \{ opacity: 1; transition: opacity \.\d+s/);
  assert.doesNotMatch(css, /stroke-dashoffset 1\.2s|\.kd-\d+/, 'no per-part draw-on stagger');
  assert.match(css, /prefers-reduced-motion: reduce\)\s*\{\s*\.k-armed \.bp__draw \.k-svg \{ opacity: 1; transition: none; \}/);
  assert.match(css, /@media print \{\s*\.k-armed \.bp__draw \.k-svg/);
});
