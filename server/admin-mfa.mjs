// Admin two-step verification screens (server/mfa.mjs holds the crypto and storage):
//   - the code step of sign-in (rendered by /admin/login after a correct password);
//   - /admin/account/mfa: turn on (QR code, secret + otpauth URI shown once, confirm with a code,
//     recovery codes shown once), turn off (password + code).
import { html, raw } from '../src/lib/html.mjs';
import { page, errorSummary, notice } from './admin-views.mjs';
import { one } from './admin-http.mjs';
import { verifyPassword } from './auth.mjs';
import { qrSvg } from './qr.mjs';

export function mfaLoginPage({ token, error }) {
  return page({ title: 'Two-step verification', bare: true, body: html`
<div class="auth">
  <h1>Two-step verification</h1>
  <p class="muted">Enter the 6-digit code from your authenticator app. If you have lost the device, enter one of your recovery codes.</p>
  ${error ? html`<div class="error-summary" role="alert" tabindex="-1" data-focus><h2>Verification failed</h2><p>${error}</p></div>` : ''}
  <form method="post" action="/admin/login" class="form" novalidate>
    <input type="hidden" name="_login" value="${token}">
    <input type="hidden" name="step" value="mfa">
    <div class="field"><label for="code">Code</label><input id="code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" autocapitalize="none" spellcheck="false" required maxlength="20"></div>
    <button class="btn" type="submit">Verify</button>
  </form>
  <p><a href="/admin/login">Start again</a></p>
</div>` });
}

export function mfaPage({ user, csrf, status, setup, codes, errors = {}, forced, flash }) {
  const codeField = (id = 'code', label = 'Code from the app') => html`<div class="field${errors[id] ? ' field--error' : ''}"><label for="f_${id}">${label}</label>${errors[id] ? html`<p class="field__error" id="f_${id}-err">${errors[id]}</p>` : ''}<input id="f_${id}" name="${id}" type="text" inputmode="numeric" autocomplete="one-time-code" required maxlength="20"${raw(errors[id] ? ` aria-invalid="true" aria-describedby="f_${id}-err"` : '')}></div>`;
  let body;
  if (codes) {
    body = html`${notice('success', 'Two-step verification is on.')}
<h2>Recovery codes</h2>
<p>Each code signs you in once if you lose your authenticator. Store them in your password manager now: <strong>they are not shown again.</strong></p>
<ul class="secret-list">${codes.map((c) => html`<li class="mono secret">${c}</li>`)}</ul>
<p><a class="btn" href="/admin">Continue to the dashboard</a></p>`;
  } else if (setup) {
    body = html`${errorSummary(errors)}
<ol class="steps">
  <li>Open your authenticator app (for example Microsoft Authenticator, Google Authenticator or 1Password) and add an account.</li>
  <li>Scan this QR code with the app:
    <div class="qr-box">${raw(qrSvg(setup.uri, { id: 'mfa-qr', title: 'QR code for setting up two-step verification in your authenticator app. If you cannot scan it, use the setup key below.' }))}</div>
    Or, if you cannot scan it, add the account with this setup key (time-based, 6 digits, 30 seconds):<p class="mono secret">${setup.secret.replace(/(.{4})/g, '$1 ').trim()}</p>
    Or paste this link into an app that accepts it: <p class="mono secret secret--wrap">${setup.uri}</p></li>
  <li>Type the code the app shows to confirm.</li>
</ol>
<form method="post" action="/admin/account/mfa" class="form form--narrow" novalidate>
  <input type="hidden" name="_csrf" value="${csrf}"><input type="hidden" name="action" value="confirm">
  ${codeField()}
  <button class="btn" type="submit">Turn on two-step verification</button>
</form>`;
  } else if (status.enabled) {
    body = html`${notice('success', flash)}${errorSummary(errors)}
<p>Two-step verification is <strong>on</strong>. ${status.recoveryLeft} recovery code${status.recoveryLeft === 1 ? '' : 's'} left.</p>
<h2>Turn off</h2>
<p>Confirm with your password and a current code. ${user.role === 'admin' ? 'Admin accounts may be asked to turn it on again at the next sign-in.' : ''}</p>
<form method="post" action="/admin/account/mfa" class="form form--narrow" novalidate>
  <input type="hidden" name="_csrf" value="${csrf}"><input type="hidden" name="action" value="disable">
  <div class="field${errors.password ? ' field--error' : ''}"><label for="f_password">Password</label>${errors.password ? html`<p class="field__error" id="f_password-err">${errors.password}</p>` : ''}<input id="f_password" name="password" type="password" autocomplete="current-password" required></div>
  ${codeField()}
  <button class="btn btn--danger" type="submit">Turn off two-step verification</button>
</form>`;
  } else {
    body = html`${notice('success', flash)}${forced ? html`<p class="lede">Admin accounts need two-step verification. Turn it on to continue.</p>` : ''}
<p>Two-step verification is <strong>off</strong>. With it on, signing in needs your password and a 6-digit code from an authenticator app on your phone.</p>
<form method="post" action="/admin/account/mfa" class="form form--narrow" novalidate>
  <input type="hidden" name="_csrf" value="${csrf}"><input type="hidden" name="action" value="start">
  <button class="btn" type="submit">Set up two-step verification</button>
</form>`;
  }
  return page({ title: 'Two-step verification', user, csrf, active: 'account', bare: forced, body: html`<h1>Two-step verification</h1>${body}${forced ? '' : html`<p><a href="/admin/account">Back to your account</a></p>`}` });
}

