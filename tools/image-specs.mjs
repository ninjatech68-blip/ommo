// Builds docs/IMAGE-SPECS.md and docs/image-specs.html from one list, so the
// written spec and the shareable page never disagree. node tools/image-specs.mjs
import { writeFileSync } from 'node:fs';

const STYLE = 'Documentary photograph, natural window light, real working environment, people absorbed in the task and never looking at the camera. Cool neutral colour grade (white balance about 5400 K, slight blue in the shadows, blacks lifted toward deep navy #050B1F, saturation reduced about 20%), natural skin tones, moderate contrast, crisp detail. Eye-level camera, moderate depth of field so the setting stays readable. Business-casual clothing in navy, grey, white and stone. Screens show soft-focus, plausible charts and layouts in blues with no legible text.';
const AVOID = 'No logos or brand names, no readable text or numbers, no handshakes or posed smiles, no holograms, glowing interfaces, robots, brains or particles, no 3D renders, no drug names or packaging, no real patients, no tilted angles, vignettes or HDR.';

const HERO = { aspect: '4:3', master: '2400 × 1800', widths: [480, 760, 960, 1520], slot: 'Right-hand column of the page hero. Renders at 440 × 330 CSS px on desktop, 761 × 571 on tablet and 358 × 269 on phones.' };

