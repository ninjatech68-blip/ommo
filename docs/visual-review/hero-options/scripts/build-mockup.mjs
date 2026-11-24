// Review-only: writes ../index.html, a static mockup of four inner-banner options applied to three real pages.
// All page copy and figures are read from content/*.json at build time, so nothing is retyped or invented.
// The output has no scripts and loads only local files, so it works over file://.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../../../..');
const OUT = path.resolve(import.meta.dirname, '../index.html');
const J = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', f), 'utf8'));
const L = (x) => (Array.isArray(x) ? x : Object.values(x).find(Array.isArray) || Object.values(x));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const services = L(J('services.json'));
const industries = L(J('industries.json'));
const cases = L(J('case-studies.json'));
const life = J('lifecycle.json');
const svcBy = (slug) => services.find((x) => x.slug === slug);
const caseBy = (slug) => cases.find((x) => x.slug === slug);
const stageBy = (id) => life.stages.find((x) => x.id === id);
const nn = (n) => String(n).padStart(2, '0');
const sortStages = (ids) => [...new Set(ids)].map(stageBy).sort((a, b) => a.n - b.n);

// ---------- the three real pages ----------
const s = svcBy('campaign-operations');
const sProof = caseBy(s.proof.featured);
const SERVICE = {
  key: 'service', label: 'Service page', url: '/what-we-do/campaign-operations/',
  crumbs: ['Home', 'What we do', s.name],
  kicker: '01 · Campaign & Event Operations', // as rendered by kickerFor() on the live page
  h1: s.h1, lede: s.intro,
  cta: 'Talk to our team', link: null,
  stages: sortStages(s.stages), stagesCap: 'Where it sits in the nine-stage lifecycle',
  facts: [
    ['Lifecycle stages', sortStages(s.stages).map((x) => esc(`${nn(x.n)} ${x.name}`)).join('<br>')],
    ['Runs inside', s.tools.join(', ')],
    ['How it runs', s.how.title],
  ],
  stats: sProof.headline.slice(0, 3), statsSrc: `${sProof.cardTitle} · reported result`,
  proof: sProof.headline.slice(0, 2), proofSrc: `${sProof.cardTitle} · reported result`,
  next: { kicker: 'The problem', h2: 'Why teams bring us in', p: s.problemLine },
};

const ind = industries.find((x) => x.slug === 'pharmaceuticals');
const indCases = cases.filter((k) => k.industry === ind.industryKey);
const startSvcs = ind.start.map((x) => svcBy(x.service));
const matched = ind.matchedCases.map(caseBy);
const INDUSTRY = {
  key: 'industry', label: 'Industry page', url: '/who-we-serve/pharmaceuticals/',
  crumbs: ['Home', 'Who we serve', ind.name],
  kicker: ind.name, // proposed: the live kicker repeats the breadcrumb ("Who we serve")
  h1: ind.h1, lede: ind.intro,
  cta: 'Talk to our team', link: 'See relevant programs',
  stages: sortStages(startSvcs.flatMap((x) => x.stages)), stagesCap: 'Where we usually start with pharma teams',
  facts: [
    ['Relevant programs', `${indCases.length} case studies, each with a reported result`],
    ['Where we usually start', startSvcs.map((x) => esc(x.name)).join('<br>')],
    ['Pressures we hear', ind.pressures.map((p) => esc(p.title)).join(' · ')],
  ],
  stats: [{ value: String(indCases.length), label: 'pharma programs, each with a reported result' }, ...matched.map((k) => ({ ...k.headline[0], src: k.cardTitle }))],
  statsSrc: 'Reported results from matched programs',
  proof: [{ value: String(indCases.length), label: 'pharma programs, each with a reported result' }, { ...matched[2].headline[0] }],
  proofSrc: `${matched[2].cardTitle} · reported result`,
  next: { kicker: 'Overview', h2: `How we work with ${ind.teamLabel} teams`, p: ind.overview[0] },
};

const k = caseBy('oncology-co-commercialized-launch');
const kStages = sortStages(k.services.flatMap((x) => svcBy(x).stages));
const INDUSTRY_LABELS = { pharma: 'Pharmaceuticals', biotech: 'Emerging biotech', medtech: 'Medtech & diagnostics', animal: 'Animal health' };
const CASE = {
  key: 'case', label: 'Case study', url: `/case-studies/${k.slug}/`,
  crumbs: ['Home', 'Case studies', k.cardTitle],
  tags: [k.therapyArea, k.stage, INDUSTRY_LABELS[k.industry] || 'Pharmaceuticals'],
  h1: k.title, lede: k.summary,
  cta: 'Discuss a similar challenge', link: null,
  stages: kStages, stagesCap: 'Lifecycle stages this program used',
  facts: [
    ['Client', k.client],
    ['Region', k.region],
    ['Services used', k.services.map((x) => esc(svcBy(x).name)).join('<br>')],
  ],
  stats: k.headline, statsSrc: 'Reported result',
  proof: k.headline, proofSrc: 'Reported result',
  next: { case: true, client: k.client, ctx: k.context },
};
const PAGES = [SERVICE, INDUSTRY, CASE];

