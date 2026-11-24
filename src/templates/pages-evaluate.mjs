import { html, raw } from '../lib/html.mjs';
import {
  icon, button, linkArrow, bandHead, breadcrumbs, stat, caseTile, ctaBand, tag, alert, stageChip as chip,
  faqList, serviceCard, aiServiceCard, term, insightCard, stageChip, isReview, isStaticReview, certLine, contactLink, heroLedger,
} from './components.mjs';
import { leadForm } from './forms.mjs';
import { phero } from './pages-proof.mjs';
import { offerings } from './layout.mjs';

// Offerings for /rfp/ scope, grouped as in the mega menu (content/offer.json).
// A service card is used when services.json has the offering; otherwise a plain link card.
// An offering that runs alongside the lifecycle (AI Search Optimization) says so, not stage numbers (compliance P2-5).
const alongsideCard = (s) => html`
  <article class="card svc-card">
    <div class="svc-card__top"><span class="icon-tile">${icon(s.icon)}</span>${chip('Alongside the lifecycle')}</div>
    <h3><a class="stretched" href="${s.href || `/what-we-do/${s.slug}/`}" data-track="solution_tile_click" data-solution="${s.slug}">${s.name}</a></h3>
    <p>${s.oneLiner}</p>
    <span class="svc-card__go">Explore${icon('arrow')}</span>
  </article>`;
const TM_NOTE = 'Product names are trademarks of their respective owners. Their use does not imply endorsement by, or partnership with, those companies unless stated.';
const offerCard = (c, x) => (c.serviceMap[x.slug]?.stageAll ? alongsideCard(c.serviceMap[x.slug]) : c.serviceMap[x.slug] ? serviceCard(c.serviceMap[x.slug], c) : html`
  <article class="card svc-card"><div class="svc-card__top"><span class="icon-tile">${icon(x.icon)}</span></div><h3><a class="stretched" href="${x.href}" data-track="solution_tile_click" data-solution="${x.slug}">${x.name}</a></h3><p>${x.desc}</p><span class="svc-card__go">Explore${icon('arrow')}</span></article>`);
// Who runs a program (copy deck §6). Shown with the engagement models; the canonical section is /how-we-work/#team.
const TEAM_ROLES = [
  ['Engagement managers', 'The accountable lead for your program: delivery, governance, KPIs and service levels across every service on your account.'],
  ['Omnichannel orchestrators', 'Plan and run your omnichannel program day to day, set tactic KPIs and coordinate your stakeholders, agencies and Indegene teams.'],
  ['Liaisons', 'Your single point of contact between brand teams, agencies and Indegene delivery. They turn brand goals into briefs and keep assets moving through your review process.'],
];

// Readable names for internal links in the evaluator checklist (raw paths are not link text).
const PAGE_NAMES = {
  '/about/': 'About the practice', '/what-we-do/': 'What we do', '/eventops/': 'EventOps',
  '/ai/': 'AI and Indegene Cortex', '/case-studies/': 'Case studies', '/who-we-serve/': 'Who we serve', '/how-we-work/': 'How we work',
  '/rfp/#models': 'Engagement models (on this page)', '/how-we-work/#team': 'How we work: who runs your program', '/trust/': 'Trust Center', '/contact/': 'Contact',
};
const pageName = (c, href) => {
  if (PAGE_NAMES[href]) return PAGE_NAMES[href];
  const svc = c.services.find((x) => (x.href || `/what-we-do/${x.slug}/`) === href);
  return svc ? svc.name : href;
};
// Name an external source by what it is, not "source".
const sourceName = (url) => {
  const u = String(url);
  if (/technical-and-organizational-measures/.test(u)) return 'Indegene technical and organizational measures (PDF)';
  if (/indegene\.com\/policies$/.test(u)) return 'Indegene policies (Technical and Organizational Measures)';
  if (/\/about\/recognition/.test(u)) return 'Indegene recognition page';
  if (/\/about\/our-story/.test(u)) return 'Indegene: our story';
  return 'indegene.com';
};

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

