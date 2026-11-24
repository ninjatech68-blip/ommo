import { html, raw, jsonLd, escape } from '../lib/html.mjs';
import { icon, isReview, isPreview, isStaticReview, button, contactLink } from './components.mjs';
import { downloadDialog } from './forms.mjs';
import { SOLUTION_OPTIONS } from '../lib/form-schema.mjs';
import { organizationLd, entityIds, pageDates, expandAbbreviations } from '../lib/seo.mjs';
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

const abs = (site, path) => site.baseUrl.replace(/\/$/, '') + path;

// ---- SEO helpers -----------------------------------------------------------
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 155;
// Non-fatal SEO notes collected while rendering; the build prints them.
export const seoWarnings = [];
const warn = (path, msg) => seoWarnings.push(`${path}: ${msg}`);

// Every title ends " | Indegene" (site.titleSuffix) exactly once and stays within 60 characters.
// Page owners supply base titles of 42 characters or fewer; longer ones are cut
// at a natural break (colon, dash) or a word boundary, never mid-word.
export const TITLE_SUFFIX = 'Indegene';
export function pageTitle(base, suffixWord = TITLE_SUFFIX, max = TITLE_MAX) {
  const suffix = ` | ${suffixWord}`;
  // A suffix the owner already typed is dropped: the configured one, the brand lockup, or plain "Indegene".
  const word = `(?:${[...new Set([suffixWord, TITLE_SUFFIX, 'OMMO · Indegene', 'Indegene'])].sort((a, z) => z.length - a.length).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`;
  let b = String(base || '').trim()
    .replace(new RegExp(`\\s*[|·–—-]\\s*${word}\\s*$`, 'i'), '')        // an existing suffix
    .replace(new RegExp(`\\s+(?:at|by|from)\\s+${word}\\s*$`, 'i'), '')  // "... at Indegene | Indegene"
    .trim();
  const room = max - suffix.length;
  if (b.length > room) {
    const brk = b.slice(0, room + 1).search(/\s*(?::|\s[–—-]\s)(?!.*(?::|\s[–—-]\s))/);
    if (brk >= 20) b = b.slice(0, brk).trim();
    else b = `${b.slice(0, b.lastIndexOf(' ', room - 1)).replace(/[,;:.\s–—-]+$/, '')}…`;
  }
  return b + suffix;
}

// Use the page's own description. When it is too long, keep whole sentences
// that fit; never cut a sentence in the middle.
export function metaDescription(text, max = DESCRIPTION_MAX) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const sentences = s.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) || [s];
  let out = '';
  for (const x of sentences) { const next = (out + ' ' + x.trim()).trim(); if (next.length > max) break; out = next; }
  return out || sentences[0].trim();
}

// Font preloads (final round, perf #11): Outfit (body, h1, hero) on every page, plus Nunito Sans (h2-h4, figures),
// which renders in the first screen of every page measured except /contact/ (docs/final-round/squad-a-log.md).
// Both are variable fonts, so one file each covers every weight. assets.fontDisplay is Nunito Sans's hashed URL;
// until src/build.mjs passes it, only Outfit is preloaded, as before.
export const preloadFonts = (assets, page) => [...assets.fonts, ...(assets.fontDisplay && page.key !== 'contact' && !assets.fonts.includes(assets.fontDisplay) ? [assets.fontDisplay] : [])];

