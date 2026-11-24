// Renders lead forms from the shared schema. Works without JavaScript (native
// POST to /api/leads with a 303 redirect); JavaScript adds inline validation,
// progressive profiling, async submission and analytics.
import { html, raw } from '../lib/html.mjs';
import { FORMS, FREE_TEXT_NOTICE } from '../lib/form-schema.mjs';
import { leadRetentionDays, SENSITIVE_NOTICE } from '../lib/privacy-notice.mjs';
import { icon, uid, isStaticReview } from './components.mjs';

export const FORMS_OFF_NOTE = 'Forms are switched off in this review copy.';

// remember: false drops the "Remember my details" box from this form only (a stored profile is still applied).
// collapseNotice: true shows the notice at collection as one short line plus a closed <details> with the full text.
export function leadForm(type, site, { idPrefix, hidden = {}, compact = false, remember = true, collapseNotice = false } = {}) {
  const form = FORMS[type];
  const p = idPrefix || type;
  const fields = Object.entries(form.fields).map(([key, f]) => field(p, key, f, site));
  if (isStaticReview()) return offForm(type, site, form, p, fields, compact, collapseNotice);
  const statusId = `${p}-status`;
  const hasMarketing = Object.values(form.fields).some((f) => f.type === 'consent' && f.consent === 'marketing');
  const remembers = remember && Object.values(form.fields).some((f) => f.known);
  const privacyUrl = (site.policies && site.policies.privacy) || 'https://www.indegene.com/policies/privacy-policy';
  // The privacy consent label already links the Privacy Policy; the fine print names it without a second link.
  const consentLinks = Object.values(form.fields).some((f) => f.type === 'consent' && f.consent === 'privacy');
  return html`
  <form class="form${compact ? ' form--compact' : ''}" method="post" action="/api/leads" novalidate data-lead-form="${type}" aria-describedby="${statusId}">
    <div class="form__summary" tabindex="-1" role="group" aria-labelledby="${p}-summary-t" hidden><p class="form__summary-title" id="${p}-summary-t">Please fix the following:</p><ul></ul></div>
    <input type="hidden" name="formType" value="${type}">
    <input type="hidden" name="sourcePage" value="">
    <input type="hidden" name="pow" value="">
    ${Object.entries(hidden).map(([k, v]) => html`<input type="hidden" name="${k}" value="${v}">`)}
    <div class="hp" aria-hidden="true"><label for="${p}-website">Leave this field empty</label><input type="text" id="${p}-website" name="website" tabindex="-1" autocomplete="off"></div>
    <div class="form__known" hidden><p>Submitting as <strong data-known-label></strong>. <button type="button" class="link-btn" data-known-reset>Not you?</button></p></div>
    <div class="form__grid">${fields}${remembers ? html`<div class="field field--check field--wide form__remember" data-remember hidden><input type="checkbox" id="${p}-remember" data-remember-input><label for="${p}-remember">Remember my name, email and company on this device for 90 days <span class="optional">(optional)</span></label></div>` : ''}</div>
    <div class="form__actions">
      <button type="submit" class="btn btn--primary" data-loading-label="Sending…"><span>${form.submit}</span>${icon('arrow')}</button>
    </div>
    ${collectionNotice(site, { hasMarketing, privacyLink: consentLinks ? null : privacyUrl, id: `${p}-notice`, collapse: collapseNotice })}
    <div class="form__status" id="${statusId}" role="status" aria-live="polite"></div>
    <div class="form__success" hidden tabindex="-1" role="group" aria-labelledby="${p}-success-t"><span class="form__success-icon">${icon('check')}</span><h3 class="form__success-title" id="${p}-success-t">Thank you. We have your request.</h3><p>${form.success}</p><p class="form__ref" hidden>Reference <span data-ref></span></p><p class="form__review" hidden data-review-notice>${SENSITIVE_NOTICE}</p></div>
  </form>`;
}