// ============================================================ RFP HUB
export function rfpPage(c) {
  const r = c.resources;
  // One way in: the contact form with the "RFP or vendor evaluation" topic preselected (no RFP desk, form or
  // document pack). The source goes in a data attribute, not the URL (contactLink).
  const talk = contactLink({ topic: 'rfp', src: 'rfp' });
  return {
    title: 'Planning an RFP?',
    seoTitle: 'RFP and vendor evaluation guide',
    description: 'What sourcing teams need to evaluate Omnichannel Marketing & Media Operations, a practice of Indegene: offerings, evidence, engagement models and security.',
    breadcrumbs: [{ label: 'Home', href: '/' }, { label: 'Planning an RFP?', href: '/rfp/' }],
    section: '/rfp/',
    key: 'rfp',
    body: html`
<section class="phero"><div class="container phero__inner">
  <div class="phero__copy">${breadcrumbs([{ label: 'Home', href: '/' }, { label: 'Planning an RFP?' }])}
    <p class="kicker">For sourcing and evaluation teams</p>
    <h1>What evaluators need, in one place</h1>
    <p class="lead">Offerings, evidence, engagement models, governance and security, in one place.</p>
    <div class="actions phero__actions">${button({ ...talk, label: 'Talk to our team', track: 'rfp_hero_contact' })}</div>
  </div>
  ${heroLedger([
    ['Programs', html`<span class="ledger__fig">${c.cases.length}</span> published, each with measured outcomes`],
    ['Reported results', html`<span class="ledger__fig">$${c.totals.incrementalUsdM.toFixed(1)}M</span> incremental revenue and sales across ${c.totals.incrementalPrograms} programs<sup aria-hidden="true">*</sup>`],
    ['Engagement models', html`<span class="ledger__fig">${r.engagementModels.length}</span>, including gain-share`],
  ])}
</div></section>
<div class="container phero-notes"><p><span aria-hidden="true">* </span>Total of figures reported by ${WORDS[c.totals.incrementalPrograms] || c.totals.incrementalPrograms} programs. Measurement methods differ by program; the figures are not directly comparable. Programs: published case studies. Engagement models: listed on this page.</p></div>
${ratingsBlock(c, 'Source: indegene.com')}
<nav class="jump" aria-label="On this page"><div class="container"><ul>
  <li><a href="#checklist">Evaluator checklist</a></li><li><a href="#scope">What we can support</a></li><li><a href="#models">Engagement models</a></li><li><a href="#security">Security</a></li>
</ul></div></nav>
<section class="band" id="checklist" aria-labelledby="chk-h">
  <div class="container">
    ${bandHead({ kicker: 'Evaluator checklist', id: 'chk-h', title: 'What evaluators ask for, and where to find it', lede: 'Where each item is on this site.', split: true })}
    <div class="table-wrap" tabindex="0" role="region" aria-label="Evaluator checklist table (scrollable)">
      <table class="table">
        <thead><tr><th scope="col">You need</th><th scope="col">Where</th></tr></thead>
        <tbody>${r.evaluatorChecklist.map((row) => html`<tr><th scope="row">${row.need}</th><td><a href="${row.where}">${pageName(c, row.where)}</a></td></tr>`)}</tbody>
      </table>
    </div>
  </div>
</section>
<section class="band band--mist" id="scope" aria-labelledby="scope-h">
  <div class="container">
    ${bandHead({ kicker: 'What we can support', id: 'scope-h', title: 'Scope you can evaluate us for', split: true, lede: `${c.site.positioning || ''} Eight offerings in four groups, with AI built into each.`.trim() })}
    <div class="rfp-scope">${offerings(c).map((g) => html`<div class="rfp-scope__grp"><h3 class="h4 rfp-scope__group" id="scope-${g.id}"><span class="mega__col-num">${g.n}</span> ${g.name}</h3>
      <div class="rfp-scope__grid">${g.items.map((x) => offerCard(c, x))}</div></div>`)}
      <div class="rfp-scope__grp"><h3 class="h4 rfp-scope__group" id="scope-ai">Built into every offering</h3><div class="rfp-scope__grid">${aiServiceCard()}</div></div></div>
    <p class="small muted rfp-scope__note">New content, medical writing and MLR review operations come from Indegene's Content team; medical-affairs programs from Indegene Medical Affairs. We adapt approved content and route it through your review.</p>
    <p class="small muted rfp-scope__note">${TM_NOTE}</p>
  </div>
</section>
<section class="band" id="models" aria-labelledby="models-h">
  <div class="container">
    ${bandHead({ kicker: 'Engagement models', id: 'models-h', title: 'How we can be contracted', lede: 'Each model has been used in a published program unless noted. Every model is run by the same client-facing team.', split: true })}
    <div class="grid grid--3">${r.engagementModels.map((m) => html`<article class="card card--plain"><h3 class="h4">${m.name}</h3><p class="small muted">${m.text}</p>${m.evidence ? html`<p class="small"><strong>Evidence:</strong> ${/^no published case study/i.test(m.evidence) ? 'not yet in a published case study.' : m.evidence}</p>` : ''}</article>`)}</div>
    <div class="rfp-team" role="group" aria-labelledby="rfp-team-h"><h3 class="h4" id="rfp-team-h">Who runs your program</h3>
      <dl class="rfp-team__list">${TEAM_ROLES.map(([name, text]) => html`<div><dt>${name}</dt><dd>${text}</dd></div>`)}</dl>
      ${linkArrow('/how-we-work/#team', 'How the team works')}</div>
  </div>
</section>
<section class="band" id="security" aria-labelledby="sec-h">
  <div class="container split">
    <div class="stack stack--lg">
      <div class="stack"><p class="kicker">Security and governance</p><h2 id="sec-h">Security, privacy, regulatory and AI governance</h2></div>
      <p class="lead">${certLine(c)} The Trust Center sets out how data, review, AI and accessibility are handled.</p>
      <div class="actions">${button({ href: '/trust/', label: 'Visit the Trust Center', variant: 'secondary', iconName: '', track: 'rfp_trust' })}</div>
    </div>
    <div class="card card--plain">
      <h3 class="h4">Delivery and governance</h3>
      <ul class="checks"><li>${icon('check')}<span>Ownership, decision paths and escalation logic defined before delivery starts</span></li><li>${icon('check')}<span>Approvals, QA and validation structured from brief to release</span></li><li>${icon('check')}<span>KPI and measurement logic set before execution, with control groups where the program allows</span></li></ul>
      ${linkArrow('/how-we-work/', 'How we work')}
    </div>
  </div>
</section>`,
  };
}

