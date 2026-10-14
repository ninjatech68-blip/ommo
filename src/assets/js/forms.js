// Lead forms: inline validation, error summary, opt-in progressive profiling,
// async submission with loading / success / error states, analytics.
onReady(function () {
  // Name, email and company are kept on this device only when the visitor ticks
  // "Remember my details", and only for 90 days. Role and free text are never stored.
  var PROFILE_KEY = 'oco-profile';
  var PROFILE_TTL = 90 * 24 * 60 * 60 * 1000;
  var PROFILE_FIELDS = ['fullName', 'email', 'company'];
  var profile = (function () {
    var p = store.get(PROFILE_KEY);
    if (!p || !p.email || !p.savedAt || Date.now() - Date.parse(p.savedAt) > PROFILE_TTL) { if (p) store.del(PROFILE_KEY); return null; }
    return p;
  })();
  OCO.forgetProfile = function () { store.del(PROFILE_KEY); profile = null; };

  var MESSAGES = {
    valueMissing: function (el, label) { if (el.getAttribute('data-required-msg')) return el.getAttribute('data-required-msg'); return el.type === 'checkbox' ? (el.name === 'privacy' ? 'Please confirm you have read the Privacy Policy so we can respond.' : 'Please confirm to continue.') : el.tagName === 'SELECT' ? 'Choose ' + label.toLowerCase() + '.' : 'Enter your ' + label.toLowerCase() + '.'; },
    typeMismatch: function () { return 'Enter an email address in the format name@company.com.'; },
    tooShort: function (el) { return 'Use at least ' + el.minLength + ' characters.'; },
    tooLong: function (el) { return 'Use ' + el.maxLength + ' characters or fewer.'; },
    patternMismatch: function () { return 'Enter a valid phone number, using digits and + ( ) - . only.'; }
  };
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function labelFor(el) {
    var l = el.id && document.querySelector('label[for="' + el.id + '"]');
    return l ? l.textContent.replace('(optional)', '').trim() : el.name;
  }
  function setError(container, msg) {
    var err = $('.field__error', container);
    container.classList.toggle('is-invalid', !!msg);
    if (err) err.textContent = msg || '';
    $$('input, select, textarea', container).forEach(function (el) { if (el.type !== 'hidden') el.setAttribute('aria-invalid', msg ? 'true' : 'false'); });
  }
  function validateField(container) {
    if (container.closest('[hidden]')) return null;
    if (container.matches('fieldset')) {
      var required = container.hasAttribute('data-required') || $('input[required]', container);
      var any = $$('input', container).some(function (i) { return i.checked; });
      var msg = required && !any ? (container.getAttribute('data-required-msg') || 'Select at least one option.') : '';
      setError(container, msg); return msg || null;
    }
    var el = $('input:not([type="hidden"]), select, textarea', container);
    if (!el) return null;
    var v = el.validity, msg2 = '';
    if (!v.valid) {
      for (var k in MESSAGES) { if (v[k]) { msg2 = MESSAGES[k](el, labelFor(el)); break; } }
      if (!msg2) msg2 = 'Check this field.';
    } else if (el.type === 'email' && el.value && !EMAIL_RE.test(el.value)) msg2 = MESSAGES.typeMismatch();
    setError(container, msg2);
    return msg2 || null;
  }

  $$('[data-lead-form]').forEach(function (form) {
    var type = form.getAttribute('data-lead-form');
    var started = false, submitted = false;
    var summary = $('.form__summary', form);
    var status = $('.form__status', form);
    var submit = $('button[type="submit"]', form);
    form.querySelector('[name="sourcePage"]').value = location.pathname + location.search;
    // Time the form has been open, measured with the monotonic clock (immune to clock skew).
    form.setAttribute('data-opened', String(performance.now()));

    // Carry context from the linking page (industry, source page, case, role) into hidden fields.
    var qs = new URLSearchParams(location.search);
    $$('input[type="hidden"][data-from-query]', form).forEach(function (h) {
      var v = (qs.get(h.getAttribute('data-from-query')) || '').toLowerCase();
      if (/^[a-z0-9-]{1,80}$/.test(v)) h.value = v;
    });
    // Prefill the topic from ?topic= on the contact page. A retired topic value
    // (old links) is mapped to the offering that replaced it (data-aliases from the schema).
    var topic = new URLSearchParams(location.search).get('topic');
    var topicGroup = form.querySelector('[data-aliases]');
    if (topic && topicGroup) {
      try { var aliases = JSON.parse(topicGroup.getAttribute('data-aliases')); if (Object.prototype.hasOwnProperty.call(aliases, topic)) topic = aliases[topic]; } catch (e) { /* keep topic */ }
    }
    var topicSel = form.querySelector('select[name="topic"]');
    if (topic && topicSel && Array.prototype.some.call(topicSel.options, function (o) { return o.value === topic; })) topicSel.value = topic;
    var topicRadio = topic && Array.prototype.find.call(form.querySelectorAll('input[type="radio"][name="topic"]'), function (r) { return r.value === topic; });
    if (topicRadio) topicRadio.checked = true;

    // Progressive profiling (opt-in): hide the stored fields; anything else stays visible.
    var known = $('.form__known', form);
    var remember = $('[data-remember]', form);
    var rememberInput = remember && $('[data-remember-input]', remember);
    if (remember) remember.hidden = false;           // the option only works with JavaScript
    function applyProfile() {
      if (!profile) return;
      var hid = 0;
      $$('[data-known]', form).forEach(function (f) {
        var key = f.getAttribute('data-known');
        if (PROFILE_FIELDS.indexOf(key) === -1 || !profile[key]) return;
        var el = $('input, select', f);
        el.value = profile[key];
        f.hidden = true; hid++;
      });
      if (!hid) return;
      known.hidden = false;
      if (rememberInput) rememberInput.checked = true;
      $('[data-known-label]', known).textContent = (profile.fullName ? profile.fullName + ', ' : '') + profile.email;
    }
    applyProfile();
    var reset = $('[data-known-reset]', form);
    if (reset) reset.addEventListener('click', function () {
      OCO.forgetProfile(); known.hidden = true;
      if (rememberInput) rememberInput.checked = false;
      $$('[data-known]', form).forEach(function (f) { f.hidden = false; var el = $('input, select', f); el.value = ''; });
      var first = $('[data-known] input', form); if (first) first.focus();
    });

    // Character counters.
    $$('textarea[maxlength]', form).forEach(function (t) {
      var out = $('[data-count]', t.parentNode);
      t.addEventListener('input', function () { if (out) out.textContent = t.value.length; });
    });

    form.addEventListener('focusin', function () { if (!started) { started = true; OCO.track('form_start', { form: type }); } });
    form.addEventListener('focusout', function (e) {
      var f = e.target.closest('.field');
      if (f && e.target.value !== '' && !f.matches('fieldset')) validateField(f);
    });
    form.addEventListener('change', function (e) { var f = e.target.closest('.field'); if (f && f.classList.contains('is-invalid')) validateField(f); });
    window.addEventListener('pagehide', function () { if (started && !submitted) OCO.track('form_abandon', { form: type }); });

    function showSummary(items) {
      var list = $('ul', summary);
      list.innerHTML = '';
      items.forEach(function (x) {
        var li = document.createElement('li');
        if (x.target) {
          var a = document.createElement('a');
          a.href = '#' + x.target.id; a.textContent = x.m;
          a.addEventListener('click', function (ev) { ev.preventDefault(); x.target.focus(); });
          li.appendChild(a);
        } else li.textContent = x.m;
        list.appendChild(li);
      });
      summary.hidden = false; summary.focus();
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var errors = [];
      $$('.field', form).forEach(function (f) { var m = validateField(f); if (m) errors.push({ f: f, m: m }); });
      if (errors.length) {
        showSummary(errors.map(function (x) { return { target: $('input:not([type="hidden"]), select, textarea', x.f), m: x.m }; }));
        OCO.track('form_error', { form: type, fields: errors.map(function (x) { return $('input, select, textarea', x.f).name; }).join(',') });
        return;
      }
      summary.hidden = true;
      var data = {};
      new FormData(form).forEach(function (v, k) {
        if (data[k] !== undefined) data[k] = [].concat(data[k], v); else data[k] = v;
      });
      data.fillMs = Math.round(performance.now() - Number(form.getAttribute('data-opened')));
      submit.disabled = true; submit.classList.add('is-loading');
      var label = $('span', submit); var orig = label.textContent; label.textContent = submit.getAttribute('data-loading-label');
      status.textContent = 'Sending your request…';

      fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().then(function (j) { return { status: r.status, body: j }; }); })
        .then(function (res) {
          if (res.status === 200 && res.body.ok) {
            submitted = true;
            OCO.track('form_submit', { form: type, route: res.body.route, asset: data.asset || undefined });
            if (rememberInput && rememberInput.checked && data.email) {
              profile = { email: data.email, fullName: data.fullName || (profile && profile.fullName) || '', company: data.company || (profile && profile.company) || '', savedAt: new Date().toISOString() };
              store.set(PROFILE_KEY, profile);
            } else if (rememberInput && !rememberInput.checked) OCO.forgetProfile();
            status.textContent = '';
            form.classList.add('is-sent');
            var ok = $('.form__success', form); ok.hidden = false;
            if (res.body.reference) { var ref = $('.form__ref', ok); ref.hidden = false; $('[data-ref]', ref).textContent = res.body.reference; }
            ok.focus();
            if (res.body.download) form.dispatchEvent(new CustomEvent('oco:download', { bubbles: true, detail: res.body.download }));
          } else if (res.status === 422 && res.body.errors) {
            var items = [];
            Object.keys(res.body.errors).forEach(function (k) {
              var el = form.querySelector('[name="' + k + '"]:not([type="hidden"])');
              var fieldEl = el && el.closest('.field');
              if (fieldEl) {
                fieldEl.hidden = false; if (known) known.hidden = true;   // reveal a profiled field the server rejected
                setError(fieldEl, res.body.errors[k]);
                items.push({ target: el, m: res.body.errors[k] });
              } else items.push({ target: null, m: res.body.errors[k] });
            });
            status.textContent = '';
            showSummary(items);
            OCO.track('form_error', { form: type, fields: Object.keys(res.body.errors).join(','), server: true });
          } else if (res.status === 429) {
            status.innerHTML = ''; status.appendChild(errorBox('Too many attempts', 'Please wait a minute and try again.'));
          } else { throw new Error('bad response'); }
        })
        .catch(function () {
          status.innerHTML = '';
          status.appendChild(errorBox('We could not send your request', 'Check your connection and try again. Your answers are still in the form.'));
          OCO.track('form_error', { form: type, network: true });
        })
        .then(function () { submit.disabled = false; submit.classList.remove('is-loading'); label.textContent = orig; });
    });
  });

  function errorBox(title, body) {
    var d = document.createElement('div'); d.className = 'alert alert--error'; d.setAttribute('role', 'alert');
    var t = document.createElement('p'); t.className = 'alert__title'; t.textContent = title;
    var p = document.createElement('p'); p.textContent = body;
    var w = document.createElement('div'); w.appendChild(t); w.appendChild(p); d.appendChild(w);
    return d;
  }

  // ---- download gate
  var dlg = document.getElementById('download-dialog');
  if (!dlg) return;
  var dlForm = $('[data-lead-form="download"]', dlg);
  var ready = $('.download-ready', dlg);
  $$('[data-download-gate]').forEach(function (b) {
    // The gate may be a link to a no-JS fallback page; with JS it opens the dialog instead.
    b.addEventListener('click', function (e) {
      e.preventDefault();
      var id = b.getAttribute('data-download-gate');
      $('[data-asset-title]', dlg).textContent = b.getAttribute('data-asset-title');
      dlForm.classList.remove('is-sent');
      $('.form__success', dlForm).hidden = true;
      ready.hidden = true;
      // Every opening starts with the consent boxes unticked and no stale errors (QA D7).
      $$('input[type="checkbox"]', dlForm).forEach(function (x) { if (!x.hasAttribute('data-remember-input')) x.checked = false; });
      $$('.field', dlForm).forEach(function (f) { setError(f, ''); });
      var sum = $('.form__summary', dlForm); if (sum) sum.hidden = true;
      dlForm.querySelector('[name="asset"]').value = id;
      OCO.openDialog('download-dialog', b);
    });
  });
  dlg.addEventListener('oco:download', function (e) {
    var a = $('[data-download-link]', ready);
    a.href = e.detail.url; a.setAttribute('data-asset', e.detail.id);
    ready.hidden = false; a.focus();
  });
});
