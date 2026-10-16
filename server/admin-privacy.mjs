// Admin: data subject requests (/admin/leads/requests), Admin only (privacy audit 05 P1-3).
//
//   GET  /admin/leads/requests                 register (date received, type, due, completed, by whom) + new request form
//   POST /admin/leads/requests/new             log a request (email, type, date received, notes)
//   GET  /admin/leads/requests/:id             what is held about the address (leads, consent ledger, alert
//                                              outbox, partner account and access log; events cannot be linked)
//   GET  /admin/leads/requests/:id/export.json download everything as JSON (audit-logged)
//   POST /admin/leads/requests/:id/erase       confirm step; with confirm=<reference> erases everything (hard
//                                              delete), keeps a hashed tombstone, audit-logs with the reference,
//                                              and closes the request
//   POST /admin/leads/requests/:id/complete    close a request (completed or rejected)
// A request keeps the email address only while it is open; closing it clears the address (the hash stays).
import { html } from '../src/lib/html.mjs';
import { page, notice, errorSummary, fmtTime } from './admin-views.mjs';
import { one } from './admin-http.mjs';
import { validEmail } from './mailer.mjs';
import { privacySecret, emailHash, normEmail, findSubject, subjectCounts, subjectExport, eraseSubject, dsarReference, DSAR_DUE_DAYS, DAY_MS } from './privacy.mjs';

const TYPE_LABELS = { access: 'Access / copy of data', erasure: 'Erasure', rectification: 'Correction', objection: 'Objection / withdraw consent', other: 'Other' };
const STATUS_LABELS = { open: 'Open', completed: 'Completed', rejected: 'Closed without action' };
const today = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
const dayStart = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); if (!m) return null; const t = Date.UTC(+m[1], +m[2] - 1, +m[3]); return Number.isFinite(t) ? t : null; };
const fmtDate = (t) => (t ? new Date(Number(t)).toISOString().slice(0, 10) : '-');

// Due-date indicator: days left on an open request (30 days from receipt).
export function dueState(r, now = Date.now()) {
  if (r.status !== 'open') return { kind: 'done', text: `Closed ${fmtDate(r.completed_at)}` };
  const days = Math.ceil((r.due_at - now) / DAY_MS);
  if (days < 0) return { kind: 'overdue', text: `Overdue by ${-days} day${days === -1 ? '' : 's'}` };
  if (days <= 7) return { kind: 'soon', text: `Due in ${days} day${days === 1 ? '' : 's'}` };
  return { kind: 'ok', text: `Due in ${days} days` };
}
const duePill = (r, now) => { const d = dueState(r, now); const cls = { overdue: 'pill--failed', soon: 'pill--warn', ok: 'pill--lead-new', done: 'pill--superseded' }[d.kind]; return html`<span class="pill ${cls}">${d.text}</span>`; };
const by = (name, email) => name || email || '-';

