// Review-only: writes ../index.html (and ../kit.css), a static mockup of three home page variations.
// All copy and figures are read from content/*.json, or copied verbatim from src/templates/pages-home.mjs,
// so nothing is retyped from memory or invented. The "How it runs" drawing is built with the real diagram kit
// (src/templates/bp.mjs ksvg), using the same geometry as drawings.mjs homeRun() but on the light ground.
// The output has no scripts and loads only local files, so it works over file://.
// Each variation is drawn twice: a desktop frame and a 390 px phone frame. Layout switches with container
// queries on .site, so the phone frame shows the real phone layout inside a desktop page.
import fs from 'node:fs';
import path from 'node:path';
import { ksvg } from '../../../../src/templates/bp.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../../..');
const OUT = path.resolve(import.meta.dirname, '../index.html');
const J = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', f), 'utf8'));
const L = (x) => (Array.isArray(x) ? x : Object.values(x).find(Array.isArray) || Object.values(x));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const offer = J('offer.json');
const cred = J('credentials.json');
const site = J('site.json');
const services = L(J('services.json'));
const industries = L(J('industries.json'));
const cases = L(J('case-studies.json'));
const life = J('lifecycle.json');
const caseBy = (slug) => cases.find((k) => k.slug === slug);
const WORD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// ---------- copy taken verbatim from src/templates/pages-home.mjs ----------
const HOME = {
  kicker: 'Omnichannel Marketing &amp; Media Operations',
  lede: 'For life sciences brands, we plan, run and measure omnichannel campaigns, events and media, with results measured in prescriptions and ROI.',
  shifts: [
    ['Always-on replaces the campaign wave', 'Engagement now happens between waves: after a webinar, between rep visits, in a patient’s first weeks on therapy.', 'We run campaigns and events as one continuous operation.'],
    ['Patients matter as much as HCPs', 'Journeys now span physicians, nurses and the patients they treat.', 'One team runs HCP and patient programs on the same controls.'],
    ['AI does more of the work. People still decide.', 'Models can now draft content, suggest timing and route tasks.', 'Indegene Cortex helps draft and route the work. Your teams approve content and journeys before they go live.'],
    ['Compliance moves into the workflow', 'Speed only helps if every asset stays approved and traceable.', 'Checks are built into the build and release workflow, not added at the end.'],
  ],
  entity: 'Omnichannel Marketing &amp; Media Operations (OMMO) is Indegene’s practice for planning, running and measuring the campaigns, events and media behind life sciences brands, inside the platforms they already use.',
  runLines: ['Every release goes through the same defined checks.', 'People approve content and journeys before they reach an HCP or patient.', 'Indegene Cortex helps draft and route the work. <span>Your teams decide.</span>'],
  platforms: 'Salesforce · Adobe · Microsoft · Infobip · Cvent · Zoom · Microsoft Teams · ON24 · SpotMe',
  tm: 'Product names are trademarks of their respective owners. Their use does not imply endorsement by, or partnership with, those companies unless stated.',
  runScope: 'Every release line passes the same checks, and a person on your side approves before anything reaches an HCP or patient. Gates shown are a typical set; the checklist follows each client’s SOP.',
};

// ---------- proof: the four "why" differences (credentials.json whyOmmo), each with its case figure ----------
const WHY = cred.whyOmmo.map((d) => {
  const k = caseBy(d.case);
  // The headline figure that matches the proof line already shown on the home page.
  const fig = k.headline.find((h) => d.proof.replace(/,/g, '').includes(h.value.replace(/[>,]/g, ''))) || k.headline[0];
  return { name: d.name, text: d.text, value: fig.value, label: fig.label, caseTitle: k.cardTitle };
});
// V3 strip: the featured home result plus three more headline figures that the home page already carries.
const STRIP = [
  ['urology-whitespace-primary-care', '1.9x'],
  ['type-2-diabetes-nbrx-whitespace', '$23M'],
  ['white-space-npp-mature-respiratory', '3,335'],
  ['campaign-operations-hub-european-markets', '25+'],
].map(([slug, v]) => { const k = caseBy(slug); const h = k.headline.find((x) => x.value === v); return { value: h.value, label: h.label, src: k.cardTitle }; });

