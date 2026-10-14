// Admin (Admin role only): partners, partner resources (uploaded files or links),
// assignments and the partner access log. Files are stored outside the web root
// in DATA_DIR/uploads/partner/ under random names and are served only through
// /partner/r/<id> after an access check (server/partner.mjs).
import { renameSync, rmSync, mkdirSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { html, raw } from '../src/lib/html.mjs';
import { page, notice, errorSummary, fmtTime } from './admin-views.mjs';
import { one, many } from './admin-http.mjs';
import { hashPassword, generatePassword } from './auth.mjs';
import { detectType, PARTNER_TYPES, allowedList } from './file-types.mjs';
import { privateDir } from './db.mjs';
import { diffObjects } from './case-schema.mjs';
import { TYPE_LABELS, partnerBlocked } from './partner.mjs';

export const PARTNER_MAX_BYTES = 50 * 1024 * 1024;
const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,49}$/;
const fmtDate = (t) => (t ? new Date(Number(t)).toISOString().slice(0, 10) : '');
const fmtSize = (n) => (!n ? '' : n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const expiryFrom = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim()); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], 23, 59, 59, 999) : null; };

export function partnerState(p, t = Date.now()) {
  if (!p.active) return ['inactive', 'Inactive'];
  if (p.expires_at != null && p.expires_at <= t) return ['expired', 'Expired'];
  if (p.locked_until && p.locked_until > t) return ['locked', 'Locked'];
  return ['active', 'Active'];
}

const field = (id, label, control, { help, error, optional } = {}) => html`<div class="field${error ? ' field--error' : ''}"><label for="f_${id}">${label}${optional ? html` <span class="muted">(optional)</span>` : ''}</label>${help ? html`<p class="help" id="f_${id}-help">${help}</p>` : ''}${error ? html`<p class="field__error" id="f_${id}-err">${error}</p>` : ''}${control}</div>`;
const FILTER_FROM = 10;
const filterBox = (id, label, count) => (count > FILTER_FROM ? html`<div class="field filter-box" data-filter-box hidden><label for="${id}">${label}</label><input id="${id}" type="search" data-filter="${id}-list" aria-describedby="${id}-count" autocomplete="off"><p class="help" id="${id}-count" data-filter-count></p></div>` : '');
const aria = (id, error, help) => raw(error ? ` aria-invalid="true" aria-describedby="f_${id}-err${help ? ` f_${id}-help` : ''}"` : help ? ` aria-describedby="f_${id}-help"` : '');

// ---------------------------------------------------------------- views
function partnersPage({ user, csrf, rows, flash }) {
  return page({ title: 'Partners', user, csrf, active: 'partners', body: html`
<div class="head"><h1>Partners</h1><a class="btn" href="/admin/partners/new">New partner</a></div>
${notice('success', flash)}
<p class="lede">Partners sign in at <a href="/partner-access/">/partner-access/</a> and see only the resources assigned to them.</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="Partners (scrollable)"><table class="table">
<thead><tr><th scope="col">Partner</th><th scope="col">Username</th><th scope="col">Status</th><th scope="col">Access until</th><th scope="col">Resources</th><th scope="col">Last sign-in</th></tr></thead>
<tbody>${rows.map((p) => { const [k, l] = partnerState(p); return html`<tr><th scope="row"><a href="/admin/partners/${p.id}">${p.name}</a>${p.organisation ? html`<br><span class="muted">${p.organisation}</span>` : ''}</th>
<td class="mono">${p.username}</td><td><span class="pill pill--p-${k}">${l}</span></td><td>${fmtDate(p.expires_at) || html`<span class="muted">No expiry</span>`}</td><td>${p.resource_count}</td><td>${fmtTime(p.last_login_at)}</td></tr>`; })}</tbody>
</table></div>${rows.length ? '' : html`<p>No partners yet.</p>`}` });
}

