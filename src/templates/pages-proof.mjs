import { html, raw } from '../lib/html.mjs';
import { STAGES, INDUSTRY_LABELS } from '../lib/content.mjs';
import {
  icon, button, linkArrow, bandHead, breadcrumbs, stat, caseTile, ctaBand, snapshot, verify, tag,
  stageChip, stagesLabel, isReview, contactLink, heroLedger, fitList,
} from './components.mjs';
import { caseDates, entityIds } from '../lib/seo.mjs';

// Uploaded case image (admin). The build sets src, width and height; alt text is required.
const caseImage = (k) => html`<figure class="case-image"><img src="${k.image.src}" alt="${k.image.alt}"${k.image.width ? raw(` width="${Number(k.image.width)}" height="${Number(k.image.height)}"`) : ''} loading="lazy" decoding="async"></figure>`;

// No media column: photograph slots were removed (owner decision, 13 Oct 2026), so the hero is text only.
// Light "ledger" banner (Option A, v5-hero.css): copy left; an optional heroLedger() on the right.
export const phero = (crumbs, kicker, title, lede, extra = '', ledger = '') => html`
<section class="phero"><div class="container phero__inner">
  <div class="phero__copy">${breadcrumbs(crumbs)}${kicker ? html`<p class="kicker">${kicker}</p>` : ''}<h1>${title}</h1>${lede ? html`<p class="lead">${lede}</p>` : ''}${extra}</div>
  ${ledger}
</div></section>`;

// Content notes attached to one field of a case: "results.3", "approach.0", "ip.1",
// "context", "client", "usdIncremental", "publicity". Rendered with verify() wherever
// that field shows, so the production gate sees every one (an editor can still add one in the admin).
const flag = (k, key) => verify(k.flags && k.flags[key]);
const METHOD_NOTE = 'Clients are not named for confidentiality.';
const TM_NOTE = 'Product names are trademarks of their respective owners. Their use does not imply endorsement by, or partnership with, those companies unless stated.';
const namesPlatform = (k) => /Doximity|Salesforce|SFMC|Einstein|Veeva|Marketo|LinkedIn|\bMeta\b|Adobe|Microsoft|Infobip|Cvent|Zoom|ON24|SpotMe|Agentforce/.test([...k.channels, ...k.approach, ...(k.delivered || []), ...k.results].join(' '));
const periodText = (p) => (p && p !== 'Not stated' ? p : 'not reported in the source case study');
const isDraft = (a) => String(a.status || '').toLowerCase() !== 'approved';
// The case-study compendium (a real PDF generated at build time) opens the download dialog in place.
// Without JavaScript the link goes to the contact form. If the compendium is ever removed from
// resources.json, the offer disappears with it (null), so nothing links to a missing document.
const compendium = (c, track) => {
  const d = (c.resources.downloads || []).find((x) => x.id === 'case-study-compendium' && x.gate === 'email');
  if (!d) return null;
  const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const link = contactLink({ topic: 'other', src: `download-${d.id}` });
  return { href: link.href, label: 'Get the compendium', track, iconName: 'download', attrs: `${link.attrs} data-download-gate="${esc(d.id)}" data-asset-title="${esc(d.title)}" data-asset="${esc(d.id)}"` };
};
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

const outcomesTable = (c, rows, t) => html`
  <div class="table-wrap" tabindex="0" role="region" aria-label="Incremental revenue and sales by program (scrollable)">
    <table class="table">
      <caption class="visually-hidden">Incremental revenue and sales reported by each program</caption>
      <thead><tr><th scope="col">Program</th><th scope="col">Therapy area</th><th scope="col">Stage</th><th scope="col" class="num">Incremental</th><th scope="col">Period</th><th scope="col">Method</th></tr></thead>
      <tbody>${rows.map((k) => html`<tr><th scope="row"><a href="/case-studies/${k.slug}/">${k.cardTitle || k.title}</a></th><td>${k.therapyArea}</td><td>${k.stage}</td><td class="num">${'$'}${k.usdIncremental}M${flag(k, 'usdIncremental')}</td><td>${periodText(k.period)}</td><td>${k.method}</td></tr>`)}</tbody>
      <tfoot><tr><th scope="row" colspan="3">Total (methods differ; not directly comparable)</th><td class="num">${'$'}${t.incrementalUsdM.toFixed(1)}M</td><td colspan="2"></td></tr></tfoot>
    </table>
  </div>`;

