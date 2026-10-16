// Server-rendered admin pages. Escape-by-default templating (src/lib/html.mjs);
// no inline scripts or styles (admin.css / admin.js are served as files).
import { html, raw } from '../src/lib/html.mjs';
import { INDUSTRY_LABELS, STAGES } from '../src/lib/content.mjs';
import { alsoFieldset, listsSection } from './admin-media.mjs';
import { CASE_GROUPS, STATUSES, statusOf, FIGURE_ROWS_EXTRA, FLAG_ROWS_EXTRA, FIG_SRC, fieldLabel } from './case-schema.mjs';

const fmt = (t) => (t ? new Date(Number(t)).toISOString().replace('T', ' ').slice(0, 16) + ' UTC' : '-');
export const fmtTime = fmt;

// Side navigation: [href, label, key, adminOnly]. Sections and pages are fixed in code.
const NAV = [
  ['', [['/admin', 'Dashboard', 'dashboard']]],
  ['Site content', [['/admin/content', 'Content', 'content'], ['/admin/cases', 'Case studies', 'cases'], ['/admin/featured', 'Featured cases', 'featured'], ['/admin/publish', 'Publish', 'publish']]],
  ['Leads', [['/admin/leads', 'Leads', 'leads']]],
  ['Partner portal', [['/admin/partners', 'Partners', 'partners', true], ['/admin/partner-resources', 'Partner resources', 'partner-resources', true], ['/admin/partner-access-log', 'Access log', 'partner-log', true]]],
  ['Administration', [['/admin/settings', 'Settings', 'settings', true], ['/admin/audit', 'Audit log', 'audit'], ['/admin/account', 'Account', 'account']]],
];
export function page({ title, user, csrf, active = '', body, bare = false }) {
  const signedIn = user && !bare;
  return nameTables(String(html`<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${title} · Site admin</title>
<link rel="icon" href="/assets/img/favicon.png" type="image/png">
<link rel="stylesheet" href="/admin-assets/admin.css">
<script src="/admin-assets/admin.js" defer></script>
</head>
<body class="${bare ? 'bare' : ''}"${signedIn ? raw(' data-session="1"') : ''}>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="brand" href="/admin"><span class="brand__mark" aria-hidden="true"></span>Site admin</a>
  ${signedIn ? html`<button class="btn btn--quiet btn--small menu-btn" type="button" aria-expanded="false" aria-controls="admin-nav">Menu</button>` : ''}
  ${user ? html`<div class="top__user"><span class="top__name">${user.name} <span class="muted">(${user.role})</span></span>
    <form method="post" action="/admin/logout"><input type="hidden" name="_csrf" value="${csrf}"><button class="btn btn--quiet btn--small" type="submit">Sign out</button></form></div>` : ''}
</header>
<div class="shell">
  ${signedIn ? html`<nav class="side" id="admin-nav" aria-label="Admin">${NAV.map(([label, items]) => { const shown = items.filter((it) => !it[3] || user.role === 'admin'); return shown.length ? html`${label ? html`<p class="side__label">${label}</p>` : ''}<ul>${shown.map(([href, l, key]) => html`<li><a href="${href}"${key === active ? raw(' aria-current="page"') : ''}>${l}</a></li>`)}</ul>` : ''; })}</nav>` : ''}
  <main id="main" tabindex="-1">${body}</main>
</div>
<div id="admin-status" class="visually-hidden" role="status" aria-live="polite" aria-atomic="true"></div>
${signedIn ? idleDialog(csrf) : ''}
</body>
</html>`));
}

// Session timeout warning (WCAG 2.2.1): admin.js opens it 5 minutes before the 30-minute idle
// sign-out. Without JavaScript it never shows; an expired save then keeps the input (see admin.mjs).
const idleDialog = (csrf) => html`<dialog class="idle" id="idle-dialog" aria-labelledby="idle-title" aria-describedby="idle-desc">
  <div data-idle-warn>
    <h2 id="idle-title">Are you still there?</h2>
    <p id="idle-desc">You have not used the admin for a while. To keep your account safe you will be signed out in <strong data-idle-left>5 minutes</strong>. Anything you have not saved would be kept and offered back after you sign in again.</p>
    <div class="inline-actions">
      <form method="post" action="/admin/session/keepalive" data-keepalive><input type="hidden" name="_csrf" value="${csrf}"><button class="btn" type="submit" autofocus>Stay signed in</button></form>
      <form method="post" action="/admin/logout"><input type="hidden" name="_csrf" value="${csrf}"><button class="btn btn--quiet" type="submit">Sign out</button></form>
    </div>
  </div>
  <div data-idle-ended hidden>
    <h2 id="idle-ended-title" tabindex="-1">You have been signed out</h2>
    <p>You were signed out after a period without activity.</p>
    <p data-idle-keep-text hidden>Your changes on this page are not lost: keep them, sign in again, and they will be put back in the form for you to check and save.</p>
    <div class="inline-actions"><button class="btn" type="button" data-idle-keep hidden>Keep my changes and sign in</button><a class="btn btn--quiet" href="/admin/login">Sign in again</a></div>
  </div>
  <p class="visually-hidden" role="status" aria-live="polite" data-idle-live></p>
</dialog>`;

// Every data table gets an accessible name (audit 02 #9): the scroll region's label becomes a
// visually hidden caption, and an empty body gets an empty-state row. Applied to the whole page,
// so tables rendered by other modules (leads, settings) are covered too.
function nameTables(doc) {
  return doc
    .replace(/(<div class="table-wrap"[^>]*\baria-label="([^"]*)"[^>]*>\s*<table class="table"[^>]*>)(?!\s*<caption)/g, (m, open, label) => `${open}<caption class="visually-hidden">${label.replace(/ \(scrollable\)$/, '')}</caption>`)
    .replace(/<thead>([\s\S]*?)<\/thead>(\s*)<tbody>\s*<\/tbody>/g, (m, head, sp) => `<thead>${head}</thead>${sp}<tbody><tr><td colspan="${(head.match(/<th\b/g) || []).length || 1}" class="muted">Nothing to show yet.</td></tr></tbody>`);
}

