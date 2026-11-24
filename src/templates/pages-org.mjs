// Who we serve, industry pages, How we work and About.
// Every fact comes from /content; where the site has nothing to say, the slot is left out.
// Parent-company facts are labeled Indegene. Page patterns follow docs/product-review/01-product-ia.md §6:
// the nine stages live once, on /how-we-work/#workflow; engagement-model detail lives
// on /rfp/#models; governance detail lives on /trust/.
import { html, raw } from '../lib/html.mjs';
import { INDUSTRY_LABELS } from '../lib/content.mjs';
import {
  gradLast, icon, button, linkArrow, bandHead, breadcrumbs, stat, caseTile, ctaBand, trustStrip, certLine, contactLink, heroLedger, fitList,
} from './components.mjs';
import { PARTNER_GROUPS } from './pages-home.mjs';
import { assembly } from './motion.mjs';
import { ratingsBlock } from './pages-evaluate.mjs';

// ---------------------------------------------------------------- helpers
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const numWord = (n) => WORDS[n] || String(n);
const pad = (n) => String(n).padStart(2, '0');
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const svcHref = (s) => s.href || `/what-we-do/${s.slug}/`;
const INDUSTRY_ICONS = { pharmaceuticals: 'capsule', 'emerging-biotech': 'dna', 'medtech-diagnostics': 'diagnostic', 'animal-health': 'paw' };

// Contact links: forms.js preselects ?topic=; the rest of the context (src, industry, role) goes in
// data-contact-* attributes, not the URL (contactLink in components.mjs, re-audit 04 gap 4).
const contactHref = (q) => contactLink(q).href;

const svc = (c, slug) => {
  const s = c.serviceMap[slug];
  if (!s) throw new Error(`pages-org: unknown service ${slug}`);
  return s;
};
const caseOf = (c, slug) => {
  const k = c.caseMap[slug];
  if (!k) throw new Error(`pages-org: unknown case ${slug}`);
  return k;
};

// Light "ledger" banner (Option A, v5-hero.css): copy left, an optional heroLedger() right.
// The kicker never repeats the breadcrumb (README §4 fix 1).
const hero = ({ crumbs, kicker, title, lede, actions = '', ledger = '' }) => html`
<section class="phero org-hero${ledger ? '' : ' org-hero--solo'}">
  <div class="container phero__inner">
    <div class="phero__copy">${breadcrumbs(crumbs)}${kicker ? html`<p class="kicker">${kicker}</p>` : ''}<h1>${title}</h1>${lede ? html`<p class="lead">${lede}</p>` : ''}${actions ? html`<div class="actions phero__actions org-hero__actions">${actions}</div>` : ''}</div>
    ${ledger}
  </div>
</section>`;

// One case as a compact proof line: headline figure and the card title.
const caseLine = (k, cls = 'org-case') => {
  const m = k.headline[0];
  return html`<p class="${cls}"><span class="${cls}__metric">${m.value}</span> <span class="${cls}__label">${m.label}</span> <a href="/case-studies/${k.slug}/" data-track="case_card_click" data-case="${k.slug}">${k.cardTitle || k.title}</a></p>`;
};

const caseCount = (c, i) => (i.noProof ? 0 : c.casesForIndustry(i).length);
const startOf = (c, i) => (i.start || i.services.map((s) => ({ service: s }))).map((x) => ({ ...x, s: svc(c, x.service) }));