const methodList = () => html`
  <ul>
    <li>Figures are as reported in each published case study. Where a headline adds two figures from the same case study, the parts are shown. ${METHOD_NOTE}</li>
    <li>Where a program used a control or holdout group, the lift against control is stated in the case study. Other figures are as reported, against forecast or against a program target, as each case says.</li>
    <li>The total includes only programs that report incremental revenue or sales in US dollars.</li>
    <li>A saving described in more than one case study is counted once.</li>
  </ul>`;

// Totals, the figures behind them and the method, folded in from /case-studies/outcomes/.
function outcomesBand(c) {
  const t = c.totals;
  const rows = c.cases.filter((k) => typeof k.usdIncremental === 'number');
  const n = rows.length < 10 ? WORDS[rows.length] : String(rows.length);
  return html`
<section class="band band--mist proof-outcomes" id="outcomes" aria-labelledby="out-h">
  <div class="container">
    ${bandHead({ kicker: 'Outcomes at a glance', id: 'out-h', title: 'What the published programs report' })}
    <div class="stats stats--3 proof-outcomes__stats">
      ${stat({ value: String(c.cases.length), label: 'published programs, each with a reported result' }, { src: 'Published programs' })}
      ${stat({ value: String(t.therapyAreas.length), label: 'therapy areas with published programs' }, { src: 'Published programs' })}
      ${stat({ value: `$${t.incrementalUsdM.toFixed(1)}M`, label: `incremental revenue and sales reported across ${t.incrementalPrograms} programs` }, { src: 'Published programs' })}
    </div>
    <p class="proof-outcomes__caveat">Total of figures reported by ${n} programs. Measurement methods differ by program (see the table); the figures are not directly comparable.</p>
    <details class="proof-outcomes__table">
      <summary>${icon('info')}<span>Figures by program, with period and method</span></summary>
      ${outcomesTable(c, rows, t)}
    </details>
    <div class="proof-outcomes__method prose" id="method">
      <h3>How we report outcomes</h3>
      ${methodList()}
    </div>
  </div>
</section>`;
}

// Insight card for the hub: a "Read" affordance for visitors; a draft label in review builds only.
const insightTile = (a) => html`
  <article class="card insight-card proof-insight">
    <p class="kicker">${a.topic} · ${a.readMinutes} min read</p>
    <h3><a href="/insights/${a.slug}/" class="stretched">${a.title}</a></h3>
    <p>${a.dek}</p>
    <p class="proof-insight__foot">${isReview() && isDraft(a) ? html`<span class="proof-draft">Draft · not approved</span>` : ''}<span class="proof-insight__more">Read${icon('arrow')}</span></p>
  </article>`;

// Filter options for "Service used": the offerings in What we offer order (content/offer.json),
// limited to those at least one case uses; any other service a case uses follows.
// Values are service slugs, so ?service=event-operations and every new slug resolve.
const serviceOptions = (c) => {
  const used = new Set(c.cases.flatMap((k) => k.services));
  const order = (c.offer?.groups || []).flatMap((g) => g.items.filter((it) => !it.kind).map((it) => it.slug));
  const slugs = [...order.filter((s) => c.serviceMap[s]), ...c.services.map((s) => s.slug).filter((s) => !order.includes(s))];
  return slugs.filter((s) => used.has(s)).map((s) => [s, c.serviceMap[s].name]);
};

