// What we do (index + offering pages), EventOps and AI & Cortex.
// Offering pattern (docs/repositioning/03-architecture.md §2.7, copy deck §5):
// hero with the buyer problem and a one-line stage strip → why teams bring us in
// → how it runs (one drawing at most) → supporting block where the offering has
// one (#content-review, #field, #measurement) → what you get → proof → FAQ →
// sibling row → one CTA band. The nine stages live on /how-we-work/.
import { html, raw } from '../lib/html.mjs';
import {
  icon, button, linkArrow, bandHead, breadcrumbs, tag,
  ctaBand, faqList, verify, contactLink, heroLedger, fitList,
} from './components.mjs';
import { offerPanels } from './offer.mjs';
import { activation, systemContext, measurement, fieldHandoff, mediaFlow, aiLayers, eventOps } from './drawings.mjs';

// ---- shared helpers ------------------------------------------------------------
const pad = (n) => String(n).padStart(2, '0');
const svcHref = (s) => s.href || `/what-we-do/${s.slug}/`;
const HOME = { label: 'Home', href: '/' };
const WWD = { label: 'What we do', href: '/what-we-do/' };
const LIFECYCLE = '/how-we-work/#workflow';
const TEAM = '/how-we-work/#team';
const TM_NOTE = 'Product names are trademarks of their respective owners. Their use does not imply endorsement by, or partnership with, those companies unless stated.';
// Indegene IP only (no third-party marks) gets its own note (compliance P2-14).
const IP_NOTE = 'Invisage, NEXT and other named tools are Indegene products.';
const INDEGENE_IP = /Invisage|NEXT |HCP Smart Profile|Customer Scoring|Digital Rep Equivalence|Channel Effectiveness|Promotional mix/;
const THIRD_PARTY = /Doximity|Salesforce|Adobe|Microsoft|Infobip|Jira|Cvent|Zoom|ON24|SpotMe|Agentforce/;
const NOT_NAMED = 'Clients are not named for confidentiality.';
const stageNums = (c, ids) => ids.map((id) => c.stageMap[id].n).sort((a, b) => a - b);

// "Stages 05–06", "Stages 01–03 and 09", "Stage 04". Always derived from
// lifecycle.json, never hardcoded.
const stageList = (c, ids, { lower = false } = {}) => {
  const n = stageNums(c, ids);
  const w = lower ? 'stage' : 'Stage';
  const runs = [];
  for (const x of n) { const r = runs[runs.length - 1]; if (r && r[1] === x - 1) r[1] = x; else runs.push([x, x]); }
  const parts = runs.map(([a, b]) => (a === b ? pad(a) : `${pad(a)}–${pad(b)}`));
  const plural = n.length > 1 ? 's' : '';
  const list = parts.length < 2 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
  return `${w}${plural} ${list}`;
};
// {stages} and {stage:<id>} tokens in content copy resolve against lifecycle.json.
const fill = (c, text, ids = []) => String(text)
  .replace(/\{stages\}/g, () => stageList(c, ids, { lower: true }))
  .replace(/\{stage:([a-z]+)\}/g, (_, id) => pad(c.stageMap[id].n));

// One-line stage strip linking to the lifecycle on /how-we-work/. `line` is the
// copy-deck wording; `all` drops the stage numbers (programs that use every stage).
export const stageStrip = (c, ids, line = '', { all = false } = {}) => {
  const names = line || stageNums(c, ids).map((n) => { const s = c.lifecycle.stages[n - 1]; return s.short || s.name; }).join(' → ');
  return html`<p class="stage-strip">${all ? '' : html`<span class="stage-strip__n">Runs at ${stageList(c, ids, { lower: true })}</span>`}<span class="stage-strip__t">${names}</span><a href="${LIFECYCLE}" data-track="cta_click" data-cta="stage_strip">See the full lifecycle</a></p>`;
};

// Offer group of an offering (content/offer.json is the single source).
const groupOf = (c, slug) => {
  const i = c.offer.groups.findIndex((g) => g.items.some((it) => !it.kind && it.slug === slug));
  return i < 0 ? null : { n: pad(i + 1), ...c.offer.groups[i] };
};
const kickerFor = (c, slug) => { const g = groupOf(c, slug); return g ? `${g.n} · ${g.name}` : 'What we do'; };

