// Renders the operations-loop sketch (static frame) for the plan page.
import { writeFileSync } from 'node:fs';
import { iso, slab, loopPath, onLoop } from './loop-geometry.mjs';

const R = 150, deg = (d) => (d * Math.PI) / 180;
const ST = [
  { id: 'plan', name: 'Plan', range: '01–03', a: 165, lx: 0, ly: -44, anchor: 'middle' },
  { id: 'build', name: 'Build & release', range: '04–06', a: 285, lx: -6, ly: -44, anchor: 'middle' },
  { id: 'run', name: 'Run & measure', range: '07–09', a: 45, lx: 40, ly: 16, anchor: 'start' },
];
const g = (a) => [R * Math.cos(deg(a)), R * Math.sin(deg(a))];
let s = '';
// base plate: your platforms
{ const [dx, dy] = iso(0, 0, 0); const prx = 192 * Math.SQRT2 * Math.cos(Math.PI / 6), pry = 192 * Math.SQRT2 * 0.5; s += `<g class="plate"><path class="s-l" d="M${dx - prx} ${dy}V${dy + 16}A${prx} ${pry} 0 0 0 ${dx + prx} ${dy + 16}V${dy}Z"/><ellipse class="s-t" cx="${dx}" cy="${dy}" rx="${prx}" ry="${pry}"/></g>`; }
// track
s += `<path class="track" d="${loopPath(R)}"/><path class="track-axis" d="${loopPath(R)}"/>`;
// cortex core and ties
const [ccx, ccy] = iso(0, 0, 0);
const rx = 34 * Math.SQRT2 * Math.cos(Math.PI / 6), ry = 34 * Math.SQRT2 * 0.5;
for (const st of ST) { const [x, y] = onLoop(R, deg(st.a)); s += `<line class="tie" x1="${ccx}" y1="${ccy - 18}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`; }
s += `<g class="core"><ellipse class="core-glow" cx="${ccx}" cy="${ccy - 6}" rx="${rx * 1.9}" ry="${ry * 1.9}"/><path class="core-side" d="M${ccx - rx} ${ccy - 36}V${ccy}A${rx} ${ry} 0 0 0 ${ccx + rx} ${ccy}V${ccy - 36}Z"/><ellipse class="core-top" cx="${ccx}" cy="${ccy - 36}" rx="${rx}" ry="${ry}"/></g>`;
// approval posts
for (const [a, label] of [[225, 'Brand approves'], [345, 'Release approval']]) {
  const [x, y] = onLoop(R + 26, deg(a));
  s += `<g class="post"><line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y - 30).toFixed(1)}"/><rect x="${(x - 5).toFixed(1)}" y="${(y - 38).toFixed(1)}" width="10" height="10"/></g>`;
}
// stations
for (const st of ST) {
  const [gx, gy] = g(st.a);
  s += slab(gx, gy, 38, 14, 0, `station st-${st.id}`);
  if (st.id === 'plan') { s += slab(gx - 6, gy - 6, 16, 3, 14, 'prop'); s += slab(gx - 2, gy - 2, 16, 3, 18, 'prop'); }
  if (st.id === 'build') { for (let i = 0; i < 3; i++) s += slab(gx - 8 + i * 8, gy + 4 - i * 8, 12, 9, 14, 'prop prop-card'); }
  if (st.id === 'run') {
    for (let i = 0; i < 3; i++) s += slab(gx - 14 + i * 13, gy + 10, 5, 10 + i * 12, 14, 'prop prop-bar');
    const tiles = [[-40, -30, 54], [0, -40, 62], [40, -30, 54]];
    for (const [dx, dy, z] of tiles) { const [x, y] = iso(gx, gy, z); s += `<g class="chan"><rect x="${(x + dx - 13).toFixed(1)}" y="${(y + dy + 40).toFixed(1)}" width="26" height="20" rx="3"/></g>`; }
  }
  const [x, y] = iso(gx, gy, 14);
  s += `<text class="lab lab-${st.id}" x="${(x + st.lx * 3).toFixed(1)}" y="${(y + st.ly).toFixed(1)}" text-anchor="${st.anchor}"><tspan class="lab-n">${st.range}</tspan><tspan x="${(x + st.lx * 3).toFixed(1)}" dy="20">${st.name.replace('&', '&amp;')}</tspan></text>`;
}
// tokens on the loop (a frozen frame of the animation)
for (const [a, k] of [[200, 'doc'], [318, 'card'], [95, 'mail']]) { const [x, y] = onLoop(R, deg(a), 8); s += `<g class="token"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11"/><rect x="${(x - 5).toFixed(1)}" y="${(y - 4).toFixed(1)}" width="10" height="8" rx="1"/></g>`; }
// labels on core and plate
s += `<text class="core-lab" x="${ccx}" y="${ccy - 72}" text-anchor="middle">Indegene Cortex</text>`;
s += `<text class="plate-lab" x="${ccx}" y="${(ccy + 192 * Math.SQRT2 * 0.5 + 46).toFixed(1)}" text-anchor="middle">On your platforms: CRM, marketing automation, messaging, events</text>`;

const svg = `<svg class="loop" viewBox="0 0 520 440" role="img" aria-label="Sketch: three isometric stations, Plan, Build and release, Run and measure, on a looping track around a glowing Indegene Cortex core, all resting on a base plate labelled Your platforms. Campaign tokens travel the loop; approval posts sit between stations; channel tiles and a small bar chart rise at Run and measure.">${s}</svg>`;
writeFileSync('qa-artifacts/loop-sketch.svg', svg);
console.log(svg.length);