// ============================================================ LIBRARY
export function proofIndex(c) {
  const therapy = [...new Set(c.cases.map((k) => k.therapyArea))].sort();
  const stages = STAGES.filter((s) => c.cases.some((k) => k.stage === s));
  const industries = [...new Set(c.cases.map((k) => k.industry))];
  const select = (id, label, opts, all) => html`<div class="filter"><label for="${id}">${label}</label><select id="${id}" name="${id}" data-filter="${id}"><option value="">${all}</option>${opts.map(([v, l]) => html`<option value="${v}">${l}</option>`)}</select></div>`;
  return {
    title: 'Case studies',
    seoTitle: 'Omnichannel pharma marketing case studies',
    description: `${c.cases.length} omnichannel programs with measured outcomes, from sales and ROI to speed to market and service levels. Filter by service, therapy area and stage.`,
    breadcrumbs: [{ label: 'Home', href: '/' }, { label: 'Case studies', href: '/case-studies/' }],
    section: '/case-studies/',
    body: html`
${phero([{ label: 'Home', href: '/' }, { label: 'Case studies' }], 'Insights & proof', `${c.cases.length} programs, each with a reported result`, 'Programs across launch, whitespace and mature brands; find one like yours by service, therapy area or lifecycle stage.', html`<div class="phero__meta">${linkArrow('#outcomes', 'Totals, periods and methods')}</div>`, heroLedger([
  ['Therapy areas', `${c.totals.therapyAreas.length} therapy areas`],
  ['Brand stages', `${stages.length} brand stages`],
  ['Services used', `${c.services.filter((s) => c.cases.some((k) => k.services.includes(s.slug))).length} of our ${c.services.length} services`],
]))}
<section class="band" aria-labelledby="lib-h">
  <div class="container">
    <h2 id="lib-h" class="visually-hidden">Case-study library</h2>
    <button type="button" class="btn btn--secondary filters-toggle" data-filter-toggle aria-controls="case-filters" aria-expanded="true" hidden>Filter case studies<span data-filter-active></span></button>
    <form class="filters" id="case-filters" data-case-filter role="search" aria-label="Filter case studies">
      ${select('service', 'Service used', serviceOptions(c), 'All services')}
      ${select('therapy', 'Therapy area', therapy.map((x) => [x, x]), 'All therapy areas')}
      ${select('stage', 'Lifecycle stage', stages.map((x) => [x, x]), 'All stages')}
      ${industries.length > 1 ? select('industry', 'Industry', industries.map((x) => [x, INDUSTRY_LABELS[x]]), 'All industries') : ''}
      <button type="reset" class="btn btn--ghost" data-filter-reset>Clear filters</button>
    </form>
    <p class="results-count" role="status" aria-live="polite" data-results-count>Showing all ${c.cases.length} case studies</p>
    <div class="grid grid--3 case-grid" data-results>${c.cases.map((k) => caseTile(k))}</div>
    <div class="empty" data-empty hidden>
      <h3>No case study matches all of those filters</h3>
      <p>Try removing one filter, or tell us about your situation and we will share examples from published programs.</p>
      <div class="actions"><button type="button" class="btn btn--secondary" data-filter-reset>Clear filters</button>${button({ href: '/contact/', label: 'Talk to our team', track: 'library_empty_expert' })}</div>
    </div>
  </div>
</section>
${outcomesBand(c)}
${ctaBand({ title: 'Want every case study in one document?', text: 'The compendium collects all programs with context, approach and results, for evaluation committees.', primary: compendium(c, 'library_compendium') || { href: '/contact/', label: 'Discuss a similar challenge', track: 'library_expert' }, secondary: compendium(c, 'library_compendium') ? { href: '/contact/', label: 'Discuss a similar challenge', track: 'library_expert' } : null })}`,
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Case studies', mainEntity: { '@type': 'ItemList', itemListElement: c.cases.map((k, i) => ({ '@type': 'ListItem', position: i + 1, url: `${c.site.baseUrl}/case-studies/${k.slug}/`, name: k.cardTitle || k.title })) } }],
  };
}

// Banner ledger for a case (Option A): the period (or, when it is not stated, the region), the channels, then the
// therapy area (last, so phones, which show two rows, do not repeat the topic tag). All from the case record;
// rows with nothing reported are left out.
const stated = (v) => (v && !/^not (stated|described)/i.test(v) ? v : '');
const caseLedger = (k) => [
  stated(k.period) ? ['Period', k.period] : ['Region', k.region || ''],
  ['Channels', fitList((k.channels || []).slice(0, 4))],
  ['Therapy area', stated(k.therapyArea)],
];