// ---------- V2 ledger rows: values already used by the live About and RFP ledgers ----------
const LEDGER = [
  ['What it runs', `${cap(WORD[services.length])} services · ${WORD[life.stages.length]} lifecycle stages · ${WORD[life.phases.length]} phases`],
  ['Programs', `<b class="fig">${cases.length}</b> published, each with measured outcomes`],
  ['Parent company', `Indegene<span class="ledger__src">${esc(cred.stats[0].value)} ${esc(cred.stats[0].label)}</span>`],
];

// ---------- small parts ----------
const ARROW = '<svg class="i-arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg>';
const PLUS = '<svg class="i-plus" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg>';
const CHEV = '<svg class="i-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
const btn = (label, v = 'primary', arrow = true) => `<a class="btn btn--${v}" href="#">${label}${arrow ? ARROW : ''}</a>`;
const link = (label) => `<a class="lnk" href="#">${label}${ARROW}</a>`;

const header = () => `<header class="sh"><div class="w sh__in">
  <a class="sh__brand" href="#"><img src="img/logo.webp" alt="Omnichannel Marketing &amp; Media Operations" width="978" height="193"></a>
  <span class="sh__endorse">a practice of <b>Indegene</b></span>
  <nav class="sh__nav" aria-label="Main"><a href="#">What we do ${CHEV}</a><a href="#">AI &amp; Cortex</a><a href="#">Who we serve ${CHEV}</a><a href="#">How we work</a><a href="#">Case studies</a></nav>
  <a class="btn btn--primary btn--sm sh__cta" href="#">Talk to our team</a>
  <span class="sh__menu" aria-hidden="true"><i></i><i></i><i></i></span>
</div></header>`;

const statement = (soft = 'hero__soft') => `<h1 class="stmt"><span>Every campaign,</span> <span class="${soft}">every event,</span> <strong>run well.</strong></h1>`;

const HERO = {
  video: () => `<section class="hv" aria-label="Hero">
  <div class="hv__media" aria-hidden="true"><img src="img/hero-poster.webp" alt="" width="1280" height="720"></div>
  <div class="w hv__in"><div class="hv__copy">
    <p class="kick kick--dark">${HOME.kicker}</p>
    ${statement()}
    <p class="lede">${HOME.lede}</p>
    <div class="acts">${btn('Talk to our team', 'light')}${btn('See how we work', 'ghost-dark', false)}</div>
  </div></div>
  <p class="hv__note">Live: the current muted video loop. Poster frame shown.</p>
</section>`,
  light: () => `<section class="hl" aria-label="Hero">
  <div class="w hl__in">
    <div class="hl__copy">
      <p class="kick">${HOME.kicker}</p>
      ${statement()}
      <p class="lede">${HOME.lede}</p>
      <div class="acts">${btn('Talk to our team')}${btn('See how we work', 'ghost', false)}</div>
    </div>
    <div class="ledger" role="group" aria-label="At a glance"><p class="ledger__k">At a glance</p><dl>${LEDGER.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>
  </div>
  <div class="w rule" aria-hidden="true"><span></span></div>
</section>`,
  type: () => `<section class="ht" aria-label="Hero">
  <div class="w ht__in">
    <p class="kick kick--dark">${HOME.kicker}</p>
    ${statement()}
    <div class="ht__row"><p class="lede">${HOME.lede}</p><div class="acts">${btn('Talk to our team', 'light')}${btn('See how we work', 'ghost-dark', false)}</div></div>
  </div>
  <div class="w"><ul class="strip" aria-label="Reported results">${STRIP.map((s) => `<li><span class="strip__v">${esc(s.value)}</span><span class="strip__l">${esc(s.label)}</span><span class="strip__s">${esc(s.src)}</span></li>`).join('')}</ul>
  <p class="strip__note">Reported results from published programs. Clients are not named for confidentiality.</p></div>
</section>`,
};