function registerPage({ user, csrf, rows, values = {}, errors = {}, flash, now }) {
  return page({ title: 'Data requests', user, csrf, active: 'leads', body: html`
<p><a href="/admin/leads">← Leads</a></p>
<h1>Data requests</h1>
${notice('success', flash)}
${errorSummary(errors)}
<p class="help">Requests from people about their own data (access, erasure, correction, objection). Answer within ${DSAR_DUE_DAYS} days of receipt. Requests arrive through the contact form or by email; log each one here on the day it arrives.</p>
<section class="group" aria-labelledby="dr-reg"><h2 id="dr-reg">Register</h2>
<div class="table-wrap" tabindex="0" role="region" aria-label="Data requests register (scrollable)"><table class="table">
<thead><tr><th scope="col">Reference</th><th scope="col">Received</th><th scope="col">Type</th><th scope="col">Due</th><th scope="col">Status</th><th scope="col">Completed</th><th scope="col">Logged by</th><th scope="col">Completed by</th></tr></thead>
<tbody>${rows.map((r) => html`<tr><th scope="row"><a class="mono" href="/admin/leads/requests/${r.id}">${r.reference}</a></th><td>${fmtDate(r.received_at)}</td><td>${TYPE_LABELS[r.type] || r.type}</td><td>${fmtDate(r.due_at)} ${duePill(r, now)}</td><td>${STATUS_LABELS[r.status]}</td><td>${fmtDate(r.completed_at)}</td><td>${by(r.created_by_name, r.created_by_email)}</td><td>${r.completed_at ? by(r.completed_by_name, r.completed_by_email) : '-'}</td></tr>`)}</tbody>
</table></div>${rows.length ? '' : html`<p>No requests logged yet.</p>`}</section>
<section class="group" aria-labelledby="dr-new"><h2 id="dr-new">Log a new request</h2>
<form method="post" action="/admin/leads/requests/new" class="form form--narrow" novalidate>
  <input type="hidden" name="_csrf" value="${csrf}">
  <div class="field${errors.email ? ' field--error' : ''}"><label for="f_email">Email address of the person</label>${errors.email ? html`<p class="field__error" id="f_email-err">${errors.email}</p>` : ''}<input id="f_email" name="email" type="email" spellcheck="false" autocomplete="off" value="${values.email || ''}"></div>
  <div class="field${errors.type ? ' field--error' : ''}"><label for="f_type">Type of request</label>${errors.type ? html`<p class="field__error" id="f_type-err">${errors.type}</p>` : ''}<select id="f_type" name="type">${Object.entries(TYPE_LABELS).map(([k, l]) => html`<option value="${k}"${(values.type || 'access') === k ? ' selected' : ''}>${l}</option>`)}</select></div>
  <div class="field${errors.received ? ' field--error' : ''}"><label for="f_received">Date received</label>${errors.received ? html`<p class="field__error" id="f_received-err">${errors.received}</p>` : ''}<input id="f_received" name="received" type="date" value="${values.received || today(now)}" max="${today(now)}"></div>
  <div class="field${errors.notes ? ' field--error' : ''}"><label for="f_notes">Notes <span class="muted">(how it arrived, identity check; no health data)</span></label>${errors.notes ? html`<p class="field__error" id="f_notes-err">${errors.notes}</p>` : ''}<textarea id="f_notes" name="notes" rows="3" maxlength="2000">${values.notes || ''}</textarea></div>
  <button class="btn" type="submit">Log request and find data</button>
</form></section>` });
}