// Static review copy: the same fields, shown but disabled, inside a <div> rather than a <form>, so nothing can be
// sent and forms.js (which binds [data-lead-form]) never fetches /api/pow or posts to /api/leads. The submit
// button is replaced by a note; there is no success state.
function offForm(type, site, form, p, fields, compact, collapseNotice) {
  const hasMarketing = Object.values(form.fields).some((f) => f.type === 'consent' && f.consent === 'marketing');
  const consentLinks = Object.values(form.fields).some((f) => f.type === 'consent' && f.consent === 'privacy');
  const privacyUrl = (site.policies && site.policies.privacy) || 'https://www.indegene.com/policies/privacy-policy';
  return html`
  <div class="form form--off${compact ? ' form--compact' : ''}" data-form-off="${type}" role="group" aria-label="${form.submit} form (switched off)" aria-describedby="${p}-off">
    <fieldset class="form__off-fields" disabled><legend class="visually-hidden">${form.submit} form fields</legend>
    <div class="form__grid">${fields}</div>
    </fieldset>
    <div class="form__actions"><p class="form__off-note" id="${p}-off" role="note">${icon('info')}<span>${FORMS_OFF_NOTE}</span></p></div>
    ${collectionNotice(site, { hasMarketing, privacyLink: consentLinks ? null : privacyUrl, id: `${p}-notice`, collapse: collapseNotice })}
  </div>`;
}

// Layered notice at collection (privacy audit P1-4): who receives the data, why, lead grading, how long it
// is kept (the lead retention set in Admin › Settings), where to read more, and the grievance route.
// The privacy consent label already links the Privacy Policy, so the policy is named here without a second link.
// With collapse, the visible line is the notice's own first sentence, word for word, and the <details> holds the
// full text unchanged (no new legal wording).
function collectionNotice(site, { hasMarketing, privacyLink, id, collapse = false }) {
  const days = leadRetentionDays();
  const who = site.name || 'Omnichannel Marketing & Media Operations, a practice of Indegene';
  const full = html`<p>${who} receives these details to answer your request and route it to the right team. We grade enquiries (A to C) from your role, request and email domain, only to decide the order of follow-up. Kept for ${days} days, then deleted.${hasMarketing ? ' If you tick the marketing box, we also send occasional insights until you unsubscribe.' : ''}</p>
      <p>More in the ${privacyLink ? html`<a href="${privacyLink}">Privacy Policy</a>` : 'Privacy Policy'} and the <a href="/cookies/">Cookie Policy</a>. To access, correct or erase your data, withdraw consent or raise a grievance, use the <a href="/contact/?topic=other">contact form</a>. You can also complain to the Data Protection Board of India or your local data protection authority.</p>`;
  if (collapse) {
    return html`<div class="form__notice" data-collapsed id="${id}" role="note" aria-label="How we use your details">
      <p class="form__notice-line">${who} receives these details to answer your request and route it to the right team.</p>
      <details class="form__notice-more"><summary>How we use your details</summary>${full}</details>
    </div>`;
  }
  return html`<div class="form__notice" id="${id}" role="note" aria-label="How we use your details">
      ${full}
    </div>`;
}