// The owner-protected "What we do" panels: drawn as they render today (group 01 open, three closed pills).
const panels = () => `<div class="offer">${offer.groups.map((g, i) => `
  <div class="offer__item${i === 0 ? ' is-open' : ''}">
    <h3 class="offer__h"><span class="offer__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span class="offer__label">${esc(g.name)}</span>${PLUS}</h3>
    <ul class="offer__cards">${g.items.map((it) => `<li><a class="ocard${it.kind ? ` ocard--${it.kind}` : ''}" href="#"><span class="ocard__eb">${esc(it.eyebrow)}</span><span class="ocard__t">${esc(it.title)}</span>${ARROW}</a></li>`).join('')}</ul>
  </div>`).join('')}
</div>`;

const SEC = {
  shifts: () => `<section class="sec" aria-label="What’s changing"><div class="w split">
  <div class="split__head"><p class="kick">What’s changing</p><h2>The shifts shaping marketing and media operations.</h2></div>
  <div class="acc">${HOME.shifts.map(([t, what, us], i) => `<details class="acc__i"${i === 0 ? ' open' : ''}><summary><span>${esc(t)}</span>${CHEV}</summary><div class="acc__b"><p>${esc(what)}</p><p class="acc__us">${esc(us)}</p></div></details>`).join('')}</div>
</div></section>`,
  panels: (mist = true) => `<section class="sec${mist ? ' sec--mist' : ''}" aria-label="What we do"><div class="w">
  <p class="kick">What we do</p><h2 class="h2--wide">One team runs the whole operation.</h2>
  <p class="body">${HOME.entity}</p>
  ${panels()}
  <p class="foot">${link('Explore what we do')}</p>
</div></section>`,
  why: (full = true) => `<section class="sec" aria-label="${full ? 'Why teams choose us' : 'Proof'}"><div class="w">
  <div class="split split--head"><div><p class="kick">${full ? 'Why teams choose us' : 'Proof'}</p><h2>Four differences, each shown in a published case.</h2></div><p class="split__aside">Clients are not named for confidentiality.</p></div>
  <ul class="pcards">${WHY.map((d) => `<li class="pcard">
    <p class="pcard__v">${esc(d.value)}</p><p class="pcard__l">${esc(d.label)}</p>
    <h3>${esc(d.name)}</h3>${full ? `<p class="pcard__p">${esc(d.text)}</p>` : ''}
    <p class="pcard__src">${link(esc(d.caseTitle))}</p>
  </li>`).join('')}</ul>
  ${full ? '' : `<p class="foot">${link('All case studies')}</p>`}
</div></section>`,
  run: (opts = {}) => `<section class="sec sec--mist" aria-label="How it runs"><div class="w">
  <div class="split split--head"><div><p class="kick">How it runs</p><h2>Always on, with every release approved.</h2></div><p class="split__aside">${esc(HOME.runLines[0])}</p></div>
  <figure class="kfig"><div class="kfig__frame">${RUN_D()}${RUN_M()}</div><figcaption><b>How every release runs</b> ${esc(HOME.runScope)}</figcaption></figure>
  <ul class="runl">${HOME.runLines.slice(1).map((l) => `<li>${l}</li>`).join('')}<li>${HOME.platforms}<small>${esc(HOME.tm)}</small></li></ul>
  <div class="acts">${btn('See how we work', 'ghost', false)}${opts.team ? link('Your engagement manager, orchestrators and liaisons') : ''}</div>
</div></section>`,
  cta: () => `<section class="cta" aria-label="Call to action"><div class="w cta__in"><h2>Tell us what you need to run.</h2><div class="acts">${btn('Talk to our team', 'light')}${btn('Planning an RFP?', 'ghost-dark', false)}</div></div></section>`,
};

const footer = () => `<footer class="ft"><div class="w">
  <div class="ft__top"><p class="ft__endorse"><span>Omnichannel Marketing &amp; Media Operations</span>A practice of <a href="#">Indegene</a>, the AI-native operating partner for modern life sciences.</p><p class="ft__pos">${esc(site.positioning)}</p></div>
  <div class="ft__cols">
    <div><p class="ft__h">What we do</p><ul>${services.map((s) => `<li>${esc(s.name)}</li>`).join('')}<li>AI &amp; Cortex</li></ul></div>
    <div><p class="ft__h">Who we serve</p><ul><li>Overview</li>${industries.map((i) => `<li>${esc(i.name)}</li>`).join('')}</ul></div>
    <div><p class="ft__h">Practice</p><ul><li>How we work</li><li>Case studies</li><li>About</li><li>Trust Center</li><li>Planning an RFP?</li><li>Contact</li></ul></div>
  </div>
  <div class="ft__legal"><span>© 2026 Indegene. All rights reserved.</span><span>Privacy Policy · Cookie Policy · Accessibility · Cookie settings</span></div>
</div></footer>`;