// The three public Indegene ratings (docs/parent-audit/01-parent-facts.md §E1), as plain text with a
// plain-text source and no link (parent-site links stay at the minimum).
export const ratingsBlock = (c, sourceLine) => {
  const r = c.credentials.ratings;
  if (!r || !(r.items || []).length) return '';
  return html`<section class="band band--tight ratings" aria-labelledby="ratings-h"><div class="container">
  <h2 id="ratings-h" class="h4">${r.title}</h2>
  <ul class="checks ratings__list">${r.items.map((x) => html`<li>${icon('award')}<span><strong>${x.title}.</strong> ${x.detail}</span></li>`)}</ul>
  <p class="small muted ratings__src">${sourceLine}</p>
</div></section>`;
};

// ============================================================ TRUST
// Banner ledger (Option A): certifications from credentials.json, the release rule and the WCAG status from trust.json.
const trustLedger = (c) => {
  const cert = c.credentials.badges.find((b) => b.title === 'Certified');
  const cmmi = c.credentials.badges.find((b) => /^CMMI/.test(b.title));
  const facts = (id) => (c.trust.sections.find((s) => s.id === id) || {}).facts || [];
  const sentences = (id) => facts(id).flatMap((x) => String(x).split('. ')).map((s) => s.trim().replace(/[.]?$/, '.'));
  const decide = sentences('ai').find((s) => s.includes(' decide '));
  const wcagFact = facts('accessibility').find((x) => String(x).includes('Conformance status: '));
  const wcag =wcagFact ? String(wcagFact).split('Conformance status: ')[1].split('. ')[0].replace(/[.]$/, '') : '';
  return [
    // Standard names only (two lines at most); years and the certifying body are in the band below.
    ['Certifications', [...(cert ? cert.detail.split(';')[0].replace(/\s*\([^)]*\)/g, '').replace(/:\d{4}/g, '').split(' and ') : []), cmmi ? cmmi.title : ''].filter(Boolean).join(', ')],
    ['Responsible AI', decide ? decide.trim() : ''],
    ['Accessibility', wcag ? wcag[0].toUpperCase() + wcag.slice(1) : ''],
  ];
};
export function trustPage(c) {
  return {
    title: 'Trust Center',
    seoTitle: 'Trust Center: security, privacy and AI',
    description: 'Information security, privacy and HCP data, regulatory and pharmacovigilance processes, responsible AI and accessibility at Indegene.',
    breadcrumbs: [{ label: 'Home', href: '/' }, { label: 'Trust Center', href: '/trust/' }],
    section: '/trust/',
    body: html`
${phero([{ label: 'Home', href: '/' }, { label: 'Trust Center' }], '', 'Security, privacy, compliance and responsible AI', 'How we protect data, route content through your review, govern AI and keep this website accessible.', html`<div class="actions phero__actions">${button({ ...contactLink({ topic: 'other', src: 'trust-hero' }), label: 'Ask a security or compliance question', track: 'trust_hero_question', iconName: '' })}</div>`, heroLedger(trustLedger(c)))}
<section class="trust" aria-label="Indegene certifications"><div class="container"><div class="badges-wrap" tabindex="0" role="region" aria-label="Indegene certifications (scrollable)"><ul class="badges">${c.credentials.badges.filter((b) => b.title === 'Certified' || b.title.startsWith('CMMI')).map((b) => html`<li class="badge">${b.citation ? html`<span class="visually-hidden">${b.citation}. </span>` : ''}<span class="badge__title"${b.citation ? raw(' aria-hidden="true"') : ''}>${icon('shield')}${b.title}</span><span class="badge__detail"${b.citation ? raw(' aria-hidden="true"') : ''}>${b.detail}</span><span class="badge__year">Indegene · Source: ${sourceName(b.source)}</span></li>`)}</ul></div></div></section>
${ratingsBlock(c, 'Source: Indegene’s recognition page.')}
<nav class="jump" aria-label="On this page"><div class="container"><ul>${c.trust.sections.map((s) => html`<li><a href="#${s.id}">${s.title}</a></li>`)}</ul></div></nav>
${c.trust.sections.map((s, i) => html`
<section class="band${i % 2 ? ' band--mist' : ''}" id="${s.id}" aria-labelledby="${s.id}-h">
  <div class="container split split--top">
    <div class="stack"><h2 id="${s.id}-h">${s.title}</h2><p class="lead">${s.intro}</p></div>
    <div class="stack">
      ${s.facts.length ? html`<ul class="checks">${s.facts.map((f) => html`<li>${icon('check')}<span>${f}</span></li>`)}</ul>` : ''}
      ${s.id === 'security' ? html`<ul class="checks"><li>${icon('check')}<span>${certLine(c)}</span></li></ul>` : ''}
      ${s.knownIssues?.length ? html`<h3 class="h4" id="${s.id}-issues-h">${s.knownIssuesTitle || 'Known issues'}</h3>
      <ul>${s.knownIssues.map((x) => html`<li>${x}</li>`)}</ul>` : ''}
    </div>
  </div>
</section>`)}`,
  };
}