function field(p, key, f, site) {
  const id = `${p}-${key}`;
  // Free-text boxes state their limit and a no-health-data notice, both read out through aria-describedby.
  const isText = f.type === 'textarea';
  const hintText = f.hint || (isText && f.max ? ' ' : '');
  const limitText = isText && f.max ? `Up to ${f.max.toLocaleString('en-US')} characters.` : '';
  const hintId = hintText ? `${id}-hint` : null;
  const noticeId = isText ? `${id}-notice` : null;
  const errId = `${id}-err`;
  const describedBy = [hintId, noticeId, errId].filter(Boolean).join(' ');
  const optional = f.required ? '' : html` <span class="optional">(optional)</span>`;
  const known = f.known ? html` data-known="${f.known}"` : '';
  const wide = ['textarea', 'checkboxes', 'consent'].includes(f.type) || f.pills || f.wide ? ' field--wide' : '';

  if (f.type === 'hidden') return html`<input type="hidden" name="${key}" value=""${f.fromQuery ? html` data-from-query="${f.fromQuery}"` : ''}>`;

  if (f.type === 'consent') {
    const text = site.consentText[f.consent];
    const privacyUrl = (site.policies && site.policies.privacy) || 'https://www.indegene.com/policies/privacy-policy';
    // The document name in the label is the link, so label and link always agree.
    const parts = f.consent === 'privacy' ? String(text).split('Privacy Policy') : [text];
    const labelText = parts.length > 1 ? html`${parts[0]}<a href="${privacyUrl}">Privacy Policy</a>${parts.slice(1).join('Privacy Policy')}` : html`${text}${f.consent === 'privacy' ? html` <a href="${privacyUrl}">Privacy Policy</a>` : ''}`;
    return html`<div class="field field--check${wide}">
      <input type="checkbox" id="${id}" name="${key}"${f.required ? raw(' required') : ''} aria-describedby="${errId}">
      <label for="${id}">${labelText}${optional}</label>
      <input type="hidden" name="${key}Version" value="${site.consentText.version}">
      <p class="field__error" id="${errId}"></p>
    </div>`;
  }

  if (f.type === 'checkboxes' || f.type === 'radio') {
    const kind = f.type === 'checkboxes' ? 'checkbox' : 'radio';
    return html`<fieldset class="field field--group${wide}"${f.aliases ? html` data-aliases="${JSON.stringify(f.aliases)}"` : ''}${f.required ? raw(' data-required') : ''}${f.msg ? html` data-required-msg="${f.msg}"` : ''}>
      <legend>${f.label}${optional}</legend>
      ${f.hint ? html`<p class="field__hint" id="${hintId}">${f.hint}</p>` : ''}
      <div class="choice-grid${f.pills ? ' choice-grid--pills' : ''}">${f.options.map(([v, l], i) => html`<label class="choice" for="${id}-${i}"><input type="${kind}" id="${id}-${i}" name="${key}" value="${v}" aria-describedby="${describedBy}"${f.required && kind === 'radio' ? raw(' required') : ''}><span>${l}</span></label>`)}</div>
      <p class="field__error" id="${errId}"></p>
    </fieldset>`;
  }

  const common = html` id="${id}" name="${key}"${f.msg ? html` data-required-msg="${f.msg}"` : ''}${f.required ? raw(' required') : ''}${f.max ? html` maxlength="${f.max}"` : ''}${f.min ? html` minlength="${f.min}"` : ''}${f.autocomplete ? html` autocomplete="${f.autocomplete}"` : ''}${f.pattern ? html` pattern="${f.pattern}"` : ''} aria-describedby="${describedBy}"`;
  let control;
  if (f.type === 'select') {
    control = html`<select${common}><option value="">${f.placeholder || 'Select'}…</option>${f.options.map(([v, l]) => html`<option value="${v}">${l}</option>`)}</select>`;
  } else if (f.type === 'textarea') {
    // The counter stays hidden until the text nears the limit (forms.js); the limit itself is in the hint for screen readers.
    control = html`<textarea${common} rows="${f.rows || 4}"></textarea>${f.max ? html`<p class="field__count" aria-hidden="true" hidden><span data-count>0</span> / ${f.max.toLocaleString('en-US')}</p>` : ''}`;
  } else {
    control = html`<input type="${f.type === 'tel' ? 'tel' : f.type}"${common}${f.type === 'email' ? raw(' inputmode="email" spellcheck="false"') : ''}>`;
  }
  return html`<div class="field${wide}"${known}${f.aliases ? html` data-aliases="${JSON.stringify(f.aliases)}"` : ''}>
    <label for="${id}">${f.label}${optional}</label>
    ${hintText ? html`<p class="field__hint" id="${hintId}">${hintText.trim()}${limitText ? html`<span class="visually-hidden"> ${limitText}</span>` : ''}</p>` : ''}
    ${control}
    ${isText ? html`<p class="field__hint field__notice" id="${noticeId}">${FREE_TEXT_NOTICE}</p>` : ''}
    <p class="field__error" id="${errId}"></p>
  </div>`;
}

// Download gate dialog: one per page, filled in by JS with the chosen asset.
export function downloadDialog(site) {
  return html`
  <dialog class="dialog dialog--form" id="download-dialog" aria-labelledby="download-dialog-t">
    <div class="dialog__head"><h2 id="download-dialog-t">Get the <span data-asset-title>document</span></h2><button type="button" class="icon-btn" data-dialog-close aria-label="Close">${icon('close')}</button></div>
    <p class="dialog__note">Enter your work email and we will start the download. We will only email you again if you tick the marketing box below.</p>
    ${leadForm('download', site, { idPrefix: 'dl', compact: true })}
    <div class="download-ready" hidden><a class="btn btn--primary" data-download-link href="#" download data-track="download_complete">${icon('download')}<span>Download the PDF</span></a></div>
  </dialog>`;
}

export { uid };