// Banner ledger rows (Option A, v5-hero.css), from services.json / eventops.json / lifecycle.json only.
// Stages: see ledgerStages (one full name, two or three short names, four or more as ranges).
const ledgerStages = (c, ids) => {
  const st = stageNums(c, ids).map((n) => c.lifecycle.stages[n - 1]);
  // Banner standard: two lines at most. One stage: its full name. Two or three: short names. Four or more: the ranges.
  if (st.length === 1) return `${pad(st[0].n)} ${st[0].name}`;
  return st.length <= 3 ? st.map((s) => `${pad(s.n)} ${s.short || s.name}`).join(' · ') : stageList(c, ids);
};
const serviceLedger = (c, s) => {
  const tools = (s.tools || []).map(toolName).map((x) => x.name);
  const channels = s.how?.channels || [];
  return [
    ['Lifecycle stages', s.stageAll ? 'Alongside the lifecycle' : ledgerStages(c, s.stages || [])],
    tools.length ? ['Runs inside', fitList(tools, 36)] : ['Channels', fitList(channels.slice(0, 4))],
    ['How it runs', s.how?.title || ''],
  ];
};

const toolName = (t) => (typeof t === 'string' ? { name: t } : t);
const listNames = (arr) => (arr.length < 2 ? arr.join('') : `${arr.slice(0, -1).join(', ')} and ${arr[arr.length - 1]}`);
const faqLd = (faqs) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
// No links to indegene.com from offering, AI or proof blocks (owner, 13 Oct 2026): parent-site links are
// limited to the footer endorsement, the Privacy Policy and one source link per case page.

// A case headline by value, so its own verify note travels with it.
const metric = (k, value) => k.headline.find((h) => h.value === value) || k.headline[0];
const publicity = (k) => k.flags?.publicity;

// Exclusive accordion (native <details name>): problem → what changes.
const shifts = (name, items) => html`
  <div class="shifts svc-shifts">${items.map((p, i) => html`
    <details class="shift" name="${name}"${i === 0 ? raw(' open') : ''}>
      <summary><span class="shift__n" aria-hidden="true">${pad(i + 1)}</span><span class="shift__t">${p.title}</span><span class="shift__i" aria-hidden="true"></span></summary>
      <div class="shift__body"><p>${p.text}</p><p class="shift__us"><span class="h-label">What changes</span> ${p.change}</p></div>
    </details>`)}
  </div>`;

const whySection = (id, items, bg = '', lede = '') => html`
<section class="band${bg}" id="why" aria-labelledby="why-h">
  <div class="container split split--4-8 split--top">
    <div class="stack"><p class="kicker">The problem</p><h2 id="why-h">Why teams bring us in</h2>${lede ? html`<p class="why__lede">${lede}</p>` : ''}</div>
    ${shifts(`why-${id}`, items)}
  </div>
</section>`;

const stepCards = (steps) => html`<ol class="svc-steps svc-steps--${steps.length}">${steps.map((st, i) => html`<li><span class="svc-steps__n" aria-hidden="true">${pad(i + 1)}</span><strong>${st.title}</strong><span>${st.text}</span></li>`)}</ol>`;

const runByLine = (text, track) => html`<p class="svc-runby"><span class="h-label">Who runs it</span><span>${text} ${linkArrow(TEAM, 'Who runs your program', track)}</span></p>`;

// Compact case tile that leads with a chosen headline figure (copy deck §5).
const alsoTile = (c, a) => {
  const k = c.caseMap[a.slug];
  if (!k) return '';
  const m = metric(k, a.value);
  return html`
  <article class="card case-tile svp-also" data-case="${k.slug}">
    <div class="case-tile__metric"><span class="case-tile__value">${m.value}</span><span class="case-tile__label">${m.label}</span>${verify(m.verify)}</div>
    <h3><a href="/case-studies/${k.slug}/" class="stretched" data-track="case_card_click" data-case="${k.slug}">${k.cardTitle || k.title}</a></h3>
    <p class="svp-also__flags">${tag(k.therapyArea)}${verify(publicity(k))}${verify(a.verify)}</p>
  </article>`;
};

// Proof: one featured program (figures + line) and up to two compact tiles, in one row of equal-height
// cards (v5-proof.css): figures on one line, titles and tags aligned across cards. The svp--f<n>
// and svp--t<n> classes give the number of figures and tiles, which set the columns.
// Rendered only when a featured case exists ("needs proof" gaps stay empty).
const proofBlock = (c, p, slug, bg = ' band--mist') => {
  const k = p && c.caseMap[p.featured];
  if (!k) return '';
  const figs = (p.figures?.length ? p.figures : [k.headline[0].value]).map((v) => metric(k, v));
  const tiles = (p.also || []).map((a) => alsoTile(c, a)).filter(Boolean);
  return html`
<section class="band${bg}" id="proof" aria-labelledby="sproof-h">
  <div class="container">
    ${bandHead({ kicker: 'Proof', id: 'sproof-h', title: 'A program that shows it', lede: NOT_NAMED, split: true })}
    <div class="svp svp--f${figs.length} svp--t${tiles.length}">
      <article class="card svp__feat" data-case="${k.slug}">
        <div class="svp__figs svp__figs--${figs.length}">${figs.map((m) => html`<div class="svp__metric"><span class="svp__value">${m.value}</span><span class="svp__label">${m.label}${verify(m.verify)}</span></div>`)}</div>
        <div class="svp__body"><h3><a href="/case-studies/${k.slug}/" data-track="case_card_click" data-case="${k.slug}">${k.cardTitle || k.title}</a></h3>
        <p>${p.line}${verify(p.verify)}${verify(publicity(k))}</p></div>
        <div class="tags">${tag(k.therapyArea)}${tag(k.stage, 'muted')}</div>
      </article>
      ${tiles}
    </div>
    <div class="svp__links">${linkArrow('/case-studies/', 'Browse all case studies', `svc_cases_${slug}`)}</div>
  </div>
</section>`;
};