// Route: /admin/account/mfa (signed-in users). Returns true when handled.
export async function mfaRoute(req, res, { path, method, body, user, csrf, mfa, repo, htmlRes, redirect, forced, limiter }) {
  if (path !== '/admin/account/mfa') return false;
  const status = mfa.status(user.id);
  const render = (code, extra = {}) => htmlRes(res, code, mfaPage({ user, csrf, status: mfa.status(user.id), forced, ...extra }));
  if (method !== 'POST') { render(200, { flash: '' }); return true; }
  const action = one(body.action);
  if (action === 'start' && !status.enabled) {
    const setup = mfa.begin(user.id, user.email);
    repo.audit.add({ userId: user.id, action: 'mfa.setup_started', entityType: 'user', entityId: user.id });
    render(200, { setup }); return true;
  }
  if (action === 'confirm' && !status.enabled) {
    if (!limiter.hit(`mfa-setup:${user.id}`)) { render(429, { setup: mfa.pendingSecret(user.id, user.email), errors: { code: 'Too many attempts. Wait 15 minutes and try again.' } }); return true; }
    const codes = mfa.confirm(user.id, one(body.code));
    if (!codes) { render(422, { setup: mfa.pendingSecret(user.id, user.email), errors: { code: 'That code is not correct. Check the time on your phone and type the newest code.' } }); return true; }
    repo.audit.add({ userId: user.id, action: 'mfa.enabled', entityType: 'user', entityId: user.id });
    render(200, { codes }); return true;
  }
  if (action === 'disable' && status.enabled) {
    if (!limiter.hit(`mfa-disable:${user.id}`)) { render(429, { errors: { code: 'Too many attempts. Wait 15 minutes and try again.' } }); return true; }
    const errors = {};
    if (!(await verifyPassword(one(body.password).slice(0, 400), user.password_hash))) errors.password = 'Your password is not correct.';
    if (!errors.password && !mfa.verify(user.id, one(body.code)).ok) errors.code = 'That code is not correct.';
    if (Object.keys(errors).length) { render(422, { errors }); return true; }
    mfa.disable(user.id);
    repo.audit.add({ userId: user.id, action: 'mfa.disabled', entityType: 'user', entityId: user.id });
    redirect(res, '/admin/account/mfa'); return true;
  }
  redirect(res, '/admin/account/mfa');
  return true;
}