export function layout(c, assets, page) {
  const { site } = c;
  const base = page.seoTitle || page.title;
  const title = pageTitle(base, site.titleSuffix);
  const suffixLen = (` | ${site.titleSuffix}`).length;
  const cleanBase = title.slice(0, -suffixLen);
  const fullBase = pageTitle(base, site.titleSuffix, 1000).slice(0, -suffixLen);
  const baseMax = TITLE_MAX - suffixLen;
  if (!page.noindex && fullBase.length > baseMax) warn(page.path, `base title is ${fullBase.length} chars (aim for ${baseMax} or fewer); rendered as "${title}"`);
  const sourceDescription = page.seoDescription || page.description || '';
  const description = metaDescription(sourceDescription);
  if (!page.noindex && sourceDescription.length > DESCRIPTION_MAX) warn(page.path, `description is ${sourceDescription.length} chars (aim for ${DESCRIPTION_MAX} or fewer)${description.length > DESCRIPTION_MAX ? '; first sentence alone is too long' : '; trimmed to whole sentences'}`);
  const canonical = abs(site, page.path);
  const robots = isReview() || isPreview() || isStaticReview() || page.noindex ? 'noindex, nofollow' : 'index, follow';

  // Structured data (Sprint 4): Indegene is the Organization, with an @id on indegene.com that the parent
  // site can reuse. The practice is its department (@id ${baseUrl}/#practice); WebSite, Service, Article
  // and AboutPage markup point at the practice. src/lib/seo.mjs builds the entity from site.json facts only.
  const ids = entityIds(site);
  // Content dates (admin publish timestamps): Article dates on cases, and page.lastmod for the sitemap.
  const dates = page.noindex ? null : pageDates(page);
  if (dates) page.lastmod = dates.lastmod;
  const hasWebSite = (page.jsonLd || []).some((o) => o['@type'] === 'WebSite');
  const pageLd = (page.jsonLd || []).map((o) => (o['@type'] === 'Article' && dates ? { ...o, datePublished: dates.published, dateModified: dates.modified } : o));
  const ld = [
    organizationLd(site),
    ...(hasWebSite ? [] : [{
      '@context': 'https://schema.org', '@type': 'WebSite', '@id': ids.website,
      name: site.practiceName || 'Omnichannel Marketing & Media Operations', alternateName: site.brand || 'OMMO', url: `${site.baseUrl}/`, inLanguage: 'en-US', publisher: { '@id': ids.practice },
    }]),
    ...(page.breadcrumbs ? [{
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: page.breadcrumbs.map((b, i) => ({ '@type': 'ListItem', position: i + 1, name: b.label, item: abs(site, b.href) })),
    }] : []),
    ...pageLd,
  ];
  // HCP, NBRx, TRx, NPI and LOE are spelled out on first use in each page's running text (UX P1-7).
  const body = raw(expandAbbreviations(page.body));

  return html`<!doctype html>
<html lang="en-US"${isReview() ? raw(' class="show-flags"') : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="robots" content="${robots}">
${page.noindex ? '' : html`<link rel="canonical" href="${canonical}">
<meta property="og:type" content="${page.ogType || 'website'}">
<meta property="og:site_name" content="${site.name}">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="${cleanBase}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${canonical}">
${page.ogType === 'article' && dates ? html`<meta property="article:published_time" content="${dates.published}">
<meta property="article:modified_time" content="${dates.modified}">` : ''}
<meta property="og:image" content="${abs(site, site.defaultOgImage)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${site.ogImageAlt || 'Omnichannel Marketing & Media Operations, a practice of Indegene'}">
<meta name="twitter:card" content="summary_large_image">`}
<meta name="theme-color" content="#050B1F">
<link rel="icon" href="/assets/img/favicon.png" type="image/png">
${preloadFonts(assets, page).map((f) => html`<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>`)}
<link rel="stylesheet" href="${assets.css}">
<script src="${assets.js}" defer></script>
${page.motion ? assets.motion.map((m) => html`<script src="${m}" defer></script>`) : ''}
${ld.map((o) => html`<script type="application/ld+json">${jsonLd(o)}</script>`)}
</head>
<body data-page="${page.key}" data-collector="${isStaticReview() ? '' : site.analytics.collector}" data-consent-version="${site.analytics.consentVersion}">
<a class="skip" href="#main">Skip to content</a>
<noscript><a class="skip" href="#site-footer">Skip to site links</a></noscript>
${consentBanner()}
${isReview() ? html`<aside class="review-bar" aria-label="Review build notice"><strong>DRAFT review build.</strong> <span>Figures, recognitions and client details are unverified.</span><button type="button" data-flags-toggle aria-pressed="true">Hide verify flags</button><a href="/__review/">Content status</a></aside>` : ''}
${isPreview() ? html`<aside class="review-bar review-bar--preview" aria-label="Preview build notice"><strong>PREVIEW, NOT FOR DISTRIBUTION.</strong> <span>Unverified figures are shown without flags.</span></aside>` : ''}${isStaticReview() ? html`<aside class="review-bar review-bar--copy" aria-label="Review copy notice"><strong>Review copy, not the live site.</strong> <span>Forms are switched off and nothing you type is sent.</span></aside>` : ''}
${header(c, page)}
<main id="main" tabindex="-1">
${body}
</main>
${footer(c, page)}
${drawer(c, page)}
${!isStaticReview() && String(page.body).includes('data-download-gate') ? downloadDialog(site) : ''}
${page.stickyCta === false ? '' : html`<aside class="sticky-cta" data-sticky-cta aria-label="Quick contact"><a class="btn btn--primary btn--block" href="${contactHref(page)}"${contactAttrs(page)} data-track="cta_click" data-cta="sticky_expert">Talk to our team</a></aside>`}
</body>
</html>`;
}

