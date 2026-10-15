// OMMO admin: progressive enhancement only (every page works without it).
(function () {
  'use strict';
  document.documentElement.classList.add('js');
  var status = document.getElementById('admin-status');
  // One shared polite status region for short announcements (audit 02 #8).
  var announce = function (text) {
    if (!status) return;
    status.textContent = '';
    setTimeout(function () { status.textContent = text; }, 60);
  };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  // Move focus to an error summary (or a confirm panel) so screen reader users hear it first.
  var summary = document.querySelector('[data-focus]');
  if (summary) summary.focus();

  // ------------------------------------------------------------ navigation menu (narrow screens)
  var menuBtn = document.querySelector('.menu-btn');
  var nav = document.getElementById('admin-nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = menuBtn.getAttribute('aria-expanded') !== 'true';
      menuBtn.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      if (open) { var first = nav.querySelector('a'); if (first) first.focus(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { nav.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.focus(); }
    });
  }

  // ------------------------------------------------------------ character counters
  // The counter is linked to its field (aria-describedby) and is not a live region: it is read
  // with the field, and an announcement is made only when the limit is crossed in either direction.
  $$('[data-max]').forEach(function (el) {
    var max = Number(el.getAttribute('data-max'));
    var out = document.querySelector('[data-counter-for="' + el.id + '"]');
    if (!out) return;
    // Counters rendered by any module: never a live region, always part of the field's description.
    out.removeAttribute('aria-live');
    if (!out.id) out.id = el.id + '-count';
    var desc = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    if (desc.indexOf(out.id) === -1) { desc.push(out.id); el.setAttribute('aria-describedby', desc.join(' ')); }
    var lab = el.labels && el.labels[0] ? el.labels[0].textContent.replace(/\s*\(optional\)\s*$/, '').trim() : '';
    var label = el.getAttribute('data-label') || lab || 'This field';
    var over = el.value.length > max;
    var update = function (speak) {
      var n = el.value.length;
      out.textContent = n + ' of ' + max + ' characters' + (n > max ? ' (' + (n - max) + ' over)' : '');
      out.classList.toggle('is-over', n > max);
      if (speak && (n > max) !== over) announce(n > max ? label + ': over the limit of ' + max + ' characters.' : label + ': back within ' + max + ' characters.');
      over = n > max;
    };
    el.addEventListener('input', function () { update(true); });
    update(false);
  });

  // ------------------------------------------------------------ in-page confirmation
  // No window.confirm: the first press arms the button, the second confirms. The state change is
  // announced in the shared status region (audit 02 #8). data-confirm-name renames the button for
  // the confirmed submit (figure removal: fig_remove -> fig_remove_confirmed).
  $$('[data-confirm]').forEach(function (btn) {
    var timer = null;
    var label = btn.textContent;
    var disarm = function () { btn.removeAttribute('data-armed'); btn.textContent = label; btn.classList.remove('is-armed'); };
    btn.addEventListener('click', function (e) {
      if (btn.getAttribute('data-armed') === '1') {
        clearTimeout(timer);
        if (btn.getAttribute('data-confirm-name')) btn.name = btn.getAttribute('data-confirm-name');
        return;
      }
      e.preventDefault();
      btn.setAttribute('data-armed', '1');
      btn.classList.add('is-armed');
      btn.textContent = 'Press again to confirm';
      announce(btn.getAttribute('data-confirm') + ' Press the button again within 8 seconds to confirm.');
      timer = setTimeout(function () { disarm(); announce('Not confirmed. Nothing was changed.'); }, 8000);
    });
    btn.addEventListener('blur', function () { if (btn.getAttribute('data-armed') === '1') { clearTimeout(timer); setTimeout(disarm, 200); } });
  });

  // ------------------------------------------------------------ filter long check lists (partners)
  $$('[data-filter-box]').forEach(function (box) {
    var input = box.querySelector('[data-filter]');
    var list = document.getElementById(input.getAttribute('data-filter'));
    var countEl = box.querySelector('[data-filter-count]');
    if (!list) return;
    box.hidden = false;
    var items = $$('label.check', list);
    var t = null;
    var run = function (speak) {
      var q = input.value.trim().toLowerCase(); var n = 0;
      items.forEach(function (l) { var hit = !q || l.textContent.toLowerCase().indexOf(q) !== -1 || l.querySelector('input').checked; l.hidden = !hit; if (hit) n++; });
      countEl.textContent = 'Showing ' + n + ' of ' + items.length + '. Ticked items are always shown.';
      if (speak) { clearTimeout(t); t = setTimeout(function () { announce(n + ' of ' + items.length + ' shown.'); }, 600); }
    };
    input.addEventListener('input', function () { run(true); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); });
    run(false);
  });

  // ------------------------------------------------------------ figure reference warnings
  $$('[data-fig-orig]').forEach(function (el) {
    var orig = el.getAttribute('data-fig-orig');
    var warn = document.getElementById(el.getAttribute('data-fig-warn'));
    if (!warn) return;
    var ids = function () { return (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean); };
    var sync = function (speak) {
      var changed = el.value.trim() !== orig;
      var was = !warn.hidden;
      warn.hidden = !changed;
      var list = ids().filter(function (x) { return x !== warn.id; });
      if (changed) list.push(warn.id);
      el.setAttribute('aria-describedby', list.join(' '));
      if (speak && changed && !was) announce('This figure is shown elsewhere. ' + warn.textContent);
    };
    el.addEventListener('change', function () { sync(true); });
    el.addEventListener('input', function () { sync(false); });
    sync(false);
  });

  // ------------------------------------------------------------ keep focus clear of sticky bars (2.4.11)
  // CSS scroll-padding covers most cases; this fallback scrolls a field out from under the save bar
  // or the section index when focus lands there by other means.
  document.addEventListener('focusin', function (e) {
    var t = e.target;
    if (!t || !t.getBoundingClientRect || t.closest('.sticky-save, .toc, dialog')) return;
    var r = t.getBoundingClientRect();
    var bar = document.querySelector('.sticky-save');
    if (bar) { var b = bar.getBoundingClientRect(); if (r.bottom > b.top - 8 && r.top < b.bottom) window.scrollBy(0, r.bottom - b.top + 16); }
    var toc = document.querySelector('.toc');
    if (toc && getComputedStyle(toc).position === 'sticky') { var tb = toc.getBoundingClientRect(); if (tb.top <= 1 && r.top < tb.bottom + 8) window.scrollBy(0, r.top - tb.bottom - 16); }
  });

  // ------------------------------------------------------------ unsaved changes
  var dirtyForm = null;
  $$('main form[method="post"]').forEach(function (f) {
    if (f.hasAttribute('data-progress') || /\/(logout|session\/keepalive)$/.test(f.getAttribute('action') || '')) return;
    f.addEventListener('input', function () { dirtyForm = f; });
    f.addEventListener('change', function () { dirtyForm = f; });
    f.addEventListener('submit', function () { if (dirtyForm === f) dirtyForm = null; });
  });

  // ------------------------------------------------------------ restore work kept after a session ended
  var params = new URLSearchParams(location.search);
  if (params.get('restore') === '1' && window.fetch) {
    params.delete('restore');
    history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : '') + location.hash);
    fetch('/admin/restore?p=' + encodeURIComponent(location.pathname), { credentials: 'same-origin', headers: { accept: 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var fields = (data && data.fields) || [];
        if (!fields.length) return;
        var names = {}; fields.forEach(function (p) { (names[p[0]] = names[p[0]] || []).push(p[1]); });
        var best = null; var score = 0;
        $$('main form[method="post"]').forEach(function (f) {
          var n = 0; Object.keys(names).forEach(function (k) { if (f.elements.namedItem(k)) n++; });
          if (n > score) { score = n; best = f; }
        });
        if (!best) return;
        // The kept fields are the whole submission of that form, so an unchecked box is simply absent.
        $$('input[type="checkbox"], input[type="radio"]', best).forEach(function (x) { x.checked = (names[x.name] || []).indexOf(x.value) !== -1; });
        Object.keys(names).forEach(function (k) {
          var vals = names[k];
          var els = $$('[name]', best).filter(function (x) { return x.name === k && /^(INPUT|SELECT|TEXTAREA)$/.test(x.tagName) && !/^(submit|file|checkbox|radio)$/.test(x.type); });
          els.forEach(function (x, i) { if (i < vals.length) { x.value = vals[i]; x.dispatchEvent(new Event('input', { bubbles: true })); } });
        });
        dirtyForm = best;
        var note = document.createElement('div');
        note.className = 'notice notice--warn';
        note.setAttribute('role', 'status');
        note.tabIndex = -1;
        note.innerHTML = '<p><strong>Your unsaved changes are back.</strong> They were kept when your session ended. Check them, then save.</p>';
        var main = document.getElementById('main');
        var h1 = main && main.querySelector('h1');
        var at = h1 && h1.closest('.head') ? h1.closest('.head') : h1;
        if (at && at.parentNode) at.parentNode.insertBefore(note, at.nextSibling); else if (main) main.insertBefore(note, main.firstChild);
        note.focus();
      })
      .catch(function () {});
  }

  // ------------------------------------------------------------ build progress (Publish page)
  // The POST keeps running while this page polls the build status: steps, elapsed time, and a
  // polite announcement when the step changes (audit 06 P1-8).
  var region = document.getElementById('build-progress');
  $$('form[data-progress]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      if (e.defaultPrevented || !region) return;
      var title = form.getAttribute('data-progress');
      var steps = (form.getAttribute('data-steps') || '').split('|').filter(Boolean);
      var list = region.querySelector('[data-progress-steps]');
      var live = region.querySelector('[data-progress-live]');
      var elapsed = region.querySelector('[data-progress-elapsed]');
      region.querySelector('[data-progress-title]').textContent = title;
      list.innerHTML = '';
      var items = steps.map(function (s) { var li = document.createElement('li'); li.className = 'is-pending'; li.innerHTML = '<span class="progress__state">Waiting</span> <span></span>'; li.lastChild.textContent = s; list.appendChild(li); return li; });
      region.hidden = false;
      region.focus();
      live.textContent = title + ' started. This usually takes under 10 seconds.';
      var t0 = Date.now(); var lastStep = ''; var stopped = false;
      var tick = setInterval(function () { elapsed.textContent = 'Elapsed: ' + ((Date.now() - t0) / 1000).toFixed(0) + ' seconds'; }, 500);
      var set = function (i, state) { var li = items[i]; if (!li) return; li.className = 'is-' + state; li.firstChild.textContent = state === 'done' ? 'Done' : state === 'active' ? 'In progress' : state === 'failed' ? 'Failed' : 'Waiting'; };
      var poll = function () {
        if (stopped) return;
        fetch('/admin/publish/status', { credentials: 'same-origin', headers: { accept: 'application/json' } }).then(function (r) { return r.json(); }).then(function (d) {
          var p = d && d.progress;
          if (p && p.steps && p.startedAt >= t0 - 5000) {
            p.steps.forEach(function (s, i) {
              var j = steps.indexOf(s.label); if (j === -1) j = i;
              set(j, s.state);
              if (s.state === 'active' && s.label !== lastStep) { lastStep = s.label; live.textContent = 'Step ' + (j + 1) + ' of ' + steps.length + ': ' + s.label + '.'; }
            });
          }
          setTimeout(poll, 700);
        }).catch(function () { setTimeout(poll, 1500); });
      };
      setTimeout(poll, 300);
      window.addEventListener('pagehide', function () { stopped = true; clearInterval(tick); });
    });
  });

  // Long-running submits (build, publish): prevent double submits.
  $$('[data-busy]').forEach(function (btn) {
    var form = btn.form;
    if (!form) return;
    form.addEventListener('submit', function () {
      setTimeout(function () { btn.disabled = true; btn.textContent = btn.getAttribute('data-busy'); }, 0);
    });
  });

  // ------------------------------------------------------------ session timeout warning (WCAG 2.2.1)
  var dialog = document.getElementById('idle-dialog');
  if (dialog && document.body.getAttribute('data-session') === '1' && window.fetch && dialog.showModal) {
    var warnBox = dialog.querySelector('[data-idle-warn]');
    var endBox = dialog.querySelector('[data-idle-ended]');
    var leftEl = dialog.querySelector('[data-idle-left]');
    var idleLive = dialog.querySelector('[data-idle-live]');
    var keepForm = dialog.querySelector('form[data-keepalive]');
    var timer = null; var countdown = null; var deadline = 0; var lastSpoken = -1;
    var getStatus = function () { return fetch('/admin/session/status', { credentials: 'same-origin', headers: { accept: 'application/json' } }).then(function (r) { return r.json(); }); };
    var fmtLeft = function (ms) {
      var s = Math.max(0, Math.ceil(ms / 1000));
      if (s >= 60) { var m = Math.ceil(s / 60); return m + ' minute' + (m === 1 ? '' : 's'); }
      return s + ' second' + (s === 1 ? '' : 's');
    };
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
        // Announce politely once a minute, then at 30 and 10 seconds (not every second).
        var s = Math.ceil(left / 1000);
        var mark = s > 60 ? Math.ceil(s / 60) * 60 : s <= 10 ? 10 : s <= 30 ? 30 : 60;
        if (mark !== lastSpoken) { lastSpoken = mark; idleLive.textContent = 'You will be signed out in ' + fmtLeft(left) + '.'; }
        if (left <= 0) { clearInterval(countdown); getStatus().then(function (x) { if (x && x.signedIn && x.remainingMs > 0) schedule(x); else ended(); }).catch(ended); }
      };
      step();
      countdown = setInterval(step, 1000);
    };
    var ended = function () {
      clearInterval(countdown); clearTimeout(timer);
      warnBox.hidden = true; endBox.hidden = false;
      var keepBtn = endBox.querySelector('[data-idle-keep]');
      var keepText = endBox.querySelector('[data-idle-keep-text]');
      keepBtn.hidden = keepText.hidden = !dirtyForm;
      if (!dialog.open) dialog.showModal();
      var h = endBox.querySelector('h2'); if (h) h.focus();
      idleLive.textContent = 'You have been signed out.' + (dirtyForm ? ' Your changes can be kept.' : '');
    };
    endBox.querySelector('[data-idle-keep]').addEventListener('click', function () {
      // Submitting the form now lets the server keep its fields; they come back after signing in.
      if (dirtyForm) { var f = dirtyForm; dirtyForm = null; HTMLFormElement.prototype.submit.call(f); }
    });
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
    dialog.addEventListener('cancel', function () { /* Escape: close, keep the timer; it reopens when the session ends */ setTimeout(function () { if (deadline) timer = setTimeout(check, Math.max(1000, deadline - Date.now())); }, 0); });
    check();
  }
})();
