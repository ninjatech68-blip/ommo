// Admin: lead inbox (/admin/leads), CSV export, lead detail (status, notes,
// legal hold, delete) and Settings (/admin/settings: alert address, retention
// per store, outbox, test email). Editors can view and update leads; exporting,
// deleting, legal hold, data requests and settings are Admin only.
// Sprint 3 privacy: leads whose free text looks like an adverse event or health data are flagged
// `sensitive` (server/privacy.mjs), listed in the "Review: possible adverse event" queue, masked in
// lists and CSV, and shown on the detail page only behind an audit-logged "Show message" action.
// Data requests (find, export, erase, register) live under /admin/leads/requests (admin-privacy.mjs).
import { html, raw } from '../src/lib/html.mjs';
import { FORMS } from '../src/lib/form-schema.mjs';
import { page, notice, errorSummary, fmtTime, leadHeading, leadStatusNow } from './admin-views.mjs';
import { one } from './admin-http.mjs';
import { OFFER_GROUPS, leadsCsv, alertAddress, runRetention, safetyAddressSetting, safetyAddress } from './lead-store.mjs';
import { RETENTION, FIXED_RETENTION, RETENTION_MIN, RETENTION_MAX, retentionValues, screeningSummary, MASKED_TEXT, privacySecret, tombstoneLeadRefs, exportAuditFilters } from './privacy.mjs';
import { privacyRoutes } from './admin-privacy.mjs';
import { validEmail } from './mailer.mjs';

const STATUS_LABELS = { new: 'New', contacted: 'Contacted', closed: 'Closed', spam: 'Spam' };
const FORM_LABELS = { expert: 'Talk to an expert', rfp: 'RFP enquiry (retired form)', download: 'Download', security: 'Security review', subscribe: 'Subscribe' };
const QUEUES = { pv: 'Review: possible adverse event' };
const groupNames = (g) => String(g || '').split(',').filter(Boolean).map((x) => OFFER_GROUPS[x] || x).join(', ');
const dateMs = (s, endOfDay) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); if (!m) return null; const t = Date.UTC(+m[1], +m[2] - 1, +m[3]); return Number.isFinite(t) ? t + (endOfDay ? 86400000 : 0) : null; };

export function leadFilters(sp) {
  const f = {
    queue: QUEUES[sp.get('queue')] ? sp.get('queue') : '',
    form: FORMS[sp.get('form')] ? sp.get('form') : '',
    group: OFFER_GROUPS[sp.get('group')] ? sp.get('group') : '',
    status: STATUS_LABELS[sp.get('status')] ? sp.get('status') : '',
    from: /^\d{4}-\d{2}-\d{2}$/.test(sp.get('from') || '') ? sp.get('from') : '',
    to: /^\d{4}-\d{2}-\d{2}$/.test(sp.get('to') || '') ? sp.get('to') : '',
    q: String(sp.get('q') || '').trim().slice(0, 100),
  };
  const query = { form: f.form, group: f.group, status: f.status, q: f.q, from: dateMs(f.from, false), to: dateMs(f.to, true), sensitive: f.queue === 'pv' };
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
  return { f, query, qs };
}

// Display value for a submitted field, using the form's option labels.
function fieldValue(formType, key, v) {
  const def = FORMS[formType]?.fields?.[key];
  const label = (x) => (def?.options || []).find(([val]) => val === x)?.[1] || x;
  if (Array.isArray(v)) return v.map(label).join(', ');
  if (v && typeof v === 'object') return JSON.stringify(v);
  return label(String(v ?? ''));
}
const fieldLabel = (formType, key) => FORMS[formType]?.fields?.[key]?.label || key;
const sensitivePill = (l) => (l.sensitive ? html` <span class="pill pill--failed">Possible adverse event</span>` : '');