function requestPage({ user, csrf, r, found, flash, error, confirm = false, now }) {
  const c = found ? subjectCounts(found) : null;
  const open = r.status === 'open';
  const base = `/admin/leads/requests/${r.id}`;
  return page({ title: `Data request ${r.reference}`, user, csrf, active: 'leads', body: html`
<p><a href="/admin/leads/requests">← Data requests</a></p>
<div class="head"><h1 class="mono">${r.reference}</h1>${duePill(r, now)}</div>
${notice('success', flash)}
${error ? notice('error', error) : ''}
<dl class="dl"><dt>Type</dt><dd>${TYPE_LABELS[r.type]}</dd><dt>Received</dt><dd>${fmtDate(r.received_at)}</dd><dt>Due</dt><dd>${fmtDate(r.due_at)}</dd><dt>Status</dt><dd>${STATUS_LABELS[r.status]}</dd>
<dt>Email</dt><dd>${r.email || html`<span class="muted">Cleared when the request was closed</span>`}</dd><dt>Logged by</dt><dd>${by(r.created_by_name, r.created_by_email)} · ${fmtTime(r.created_at)}</dd>
${r.completed_at ? html`<dt>Closed by</dt><dd>${by(r.completed_by_name, r.completed_by_email)} · ${fmtTime(r.completed_at)}</dd>` : ''}${r.notes ? html`<dt>Notes</dt><dd><span class="pre">${r.notes}</span></dd>` : ''}
${r.result ? html`<dt>Outcome</dt><dd><span class="pre">${Object.entries(r.result).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') || '-' : v}`).join('\n')}</span></dd>` : ''}</dl>
${found ? html`<section class="group" aria-labelledby="dr-found"><h2 id="dr-found">Data held about this address</h2>
<table class="table"><caption class="muted">Exact, case-insensitive match on the email address</caption><thead><tr><th scope="col">Store</th><th scope="col">Records</th></tr></thead><tbody>
<tr><th scope="row">Leads</th><td>${c.leads}${c.onHold ? ` (${c.onHold} on legal hold, kept on erasure)` : ''}</td></tr>
<tr><th scope="row">Consent ledger</th><td>${c.consent}</td></tr>
<tr><th scope="row">Alert outbox</th><td>${c.outbox}</td></tr>
<tr><th scope="row">Partner portal account</th><td>${c.partner ? 'Yes' : 'No'}</td></tr>
<tr><th scope="row">Partner access log</th><td>${c.accessLog}</td></tr>
<tr><th scope="row">Legacy import archive</th><td>${c.archived}</td></tr>
<tr><th scope="row">Analytics events</th><td>None linkable (no name, email, IP or ID is stored)</td></tr>
<tr><th scope="row">Erased before</th><td>${found.tombstoned ? 'Yes (tombstone present)' : 'No'}</td></tr>
</tbody></table>
${found.leads.length ? html`<ul>${found.leads.map((l) => html`<li><a class="mono" href="/admin/leads/${encodeURIComponent(l.id)}">${l.reference}</a> · ${fmtDate(l.createdAt)} · ${l.formType}${l.sensitive ? ' · message hidden (possible adverse event)' : ''}${l.legalHold ? ' · legal hold' : ''}</li>`)}</ul>` : ''}
</section>
<section class="group" aria-labelledby="dr-act"><h2 id="dr-act">Actions</h2>
<div class="inline-actions"><a class="btn btn--quiet" href="${base}/export.json">Export JSON (download)</a></div>
${confirm ? html`<div class="notice notice--warn" role="alert"><p><strong>Erase everything about ${r.email}?</strong> This permanently deletes ${c.leads - c.onHold} lead(s), ${c.consent} consent record(s), ${c.outbox} outbox row(s)${c.archived ? `, ${c.archived} line(s) in the legacy import archive` : ''}${c.partner ? `, the partner account and ${c.accessLog} access log row(s)` : ''}. It cannot be undone. A keyed hash of the address is kept so the person is not imported again. Export the data first if the person asked for a copy.</p>
<form method="post" action="${base}/erase" class="inline-actions"><input type="hidden" name="_csrf" value="${csrf}"><input type="hidden" name="confirm" value="${r.reference}"><button class="btn btn--danger" type="submit">Yes, erase permanently</button> <a href="${base}">Cancel</a></form></div>`
    : html`<form method="post" action="${base}/erase" class="inline-actions"><input type="hidden" name="_csrf" value="${csrf}"><button class="btn btn--quiet btn--danger" type="submit">Erase all…</button></form>`}
</section>` : ''}
${open ? html`<section class="group" aria-labelledby="dr-close"><h2 id="dr-close">Close the request</h2>
<p class="help">Close it once you have answered the person. The email address is then cleared from the register.</p>
<div class="inline-actions"><form method="post" action="${base}/complete"><input type="hidden" name="_csrf" value="${csrf}"><input type="hidden" name="status" value="completed"><button class="btn btn--quiet btn--small" type="submit">Mark as completed</button></form>
<form method="post" action="${base}/complete"><input type="hidden" name="_csrf" value="${csrf}"><input type="hidden" name="status" value="rejected"><button class="btn btn--quiet btn--small" type="submit" data-confirm="Close this request without action?">Close without action</button></form></div></section>` : ''}` });
}

export function privacyRoutes({ repo, backend, htmlRes, send, redirect, notFound }) {
  const dataDir = backend?.dataDir || null;   // legacy import archive (backups/*.jsonl.bak)
  const FLASH = { created: 'Request logged. The due date is 30 days from receipt.', completed: 'Request closed. The email address was cleared from the register.', erased: 'Everything about this address was erased and the request closed.' };
  return async function route(req, res, { path, method, url, body, user, csrf, auth }) {
    if (user.role !== 'admin') return notFound(res, auth);
    const now = Date.now();
    const secret = privacySecret(repo);
    const flash = FLASH[url.searchParams.get('flash')] || '';
    if (path === '/admin/leads/requests') {
      if (method !== 'GET' && method !== 'HEAD') return notFound(res, auth);
      htmlRes(res, 200, registerPage({ user, csrf, rows: repo.dsar.list(), flash, now }));
      return true;
    }
    if (path === '/admin/leads/requests/new') {
      if (method !== 'POST') return notFound(res, auth);
      const values = { email: normEmail(one(body.email)).slice(0, 254), type: one(body.type), received: one(body.received).trim(), notes: one(body.notes).replace(/\r\n?/g, '\n').trim() };
      const errors = {};
      if (!validEmail(values.email)) errors.email = 'Enter the email address the person used, for example name@example.com.';
      if (!TYPE_LABELS[values.type]) errors.type = 'Choose the type of request.';
      const rec = dayStart(values.received);
      if (rec == null || rec > now) errors.received = 'Enter the date the request arrived (today or earlier).';
      if (values.notes.length > 2000) errors.notes = 'Notes must be 2000 characters or fewer.';
      if (Object.keys(errors).length) { htmlRes(res, 422, registerPage({ user, csrf, rows: repo.dsar.list(), values, errors, now })); return true; }
      const reference = dsarReference(now);
      const id = repo.tx(() => {
        const id = repo.dsar.create({ reference, type: values.type, email: values.email, emailHash: emailHash(secret, values.email), receivedAt: rec, dueAt: rec + DSAR_DUE_DAYS * DAY_MS, notes: values.notes, createdBy: user.id });
        repo.audit.add({ userId: user.id, action: 'dsar.create', entityType: 'dsar', entityId: reference, diff: { type: values.type, received: values.received } });
        return id;
      });
      redirect(res, `/admin/leads/requests/${id}?flash=created`); return true;
    }
    const m = /^\/admin\/leads\/requests\/(\d{1,10})(?:\/(export\.json|erase|complete))?$/.exec(path);
    if (!m) return notFound(res, auth);
    const r = repo.dsar.get(m[1]);
    if (!r) return notFound(res, auth);
    const base = `/admin/leads/requests/${r.id}`;
    const found = r.email ? findSubject(repo, secret, r.email, { dataDir }) : null;
    if (!m[2]) {
      if (method !== 'GET' && method !== 'HEAD') return notFound(res, auth);
      htmlRes(res, 200, requestPage({ user, csrf, r, found, flash, now }));
      return true;
    }
    if (m[2] === 'export.json') {
      if (method !== 'GET') return notFound(res, auth);
      if (!found) { redirect(res, base); return true; }
      const data = subjectExport(found, r, { generatedBy: user.email, now });
      repo.audit.add({ userId: user.id, action: 'dsar.export', entityType: 'dsar', entityId: r.reference, diff: subjectCounts(found) });
      send(res, 200, JSON.stringify(data, null, 2), { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': `attachment; filename="${r.reference}.json"`, 'X-Content-Type-Options': 'nosniff' });
      return true;
    }
    if (method !== 'POST') return notFound(res, auth);
    if (m[2] === 'erase') {
      if (!found || r.status !== 'open') { htmlRes(res, 409, requestPage({ user, csrf, r, found, error: 'This request is closed; log a new request to erase data.', now })); return true; }
      if (one(body.confirm) !== r.reference) { htmlRes(res, 200, requestPage({ user, csrf, r, found, confirm: true, now })); return true; }
      const result = eraseSubject(repo, secret, found, { requestRef: r.reference, userId: user.id, dataDir });
      repo.tx(() => { repo.dsar.setResult(r.id, { erased: 'yes', ...result }); repo.dsar.complete(r.id, user.id, 'completed'); repo.audit.add({ userId: user.id, action: 'dsar.complete', entityType: 'dsar', entityId: r.reference, diff: { status: 'completed' } }); });
      redirect(res, `${base}?flash=erased`); return true;
    }
    if (m[2] === 'complete') {
      const status = one(body.status) === 'rejected' ? 'rejected' : 'completed';
      if (r.status === 'open') repo.tx(() => { repo.dsar.complete(r.id, user.id, status); repo.audit.add({ userId: user.id, action: 'dsar.complete', entityType: 'dsar', entityId: r.reference, diff: { status } }); });
      redirect(res, `${base}?flash=completed`); return true;
    }
    return notFound(res, auth);
  };
}