// ---- menus -----------------------------------------------------------------
// Only "What we do" and "Who we serve" open a mega panel. EventOps sits inside "What we do"
// (group 01) like every other offering. AI & Cortex, How we work and Case studies are plain links. Each destination is linked once.
const INDUSTRY_ICON = { pharmaceuticals: 'capsule', 'emerging-biotech': 'dna', 'medtech-diagnostics': 'diagnostic', 'animal-health': 'paw' };
const INDUSTRY_DESC = { pharmaceuticals: 'Launches and in-market brands', 'emerging-biotech': 'First and second launches', 'medtech-diagnostics': 'Education-led adoption', 'animal-health': 'Vets, clinics and owners' };
const item = (href, iconName, title, desc) => html`<a class="mega__item" href="${href}">${icon(iconName)}<span class="mega__item-title">${title}</span>${desc ? html`<span class="mega__item-desc">${desc}</span>` : ''}</a>`;
// Text-only feature tile on a dark ground: no image, so it never renders as an empty box.
const feature = (href, kicker, title, text) => html`<a class="mega__feature mega__feature--text" href="${href}"><span class="mega__feature-kicker">${kicker}</span><span class="mega__feature-title">${title}</span>${text ? html`<span class="mega__feature-text">${text}</span>` : ''}<span class="mega__feature-go">${icon('arrow')}</span></a>`;
// Mega menu footer: one labelled row of shortcuts (the label column lines the rows up).
const footRow = (label, pills) => html`<div class="mega__foot-row"><span class="mega__foot-label">${label}</span><div class="mega__pills">${pills}</div></div>`;
const col = (title, items) => html`<div class="mega__col"><p class="mega__col-title">${title}</p>${items}</div>`;
const svcHref = (x) => x.href || `/what-we-do/${x.slug}/`;
// "I want to" shortcuts (copy deck §8.2).
const WANTS = [['scale campaign output', '/what-we-do/campaign-operations/'], ['run a congress', '/eventops/#congress'], ['find whitespace HCPs', '/what-we-do/omnichannel-strategy-orchestration/'], ['grow a mature brand', '/what-we-do/lifecycle-optimization/'], ['plan and buy HCP media', '/what-we-do/media-planning-operations/']];
// Menu icons per offering (architecture §2.3).
const OFFER_ICON = { 'campaign-operations': 'release', 'event-operations': 'presenter', 'omnichannel-strategy-orchestration': 'orchestrate', 'omnichannel-activation': 'golive', 'media-planning-operations': 'megaphone', 'marketing-operations': 'ops', 'lifecycle-optimization': 'secondcurve', 'ai-search-optimization': 'aisearch' };
const NUM_WORDS = { 4: 'four', 8: 'Eight' };

// The offer groups (content/offer.json) are the single source for the mega menu,
// the drawer and the footer. Proof and context cells are not menu items.
// Names come from services.json when the offering is there (EventOps keeps its brand name).
export function offerings(c) {
  const groups = (c.offer && c.offer.groups) || [];
  return groups.map((g, i) => ({
    id: g.id,
    n: String(i + 1).padStart(2, '0'),
    name: g.name,
    short: g.short || g.name,
    items: g.items.filter((it) => !it.kind).map((it) => {
      const s = (c.serviceMap && c.serviceMap[it.slug]) || {};
      return {
        slug: it.slug,
        href: it.href || svcHref(it),
        name: it.slug === 'event-operations' ? 'EventOps' : (s.name || it.eyebrow),
        desc: it.menuDesc || s.menuDesc || '',
        icon: OFFER_ICON[it.slug] || s.icon || 'target',
      };
    }),
  }));
}