const IMAGES = [
  { id: 'IMG-02', page: 'Audience & Journey Strategy', url: '/what-we-do/audience-journey-strategy/', file: 'audience-journey', ...HERO,
    scene: 'Three strategists in a small glass-walled meeting room plan HCP segments and journeys. A woman in her 50s with grey hair moves a single cyan sticky note on a whiteboard drawn with simple boxes and arrows; a man in his 30s (East Asian) and a woman in her 20s (Latina) look on, one holding printed segment maps. Overcast daylight. Shot through the open doorway, 40 mm, f/3.2.',
    focus: 'Hands and whiteboard, slightly right of centre.', alt: 'Strategists map an HCP audience journey on a whiteboard with printed segment notes.' },
  { id: 'IMG-03', page: 'Content & MLR Operations', url: '/what-we-do/content-mlr-operations/', file: 'content-review', ...HERO,
    scene: 'A medical reviewer (a man in his 50s, glasses, light-blue shirt) annotates a draft email layout on a monitor with a stylus; comment marks on screen are blurred shapes. Printed proofs with pen marks lie beside the keyboard. Soft window light from the left, quiet grey wall behind. 50 mm, f/2.8, focus on the stylus hand and his profile.',
    focus: 'Stylus hand and face in profile, centre-right.', alt: 'A medical reviewer annotates a draft HCP email on screen beside printed proofs.' },
  { id: 'IMG-04', page: 'Campaign Operations & Activation', url: '/what-we-do/campaign-operations/', file: 'campaign-qa', ...HERO,
    scene: 'A campaign specialist (a woman in her 30s, Middle Eastern, dark cardigan) checks an email render on a laptop and a phone side by side. A second monitor shows a soft-focus checklist and a calendar grid in blue tones. Tidy desk, one small magenta pen. Window light. 35 mm, f/3.5, three-quarter view from behind her shoulder so screens read as shapes.',
    focus: 'Phone and hand, centre.', alt: 'A campaign specialist checks an email build on a laptop and phone before release.' },
  { id: 'IMG-05', page: 'Field & Virtual Engagement', url: '/what-we-do/field-virtual-engagement/', file: 'virtual-rep', ...HERO,
    scene: 'A virtual representative (a man in his 40s, navy polo, slim headset) speaks on a video call in a quiet, sound-treated booth, one hand lightly gesturing. On screen, small and out of focus, a model healthcare professional in a white coat in a clinic office. Warm desk lamp balanced with cool daylight. 50 mm, f/2.8, over the shoulder from the side.',
    focus: 'His face in profile, left of centre.', alt: 'A virtual representative speaks with a healthcare professional over a video call.' },
  { id: 'IMG-06', page: 'Platform Integration & Automation', url: '/what-we-do/platform-integration-automation/', file: 'platform-engineers', ...HERO,
    scene: 'Two platform engineers (a woman in her 30s, South Asian; a man in his 40s, East Asian) at a standing desk review a data-flow diagram on a large monitor: plain blue boxes and connecting lines on white, no labels. One holds a laptop with soft-focus configuration screens. Bright room, white wall. 35 mm, f/4.',
    focus: 'Between the two people, centre.', alt: 'Two engineers review a data integration diagram connecting campaign systems.' },
  { id: 'IMG-07', page: 'Measurement & Analytics', url: '/what-we-do/measurement-analytics/', file: 'analyst-review', ...HERO,
    scene: 'An analyst (a woman in her 40s, Black, short natural hair, charcoal blazer) studies a monitor showing two clean line charts that gently diverge, one blue and one grey, with no axis labels. A colleague’s hand points to a printed chart on the desk. Late-afternoon window light. 50 mm, f/3.2, side angle.',
    focus: 'Her face and the screen, centre-right.', alt: 'An analyst compares test and control results on a monitor with a colleague.' },
  { id: 'IMG-08', page: 'EventOps', url: '/eventops/', file: 'webinar-desk', ...HERO,
    scene: 'A producer (a man in his 30s, Latino, black tee, slim headset) runs a live HCP webinar from a small studio control desk: three monitors show a soft-focus speaker feed, a question queue and a run-of-show; one hand rests on a compact audio mixer. Behind, out of focus, a presenter set with a soft key light and plain navy backdrop. Light from the screens kept neutral. 35 mm, f/2.8, behind and to the side.',
    focus: 'Hands and screens, centre.', alt: 'A producer runs a live HCP webinar from a control desk with speaker and question feeds.' },
  { id: 'IMG-10', page: 'AI & Cortex', url: '/ai/', file: 'ai-review', ...HERO,
    scene: 'A content operations lead (a woman in her 30s, East Asian, glasses, white shirt) compares two email variants side by side on a monitor. A narrow side panel shows a short list of blurred lines with small check marks; her cursor hovers over a button shape. A printed brand guideline lies by the keyboard. Calm daylight, white and grey room. 50 mm, f/3.2, side angle. Ordinary and focused, not futuristic.',
    focus: 'Her face and the screen, centre-right.', alt: 'A content lead reviews AI-drafted email variants against checkpoints before approving them.' },
  { id: 'IMG-11', page: 'Who we serve: Pharmaceuticals', url: '/who-we-serve/pharmaceuticals/', file: 'pharma-lab', ...HERO,
    scene: 'Two scientists in white coats and safety glasses (one in their 50s, one in their 30s) talk beside a bench of unbranded analytical instruments in a modern quality-control lab, seen through a glass wall. Ordered lines, daylight-balanced overhead light. 35 mm, f/5.6.',
    focus: 'The two scientists, centre-right.', alt: 'Scientists talk beside analytical instruments in a pharmaceutical quality-control lab.' },
  { id: 'IMG-12', page: 'Who we serve: Animal health', url: '/who-we-serve/animal-health/', file: 'vet-clinic', ...HERO,
    scene: 'In a small veterinary consult room, a veterinarian (a man in his 40s, South Asian, navy scrubs) gently examines a calm Labrador on a steel table while a vet nurse (a woman in her 30s) checks a tablet. Natural window light, pale walls. 35 mm, f/3.5.',
    focus: 'Vet, nurse and dog, centre.', alt: 'A veterinarian and nurse examine a calm dog in a clinic consult room.' },
  { id: 'IMG-13', page: 'Who we serve: Emerging biotech', url: '/who-we-serve/emerging-biotech/', file: 'biotech-team', ...HERO,
    scene: 'In a small biotech lab-office, two commercial leads (a woman in her 30s; a man in his 40s, Black) talk over a laptop in the foreground. Behind a glass partition, a scientist works at a biosafety cabinet. Exposed concrete, a few plants, daylight. 35 mm, f/4.',
    focus: 'The two leads, left of centre, lab visible behind.', alt: 'Biotech leaders talk at a laptop with a working lab visible behind the glass.' },
  { id: 'IMG-14', page: 'Who we serve: Medical devices & diagnostics', url: '/who-we-serve/medtech-diagnostics/', file: 'device-bench', ...HERO,
    scene: 'An engineer (a woman in her 40s, Latina, lab coat over a sweater) inspects a small unbranded handheld diagnostic device under a magnifier lamp, with a second prototype and calipers on an ESD mat. Clean workshop, soft overhead light. 50 mm, f/3.2, close-mid shot.',
    focus: 'Device and hands, centre.', alt: 'An engineer inspects a handheld diagnostic device prototype at a workbench.' },
  { id: 'IMG-15', page: 'How we work', url: '/how-we-work/', file: 'delivery-standup', ...HERO,
    scene: 'A morning delivery stand-up: six people of mixed ages and backgrounds in a loose half-circle beside a wall board of blank cards (mostly white and blue, one magenta). The delivery lead (a man in his 50s) talks while others listen, one holding a coffee, one a tablet. Daylight office. 35 mm, f/4, slightly elevated.',
    focus: 'The lead, centre-right, group around him.', alt: 'A delivery team holds a morning stand-up beside a planning board.' },
  { id: 'IMG-01', page: 'Social share source (used only to make IMG-16)', url: '—', file: 'operations-floor', aspect: '16:9', master: '3840 × 2160', widths: [1200], slot: 'Not placed on a page. Source photo for the social share card.',
    scene: 'On a bright open-plan operations floor, a woman in her 40s (South Asian, navy knit top) and a man in his 30s (Black, grey shirt) stand at a large wall monitor showing soft-focus blue bar and line charts. She points with a pen; he holds a tablet; they are mid-conversation. Colleagues blurred at desks behind. 35 mm, f/4. Keep the left 50% calm (pale wall and window) for the share-card title.',
    focus: 'The pair at 70% across, 45% down. Left half quiet.', alt: 'Two operations colleagues discuss campaign charts on a large monitor in an open office.' },
];