// ============================================================ WHO WE SERVE
export function whoWeServe(c) {
  const roles = c.company.buyerRoles || [];
  return {
    title: 'Who we serve',
    seoTitle: 'Who we serve: life sciences industries',
    description: 'Campaign, event and media operations for pharma, biotech, medtech, diagnostics and animal health, with entry points for brand, ops and procurement leads.',
    breadcrumbs: [{ label: 'Home', href: '/' }, { label: 'Who we serve', href: '/who-we-serve/' }],
    section: '/who-we-serve/',
    body: html`
${hero({
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Who we serve' }],
    title: 'Pharma, biotech, medtech and animal health teams',
    lede: `We run HCP and patient campaigns and events for ${numWord(c.industries.length)} life sciences industries; start with your industry, or with your role.`,
    actions: html`${button({ ...contactLink({ src: 'who-we-serve-hero' }), label: 'Talk to our team', track: 'wws_hero_expert' })}${button({ href: '#roles', label: 'Start with your role', variant: 'secondary', iconName: '', track: 'wws_hero_roles' })}`,
    ledger: heroLedger(c.industries.map((i) => { const n = caseCount(c, i); return [html`<a href="/who-we-serve/${i.slug}/">${i.name}</a>`, n ? plural(n, 'relevant case study', 'relevant case studies') : 'No published case study yet']; }), { variant: 'list' }),
  })}

<section class="band band--mist" id="segments" aria-labelledby="seg-h">
  <div class="container">
    ${bandHead({ kicker: `${cap(numWord(c.industries.length))} industries`, id: 'seg-h', title: 'Choose the industry closest to yours', lede: 'Each page shows the pressures we hear, where we usually start and the programs we can share.', split: true })}
    <div class="grid grid--2 serve-grid">${c.industries.map((i) => {
      const n = caseCount(c, i);
      return html`
      <article class="card seg-rich org-seg">
        <div class="seg-rich__top"><span class="icon-tile">${icon(INDUSTRY_ICONS[i.slug] || 'target')}</span><p class="seg-card__count${n ? '' : ' seg-rich__count--none'}">${n ? plural(n, 'relevant case study', 'relevant case studies') : 'No published case study yet'}</p></div>
        <h3><a class="stretched" href="/who-we-serve/${i.slug}/" data-track="industry_card_click" data-industry="${i.slug}">${i.name}</a></h3>
        <p class="seg-rich__intro">${i.intro}</p>
        <div class="seg-rich__block"><p class="h-label">Where we usually start</p>
          <ul class="tags">${startOf(c, i).map((x) => html`<li><span class="tag tag--muted">${x.s.name}</span></li>`)}</ul></div>
        <span class="svc-card__go">Explore ${i.teamLabel || i.name.toLowerCase()}${icon('arrow')}</span>
      </article>`;
    })}</div>
  </div>
</section>

<section class="band" id="roles" aria-labelledby="roles-h">
  <div class="container">
    ${bandHead({ kicker: 'By role', id: 'roles-h', title: 'Start from the job you do', lede: 'Where each buyer usually starts, a program to look at and the fastest way to reach us.', split: true })}
    <div class="grid org-roles">${roles.map((r) => {
      const k = r.case ? caseOf(c, r.case) : null;
      const roleCtx = { role: r.id, src: 'who-we-serve-roles' };
      const cta = r.cta ? { ...r.cta, attrs: String(r.cta.href || '').startsWith('/contact/') ? contactLink(roleCtx).attrs : '' } : { ...contactLink({ topic: r.topic, ...roleCtx }), label: 'Talk to our team' };
      return html`
      <article class="card org-role" id="role-${r.id}" aria-labelledby="role-${r.id}-h">
        <div class="org-role__head"><span class="icon-tile">${icon(r.icon)}</span><h3 id="role-${r.id}-h">${r.name}</h3></div>
        <p class="org-role__text">${r.text}</p>
        ${r.services?.length ? html`<div><p class="h-label">Start with</p><ul class="org-role__links">${r.services.map((slug) => { const s = svc(c, slug); return html`<li><a href="${svcHref(s)}">${s.name}</a></li>`; })}</ul></div>` : ''}
        ${r.links?.length ? html`<div><p class="h-label">Start with</p><ul class="org-role__links">${r.links.map((l) => (l.external ? html`<li><a href="${l.href}" rel="noopener" data-track="outbound_click">${l.label}<span class="visually-hidden"> (indegene.com)</span></a></li>` : html`<li><a href="${l.href}">${l.label}</a></li>`))}</ul></div>` : ''}
        ${k ? html`<div><p class="h-label">A program to look at</p>${caseLine(k)}</div>` : ''}
        ${r.link ? html`<p class="org-role__more">${linkArrow(r.link.href, r.link.label)}</p>` : ''}
        <p class="org-role__cta"><a class="link-arrow" href="${cta.href}"${raw(cta.attrs || '')} data-track="cta_click" data-cta="wws_role_${r.id}">${cta.label}<span class="visually-hidden">: ${r.name}</span>${icon('arrow')}</a></p>
      </article>`;
    })}</div>
  </div>
</section>

${ctaBand({ title: 'Tell us about your brands and teams.', text: 'A 30-minute conversation with a practice lead about your industry, brands and channels.', primary: { ...contactLink({ src: 'who-we-serve-cta' }), label: 'Talk to our team', track: 'wws_cta_expert' }, secondary: { href: '/case-studies/', label: 'Browse case studies', track: 'wws_cta_cases' } })}`,
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Who we serve', mainEntity: { '@type': 'ItemList', itemListElement: c.industries.map((i, n) => ({ '@type': 'ListItem', position: n + 1, url: `${c.site.baseUrl}/who-we-serve/${i.slug}/`, name: i.name })) } }],
  };
}