export function menus(c) {
  const ind = (i) => item(`/who-we-serve/${i.slug}/`, INDUSTRY_ICON[i.slug] || 'target', i.name, INDUSTRY_DESC[i.slug] || '');
  const half = Math.ceil(c.industries.length / 2);
  const groups = offerings(c);
  const count = groups.reduce((n, g) => n + g.items.length, 0);
  return {
    services: {
      label: 'What we do', desc: `${NUM_WORDS[count] || count} offerings in ${NUM_WORDS[groups.length] || groups.length} groups`,
      grid: 'offer',
      // Each group title opens that group on /what-we-do/ (ids from offerPanels, prefix "wwd").
      cols: groups.map((g) => col(html`<a class="mega__col-link" href="/what-we-do/#wwd-${g.id}"><span class="mega__col-num">${g.n}</span> ${g.short}</a>`, g.items.map((x) => item(x.href, x.icon, x.name, x.desc)))),
      feature: html`<div class="mega__features">${feature('/ai/', 'AI & Cortex', 'AI inside the workflow', 'Indegene Cortex is the context layer that powers how modern life sciences operations run. Here it supports targeting, content adaptation and agentic workflows; people approve each release.')}</div>`,
      // Procurement path (UX P1-6): RFP and Trust Center sit in this footer too, so they are two clicks from any page.
      foot: html`${footRow('I want to', WANTS.map(([l, h]) => html`<a class="pill" href="${h}">${l}</a>`))}${footRow('Evaluating us', html`<a class="pill" href="/rfp/">Planning an RFP?</a><a class="pill" href="/trust/">Trust Center</a>`)}`,
      all: { href: '/what-we-do/', label: 'View all services' },
    },
    industries: {
      label: 'Who we serve', desc: 'Pharma, biotech, medtech and animal health',
      cols: [
        // Two columns of industries need two different titles (UX P2-8).
        col(industryTitle(c.industries.slice(0, half)), c.industries.slice(0, half).map(ind)),
        col(industryTitle(c.industries.slice(half)), c.industries.slice(half).map(ind)),
        // Role tiles live on /who-we-serve/#roles (one tile per buyer role, anchored #role-<id>).
        col('By role', (c.company && c.company.buyerRoles && c.company.buyerRoles.length
          ? c.company.buyerRoles.map((r) => item(`/who-we-serve/#role-${r.id}`, r.icon || 'person', r.name, ''))
          : [item('/who-we-serve/#roles', 'users', 'Start from your role', '')])),
      ],
      feature: html`<div class="mega__features">${feature('/rfp/', 'Evaluating us?', 'Planning an RFP?', 'Services, evidence, engagement models and security in one place.')}</div>`,
      foot: footRow('Also', html`<a class="pill" href="/about/">About the practice</a><a class="pill" href="/trust/">Trust Center</a>`),
      all: { href: '/who-we-serve/', label: 'Who we serve' },
    },
  };
}

// Drawer sub-lists for the two menus that have panels. "What we do" mirrors the
// mega menu: the four group titles, eight links, then "All services".
function drawerSubs(c) {
  return {
    services: [
      ...offerings(c).map((g) => ({ id: `drawer-grp-${g.id}`, group: `${g.n} ${g.short}`, links: g.items.map((x) => ({ href: x.href, label: x.name, desc: x.desc })) })),
      { links: [{ href: '/what-we-do/', label: 'All services', desc: 'Every offering, by group' }] },
    ],
    industries: [{ links: [{ href: '/who-we-serve/', label: 'Who we serve', desc: 'Industries and roles' }, ...c.industries.map((i) => ({ href: `/who-we-serve/${i.slug}/`, label: i.name, desc: INDUSTRY_DESC[i.slug] || '' }))] }],
  };
}

// Column title for a set of industries, from their own names ("Pharma & biotech").
const INDUSTRY_SHORT = { pharmaceuticals: 'Pharma', 'emerging-biotech': 'Biotech', 'medtech-diagnostics': 'Medtech', 'animal-health': 'Animal health' };
function industryTitle(list) {
  const names = list.map((i) => INDUSTRY_SHORT[i.slug] || i.name);
  return names.length ? names.map((n, k) => (k ? n.charAt(0).toLowerCase() + n.slice(1) : n)).join(names.length === 2 ? ' & ' : ', ') : 'Industries';
}