function partnerForm({ user, csrf, p, isNew, errors = {}, resources = [], assigned = [], flash, password }) {
  const action = isNew ? '/admin/partners/new' : `/admin/partners/${p.id}`;
  const [stateKey, stateLabel] = isNew ? ['', ''] : partnerState(p);
  return page({ title: isNew ? 'New partner' : `Partner ${p.name}`, user, csrf, active: 'partners', body: html`
<p><a href="/admin/partners">← All partners</a></p>
<div class="head"><h1>${isNew ? 'New partner' : p.name}</h1>${isNew ? '' : html`<span class="pill pill--p-${stateKey}">${stateLabel}</span>`}</div>
${notice('success', flash)}
${password ? html`<div class="notice notice--warn" role="status" tabindex="-1" data-focus><p><strong>Password for ${p.username} (shown once)</strong></p><p class="secret mono">${password}</p><p>Copy it now and send it to the partner through a separate channel from the username. It is a one-time password: the partner chooses their own at first sign-in. It cannot be shown again; reset it to issue a new one.</p></div>` : ''}
${errorSummary(errors)}
<form method="post" action="${action}" class="form form--narrow" novalidate>
  <input type="hidden" name="_csrf" value="${csrf}">
  <section class="group" aria-labelledby="pf-details"><h2 id="pf-details">Details</h2>
  ${field('name', 'Contact name', html`<input id="f_name" name="name" value="${p.name || ''}" maxlength="120" required${aria('name', errors.name)}>`, { error: errors.name })}
  ${field('organisation', 'Organisation', html`<input id="f_organisation" name="organisation" value="${p.organisation || ''}" maxlength="160"${aria('organisation', errors.organisation)}>`, { error: errors.organisation, optional: true })}
  ${isNew ? field('username', 'Username', html`<input id="f_username" name="username" value="${p.username || ''}" maxlength="50" spellcheck="false" autocapitalize="none" class="mono" required${aria('username', errors.username, true)}>`, { error: errors.username, help: '3 to 50 characters: lower-case letters, numbers, dots, hyphens and underscores. Cannot be changed later.' }) : html`<p><strong>Username:</strong> <span class="mono">${p.username}</span></p>`}
  ${field('expires', 'Access until', html`<input id="f_expires" name="expires" type="date" value="${fmtDate(p.expires_at)}"${aria('expires', errors.expires, true)}>`, { error: errors.expires, help: 'Last day of access (UTC). Leave empty for no expiry.', optional: true })}
  ${isNew ? '' : html`<div class="field"><label class="check"><input type="checkbox" name="active" value="1"${p.active ? raw(' checked') : ''}> Active (can sign in)</label></div>`}
  </section>
  <section class="group" aria-labelledby="pf-res"><h2 id="pf-res">Resources this partner can see</h2>
  ${resources.length ? html`<fieldset class="field field--group"><legend class="visually-hidden">Assigned resources</legend>${filterBox('pf-filter', 'Filter resources', resources.length)}<div class="checks" id="pf-filter-list">${resources.map((r) => html`<label class="check"><input type="checkbox" name="resources" value="${r.id}"${assigned.includes(r.id) ? raw(' checked') : ''}> ${r.title} <span class="muted">(${TYPE_LABELS[r.type]}${r.visible ? '' : ', hidden'})</span></label>`)}</div></fieldset>` : html`<p>No resources yet. <a href="/admin/partner-resources/new">Add one</a>.</p>`}
  </section>
  <button class="btn" type="submit">${isNew ? 'Create partner and show password' : 'Save partner'}</button>
</form>
${isNew ? '' : html`<section class="group" aria-labelledby="pf-actions"><h2 id="pf-actions">Password and access</h2>
<p>Created ${fmtTime(p.created_at)} · last sign-in ${fmtTime(p.last_login_at)}${p.locked_until && p.locked_until > Date.now() ? html` · <strong>locked until ${fmtTime(p.locked_until)}</strong> (a password reset unlocks)` : ''}.</p>
<div class="inline-actions">
  <form method="post" action="/admin/partners/${p.id}/password"><input type="hidden" name="_csrf" value="${csrf}"><button class="btn btn--quiet btn--small" type="submit" data-confirm="Issue a new password for ${p.username}? The old one stops working.">Reset password</button></form>
  <a class="btn btn--quiet btn--small" href="/admin/partner-resources/new?partner=${p.id}">Add a resource for ${p.name}</a>
  <a class="btn btn--quiet btn--small" href="/admin/partner-access-log?partner=${p.id}">Access log</a>
  <form method="post" action="/admin/partners/${p.id}/delete"><input type="hidden" name="_csrf" value="${csrf}"><button class="btn btn--quiet btn--small btn--danger" type="submit" data-confirm="Delete partner ${p.username}? Their access log entries are kept without the name.">Delete partner</button></form>
</div></section>`}` });
}