// ---------------------------------------------------------------- views
function leadsPage({ user, csrf, rows, total, filters, qs, pageNo, pages, counts, sensitiveCount, openRequests, flash }) {
  const f = filters;
  const isAdmin = user.role === 'admin';
  const sel = (name, label, options) => html`<div class="field field--inline"><label for="lf-${name}">${label}</label><select id="lf-${name}" name="${name}"><option value="">All</option>${Object.entries(options).map(([v, l]) => html`<option value="${v}"${f[name] === v ? raw(' selected') : ''}>${l}</option>`)}</select></div>`;
  return page({ title: f.queue ? QUEUES[f.queue] : 'Leads', user, csrf, active: 'leads', body: html`
<div class="head"><h1>${f.queue ? QUEUES[f.queue] : 'Leads'}</h1><div class="inline-actions">${isAdmin ? html`<a class="btn btn--quiet" href="/admin/leads/requests">Data requests${openRequests ? ` (${openRequests} open)` : ''}</a>` : ''}${isAdmin ? html`<a class="btn btn--quiet" href="/admin/leads.csv${qs ? `?${qs}` : ''}">Export CSV${qs ? ' (filtered)' : ''}</a>` : ''}</div></div>
${notice('success', flash)}
<p class="muted">${Object.entries(STATUS_LABELS).map(([k, l]) => `${l}: ${counts[k] || 0}`).join(' · ')}</p>
<p>${f.queue === 'pv' ? html`<a href="/admin/leads">All leads</a>` : html`<a href="/admin/leads?queue=pv">${QUEUES.pv} (${sensitiveCount})</a>`}</p>
${f.queue === 'pv' ? html`<p class="help">Messages here may describe a side effect or contain health data. They are hidden in this list and in CSV exports. Open each lead, review it, and follow your pharmacovigilance procedure before any sales follow-up.</p>` : ''}
<form method="get" action="/admin/leads" class="filters" role="search" aria-label="Filter leads">
  ${f.queue ? html`<input type="hidden" name="queue" value="${f.queue}">` : ''}
  <div class="field field--inline"><label for="lf-q">Search</label><input id="lf-q" name="q" type="search" value="${f.q}" placeholder="Reference, email, company"></div>
  ${sel('form', 'Form', FORM_LABELS)}
  ${sel('group', 'Offer group', OFFER_GROUPS)}
  ${sel('status', 'Status', STATUS_LABELS)}
  <div class="field field--inline"><label for="lf-from">From</label><input id="lf-from" name="from" type="date" value="${f.from}"></div>
  <div class="field field--inline"><label for="lf-to">To</label><input id="lf-to" name="to" type="date" value="${f.to}"></div>
  <button class="btn btn--quiet" type="submit">Filter</button>${qs ? html` <a href="/admin/leads">Clear</a>` : ''}
</form>
<p class="muted" role="status">${total} lead${total === 1 ? '' : 's'}${qs ? ' match these filters' : ''}</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="Leads (scrollable)"><table class="table">
<thead><tr><th scope="col">Reference</th><th scope="col">Received</th><th scope="col">Form</th><th scope="col">Offer group</th><th scope="col">Contact</th><th scope="col">Grade</th><th scope="col">Status</th></tr></thead>
<tbody>${rows.map((l) => html`<tr>
  <th scope="row"><a class="mono" href="/admin/leads/${encodeURIComponent(l.id)}">${l.reference}</a>${l.spam?.suspect ? html`<br><span class="pill pill--warn">Flagged for review</span>` : ''}${l.sensitive ? html`<br><span class="pill pill--failed">Possible adverse event</span> ${pvReviewState(l).reviewed ? html`<span class="pill">${pvReviewState(l).forwards.length ? 'Reviewed, forwarded' : 'Reviewed'}</span>` : html`<span class="pill pill--warn">Not reviewed</span>`}` : ''}</th>
  <td>${fmtTime(l.createdAt)}</td><td>${FORM_LABELS[l.formType] || l.formType}</td><td>${groupNames(l.offerGroup) || html`<span class="muted">-</span>`}</td>
  <td>${l.data.fullName || ''}${l.data.fullName ? html`<br>` : ''}<span class="muted">${l.data.company || ''}${l.data.company && l.data.email ? ' · ' : ''}${l.data.email || ''}</span></td>
  <td>${l.grade || ''}</td><td><span class="pill pill--lead-${l.status}">${STATUS_LABELS[l.status]}</span></td></tr>`)}</tbody>
</table></div>
${!rows.length ? html`<p>No leads${qs ? ' match these filters' : ' yet'}.</p>` : ''}
${pages > 1 ? html`<nav class="pager" aria-label="Pages">${pageNo > 1 ? html`<a href="/admin/leads?${qs ? `${qs}&` : ''}page=${pageNo - 1}">Newer</a>` : ''} <span>Page ${pageNo} of ${pages}</span> ${pageNo < pages ? html`<a href="/admin/leads?${qs ? `${qs}&` : ''}page=${pageNo + 1}">Older</a>` : ''}</nav>` : ''}` });
}

