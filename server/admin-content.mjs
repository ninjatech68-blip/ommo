// Admin: content editor (/admin/content). Field-schema forms (server/content-schema.mjs)
// for the text, figures and image references inside existing content documents.
// Saves are drafts; preview and publish use the wave-1 pipeline (/admin/publish).
import { html, raw } from '../src/lib/html.mjs';
import { page, notice, errorSummary } from './admin-views.mjs';
import { CONTENT_DOCS, IMAGE_OPTIONS, FIGURE_MAX, pageFields, pagesOf, applyContentForm, siteConsentProblems, sameStructure, listPaths, getPath, fieldId } from './content-schema.mjs';

const EXTRA_ROWS = 2;

function control(f, value, errors, role) {
  const err = errors[f.id];
  const helpId = f.help || f.patternHelp ? `f_${f.id}-help` : '';
  const describedBy = [helpId, err ? `f_${f.id}-err` : ''].filter(Boolean).join(' ');
  const a = raw(`${describedBy ? ` aria-describedby="${describedBy}"` : ''}${err ? ' aria-invalid="true"' : ''}`);
  const max = f.type === 'figure' ? (f.max || FIGURE_MAX) : f.max;
  const counter = max ? raw(` maxlength="${max + 200}" data-max="${max}"`) : '';
  const head = html`<label for="f_${f.id}">${f.label}</label>${f.help || f.patternHelp ? html`<p class="help" id="${helpId}">${[f.help, f.patternHelp].filter(Boolean).join(' ')}</p>` : ''}${err ? html`<p class="field__error" id="f_${f.id}-err">${err}</p>` : ''}`;
  if (f.adminOnly && role !== 'admin') return html`<div class="field"><p class="field__label">${f.label} <span class="pill">Admin only</span></p><p class="readonly">${value}</p></div>`;
  let input;
  if (f.type === 'image') input = html`<select id="f_${f.id}" name="v:${f.path}"${a}>${IMAGE_OPTIONS.map(([id, label]) => html`<option value="${id}"${id === value ? raw(' selected') : ''}>${id}: ${label}</option>`)}</select>`;
  else if (f.multiline) input = html`<textarea id="f_${f.id}" name="v:${f.path}" rows="${max && max > 400 ? 5 : 3}"${a}${counter}>${value}</textarea>`;
  else input = html`<input id="f_${f.id}" name="v:${f.path}" type="text" value="${value}"${a}${counter}${f.type === 'figure' ? raw(' class="input--figure"') : ''}>`;
  return html`<div class="field${err ? ' field--error' : ''}">${head}${input}${max ? html`<p class="counter" aria-live="polite" data-counter-for="f_${f.id}"></p>` : ''}</div>`;
}

function listControl(f, items, errors) {
  const rows = [...items.map((x, i) => ({ ...x, idx: i })), ...Array.from({ length: Math.max(0, Math.min(EXTRA_ROWS, f.max - items.length)) }, () => ({ idx: '' }))];
  return html`<fieldset class="field field--group${errors[f.id] ? ' field--error' : ''}" id="f_${f.id}"><legend>${f.label} <span class="muted">(up to ${f.max})</span></legend>
  ${f.help ? html`<p class="help">${f.help}</p>` : ''}${errors[f.id] ? html`<p class="field__error">${errors[f.id]}</p>` : ''}
  <div class="figs">${rows.map((row, i) => { const base = `l:${f.path}.${i}`; const bid = fieldId(base); return html`<div class="fig fig--list">
    <input type="hidden" name="${base}.idx" value="${row.idx}">
    <p class="fig__n">${row.idx === '' ? html`New item <span class="muted">(optional)</span>` : `Item ${i + 1}`}</p>
    ${f.item.map((it) => { const id = `${bid}-${it.k}`; const err = errors[id]; return html`<div class="field fig__wide${err ? ' field--error' : ''}"><label for="f_${id}">${it.label}</label>${err ? html`<p class="field__error" id="f_${id}-err">${err}</p>` : ''}
      ${it.multiline ? html`<textarea id="f_${id}" name="${base}.${it.k}" rows="3" maxlength="${it.max + 200}" data-max="${it.max}"${err ? raw(` aria-invalid="true" aria-describedby="f_${id}-err"`) : ''}>${row[it.k] || ''}</textarea>` : html`<input id="f_${id}" name="${base}.${it.k}" type="text" value="${row[it.k] || ''}" maxlength="${it.max + 200}" data-max="${it.max}"${err ? raw(` aria-invalid="true" aria-describedby="f_${id}-err"`) : ''}>`}
      <p class="counter" aria-live="polite" data-counter-for="f_${id}"></p></div>`; })}
    ${row.idx === '' ? '' : html`<label class="check fig__wide"><input type="checkbox" name="${base}.remove" value="1"> Remove this item</label>`}
  </div>`; })}</div></fieldset>`;
}

function indexPage({ user, csrf, docs, pending }) {
  return page({ title: 'Content', user, csrf, active: 'content', body: html`
<h1>Content</h1>
<p class="lede">Change the words, figures and image choices on existing pages. Pages, sections, navigation and the order of items are fixed in code. Saves are drafts: build a preview and publish from the <a href="/admin/publish">Publish</a> page. Case studies have their own editor.</p>
<div class="cards">${Object.entries(CONTENT_DOCS).filter(([key]) => docs[key] !== undefined).map(([key, spec]) => html`<section class="card"><h2><a href="/admin/content/${key}">${spec.title}</a></h2>${spec.intro ? html`<p>${spec.intro}</p>` : ''}
${spec.itemKey ? html`<ul class="plain">${pagesOf(key, docs[key]).map((p) => html`<li><a href="/admin/content/${key}/${encodeURIComponent(p.id)}">${p.label}</a></li>`)}</ul>` : ''}
${pending.includes(key) ? html`<p><span class="pill pill--warn">Draft changes</span></p>` : ''}</section>`)}</div>` });
}