// Industry pages that list this case (matchedCases) or serve its industry: linked back from the case.
const industriesFor = (c, k) => c.industries.filter((i) => (i.matchedCases || []).includes(k.slug) || i.industryKey === k.industry || (i.caseFilter?.stage || []).includes(k.stage));

// ============================================================ CASE STUDY
export function casePage(c, k) {
  const dates = caseDates(k);
  const inds = industriesFor(c, k);
  const ids = entityIds(c.site);
  const heroCta = contactLink({ case: k.slug, src: 'case-hero' });
  const related = c.cases.filter((x) => x.slug !== k.slug && x.services.some((s) => k.services.includes(s))).slice(0, 3);
  const stagesUsed = [...new Set(k.services.flatMap((s) => c.serviceMap[s].stages))];
  return {
    title: k.title,
    // Figures stay out of <title> and the meta description: those surfaces cannot carry a verify flag.
    seoTitle: k.cardTitle,
    description: k.seoDescription || k.summary,
    breadcrumbs: [{ label: 'Home', href: '/' }, { label: 'Case studies', href: '/case-studies/' }, { label: k.cardTitle, href: `/case-studies/${k.slug}/` }],
    section: '/case-studies/',
    ogType: 'article',
    key: 'case',
    dates,
    body: html`
<article class="case" data-case-slug="${k.slug}">
  <section class="phero"><div class="container phero__inner">
    <div class="phero__copy">${breadcrumbs([{ label: 'Home', href: '/' }, { label: 'Case studies', href: '/case-studies/' }, { label: k.cardTitle }])}
      <div class="tags">${tag(k.therapyArea)}${tag(k.stage, 'muted')}${tag(INDUSTRY_LABELS[k.industry], 'muted')}</div>
      <h1>${k.title}${flag(k, 'title')}</h1><p class="lead">${k.summary}</p>
      <div class="actions phero__actions">${button({ ...heroCta, label: 'Discuss a similar challenge', track: `case_hero_${k.slug}`, iconName: '' })}</div></div>
    ${heroLedger(caseLedger(k))}
  </div></section>
  <section class="case-results on-dark" aria-label="Headline results"><div class="container"><div class="stats stats--${Math.min(k.headline.length, 4)}">${k.headline.map((m) => stat(m, { src: 'Reported result' }))}</div></div></section>
  <div class="container case__layout">
    <aside class="case__aside">
      <p class="h-label">Program snapshot</p>
      ${snapshot(k)}
      <p class="h-label">Services used</p>
      <ul class="tags">${k.services.map((s) => html`<li><a class="tag" href="${c.serviceMap[s].href || `/what-we-do/${s}/`}">${c.serviceMap[s].name}</a></li>`)}</ul>
      <p class="h-label">Lifecycle stages</p>
      <p>${stageChip(stagesLabel(stagesUsed, c), '/how-we-work/#workflow')}</p>
      ${k.ip?.length ? html`<p class="h-label">Proprietary IP</p>
      <ul class="chips">${k.ip.map((x, i) => html`<li>${x}${flag(k, `ip.${i}`)}</li>`)}</ul>` : ''}
      ${inds.length ? html`<p class="h-label">Industries</p>
      <ul class="tags">${inds.map((i) => html`<li><a class="tag" href="/who-we-serve/${i.slug}/">${i.name}</a></li>`)}</ul>` : ''}
      ${button({ href: '/contact/', label: 'Discuss a similar challenge', track: `case_aside_${k.slug}`, iconName: '' })}
    </aside>
    <div class="case__body prose">
      <section aria-labelledby="ctx-h"><h2 id="ctx-h">Context</h2><p>${k.context}${flag(k, 'context')}${flag(k, 'client')}</p></section>
      <section aria-labelledby="ch-h"><h2 id="ch-h">The challenge</h2><ul>${k.challenge.map((x, i) => html`<li>${x}${flag(k, `challenge.${i}`)}</li>`)}</ul></section>
      <section aria-labelledby="ap-h"><h2 id="ap-h">Our approach</h2><ol class="approach">${k.approach.map((x, i) => html`<li>${x}${flag(k, `approach.${i}`)}</li>`)}</ol></section>
      ${k.delivered?.length ? html`<section aria-labelledby="dl-h"><h2 id="dl-h">What we delivered</h2><ul class="delivered">${k.delivered.map((x, i) => html`<li>${x}${flag(k, `delivered.${i}`)}</li>`)}</ul>${k.image?.src ? caseImage(k) : ''}</section>` : k.image?.src ? caseImage(k) : ''}
      <section aria-labelledby="rs-h"><h2 id="rs-h">Impact</h2><ul class="results">${k.results.map((x, i) => html`<li>${icon('check')}<span>${x}${flag(k, `results.${i}`)}</span></li>`)}</ul>
        <p class="method-note">Results as reported for this program. Period: ${periodText(k.period)}. Measurement: ${k.method}. ${METHOD_NOTE} <a href="/case-studies/#method">How we report outcomes</a>.${flag(k, 'period')}${flag(k, 'publicity')}${flag(k, 'virtual')}</p>
        ${namesPlatform(k) ? html`<p class="method-note">${TM_NOTE}</p>` : ''}
        ${k.parentUrl ? html`<p class="case-source" data-case-source><a href="${k.parentUrl}" rel="noopener" data-track="outbound_click" data-cta="case_source_${k.slug}">Source: Indegene case study<span class="visually-hidden"> (opens indegene.com)</span></a><span class="case-source__note">Figures and labels as published on indegene.com.</span></p>` : ''}
      </section>
    </div>
  </div>
</article>
<section class="band band--mist" aria-labelledby="rel-h">
  <div class="container">
    ${bandHead({ kicker: 'Related programs', id: 'rel-h', title: 'Programs that used the same services' })}
    <div class="grid grid--3 case-grid">${related.map((x) => caseTile(x))}</div>
  </div>
</section>
${ctaBand({ title: 'Have a brand in a similar position?', text: 'Talk to our team about programs like this one.', primary: { href: '/contact/', label: 'Talk to our team', track: `case_band_${k.slug}` }, secondary: compendium(c, 'case_band_compendium') })}`,
    // datePublished / dateModified are added by layout() from this case's own dates (caseDates in src/lib/seo.mjs).
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'Article', headline: k.cardTitle, description: k.seoDescription || k.summary, about: [k.therapyArea, 'Omnichannel HCP engagement'], author: { '@id': ids.practice }, publisher: { '@id': ids.practice }, image: `${c.site.baseUrl}${k.image?.src || c.site.defaultOgImage}`, mainEntityOfPage: `${c.site.baseUrl}/case-studies/${k.slug}/` }],
  };
}