function resourcesPage({ user, csrf, rows, flash }) {
  return page({ title: 'Partner resources', user, csrf, active: 'partner-resources', body: html`
<div class="head"><h1>Partner resources</h1><a class="btn" href="/admin/partner-resources/new">New resource</a></div>
${notice('success', flash)}
<div class="table-wrap" tabindex="0" role="region" aria-label="Partner resources (scrollable)"><table class="table">
<thead><tr><th scope="col">Order</th><th scope="col">Resource</th><th scope="col">Type</th><th scope="col">File or link</th><th scope="col">Visible</th><th scope="col">Partners</th></tr></thead>
<tbody>${rows.map((r) => html`<tr><td>${r.sort_order}</td><th scope="row"><a href="/admin/partner-resources/${r.id}">${r.title}</a></th><td>${TYPE_LABELS[r.type]}</td>
<td>${r.kind === 'file' ? html`${r.original_name} <span class="muted">(${fmtSize(r.size)})</span>` : html`<span class="mono">${r.url}</span>`}</td><td>${r.visible ? 'Yes' : html`<span class="pill pill--warn">Hidden</span>`}</td><td>${r.partner_count}</td></tr>`)}</tbody>
</table></div>${rows.length ? '' : html`<p>No resources yet.</p>`}` });
}