// Safety review state of a flagged lead (final round B1, privacy re-audit P1-2): when it was reviewed, the
// outcome, and when and to which address it was forwarded. Each action is also an audit entry.
const PV_OUTCOMES = { not_ae: 'Reviewed: not an adverse event', possible_ae: 'Reviewed: possible adverse event' };
const OUT_LABELS = { sent: 'sent', failed: 'not sent (failed)', not_configured: 'not sent: email not configured', no_recipient: 'not sent: no address set' };
export function pvReviewState(l) {
  const r = l.screening?.review || {};
  return { reviewed: !!r.reviewedAt, outcome: r.outcome || null, reviewedAt: r.reviewedAt || null, reviewedBy: r.reviewedBy || null, forwards: Array.isArray(r.forwards) ? r.forwards : [] };
}
const isoTime = (s) => { const t = Date.parse(s); return Number.isFinite(t) ? fmtTime(t) : s; };
function pvReview(l, csrf, pvTo) {
  const st = pvReviewState(l);
  return html`<h3>Safety review</h3>
<dl class="dl"><dt>Received</dt><dd>${fmtTime(l.createdAt)}</dd>
<dt>Review</dt><dd>${st.reviewed ? `${PV_OUTCOMES[st.outcome] || st.outcome} · ${isoTime(st.reviewedAt)}${st.reviewedBy ? ` · ${st.reviewedBy}` : ''}` : html`<strong>Not reviewed yet</strong>`}</dd>
<dt>Forwarded</dt><dd>${st.forwards.length ? st.forwards.map((x) => `${isoTime(x.at)} to ${x.to || '(no address)'} by ${x.by || '-'} (${OUT_LABELS[x.status] || x.status})`).join('; ') : 'Not forwarded'}</dd></dl>
<form method="post" action="/admin/leads/${encodeURIComponent(l.id)}/pv" class="inline-actions"><input type="hidden" name="_csrf" value="${csrf}">
<button class="btn btn--quiet btn--small" type="submit" name="pv" value="not_ae">Record review: not an adverse event</button>
<button class="btn btn--quiet btn--small" type="submit" name="pv" value="possible_ae">Record review: possible adverse event</button>
${pvTo ? html`<button class="btn btn--quiet btn--small" type="submit" name="pv" value="forward">Forward to ${pvTo}</button>` : html`<span class="muted">Set the safety review address in Settings to forward.</span>`}
</form><p class="help">The forward email has the reference and a link only, never the message or contact details.</p>`;
}