// ---------- shared fragments ----------
const ARROW = '<svg class="i-arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9.5M8.5 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const siteHeader = (p) => `
<div class="sh"><div class="wrap sh__in">
  <span class="sh__brand"><img src="img/logo.webp" alt="Omnichannel Marketing &amp; Media Operations" width="172" height="34"><span class="sh__endorse">a practice of <b>Indegene</b></span></span>
  <nav class="sh__nav" aria-label="Main (mockup)"><span${p.key === 'service' ? ' class="is-on"' : ''}>What we do</span><span>AI &amp; Cortex</span><span${p.key === 'industry' ? ' class="is-on"' : ''}>Who we serve</span><span>How we work</span><span${p.key === 'case' ? ' class="is-on"' : ''}>Case studies</span></nav>
  <span class="sh__cta">Talk to our team</span>
  <span class="sh__burger" aria-hidden="true"><i></i><i></i><i></i></span>
</div></div>`;

const crumbs = (p) => `<nav class="bc" aria-label="Breadcrumb"><ol>${p.crumbs.map((c, i) => (i < p.crumbs.length - 1 ? `<li><a href="#" tabindex="-1">${esc(c)}</a></li>` : `<li aria-current="page">${esc(c)}</li>`)).join('')}</ol></nav>`;
const kicker = (p) => (p.tags ? `<ul class="tags">${p.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : `<p class="kick">${esc(p.kicker)}</p>`);
const actions = (p, dark) => `<div class="acts"><span class="btn ${dark ? 'btn--light' : 'btn--blue'}">${esc(p.cta)}${p.cta.startsWith('Talk') ? ARROW : ''}</span>${p.link ? `<span class="alink">${esc(p.link)}${ARROW}</span>` : ''}</div>`;
const copy = (p, dark) => `${crumbs(p)}${kicker(p)}<h1>${esc(p.h1)}</h1><p class="lede">${esc(p.lede)}</p>${actions(p, dark)}`;

const statList = (items, cls) => `<dl class="${cls}">${items.map((m) => `<div><dt class="gnum">${esc(m.value)}</dt><dd>${esc(m.label)}${m.src ? `<span class="src">${esc(m.src)}</span>` : ''}</dd></div>`).join('')}</dl>`;

// Nested squared arches: an idea from the mark's rectilinear "n", never the wordmark itself.
const ARCHES = `<svg class="arches" viewBox="0 0 480 420" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.25">${[0, 1, 2].map((i) => { const a = 40 + i * 56, b = 440 - i * 56, t = 40 + i * 56; return `<path d="M${a} 420V${t}H${b}V420"/>`; }).join('')}</g></svg>`;

const rail = (p) => {
  const on = new Set(p.stages.map((x) => x.id));
  return `<figure class="rail"><figcaption class="rail__cap">${esc(p.stagesCap)}</figcaption>
  <ol class="rail__phases">${life.phases.map((ph) => `<li class="rail__phase"><span class="rail__ph">${esc(ph.name)}</span><ol class="rail__row">${life.stages.filter((st) => st.n >= ph.from && st.n <= ph.to).map((st) => `<li class="sq${on.has(st.id) ? ' is-on' : ''}"><span class="visually-hidden">Stage </span>${nn(st.n)}<span class="visually-hidden"> ${esc(st.name)}${on.has(st.id) ? ' (included)' : ''}</span></li>`).join('')}</ol></li>`).join('')}</ol>
  <p class="rail__names">${p.stages.map((x) => `<span><b>${nn(x.n)}</b> ${esc(x.short)}</span>`).join('')}</p></figure>`;
};

const nextSection = (p, variant) => {
  if (p.next.case) {
    const band = variant === 'A' ? `<section class="nx-stats"><div class="wrap">${statList(p.stats, 'stats stats--dark')}<p class="stats__src">${esc(p.statsSrc)} for each figure</p></div></section>`
      : variant === 'C' ? `<section class="nx-statsl"><div class="wrap">${statList(p.stats, 'stats stats--light')}<p class="stats__src">${esc(p.statsSrc)} for each figure</p></div></section>` : '';
    return `${band}<section class="nx"><div class="wrap nx__case"><div class="nx__snap"><p class="nx__h">Program snapshot</p><p class="nx__lab">Client</p><p class="nx__val">${esc(p.next.client)}</p></div><div><h2>Context</h2><p>${esc(p.next.ctx)}</p></div></div></section>`;
  }
  return `<section class="nx"><div class="wrap nx__split"><div><p class="kick">${esc(p.next.kicker)}</p><h2>${esc(p.next.h2)}</h2></div><p>${esc(p.next.p)}</p></div></section>`;
};