// Lead detail (audit 06 P2-7), for server/admin-leads.mjs: the H1 names the person and company,
// the reference is secondary, and the current status sits beside the status buttons.
export function leadHeading(l, { statusLabel = '', pills = '' } = {}) {
  const d = l?.data || {};
  const who = [d.fullName || d.name, d.company || d.organisation].map((x) => String(x || '').trim()).filter(Boolean).join(', ');
  return html`<div class="head"><div><h1>${who || `Lead ${l.reference}`}</h1><p class="muted">Reference <span class="mono">${l.reference}</span></p></div><div><span class="pill pill--lead-${l.status}">${statusLabel || l.status}</span>${pills}</div></div>`;
}
export const leadStatusNow = (l, statusLabel) => html`<p id="ld-status-now">Current status: <span class="pill pill--lead-${l.status}">${statusLabel || l.status}</span></p>`;
// Readable labels for technical lead keys ("src" and friends).
export const LEAD_KEY_LABELS = { src: 'Source page', utm: 'Campaign (UTM)', ua: 'Browser', ref: 'Referrer', fillMs: 'Time on form' };

// Plain-language names for content documents (never the storage key).
export const DOC_LABELS = { 'case-studies': 'Case studies', site: 'Site facts', services: 'Offering pages', eventops: 'EventOps page', ai: 'AI page', offer: 'Offer cards', industries: 'Industry pages', company: 'About and team', credentials: 'Credentials', trust: 'Trust Center', resources: 'Resources', lifecycle: 'Lifecycle stages', capabilities: 'Capabilities', insights: 'Insights', redirects: 'Redirects' };
export const docLabel = (key) => DOC_LABELS[key] || String(key).replace(/[-_]/g, ' ').replace(/^./, (c) => c.toUpperCase());
// "featuredCases" -> "featured cases", "seo.title" -> "seo title" (for change summaries).
export const humanKey = (key) => String(key).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[._-]+/g, ' ').toLowerCase();

// Bare page shown when a form is posted after the session ended (audit 06 P1-3, 02 #4):
// never a plain-text 403. `kept`: the input is stashed and comes back after signing in.
export function sessionEndedPage({ kept, files }) {
  return page({ title: 'Signed out', bare: true, body: html`
<div class="auth">
  <h1>Your session has ended</h1>
  <p>You were signed out after 30 minutes without activity, so this change was not saved yet.</p>
  ${kept ? html`<p><strong>Your changes are kept for 30 minutes.</strong> Sign in again and they will be put back in the form for you to check and save.</p>` : ''}
  ${files ? html`<p>Files cannot be kept: choose the file again after signing in.</p>` : ''}
  <p><a class="btn" href="/admin/login">Sign in again</a></p>
</div>` });
}

export const errorSummary = (errors) => {
  const entries = Object.entries(errors || {});
  if (!entries.length) return '';
  return html`<div class="error-summary" role="alert" tabindex="-1" data-focus>
    <h2>There is a problem</h2>
    <ul>${entries.map(([k, msg]) => html`<li><a href="#f_${k}">${msg}</a></li>`)}</ul></div>`;
};
export const notice = (kind, text) => (text ? html`<div class="notice notice--${kind}" role="${kind === 'error' ? 'alert' : 'status'}">${text}</div>` : '');

// ---------------------------------------------------------------- sign-in / account
export function loginPage({ error, email = '', token, resume = false }) {
  return page({ title: 'Sign in', bare: true, body: html`
<div class="auth">
  <h1>Sign in</h1>
  <p class="muted">Admin access for the Omnichannel Marketing &amp; Media Operations site.</p>
  ${resume && !error ? html`<div class="notice notice--warn" role="status"><p>Sign in to get back the changes you were making when your session ended.</p></div>` : ''}
  ${error ? html`<div class="error-summary" role="alert" tabindex="-1" data-focus><h2>Sign-in failed</h2><p>${error}</p></div>` : ''}
  <form method="post" action="/admin/login" class="form" novalidate>
    <input type="hidden" name="_login" value="${token}">
    <div class="field"><label for="email">Email address</label><input id="email" name="email" type="email" autocomplete="username" required value="${email}" spellcheck="false"></div>
    <div class="field"><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required></div>
    <button class="btn" type="submit">Sign in</button>
  </form>
</div>` });
}

export function accountPage({ user, csrf, errors = {}, forced, saved, mfa }) {
  const f = (id, label, ac, help) => html`<div class="field${errors[id] ? ' field--error' : ''}">
    <label for="f_${id}">${label}</label>${help ? html`<p class="help" id="f_${id}-help">${help}</p>` : ''}
    ${errors[id] ? html`<p class="field__error" id="f_${id}-err">${errors[id]}</p>` : ''}
    <input id="f_${id}" name="${id}" type="password" autocomplete="${ac}" required${raw(errors[id] ? ` aria-invalid="true" aria-describedby="f_${id}-err${help ? ` f_${id}-help` : ''}"` : help ? ` aria-describedby="f_${id}-help"` : '')}></div>`;
  return page({ title: 'Account', user, csrf, active: 'account', bare: forced, body: html`
<h1>${forced ? 'Choose a new password' : 'Account'}</h1>
${forced ? html`<p class="lede">You signed in with a one-time password. Choose your own password to continue.</p>` : html`<p class="lede">${user.name} · ${user.email} · ${user.role}</p>`}
${saved ? notice('success', 'Password changed. Other sessions for this account were signed out.') : ''}
${errorSummary(errors)}
<form method="post" action="/admin/account" class="form form--narrow" novalidate>
  <input type="hidden" name="_csrf" value="${csrf}">
  ${f('current', forced ? 'One-time password' : 'Current password', 'current-password')}
  ${f('password', 'New password', 'new-password', 'At least 12 characters, not your email address. A passphrase of several words works well.')}
  ${f('confirm', 'Confirm new password', 'new-password')}
  <button class="btn" type="submit">Change password</button>
</form>
${!forced && mfa ? html`<h2>Two-step verification</h2><p>${mfa.enabled ? `On · ${mfa.recoveryLeft} recovery codes left.` : 'Off.'} <a href="/admin/account/mfa">${mfa.enabled ? 'Manage' : 'Set up two-step verification'}</a></p>` : ''}` });
}