// ============================================================ CONTACT
export function contactPage(c) {
  return {
    title: 'Talk to our team',
    seoTitle: 'Contact our marketing and media operations team',
    description: 'Talk to an Indegene practice lead about campaigns, events, media, marketing operations or AI, plan an RFP, or find the privacy contact.',
    breadcrumbs: [{ label: 'Home', href: '/' }, { label: 'Contact', href: '/contact/' }],
    section: '/contact/',
    key: 'contact',
    stickyCta: false,
    body: html`
<section class="contact-page">
  <div class="container contact">
    <div class="contact__intro">
      ${breadcrumbs([{ label: 'Home', href: '/' }, { label: 'Contact' }])}
      <h1>Talk to our team</h1>
      <p class="lead">Tell us about your brands, channels, media or events. A practice lead will arrange a 30-minute conversation.</p>
      <p class="contact__next">We reply to agree a time that works for you.</p>
      <p class="contact__other" id="rfp">Planning an RFP? See the <a href="/rfp/" data-track="contact_route_rfp">RFP guide</a> <span aria-hidden="true">·</span> Privacy requests: <a href="mailto:${c.site.contacts.privacy}">${c.site.contacts.privacy}</a></p>
    </div>
    <div class="contact__form">${leadForm('expert', c.site, { remember: false, collapseNotice: true })}</div>
  </div>
</section>`,
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'ContactPage', name: 'Talk to our team' }],
  };
}