function leadPage({ user, csrf, l, flash, errors = {}, revealed = false, pvTo = '' }) {
  const isAdmin = user.role === 'admin';
  const dl = (pairs) => html`<dl class="dl">${pairs.filter(([, v]) => v !== '' && v != null).map(([k, v]) => html`<dt>${k}</dt><dd>${v}</dd>`)}</dl>`;
  const c = l.consent || {};
  const hidden = l.sensitive && !revealed ? new Set(l.screening?.fields?.length ? l.screening.fields : ['message']) : new Set();
  const value = (k, v) => {
    if (hidden.has(k)) return html`<span class="muted">${MASKED_TEXT}</span>`;
    return k === 'message' || FORMS[l.formType]?.fields?.[k]?.type === 'textarea' ? html`<span class="pre">${fieldValue(l.formType, k, v)}</span>` : fieldValue(l.formType, k, v);
  };
  return page({ title: `Lead ${l.reference}`, user, csrf, active: 'leads', body: html`
<p><a href="/admin/leads">← All leads</a>${l.sensitive ? html` · <a href="/admin/leads?queue=pv">${QUEUES.pv}</a>` : ''}</p>
${leadHeading(l, { statusLabel: STATUS_LABELS[l.status], pills: html`${l.spam?.suspect ? html` <span class="pill pill--warn">Flagged for review</span>` : ''}${sensitivePill(l)}${l.legalHold ? html` <span class="pill">Legal hold</span>` : ''}` })}
${notice('success', flash)}
${errorSummary(errors)}
${l.sensitive ? html`<div class="notice notice--warn" role="note"><p><strong>Possible adverse event or health data.</strong> The message matched: ${screeningSummary(l.screening) || 'the screening rules'}. It may need to go through your pharmacovigilance procedure (forward to the product's manufacturer within the agreed time) before any sales follow-up. Do not copy the text into email or other systems.</p>
${revealed ? html`<p>The message is shown below. This viewing was recorded in the audit log.</p>` : html`<form method="post" action="/admin/leads/${encodeURIComponent(l.id)}/reveal" class="inline-actions"><input type="hidden" name="_csrf" value="${csrf}"><button class="btn btn--quiet btn--small" type="submit">Show the message (recorded in the audit log)</button></form>`}
${pvReview(l, csrf, pvTo)}</div>` : ''}
<div class="cards">
  <section class="card"><h2>Lead</h2>${dl([['Received', fmtTime(l.createdAt)], ['Form', FORM_LABELS[l.formType] || l.formType], ['Offer group', groupNames(l.offerGroup)], ['Route', html`<span class="mono">${l.route}</span>`], ['Grade', `${l.grade ?? '-'} (score ${l.score ?? '-'})`], ['Marketing nurture', l.nurture ? 'Yes (opted in)' : 'No'], ['Imported from', l.importedFrom || '']])}</section>
  <section class="card"><h2>Notice and consent record</h2>${dl([['Privacy notice', c.privacy?.given ? `Acknowledged · version ${c.privacy.version || '?'}${c.privacy.at ? ` · ${c.privacy.at}` : ''}` : 'Not given'], ['Marketing opt-in', c.marketing?.given ? `Yes · version ${c.marketing.version || '?'}${c.marketing.at ? ` · ${c.marketing.at}` : ''}` : 'No']])}<p class="help">Also kept in the consent ledger, which outlives this lead.</p></section>
</div>
<section class="group" aria-labelledby="ld-data"><h2 id="ld-data">Submitted details</h2>
${dl(Object.entries(l.data || {}).map(([k, v]) => [fieldLabel(l.formType, k), value(k, v)]))}
</section>
<section class="group" aria-labelledby="ld-src"><h2 id="ld-src">Source and spam checks</h2>
${dl([['Page', l.source?.page], ['Referrer', l.source?.referer], ['Campaign (UTM)', Object.entries(l.source?.utm || {}).map(([k, v]) => `${k}=${v}`).join(', ')], ['Browser', isAdmin ? l.source?.userAgent : ''], ['Time on form', l.spam?.fillMs != null ? `${(l.spam.fillMs / 1000).toFixed(1)} s` : 'Not measured'], ['Bot check', `${l.spam?.verifier || '-'} (score ${l.spam?.score ?? '-'})`]])}
</section>
<section class="group" aria-labelledby="ld-status"><h2 id="ld-status">Status</h2>${leadStatusNow(l, STATUS_LABELS[l.status])}
<form method="post" action="/admin/leads/${encodeURIComponent(l.id)}/status" class="inline-actions">
  <input type="hidden" name="_csrf" value="${csrf}">
  ${Object.entries(STATUS_LABELS).filter(([k]) => k !== l.status).map(([k, lab]) => html`<button class="btn btn--quiet btn--small" name="status" value="${k}">Mark as ${lab.toLowerCase()}</button>`)}
</form></section>
<section class="group" aria-labelledby="ld-notes"><h2 id="ld-notes">Internal notes</h2>
<form method="post" action="/admin/leads/${encodeURIComponent(l.id)}/notes" class="form" novalidate>
  <input type="hidden" name="_csrf" value="${csrf}">
  <div class="field${errors.notes ? ' field--error' : ''}"><label for="f_notes">Notes <span class="muted">(staff only, never sent to the visitor)</span></label>${errors.notes ? html`<p class="field__error" id="f_notes-err">${errors.notes}</p>` : ''}<textarea id="f_notes" name="notes" rows="5" maxlength="5200" data-max="5000"${errors.notes ? raw(' aria-invalid="true" aria-describedby="f_notes-err"') : ''}>${l.notes}</textarea><p class="counter" aria-live="polite" data-counter-for="f_notes"></p></div>
  <button class="btn" type="submit">Save notes</button>
</form></section>
${isAdmin ? html`<section class="group" aria-labelledby="ld-admin"><h2 id="ld-admin">Retention and deletion</h2>
<p>Leads are deleted automatically after the retention period set in Settings. A legal hold keeps this lead until the hold is removed. To find and erase everything about this person, use <a href="/admin/leads/requests">Data requests</a>.</p>
<div class="inline-actions">
<form method="post" action="/admin/leads/${encodeURIComponent(l.id)}/hold"><input type="hidden" name="_csrf" value="${csrf}"><input type="hidden" name="hold" value="${l.legalHold ? '0' : '1'}"><button class="btn btn--quiet btn--small" type="submit">${l.legalHold ? 'Remove legal hold' : 'Place legal hold'}</button></form>
<form method="post" action="/admin/leads/${encodeURIComponent(l.id)}/delete"><input type="hidden" name="_csrf" value="${csrf}"><button class="btn btn--quiet btn--small btn--danger" type="submit" data-confirm="Delete lead ${l.reference}?">Delete this lead</button></form>
</div></section>` : ''}` });
}

const RESULT_LABELS = { leadsDeleted: 'leads', archivesDeleted: 'archived import files', outboxDeleted: 'outbox rows', accessLogDeleted: 'access log rows', auditAnonymized: 'audit entries stripped of addresses', eventsDeleted: 'analytics events', sessionsDeleted: 'expired sessions' };
const resultText = (r) => Object.entries(RESULT_LABELS).map(([k, label]) => `${Array.isArray(r?.[k]) ? r[k].length : r?.[k] ?? 0} ${label}`).join(', ');

function settingsPage({ user, csrf, values, errors = {}, flash, outbox, mailer, lastRun, lastResult, error }) {
  const retField = (it) => {
    const name = it.id === 'leads' ? 'retention' : `ret_${it.id}`;
    const fid = it.id === 'leads' ? 'f_retention' : `f_ret_${it.id}`;
    const err = errors[name];
    return html`<div class="field${err ? ' field--error' : ''}"><label for="${fid}">${it.label}: delete after (days)</label><p class="help" id="${fid}-help">${it.help} Default ${it.def} days.</p>${err ? html`<p class="field__error" id="${fid}-err">${err}</p>` : ''}
  <input id="${fid}" name="${name}" type="text" inputmode="numeric" value="${values[name]}"${raw(err ? ` aria-invalid="true" aria-describedby="${fid}-err ${fid}-help"` : ` aria-describedby="${fid}-help"`)}></div>`;
  };
  return page({ title: 'Settings', user, csrf, active: 'settings', body: html`
<h1>Settings</h1>
${notice('success', flash)}
${error ? notice('error', error) : ''}
${errorSummary(errors)}
<form method="post" action="/admin/settings" class="form form--narrow" novalidate>
  <input type="hidden" name="_csrf" value="${csrf}">
  <section class="group" aria-labelledby="s-alerts"><h2 id="s-alerts">Lead alerts</h2>
  <div class="field${errors.alert ? ' field--error' : ''}"><label for="f_alert">Shared inbox for lead alerts</label><p class="help" id="f_alert-help">One address. Each new lead (not those flagged for review) sends a short alert: reference, form, offer group and a link to this admin. A lead whose message may describe an adverse event is alerted with "Review" in the subject. Contact details and messages are never emailed. Leave empty to stop alerts.</p>${errors.alert ? html`<p class="field__error" id="f_alert-err">${errors.alert}</p>` : ''}
  <input id="f_alert" name="alert" type="email" value="${values.alert}" spellcheck="false" autocomplete="off"${raw(errors.alert ? ' aria-invalid="true" aria-describedby="f_alert-err f_alert-help"' : ' aria-describedby="f_alert-help"')}></div>
  <div class="field${errors.pv ? ' field--error' : ''}"><label for="f_pv">Safety review address</label><p class="help" id="f_pv-help">One address for leads whose message may describe an adverse event: their alert goes here, and "Forward" on the lead sends the reference and a link here. Leave empty to use the lead alert address.</p>${errors.pv ? html`<p class="field__error" id="f_pv-err">${errors.pv}</p>` : ''}
  <input id="f_pv" name="pv" type="email" value="${values.pv || ''}" spellcheck="false" autocomplete="off"${raw(errors.pv ? ' aria-invalid="true" aria-describedby="f_pv-err f_pv-help"' : ' aria-describedby="f_pv-help"')}></div>
  <p class="help">Email sending: <strong>${mailer.configured ? `configured (${mailer.describe()})` : 'not configured'}</strong>. ${mailer.configured ? '' : 'Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and SMTP_FROM on the server. Until then alerts are kept in the outbox below as "not sent".'}</p>
  </section>
  <section class="group" aria-labelledby="s-retention"><h2 id="s-retention">Retention</h2>
  <p class="help">One job applies these periods when the server starts and then daily, and records the counts in the audit log. Published content is never touched. Whole numbers from ${RETENTION_MIN} to ${RETENTION_MAX}.</p>
  ${RETENTION.map(retField)}
  <h3>Fixed periods</h3>
  <dl class="dl">${FIXED_RETENTION.map(([k, v]) => html`<dt>${k}</dt><dd>${v}</dd>`)}</dl>
  <p class="help">Last retention run: ${lastRun ? fmtTime(lastRun) : 'never'}${lastResult ? html`. Removed: ${resultText(lastResult)}` : ''}.</p>
  </section>
  <button class="btn" type="submit">Save settings</button>
</form>
<section class="group" aria-labelledby="s-actions"><h2 id="s-actions">Checks</h2><div class="inline-actions">
  <form method="post" action="/admin/settings/test"><input type="hidden" name="_csrf" value="${csrf}"><button class="btn btn--quiet btn--small" type="submit">Send a test alert</button></form>
  <form method="post" action="/admin/settings/retention"><input type="hidden" name="_csrf" value="${csrf}"><button class="btn btn--quiet btn--small" type="submit" data-confirm="Apply every retention period now (deletes data older than each period)?">Run retention now</button></form>
</div></section>
<section class="group" aria-labelledby="s-outbox"><h2 id="s-outbox">Outbox (last 50 alerts)</h2>
<div class="table-wrap" tabindex="0" role="region" aria-label="Outbox (scrollable)"><table class="table">
<thead><tr><th scope="col">When</th><th scope="col">To</th><th scope="col">Subject</th><th scope="col">Result</th></tr></thead>
<tbody>${outbox.map((o) => html`<tr><td>${fmtTime(o.created_at)}</td><td>${o.to_addr || html`<span class="muted">-</span>`}</td><td>${o.subject}<details><summary>Message</summary><pre class="log">${o.body}</pre></details></td>
<td><span class="pill pill--out-${o.status}">${{ sent: 'Sent', failed: 'Failed', not_configured: 'Not sent: email not configured', no_recipient: 'Not sent: no alert address' }[o.status] || o.status}</span>${o.error && o.status === 'failed' ? html`<br><span class="muted">${o.error}</span>` : ''}</td></tr>`)}</tbody>
</table></div>${outbox.length ? '' : html`<p>No alerts yet.</p>`}</section>` });
}

// ---------------------------------------------------------------- routes
export function leadRoutes(ctx) {
  const { repo, backend, htmlRes, send, redirect, notFound } = ctx;
  const FLASH = { pv_review: 'Safety review recorded.', pv_forward: 'Forwarded to the safety review address. Recorded on this lead and in the audit log.', pv_forward_unsent: 'The forward was recorded, but the email was not sent. See Safety review on this page and the outbox in Settings.', status: 'Status changed.', notes: 'Notes saved.', hold: 'Legal hold updated.', deleted: 'Lead deleted.', settings: 'Settings saved.', test: 'Test alert processed. See the outbox below.' };
  const settingsValues = () => {
    const v = retentionValues(repo);
    return { alert: alertAddress(repo), pv: safetyAddressSetting(repo), ...Object.fromEntries(RETENTION.map((it) => [it.id === 'leads' ? 'retention' : `ret_${it.id}`, String(v[it.id])])) };
  };
  const lastResult = () => { try { return JSON.parse(repo.settings.get('retention_last_result') || 'null'); } catch { return null; } };
  const settingsCtx = () => ({ outbox: repo.outbox.list(50), mailer: backend.mailer, lastRun: Number(repo.settings.get('retention_last_run')) || null, lastResult: lastResult() });
  const renderSettings = (res, status, user, csrf, extra = {}) => htmlRes(res, status, settingsPage({ user, csrf, values: settingsValues(), ...settingsCtx(), ...extra }));
  const privacy = privacyRoutes(ctx);

  return async function route(req, res, args) {
    const { path, method, url, body, user, csrf, auth } = args;
    const isAdmin = user.role === 'admin';
    const flash = FLASH[url.searchParams.get('flash')] || '';

    if (path === '/admin/leads/requests' || path.startsWith('/admin/leads/requests/')) return privacy(req, res, args);

    if (path === '/admin/leads') {
      if (method !== 'GET' && method !== 'HEAD') return notFound(res, auth);
      const { f, query, qs } = leadFilters(url.searchParams);
      const total = repo.leads.count(query);
      const pages = Math.max(1, Math.ceil(total / 50));
      const pageNo = Math.min(pages, Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1));
      const rows = repo.leads.list(query, { limit: 50, offset: (pageNo - 1) * 50 });
      htmlRes(res, 200, leadsPage({ user, csrf, rows, total, filters: f, qs, pageNo, pages, counts: repo.leads.countByStatus(), sensitiveCount: repo.leads.countSensitive(), openRequests: isAdmin ? repo.dsar.countOpen() : 0, flash }));
      return true;
    }
    if (path === '/admin/leads.csv') {
      if (method !== 'GET') return notFound(res, auth);
      // Bulk export of personal data is Admin only (least privilege, audit 03 #8); Editors work lead by lead.
      if (!isAdmin) {
        repo.audit.add({ userId: user.id, action: 'leads.export_denied', entityType: 'leads', entityId: 'csv' });
        send(res, 403, 'Exporting leads is limited to Admins.', { 'Content-Type': 'text/plain; charset=utf-8' });
        return true;
      }
      const { f, query, qs } = leadFilters(url.searchParams);
      const rows = repo.leads.list(query, { limit: 50000, offset: 0 });
      // Filter names and non-personal values only: the search text (often an email) is never stored.
      const filters = exportAuditFilters(f);
      repo.audit.add({ userId: user.id, action: 'leads.export', entityType: 'leads', entityId: qs ? 'filtered' : 'all', diff: { filters, rows: rows.length, maskedSensitive: rows.filter((l) => l.sensitive).length } });
      send(res, 200, leadsCsv(rows), { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="leads-${new Date().toISOString().slice(0, 10)}.csv"`, 'X-Content-Type-Options': 'nosniff' });
      return true;
    }
    const m = /^\/admin\/leads\/([a-f0-9]{8,32})(?:\/(status|notes|hold|delete|reveal|pv))?$/.exec(path);
    if (m) {
      const l = repo.leads.get(m[1]);
      if (!l) return notFound(res, auth);
      const back = `/admin/leads/${encodeURIComponent(l.id)}`;
      if (!m[2]) {
        if (method !== 'GET' && method !== 'HEAD') return notFound(res, auth);
        htmlRes(res, 200, leadPage({ user, csrf, l, flash, pvTo: safetyAddress(repo) }));
        return true;
      }
      if (method !== 'POST') return notFound(res, auth);
      if (m[2] === 'reveal') {
        // Viewing a possibly sensitive message is recorded (who, when, which lead; never the text).
        if (l.sensitive) repo.audit.add({ userId: user.id, action: 'lead.reveal', entityType: 'lead', entityId: l.reference, diff: { fields: l.screening?.fields || ['message'] } });
        htmlRes(res, 200, leadPage({ user, csrf, l, revealed: true, pvTo: safetyAddress(repo) }));
        return true;
      }
      if (m[2] === 'pv') {
        if (!l.sensitive) { redirect(res, back); return true; }
        const action = one(body.pv);
        const screening = { ...(l.screening || {}) };
        const review = { ...(screening.review || {}), forwards: [...(screening.review?.forwards || [])] };
        const at = new Date().toISOString();
        if (action === 'not_ae' || action === 'possible_ae') {
          review.outcome = action; review.reviewedAt = at; review.reviewedBy = user.email;
          repo.tx(() => { repo.leads.update(l.id, { screening: { ...screening, review } }); repo.audit.add({ userId: user.id, action: 'lead.pv_review', entityType: 'lead', entityId: l.reference, diff: { outcome: action, at } }); });
          redirect(res, `${back}?flash=pv_review`); return true;
        }
        if (action === 'forward') {
          const r = backend.leadStore?.forwardPv ? await backend.leadStore.forwardPv(l, { by: user.email }) : { to: safetyAddress(repo) || null, status: 'not_configured' };
          review.forwards.push({ at, to: r.to, by: user.email, status: r.status });
          repo.tx(() => { repo.leads.update(l.id, { screening: { ...screening, review } }); repo.audit.add({ userId: user.id, action: 'lead.pv_forward', entityType: 'lead', entityId: l.reference, diff: { to: r.to, status: r.status, at, recipientSetting: safetyAddressSetting(repo) ? 'safety review address' : 'lead alert address' } }); });
          redirect(res, `${back}?flash=${r.status === 'sent' ? 'pv_forward' : 'pv_forward_unsent'}`); return true;
        }
        redirect(res, back); return true;
      }
      if (m[2] === 'status') {
        const status = one(body.status);
        if (!STATUS_LABELS[status]) { redirect(res, back); return true; }
        if (status !== l.status) repo.tx(() => { repo.leads.update(l.id, { status }); repo.audit.add({ userId: user.id, action: 'lead.status', entityType: 'lead', entityId: l.reference, diff: { status: { from: l.status, to: status } } }); });
        redirect(res, `${back}?flash=status`); return true;
      }
      if (m[2] === 'notes') {
        const notes = one(body.notes).replace(/\r\n?/g, '\n').trim();
        if (notes.length > 5000) { htmlRes(res, 422, leadPage({ user, csrf, l: { ...l, notes }, errors: { notes: `Notes must be 5000 characters or fewer (now ${notes.length}).` } })); return true; }
        if (notes !== l.notes) repo.tx(() => { repo.leads.update(l.id, { notes }); repo.audit.add({ userId: user.id, action: 'lead.notes', entityType: 'lead', entityId: l.reference, diff: { notes: { from: `${l.notes.length} characters`, to: `${notes.length} characters` } } }); });
        redirect(res, `${back}?flash=notes`); return true;
      }
      if (!isAdmin) return notFound(res, auth);
      if (m[2] === 'hold') {
        const hold = one(body.hold) === '1';
        repo.tx(() => { repo.leads.update(l.id, { legalHold: hold }); repo.audit.add({ userId: user.id, action: hold ? 'lead.hold' : 'lead.unhold', entityType: 'lead', entityId: l.reference }); });
        redirect(res, `${back}?flash=hold`); return true;
      }
      if (m[2] === 'delete') {
        // Final: the reference is tombstoned so a changed legacy file cannot re-import it.
        repo.tx(() => { repo.leads.delete(l.id); tombstoneLeadRefs(repo, privacySecret(repo), [l.reference], 'lead.delete'); repo.audit.add({ userId: user.id, action: 'lead.delete', entityType: 'lead', entityId: l.reference, diff: { form: l.formType, received: l.receivedAt } }); });
        redirect(res, '/admin/leads?flash=deleted'); return true;
      }
    }

    if (path === '/admin/settings' || path.startsWith('/admin/settings/')) {
      if (!isAdmin) return notFound(res, auth);
      if (path === '/admin/settings') {
        if (method === 'GET' || method === 'HEAD') { renderSettings(res, 200, user, csrf, { flash }); return true; }
        const alert = one(body.alert).trim().toLowerCase();
        const errors = {};
        if (alert && !validEmail(alert)) errors.alert = 'Enter a valid email address, for example leads@example.com, or leave it empty.';
        const pv = body.pv === undefined ? safetyAddressSetting(repo) : one(body.pv).trim().toLowerCase();
        if (pv && !validEmail(pv)) errors.pv = 'Enter a valid email address for safety review, or leave it empty to use the lead alert address.';
        const raws = {}; const days = {};
        for (const it of RETENTION) {
          const name = it.id === 'leads' ? 'retention' : `ret_${it.id}`;
          raws[name] = one(body[name]).trim();
          // A field left out of the form keeps its current value.
          if (body[name] === undefined) { days[it.id] = retentionValues(repo)[it.id]; raws[name] = String(days[it.id]); continue; }
          const n = Number(raws[name]);
          if (!/^\d{1,4}$/.test(raws[name]) || n < RETENTION_MIN || n > RETENTION_MAX) errors[name] = `${it.label}: enter a whole number of days from ${RETENTION_MIN} to ${RETENTION_MAX}.`;
          else days[it.id] = n;
        }
        if (Object.keys(errors).length) { htmlRes(res, 422, settingsPage({ user, csrf, values: { alert, pv, ...raws }, errors, ...settingsCtx() })); return true; }
        const before = settingsValues();
        const beforeDays = retentionValues(repo);
        const diff = {};
        if (before.alert !== alert) diff.lead_alert_to = { from: before.alert || null, to: alert || null };
        if (before.pv !== pv) diff.pv_review_to = { from: before.pv || null, to: pv || null };
        for (const it of RETENTION) if (beforeDays[it.id] !== days[it.id]) diff[it.key] = { from: beforeDays[it.id], to: days[it.id] };
        if (Object.keys(diff).length) repo.tx(() => {
          repo.settings.set('lead_alert_to', alert);
          repo.settings.set('pv_review_to', pv);
          for (const it of RETENTION) repo.settings.set(it.key, String(days[it.id]));
          repo.audit.add({ userId: user.id, action: 'settings.update', entityType: 'settings', entityId: 'leads', diff });
        });
        redirect(res, '/admin/settings?flash=settings'); return true;
      }
      if (method !== 'POST') return notFound(res, auth);
      if (path === '/admin/settings/test') {
        const rec = { id: '0000000000000000', reference: 'IND-TEST-000000', formType: 'test', offerGroup: '', grade: '-' };
        await backend.leadStore.notify(rec);
        await backend.leadStore.flush();
        repo.audit.add({ userId: user.id, action: 'settings.test_alert', entityType: 'settings', entityId: 'leads' });
        redirect(res, '/admin/settings?flash=test'); return true;
      }
      if (path === '/admin/settings/retention') {
        const r = runRetention(repo, { userId: user.id, dataDir: backend.dataDir });
        renderSettings(res, 200, user, csrf, { flash: `Retention ran. Removed: ${resultText(r)}.` });
        return true;
      }
    }
    return false;
  };
}