// ============================================================ INDUSTRY PAGE
// Proof on an industry page: the matched cases named in industries.json (2–3), else the industry's own cases.
// Matched cases from another industry carry the page's proofNote, which says where they ran.
export function industryPage(c, i) {
  const own = i.noProof ? [] : c.casesForIndustry(i);
  const featured = c.site.featuredCases?.home || [];
  const matched = (i.matchedCases || []).map((slug) => caseOf(c, slug));
  const cases = matched.length ? matched : own;
  const shown = matched.length ? matched.slice(0, 3) : [...own].sort((a, b) => (featured.includes(b.slug) ? 1 : 0) - (featured.includes(a.slug) ? 1 : 0)).slice(0, 3);
  const faqs = i.faqs || [];
  const start = startOf(c, i);
  const team = i.teamLabel || i.name.toLowerCase();
  const libraryHref = i.caseFilter ? `/case-studies/?stage=${encodeURIComponent(i.caseFilter.stage[0])}` : `/case-studies/?industry=${encodeURIComponent(i.industryKey)}`;
  const gridN = (n) => (n >= 4 ? 'grid--4' : n === 3 ? 'grid--3' : 'grid--2');
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Who we serve', href: '/who-we-serve/' }, { label: i.name }];
  const contact = (src) => contactLink({ industry: i.industryKey, src });
  return {
    title: i.name,
    seoTitle: i.seo?.title || `Marketing and media operations for ${team}`,
    description: i.seo?.description || i.intro,
    breadcrumbs: [{ label: 'Home', href: '/' }, { label: 'Who we serve', href: '/who-we-serve/' }, { label: i.name, href: `/who-we-serve/${i.slug}/` }],
    section: '/who-we-serve/',
    body: html`
${hero({
    crumbs,
    kicker: i.h1 && i.h1 !== i.name ? i.name : '',
    title: i.h1 || i.name,
    lede: i.intro,
    actions: html`${button({ ...contact(`industry-${i.slug}-hero`), label: 'Talk to our team', track: `industry_hero_${i.slug}` })}${cases.length ? html`<span class="phero__aside">${linkArrow('#proof', 'See relevant programs', `industry_hero_proof_${i.slug}`)}</span>` : ''}`,
    ledger: heroLedger([
      ['Relevant programs', own.length ? plural(own.length, 'case study, with a reported result', 'case studies, each with a reported result') : ''],
      // Banner standard: two lines at most. Up to two services by name, three or more by short name.
      ['Where we usually start', start.length <= 2 ? start.map((x) => x.s.name) : start.map((x) => x.s.short || x.s.name).join(' · ')],
      // Only when the whole list fits two lines (never truncated); otherwise it is the "What we hear" band below.
      ['Pressures we hear', fitList(i.pressures.map((p) => p.title), 48, ' · ') === i.pressures.map((p) => p.title).join(' · ') ? i.pressures.map((p) => p.title).join(' · ') : ''],
    ]),
  })}

${(i.overview || []).length ? html`<section class="band" id="overview" aria-labelledby="ov-h">
  <div class="container split split--4-8 split--top">
    <div class="stack"><p class="kicker">Overview</p><h2 id="ov-h">How we work with ${team} teams</h2></div>
    <div class="prose">${i.overview.map((p) => html`<p>${p}</p>`)}</div>
  </div>
</section>` : ''}

<section class="band${(i.overview || []).length ? ' band--mist' : ''}" id="challenges" aria-labelledby="ch-h">
  <div class="container">
    ${bandHead({ kicker: 'What we hear', id: 'ch-h', title: `What ${team} teams tell us`, split: true })}
    <div class="grid ${gridN(i.pressures.length)} pressures">${i.pressures.map((p, n) => html`
      <article class="card pressure"><span class="pressure__num" aria-hidden="true">${pad(n + 1)}</span><h3>${p.title}</h3><p>${p.text}</p></article>`)}</div>
  </div>
</section>

<section class="band${(i.overview || []).length ? '' : ' band--mist'}" id="services" aria-labelledby="svc-h">
  <div class="container">
    ${bandHead({ kicker: 'Where we start', id: 'svc-h', title: `Where we start with ${team} teams`, split: true, lede: 'Use one service, or run several on the same workflow, platforms and measurement.' })}
    <div class="grid ${start.length === 4 ? 'grid--2' : gridN(start.length)} org-start">${start.map(({ s, whyHere }) => html`
      <article class="card org-start__card">
        <span class="icon-tile">${icon(s.icon)}</span>
        <h3><a class="stretched" href="${svcHref(s)}" data-track="solution_tile_click" data-solution="${s.slug}">${s.name}</a></h3>
        <p>${whyHere || s.oneLiner}</p>
      </article>`)}</div>
    <div class="center-action">${linkArrow('/what-we-do/', 'See all services')}</div>
  </div>
</section>

<section class="band band--mist" id="proof" aria-labelledby="proof-h">
  <div class="container">
    ${bandHead({ kicker: 'Proof', id: 'proof-h', title: !cases.length ? 'No published case studies yet' : own.length ? 'Programs relevant to this industry' : 'Comparable programs from other industries', split: true, lede: cases.length ? (i.proofNote || `${plural(own.length, 'published program', 'published programs')} with measured outcomes. Clients are not named for confidentiality.`) : `We have not published a case study for ${team}. Comparable programs from other industries are in the case study library.` })}
    ${cases.length ? html`
      <div class="grid ${shown.length === 1 ? 'grid--2' : 'grid--3'} org-proof case-grid">${shown.map((k) => caseTile(k))}${shown.length === 1 ? html`<div class="card org-proof__more"><p class="h-label">More proof</p><p>Comparable programs from other industries are in the case study library.</p>${linkArrow('/case-studies/', 'Browse all case studies')}</div>` : ''}</div>
      <div class="center-action">${own.length > shown.length ? linkArrow(libraryHref, `See all ${own.length} relevant case studies`, `industry_cases_${i.slug}`) : linkArrow('/case-studies/', 'Browse all case studies', `industry_cases_${i.slug}`)}</div>` : html`
      <div class="empty org-empty"><h3>Programs from other industries</h3><p>Filter the library by service or lifecycle stage to find a comparable program.</p>${linkArrow('/case-studies/', 'Browse all case studies', `industry_empty_library_${i.slug}`)}</div>`}
  </div>
</section>

${faqs.length ? html`<section class="band" id="faq" aria-labelledby="ifaq-h">
  <div class="container split split--4-8 split--top">
    <div class="stack"><p class="kicker">FAQ</p><h2 id="ifaq-h">Questions ${team} teams ask</h2></div>
    <div class="faq">${faqs.map((x) => html`
      <details class="faq__item" open data-track-toggle="faq_toggle"><summary><span>${x.q}</span>${icon('plus')}</summary><div class="faq__body"><p>${x.a}</p></div></details>`)}</div>
  </div>
</section>` : ''}

${ctaBand({ title: `Talk to a practice lead about ${team}.`, text: 'Bring a brand, a launch or an event calendar. We will show where we would start.', primary: { ...contact(`industry-${i.slug}-cta`), label: 'Talk to our team', track: `industry_cta_${i.slug}` }, secondary: { href: '/who-we-serve/', label: 'All industries', track: `industry_cta_all_${i.slug}` } })}`,
    jsonLd: [
      { '@context': 'https://schema.org', '@type': 'WebPage', name: i.h1 || i.name, url: `${c.site.baseUrl}/who-we-serve/${i.slug}/`, about: INDUSTRY_LABELS[i.industryKey] || i.name },
      ...(faqs.length ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) }] : []),
    ],
  };
}