const OG = {
  id: 'IMG-16', page: 'Social share card (all pages)', file: 'og-default', size: '1200 × 630 px (master 2400 × 1260)', format: 'JPEG, quality 85, under 300 KB, sRGB',
  layout: [
    'Background: IMG-01, cropped to 1.91:1 with the people in the right 45%.',
    'Overlay: a left-to-right fade from #050B1F at 85% opacity (left edge) to 0% at 60% across. Flat colour fade only.',
    'Logo: Indegene logo, white version, 40 px tall, top-left at 72 px from the left and top edges.',
    'Title: "Omnichannel Marketing & Media Operations" in Outfit Medium (500), 60 px, line height 1.1, white, maximum two lines, left-aligned at 72 px, vertically centred.',
    'Line under the title: "A practice of Indegene" in Nunito Sans SemiBold (600), 26 px, #C3CDE0, 20 px below the title.',
    'Keyline: 64 × 4 px bar in #00C0F3, 24 px above the title.',
    'Safe area: keep all text inside the central 1080 × 560 px. Nothing else on the card: no figures, no buttons, no slogans.',
  ],
  alt: 'Indegene Omnichannel Marketing & Media Operations: an operations team reviewing campaign charts.',
};

const fileNames = (im) => im.widths.map((w) => `img-${im.id.slice(4)}-${im.file}-${w}.avif / .webp / .jpg`);