// ============================================================ OUTCOMES
// Folded into /case-studies/ (#outcomes, #method). Kept exported until the platform
// owner drops the route and 301s /case-studies/outcomes/ to /case-studies/.
export function outcomesPage(c) {
  const t = c.totals;
  const rows = c.cases.filter((k) => typeof k.usdIncremental === 'number');
  return {
    title: 'Outcomes at a glance',
    description: 'Totals across published programs, with the figures behind them, their periods and how each outcome was measured.',
    breadcrumbs: [{ label: 'Home', href: '/' }, { label: 'Case studies', href: '/case-studies/' }, { label: 'Outcomes', href: '/case-studies/outcomes/' }],
    section: '/case-studies/',
    body: html`
${phero([{ label: 'Home', href: '/' }, { label: 'Case studies', href: '/case-studies/' }, { label: 'Outcomes at a glance' }], 'Insights & proof', 'Outcomes at a glance', 'The totals we quote, the programs behind them, and how each was measured. Every number traces to a case study.')}
<section class="band band--navy" aria-label="Totals"><div class="container"><div class="stats stats--3 on-dark">
  ${stat({ value: `$${t.incrementalUsdM.toFixed(1)}M`, label: `incremental revenue and sales reported across ${t.incrementalPrograms} programs (methods differ; not directly comparable)` }, { size: 'xl', src: 'Published programs' })}
  ${stat({ value: `$${t.savingsUsdM}M`, label: 'saved in one digital-first transition (counted once)' }, { size: 'xl', src: 'Published programs' })}
  ${stat({ value: String(t.therapyAreas.length), label: 'therapy areas with published programs' }, { size: 'xl', src: 'Published programs' })}
</div></div></section>
<section class="band" aria-labelledby="tbl-h">
  <div class="container">
    ${bandHead({ kicker: 'The figures', id: 'tbl-h', title: 'Incremental revenue and sales by program' })}
    ${outcomesTable(c, rows, t)}
  </div>
</section>
<section class="band band--mist" id="method" aria-labelledby="m-h">
  <div class="container container--text prose">
    <h2 id="m-h">How we report outcomes</h2>
    ${methodList()}
  </div>
</section>
${ctaBand({ title: 'Have a brand in a similar position?', text: 'Talk to our team about these programs.', primary: { href: '/contact/', label: 'Talk to our team', track: 'outcomes_band' }, secondary: { href: '/case-studies/', label: 'All case studies', track: 'outcomes_band_cases' } })}`,
  };
}