// ============================================================ HOW WE WORK
// The canonical home of the nine stages (#workflow, deep anchors #stage-01 to #stage-09).
// The assembly drawing carries labels only; the stage list below it is written once and is
// the drawing's text equivalent on every screen size.
const stageList = (c) => html`
<div class="container org-stages" id="stages">
  <h3 class="visually-hidden" id="stages-h">The ${numWord(c.lifecycle.stages.length)} stages</h3>
  <div class="org-stages__grid">${c.phases.map((p) => html`
    <div class="org-stages__phase org-stages__phase--${p.id}">
      <p class="org-stages__ph">${p.name} <span>${pad(p.from)}–${pad(p.to)}</span></p>
      <ol class="org-stages__list">${c.lifecycle.stages.slice(p.from - 1, p.to).map((s) => {
        const k = s.proof ? c.caseMap[s.proof] : null;
        return html`
        <li class="org-stage${s.supporting ? ' org-stage--support' : ''}" id="stage-${pad(s.n)}">
          <h4 class="org-stage__name"><span class="org-stage__n" aria-hidden="true">${pad(s.n)}</span><span class="visually-hidden">Stage ${pad(s.n)}: </span>${s.name}</h4>
          ${s.supporting ? html`<p class="org-stage__support">${s.supportingLabel}</p>` : ''}${s.fieldTeam ? html`<p class="org-stage__support">${s.fieldTeam}</p>` : ''}
          <p class="org-stage__role">${s.role}</p>
          <p class="org-stage__meta">${s.services.map((id, n) => { const x = svc(c, id); return html`${n ? ', ' : ''}<a href="${svcHref(x)}">${x.name}</a>`; })}${s.ai ? html`<span class="org-stage__ai"> · AI: ${s.aiShort}</span>` : html`<span class="org-stage__ai"> · People-led</span>`}${k ? html` · <a href="/case-studies/${k.slug}/" data-track="xp_stage_proof" data-stage="${s.id}">${k.therapyArea} program<span class="visually-hidden"> (case study)</span></a>` : ''}</p>
        </li>`;
      })}</ol>
    </div>`)}</div>
  <p class="org-stages__foot"><span class="org-stages__a" aria-hidden="true">A</span> Indegene Cortex supports the stages marked AI. It helps draft and route the work. People approve each release. ${c.lifecycle.loop.label}</p>
</div>`;