// ---------- the light "How it runs" drawing: homeRun() geometry, light ground, real kit ----------
const HR_LINES = [['email', 'Email'], ['web', 'Web and portals'], ['paid', 'Media'], ['events', 'Events']];
const HR_GATES = [['G1', 'Proof'], ['G2', ['Render', 'and QA']], ['G3', 'Consent']];
const RUN_D = () => ksvg(1260, 252, (K) => [
  K.group(K.kk(0, 22, 'Every release')),
  ...HR_LINES.map(([ic, t], i) => K.chip(0, 40 + i * 48, 168, ic, t)),
  K.merge(168, HR_LINES.map((_, i) => 57 + i * 48), 190, 129, 212),
  K.step(214, 83, 196, 92, 'Build', ['Indegene Cortex helps', 'draft and route'], { phase: 'build', icon: 'spark' }),
  K.zone(440, 30, 500, 210, { kind: 'gate', rx: 18, label: 'Same checks, every release', pad: 22, ly: 30 }),
  K.active('M410 129H1000', K.grad('hr', 410, 0, 1000, 0)),
  K.at(6),
  ...HR_GATES.map(([code, label], i) => K.gate(516 + i * 112, 129, code, { r: 26, label })),
  K.check(860, 129, 46, { label: 'People approve', sub: 'Your teams decide', ty: 196 }),
  K.output(1002, 94, 258, 70, ['HCP and patient', 'channels'], [], { icon: 'audience', mark: false }),
].join('')).replace('class="k-svg ', 'class="k-svg k-svg--d ');
let mH = 0;
const RUN_M = () => ksvg(340, 9999, (K) => {
  const out = [K.group(K.kk(0, 16, 'Every release'))];
  HR_LINES.forEach(([ic, t], i) => out.push(K.chip(i % 2 ? 174 : 0, 30 + Math.floor(i / 2) * 44, 166, ic, t)));
  out.push(K.flow('M170 118V140'));
  out.push(K.step(0, 144, 340, 70, 'Build', 'Indegene Cortex helps draft and route', { phase: 'build', icon: 'spark' }));
  const z = 240;
  out.push(K.zone(0, z, 340, 300, { kind: 'gate', vertical: true, label: 'Same checks, every release', pad: 18, ly: 28 }));
  out.unshift(K.active(`M40 214V${z + 330}`, K.grad('hrm', 0, z, 0, z + 300, [['0', '#00C0F3'], ['1', '#ED0677']])));
  HR_GATES.forEach(([code, label], i) => out.push(K.gate(40, z + 76 + i * 62, code, { r: 18, label: [].concat(label).join(' '), pos: 'right' })));
  out.push(K.check(40, z + 76 + 3 * 62, 34, { pos: 'right', label: 'People approve', sub: 'Your teams decide', small: true }));
  out.push(K.output(0, z + 332, 340, 60, 'HCP and patient channels', [], { icon: 'audience', mark: false }));
  mH = z + 396;
  return out.join('');
}).replace('viewBox="0 0 340 9999"', () => `viewBox="0 0 340 ${mH}"`).replace('class="k-svg ', 'class="k-svg k-svg--m ');

// kit.css: the kit's type roles, copied from the live stylesheet so the drawing uses the approved roles.
const kitCss = fs.readFileSync(path.join(ROOT, 'src/assets/css/v5-kit.css'), 'utf8');
const roles = kitCss.slice(kitCss.indexOf('.k-svg text'), kitCss.indexOf('/* Midnight variant'));
fs.writeFileSync(path.resolve(import.meta.dirname, '../kit.css'), `/* Copied from src/assets/css/v5-kit.css (type roles inside kit drawings) by scripts/build-mockup.mjs. */\n${roles}`);