// Sticky and drawer CTAs carry the page's context to /contact/ (QA D3). Offering pages preselect
// their topic in the URL (/contact/?topic=<slug>); the page itself (src, the path as a slug) and the
// case go in data-contact-* attributes, not the URL (re-audit 04 gap 4, contactLink in components.mjs).
// A page may set page.ctaTopic to override the inferred topic (or false for none).
const TOPIC_BY_PATH = { '/eventops/': 'event-operations', '/ai/': 'ai-cortex', '/rfp/': 'rfp' };
export function contactContext(page) {
  const path = String(page.path || '/');
  if (path === '/contact/' || path === '/404.html') return {};
  const src = path.replace(/index\.html$/, '').replace(/^\/+|\/+$/g, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase().slice(0, 80) || 'home';
  const m = path.match(/^\/what-we-do\/([a-z0-9-]+)\/$/);
  const inferred = TOPIC_BY_PATH[path] || (m && SOLUTION_OPTIONS.some(([v]) => v === m[1]) ? m[1] : '');
  const topic = page.ctaTopic === false ? '' : page.ctaTopic || inferred;
  const caseSlug = (path.match(/^\/case-studies\/([a-z0-9-]+)\/$/) || [])[1];
  return { topic, case: caseSlug, src };
}
export const contactHref = (page) => contactLink(contactContext(page)).href;
const contactAttrs = (page) => raw(contactLink(contactContext(page)).attrs);

// aria-current for plain links: "page" on the page itself, "true" inside its section.
const currentAttr = (page, href) => (page.path === href ? raw(' aria-current="page"') : page.section === href || (page.path || '').startsWith(href) ? raw(' aria-current="true"') : '');
const isCurrentSection = (page, href) => page.section === href || (page.path || '').startsWith(href);

// Brand lockup (header and menu drawer): the logo (the link home), then the endorsement
// "a practice of Indegene" as plain text beside it, outside the link.
// The logo is an image of the full lockup (tools/logo-image.mjs). The header and the menu drawer are both
// white (nav polish, 24 Nov 2026), so both use the transparent version. 978x193 source, shown at 172x34.
function brandLockup({ home }) {
  const src = '/assets/img/logo.webp';
  const name = html`<img class="brand__logo" src="${src}" alt="Omnichannel Marketing &amp; Media Operations${home ? ', home' : ''}" width="172" height="34" decoding="async">`;
  return html`<div class="brand-lockup">${home ? html`<a class="brand" href="/">${name}</a>` : html`<span class="brand">${name}</span>`}<span class="brand__endorse">a practice of <span class="brand__parent">Indegene</span></span></div>`;
}

function header(c, page) {
  const m = menus(c);
  const { nav } = c.site;
  return html`
<header class="hdr" data-header>
  <div class="container hdr__inner">
    ${brandLockup({ home: true })}
    <nav class="nav" aria-label="Main">
      <ul class="nav__list">
        ${nav.primary.map((it) => {
          const mm = it.menu && m[it.menu];
          if (!mm) return html`<li><a class="nav__link" href="${it.href}"${currentAttr(page, it.href)}>${it.label}</a></li>`;
          const current = isCurrentSection(page, it.href);
          return html`<li class="has-mega">
          <button type="button" class="nav__btn" aria-expanded="false" aria-controls="mega-${it.menu}" data-mega${current ? raw(' data-current') : ''}>${mm.label}${current ? html`<span class="visually-hidden"> (current section)</span>` : ''}${icon('chevron')}</button>
          <div class="mega" id="mega-${it.menu}" hidden><div class="container">
            <div class="mega__grid${mm.grid ? ` mega__grid--${mm.grid}` : ''}">${mm.cols}${mm.feature}</div>
            <div class="mega__foot"><div class="mega__foot-rows">${mm.foot}</div><a class="mega__all" href="${mm.all.href}">${mm.all.label}${icon('arrow')}</a></div>
          </div></div>
        </li>`;
        })}
      </ul>
    </nav>
    <div class="hdr__actions">
      ${button({ href: nav.cta.href, label: nav.cta.label, track: 'header_expert', size: 'sm', iconName: '' })}
      <button type="button" class="icon-btn menu-btn" data-dialog-open="drawer" aria-haspopup="dialog" aria-label="Open menu">${icon('menu')}</button>
    </div>
  </div>
</header>`;
}

function drawer(c, page) {
  const m = menus(c);
  const subs = drawerSubs(c);
  return html`
<dialog class="drawer" id="drawer" aria-label="Menu">
  <div class="drawer__head">${brandLockup({ home: false })}<button type="button" class="icon-btn" data-dialog-close aria-label="Close menu">${icon('close')}</button></div>
  <nav class="drawer__body" aria-label="Mobile">
    <ul class="drawer__list">
      ${c.site.nav.primary.map((it) => (it.menu && m[it.menu]
        ? html`<li><details><summary><span class="drawer__title">${m[it.menu].label}</span><span class="drawer__desc">${m[it.menu].desc}</span>${icon('chevron')}</summary>
        ${subs[it.menu].map((grp) => html`${grp.group ? html`<p class="drawer__group" id="${grp.id}">${grp.group}</p>` : ''}<ul class="drawer__sub"${grp.group ? html` aria-labelledby="${grp.id}"` : ''}>${grp.links.map((x) => html`<li><a href="${x.href}"${page.path === x.href ? raw(' aria-current="page"') : ''}>${x.label}${x.desc ? html`<span>${x.desc}</span>` : ''}</a></li>`)}</ul>`)}</details></li>`
        : html`<li class="drawer__plain"><a href="${it.href}"${currentAttr(page, it.href)}>${it.label}</a></li>`))}
      ${c.site.nav.utility.map((u) => html`<li class="drawer__plain drawer__plain--utility"><a href="${u.href}"${currentAttr(page, u.href)}>${u.label}</a></li>`)}
    </ul>
  </nav>
  <div class="drawer__foot"><a class="btn btn--primary btn--block" href="${contactHref(page)}"${contactAttrs(page)} data-track="cta_click" data-cta="drawer_expert">Talk to our team</a></div>
</dialog>`;
}

// Parent-site links are kept to the minimum (owner, 13 Oct 2026): one endorsement link and the
// Privacy Policy. The cookie notice is this site's own /cookies/ page.
function footer(c, page) {
  const col = (title, links) => html`<div class="footer__col"><h2>${title}</h2><ul>${links.map((l) => html`<li><a href="${l.href}"${l.ext ? raw(' rel="noopener" target="_blank"') : ''}>${l.label}${l.ext ? html`<span class="visually-hidden"> (opens in a new tab)</span>` : ''}</a></li>`)}</ul></div>`;
  const { policies } = c.site;
  return html`
<footer class="footer" id="site-footer">
  <div class="container">
    <div class="footer__top">
      <div class="footer__about"><p class="footer__endorse"><span>Omnichannel Marketing &amp; Media Operations</span>A practice of <a href="https://www.indegene.com">Indegene</a>, the AI-native operating partner for modern life sciences.</p>${c.site.positioning ? html`<p class="footer__positioning">${c.site.positioning}</p>` : ''}</div>
    </div>
    <div class="footer__cols footer__cols--3">
      ${col('What we do', [...offerings(c).flatMap((g) => g.items.map((x) => ({ href: x.href, label: x.name }))), { href: '/ai/', label: 'AI & Cortex' }])}
      ${col('Who we serve', [{ href: '/who-we-serve/', label: 'Overview' }, ...c.industries.map((i) => ({ href: `/who-we-serve/${i.slug}/`, label: i.name }))])}
      ${col('Practice', [{ href: '/how-we-work/', label: 'How we work' }, { href: '/case-studies/', label: 'Case studies' }, { href: '/about/', label: 'About' }, { href: '/trust/', label: 'Trust Center' }, { href: '/rfp/', label: 'Planning an RFP?' }, { href: '/contact/', label: 'Contact' }])}
    </div>
    <div class="footer__legal">
      <p>© ${c.site.copyrightYear || new Date().getFullYear()} ${c.site.copyright}. All rights reserved.</p>
      <ul><li><a href="${policies.privacy}">Privacy Policy</a></li><li><a href="/cookies/">Cookie Policy</a></li><li><a href="/trust/#accessibility">Accessibility</a></li><li><button type="button" class="link-btn" data-consent-open>Cookie settings</button></li></ul>
    </div>
  </div>
</footer>`;
}

// Non-modal region placed right after the skip link, so keyboard and screen-reader
// users meet it first. It stays fixed at the bottom visually.
function consentBanner() {
  return html`
<section class="consent" data-consent hidden aria-labelledby="consent-t">
  <div class="consent__inner">
    <div><p class="consent__title" id="consent-t">Site usage measurement</p><p>May we measure how this site is used, so we can improve it? Only if you accept, page views, clicks, scroll depth and form use are sent to this website’s own server. No cookies are set for this and nothing goes to third parties. Your choice is kept in your browser’s storage. <a href="/cookies/">How this site uses cookies and browser storage</a>.</p></div>
    <div class="consent__actions"><button type="button" class="btn btn--primary" data-consent-choice="denied">Reject</button><button type="button" class="btn btn--primary" data-consent-choice="granted">Accept analytics</button></div>
  </div>
</section>`;
}

export { abs, escape };