function docIndexPage({ user, csrf, key, spec, doc }) {
  return page({ title: spec.title, user, csrf, active: 'content', body: html`
<p><a href="/admin/content">← All content</a></p><h1>${spec.title}</h1>${spec.intro ? html`<p class="lede">${spec.intro}</p>` : ''}
<ul class="plain plain--big">${pagesOf(key, doc).map((p) => html`<li><a href="/admin/content/${key}/${encodeURIComponent(p.id)}">${p.label}</a></li>`)}</ul>` });
}

function editPage({ user, csrf, key, spec, pageInfo, root, errors = {}, flash, changed }) {
  const groups = pageFields(spec, root);
  const previewPath = typeof spec.preview === 'function' ? spec.preview(root) : spec.preview;
  const action = `/admin/content/${key}${pageInfo.id ? `/${encodeURIComponent(pageInfo.id)}` : ''}`;
  const summary = Object.fromEntries(Object.entries(errors).map(([id, msg]) => [id, msg]));
  return page({ title: `Edit ${pageInfo.label}`, user, csrf, active: 'content', body: html`
<p><a href="/admin/content${spec.itemKey ? `/${key}` : ''}">← ${spec.itemKey ? spec.title : 'All content'}</a></p>
<div class="head"><h1>${pageInfo.label}</h1>${changed ? html`<span class="pill pill--warn">Draft changes</span>` : ''}</div>
${notice('success', flash)}
${errorSummary(summary)}
<div class="actions-bar"><a href="${previewPath}" rel="noopener">Live page</a><a href="/admin/preview${previewPath}">Preview (last preview build)</a><a href="/admin/publish">Build preview and publish</a></div>
<form method="post" action="${action}" class="form" novalidate>
  <input type="hidden" name="_csrf" value="${csrf}">
  ${groups.map((g, gi) => html`<section class="group" aria-labelledby="cg-${gi}"><h2 id="cg-${gi}">${g.title}</h2>${g.note ? html`<p class="help">${g.note}</p>` : ''}
    ${g.fields.map((f) => (f.type === 'list' ? listControl(f, getPath(root, f.path) || [], errors) : control(f, getPath(root, f.path), errors, user.role)))}</section>`)}
  <div class="sticky-save"><button class="btn" type="submit">Save draft</button><span class="muted">Saved drafts go live when you publish.</span></div>
</form>` });
}

export function contentRoutes({ repo, htmlRes, redirect, notFound }) {
  const FLASH = { saved: 'Draft saved. Build a preview or publish from the Publish page.', nochange: 'No changes to save.' };
  return async function route(req, res, { path, method, url, body, user, csrf, auth }) {
    if (path !== '/admin/content' && !path.startsWith('/admin/content/')) return false;
    if (path === '/admin/content' || path === '/admin/content/') {
      const docs = Object.fromEntries(Object.keys(CONTENT_DOCS).map((k) => [k, repo.content.get(k)?.draft]).filter(([, v]) => v !== undefined));
      htmlRes(res, 200, indexPage({ user, csrf, docs, pending: repo.content.pending().map((p) => p.key) }));
      return true;
    }
    const m = /^\/admin\/content\/([a-z-]+)(?:\/([a-z0-9-]+))?$/.exec(path);
    const spec = m && CONTENT_DOCS[m[1]];
    const rec = spec && repo.content.get(m[1]);
    if (!rec) return notFound(res, auth);
    const key = m[1];
    const doc = rec.draft;
    if (spec.itemKey && !m[2]) { if (method !== 'GET' && method !== 'HEAD') return notFound(res, auth); htmlRes(res, 200, docIndexPage({ user, csrf, key, spec, doc })); return true; }
    if (!spec.itemKey && m[2]) return notFound(res, auth);
    const pageInfo = pagesOf(key, doc).find((p) => p.id === (m[2] || ''));
    if (!pageInfo) return notFound(res, auth);
    const publishedRoot = spec.itemKey ? (rec.published || []).find((x) => x[spec.itemKey] === pageInfo.id) : rec.published;
    const changed = JSON.stringify(publishedRoot) !== JSON.stringify(pageInfo.root);
    if (method !== 'POST') { htmlRes(res, 200, editPage({ user, csrf, key, spec, pageInfo, root: pageInfo.root, flash: FLASH[url.searchParams.get('flash')] || '', changed })); return true; }

    const { root, errors, changes } = applyContentForm(spec, pageInfo.root, body, { role: user.role });
    if (key === 'site') Object.assign(errors, siteConsentProblems(pageInfo.root, root));
    if (Object.keys(errors).length) { htmlRes(res, 422, editPage({ user, csrf, key, spec, pageInfo, root, errors, changed })); return true; }
    const back = `/admin/content/${key}${pageInfo.id ? `/${encodeURIComponent(pageInfo.id)}` : ''}`;
    if (!Object.keys(changes).length) { redirect(res, `${back}?flash=nochange`); return true; }
    // Belt and braces: never save a structural change.
    if (!sameStructure(pageInfo.root, root, listPaths(spec))) throw new Error(`content editor produced a structural change in ${key}`);
    const value = spec.itemKey ? doc.map((x, i) => (i === pageInfo.index ? root : x)) : root;
    repo.tx(() => {
      repo.content.saveDraft(key, value, user.id);
      repo.audit.add({ userId: user.id, action: 'content.update', entityType: key, entityId: pageInfo.id || key, diff: changes });
    });
    redirect(res, `${back}?flash=saved`);
    return true;
  };
}