// Who runs your program (#team): the canonical home of the people model (architecture §1.4,
// copy deck §6). Client-facing roles only; no team sizes or ratios (needs proof).
const teamSection = (c) => {
  const t = c.company.team;
  if (!t) return '';
  return html`
<section class="band band--mist org-team" id="team" aria-labelledby="team-h">
  <div class="container">
    ${bandHead({ kicker: 'Your team', id: 'team-h', title: t.title, lede: t.lede, split: true })}
    <div class="grid grid--3 org-team__grid">${t.roles.map((r) => html`
      <article class="card org-team__card" id="team-${r.id}" aria-labelledby="team-${r.id}-h">
        <span class="icon-tile">${icon(r.icon)}</span>
        <h3 id="team-${r.id}-h">${r.name}</h3>
        <p class="org-team__role">${r.role}</p>
        <ul class="checks org-team__list">${r.responsibilities.map((x) => html`<li>${icon('check')}<span>${x}</span></li>`)}</ul>
      </article>`)}</div>
    <p class="org-team__note">${t.note}</p>
  </div>
</section>`;
};

export function howWeWork(c) {
  const stages = c.lifecycle.stages;
  const models = c.resources.engagementModels;
  const team = c.company.team;
  const n = numWord(stages.length);
  // Declutter round (24 Nov 2026, docs/visual-rollout/hww-log.md): one light lifecycle band (heading,
  // the kit assembly, the nine stages as name + one line), the team as three quiet columns, and one
  // closing band for approvals, platforms and engagement models. Service links, AI tool names, case
  // links, legends, the beat strip, team checklists and card chrome were cut; detail lives on the
  // service pages, /ai/, /trust/ and /rfp/#models. Anchors kept: #workflow, #stages, #stage-NN, #team.
  return {
    title: 'How we work',
    seoTitle: 'How we work: campaign operating model',
    description: `${cap(n)} lifecycle stages, the team that runs your program, ${numWord(models.length)} ways to work with us, and governance on your platforms, with people approving each release.`,
    breadcrumbs: [{ label: 'Home', href: '/' }, { label: 'How we work', href: '/how-we-work/' }],
    section: '/how-we-work/',
    body: html`
${hero({
    crumbs: [{ label: 'Home', href: '/' }, { label: 'How we work' }],
    title: 'One operating model, from brief to measured result',
    lede: `${cap(n)} stages run by one accountable team: bring us in at one stage, or hand us the whole loop.`,
    actions: html`${button({ ...contactLink({ src: 'how-we-work-hero' }), label: 'Talk to our team', track: 'how_hero_expert' })}${button({ href: '#workflow', label: 'See the lifecycle', variant: 'secondary', iconName: '', track: 'how_hero_workflow' })}`,
    ledger: heroLedger([
      ['Stages', `${cap(n)}, from ${stages[0].name} to ${stages[stages.length - 1].name}`],
      ['Phases', c.phases.map((p) => p.name).join(' · ')],
      ['Your team', team ? team.roles.map((r) => r.name) : ''],
    ]),
  })}

<section class="band band--mist hww" id="workflow" aria-labelledby="xp-h" data-xp>
  <div class="container">
    ${bandHead({ kicker: 'The lifecycle', id: 'xp-h', title: `${cap(n)} stages. Use one, or all of them.`, lede: `One campaign runs through the same ${n} stages on your platforms. AI works inside them, people approve each release, and results feed the next brief.`, split: true })}
  </div>
  ${assembly(c)}
  <div class="container hww-stages" id="stages">
    <h3 class="visually-hidden">The ${n} stages</h3>
    <div class="hww-stages__grid">${c.phases.map((p) => html`
      <div class="hww-phase hww-phase--${p.id}">
        <p class="hww-phase__h">${p.name} <span>${pad(p.from)}–${pad(p.to)}</span></p>
        <ol class="hww-phase__list">${stages.slice(p.from - 1, p.to).map((s) => html`
          <li class="hww-stage" id="stage-${pad(s.n)}">
            <h4 class="hww-stage__name"><span class="hww-stage__n" aria-hidden="true">${pad(s.n)}</span><span class="visually-hidden">Stage ${pad(s.n)}: </span>${s.name}</h4>
            <p class="hww-stage__role">${s.role}</p>
          </li>`)}</ol>
      </div>`)}</div>
  </div>
</section>
${team ? html`
<section class="band hww-team" id="team" aria-labelledby="team-h">
  <div class="container">
    ${bandHead({ kicker: 'Your team', id: 'team-h', title: team.title, lede: team.lede, split: true })}
    <ul class="hww-team__roles">${team.roles.map((r) => html`
      <li class="hww-team__role" id="team-${r.id}"><h3>${r.name}</h3><p>${r.role}</p></li>`)}</ul>
    <p class="hww-team__note">${team.note}</p>
  </div>
</section>` : ''}

<section class="band band--mist" id="governance" aria-labelledby="gov-h">
  <div class="container lite">
    <div class="lite__head"><p class="kicker">Governance and platforms</p><h2 id="gov-h">${gradLast('Governed, on your platforms.')}</h2></div>
    <ul class="lite__rows hww-gov">
      <li><span class="lite__t">Your approvals</span><span class="lite__d">Indegene Cortex helps draft and route the work. Your teams approve every release, in your review system. ${linkArrow('/trust/', 'Trust Center', 'how_gov_trust')}</span></li>
      <li id="platforms"><span class="lite__t">Your platforms</span><span class="lite__d">CRM, marketing automation, consent and data stay yours. We build and run inside them. ${linkArrow('/what-we-do/marketing-operations/', 'Marketing Operations', 'how_platforms_service')}</span></li>
      <li id="models"><span class="lite__t">${cap(numWord(models.length))} ways to work with us</span><span class="lite__d">${models.map((m) => m.name).join(' · ')}. ${linkArrow('/rfp/#models', 'Engagement models', 'how_models_rfp')}</span></li>
    </ul>
  </div>
</section>

${ctaBand({ title: 'Show us where your operation slows down.', text: 'We will map it to the lifecycle and tell you which stages we would take on first.', primary: { ...contactLink({ src: 'how-we-work-cta' }), label: 'Talk to our team', track: 'how_cta_expert' }, secondary: { href: '/rfp/', label: 'Planning an RFP?', track: 'how_cta_rfp' } })}`,
  };
}