function resourceForm({ user, csrf, r, isNew, errors = {}, partners = [], assigned = [], flash }) {
  const action = isNew ? '/admin/partner-resources/new' : `/admin/partner-resources/${r.id}`;
  const kind = r.kind || 'file';
  return page({ title: isNew ? 'New partner resource' : `Resource ${r.title}`, user, csrf, active: 'partner-resources', body: html`
<p><a href="/admin/partner-resources">← All resources</a></p>
<h1>${isNew ? 'New partner resource' : r.title}</h1>
${notice('success', flash)}
${errorSummary(errors)}
<form method="post" action="${action}" class="form form--narrow" enctype="multipart/form-data" novalidate>
  <input type="hidden" name="_csrf" value="${csrf}">
  <section class="group" aria-labelledby="rf-details"><h2 id="rf-details">Details</h2>
  ${field('title', 'Title', html`<input id="f_title" name="title" value="${r.title || ''}" maxlength="140" required${aria('title', errors.title)}>`, { error: errors.title })}
  <div class="field${errors.type ? ' field--error' : ''}"><label for="f_type">Type</label>${errors.type ? html`<p class="field__error" id="f_type-err">${errors.type}</p>` : ''}<select id="f_type" name="type">${Object.entries(TYPE_LABELS).map(([v, l]) => html`<option value="${v}"${r.type === v ? raw(' selected') : ''}>${l}</option>`)}</select></div>
  ${field('description', 'Description', html`<textarea id="f_description" name="description" rows="3" maxlength="700" data-max="600"${aria('description', errors.description)}>${r.description || ''}</textarea><p class="counter" data-counter-for="f_description"></p>`, { error: errors.description, optional: true })}
  ${field('sort', 'Order', html`<input id="f_sort" name="sort" type="text" inputmode="numeric" value="${r.sort_order ?? 0}"${aria('sort', errors.sort, true)}>`, { error: errors.sort, help: 'Lower numbers are listed first.' })}
  <div class="field"><label class="check"><input type="checkbox" name="visible" value="1"${r.visible == null || r.visible ? raw(' checked') : ''}> Visible to assigned partners</label></div>
  </section>
  <section class="group" aria-labelledby="rf-src"><h2 id="rf-src">File or link</h2>
  ${isNew ? html`<fieldset class="field field--group${errors.kind ? ' field--error' : ''}" id="f_kind"><legend>Resource is</legend>${errors.kind ? html`<p class="field__error">${errors.kind}</p>` : ''}<div class="checks">
    <label class="check"><input type="radio" name="kind" value="file"${kind === 'file' ? raw(' checked') : ''}> An uploaded file</label>
    <label class="check"><input type="radio" name="kind" value="link"${kind === 'link' ? raw(' checked') : ''}> A link</label></div></fieldset>` : html`<p>This resource is ${kind === 'file' ? html`a file: <strong>${r.original_name}</strong> (${fmtSize(r.size)}, ${r.mime}). <span class="muted mono">SHA-256 ${String(r.sha256 || '').slice(0, 16)}…</span>` : 'a link.'}</p><input type="hidden" name="kind" value="${kind}">`}
  ${isNew || kind === 'file' ? field('file', isNew ? 'File' : 'Replace the file', html`<input id="f_file" name="file" type="file" accept="${allowedList(PARTNER_TYPES)}"${aria('file', errors.file, true)}>`, { error: errors.file, help: `${allowedList(PARTNER_TYPES)}. Up to ${PARTNER_MAX_BYTES / 1048576} MB. The file is checked and stored privately; partners download it after signing in.`, optional: !isNew }) : ''}
  ${isNew || kind === 'link' ? field('url', 'Link', html`<input id="f_url" name="url" type="url" value="${r.url || ''}" maxlength="2000" spellcheck="false"${aria('url', errors.url, true)}>`, { error: errors.url, help: 'Full address starting https:// (for example a demo or a shared folder). Opening it is logged.', optional: isNew }) : ''}
  </section>
  <section class="group" aria-labelledby="rf-partners"><h2 id="rf-partners">Partners who can see it</h2>
  ${partners.length ? html`<fieldset class="field field--group"><legend class="visually-hidden">Assigned partners</legend>${filterBox('rf-filter', 'Filter partners by name, organisation or username', partners.length)}<div class="checks" id="rf-filter-list">${partners.map((p) => html`<label class="check"><input type="checkbox" name="partners" value="${p.id}"${assigned.includes(p.id) ? raw(' checked') : ''}> ${p.name}${p.organisation ? `, ${p.organisation}` : ''} <span class="muted">(${p.username})</span></label>`)}</div></fieldset>` : html`<p>No partners yet. <a href="/admin/partners/new">Create one</a>.</p>`}
  </section>
  <button class="btn" type="submit">${isNew ? 'Add resource' : 'Save resource'}</button>
</form>
${isNew ? '' : html`<section class="group" aria-labelledby="rf-del"><h2 id="rf-del">Delete</h2><form method="post" action="/admin/partner-resources/${r.id}/delete"><input type="hidden" name="_csrf" value="${csrf}"><button class="btn btn--quiet btn--small btn--danger" type="submit" data-confirm="Delete ${r.title}${kind === 'file' ? ' and its file' : ''}?">Delete resource</button></form></section>`}` });
}