export function thanksPage(c) {
  return {
    title: 'Thank you', description: 'Your request has been received.', noindex: true, stickyCta: false,
    body: html`${phero([{ label: 'Home', href: '/' }, { label: 'Thank you' }], '', 'Thank you', '')}
    <section class="band"><div class="container container--text stack stack--lg">${alert('success', 'We have your request', 'The right team will contact you to arrange the next step.')}
      <div class="actions">${button({ href: '/case-studies/', label: 'Browse case studies', variant: 'secondary', iconName: '' })}${button({ href: '/', label: 'Back to home', variant: 'ghost', iconName: '' })}</div></div></section>`,
  };
}

// /privacy/ is redirected to the Indegene Privacy Policy (content/redirects.json),
// so only /cookies/ is built. It documents what this site itself stores, which the
// parent policy does not cover. It names the parent policies without linking them; the footer
// carries the one Privacy Policy link (13 Oct 2026).
export function legalPage(c, kind) {
  const pol = c.site.policies || {};
  const ext = (href, label) => html`<a href="${href}">${label}</a>`;
  const pages = {
    privacy: ['Privacy', 'This website follows the Indegene Privacy Policy.', [
      html`This website is operated by Indegene and follows the ${ext(pol.privacy, 'Indegene Privacy Policy')}.`,
      'Form submissions are used to respond to the request and route it to the right team and, if you opt in, to send insights.',
      html`Privacy questions: <a href="mailto:${c.site.contacts.privacy}">${c.site.contacts.privacy}</a>.`,
    ]],
    cookies: ['Cookie Policy', 'How this website uses cookies and similar browser storage, and how to change your choice.', [
      html`<strong>Your consent choice (strictly necessary).</strong> When you choose Accept or Reject, the choice, the version of the banner wording and the date are kept in your browser’s local storage (<code>ommo-consent</code>) so we do not ask on every page. We ask again after 12 months or when the wording changes.`,
      html`<strong>Analytics (only if you accept).</strong> Page views, clicks on calls to action, form starts and submissions, downloads and scroll depth are sent to this website’s own server to understand how the site is used. Page addresses are recorded without query strings. No third-party analytics or advertising cookies are used. If you reject, nothing is sent.`,
      html`<strong>Remembered details (only if you ask).</strong> If you tick “Remember my name, email and company on this device” on a form, those three details are kept in your browser’s local storage (<code>ommo-profile</code>) for 90 days so you do not have to type them again. Select “Not you?” on any form to remove them.`,
      html`<strong>Partner portal sign-in (strictly necessary, only if you sign in).</strong> The partner portal sets two cookies: <code>ommo_plogin</code> protects the sign-in form and is removed once you are signed in, and <code>ommo_partner</code> keeps you signed in. Your session ends when you sign out, after 30 minutes without activity, or after 8 hours at most. Sign-ins and file views are logged for security.`,
      html`<strong>Site administration (staff only).</strong> People who manage this website use a separate session cookie (<code>ommo_admin</code>) that is sent only to the administration area.`,
      html`<strong>Details you send through a form.</strong> They are stored on this website's server so the right team can respond, and are deleted automatically after 365 days unless they are needed for an open legal matter. Privacy requests: <a href="mailto:${c.site.contacts.privacy}">${c.site.contacts.privacy}</a>.`,
      ...(isReview() ? [html`<strong>Review builds only.</strong> <code>showFlags</code> stores a reviewer’s choice to show or hide verification flags. It is not used on the public site.`] : []),
      html`You can change your analytics choice at any time with <strong>Cookie settings</strong> at the bottom of every page.`,
      'The Indegene Cookie Policy and the Indegene Privacy Policy also apply.',
    ]],
  };
  const [title, description, paras] = pages[kind];
  return {
    title, description, stickyCta: false, noindex: true,
    breadcrumbs: [{ label: 'Home', href: '/' }, { label: title, href: `/${kind}/` }],
    body: html`${phero([{ label: 'Home', href: '/' }, { label: title }], '', title, '')}
    <section class="band"><div class="container container--text prose">${paras.map((p) => html`<p>${p}</p>`)}</div></section>`,
  };
}