// ============================================================ ABOUT
export function aboutPage(c) {
  const cr = c.credentials;
  const co = c.company;
  const fp = co.footprint;
  return {
    title: 'About',
    seoTitle: 'About Omnichannel Marketing & Media Operations',
    description: 'Omnichannel Marketing & Media Operations is a practice of Indegene: what we do, who runs your program, Indegene’s credentials and where it works.',
    breadcrumbs: [{ label: 'Home', href: '/' }, { label: 'About', href: '/about/' }],
    section: '/about/',
    body: html`
${hero({
    crumbs: [{ label: 'Home', href: '/' }, { label: 'About' }],
    title: 'A practice of Indegene',
    lede: 'Omnichannel Marketing & Media Operations runs the campaigns, events and media behind life sciences brands, in the platforms you already use.',
    actions: html`${button({ ...contactLink({ src: 'about-hero' }), label: 'Talk to our team', track: 'about_hero_expert' })}`,
    // The parent/practice relationship as ledger rows (was a boxed tree hidden on phones; README §4 fix 5).
    ledger: heroLedger([
      // Indegene's figures are in the credentials band below; the banner names the parent only (two lines at most).
      ['Parent company', 'Indegene'],
      ['Practice', 'Omnichannel Marketing & Media Operations'],
      ['What it runs', `${cap(numWord(c.services.length))} services · ${numWord(c.lifecycle.stages.length)} lifecycle stages · ${numWord(c.phases.length)} phases`],
    ]),
  })}

<section class="band" id="who" aria-labelledby="who-h">
  <div class="container split split--top org-who">
    <div class="stack stack--lg">
      <div class="stack"><p class="kicker">Who we are</p><h2 id="who-h">${gradLast('What the practice does')}</h2></div>
      <p class="lead">${co.about[1]}</p>
      <div class="actions">${linkArrow('/how-we-work/', 'How we work')}${linkArrow('/who-we-serve/', 'Who we serve')}</div>
    </div>
    <div class="org-figs" id="numbers">
      ${(cr.ommoStats || []).length ? html`<p class="h-label">Practice figures</p>
      <div class="stats org-figs__grid">${cr.ommoStats.map((s) => stat(s))}</div>
      <p class="small muted">These figures describe the practice, not Indegene as a whole.</p>` : ''}
      ${(cr.dataStats || []).length ? html`<p class="h-label">Indegene data the practice works with</p>
      <div class="stats org-figs__grid">${cr.dataStats.map((s) => stat(s))}</div>` : ''}
    </div>
  </div>
</section>

${trustStrip(c)}
${ratingsBlock(c, 'Source: Indegene’s recognition page.')}

<section class="band band--mist" id="people" aria-labelledby="people-h">
  <div class="container">
    ${bandHead({ kicker: 'People', id: 'people-h', title: 'The team behind the practice', split: true, lede: co.team?.lede || '' })}
    ${co.team?.roles?.length ? html`<ul class="checks org-people__roles">${co.team.roles.map((r) => html`<li>${icon('check')}<span><strong>${r.name}.</strong> ${r.role}</span></li>`)}</ul>` : ''}
    ${co.team?.note ? html`<p class="small muted org-people__note">${co.team.note}</p>` : ''}
    <p class="org-people__team">${linkArrow('/how-we-work/#team', 'Who runs your program: engagement managers, orchestrators and liaisons', 'about_team')}</p>
    <div class="org-more org-more--1">
      <div class="org-more__col" id="footprint">
        <h3>Where Indegene works</h3>
        <ul class="checks">${[...fp.facts.map((f) => (typeof f === 'string' ? { text: f } : f)), ...fp.verifiedFacts].map((f) => html`<li>${icon('check')}<span>${f.text}</span></li>`)}</ul>
      </div>
    </div>
  </div>
</section>

${ctaBand({ title: 'Work with the practice.', text: 'A 30-minute conversation with a practice lead about your brands, channels and events.', primary: { ...contactLink({ src: 'about-cta' }), label: 'Talk to our team', track: 'about_cta_expert' }, secondary: { href: '/rfp/', label: 'Planning an RFP?', track: 'about_cta_rfp' } })}`,
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'AboutPage', name: 'About Omnichannel Marketing & Media Operations', url: `${c.site.baseUrl}/about/`, mainEntity: { '@id': `${c.site.baseUrl}/#practice` } }],
  };
}