// Honest note where an offering has no published proof yet (UX P2-12, SEO P1-8).
const pendingProof = (p, slug, bg) => html`
<section class="band${bg}" id="proof" aria-labelledby="sproof-h">
  <div class="container split split--4-8 split--top">
    <div class="stack"><p class="kicker">Proof</p><h2 id="sproof-h">${p.title}</h2></div>
    <div class="stack">
      <p>${p.text}</p>
      <div class="svp__links">${p.links.filter((l) => !l.external).map((l) => linkArrow(l.href, l.label, `svc_proof_${slug}`))}</div>
    </div>
  </div>
</section>`;

// Compact sibling row, placed directly above the CTA band.
const relatedRow = (label, items) => html`
  <nav class="svc-rel" aria-label="${label}"><div class="container svc-rel__inner"><p class="h-label">${label}</p>
    <ul>${items.map(([href, name, track]) => html`<li><a href="${href}" data-track="cta_click" data-cta="${track}">${name}${icon('arrow')}</a></li>`)}</ul>
  </div></nav>`;

// Industry pages that list a service (industries.json "services"): linked back from the offering (SEO gap 7).
const industryRow = (c, slug, track) => {
  const inds = c.industries.filter((i) => (i.services || []).includes(slug));
  return inds.length ? relatedRow('Industries we run this for', inds.map((i) => [`/who-we-serve/${i.slug}/`, i.name, `${track}_${i.slug}`])) : '';
};

// Definitional questions on /what-we-do/ (SEO gap 9), from what the site already states.
const WWD_FAQ = [
  { q: 'What is omnichannel marketing and media operations?', a: 'It is the work of planning, building, releasing and measuring a brand’s campaigns, events and media across channels, so they run as one program. Omnichannel Marketing & Media Operations is Indegene’s practice for this work in life sciences. One accountable team runs it inside your platforms, sends content through your review and reports results against the measurement plan set at the brief.' },
  { q: 'Can we use only one service?', a: 'Yes. Each service can be used alone, or several can run on the same workflow, platforms and measurement.' },
  { q: 'Do you create or approve content?', a: 'No. We adapt approved content and route it to your review system. Your medical, legal and regulatory reviewers approve it. New content comes from Indegene’s Content team.' },
];

// ============================================================ WHAT WE DO (index)
// Cases without the virtual-support (V) flag, so these slots do not depend on that wording (SEO P1-6).
const WWD_PROOF = [
  { slug: 'urology-whitespace-primary-care', value: '1.9x' },
  { slug: 'eu-channel-mix-optimization', value: '~20%' },
  { slug: 'restless-legs-syndrome-mature-brand', value: '32%' },
];