// ---- Markdown ----
let md = `# Image production specs\n\nIndegene Omnichannel Marketing & Media Operations website · 6 October 2026 · Supersedes the image list in IMAGE-BRIEF.md (art direction and ethics rules there still apply).\n\nThese are the images the site uses now. Each page hero has one photograph in its right-hand column. Heroes on other pages stay typographic, and the homepage hero is a coded panel, not an image.\n\n## Rules for every image\n\n| Item | Spec |\n|---|---|\n| Style | ${STYLE} |\n| Never show | ${AVOID} |\n| Text in images | None. All page text is live HTML. The only image with text is the social share card (IMG-16), which has its own font spec. |\n| Master | 16-bit TIFF or PNG, sRGB embedded. Keep the RAW file, or the generation prompt and seed. |\n| Delivery | AVIF (q 60–65), WebP (q 78) and progressive JPEG (q 80), all sRGB, with EXIF stripped except colour profile and copyright. |\n| File size caps | 1520 w: AVIF 160 KB, WebP 220 KB, JPEG 300 KB. 960 w: 80/110/150 KB. 760 w: 60/85/115 KB. 480 w: 30/45/60 KB. |\n| Naming | \`img-NN-<subject>-<width>.<ext>\`, lower case, hyphenated. Never "oco". |\n| People | Model releases for anyone identifiable. AI-generated people only with written approval from Indegene communications and legal. Check every generated image for errors in hands, eyes, teeth, glasses and screens. |\n\n`;
md += `## Page photographs (4:3)\n\nAll page photographs share one slot: ${HERO.slot} Deliver widths ${HERO.widths.join(', ')} px from a ${HERO.master} px master. Keep the subject inside the central 90%; the slot never crops the image.\n\n`;
for (const im of IMAGES) {
  md += `### ${im.id} · ${im.page}\n\n- **Page:** ${im.url}\n- **Aspect and size:** ${im.aspect}, master ${im.master} px, delivery widths ${im.widths.join(', ')} px\n- **Files:** ${fileNames(im).join('; ')}\n- **Scene:** ${im.scene}\n- **Focal point:** ${im.focus}\n- **Alt text:** ${im.alt}\n- **Generation prompt:** ${im.scene} ${STYLE} ${AVOID}\n\n`;
}
md += `## ${OG.id} · ${OG.page}\n\n- **Size:** ${OG.size}\n- **Format:** ${OG.format}\n- **File:** img-16-${OG.file}-1200.jpg\n${OG.layout.map((l) => `- ${l}`).join('\n')}\n- **Alt text (og:image:alt):** ${OG.alt}\n`;
writeFileSync('docs/IMAGE-SPECS.md', md);

