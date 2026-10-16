// Partner portal: session timeout warning (WCAG 2.2.1 Timing Adjustable).
// The dialog (server/partner.mjs) opens before the idle sign-out with "Stay signed in" focused.
// The remaining time is announced politely once a minute, then at 30 and 10 seconds (not every second).
// GET /partner/session/status is read-only, so activity in another tab is taken into account.
(function () {
  'use strict';
  var dialog = document.getElementById('idle-dialog');
  if (!dialog || document.body.getAttribute('data-session') !== '1' || !window.fetch || !dialog.showModal) return;
  var warnBox = dialog.querySelector('[data-idle-warn]');
  var endBox = dialog.querySelector('[data-idle-ended]');
  var leftEl = dialog.querySelector('[data-idle-left]');
  var live = dialog.querySelector('[data-idle-live]');
  var keepForm = dialog.querySelector('form[data-keepalive]');
  var pageStatus = document.getElementById('partner-status');
  var timer = null; var countdown = null; var deadline = 0; var lastSpoken = -1;
  var getStatus = function () { return fetch('/partner/session/status', { credentials: 'same-origin', headers: { accept: 'application/json' } }).then(function (r) { return r.json(); }); };
  var fmtLeft = function (ms) {
    var s = Math.max(0, Math.ceil(ms / 1000));
    if (s >= 60) { var m = Math.ceil(s / 60); return m + ' minute' + (m === 1 ? '' : 's'); }
    return s + ' second' + (s === 1 ? '' : 's');
  };
  var announce = function (text) { if (!pageStatus) return; pageStatus.textContent = ''; setTimeout(function () { pageStatus.textContent = text; }, 50); };
  var schedule = function (st) {
    clearTimeout(timer);
    if (!st || !st.signedIn) return ended();
    var wait = st.remainingMs - st.warnMs;
    if (wait > 0) { timer = setTimeout(check, Math.min(wait, 2147483000)); return; }
    warn(st);
  };
  var check = function () { getStatus().then(schedule).catch(function () { timer = setTimeout(check, 30000); }); };
  var warn = function (st) {
    deadline = Date.now() + st.remainingMs;
    warnBox.hidden = false; endBox.hidden = true;
    if (!dialog.open) { dialog.showModal(); var b = keepForm.querySelector('button'); if (b) b.focus(); }
    lastSpoken = -1;
    clearInterval(countdown);
    var step = function () {
      var left = deadline - Date.now();
      leftEl.textContent = fmtLeft(left);
      var s = Math.ceil(left / 1000);
      var mark = s > 60 ? Math.ceil(s / 60) * 60 : s <= 10 ? 10 : s <= 30 ? 30 : 60;
      if (mark !== lastSpoken) { lastSpoken = mark; live.textContent = 'You will be signed out in ' + fmtLeft(left) + '.'; }
      if (left <= 0) { clearInterval(countdown); getStatus().then(function (x) { if (x && x.signedIn && x.remainingMs > 0) schedule(x); else ended(); }).catch(ended); }
    };
    step();
    countdown = setInterval(step, 1000);
  };
  var ended = function () {
    clearInterval(countdown); clearTimeout(timer);
    warnBox.hidden = true; endBox.hidden = false;
    if (!dialog.open) dialog.showModal();
    var h = endBox.querySelector('h2'); if (h) h.focus();
    live.textContent = 'You have been signed out.';
  };
  keepForm.addEventListener('submit', function (e) {
    e.preventDefault();
    fetch(keepForm.action, { method: 'POST', credentials: 'same-origin', headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(keepForm)).toString() })
      .then(function (r) { return r.json(); })
      .then(function (st) {
        if (!st || !st.signedIn) return ended();
        clearInterval(countdown);
        dialog.close();
        announce('You are still signed in.');
        schedule(st);
      }).catch(ended);
  });
  // Escape closes the dialog; the timer keeps running and the dialog reopens when the session ends.
  dialog.addEventListener('cancel', function () { setTimeout(function () { if (deadline) timer = setTimeout(check, Math.max(1000, deadline - Date.now())); }, 0); });
  check();
})();
