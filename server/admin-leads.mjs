// Admin: lead inbox (/admin/leads), CSV export, lead detail (status, notes,
// legal hold, delete) and Settings (/admin/settings: alert address, retention,
// outbox, test email). Editors can view, update and export leads; deleting,
// legal hold and settings are Admin only.
import { html, raw } from '../src/lib/html.mjs';
import { FORMS } from '../src/lib/form-schema.mjs';
import { page, notice, errorSummary, fmtTime } from './admin-views.mjs';
import { one } from './admin-http.mjs';
import { OFFER_GROUPS, leadsCsv, retentionDays, alertAddress, runRetention, DEFAULT_RETENTION_DAYS } from './lead-store.mjs';
import { validEmail } from './mailer.mjs';

const STATUS_LABELS = { new: 'New', contacted: 'Contacted', closed: 'Closed', spam: 'Spam' };
const FORM_LABELS = { expert: 'Talk to an expert', rfp: 'RFP enquiry (retired form)', download: 'Download', security: 'Security review', subscribe: 'Subscribe' };
const groupNames = (g) => String(g || '').split(',').filter(Boolean).map((x) => OFFER_GROUPS[x] || x).join(', ');
const dateMs = (s, endOfDay) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); if (!m) return null; const t = Date.UTC(+m[1], +m[2] - 1, +m[3]); return Number.isFinite(t) ? t + (endOfDay ? 86400000 : 0) : null; };