// ---- HTML (published as a shareable page) ----
const e = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const card = (im) => `<article class="im" id="${im.id.toLowerCase()}">
  <div class="im__frame im__frame--${im.aspect === '4:3' ? 'r43' : 'r169'}" role="img" aria-label="Placeholder showing the ${e(im.aspect)} frame and focal point for ${e(im.id)}"><span class="im__ratio">${e(im.aspect)}</span><span class="im__focus">${e(im.focus)}</span></div>
  <div class="im__body">
    <p class="im__id">${e(im.id)}</p>
    <h3>${e(im.page)}</h3>
    <dl>
      <div><dt>Page</dt><dd>${e(im.url)}</dd></div>
      <div><dt>Size</dt><dd>${e(im.aspect)} · master ${e(im.master)} px · delivery ${im.widths.join(', ')} px</dd></div>
      <div><dt>Scene</dt><dd>${e(im.scene)}</dd></div>
      <div><dt>Alt text</dt><dd>${e(im.alt)}</dd></div>
      <div><dt>Files</dt><dd><code>${e(`img-${im.id.slice(4)}-${im.file}-<width>.avif|webp|jpg`)}</code></dd></div>
    </dl>
    <details><summary>Generation prompt</summary><p class="im__prompt">${e(`${im.scene} ${STYLE} ${AVOID}`)}</p></details>
  </div>
</article>`;
const html = `<title>Image Production Specs</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600&family=Nunito+Sans:opsz,wght@6..12,400;6..12,600;6..12,700&display=swap">
<style>
/* Layout: a production sheet. Rules first, then one card per image with its frame drawn to the true aspect ratio. */
:root { --bg: #F6F8FB; --surface: #FFFFFF; --ink: #0B1630; --text: #3D4A63; --muted: #5B6780; --line: #D9E0EB; --brand: #004E9D; --tint: #EAF2FB; --frame: #E3EAF4; --display: "Outfit", "Segoe UI", system-ui, sans-serif; --body: "Nunito Sans", "Segoe UI", system-ui, sans-serif; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { color-scheme: dark; --bg: #0B1120; --surface: #121A2E; --ink: #EEF2F9; --text: #C3CDE0; --muted: #A2AFC7; --line: #263252; --brand: #7FB7F0; --tint: #16233F; --frame: #1A2742; } }
:root[data-theme="dark"] { color-scheme: dark; --bg: #0B1120; --surface: #121A2E; --ink: #EEF2F9; --text: #C3CDE0; --muted: #A2AFC7; --line: #263252; --brand: #7FB7F0; --tint: #16233F; --frame: #1A2742; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--text); font: 15.5px/1.6 var(--body); padding-inline: 20px; }
.wrap { max-width: 1040px; margin: 0 auto; padding-block: 44px 88px; display: grid; gap: 40px; }
h1, h2, h3 { font-family: var(--display); color: var(--ink); margin: 0; font-weight: 500; text-wrap: balance; }
h1 { font-size: clamp(1.9rem, 1.5rem + 1.6vw, 2.5rem); line-height: 1.15; }
h2 { font-size: 1.45rem; } h3 { font-size: 1.15rem; line-height: 1.3; }
p { margin: 0; max-width: 70ch; }
.eyebrow { font-weight: 700; font-size: .875rem; color: var(--brand); }
.stack { display: grid; gap: 12px; }
.rules { width: 100%; border-collapse: collapse; background: var(--surface); border: 1px solid var(--line); border-radius: 6px; overflow: hidden; }
.rules th, .rules td { text-align: left; vertical-align: top; padding: 12px 14px; border-bottom: 1px solid var(--line); font-size: .9375rem; }
.rules th { width: 11rem; color: var(--ink); font-weight: 700; }
.tbl { overflow-x: auto; }
.cards { display: grid; gap: 16px; }
.im { display: grid; gap: 18px; background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 18px; }
@media (min-width: 760px) { .im { grid-template-columns: 260px minmax(0, 1fr); } }
.im__frame { position: relative; background: repeating-linear-gradient(135deg, var(--frame) 0 10px, transparent 10px 20px); border: 1px dashed var(--muted); border-radius: 4px; display: grid; place-items: center; padding: 12px; text-align: center; align-self: start; }
.im__frame--r43 { aspect-ratio: 4 / 3; } .im__frame--r169 { aspect-ratio: 16 / 9; }
.im__ratio { position: absolute; top: 8px; left: 10px; font-weight: 700; font-size: .8125rem; color: var(--brand); }
.im__focus { font-size: .8125rem; color: var(--text); max-width: 22ch; }
.im__body { display: grid; gap: 10px; min-width: 0; }
.im__id { font-weight: 700; font-size: .8125rem; color: var(--brand); }
dl { margin: 0; display: grid; gap: 8px; }
dl div { display: grid; grid-template-columns: 6rem minmax(0, 1fr); gap: 10px; }
@media (max-width: 520px) { dl div { grid-template-columns: 1fr; gap: 0; } }
dt { font-weight: 700; color: var(--ink); font-size: .875rem; }
dd { margin: 0; font-size: .9375rem; }
code { font-size: .8125rem; overflow-wrap: anywhere; background: var(--tint); padding: 1px 6px; border-radius: 4px; }
details { border-top: 1px solid var(--line); padding-top: 10px; }
summary { cursor: pointer; font-weight: 700; color: var(--brand); }
.im__prompt { margin-top: 8px; font-size: .875rem; background: var(--tint); padding: 12px 14px; border-radius: 6px; max-width: none; }
.og { display: grid; gap: 18px; background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 18px; }
.og__mock { aspect-ratio: 1200 / 630; max-width: 600px; width: 100%; border-radius: 4px; position: relative; overflow: hidden; background: linear-gradient(90deg, rgba(5,11,31,.92) 0%, rgba(5,11,31,.55) 45%, rgba(5,11,31,0) 60%), repeating-linear-gradient(135deg, #2A3B5C 0 12px, #23324F 12px 24px); color: #fff; }
.og__logo { position: absolute; left: 6%; top: 11.4%; font: 700 12px/1 var(--body); letter-spacing: .02em; }
.og__key { position: absolute; left: 6%; top: 36%; width: 5.3%; height: .63%; background: #00C0F3; }
.og__t { position: absolute; left: 6%; top: 40%; width: 46%; font: 500 clamp(14px, 2.6vw, 30px)/1.1 var(--display); }
.og__s { position: absolute; left: 6%; top: 66%; font: 600 clamp(8px, 1.1vw, 13px)/1.2 var(--body); color: #C3CDE0; }
.og__safe { position: absolute; left: 5%; right: 5%; top: 5.6%; bottom: 5.6%; border: 1px dashed rgba(255,255,255,.45); }
.og ul { margin: 0; padding-left: 1.1em; display: grid; gap: 6px; font-size: .9375rem; }
.foot { font-size: .875rem; color: var(--muted); }
</style>
<div class="wrap">
  <header class="stack">
    <p class="eyebrow">For the image team · Indegene Omnichannel Marketing &amp; Media Operations website</p>
    <h1>Image production specs</h1>
    <p>Everything needed to create the site’s photographs: what each image shows, its frame, sizes, files and alt text, plus a ready-to-paste generation prompt. ${IMAGES.length - 1} page photographs, one source photo and one social share card.</p>
  </header>
  <section class="stack" aria-labelledby="rules-h">
    <h2 id="rules-h">Rules for every image</h2>
    <div class="tbl"><table class="rules"><tbody>
      <tr><th scope="row">Style</th><td>${e(STYLE)}</td></tr>
      <tr><th scope="row">Never show</th><td>${e(AVOID)}</td></tr>
      <tr><th scope="row">Text in images</th><td>None. All page text is live HTML. Only the share card (IMG-16) has text, with its own font spec below.</td></tr>
      <tr><th scope="row">Page photo frame</th><td>4:3. ${e(HERO.slot)} Master ${HERO.master} px. Deliver ${HERO.widths.join(', ')} px wide. Keep the subject inside the central 90%; the slot never crops.</td></tr>
      <tr><th scope="row">Formats</th><td>Master: 16-bit TIFF or PNG, sRGB. Delivery: AVIF (q 60–65), WebP (q 78), progressive JPEG (q 80), sRGB, EXIF stripped except colour profile and copyright.</td></tr>
      <tr><th scope="row">File size caps</th><td>1520 w: AVIF 160 KB · WebP 220 KB · JPEG 300 KB. 960 w: 80 / 110 / 150 KB. 760 w: 60 / 85 / 115 KB. 480 w: 30 / 45 / 60 KB.</td></tr>
      <tr><th scope="row">Naming</th><td><code>img-NN-subject-width.ext</code>, lower case, hyphenated. Never use “oco”.</td></tr>
      <tr><th scope="row">People and approvals</th><td>Model releases for anyone identifiable. AI-generated people only with written approval from Indegene communications and legal. Check generated images for errors in hands, eyes, teeth, glasses and screens.</td></tr>
    </tbody></table></div>
  </section>
  <section class="stack" aria-labelledby="pages-h">
    <h2 id="pages-h">Page photographs</h2>
    <div class="cards">${IMAGES.filter((i) => i.aspect === '4:3').map(card).join('')}</div>
  </section>
  <section class="stack" aria-labelledby="og-h">
    <h2 id="og-h">Social share card</h2>
    <div class="cards">${card(IMAGES.find((i) => i.id === 'IMG-01'))}
    <article class="og" id="img-16">
      <div class="og__mock" role="img" aria-label="Layout sketch of the share card: logo top left, cyan keyline, two-line title, one supporting line, photo on the right."><span class="og__logo">Indegene logo (white)</span><span class="og__key"></span><span class="og__t">Omnichannel Marketing &amp; Media Operations</span><span class="og__s">A practice of Indegene</span><span class="og__safe" aria-hidden="true"></span></div>
      <div class="im__body"><p class="im__id">IMG-16</p><h3>${e(OG.page)}</h3>
        <dl><div><dt>Size</dt><dd>${e(OG.size)}</dd></div><div><dt>Format</dt><dd>${e(OG.format)}</dd></div><div><dt>File</dt><dd><code>img-16-${OG.file}-1200.jpg</code></dd></div><div><dt>Alt text</dt><dd>${e(OG.alt)}</dd></div></dl>
        <ul>${OG.layout.map((l) => `<li>${e(l)}</li>`).join('')}</ul></div>
    </article></div>
  </section>
  <p class="foot">Art direction, ethics and casting rules in full: docs/IMAGE-BRIEF.md in the site repository. The homepage hero is a coded panel, not an image.</p>
</div>`;
writeFileSync('docs/image-specs.html', html);
console.log(`wrote ${IMAGES.length + 1} specs`);
