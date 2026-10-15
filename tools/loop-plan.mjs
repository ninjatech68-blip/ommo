// Builds the plan page for the hero loop visual (embeds the sketch SVG).
import { readFileSync, writeFileSync } from 'node:fs';
const sketch = readFileSync('qa-artifacts/loop-sketch.svg', 'utf8');
const html = `<title>Operations Loop Hero</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600&family=Nunito+Sans:opsz,wght@6..12,400;6..12,600;6..12,700&display=swap">
<style>
/* Layout: a design plan. Reading column for the argument; the sketch sits in a wide white frame like the site's hero. */
:root { --bg: #F6F8FB; --surface: #FFFFFF; --ink: #0B1630; --text: #3D4A63; --muted: #5B6780; --line: #D9E0EB; --brand: #004E9D; --tint: #EAF2FB;
  --display: "Outfit", "Segoe UI", system-ui, sans-serif; --body: "Nunito Sans", "Segoe UI", system-ui, sans-serif; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { color-scheme: dark; --bg: #0B1120; --surface: #121A2E; --ink: #EEF2F9; --text: #C3CDE0; --muted: #A2AFC7; --line: #263252; --brand: #7FB7F0; --tint: #16233F; } }
:root[data-theme="dark"] { color-scheme: dark; --bg: #0B1120; --surface: #121A2E; --ink: #EEF2F9; --text: #C3CDE0; --muted: #A2AFC7; --line: #263252; --brand: #7FB7F0; --tint: #16233F; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--text); font: 16px/1.65 var(--body); padding-inline: 20px; }
.wrap { max-width: 1040px; margin: 0 auto; padding-block: 44px 90px; display: grid; gap: 48px; }
.col { max-width: 700px; }
h1, h2, h3 { font-family: var(--display); color: var(--ink); margin: 0; font-weight: 500; text-wrap: balance; }
h1 { font-size: clamp(1.9rem, 1.5rem + 1.6vw, 2.6rem); line-height: 1.15; } h2 { font-size: 1.5rem; } h3 { font-size: 1.1rem; }
p { margin: 0; text-wrap: pretty; }
.eyebrow { font-weight: 700; font-size: .875rem; color: var(--brand); }
.stack { display: grid; gap: 14px; }
.story { list-style: none; margin: 0; padding: 0; display: grid; gap: 0; border-top: 1px solid var(--line); counter-reset: s; }
.story li { counter-increment: s; display: grid; grid-template-columns: 2rem minmax(0, 1fr); gap: 2px 12px; padding: 10px 0; border-bottom: 1px solid var(--line); }
.story li::before { content: counter(s); grid-row: span 2; width: 24px; height: 24px; border-radius: 50%; border: 1.5px solid var(--brand); color: var(--brand); display: grid; place-items: center; font-weight: 700; font-size: .75rem; }
.story b { color: var(--ink); }
.story span { font-size: .9375rem; }
/* sketch frame keeps the site's own colours in both themes */
.frame { background: #fff; border: 1px solid var(--line); border-radius: 10px; display: grid; gap: 0; overflow: hidden; }
@media (min-width: 860px) { .frame { grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); } }
.frame__copy { padding: 36px; display: grid; gap: 14px; align-content: center; color: #0B1630; }
.frame__copy .k { font: 700 13px/1 var(--body); color: #004E9D; }
.frame__copy h4 { margin: 0; font: 500 clamp(1.5rem, 1.1rem + 1.4vw, 2.2rem)/1.1 var(--display); letter-spacing: -.02em; }
.frame__copy p { font-size: 15px; color: #3D4A63; }
.frame__art { padding: 16px; display: grid; place-items: center; }
.loop { width: 100%; max-width: 520px; height: auto; display: block; font-family: var(--body); }
.plate .s-t { fill: #F2F6FB; stroke: #C9D6EA; stroke-width: 1.2; } .plate .s-l { fill: #DFE7F2; stroke: #C9D6EA; stroke-width: 1.2; }
.track { fill: none; stroke: #DCE4F0; stroke-width: 16; stroke-linecap: round; }
.track-axis { fill: none; stroke: #8A97B0; stroke-width: 1.2; stroke-dasharray: 12 4 2 4; }
.tie { stroke: #00A7D6; stroke-width: 1.2; stroke-dasharray: 3 3; }
.core-glow { fill: rgba(0,192,243,.14); } .core-side { fill: #0A86AE; } .core-top { fill: #00C0F3; stroke: #0A86AE; stroke-width: 1; }
.station .s-t, .station .s-l, .station .s-r, .prop .s-t, .prop .s-l, .prop .s-r { stroke-width: 1.3; stroke-linejoin: round; }
.st-plan .s-t { fill: #EAF2FB; stroke: #004E9D; } .st-plan .s-l { fill: #C9DCF3; stroke: #004E9D; } .st-plan .s-r { fill: #B3CDEC; stroke: #004E9D; }
.st-build .s-t { fill: #E3F6FB; stroke: #007FA3; } .st-build .s-l { fill: #BFE6F2; stroke: #007FA3; } .st-build .s-r { fill: #A7DCEC; stroke: #007FA3; }
.st-run .s-t { fill: #FBEAF2; stroke: #A3005A; } .st-run .s-l { fill: #F3CADF; stroke: #A3005A; } .st-run .s-r { fill: #ECB3D0; stroke: #A3005A; }
.prop .s-t { fill: #fff; stroke: #3D4A63; } .prop .s-l, .prop .s-r { fill: #E7ECF4; stroke: #3D4A63; }
.prop-card .s-t { stroke: #007FA3; } .prop-bar .s-t, .prop-bar .s-l, .prop-bar .s-r { fill: #D4006F; stroke: #A3005A; }
.chan rect { fill: #fff; stroke: #A3005A; stroke-width: 1.3; }
.post line { stroke: #0B1630; stroke-width: 1.5; } .post rect { fill: #0B1630; }
.token circle { fill: #004E9D; } .token rect { fill: #fff; }
.lab { font-size: 16px; font-weight: 600; fill: #0B1630; } .lab-n { font-size: 13px; font-weight: 700; }
.lab-plan .lab-n { fill: #004E9D; } .lab-build .lab-n { fill: #007FA3; } .lab-run .lab-n { fill: #A3005A; }
.core-lab { font-size: 13px; font-weight: 700; fill: #007FA3; } .plate-lab { font-size: 13px; fill: #5B6780; }
.tbl { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: .9375rem; min-width: 680px; }
th, td { text-align: left; vertical-align: top; padding: 10px 12px; border-bottom: 1px solid var(--line); }
th { color: var(--ink); } td:first-child { color: var(--ink); font-weight: 600; }
tr.rec td { background: var(--tint); }
.dots { color: var(--brand); font-weight: 700; letter-spacing: 2px; }
.board { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); }
.board li { background: var(--surface); border: 1px solid var(--line); border-radius: 6px; padding: 14px 16px; display: grid; gap: 4px; }
.board b { color: var(--ink); font-family: var(--display); font-weight: 500; }
.board small { color: var(--brand); font-weight: 700; font-size: .8125rem; }
.board span { font-size: .9rem; }
.spec { list-style: none; margin: 0; padding: 0; display: grid; border-top: 1px solid var(--line); }
.spec li { display: grid; grid-template-columns: 11rem minmax(0, 1fr); gap: 4px 16px; padding: 10px 0; border-bottom: 1px solid var(--line); font-size: .9375rem; }
.spec b { color: var(--ink); }
@media (max-width: 560px) { .spec li { grid-template-columns: 1fr; } }
.ask { background: var(--surface); border: 1px solid var(--line); border-left: 4px solid var(--brand); border-radius: 6px; padding: 20px 22px; display: grid; gap: 8px; }
.ask b { color: var(--ink); }
</style>
<div class="wrap">
  <header class="stack col">
    <p class="eyebrow">Plan for approval · Homepage hero</p>
    <h1>The operations loop</h1>
    <p>A looping visual that shows, in one glance, how Omnichannel Marketing &amp; Media Operations works: a brief goes in, is planned, built and approved, goes live across channels and events, is measured, and the learning feeds the next brief. Everything runs on the client’s platforms, with Indegene Cortex at the centre and people approving each step.</p>
  </header>

  <section class="stack col" aria-labelledby="story-h">
    <h2 id="story-h">What one loop must say</h2>
    <ol class="story">
      <li><b>A brief comes in</b><span>A campaign starts at Plan (stages 01–03): audiences and journeys.</span></li>
      <li><b>The brand approves the plan</b><span>The first human checkpoint on the track.</span></li>
      <li><b>Build and release</b><span>Platforms ready, content created, campaigns built and checked (04–06).</span></li>
      <li><b>Release approval</b><span>The second checkpoint, before anything reaches an HCP.</span></li>
      <li><b>Run and measure</b><span>Live across email, events and field (07–09), with results measured.</span></li>
      <li><b>Learning feeds the next brief</b><span>The loop closes and the next campaign starts.</span></li>
    </ol>
    <p>Two constants run under the whole loop: Indegene Cortex at the centre, tied to each station, and the client’s platforms as the base it all sits on.</p>
  </section>

  <section class="stack" aria-labelledby="opt-h">
    <h2 id="opt-h" class="col">Styles considered</h2>
    <div class="tbl"><table>
      <thead><tr><th scope="col">Style</th><th scope="col">Expressive</th><th scope="col">Clear at a glance</th><th scope="col">On brand</th><th scope="col">Cost and weight</th><th scope="col">Verdict</th></tr></thead>
      <tbody>
        <tr><td>Flat ring with nodes</td><td><span class="dots">●○○</span></td><td><span class="dots">●●○</span></td><td><span class="dots">●●○</span></td><td>Low</td><td>Too close to the hero you called raw</td></tr>
        <tr><td>Infinity ribbon (two loops)</td><td><span class="dots">●●○</span></td><td><span class="dots">●○○</span></td><td><span class="dots">●●○</span></td><td>Low</td><td>Two loops imply two processes, which is misleading</td></tr>
        <tr><td>Status panel (current)</td><td><span class="dots">●●○</span></td><td><span class="dots">●●○</span></td><td><span class="dots">●●○</span></td><td>Low</td><td>Shows one moment, not how the work flows</td></tr>
        <tr><td>3D render or video</td><td><span class="dots">●●●</span></td><td><span class="dots">●○○</span></td><td><span class="dots">●○○</span></td><td>High, heavy</td><td>The look you rejected as old; slow to load</td></tr>
        <tr class="rec"><td>Isometric operations loop</td><td><span class="dots">●●●</span></td><td><span class="dots">●●●</span></td><td><span class="dots">●●●</span></td><td>Medium, about 10 KB</td><td><b>Recommended</b></td></tr>
      </tbody>
    </table></div>
  </section>

  <section class="stack" aria-labelledby="rec-h">
    <div class="stack col">
      <h2 id="rec-h">Recommended: isometric operations loop</h2>
      <p>A small, dimensional model of the operation, like an architect’s scale model. Three coloured stations sit on a circular track: Plan in blue, Build and release in teal, Run and measure in magenta, matching the coloured blueprint already approved. Campaign tokens travel the loop. Indegene Cortex glows at the centre with ties to each station, and the whole model rests on a disc for the client’s platforms. It is crafted and precise, and it moves, without the old 3D look.</p>
    </div>
    <div class="frame">
      <div class="frame__copy">
        <span class="k">Omnichannel Marketing &amp; Media Operations</span>
        <h4>We run the operations behind HCP campaigns and events.</h4>
        <p>Static sketch of the proposed hero. In the final build the tokens move around the loop.</p>
      </div>
      <div class="frame__art">${sketch}</div>
    </div>
  </section>

  <section class="stack" aria-labelledby="sb-h">
    <h2 id="sb-h" class="col">Motion: one calm 12-second loop</h2>
    <ol class="board">
      <li><small>0–1.2 s · once</small><b>Assemble</b><span>The disc settles, the track draws, the stations rise into place, Cortex lights up.</span></li>
      <li><small>Every 12 s</small><b>Tokens travel</b><span>Three campaign tokens circle the track, 4 seconds apart: a brief, a content card, a send.</span></li>
      <li><small>At each station</small><b>Stations respond</b><span>Plan lifts its brief card. Build stacks content. Run raises channel tiles and its bar chart grows.</span></li>
      <li><small>At each post</small><b>People approve</b><span>As a token passes an approval post, its square briefly turns into a tick.</span></li>
      <li><small>Throughout</small><b>Cortex supports</b><span>The tie to a station brightens while a token is there.</span></li>
      <li><small>Always</small><b>Calm by design</b><span>Slow easing, no flashing, no particles. A pause button stops all motion.</span></li>
    </ol>
  </section>

  <section class="stack col" aria-labelledby="spec-h">
    <h2 id="spec-h">Build spec</h2>
    <ul class="spec">
      <li><b>Placement</b><span>Replaces the status panel in the right column of the homepage hero. At phone width it sits below the headline at full width.</span></li>
      <li><b>Technique</b><span>Inline SVG generated at build time from the lifecycle data, so stage ranges always match. Motion in CSS (tokens follow the track path). No video and no new library. About 10 KB.</span></li>
      <li><b>Colour</b><span>Phase tints from the coloured blueprint. Cyan only for Cortex, ink squares for approvals, magenta only on the Run station. No gradients except Cortex’s soft glow.</span></li>
      <li><b>Type</b><span>Station labels in Nunito Sans: stage range 13 px bold, name 16 px semibold. Live text, never baked into an image.</span></li>
      <li><b>Accessibility</b><span>A pause or play control (the loop runs longer than 5 seconds, so WCAG 2.2.2 requires one). With reduced motion it shows a still frame. A text description covers the whole loop. Motion pauses when off-screen.</span></li>
      <li><b>Honesty</b><span>No numbers, no client names, no fake interface. A caption reads “How the work flows”.</span></li>
    </ul>
  </section>

  <section class="ask col" aria-labelledby="ask-h">
    <h2 id="ask-h">Decisions</h2>
    <p><b>1.</b> Go ahead with the isometric operations loop?</p>
    <p><b>2.</b> Replace the status panel completely, or keep it as a small strip under the loop? I recommend replacing it, to keep the hero lean.</p>
  </section>
</div>`;
writeFileSync('qa-artifacts/loop-plan.html', html);
console.log('ok');