export function servicesIndex(c) {
  const groups = c.offer.groups.map((g, i) => ({ ...g, n: pad(i + 1), offerings: g.items.filter((it) => !it.kind).map((it) => c.serviceMap[it.slug]).filter(Boolean) }));
  const all = groups.flatMap((g) => g.offerings);
  return {
    title: 'What we do',
    seoTitle: 'What we do: campaigns, events and media',
    description: 'Eight services in four groups: campaign and event operations, strategy and activation, marketing and media operations, and growth for life sciences.',
    breadcrumbs: [HOME, WWD],
    section: '/what-we-do/',
    body: html`
<div class="svx svx--v4">
<section class="phero" aria-labelledby="wwd-h"><div class="container phero__inner">
  <div class="phero__copy">
    ${breadcrumbs([HOME, { label: 'What we do' }])}
    <p class="kicker">Omnichannel Marketing &amp; Media Operations</p>
    <h1 id="wwd-h">What we do</h1>
    <p class="lead">Campaign, event, media and marketing operations for life sciences brands, run by one accountable team on your platforms.</p>
    <div class="actions phero__actions">
      ${button({ ...contactLink({ src: 'what-we-do' }), label: 'Talk to our team', track: 'wwd_hero_expert' })}
    </div>
  </div>
  ${heroLedger(groups.map((g) => [g.n, html`<a href="#wwd-${g.id}" data-track="cta_click" data-cta="wwd_jump_${g.id}">${g.name}</a>`]), { variant: 'jump' })}
</div></section>

<section class="offer" id="offer" aria-labelledby="offer-h">
  <div class="offer__shell">
    <h2 id="offer-h">What we <span class="offer__accent">offer</span></h2>
    <p class="offer__lead">Four groups, eight services. Bring us in for one, or let one team run them together.</p>
    ${offerPanels(c.offer.groups, { prefix: 'wwd', spine: { stages: c.lifecycle.stages, map: c.serviceMap } })}
  </div>
</section>

<section class="band band--mist" id="all" aria-labelledby="all-h">
  <div class="container">
    ${bandHead({ kicker: 'All services', id: 'all-h', title: 'Every service in one line', split: true, lede: 'Each service runs inside your platforms and review process.' })}
    <div class="wwd-list">${groups.map((g) => html`
      <div class="wwd-list__group">
        <p class="wwd-list__head"><span class="wwd-list__n" aria-hidden="true">${g.n}</span>${g.name}</p>
        <ul>${g.offerings.map((s) => html`<li><a href="${svcHref(s)}" data-track="solution_tile_click" data-solution="${s.slug}">${s.name}${icon('arrow')}</a><p>${s.oneLiner}</p></li>`)}</ul>
      </div>`)}</div>
  </div>
</section>

<section class="band" id="built-on" aria-labelledby="built-h">
  <div class="container">
    ${bandHead({ kicker: 'Built on', id: 'built-h', title: 'One way of working under every service', split: true })}
    <div class="grid grid--2 wwd-built">
      <article class="card wwd-built__tile"><span class="icon-tile">${icon('spark')}</span><h3><a class="stretched" href="/ai/" data-track="cta_click" data-cta="wwd_built_ai">AI & Indegene Cortex</a></h3><p>Indegene Cortex is the context layer that powers how modern life sciences operations run. Here, AI works inside the workflow and people approve what goes live.</p></article>
      <article class="card wwd-built__tile"><span class="icon-tile">${icon('loop')}</span><h3><a class="stretched" href="/how-we-work/" data-track="cta_click" data-cta="wwd_built_hww">Nine stages, one accountable team</a></h3><p>How a program runs, and who runs it.</p></article>
    </div>
  </div>
</section>

<section class="band band--mist" id="proof" aria-labelledby="wwd-proof-h">
  <div class="container">
    ${bandHead({ kicker: 'Proof', id: 'wwd-proof-h', title: 'Results from client programs', lede: NOT_NAMED, split: true })}
    <div class="grid grid--3 case-grid">${WWD_PROOF.map((a) => alsoTile(c, a))}</div>
    <div class="center-action">${linkArrow('/case-studies/', `Browse all ${c.cases.length} case studies`, 'wwd_cases')}</div>
  </div>
</section>

<section class="band" id="faq" aria-labelledby="wwd-faq-h">
  <div class="container split split--4-8 split--top">
    <div class="stack"><p class="kicker">FAQ</p><h2 id="wwd-faq-h">What omnichannel marketing and media operations means</h2></div>
    ${faqList(WWD_FAQ)}
  </div>
</section>
</div>
${ctaBand({ title: 'Not sure where to start? Talk to our team.', primary: { ...contactLink({ src: 'what-we-do' }), label: 'Talk to our team', track: 'wwd_cta_expert' } })}`,
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'What we do', mainEntity: { '@type': 'ItemList', itemListElement: all.map((s, i) => ({ '@type': 'ListItem', position: i + 1, url: `${c.site.baseUrl}${svcHref(s)}`, name: s.name })) } }, faqLd(WWD_FAQ)],
  };
}

// ============================================================ OFFERING PAGE
// At most one drawing per page (03-ux-visual.md P1-2; architecture §2.7).
const DRAW = {
  activation: (c) => activation(c),
  systemContext: (c) => systemContext(c),
  fieldHandoff: (c) => fieldHandoff(c),
  mediaFlow: (c, s) => mediaFlow(c, s.how.steps),
};

// Supporting blocks, each with the anchor a retired URL redirects to.
const contentReviewBlock = (s, bg) => {
  const r = s.contentReview;
  return html`
<section class="band${bg}" id="${r.id}" aria-labelledby="${r.id}-h">
  <div class="container">
    <div class="card svc-support">
      <div class="stack">
        <p class="kicker">${r.eyebrow}</p>
        <h2 id="${r.id}-h">${r.title}</h2>
        <p>${r.text}</p>
      </div>
      <ul class="checks">${r.items.map((t) => html`<li>${icon('check')}<span>${t}</span></li>`)}</ul>
    </div>
  </div>
</section>`;
};