// ============================================================ INSIGHTS
export function insightsIndex(c) {
  return {
    title: 'Insights',
    seoTitle: 'Omnichannel pharma marketing insights',
    description: 'Points of view on omnichannel measurement, whitespace growth, Digital Rep Equivalence and AI in life sciences marketing and media operations.',
    // Out of the index (and sitemap) while every article is still a draft.
    noindex: c.insights.every(isDraft),
    breadcrumbs: [{ label: 'Home', href: '/' }, { label: 'Insights', href: '/insights/' }],
    section: '/insights/',
    body: html`
${phero([{ label: 'Home', href: '/' }, { label: 'Insights' }], 'Insights & proof', 'Insights', 'Points of view from the practice, grounded in program results.')}
<section class="band" aria-labelledby="all-ins-h"><div class="container"><h2 id="all-ins-h" class="visually-hidden">All insights</h2><div class="grid grid--3">${c.insights.map(insightTile)}</div></div></section>`,
  };
}

export function insightPage(c, a) {
  const block = (b) => (b.h ? html`<h2>${b.h}</h2>` : b.p ? html`<p>${b.p}${verify(b.verify)}</p>` : b.list ? html`<ul>${b.list.map((x) => html`<li>${x}</li>`)}</ul>` : '');
  return {
    title: a.title, seoTitle: a.seoTitle,
    description: a.seoDescription || a.dek,
    // Drafts stay out of the sitemap and the search index until approved (status "approved").
    noindex: isDraft(a),
    breadcrumbs: [{ label: 'Home', href: '/' }, { label: 'Insights', href: '/insights/' }, { label: a.title, href: `/insights/${a.slug}/` }],
    section: '/insights/',
    ogType: 'article',
    body: html`
<article class="article">
  <section class="phero"><div class="container phero__inner"><div>
    ${breadcrumbs([{ label: 'Home', href: '/' }, { label: 'Insights', href: '/insights/' }, { label: a.topic }])}
    <p class="kicker">${a.topic} · ${a.readMinutes} min read</p>
    <h1>${a.title}</h1>
    <p class="lead">${a.dek}</p>
    ${isReview() && isDraft(a) ? html`<p class="proof-draft proof-draft--banner" role="note">Draft for expert review. Not approved for publication, and kept out of search until it is.</p>` : ''}
  </div></div></section>
  <div class="container container--text prose">${a.body.map(block)}
    <h2>Related services</h2>
    <ul>${a.services.map((s) => html`<li><a href="${c.serviceMap[s].href || `/what-we-do/${s}/`}">${c.serviceMap[s].name}</a></li>`)}</ul>
  </div>
</article>
${ctaBand({ title: 'Discuss this with the practice', primary: { href: '/contact/', label: 'Talk to our team', track: `insight_band_${a.slug}` } })}`,
    // No datePublished/author yet: insights.json has only a draft date and a placeholder author.
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.seoDescription || a.dek, publisher: { '@id': `${c.site.baseUrl}/#practice` }, mainEntityOfPage: `${c.site.baseUrl}/insights/${a.slug}/` }],
  };
}

export { raw };