// ---------- the three variations ----------
const VARS = [
  { id: 'v1', n: 1, name: 'Refined current', hero: 'Current video hero, kept', count: 5,
    line: 'Keeps the owner-approved video hero and the What we do panels. The other sections take the inner-page language: Outfit in light weights, split headings, proof as big numbers in aligned cards, the How it runs drawing on a light ground in the approved kit. The 01–04 labels go, and two thin sections (EventOps, the single featured case) fold into the panels, where both already appear.',
    body: () => HERO.video() + SEC.shifts() + SEC.panels() + SEC.why(true) + SEC.run({ team: true }) + SEC.cta() },
  { id: 'v2', n: 2, name: 'Light enterprise', hero: 'Light ledger hero', count: 3,
    line: 'The home opens like the inner pages: a pale ground, the approved statement as a large light Outfit title, an “At a glance” ledger and the thin gradient rule. Then only three things: the panels, one proof band and one closing call to action. The calmest and shortest page.',
    body: () => HERO.light() + SEC.panels() + SEC.why(false) + SEC.cta() },
  { id: 'v3', n: 3, name: 'Statement and proof', hero: 'Typographic night hero, no video', count: 3,
    line: 'A still, typographic hero on the night ground: the statement at its largest, and four reported results set in a hairline strip at its foot, so the claim and the evidence arrive together. Then the panels, the How it runs strip in the approved kit, and the call to action.',
    body: () => HERO.type() + SEC.panels(false) + SEC.run() + SEC.cta() },
];

const siteHtml = (v, phone) => `<div class="site${phone ? ' site--phone' : ''}">${header()}<main>${v.body()}</main>${footer()}</div>`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Home Page Variations</title>
<meta name="description" content="Review-only mockup: three home page variations for Omnichannel Marketing & Media Operations, in the light inner-page language. Not built.">
<link rel="stylesheet" href="home-options.css">
<link rel="stylesheet" href="kit.css">
</head>
<body>
<header class="rv"><div class="rw">
  <p class="rv__k">Visual review · for owner approval · not built</p>
  <h1 class="rv__h">Home page: three variations</h1>
  <p class="rv__p">Each variation is a full home page, shown at desktop width and as a 390 px phone. All copy and figures are the live ones, read from <code>content/*.json</code> and the current home template. Section labels carry no 01/02/03 numbers; the What we do panels are drawn exactly as they are today. The rationale, pros, cons and effort are in <code>README.md</code>.</p>
  <nav class="rv__toc" aria-label="Variations">${VARS.map((v) => `<a href="#${v.id}"><b>${v.n}</b> ${v.name} <span>${v.hero}</span></a>`).join('')}<a href="current/home-d.png"><b>Now</b> Current home <span>screenshot</span></a></nav>
</div></header>
<main>
${VARS.map((v) => `<section class="var" id="${v.id}" aria-labelledby="${v.id}-h">
  <div class="rw var__head"><p class="var__n">${v.n}</p><div><h2 id="${v.id}-h">${v.name}</h2><p>${v.line}</p><p class="var__meta"><span>${v.hero}</span><span>${v.count} sections after the hero</span></p></div></div>
  <figure class="frame" data-shot="${v.id}-1440"><figcaption class="rw frame__cap"><b>Desktop</b> full page</figcaption>${siteHtml(v, false)}</figure>
  <figure class="frame frame--phone" data-shot="${v.id}-390"><figcaption class="frame__cap"><b>Phone</b> 390 px, full page</figcaption>${siteHtml(v, true)}</figure>
</section>`).join('\n')}
</main>
<footer class="rv-foot"><div class="rw">Mockup only. Copy and figures from content/*.json and src/templates/pages-home.mjs on ${new Date().toISOString().slice(0, 10)}. One type family, Outfit, served locally. The How it runs drawing uses the live diagram kit.</div></footer>
</body>
</html>
`;
fs.writeFileSync(OUT, html);
console.log('wrote', OUT, html.length, 'bytes');
console.log(WHY.map((d) => `${d.value} | ${d.label} | ${d.caseTitle}`).join('\n'));