const fieldBlock = (s, bg) => html`
<section class="band${bg}" id="${s.field.id}" aria-labelledby="${s.field.id}-h">
  <div class="container">
    <div class="card svc-support svc-support--solo">
      <div class="stack">
        <p class="kicker">Field coordination</p>
        <h2 id="${s.field.id}-h">${s.field.title}</h2>
        <p>${s.field.text}</p>
      </div>
    </div>
  </div>
</section>`;

const measurementBlock = (c, s, bg) => {
  const m = s.measurement;
  return html`
<section class="band${bg}" id="${m.id}" aria-labelledby="${m.id}-h">
  <div class="container">
    ${bandHead({ kicker: 'Measurement', id: `${m.id}-h`, title: m.title, lede: m.lede, split: true })}
    <ul class="svc-measure">${m.items.map((it) => html`<li><strong>${it.title}</strong> ${it.text}</li>`)}</ul>
    ${measurement(c)}
    <p class="svc-measure__note">${m.note}${verify(m.verify)}</p>
  </div>
</section>`;
};

export function servicePage(c, s) {
  const how = s.how || {};
  const faqs = (s.faq || []).map((f) => ({ q: f.q, a: fill(c, f.a, s.stages), verify: f.verify }));
  const tools = (s.tools || []).map(toolName);
  const draw = DRAW[how.drawing];
  const g = groupOf(c, s.slug);
  const siblings = (s.related || []).map((x) => c.serviceMap[x]).filter(Boolean);
  const hasProof = !!(s.proof && c.caseMap[s.proof.featured]);
  const toolNote = tools.length && tools.every((t) => INDEGENE_IP.test(t.name)) ? IP_NOTE : TM_NOTE;
  const channelTm = !tools.length && THIRD_PARTY.test((how.channels || []).join(' '));
  let alt = 0;
  const bg = () => (alt++ % 2 ? ' band--mist' : '');
  return {
    title: s.name,
    seoTitle: s.seo?.title || s.name,
    description: s.seo?.description || s.oneLiner,
    breadcrumbs: [HOME, WWD, { label: s.name, href: `/what-we-do/${s.slug}/` }],
    section: '/what-we-do/',
    body: html`
<div class="svx svx--v4${s.lean ? ' svx--lean' : ''}">
<section class="phero" aria-labelledby="svc-h"><div class="container phero__inner">
  <div class="phero__copy">
    ${breadcrumbs([HOME, WWD, { label: s.name }])}
    <p class="kicker">${kickerFor(c, s.slug)}</p>
    <h1 id="svc-h">${s.h1 || s.name}</h1>
    <p class="lead">${s.intro}${verify(s.introVerify)}</p>
    <div class="actions phero__actions">
      ${button({ ...contactLink({ topic: s.slug, src: s.slug }), label: 'Talk to our team', track: `svc_hero_${s.slug}` })}
    </div>
  </div>
  ${heroLedger(serviceLedger(c, s))}
</div></section>

${s.problem?.length ? whySection(s.slug, s.problem, bg(), s.problemLine) : ''}

<section class="band${bg()}" id="how" aria-labelledby="how-h">
  <div class="container">
    ${bandHead({ kicker: 'How it runs', id: 'how-h', title: how.title || 'How it runs', lede: how.lede, split: true })}
    ${stageStrip(c, s.stages, s.stageLine, { all: s.stageAll })}
    ${draw ? draw(c, s) : how.steps ? stepCards(how.steps) : ''}
    ${how.creative ? html`<p class="svc-how__note">${how.creative}</p>` : ''}
    <div class="svc-run">
      ${how.channels?.length ? html`<div class="svc-run__col">
        <p class="h-label">Channels</p>
        <p class="svc-run__tools">${how.channels.join(' · ')}</p>
        ${channelTm ? html`<p class="svc-run__tm">${TM_NOTE}</p>` : ''}
      </div>` : ''}
      ${tools.length ? html`<div class="svc-run__col">
        <p class="h-label">Platforms and IP</p>
        <p class="svc-run__tools">${tools.map((t, i) => html`${i ? ' · ' : ''}${t.name}${verify(t.verify)}`)}</p>
        <p class="svc-run__tm">${toolNote}</p>
      </div>` : ''}
      ${how.ai?.length ? html`<div class="svc-run__col">
        <p class="h-label">Where AI helps</p>
        <ul class="svc-run__ai">${how.ai.map((a, i) => html`<li>${icon('spark')}<span>${a}${i === 0 ? verify(how.aiVerify) : ''}</span></li>`)}</ul>
        <p>${linkArrow('/trust/#ai', 'How AI is governed', `svc_ai_${s.slug}`)}</p>
      </div>` : ''}
    </div>
    ${s.runBy ? runByLine(s.runBy, `svc_team_${s.slug}`) : ''}
  </div>
</section>

${s.contentReview ? contentReviewBlock(s, bg()) : ''}
${s.field ? fieldBlock(s, bg()) : ''}
${s.measurement ? measurementBlock(c, s, bg()) : ''}

<section class="band${bg()}" id="deliverables" aria-labelledby="deliv-h">
  <div class="container split split--4-8 split--top">
    <div class="stack">
      <p class="kicker">What you get</p>
      <h2 id="deliv-h">What this service delivers.</h2>
    </div>
    <ul class="checks checks--grid svc-deliv">${s.whatWeDo.map((w) => html`<li>${icon('check')}<div class="deliv"><strong>${w.title}</strong><span>${w.text}${verify(w.verify)}</span></div></li>`)}</ul>
  </div>
  ${s.complianceNote ? html`<div class="container"><aside class="svc-note" aria-label="Compliance note">${icon('shield')}<p>${s.complianceNote}</p></aside></div>` : ''}
</section>

${hasProof ? proofBlock(c, s.proof, s.slug, bg()) : s.proof?.pending ? pendingProof(s.proof.pending, s.slug, bg()) : ''}

${faqs.length ? html`<section class="band${bg()}" id="faq" aria-labelledby="sfaq-h">
  <div class="container split split--4-8 split--top">
    <div class="stack"><p class="kicker">FAQ</p><h2 id="sfaq-h">Questions buyers ask</h2></div>
    ${faqList(faqs.map((f) => ({ q: f.q, a: f.a })))}${faqs.some((f) => f.verify) ? html`<p class="svc-faq__vf">${faqs.filter((f) => f.verify).map((f) => verify(f.verify))}</p>` : ''}
  </div>
</section>` : ''}
</div>
${industryRow(c, s.slug, `svc_ind_${s.slug}`)}
${relatedRow(g ? `Also in ${g.name}, and next to it` : 'Related services', [...siblings.map((x) => [svcHref(x), x.name, `svc_rel_${x.slug}`]), ['/what-we-do/', 'All services', `svc_all_${s.slug}`]])}
${ctaBand({ title: s.cta?.title || `Talk to us about ${s.name}`, text: s.cta?.text, primary: { ...contactLink({ topic: s.slug, src: s.slug }), label: 'Talk to our team', track: `svc_cta_${s.slug}` } })}`,
    jsonLd: [
      { '@context': 'https://schema.org', '@type': 'Service', name: s.name, description: s.oneLiner, serviceType: s.name, provider: { '@id': `${c.site.baseUrl}/#practice` }, url: `${c.site.baseUrl}/what-we-do/${s.slug}/`, audience: { '@type': 'Audience', audienceType: 'Life sciences brand and commercial teams' } },
      ...(faqs.length ? [faqLd(faqs)] : []),
    ],
  };
}