export function partnerAccessPage(c) {
  // Static review copy: there is no partner portal service, so the page says so instead of showing a sign-in form.
  if (isStaticReview()) return {
    title: 'Partner portal', description: 'The partner portal is not part of this review copy.', noindex: true, stickyCta: false,
    body: html`${phero([{ label: 'Home', href: '/' }, { label: 'Partner portal' }], '', 'Partner portal', 'Private program resources for clients and partners with an Indegene account.')}
    <section class="band" aria-labelledby="pa-off-h"><div class="container container--text stack">
      <h2 id="pa-off-h">Not part of this review copy</h2>
      <p>The partner portal runs on the live site only. Sign-in is not available in this review copy.</p>
      <div class="actions">${button({ href: '/', label: 'Back to the home page', variant: 'secondary', iconName: '' })}</div></div></section>`,
  };
  return {
    title: 'Partner portal', description: 'Sign-in for clients and partners with access to private program resources.', noindex: true, stickyCta: false,
    // Plain HTML form: works without JavaScript and is not a lead form (forms.js ignores it).
    // It posts to the partner portal service (server/partner.mjs), which sets a separate partner session.
    body: html`${phero([{ label: 'Home', href: '/' }, { label: 'Partner portal' }], '', 'Partner portal', 'Private program resources for clients and partners with an Indegene account.')}
    <section class="band" aria-labelledby="pa-signin-h"><div class="container container--text stack">
      <div class="partner-signin">
        <h2 id="pa-signin-h">Sign in</h2>
        <p>Use the username and password your Indegene contact sent you. You will see the decks, demos and documents shared with your account.</p>
        <form class="form partner-signin__form" method="post" action="/partner/login" data-partner-signin>
          <div class="form__grid">
            <div class="field field--wide"><label for="pa-username">Username</label><input type="text" id="pa-username" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="100"></div>
            <div class="field field--wide"><label for="pa-password">Password</label><input type="password" id="pa-password" name="password" autocomplete="current-password" required maxlength="200"></div>
          </div>
          <div class="form__actions"><button type="submit" class="btn btn--primary"><span>Sign in</span>${icon('arrow')}</button>
            <p class="form__fine">Access is logged. After repeated failed attempts, sign-in is paused for 15 minutes.</p></div>
        </form>
      </div>
      <p>No account yet?</p>
      <div class="actions">${button({ href: '/contact/?topic=partner-access', label: 'Request access', variant: 'secondary', iconName: '' })}</div></div></section>`,
  };
}