export function leadFilters(sp) {
  const f = {
    form: FORMS[sp.get('form')] ? sp.get('form') : '',
    group: OFFER_GROUPS[sp.get('group')] ? sp.get('group') : '',
    status: STATUS_LABELS[sp.get('status')] ? sp.get('status') : '',
    from: /^\d{4}-\d{2}-\d{2}$/.test(sp.get('from') || '') ? sp.get('from') : '',
    to: /^\d{4}-\d{2}-\d{2}$/.test(sp.get('to') || '') ? sp.get('to') : '',
    q: String(sp.get('q') || '').trim().slice(0, 100),
  };
  const query = { form: f.form, group: f.group, status: f.status, q: f.q, from: dateMs(f.from, false), to: dateMs(f.to, true) };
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

// ---------------------------------------------------------------- views
function leadsPage({ user, csrf, rows, total, filters, qs, pageNo, pages, counts, flash }) {
  const f = filters;
  const sel = (name, label, options) => html`<div class="field field--inline"><label for="lf-${name}">${label}</label><select id="lf-${name}" name="${name}"><option value="">All</option>${Object.entries(options).map(([v, l]) => html`<option value="${v}"${f[name] === v ? raw(' selected') : ''}>${l}</option>`)}</select></div>`;
  return page({ title: 'Leads', user, csrf, active: 'leads', body: html`
<div class="head"><h1>Leads</h1>${user.role === 'admin' ? html`<a class="btn btn--quiet" href="/admin/leads.csv${qs ? `?${qs}` : ''}">Export CSV${qs ? ' (filtered)' : ''}</a>` : ''}</div>
${notice('success', flash)}
<p class="muted">${Object.entries(STATUS_LABELS).map(([k, l]) => `${l}: ${counts[k] || 0}`).join(' · ')}</p>
<form method="get" action="/admin/leads" class="filters" role="search" aria-label="Filter leads">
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
  <th scope="row"><a class="mono" href="/admin/leads/${encodeURIComponent(l.id)}">${l.reference}</a>${l.spam?.suspect ? html`<br><span class="pill pill--warn">Flagged for review</span>` : ''}</th>
  <td>${fmtTime(l.createdAt)}</td><td>${FORM_LABELS[l.formType] || l.formType}</td><td>${groupNames(l.offerGroup) || html`<span class="muted">-</span>`}</td>
  <td>${l.data.fullName || ''}${l.data.fullName ? html`<br>` : ''}<span class="muted">${l.data.company || ''}${l.data.company && l.data.email ? ' · ' : ''}${l.data.email || ''}</span></td>
  <td>${l.grade || ''}</td><td><span class="pill pill--lead-${l.status}">${STATUS_LABELS[l.status]}</span></td></tr>`)}</tbody>
</table></div>
${!rows.length ? html`<p>No leads${qs ? ' match these filters' : ' yet'}.</p>` : ''}
${pages > 1 ? html`<nav class="pager" aria-label="Pages">${pageNo > 1 ? html`<a href="/admin/leads?${qs ? `${qs}&` : ''}page=${pageNo - 1}">Newer</a>` : ''} <span>Page ${pageNo} of ${pages}</span> ${pageNo < pages ? html`<a href="/admin/leads?${qs ? `${qs}&` : ''}page=${pageNo + 1}">Older</a>` : ''}</nav>` : ''}` });
}

function leadPage({ user, csrf, l, flash, errors = {} }) {
  const isAdmin = user.role === 'admin';
  const dl = (pairs) => html`<dl class="dl">${pairs.filter(([, v]) => v !== '' && v != null).map(([k, v]) => html`<dt>${k}</dt><dd>${v}</dd>`)}</dl>`;
  const c = l.consent || {};
  return page({ title: `Lead ${l.reference}`, user, csrf, active: 'leads', body: html`
<p><a href="/admin/leads">← All leads</a></p>
<div class="head"><h1 class="mono">${l.reference}</h1><span class="pill pill--lead-${l.status}">${STATUS_LABELS[l.status]}</span>${l.spam?.suspect ? html` <span class="pill pill--warn">Flagged for review</span>` : ''}${l.legalHold ? html` <span class="pill">Legal hold</span>` : ''}</div>
${notice('success', flash)}
${errorSummary(errors)}
<div class="cards">
  <section class="card"><h2>Lead</h2>${dl([['Received', fmtTime(l.createdAt)], ['Form', FORM_LABELS[l.formType] || l.formType], ['Offer group', groupNames(l.offerGroup)], ['Route', html`<span class="mono">${l.route}</span>`], ['Grade', `${l.grade ?? '-'} (score ${l.score ?? '-'})`], ['Marketing nurture', l.nurture ? 'Yes (opted in)' : 'No'], ['Imported from', l.importedFrom || '']])}</section>
  <section class="card"><h2>Consent record</h2>${dl([['Privacy notice', c.privacy?.given ? `Accepted · version ${c.privacy.version || '?'}${c.privacy.at ? ` · ${c.privacy.at}` : ''}` : 'Not given'], ['Marketing opt-in', c.marketing?.given ? `Yes · version ${c.marketing.version || '?'}${c.marketing.at ? ` · ${c.marketing.at}` : ''}` : 'No']])}</section>
</div>
<section class="group" aria-labelledby="ld-data"><h2 id="ld-data">Submitted details</h2>
${dl(Object.entries(l.data || {}).map(([k, v]) => [fieldLabel(l.formType, k), k === 'message' ? html`<span class="pre">${fieldValue(l.formType, k, v)}</span>` : fieldValue(l.formType, k, v)]))}
</section>
<section class="group" aria-labelledby="ld-src"><h2 id="ld-src">Source and spam checks</h2>
${dl([['Page', l.source?.page], ['Referrer', l.source?.referer], ['Campaign (UTM)', Object.entries(l.source?.utm || {}).map(([k, v]) => `${k}=${v}`).join(', ')], ['Browser', l.source?.userAgent], ['Time on form', l.spam?.fillMs != null ? `${(l.spam.fillMs / 1000).toFixed(1)} s` : 'Not measured'], ['Bot check', `${l.spam?.verifier || '-'} (score ${l.spam?.score ?? '-'})`]])}
</section>
<section class="group" aria-labelledby="ld-status"><h2 id="ld-status">Status</h2>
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
<p>Leads are deleted automatically after the retention period set in Settings. A legal hold keeps this lead until the hold is removed.</p>
<div class="inline-actions">
<form method="post" action="/admin/leads/${encodeURIComponent(l.id)}/hold"><input type="hidden" name="_csrf" value="${csrf}"><input type="hidden" name="hold" value="${l.legalHold ? '0' : '1'}"><button class="btn btn--quiet btn--small" type="submit">${l.legalHold ? 'Remove legal hold' : 'Place legal hold'}</button></form>
<form method="post" action="/admin/leads/${encodeURIComponent(l.id)}/delete"><input type="hidden" name="_csrf" value="${csrf}"><button class="btn btn--quiet btn--small btn--danger" type="submit" data-confirm="Delete lead ${l.reference}?">Delete this lead</button></form>
</div></section>` : ''}` });
}