// ============================================================ EVENTOPS
export function eventopsPage(c) {
  const ev = c.eventops;
  const evStages = ev.stages || ['deploy', 'field'];
  const faqs = ev.faq.map((f) => ({ q: f.q, a: fill(c, f.a, evStages) }));
  const connected = (ev.connected || []).filter((x) => c.serviceMap[x.service]);
  return {
    title: 'EventOps',
    seoTitle: ev.seo?.title || 'EventOps',
    description: ev.seo?.description || ev.intro,
    breadcrumbs: [HOME, WWD, { label: 'EventOps', href: '/eventops/' }],
    section: '/what-we-do/',   // EventOps is an offering under What we do (group 01)
    body: html`
<div class="svx svx--v4">
<section class="phero" aria-labelledby="ev-h"><div class="container phero__inner">
  <div class="phero__copy">
    ${breadcrumbs([HOME, WWD, { label: 'EventOps' }])}
    <p class="kicker">${kickerFor(c, 'event-operations')}</p>
    <h1 id="ev-h">${ev.headline}</h1>
    <p class="lead">${ev.intro}</p>
    <div class="actions phero__actions">
      ${button({ ...contactLink({ topic: 'event-operations', src: 'eventops' }), label: 'Talk to our team', track: 'eventops_hero' })}
    </div>
  </div>
  ${heroLedger([
    ['Lifecycle stages', ledgerStages(c, evStages)],
    ['Runs inside', fitList(ev.platforms || [])],
    ['How it runs', (ev.phases || []).map((p) => `${p.name} (${String(p.when || '').toLowerCase()})`).join(' · ')],
  ])}
</div></section>

${ev.problem?.length ? whySection('eventops', ev.problem, '', ev.problemLine) : ''}

<section class="band band--mist" id="formats" aria-labelledby="fmt-h">
  <div class="container">
    ${bandHead({ kicker: 'Formats', id: 'fmt-h', title: 'Four event formats, one operations team', lede: 'Each format runs on the same audience data, review process and follow-up campaigns as the rest of your omnichannel program.', split: true })}
    <div class="ev-formats">${ev.formats.map((f) => html`
      <article class="card ev-format" id="${f.id}" aria-labelledby="${f.id}-h">
        <div class="ev-format__top"><span class="icon-tile icon-tile--lg">${icon(f.icon)}</span></div>
        <h3 id="${f.id}-h">${f.name}</h3>
        <p>${f.text}</p>
      </article>`)}</div>
    ${ev.extras?.length ? html`<div class="ev-extras"><p class="h-label">Every event also includes</p><ul class="checks checks--grid">${ev.extras.map((w) => html`<li>${icon('check')}<div class="deliv"><strong>${w.title}</strong><span>${w.text}</span></div></li>`)}</ul></div>` : ''}
    <div class="ev-platforms" id="platforms">
      <p class="svc-run__tools"><span class="h-label">Event platforms we run on</span> ${listNames(ev.platforms || [])}</p>
      <p class="svc-run__tm ev-tm">${TM_NOTE}</p>
      ${ev.platformsNote ? html`<p class="svc-run__tm">${ev.platformsNote}</p>` : ''}
    </div>
  </div>
</section>

<section class="band" id="lifecycle" aria-labelledby="pr-h">
  <div class="container">
    ${bandHead({ kicker: 'How it runs', id: 'pr-h', title: 'Every event runs as one connected workflow', lede: 'Registration, the live session and follow-up are planned together. Each event feeds the next.', split: true })}
    ${eventOps(c)}
    ${ev.runBy ? runByLine(ev.runBy, 'eventops_team') : ''}
  </div>
</section>

${proofBlock(c, ev.featured, 'eventops', ' band--mist')}

<section class="band" id="faq" aria-labelledby="evfaq-h">
  <div class="container split split--4-8 split--top">
    <div class="stack"><p class="kicker">FAQ</p><h2 id="evfaq-h">Questions buyers ask</h2></div>
    ${faqList(faqs)}
  </div>
</section>
</div>
${industryRow(c, 'event-operations', 'eventops_ind')}
${relatedRow('Services connected to every event', connected.map((x) => [svcHref(c.serviceMap[x.service]), `${c.serviceMap[x.service].name}: ${x.why.charAt(0).toLowerCase()}${x.why.slice(1)}`, `eventops_rel_${x.service}`]))}
${ctaBand({ title: ev.cta?.title || 'Tell us about your next event.', text: ev.cta?.text, primary: { ...contactLink({ topic: 'event-operations', src: 'eventops' }), label: 'Talk to our team', track: 'eventops_cta' }, secondary: { href: '#formats', label: 'See formats', track: 'eventops_cta_formats' } })}`,
    jsonLd: [
      { '@context': 'https://schema.org', '@type': 'Service', name: 'EventOps (event operations)', description: ev.intro, serviceType: 'HCP event operations', provider: { '@id': `${c.site.baseUrl}/#practice` }, url: `${c.site.baseUrl}/eventops/`, audience: { '@type': 'Audience', audienceType: 'Life sciences brand, events and medical education teams' } },
      faqLd(faqs),
    ],
  };
}