export function notFoundPage(c) {
  return {
    title: 'Page not found', description: 'The page you were looking for does not exist.', noindex: true, stickyCta: false,
    body: html`${phero([{ label: 'Home', href: '/' }, { label: 'Not found' }], '404', 'We could not find that page', 'This page may have moved. Start with one of these.')}
    <section class="band" aria-labelledby="nf-h"><div class="container"><h2 id="nf-h" class="visually-hidden">Good places to start</h2><ul class="nf-links">${c.offer.groups.map((g) => html`<li><a href="/what-we-do/#wwd-${g.id}">${g.name}</a><span>${g.intro}</span></li>`)}<li><a href="/what-we-do/">All of what we do</a><span>Every offering on one page.</span></li><li><a href="/contact/" data-contact-src="404">Talk to our team</a><span>Tell us what you were looking for.</span></li></ul><p class="small muted">${TM_NOTE}</p></div></section>`,
  };
}

export function designSystemPage(c) {
  const sw = (name, cls) => html`<div class="swatch"><span class="swatch__chip ${cls}"></span><code>${name}</code></div>`;
  const k = c.cases[2];
  return {
    title: 'Design system', description: 'Living style guide for this website.', noindex: true, stickyCta: false,
    body: html`${phero([{ label: 'Home', href: '/' }, { label: 'Design system' }], 'Internal', 'Design system', 'Every component on the site, rendered from the same templates the pages use.')}
<section class="band ds"><div class="container">
  <h2>Colour</h2>
  <div class="swatches">${sw('--bg-midnight', 'sw-midnight')}${sw('--bg-navy', 'sw-navy')}${sw('--bg-deep', 'sw-deep')}${sw('--blue-600', 'sw-blue')}${sw('--cyan-500 (data, AI)', 'sw-cyan')}${sw('--magenta-600 (action)', 'sw-magenta')}${sw('--plum', 'sw-plum')}${sw('--bg-mist', 'sw-mist')}${sw('--ink', 'sw-ink')}</div>
  <h2>Typography</h2>
  <div class="ds__type"><p class="ds__display">Outfit display</p><h1>Heading 1</h1><h2>Heading 2</h2><h3>Heading 3</h3><h4>Heading 4</h4><p class="lead">Lead paragraph in Nunito Sans.</p><p>Body text. ${term('TRx')} and ${term('NBRx')} have glossary tooltips.</p><p class="kicker">Space Mono kicker</p></div>
  <h2>Buttons and links</h2>
  <div class="actions">${button({ href: '#', label: 'Primary' })}${button({ href: '#', label: 'Secondary', variant: 'secondary', iconName: '' })}${button({ href: '#', label: 'Ghost', variant: 'ghost', iconName: '' })}<button class="btn btn--primary is-loading" type="button" disabled><span>Loading</span></button>${linkArrow('#', 'Link with arrow')}</div>
  <h2>Tags, chips and status</h2>
  <div class="actions">${tag('Oncology')}${tag('Mature', 'muted')}${stageChip('Stages 02–03')}<span class="status status--good">Available</span><span class="status status--warn">Needs review</span><span class="status status--muted">Archived</span></div>
  <h2>Alerts</h2>
  <div class="ds__stack">${alert('info', 'Information', 'Neutral guidance.')}${alert('success', 'Success', 'Your request was sent.')}${alert('error', 'Error', 'Something went wrong. Try again.')}</div>
  <h2>Stats</h2>
  <div class="stats stats--3">${k.headline.slice(0, 3).map((m) => stat(m, { src: 'Reported result' }))}</div>
  <h2>Cards</h2>
  <div class="grid grid--3">${serviceCard(c.services[0], c)}${caseTile(k)}</div>
  <h2>Accordion</h2>
  ${faqList([{ q: 'What is an accordion?', a: 'A disclosure built on details and summary.' }, { q: 'Does it work without JavaScript?', a: 'Yes.' }])}
  <h2>Form controls</h2>
  <div class="card form-card">${leadForm('subscribe', c.site, { idPrefix: 'ds-sub', compact: true })}</div>
</div></section>`,
  };
}

export { raw, insightCard };
