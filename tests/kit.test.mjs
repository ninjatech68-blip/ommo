// Diagram kit v2 (fix round, squad A): structural guards for every drawing.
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
};

for (const [name, fn] of Object.entries(figures)) {
  test(`kit ${name}: two aria-hidden drawings (phone one inert in a template), a list button tied to the text equivalent, no filters`, () => {
    const out = String(fn());
    assert.equal((out.match(/<svg class="k-svg/g) || []).length, 2, 'desktop + phone drawing');
    // Lean DOM (perf fix): only the desktop drawing is live; the phone drawing ships in a <template> that kit.js clones below 64em.
    const tpl = out.match(/<template class="k-tpl">([\s\S]*?)<\/template>/);
    assert.ok(tpl, 'phone drawing in <template class="k-tpl">');
    assert.match(tpl[1], /^<svg class="k-svg k-svg--m /, 'the template holds exactly the phone drawing');
    assert.equal((tpl[1].match(/<svg /g) || []).length, 1);
    assert.match(out.split('<template')[0], /<svg class="k-svg k-svg--d /, 'desktop drawing is live, before the template');
    assert.doesNotMatch(out, /class="(k-in|k-draw)|\bkd-\d/, 'draw-on is one composited layer: no per-group animation classes');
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