// ============================================================ AI & CORTEX
const LAYER_ICONS = { decide: 'target', create: 'spark', orchestrate: 'network' };
const step = (x) => (typeof x === 'string' ? { text: x, check: false } : { text: x.text, check: !!x.check });

export function aiPage(c) {
  const ai = c.ai;
  const verb = (l) => l.name.split(':')[0];
  return {
    title: 'AI & Cortex',
    seoTitle: ai.seo?.title || 'AI & Cortex',
    description: ai.seo?.description || ai.intro,
    breadcrumbs: [HOME, { label: 'AI & Cortex', href: '/ai/' }],
    section: '/ai/',
    body: html`
<div class="svx svx--v4">
<section class="phero ai-hero" aria-labelledby="ai-h"><div class="container phero__inner">
  <div class="phero__copy">
    ${breadcrumbs([HOME, { label: 'AI & Cortex' }])}
    <p class="kicker">Powered by Indegene Cortex</p>
    <h1 id="ai-h">${ai.headline}</h1>
    <p class="lead">${ai.intro}</p>
    <div class="actions phero__actions">
      ${button({ ...contactLink({ topic: 'ai-cortex', src: 'ai' }), label: 'Talk to our team', track: 'ai_hero' })}
    </div>
  </div>
  ${heroLedger([
    ['AI layers', ai.layers.map(verb).join(' · ')],
    ['Where it works', stageList(c, c.lifecycle.stages.filter((st) => st.ai).map((st) => st.id))],
    // The Trust Center's one-sentence version of the human-governed principle (two lines, not three).
    ['Who decides', (((c.trust.sections.find((s) => s.id === 'ai') || {}).facts || []).flatMap((x) => String(x).split('. ')).map((s) => s.trim().replace(/[.]?$/, '.')).find((s) => s.includes(' decide '))) || (ai.principles.find((p) => /human/i.test(p.name)) || {}).text || ''],
  ])}
</div></section>

<section class="band" id="cortex" aria-labelledby="cx-h">
  <div class="container split split--top cx-intro">
    <div class="stack"><p class="kicker">Indegene Cortex</p><h2 id="cx-h">One context layer, three jobs in the workflow</h2></div>
    <div class="stack">
      <blockquote class="cortex-quote" cite="${ai.cortex.source}">“${ai.cortex.quote}”<cite>${ai.cortex.sourceLabel}${verify(ai.cortex.verify)}</cite></blockquote>
      <p class="cx-text">Each layer touches only the stages where it applies. People approve at every checkpoint.</p>
    </div>
  </div>
  <div class="container cx-draw">${aiLayers(c)}</div>
</section>

<section class="band band--mist" id="tools" aria-labelledby="tools-h">
  <div class="container">
    ${bandHead({ kicker: 'Tools by layer', id: 'tools-h', title: 'What each layer uses', lede: 'Each tool links to a published program where it was used alongside other levers.', split: true })}
    <p class="svc-run__tm">${TM_NOTE}</p>
    <div class="phase-tabs ai-tabs" data-tabs data-track-tabs="ai_layer">
      <div class="phase-tabs__list" role="tablist" aria-label="AI layers">${ai.layers.map((l, i) => html`
        <button type="button" role="tab" class="phase-tabs__tab" id="${l.id}" aria-controls="${l.id}-panel" aria-selected="${i === 0 ? 'true' : 'false'}" tabindex="${i === 0 ? '0' : '-1'}" data-step="${l.id}"><span class="phase-tabs__n">${icon(LAYER_ICONS[l.id] || 'spark')}${verb(l)}</span>${l.short || l.name}</button>`)}
      </div>
      ${ai.layers.map((l, i) => html`
      <div class="phase-tabs__panel ai-tabs__panel" role="tabpanel" tabindex="0" id="${l.id}-panel" aria-labelledby="${l.id}"${i === 0 ? '' : raw(' hidden')}>
        <h3>${l.name}</h3>
        <p>${l.text}${verify(l.verify)}</p>
        <ul class="ai-tools">${l.items.map((it) => { const k = it.proof ? c.caseMap[it.proof] : null; return html`
          <li><strong>${it.name}</strong><span>${it.text}</span>${k ? html`<a class="ai-tools__case" href="/case-studies/${k.slug}/">Used alongside other levers in: ${k.cardTitle || k.title}</a>` : ''}</li>`; })}</ul>
      </div>`)}
    </div>
  </div>
</section>

<section class="band" id="scenarios" aria-labelledby="scn-h">
  <div class="container">
    ${bandHead({ kicker: 'AI at work', id: 'scn-h', title: 'How the tools fit together, step by step', split: true, lede: ai.scenariosNote })}
    <div class="grid grid--3">${ai.scenarios.map((sc, i) => html`
      <article class="card scn" aria-labelledby="scn-${sc.id}-h">
        <p class="kicker">Scenario ${pad(i + 1)} · Illustrative</p>
        <h3 id="scn-${sc.id}-h">${sc.name}</h3>
        <ol class="scn__steps">${sc.steps.map(step).map((st) => html`<li${st.check ? raw(' class="is-check"') : ''}>${st.check ? html`<span class="scn__flag">Human checkpoint</span>` : ''}<span>${st.text}</span></li>`)}</ol>
      </article>`)}</div>
  </div>
</section>

<section class="band band--mist" id="principles" aria-labelledby="pri-h">
  <div class="container split split--4-8 split--top">
    <div class="stack"><p class="kicker">Governance</p><h2 id="pri-h">Three rules for every AI workflow</h2>${linkArrow('/trust/#ai', 'Read our AI governance in the Trust Center', 'ai_trust')}</div>
    <ul class="ai-rules">${ai.principles.map((p) => html`<li>${icon('shield')}<span><strong>${p.name}.</strong> ${p.text}</span></li>`)}</ul>
  </div>
</section>
</div>
${ctaBand({ title: 'See how AI would work in your operation', text: 'Talk to us about the AI tools, workflows and checkpoints that fit your brands.', primary: { ...contactLink({ topic: 'ai-cortex', src: 'ai' }), label: 'Talk to our team', track: 'ai_cta' }, secondary: { href: '/trust/#ai', label: 'Read our AI governance', track: 'ai_cta_trust' } })}`,
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'AI & Cortex', description: ai.seo?.description || ai.intro, url: `${c.site.baseUrl}/ai/`, about: ['Indegene Cortex', 'Salesforce Agentforce', 'Generative AI in life sciences marketing operations'] }],
  };
}
