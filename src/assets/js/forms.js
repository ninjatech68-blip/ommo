// Lead forms: inline validation, error summary, opt-in progressive profiling,
// async submission with loading / success / error states, analytics.
onReady(function () {
  // Name, email and company are kept on this device only when the visitor ticks
  // "Remember my details", and only for 90 days. Role and free text are never stored.
  var PROFILE_KEY = 'ommo-profile';
  var PROFILE_TTL = 90 * 24 * 60 * 60 * 1000;
  var PROFILE_FIELDS = ['fullName', 'email', 'company'];
  var profile = (function () {
    var p = store.get(PROFILE_KEY);
    if (!p || !p.email || !p.savedAt || Date.now() - Date.parse(p.savedAt) > PROFILE_TTL) { if (p) store.del(PROFILE_KEY); return null; }
    return p;
  })();
  OMMO.forgetProfile = function () { store.del(PROFILE_KEY); profile = null; };

  // Contact attribution (final round, with Squad C): contact links carry only ?topic= in the URL; where the click
  // came from is in data-contact-src / -case / -industry / -role. A click on such a link keeps them for this tab
  // (sessionStorage, replaced on every contact-link click, so an old context never sticks to a new one), and the
  // form fills its hidden fields from them below. Old ?src= style links still work and win.
  var CTX_KEY = 'ommo-contact-ctx', CTX_FIELDS = ['src', 'case', 'industry', 'role'], SLUG = /^[a-z0-9-]{1,80}$/;
  function keepContext(e) {
    var a = e.target && e.target.closest && e.target.closest('a[href^="/contact/"]');
    if (!a) return;
    var c = {};
    CTX_FIELDS.forEach(function (k) { var v = (a.getAttribute('data-contact-' + k) || '').toLowerCase(); if (SLUG.test(v)) c[k] = v; });
    try { sessionStorage.setItem(CTX_KEY, JSON.stringify(c)); } catch (err) { /* storage blocked: the URL topic still applies */ }
  }
  document.addEventListener('click', keepContext, true);
  document.addEventListener('auxclick', keepContext, true);
  // Only after a same-site click through: a visitor who types /contact/ or arrives from outside gets no stored context.
  var fromSite = false; try { fromSite = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (err) { /* no referrer */ }
  var savedContext = !fromSite ? {} : (function () { try { return JSON.parse(sessionStorage.getItem(CTX_KEY) || '{}') || {}; } catch (err) { return {}; } })();

  var MESSAGES = {
    valueMissing: function (el, label) { if (el.getAttribute('data-required-msg')) return el.getAttribute('data-required-msg'); return el.type === 'checkbox' ? (el.name === 'privacy' ? 'Please confirm you have read the Privacy Policy so we can respond.' : 'Please confirm to continue.') : el.tagName === 'SELECT' ? 'Choose ' + label.toLowerCase() + '.' : 'Enter your ' + label.toLowerCase() + '.'; },
    typeMismatch: function () { return 'Enter an email address in the format name@company.com.'; },
    tooShort: function (el) { return 'Use at least ' + el.minLength + ' characters.'; },
    tooLong: function (el) { return 'Use ' + el.maxLength + ' characters or fewer.'; },
    patternMismatch: function () { return 'Enter a valid phone number, using digits and + ( ) - . only.'; }
  };
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  // ---- bot check: proof of work (server/bot-check.mjs). The server issues a signed, short-lived
  // challenge; we find a nonce so SHA-256("<challenge>:<nonce>") starts with `difficulty` zero bits
  // (about 65,000 tries, 0.1-0.3 s), in short slices so the page stays responsive. Without
  // JavaScript the forms still submit; the server then flags the request for review.
  var POW = (function () {
    var K = new Int32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
    var W = new Int32Array(64);
    // Leading zero bits of SHA-256 of an ASCII string of at most 55 characters (one block).
    function lz(s) {
      var n = s.length, i, x, y, t1, t2;
      for (i = 0; i < 16; i++) W[i] = 0;
      for (i = 0; i < n; i++) W[i >> 2] |= s.charCodeAt(i) << (24 - (i & 3) * 8);
      W[n >> 2] |= 0x80 << (24 - (n & 3) * 8);
      W[15] = n * 8;
      for (i = 16; i < 64; i++) {
        x = W[i - 15]; y = W[i - 2];
        W[i] = (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + W[i - 16] + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10)) + W[i - 7] | 0;
      }
      var a = 0x6a09e667 | 0, b = 0xbb67ae85 | 0, c = 0x3c6ef372 | 0, d = 0xa54ff53a | 0, e = 0x510e527f | 0, f = 0x9b05688c | 0, g = 0x1f83d9ab | 0, h = 0x5be0cd19 | 0;
      for (i = 0; i < 64; i++) {
        t1 = h + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i] + W[i] | 0;
        t2 = (((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c)) | 0;
        h = g; g = f; f = e; e = d + t1 | 0; d = c; c = b; b = a; a = t1 + t2 | 0;
      }
      var h0 = a + 0x6a09e667 | 0;
      return h0 !== 0 ? Math.clz32(h0) : 32 + Math.clz32(b + (0xbb67ae85 | 0) | 0);
    }
    function solve(challenge, difficulty) {
      return new Promise(function (resolve) {
        var prefix = challenge + ':', n = 0;
        if (prefix.length > 47 || !(difficulty > 0 && difficulty < 29)) return resolve(null);
        (function slice() {
          var stop = performance.now() + 12;
          while (performance.now() < stop) {
            for (var k = 0; k < 1000; k++, n++) { if (lz(prefix + n) >= difficulty) return resolve(prefix + n); }
            if (n > 99999999) return resolve(null);
          }
          setTimeout(slice, 0);
        })();
      });
    }
    // Resolves to "<challenge>:<nonce>", or '' when the challenge cannot be fetched (the form is
    // then sent without it and flagged for review, never blocked).
    function get(purpose) {
      return fetch('/api/pow?for=' + purpose, { headers: { Accept: 'application/json' }, cache: 'no-store', credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { return j && j.challenge ? solve(j.challenge, j.difficulty) : null; })
        .then(function (t) { return t || ''; }, function () { return ''; });
    }
    // One proof per submission attempt, started early (first focus) so it is ready by submit.
    function holder(purpose) {
      var p = null, at = 0;
      return {
        warm: function () { if (!p || Date.now() - at > 20 * 60 * 1000) { at = Date.now(); p = get(purpose); } },
        take: function () { this.warm(); var q = p; p = null; return q; }
      };
    }
    return { holder: holder };
  })();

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
    var pow = POW.holder('lead');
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
      if (!SLUG.test(v)) v = String(savedContext[h.getAttribute('data-from-query')] || '').toLowerCase();
      if (SLUG.test(v)) h.value = v;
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
      OMMO.forgetProfile(); known.hidden = true;
      if (rememberInput) rememberInput.checked = false;
      $$('[data-known]', form).forEach(function (f) { f.hidden = false; var el = $('input, select', f); el.value = ''; });
      var first = $('[data-known] input', form); if (first) first.focus();
    });

    // Character counters: hidden until the text reaches 80% of the limit.
    $$('textarea[maxlength]', form).forEach(function (t) {
      var out = $('[data-count]', t.parentNode);
      var box = out && out.parentNode;
      t.addEventListener('input', function () {
        if (!out) return;
        out.textContent = t.value.length;
        box.hidden = t.value.length < t.maxLength * 0.8;
      });
    });

    form.addEventListener('focusin', function () { pow.warm(); if (!started) { started = true; OMMO.track('form_start', { form: type }); } });
    form.addEventListener('focusout', function (e) {
      var f = e.target.closest('.field');
      if (f && e.target.value !== '' && !f.matches('fieldset')) validateField(f);
    });
    form.addEventListener('change', function (e) { var f = e.target.closest('.field'); if (f && f.classList.contains('is-invalid')) validateField(f); });
    window.addEventListener('pagehide', function () { if (started && !submitted) OMMO.track('form_abandon', { form: type }); });

    function showSummary(items) {
      var list = $('ul', summary);
      list.textContent = '';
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
        OMMO.track('form_error', { form: type, fields: errors.map(function (x) { return $('input, select, textarea', x.f).name; }).join(',') });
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

      // Each attempt carries a fresh proof of work; a stale or used one (422 retry: 'pow') is replaced once.
      function post(retried) {
        return pow.take().then(function (token) {
          data.pow = token;
          return fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
        }).then(function (r) { return r.json().then(function (j) { return { status: r.status, body: j }; }); })
          .then(function (res) { return res.status === 422 && res.body.retry === 'pow' && !retried ? post(true) : res; });
      }
      post(false)
        .then(function (res) {
          if (res.status === 200 && res.body.ok) {
            submitted = true;
            OMMO.track('form_submit', { form: type, route: res.body.route, asset: data.asset || undefined });
            if (rememberInput && rememberInput.checked && data.email) {
              profile = { email: data.email, fullName: data.fullName || (profile && profile.fullName) || '', company: data.company || (profile && profile.company) || '', savedAt: new Date().toISOString() };
              store.set(PROFILE_KEY, profile);
            } else if (rememberInput && !rememberInput.checked) OMMO.forgetProfile();
            status.textContent = '';
            form.classList.add('is-sent');
            var ok = $('.form__success', form); ok.hidden = false;
            if (res.body.reference) { var ref = $('.form__ref', ok); ref.hidden = false; $('[data-ref]', ref).textContent = res.body.reference; }
            // The message looked like a side effect or health data: say this form is not a safety-reporting channel.
            var review = $('[data-review-notice]', ok); if (review) review.hidden = res.body.review !== 'sensitive';
            ok.focus();
            if (res.body.download) form.dispatchEvent(new CustomEvent('ommo:download', { bubbles: true, detail: res.body.download }));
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
            OMMO.track('form_error', { form: type, fields: Object.keys(res.body.errors).join(','), server: true });
          } else if (res.status === 429) {
            status.textContent = ''; status.appendChild(errorBox('Too many attempts', 'Please wait a minute and try again.'));
          } else { throw new Error('bad response'); }
        })
        .catch(function () {
          status.textContent = '';
          status.appendChild(errorBox('We could not send your request', 'Check your connection and try again. Your answers are still in the form.'));
          OMMO.track('form_error', { form: type, network: true });
        })
        .then(function () { submit.disabled = false; submit.classList.remove('is-loading'); label.textContent = orig; if (!submitted) pow.warm(); });
    });
  });

  function errorBox(title, body) {
    var d = document.createElement('div'); d.className = 'alert alert--error'; d.setAttribute('role', 'alert');
    var t = document.createElement('p'); t.className = 'alert__title'; t.textContent = title;
    var p = document.createElement('p'); p.textContent = body;
    var w = document.createElement('div'); w.appendChild(t); w.appendChild(p); d.appendChild(w);
    return d;
  }

  // ---- partner sign-in (a plain form posting to /partner/login): add a proof of work before it is sent.
  // If it is not ready within 4 s the form is sent without it (a stricter rate limit applies then).
  $$('form[data-partner-signin]').forEach(function (f) {
    var pp = POW.holder('partner');
    var sending = false;
    var field = f.querySelector('input[name="pow"]');
    if (!field) { field = document.createElement('input'); field.type = 'hidden'; field.name = 'pow'; f.appendChild(field); }
    f.addEventListener('focusin', function () { pp.warm(); });
    f.addEventListener('submit', function (e) {
      if (sending) return;
      e.preventDefault();
      sending = true;
      var btn = $('button[type="submit"]', f); if (btn) btn.disabled = true;
      var done = false;
      var go = function (token) { if (done) return; done = true; field.value = token || ''; f.submit(); };
      setTimeout(function () { go(''); }, 4000);
      pp.take().then(go, function () { go(''); });
    });
  });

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
      OMMO.openDialog('download-dialog', b);
    });
  });
  dlg.addEventListener('ommo:download', function (e) {
    var a = $('[data-download-link]', ready);
    a.href = e.detail.url; a.setAttribute('data-asset', e.detail.id);
    ready.hidden = false; a.focus();
  });
});