// ---------- the four options ----------
const HERO = {
  A: (p) => `<section class="hA"><div class="wrap hA__in"><div class="hA__copy">${copy(p, false)}</div>
    <aside class="ledger" aria-label="At a glance"><p class="ledger__k">At a glance</p><dl>${p.facts.map(([dt, dd]) => `<div><dt>${esc(dt)}</dt><dd>${dd.includes('<br>') ? dd : esc(dd)}</dd></div>`).join('')}</dl></aside>
  </div><div class="wrap hA__rule" aria-hidden="true"></div></section>`,
  B: (p) => `<section class="hB">${ARCHES}<div class="wrap hB__in"><div class="hB__copy">${copy(p, true)}</div>
    <aside class="proofp" aria-label="Reported results"><p class="proofp__k">${p.key === 'case' ? 'Headline results' : 'Proof'}</p>${statList(p.proof, `proofp__list proofp__list--${p.proof.length}`)}<p class="proofp__src">${esc(p.proofSrc)}</p></aside>
  </div></section>`,
  C: (p) => `<section class="hC"><div class="wrap hC__in"><div class="hC__copy">${copy(p, true)}</div>${rail(p)}</div></section>`,
  D: (p) => `<section class="hD"><div class="wrap"><div class="hD__copy">${copy(p, false)}</div>
    <div class="strip">${statList(p.stats.slice(0, 4), `strip__list strip__list--${Math.min(p.stats.length, 4)}`)}<p class="strip__src">${esc(p.statsSrc)}${p.key === 'industry' ? '. Program named under each figure' : ''}.</p></div>
  </div></section>`,
};

const OPTS = [
  { id: 'A', name: 'Light ledger', ground: 'White', line: 'White ground, ink type one step larger, a quiet "At a glance" ledger in the right column and a thin gradient rule where the hero meets the page. No panel.' },
  { id: 'B', name: 'Refined navy', ground: 'Navy', line: 'The current navy gradient, shorter, with the title and lede kept together. The right column carries proof numbers. A faint nested-arch texture from our own mark geometry sits in one corner.' },
  { id: 'C', name: 'Navy with stage rail', ground: 'Navy', line: 'The current navy gradient, shorter. The right column shows one quiet kit element, the nine-stage rail, with this page’s stages lit. It ties every inner page to the operating model.' },
  { id: 'D', name: 'Typographic with stat strip', ground: 'White', line: 'White ground, single column, the largest type of the four, and a hairline stat strip with gradient numbers closing the hero. No right column.' },
];

const frame = (o, p) => `
<figure class="frame" id="${o.id}-${p.key}" data-shot="${o.id}-${p.key}">
  <figcaption class="frame__cap wrap"><b>${o.id} · ${esc(p.label)}</b> <span>${esc(p.url)}</span></figcaption>
  <div class="site">${siteHeader(p)}${HERO[o.id](p)}${nextSection(p, o.id)}<div class="fade" aria-hidden="true"></div></div>
</figure>`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Inner Banner Options</title>
<meta name="description" content="Review-only mockup: four restrained options for the inner-page banners, applied to a service page, an industry page and a case study.">
<link rel="stylesheet" href="hero-options.css">
</head>
<body>
<header class="rv"><div class="wrap">
  <p class="rv__k">Visual review · for owner approval · not built</p>
  <h1 class="rv__h">Inner page banners: four options</h1>
  <p class="rv__p">Each option is applied to three real pages with their live titles, copy and reported figures (read from <code>content/*.json</code>). The site header and the first section below the banner are shown so the hand-over can be judged. The home hero is out of scope.</p>
  <nav class="rv__toc" aria-label="Options">${OPTS.map((o) => `<a href="#opt-${o.id}"><b>${o.id}</b> ${esc(o.name)} <span>${o.ground}</span></a>`).join('')}</nav>
</div></header>
<main>
${OPTS.map((o) => `<section class="opt" id="opt-${o.id}" aria-labelledby="opt-${o.id}-h">
  <div class="wrap opt__head"><p class="opt__code">${o.id}</p><div><h2 id="opt-${o.id}-h">${esc(o.name)}</h2><p>${esc(o.line)}</p></div></div>
  ${PAGES.map((p) => frame(o, p)).join('')}
</section>`).join('\n')}
</main>
<footer class="rv-foot"><div class="wrap">Mockup only. Copy and figures from content/*.json on ${new Date().toISOString().slice(0, 10)}. Fonts: Outfit (body) and Nunito Sans (headings), served locally.</div></footer>
</body>
</html>
`;
fs.writeFileSync(OUT, html);
console.log('wrote', OUT, html.length, 'bytes');