function settingsPage({ user, csrf, values, errors = {}, flash, outbox, mailer, lastRun, error }) {
  return page({ title: 'Settings', user, csrf, active: 'settings', body: html`
<h1>Settings</h1>
${notice('success', flash)}
${error ? notice('error', error) : ''}
${errorSummary(errors)}
<form method="post" action="/admin/settings" class="form form--narrow" novalidate>
  <input type="hidden" name="_csrf" value="${csrf}">
  <section class="group" aria-labelledby="s-alerts"><h2 id="s-alerts">Lead alerts</h2>
  <div class="field${errors.alert ? ' field--error' : ''}"><label for="f_alert">Shared inbox for lead alerts</label><p class="help" id="f_alert-help">One address. Each new lead (not those flagged for review) sends a short alert: reference, form, offer group and a link to this admin. Contact details and messages are never emailed. Leave empty to stop alerts.</p>${errors.alert ? html`<p class="field__error" id="f_alert-err">${errors.alert}</p>` : ''}
  <input id="f_alert" name="alert" type="email" value="${values.alert}" spellcheck="false" autocomplete="off"${raw(errors.alert ? ' aria-invalid="true" aria-describedby="f_alert-err f_alert-help"' : ' aria-describedby="f_alert-help"')}></div>
  <p class="help">Email sending: <strong>${mailer.configured ? `configured (${mailer.describe()})` : 'not configured'}</strong>. ${mailer.configured ? '' : 'Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and SMTP_FROM on the server. Until then alerts are kept in the outbox below as "not sent".'}</p>
  </section>
  <section class="group" aria-labelledby="s-retention"><h2 id="s-retention">Lead retention</h2>
  <div class="field${errors.retention ? ' field--error' : ''}"><label for="f_retention">Delete leads after (days)</label><p class="help" id="f_retention-help">Leads are deleted after this number of days (default ${DEFAULT_RETENTION_DAYS}). Checked when the server starts and daily. Leads on legal hold are kept. Archived lead files from the old jsonl store follow the same period.</p>${errors.retention ? html`<p class="field__error" id="f_retention-err">${errors.retention}</p>` : ''}
  <input id="f_retention" name="retention" type="text" inputmode="numeric" value="${values.retention}"${raw(errors.retention ? ' aria-invalid="true" aria-describedby="f_retention-err f_retention-help"' : ' aria-describedby="f_retention-help"')}></div>
  <p class="help">Last retention run: ${lastRun ? fmtTime(lastRun) : 'never'}.</p>
  </section>
  <button class="btn" type="submit">Save settings</button>
</form>
<section class="group" aria-labelledby="s-actions"><h2 id="s-actions">Checks</h2><div class="inline-actions">
  <form method="post" action="/admin/settings/test"><input type="hidden" name="_csrf" value="${csrf}"><button class="btn btn--quiet btn--small" type="submit">Send a test alert</button></form>
  <form method="post" action="/admin/settings/retention"><input type="hidden" name="_csrf" value="${csrf}"><button class="btn btn--quiet btn--small" type="submit" data-confirm="Delete leads older than the retention period now?">Run retention now</button></form>
</div></section>
<section class="group" aria-labelledby="s-outbox"><h2 id="s-outbox">Outbox (last 50 alerts)</h2>
<div class="table-wrap" tabindex="0" role="region" aria-label="Outbox (scrollable)"><table class="table">
<thead><tr><th scope="col">When</th><th scope="col">To</th><th scope="col">Subject</th><th scope="col">Result</th></tr></thead>
<tbody>${outbox.map((o) => html`<tr><td>${fmtTime(o.created_at)}</td><td>${o.to_addr || html`<span class="muted">-</span>`}</td><td>${o.subject}<details><summary>Message</summary><pre class="log">${o.body}</pre></details></td>
<td><span class="pill pill--out-${o.status}">${{ sent: 'Sent', failed: 'Failed', not_configured: 'Not sent: email not configured', no_recipient: 'Not sent: no alert address' }[o.status] || o.status}</span>${o.error && o.status === 'failed' ? html`<br><span class="muted">${o.error}</span>` : ''}</td></tr>`)}</tbody>
</table></div>${outbox.length ? '' : html`<p>No alerts yet.</p>`}</section>` });
}