// ---------------------------------------------------------------- dashboard
export function dashboardPage({ user, csrf, last, pending, counts, preview, flash }) {
  return page({ title: 'Dashboard', user, csrf, active: 'dashboard', body: html`
<h1>Dashboard</h1>
${notice('success', flash)}
<div class="cards">
  <section class="card"><h2>Last publish</h2>${last ? html`<p class="big">${fmt(last.created_at)}</p><p>${last.kind === 'rollback' ? 'Rollback' : last.kind === 'baseline' ? 'Baseline' : 'Publish'} #${last.id} by ${last.user_name || last.user_email || 'system'}${last.note ? html` · ${last.note}` : ''}</p>` : html`<p class="big">Never</p><p>The live site is the original build.</p>`}</section>
  <section class="card"><h2>Draft changes</h2><p class="big">${pending.length}</p><p>${pending.length ? html`Content waiting to publish: ${pending.map((p) => p.key).join(', ')}.` : 'Everything is live.'}</p>${pending.length ? html`<p><a class="btn btn--small" href="/admin/publish">Review and publish</a></p>` : ''}</section>
  <section class="card"><h2>Case studies</h2><p class="big">${counts.published}</p><p>published · ${counts.unpublished} unpublished · ${counts.archived} archived</p><p><a href="/admin/cases">Manage case studies</a></p></section>
  <section class="card"><h2>Preview</h2>${preview ? html`<p class="big">${preview.ok ? 'Ready' : 'Failed'}</p><p>Built ${fmt(preview.at)}${preview.ok ? html` · <a href="/admin/preview/">Open preview</a>` : ''}</p>` : html`<p class="big">None</p><p>Build one from the Publish page.</p>`}</section>
</div>
<div class="cards"><section class="card"><h2>Leads</h2><p class="big">${counts.leadsNew}</p><p>new · ${counts.leadsTotal} in total</p><p><a href="/admin/leads?status=new">Open new leads</a></p></section>${user.role === 'admin' ? html`<section class="card"><h2>Partner portal</h2><p class="big">${counts.partners}</p><p>partner account${counts.partners === 1 ? '' : 's'}</p><p><a href="/admin/partners">Manage partners</a></p></section>` : ''}</div>
<section class="card card--wide"><h2>Activity</h2><p>${counts.audit} audit entries · ${counts.users} admin account${counts.users === 1 ? '' : 's'} · <a href="/admin/audit">View audit log</a></p></section>` });
}

// ---------------------------------------------------------------- cases list
export function casesPage({ user, csrf, rows, filters, services, flash, total }) {
  const sel = (name, options, value, label) => html`<div class="field field--inline"><label for="${name}">${label}</label><select id="${name}" name="${name}"><option value="">All</option>${options.map(([v, l]) => html`<option value="${v}"${v === value ? raw(' selected') : ''}>${l}</option>`)}</select></div>`;
  return page({ title: 'Case studies', user, csrf, active: 'cases', body: html`
<div class="head"><h1>Case studies</h1><a class="btn" href="/admin/cases/new">New case study</a></div>
${notice('success', flash)}
<form method="get" action="/admin/cases" class="filters" role="search" aria-label="Filter case studies">
  <div class="field field--inline"><label for="q">Search</label><input id="q" name="q" type="search" value="${filters.q}"></div>
  ${sel('industry', Object.entries(INDUSTRY_LABELS), filters.industry, 'Industry')}
  ${sel('offering', services.map((s) => [s.slug, s.name]), filters.offering, 'Offering')}
  ${sel('status', Object.entries(STATUSES).map(([k]) => [k, k[0].toUpperCase() + k.slice(1)]), filters.status, 'Status')}
  <button class="btn btn--quiet" type="submit">Filter</button>
</form>
<p class="muted" role="status">${rows.length} of ${total} case studies</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="Case studies (scrollable)"><table class="table">
<thead><tr><th scope="col">Case study</th><th scope="col">Industry</th><th scope="col">Stage</th><th scope="col">Offerings</th><th scope="col">Status</th><th scope="col">Flags</th></tr></thead>
<tbody>${rows.map(({ k, changed }) => html`<tr>
  <th scope="row"><a href="/admin/cases/${encodeURIComponent(k.slug)}">${k.cardTitle || k.title || k.slug}</a><br><span class="muted mono">${k.slug}</span>${changed ? html` <span class="pill pill--warn">Draft</span>` : ''}</th>
  <td>${INDUSTRY_LABELS[k.industry] || k.industry}</td><td>${k.stage}</td>
  <td>${(k.services || []).map((s) => services.find((x) => x.slug === s)?.name || s).join(', ')}</td>
  <td><span class="pill pill--${statusOf(k)}">${statusOf(k)}</span></td>
  <td>${Object.keys(k.flags || {}).length + (k.headline || []).filter((m) => m.verify).length || ''}</td></tr>`)}</tbody>
</table></div>` });
}

// ---------------------------------------------------------------- case edit
const val = (k, key) => {
  const v = k?.[key];
  if (v == null) return '';
  return Array.isArray(v) ? v.join('\n') : String(v);
};

function fieldControl(f, k, errors, ctx, usage) {
  const id = `f_${f.key}`;
  const err = errors[f.key];
  // Counters are linked to their field and announce only when the limit is crossed (admin.js; audit 02 #8).
  const described = [f.help ? `${id}-help` : '', err ? `${id}-err` : '', f.max ? `${id}-count` : ''].filter(Boolean).join(' ');
  const aria = raw(`${described ? ` aria-describedby="${described}"` : ''}${err ? ' aria-invalid="true"' : ''}${f.required ? ' required' : ''}`);
  const counter = f.max ? html` maxlength="${f.max + 200}" data-max="${f.max}" data-label="${f.label}"` : '';
  const groupDescribed = [f.help ? `${id}-help` : '', err ? `${id}-err` : ''].filter(Boolean).join(' ');
  let control;
  switch (f.type) {
    case 'textarea': control = html`<textarea id="${id}" name="${id}" rows="${f.max && f.max <= 400 ? 3 : 6}"${aria}${counter}>${val(k, f.key)}</textarea>`; break;
    case 'lines': control = html`<textarea id="${id}" name="${id}" rows="${Math.min(10, Math.max(3, (k?.[f.key] || []).length + 1))}"${aria}>${val(k, f.key)}</textarea>`; break;
    case 'tags': control = html`<input id="${id}" name="${id}" type="text" value="${(k?.[f.key] || []).join(', ')}"${aria}>`; break;
    case 'select': control = html`<select id="${id}" name="${id}"${aria}><option value="">Choose…</option>${f.options(ctx).map(([v, l]) => html`<option value="${v}"${k?.[f.key] === v ? raw(' selected') : ''}>${l}</option>`)}</select>`; break;
    case 'multi': return html`<fieldset class="field field--group${err ? ' field--error' : ''}" id="${id}"${raw(groupDescribed ? ` aria-describedby="${groupDescribed}"` : '')}><legend>${f.label}${f.required ? '' : html` <span class="muted">(optional)</span>`}</legend>
      ${f.help ? html`<p class="help" id="${id}-help">${f.help}</p>` : ''}${err ? html`<p class="field__error" id="${id}-err">${err}</p>` : ''}
      <div class="checks">${f.options(ctx).map(([v, l], i) => html`<label class="check"><input type="checkbox" name="${id}" value="${v}" id="${id}-${i}"${(k?.[f.key] || []).includes(v) ? raw(' checked') : ''}> ${l}</label>`)}</div></fieldset>`;
    case 'number': control = html`<input id="${id}" name="${id}" type="text" inputmode="decimal" value="${val(k, f.key)}"${aria}>`; break;
    case 'url': control = html`<input id="${id}" name="${id}" type="url" value="${val(k, f.key)}" spellcheck="false"${aria}${counter}>`; break;
    case 'figures': return figuresControl(f, k, err, groupDescribed, usage);
    case 'flags': {
      const flags = [...Object.entries(k?.flags || {}), ...Array.from({ length: FLAG_ROWS_EXTRA }, () => ['', ''])];
      return html`<fieldset class="field field--group${err ? ' field--error' : ''}" id="${id}"${raw(groupDescribed ? ` aria-describedby="${groupDescribed}"` : '')}><legend>${f.label}</legend>
        ${f.help ? html`<p class="help" id="${id}-help">${f.help}</p>` : ''}${err ? html`<p class="field__error" id="${id}-err">${err}</p>` : ''}
        ${flags.map(([fk, note], i) => html`<div class="flag" role="group" aria-label="Verify flag ${i + 1}">
          <div class="field"><label for="flag_key_${i}">Field</label><input id="flag_key_${i}" name="flag_key_${i}" value="${fk}" class="mono" spellcheck="false"></div>
          <div class="field flag__note"><label for="flag_text_${i}">Note</label><textarea id="flag_text_${i}" name="flag_text_${i}" rows="2">${note}</textarea></div></div>`)}
        <p class="help">To clear a flag after sign-off, empty both boxes.</p></fieldset>`;
    }
    case 'visual': return html`<fieldset class="field field--group" id="${id}"${raw(f.help ? ` aria-describedby="${id}-help"` : '')}><legend>${f.label} <span class="muted">(optional)</span></legend>
        ${f.help ? html`<p class="help" id="${id}-help">${f.help}</p>` : ''}
        <div class="field"><label for="f_visual_placeholder">What the visual shows</label><textarea id="f_visual_placeholder" name="f_visual_placeholder" rows="2">${k?.visual?.placeholder || ''}</textarea></div>
        <div class="field"><label for="f_visual_owner">Owner</label><input id="f_visual_owner" name="f_visual_owner" value="${k?.visual?.owner || ''}"></div></fieldset>`;
    default: control = html`<input id="${id}" name="${id}" type="text" value="${val(k, f.key)}"${aria}${counter}${f.key === 'slug' ? raw(' spellcheck="false" class="mono"') : ''}>`;
  }
  return html`<div class="field${err ? ' field--error' : ''}">
    <label for="${id}">${f.label}${f.required ? '' : html` <span class="muted">(optional)</span>`}</label>
    ${f.help ? html`<p class="help" id="${id}-help">${f.help}</p>` : ''}
    ${err ? html`<p class="field__error" id="${id}-err">${err}</p>` : ''}
    ${control}${f.max ? html`<p class="counter" id="${id}-count" data-counter-for="${id}"></p>` : ''}</div>`;
}

// Headline figures (audit 06 P1-1, P1-2): each stored figure has its own "Remove figure" button
// (an in-page two-step confirm with JavaScript; a confirm panel from the server without it), and
// a plain-language note of where the figure is shown outside the case page.
function figuresControl(f, k, err, described, usage = {}) {
  const id = `f_${f.key}`;
  const confirmRemove = usage.confirmRemove;
  const figs = [...(k?.headline || []).map((m, i) => ({ m, src: m[FIG_SRC] === undefined ? i : m[FIG_SRC] })), ...Array.from({ length: FIGURE_ROWS_EXTRA }, () => ({ m: {}, src: null, extra: true }))];
  const byValue = usage.byValue || {};
  return html`<fieldset class="field field--group${err ? ' field--error' : ''}" id="${id}"${raw(described ? ` aria-describedby="${described}"` : '')}><legend>${f.label}</legend>
    ${f.help ? html`<p class="help" id="${id}-help">${f.help}</p>` : ''}${err ? html`<p class="field__error" id="${id}-err">${err}</p>` : ''}
    <div class="figs">${figs.map(({ m, src, extra }, i) => {
      const stored = !extra;
      const original = src != null ? usage.original?.[src]?.value : undefined;
      const places = original ? byValue[original] || [] : [];
      const blank = stored && !m.value;
      const valueDesc = [places.length ? `fig_refs_${i}` : '', places.length && original !== m.value ? `fig_warn_${i}` : '', blank && err ? `${id}-err` : ''].filter(Boolean).join(' ');
      return html`<div class="fig${blank && err ? ' fig--error' : ''}" id="fig_${i}" role="group" aria-labelledby="fig_n_${i}">
      <input type="hidden" name="fig_index_${i}" value="${src ?? ''}">
      <p class="fig__n" id="fig_n_${i}">Figure ${i + 1}${extra ? html` <span class="muted">(new, optional)</span>` : ''}</p>
      <div class="field"><label for="fig_value_${i}">Value</label><input id="fig_value_${i}" name="fig_value_${i}" value="${m.value || ''}" maxlength="40"${valueDesc ? html` aria-describedby="${valueDesc}"` : ''}${blank && err ? raw(' aria-invalid="true"') : ''}${places.length ? html` data-fig-orig="${original}" data-fig-warn="fig_warn_${i}"` : ''}></div>
      <div class="field"><label for="fig_label_${i}">Label</label><input id="fig_label_${i}" name="fig_label_${i}" value="${m.label || ''}" maxlength="300"${blank && err ? raw(' aria-invalid="true"') : ''}></div>
      <div class="field fig__wide"><label for="fig_verify_${i}">Verify note <span class="muted">(optional)</span></label><textarea id="fig_verify_${i}" name="fig_verify_${i}" rows="2">${m.verify || ''}</textarea></div>
      ${places.length ? html`<p class="fig__refs fig__wide" id="fig_refs_${i}"><strong>Shown on:</strong> ${places.join('; ')}.</p>
      <p class="fig__warn fig__wide" id="fig_warn_${i}"${original !== m.value ? '' : raw(' hidden')}>You changed this value from "${original}". Those places still show "${original}" until you choose this case's figures again on the <a href="/admin/featured">Featured cases</a> page${places.some((p) => p.includes('title text')) ? ' and update the offer card title on the Content page' : ''}.</p>` : ''}
      ${stored ? (confirmRemove === i ? html`<div class="fig__confirm fig__wide" id="fig_confirm" tabindex="-1" data-focus>
        <p><strong>Remove figure ${i + 1}${m.value ? ` (${m.value})` : ''} from this case?</strong> ${places.length ? `It is shown on: ${places.join('; ')}. Those places need another figure before you can publish. ` : ''}Your other changes on this form are saved at the same time.</p>
        <div class="inline-actions"><button class="btn btn--small btn--quiet btn--danger" type="submit" name="fig_remove_confirmed" value="${i}">Yes, remove figure ${i + 1}</button><button class="btn btn--small btn--quiet" type="submit" name="fig_keep" value="${i}">Keep figure ${i + 1}</button></div></div>`
      : html`<div class="fig__wide fig__actions"><button class="btn btn--small btn--quiet btn--danger" type="submit" name="fig_remove" value="${i}" data-confirm="Remove figure ${i + 1}${m.value ? ` (${m.value})` : ''} from this case? Your other changes are saved too." data-confirm-name="fig_remove_confirmed">Remove figure ${i + 1}</button></div>`) : ''}
    </div>`; })}</div><p class="help">Clearing a figure's boxes does not remove it: use its "Remove figure" button.</p></fieldset>`;
}

export function caseEditPage({ user, csrf, k, isNew, errors = {}, warnings = [], ctx, places = [], usage = {}, live, changed, flash, imgErr = '', unsaved = '' }) {
  const action = isNew ? '/admin/cases/new' : `/admin/cases/${encodeURIComponent(ctx.originalSlug)}`;
  const status = statusOf(k);
  // Sticky in-page section index (audit 06 P2-9); scroll-padding keeps the index and the save bar
  // from covering the focused field (2.4.11).
  const toc = [...CASE_GROUPS.map((g) => [`g-${g.id}`, g.title]), ...(isNew ? [] : [['g-image', 'Image']]), ['g-status', 'Status']];
  return page({ title: isNew ? 'New case study' : `Edit ${k.cardTitle || k.slug}`, user, csrf, active: 'cases', body: html`
<p><a href="/admin/cases">← All case studies</a></p>
<div class="head"><h1>${isNew ? 'New case study' : k.cardTitle || k.slug}</h1>
${!isNew ? html`<span class="pill pill--${status}">${status}</span>${changed ? html` <span class="pill pill--warn">Draft changes</span>` : ''}` : ''}</div>
${notice('success', flash)}
${unsaved ? html`<div class="notice notice--warn" role="status"><p>${unsaved}</p></div>` : ''}
${warnings.length ? html`<div class="notice notice--warn" role="status"><p><strong>Check before publishing</strong></p><ul>${warnings.map((w) => html`<li>${w}</li>`)}</ul></div>` : ''}
${errorSummary(errors)}
${!isNew ? html`<div class="actions-bar">
  ${live ? html`<a href="/case-studies/${encodeURIComponent(ctx.originalSlug)}/" rel="noopener">Live page</a>` : html`<span class="muted">Not on the live site</span>`}
  <a href="/admin/preview/case-studies/${encodeURIComponent(ctx.originalSlug)}/">Preview (last preview build)</a>
</div>
${places.length ? html`<p class="help">This case is also shown on: ${places.slice(0, 6).join('; ')}${places.length > 6 ? ` and ${places.length - 6} more` : ''}.</p>` : ''}` : ''}
<nav class="toc" aria-label="Case study sections"><ul>${toc.map(([href, label]) => html`<li><a href="#${href}">${label}</a></li>`)}</ul></nav>
<form method="post" action="${action}" class="form form--case" novalidate>
  <button type="submit" hidden>Save draft</button>
  <input type="hidden" name="_csrf" value="${csrf}">
  ${CASE_GROUPS.map((g) => html`<section class="group" aria-labelledby="g-${g.id}"><h2 id="g-${g.id}" tabindex="-1">${g.title}</h2>${g.fields.map((f) => fieldControl(f, k, errors, ctx, usage))}</section>`)}
  ${isNew ? html`<section class="group" aria-labelledby="g-status"><h2 id="g-status" tabindex="-1">Status</h2><div class="field"><label for="f_adminStatus">Status after the next publish</label><select id="f_adminStatus" name="f_adminStatus">${Object.entries(STATUSES).map(([v, l]) => html`<option value="${v}"${v === status ? raw(' selected') : ''}>${l}</option>`)}</select></div></section>` : ''}
  <div class="sticky-save"><button class="btn" type="submit">Save draft</button><span class="muted">Saved drafts go live when you publish.</span></div>
</form>
${!isNew ? caseImageSection({ csrf, k, slug: ctx.originalSlug, imgErr }) : ''}
${!isNew ? html`<section class="group" aria-labelledby="g-status"><h2 id="g-status" tabindex="-1">Status</h2>
  <p>Unpublished and archived cases are left out of the next build. A case that is featured or used as proof elsewhere must be replaced there first.</p>
  <form method="post" action="/admin/cases/${encodeURIComponent(ctx.originalSlug)}/status" class="inline-actions">
    <input type="hidden" name="_csrf" value="${csrf}">
    ${status !== 'published' ? html`<button class="btn btn--quiet" name="status" value="published">Publish (include in site)</button>` : ''}
    ${status !== 'unpublished' ? html`<button class="btn btn--quiet" name="status" value="unpublished">Unpublish (hide)</button>` : ''}
    ${status !== 'archived' ? html`<button class="btn btn--quiet btn--danger" name="status" value="archived">Archive</button>` : ''}
  </form></section>` : ''}` });
}

// Case image: upload (multipart, separate form), alt text, remove. Shown on the case page in place of the visual brief.
function caseImageSection({ csrf, k, slug, imgErr }) {
  const img = k.image;
  return html`<section class="group" aria-labelledby="g-image"><h2 id="g-image" tabindex="-1">Image</h2>
  ${imgErr ? html`<div class="error-summary" role="alert" tabindex="-1" data-focus><h2>The image was not saved</h2><p>${imgErr}</p></div>` : ''}
  ${img ? html`<figure class="thumb"><img src="/admin/media/${img.media}" alt=""><figcaption>Current image. Alt text: "${img.alt}"</figcaption></figure>` : html`<p>No image yet. The case page shows the visual brief placeholder (if any) until an image is added.</p>`}
  <form method="post" action="/admin/cases/${encodeURIComponent(slug)}/image" enctype="multipart/form-data" class="form form--narrow" novalidate>
    <input type="hidden" name="_csrf" value="${csrf}">
    <div class="field"><label for="f_image_file">${img ? 'Replace the image' : 'Image file'}${img ? html` <span class="muted">(optional)</span>` : ''}</label><p class="help" id="f_image_file-help">PNG, JPEG or WebP, up to 8 MB, at least 320 x 180 pixels (1200 px wide works best). Published with a fingerprinted file name.</p><input id="f_image_file" name="file" type="file" accept=".png,.jpg,.jpeg,.webp" aria-describedby="f_image_file-help"></div>
    <div class="field"><label for="f_image_alt">Alt text</label><p class="help" id="f_image_alt-help">Required. Describe what the image shows for people who cannot see it (200 characters or fewer). No client names.</p><input id="f_image_alt" name="alt" type="text" value="${img?.alt || ''}" maxlength="400" data-max="200" data-label="Alt text" aria-describedby="f_image_alt-help f_image_alt-count"><p class="counter" id="f_image_alt-count" data-counter-for="f_image_alt"></p></div>
    <div class="inline-actions"><button class="btn" type="submit" name="action" value="save">${img ? 'Save image' : 'Upload image'}</button>${img ? html`<button class="btn btn--quiet btn--danger" type="submit" name="action" value="remove" data-confirm="Remove the image from this case?">Remove image</button>` : ''}</div>
  </form></section>`;
}

// ---------------------------------------------------------------- featured cases
export function featuredPage({ user, csrf, items, cases, errors = {}, flash, extras = { also: {}, lists: [] } }) {
  return page({ title: 'Featured cases', user, csrf, active: 'featured', body: html`
<h1>Featured cases</h1>
<p class="lede">One featured program per offering page, its "also see" tiles, and the programs featured on the home page and in the menu. Figures are picked from each case's headline figures, so choose them again after changing the case.</p>
${notice('success', flash)}
${errorSummary(errors)}
<form method="post" action="/admin/featured" class="form" novalidate>
  <input type="hidden" name="_csrf" value="${csrf}">
  ${listsSection(extras.lists, cases, errors)}
  ${items.map((it) => {
    const k = cases.find((x) => x.slug === it.featured);
    return html`<section class="group" aria-labelledby="ft-${it.id}"><h2 id="ft-${it.id}">${it.name}</h2>
    <div class="field${errors[`${it.id}_case`] ? ' field--error' : ''}"><label for="f_${it.id}_case">Featured case</label>
      ${errors[`${it.id}_case`] ? html`<p class="field__error">${errors[`${it.id}_case`]}</p>` : ''}
      <select id="f_${it.id}_case" name="${it.id}_case"><option value="">None (no proof block)</option>${cases.map((x) => html`<option value="${x.slug}"${x.slug === it.featured ? raw(' selected') : ''}>${x.cardTitle || x.slug}${statusOf(x) !== 'published' ? ` (${statusOf(x)})` : ''}</option>`)}</select></div>
    <fieldset class="field field--group${errors[`${it.id}_figures`] ? ' field--error' : ''}" id="f_${it.id}_figures"><legend>Figures to show</legend>
      ${errors[`${it.id}_figures`] ? html`<p class="field__error">${errors[`${it.id}_figures`]}</p>` : ''}
      ${k ? html`<div class="checks">${(k.headline || []).map((m, i) => html`<label class="check"><input type="checkbox" name="${it.id}_figures" value="${m.value}" id="${it.id}-fig-${i}"${(it.figures || []).includes(m.value) ? raw(' checked') : ''}> ${m.value} ${m.label}</label>`)}</div>` : html`<p class="help">Save after choosing a case to pick its figures. With none ticked, the first figure is shown.</p>`}
      ${(it.figures || []).filter((v) => !(k?.headline || []).some((m) => m.value === v)).map((v) => html`<p class="field__error">Figure "${v}" is no longer on this case.</p>`)}
    </fieldset>
    <div class="field"><label for="f_${it.id}_line">Proof line</label><p class="help" id="f_${it.id}_line-help">One or two sentences describing the featured program.</p><textarea id="f_${it.id}_line" name="${it.id}_line" rows="3" aria-describedby="f_${it.id}_line-help">${it.line || ''}</textarea></div>
    <div class="field"><label for="f_${it.id}_verify">Verify note <span class="muted">(optional)</span></label><textarea id="f_${it.id}_verify" name="${it.id}_verify" rows="2">${it.verify || ''}</textarea></div>
    ${extras.also[it.id] ? alsoFieldset(it.id, extras.also[it.id], cases, errors) : ''}
    </section>`;
  })}
  <div class="sticky-save"><button class="btn" type="submit">Save draft</button></div>
</form>` });
}

// ---------------------------------------------------------------- publish
const KIND_LABELS = { publish: 'Publish', rollback: 'Rollback', baseline: 'Site before the first publish' };
const RELEASE_STATUS = { live: 'Live', superseded: 'Kept', failed: 'Failed', building: 'Building' };
const PUBLISH_STEPS = 'Check the drafts|Export the drafts|Build the site|Put the new build live';
const PREVIEW_STEPS = 'Export the drafts|Build the preview';
const secs = (ms) => `${(Math.max(0, Number(ms) || 0) / 1000).toFixed(1)} seconds`;

// Publish (audit 06 P1-8): a progress region (admin.js polls /admin/publish/status while the build
// runs: steps with elapsed time, announced politely), and a plain-language result.
export function publishPage({ user, csrf, summary, issues, history, preview, result, busy, flash, error }) {
  return page({ title: 'Publish', user, csrf, active: 'publish', body: html`
<h1>Publish</h1>
${result ? html`<div class="notice notice--success" role="status" tabindex="-1" data-focus>${result.kind === 'published'
    ? html`<p><strong>Published.</strong> Release #${result.id} is live${result.ms ? ` (it took ${secs(result.ms)})` : ''}. The live site now shows your drafts.</p>${result.changed?.length ? html`<p>What changed: ${result.changed.join(', ')}.</p>` : ''}`
    : result.kind === 'preview' ? html`<p><strong>Preview built</strong>${result.ms ? ` in ${secs(result.ms)}` : ''}. <a href="/admin/preview/">Open the preview</a> to check the drafts before publishing.</p>`
      : html`<p><strong>Rolled back.</strong> Release #${result.restored} is live again. Drafts with unsaved changes were kept.</p>`}</div>` : notice('success', flash)}
${error ? html`<div class="error-summary" role="alert" tabindex="-1" data-focus><h2>${error.title}</h2>${error.text ? html`<p>${error.text}</p>` : ''}${error.issues?.length ? html`<ul>${error.issues.map((i) => html`<li>${i.href ? html`<a href="${i.href}">${i.message}</a>` : i.message}</li>`)}</ul>` : ''}${error.output ? html`<details><summary>Show the build output (for a developer)</summary><pre class="log" tabindex="0">${error.output}</pre></details>` : ''}</div>` : ''}
${busy ? notice('warn', `A ${busy} is running. Refresh in a few seconds.`) : ''}
<div class="progress" id="build-progress" tabindex="-1" hidden>
  <h2 class="progress__title" data-progress-title>Publishing</h2>
  <p class="progress__live" role="status" aria-live="polite" aria-atomic="true" data-progress-live></p>
  <ol class="progress__steps" data-progress-steps></ol>
  <p class="muted" data-progress-elapsed></p>
</div>
<section class="group" aria-labelledby="p-changes"><h2 id="p-changes">Draft changes</h2>
${summary.length ? html`<ul class="changes">${summary.map((s) => html`<li><strong>${s.label || docLabel(s.key)}</strong>: ${s.text}
  ${s.items?.length ? html`<ul>${s.items.map((x) => html`<li>${x}</li>`)}</ul>` : ''}
  <form method="post" action="/admin/publish/discard" class="inline"><input type="hidden" name="_csrf" value="${csrf}"><input type="hidden" name="key" value="${s.key}"><button class="btn btn--link" type="submit" data-confirm="Discard the draft of ${s.label || docLabel(s.key)}? Saved draft edits there are lost.">Discard draft of ${s.label || docLabel(s.key)}</button></form></li>`)}</ul>` : html`<p>No draft changes. The live site matches the saved content.</p>`}
${issues.length ? html`<div class="notice notice--error" role="alert"><p><strong>Publishing is blocked until these are fixed</strong></p><ul>${issues.map((i) => html`<li>${i.href ? html`<a href="${i.href}">${i.message}</a>` : i.message}</li>`)}</ul></div>` : ''}
</section>
<section class="group" aria-labelledby="p-preview"><h2 id="p-preview">Preview</h2>
  <p>Builds the drafts into a private preview (review mode, verify flags visible). Usually under a minute; it can take longer when the server is busy.</p>
  ${preview ? html`<p>Last preview: ${fmtTime(preview.at)}${preview.ms ? ` (took ${Math.max(1, Math.round(preview.ms / 1000))} seconds)` : ''} · ${preview.ok ? html`<a href="/admin/preview/">Open preview</a>` : 'failed'}</p>` : ''}
  <form method="post" action="/admin/publish/preview" data-progress="Building the preview" data-steps="${PREVIEW_STEPS}"><input type="hidden" name="_csrf" value="${csrf}"><button class="btn btn--quiet" type="submit" data-busy="Building preview…">Build preview</button></form>
</section>
<section class="group" aria-labelledby="p-publish"><h2 id="p-publish">Publish to the live site</h2>
  <p>Builds the site from the drafts. This usually takes under a minute and can take longer when the server is busy; the steps and the elapsed time are shown while it runs. If the build fails nothing goes live; if it passes, the new build replaces the live site and the previous one is kept for rollback.</p>
  <form method="post" action="/admin/publish" class="form form--narrow" data-progress="Publishing" data-steps="${PUBLISH_STEPS}">
    <input type="hidden" name="_csrf" value="${csrf}">
    <div class="field"><label for="note">Note <span class="muted">(optional)</span></label><input id="note" name="note" maxlength="300"></div>
    <button class="btn" type="submit" data-busy="Publishing…"${issues.length ? raw(' disabled') : ''}>Publish</button>
  </form>
</section>
<section class="group" aria-labelledby="p-history"><h2 id="p-history">History</h2>
<div class="table-wrap" tabindex="0" role="region" aria-label="Publish history (scrollable)"><table class="table">
<thead><tr><th scope="col">Release</th><th scope="col">When</th><th scope="col">By</th><th scope="col">Type</th><th scope="col">Status</th><th scope="col">Note</th><th scope="col"><span class="visually-hidden">Action</span></th></tr></thead>
<tbody>${history.map((h) => html`<tr><td>#${h.id}</td><td>${fmtTime(h.created_at)}</td><td>${h.user_name || h.user_email || 'system'}</td><td>${KIND_LABELS[h.kind] || h.kind}</td><td><span class="pill pill--${h.status}">${RELEASE_STATUS[h.status] || h.status}</span></td><td>${h.note || ''}${h.status === 'failed' && h.error ? html`<details><summary>Build output</summary><pre class="log" tabindex="0">${h.error}</pre></details>` : ''}</td>
<td>${h.snapshot_dir && h.status !== 'live' ? html`<form method="post" action="/admin/publish/rollback" data-progress="Rolling back" data-steps="Restore the release"><input type="hidden" name="_csrf" value="${csrf}"><input type="hidden" name="id" value="${h.id}"><button class="btn btn--small btn--quiet" type="submit" data-confirm="Restore release #${h.id} to the live site?">Roll back to #${h.id}</button></form>` : h.status === 'live' ? 'Live now' : ''}</td></tr>`)}</tbody>
</table></div>
<p class="help">The last five releases are kept for rollback.</p></section>` });
}

// ---------------------------------------------------------------- audit
// Editors see who did what and when, but not the change details (old and new values, IP addresses):
// least privilege (audit 03 #8). Admins see everything.
export function auditPage({ user, csrf, rows, pageNo, hasMore, redact = false }) {
  return page({ title: 'Audit log', user, csrf, active: 'audit', body: html`
<h1>Audit log</h1>
<div class="table-wrap" tabindex="0" role="region" aria-label="Audit log (scrollable)"><table class="table">
<thead><tr><th scope="col">When</th><th scope="col">Who</th><th scope="col">Action</th><th scope="col">Item</th><th scope="col">Changes</th></tr></thead>
<tbody>${rows.map((r) => html`<tr><td>${fmtTime(r.created_at)}</td><td>${r.user_email || '-'}</td><td class="mono">${r.action}</td><td>${r.entity_type || ''}${r.entity_id ? html` <span class="mono">${redact && r.entity_type === 'ip' ? '(hidden)' : r.entity_id}</span>` : ''}</td>
<td>${r.diff_json && redact ? html`<span class="muted">${diffSummary(r.diff_json)} (details: Admins only)</span>` : r.diff_json ? html`<details><summary>${diffSummary(r.diff_json)}</summary><pre class="log">${JSON.stringify(JSON.parse(r.diff_json), null, 2)}</pre></details>` : ''}</td></tr>`)}</tbody>
</table></div>
<nav class="pager" aria-label="Pages">${pageNo > 1 ? html`<a href="/admin/audit?page=${pageNo - 1}">Newer</a>` : ''} <span>Page ${pageNo}</span> ${hasMore ? html`<a href="/admin/audit?page=${pageNo + 1}">Older</a>` : ''}</nav>` });
}
function diffSummary(json) {
  try { const d = JSON.parse(json); const keys = Object.keys(d.fields || d); return keys.slice(0, 4).map(fieldLabel).join(', ') + (keys.length > 4 ? ` +${keys.length - 4}` : ''); } catch { return 'Details'; }
}

export function errorPage({ status, title, text, user, csrf }) {
  return page({ title, user, csrf, body: html`<h1>${title}</h1><p>${text}</p><p><a href="/admin">Back to the dashboard</a></p>` });
}

export { STAGES };