function accessLogPage({ user, csrf, rows, partner, pageNo, hasMore }) {
  const qs = partner ? `partner=${partner.id}&` : '';
  return page({ title: 'Partner access log', user, csrf, active: 'partner-log', body: html`
<h1>Partner access log${partner ? html`: ${partner.name}` : ''}</h1>
${partner ? html`<p><a href="/admin/partner-access-log">Show all partners</a></p>` : ''}
<div class="table-wrap" tabindex="0" role="region" aria-label="Access log (scrollable)"><table class="table">
<thead><tr><th scope="col">When</th><th scope="col">Partner</th><th scope="col">Action</th><th scope="col">Resource</th><th scope="col">IP</th></tr></thead>
<tbody>${rows.map((r) => html`<tr><td>${fmtTime(r.at)}</td><td>${r.partner_name ? html`<a href="/admin/partners/${r.partner_id}">${r.partner_name}</a> <span class="muted mono">${r.partner_username}</span>` : html`<span class="muted">-</span>`}</td><td class="mono">${r.action}</td><td>${r.resource_title || ''}</td><td class="mono">${r.ip || ''}</td></tr>`)}</tbody>
</table></div>${rows.length ? '' : html`<p>No activity yet.</p>`}
<nav class="pager" aria-label="Pages">${pageNo > 1 ? html`<a href="/admin/partner-access-log?${qs}page=${pageNo - 1}">Newer</a>` : ''} <span>Page ${pageNo}</span> ${hasMore ? html`<a href="/admin/partner-access-log?${qs}page=${pageNo + 1}">Older</a>` : ''}</nav>` });
}