// ---------------------------------------------------------------- routes
export function leadRoutes({ repo, backend, htmlRes, send, redirect, notFound, log }) {
  const FLASH = { status: 'Status changed.', notes: 'Notes saved.', hold: 'Legal hold updated.', deleted: 'Lead deleted.', settings: 'Settings saved.', test: 'Test alert processed. See the outbox below.' };
  const settingsValues = () => ({ alert: alertAddress(repo), retention: String(retentionDays(repo)) });
  const renderSettings = (res, status, user, csrf, extra = {}) => htmlRes(res, status, settingsPage({ user, csrf, values: settingsValues(), outbox: repo.outbox.list(50), mailer: backend.mailer, lastRun: Number(repo.settings.get('retention_last_run')) || null, ...extra }));

  return async function route(req, res, { path, method, url, body, user, csrf, auth }) {
    const isAdmin = user.role === 'admin';
    const flash = FLASH[url.searchParams.get('flash')] || '';

    if (path === '/admin/leads') {
      if (method !== 'GET' && method !== 'HEAD') return notFound(res, auth);
      const { f, query, qs } = leadFilters(url.searchParams);
      const total = repo.leads.count(query);
      const pages = Math.max(1, Math.ceil(total / 50));
      const pageNo = Math.min(pages, Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1));
      const rows = repo.leads.list(query, { limit: 50, offset: (pageNo - 1) * 50 });
      htmlRes(res, 200, leadsPage({ user, csrf, rows, total, filters: f, qs, pageNo, pages, counts: repo.leads.countByStatus(), flash }));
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
      const { query, qs } = leadFilters(url.searchParams);
      const rows = repo.leads.list(query, { limit: 50000, offset: 0 });
      repo.audit.add({ userId: user.id, action: 'leads.export', entityType: 'leads', entityId: qs || 'all', diff: { rows: rows.length } });
      send(res, 200, leadsCsv(rows), { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="leads-${new Date().toISOString().slice(0, 10)}.csv"`, 'X-Content-Type-Options': 'nosniff' });
      return true;
    }
    const m = /^\/admin\/leads\/([a-f0-9]{8,32})(?:\/(status|notes|hold|delete))?$/.exec(path);
    if (m) {
      const l = repo.leads.get(m[1]);
      if (!l) return notFound(res, auth);
      const back = `/admin/leads/${encodeURIComponent(l.id)}`;
      if (!m[2]) {
        if (method !== 'GET' && method !== 'HEAD') return notFound(res, auth);
        htmlRes(res, 200, leadPage({ user, csrf, l, flash }));
        return true;
      }
      if (method !== 'POST') return notFound(res, auth);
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
        repo.tx(() => { repo.leads.delete(l.id); repo.audit.add({ userId: user.id, action: 'lead.delete', entityType: 'lead', entityId: l.reference, diff: { form: l.formType, received: l.receivedAt } }); });
        redirect(res, '/admin/leads?flash=deleted'); return true;
      }
    }

    if (path === '/admin/settings' || path.startsWith('/admin/settings/')) {
      if (!isAdmin) return notFound(res, auth);
      if (path === '/admin/settings') {
        if (method === 'GET' || method === 'HEAD') { renderSettings(res, 200, user, csrf, { flash }); return true; }
        const alert = one(body.alert).trim().toLowerCase();
        const retentionRaw = one(body.retention).trim();
        const errors = {};
        if (alert && !validEmail(alert)) errors.alert = 'Enter a valid email address, for example leads@example.com, or leave it empty.';
        const days = Number(retentionRaw);
        if (!/^\d{1,4}$/.test(retentionRaw) || days < 1 || days > 3650) errors.retention = 'Enter a whole number of days from 1 to 3650.';
        if (Object.keys(errors).length) { htmlRes(res, 422, settingsPage({ user, csrf, values: { alert, retention: retentionRaw }, errors, outbox: repo.outbox.list(50), mailer: backend.mailer, lastRun: Number(repo.settings.get('retention_last_run')) || null })); return true; }
        const before = settingsValues();
        const diff = {};
        if (before.alert !== alert) diff.lead_alert_to = { from: before.alert || null, to: alert || null };
        if (before.retention !== String(days)) diff.lead_retention_days = { from: Number(before.retention), to: days };
        if (Object.keys(diff).length) repo.tx(() => { repo.settings.set('lead_alert_to', alert); repo.settings.set('lead_retention_days', String(days)); repo.audit.add({ userId: user.id, action: 'settings.update', entityType: 'settings', entityId: 'leads', diff }); });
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
        renderSettings(res, 200, user, csrf, { flash: `Retention ran: ${r.deleted} lead${r.deleted === 1 ? '' : 's'} older than ${r.days} days deleted.` });
        return true;
      }
    }
    return false;
  };
}