// ---------------------------------------------------------------- routes
export function partnerAdminRoutes({ repo, backend, htmlRes, redirect, notFound }) {
  const filesDir = join(backend.uploadsDir, 'partner');
  const FLASH = { created: 'Partner created.', saved: 'Partner saved.', deleted: 'Deleted.', rsaved: 'Resource saved.', rcreated: 'Resource added.' };
  const ids = (v) => many(v).map((x) => parseInt(x, 10)).filter((x) => Number.isInteger(x) && x > 0);

  // Validate an uploaded file and move it into private storage. Returns { fields } or { error }.
  function storeUpload(file) {
    const t = detectType(file.path, file.filename, PARTNER_TYPES);
    if (!t) return { error: `This file type is not allowed or its contents do not match its extension. Allowed: ${allowedList(PARTNER_TYPES)}.` };
    privateDir(filesDir);
    const name = `${randomBytes(16).toString('hex')}.${t.ext}`;
    try { renameSync(file.path, join(filesDir, name)); } catch { copyFileSync(file.path, join(filesDir, name)); rmSync(file.path, { force: true }); }
    const original = file.filename.replace(/\.[^.]*$/, '') + `.${t.ext}`;
    return { fields: { file_path: name, original_name: original.slice(-200), mime: t.mime, size: file.size, sha256: file.sha256 } };
  }
  const removeFile = (name) => { if (name && /^[a-f0-9]{32}\.[a-z0-9]{2,5}$/.test(name)) rmSync(join(filesDir, name), { force: true }); };

  function parseResource(body, existing, isNew) {
    const errors = {};
    const out = {
      title: one(body.title).replace(/\s+/g, ' ').trim(),
      type: one(body.type),
      description: one(body.description).replace(/\r\n?/g, '\n').trim(),
      sort_order: one(body.sort).trim() === '' ? 0 : Number(one(body.sort).trim()),
      visible: one(body.visible) === '1' ? 1 : 0,
    };
    const kind = isNew ? one(body.kind) : existing.kind;
    if (!out.title) errors.title = 'Enter a title.'; else if (out.title.length > 140) errors.title = 'Title must be 140 characters or fewer.';
    if (!TYPE_LABELS[out.type]) errors.type = 'Choose a type.';
    if (out.description.length > 600) errors.description = `Description must be 600 characters or fewer (now ${out.description.length}).`;
    if (!Number.isInteger(out.sort_order) || out.sort_order < 0 || out.sort_order > 9999) errors.sort = 'Order must be a whole number from 0 to 9999.';
    if (kind !== 'file' && kind !== 'link') errors.kind = 'Choose a file or a link.';
    out.kind = kind;
    if (kind === 'link') {
      const url = one(body.url).trim();
      let u = null; try { u = new URL(url); } catch { /* invalid */ }
      if (!u || u.protocol !== 'https:' || u.username || u.password || url.length > 2000) errors.url = 'Enter a full link starting https://';   // https only (SR-08)
      else out.url = u.href;
    }
    return { out, errors };
  }

  return async function route(req, res, { path, method, url, body, user, csrf, auth }) {
    if (!/^\/admin\/(partners|partner-resources|partner-access-log)(\/|$)/.test(path)) return false;
    if (user.role !== 'admin') return notFound(res, auth);
    const flash = FLASH[url.searchParams.get('flash')] || '';
    const files = body?.__files || [];

    // ---------- partners
    if (path === '/admin/partners') { htmlRes(res, 200, partnersPage({ user, csrf, rows: repo.partners.list(), flash })); return true; }
    if (path === '/admin/partners/new') {
      const resources = repo.partnerResources.list();
      if (method !== 'POST') { htmlRes(res, 200, partnerForm({ user, csrf, p: {}, isNew: true, resources })); return true; }
      const p = { name: one(body.name).replace(/\s+/g, ' ').trim(), organisation: one(body.organisation).replace(/\s+/g, ' ').trim(), username: one(body.username).trim().toLowerCase(), expires_at: expiryFrom(body.expires) };
      const assigned = ids(body.resources).filter((id) => resources.some((r) => r.id === id));
      const errors = {};
      if (!p.name) errors.name = 'Enter the contact name.'; else if (p.name.length > 120) errors.name = 'Name must be 120 characters or fewer.';
      if (p.organisation.length > 160) errors.organisation = 'Organisation must be 160 characters or fewer.';
      if (!USERNAME_RE.test(p.username)) errors.username = 'Username must be 3 to 50 characters: lower-case letters, numbers, dots, hyphens or underscores, starting with a letter or number.';
      else if (repo.partners.byUsername(p.username)) errors.username = `Username "${p.username}" is already taken.`;
      if (one(body.expires).trim() && p.expires_at == null) errors.expires = 'Enter a valid date.';
      else if (p.expires_at != null && p.expires_at < Date.now()) errors.expires = 'The access date is in the past.';
      if (Object.keys(errors).length) { htmlRes(res, 422, partnerForm({ user, csrf, p, isNew: true, errors, resources, assigned })); return true; }
      const password = generatePassword();
      const id = repo.partners.create({ name: p.name, organisation: p.organisation, username: p.username, passwordHash: await hashPassword(password), expiresAt: p.expires_at, createdBy: user.id, mustChangePassword: true });   // the partner chooses their own at first sign-in
      repo.partnerAccess.setForPartner(id, assigned);
      repo.audit.add({ userId: user.id, action: 'partner.create', entityType: 'partner', entityId: p.username, diff: { name: p.name, organisation: p.organisation, expires: fmtDate(p.expires_at) || null, resources: assigned } });
      // The password is rendered once in this response (no-store) and never stored in plain text.
      htmlRes(res, 201, partnerForm({ user, csrf, p: repo.partners.byId(id), resources, assigned, password, flash: 'Partner created.' }));
      return true;
    }
    const pm = /^\/admin\/partners\/(\d{1,10})(?:\/(password|delete))?$/.exec(path);
    if (pm) {
      const p = repo.partners.byId(pm[1]);
      if (!p) return notFound(res, auth);
      const resources = repo.partnerResources.list();
      const assignedNow = repo.partnerAccess.resourcesOf(p.id);
      if (!pm[2]) {
        if (method !== 'POST') { htmlRes(res, 200, partnerForm({ user, csrf, p, resources, assigned: assignedNow, flash })); return true; }
        const next = { name: one(body.name).replace(/\s+/g, ' ').trim(), organisation: one(body.organisation).replace(/\s+/g, ' ').trim(), active: one(body.active) === '1' ? 1 : 0, expires_at: expiryFrom(body.expires) };
        const assigned = ids(body.resources).filter((id) => resources.some((r) => r.id === id));
        const errors = {};
        if (!next.name) errors.name = 'Enter the contact name.'; else if (next.name.length > 120) errors.name = 'Name must be 120 characters or fewer.';
        if (next.organisation.length > 160) errors.organisation = 'Organisation must be 160 characters or fewer.';
        if (one(body.expires).trim() && next.expires_at == null) errors.expires = 'Enter a valid date.';
        if (Object.keys(errors).length) { htmlRes(res, 422, partnerForm({ user, csrf, p: { ...p, ...next }, resources, assigned, errors })); return true; }
        const diff = diffObjects({ name: p.name, organisation: p.organisation, active: !!p.active, expires: fmtDate(p.expires_at) || null }, { name: next.name, organisation: next.organisation, active: !!next.active, expires: fmtDate(next.expires_at) || null });
        repo.tx(() => {
          repo.partners.update(p.id, { name: next.name, organisation: next.organisation, active: next.active, expiresAt: next.expires_at });
          const change = repo.partnerAccess.setForPartner(p.id, assigned);
          if (change.added.length || change.removed.length) diff.resources = { added: change.added, removed: change.removed };
          if (partnerBlocked({ ...p, ...next }, Date.now())) repo.partnerSessions.deleteForUser(p.id);
          if (Object.keys(diff).length) repo.audit.add({ userId: user.id, action: 'partner.update', entityType: 'partner', entityId: p.username, diff });
        });
        redirect(res, `/admin/partners/${p.id}?flash=saved`); return true;
      }
      if (method !== 'POST') return notFound(res, auth);
      if (pm[2] === 'password') {
        const password = generatePassword();
        repo.partners.setPassword(p.id, await hashPassword(password), true);   // one-time: changed at the next sign-in
        repo.partnerSessions.deleteForUser(p.id);
        repo.audit.add({ userId: user.id, action: 'partner.password_reset', entityType: 'partner', entityId: p.username });
        htmlRes(res, 200, partnerForm({ user, csrf, p: repo.partners.byId(p.id), resources, assigned: assignedNow, password, flash: 'New password issued. Existing sessions were signed out.' }));
        return true;
      }
      if (pm[2] === 'delete') {
        repo.tx(() => { repo.partners.delete(p.id); repo.audit.add({ userId: user.id, action: 'partner.delete', entityType: 'partner', entityId: p.username, diff: { name: p.name, organisation: p.organisation } }); });
        redirect(res, '/admin/partners?flash=deleted'); return true;
      }
    }

    // ---------- resources
    if (path === '/admin/partner-resources') { htmlRes(res, 200, resourcesPage({ user, csrf, rows: repo.partnerResources.list(), flash })); return true; }
    if (path === '/admin/partner-resources/new') {
      const partners = repo.partners.list();
      if (method !== 'POST') {
        // Arriving from a partner's page ticks that partner (audit 06 P2-10).
        const from = Number(url.searchParams.get('partner'));
        htmlRes(res, 200, resourceForm({ user, csrf, r: {}, isNew: true, partners, assigned: partners.some((p) => p.id === from) ? [from] : [] })); return true;
      }
      const { out, errors } = parseResource(body, null, true);
      const assigned = ids(body.partners).filter((id) => partners.some((p) => p.id === id));
      const file = files.find((f) => f.field === 'file');
      if (out.kind === 'file' && !file && !errors.kind) errors.file = 'Choose a file to upload.';
      if (Object.keys(errors).length) { htmlRes(res, 422, resourceForm({ user, csrf, r: { ...out, url: one(body.url) }, isNew: true, errors, partners, assigned })); return true; }
      if (out.kind === 'file') {
        const stored = storeUpload(file);
        if (stored.error) { htmlRes(res, 422, resourceForm({ user, csrf, r: out, isNew: true, errors: { file: stored.error }, partners, assigned })); return true; }
        Object.assign(out, stored.fields);
      }
      const id = repo.partnerResources.create(out, user.id);
      repo.partnerAccess.setForResource(id, assigned);
      repo.audit.add({ userId: user.id, action: 'partner_resource.create', entityType: 'partner_resource', entityId: id, diff: { title: out.title, type: out.type, kind: out.kind, url: out.url, file: out.original_name, size: out.size, sha256: out.sha256, partners: assigned } });
      redirect(res, `/admin/partner-resources/${id}?flash=rcreated`); return true;
    }
    const rm = /^\/admin\/partner-resources\/(\d{1,10})(\/delete)?$/.exec(path);
    if (rm) {
      const r = repo.partnerResources.get(rm[1]);
      if (!r) return notFound(res, auth);
      const partners = repo.partners.list();
      if (rm[2]) {
        if (method !== 'POST') return notFound(res, auth);
        repo.tx(() => { repo.partnerResources.delete(r.id); repo.audit.add({ userId: user.id, action: 'partner_resource.delete', entityType: 'partner_resource', entityId: r.id, diff: { title: r.title, file: r.original_name, url: r.url } }); });
        removeFile(r.file_path);
        redirect(res, '/admin/partner-resources?flash=deleted'); return true;
      }
      if (method !== 'POST') { htmlRes(res, 200, resourceForm({ user, csrf, r, partners, assigned: repo.partnerAccess.partnersOf(r.id), flash })); return true; }
      const { out, errors } = parseResource(body, r, false);
      const assigned = ids(body.partners).filter((id) => partners.some((p) => p.id === id));
      const file = files.find((f) => f.field === 'file');
      if (Object.keys(errors).length) { htmlRes(res, 422, resourceForm({ user, csrf, r: { ...r, ...out }, errors, partners, assigned })); return true; }
      let oldFile = null;
      if (r.kind === 'file' && file) {
        const stored = storeUpload(file);
        if (stored.error) { htmlRes(res, 422, resourceForm({ user, csrf, r: { ...r, ...out }, errors: { file: stored.error }, partners, assigned })); return true; }
        Object.assign(out, stored.fields); oldFile = r.file_path;
      }
      delete out.kind;
      const before = { title: r.title, type: r.type, description: r.description, sort_order: r.sort_order, visible: r.visible, url: r.url, file: r.original_name, sha256: r.sha256 };
      repo.tx(() => {
        repo.partnerResources.update(r.id, out);
        const change = repo.partnerAccess.setForResource(r.id, assigned);
        const diff = diffObjects(before, { ...before, ...out, file: out.original_name || r.original_name, sha256: out.sha256 || r.sha256 });
        delete diff.original_name; delete diff.file_path; delete diff.mime; delete diff.size;
        if (change.added.length || change.removed.length) diff.partners = { added: change.added, removed: change.removed };
        if (Object.keys(diff).length) repo.audit.add({ userId: user.id, action: 'partner_resource.update', entityType: 'partner_resource', entityId: r.id, diff });
      });
      removeFile(oldFile);
      redirect(res, `/admin/partner-resources/${r.id}?flash=rsaved`); return true;
    }

    // ---------- access log
    if (path === '/admin/partner-access-log') {
      const partner = url.searchParams.get('partner') ? repo.partners.byId(url.searchParams.get('partner')) : null;
      const pageNo = Math.max(1, Math.min(10000, parseInt(url.searchParams.get('page') || '1', 10) || 1));
      const rows = repo.accessLog.list({ limit: 101, offset: (pageNo - 1) * 100, partnerId: partner?.id || null });
      htmlRes(res, 200, accessLogPage({ user, csrf, rows: rows.slice(0, 100), partner, pageNo, hasMore: rows.length > 100 }));
      return true;
    }
    return notFound(res, auth);
  };
}
