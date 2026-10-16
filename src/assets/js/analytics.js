// Consent-gated analytics. Events are pushed to window.dataLayer (GTM/GA4
// compatible) and sent to the configured collector ONLY after the visitor
// accepts analytics. Before consent, nothing leaves the browser.
// Debug: add ?debug=analytics to the URL to log events to the console.
(function () {
  var CONSENT_KEY = 'ommo-consent';
  var EVENTS = ['page_view', 'cta_click', 'nav_click', 'outbound_click', 'form_start', 'form_submit', 'form_error', 'form_abandon',
    'download_request', 'download_complete', 'case_view', 'case_read_75', 'case_card_click', 'case_filter', 'solution_tile_click',
    'video_open', 'diagram_interact', 'faq_toggle', 'rfp_hub_view', 'scroll_depth', 'consent_update', 'offer_panel_open'];
  var CONSENT_MAX_AGE = 365 * 24 * 60 * 60 * 1000;   // ask again after 12 months
  var debug = /[?&]debug=analytics/.test(location.search);
  var queue = [];
  window.dataLayer = window.dataLayer || [];
  // Consent Mode default, set before any tag manager could load. No tags are
  // loaded today and nothing in dataLayer leaves the browser; this only means a
  // future, approved GTM container starts from "denied".
  function gtag() { window.dataLayer.push(arguments); }
  gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', wait_for_update: 500 });
  // Query strings and fragments can carry personal data (emails, campaign ids): never pass them on.
  var bare = function (u) { return u ? String(u).split(/[?#]/)[0] : u; };

  // Global Privacy Control (navigator.globalPrivacyControl, sent as Sec-GPC: 1) is an analytics opt-out:
  // it counts as "denied" whatever was stored, so the banner is not shown and nothing is sent.
  var gpc = navigator.globalPrivacyControl === true;
  if (gpc) document.documentElement.setAttribute('data-gpc', '1');
  function consent() {
    if (gpc) return 'denied';
    var c = store.get(CONSENT_KEY);
    var version = document.body.getAttribute('data-consent-version');
    if (!c || c.version !== version) return null;
    if (c.at && Date.now() - Date.parse(c.at) > CONSENT_MAX_AGE) return null;
    return c.analytics;
  }
  function send(batch) {
    var url = document.body.getAttribute('data-collector');
    if (!url || !batch.length) return;
    var body = JSON.stringify({ events: batch });
    if (navigator.sendBeacon) navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }));
    else fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }).catch(function () {});
  }
  function track(name, params) {
    if (EVENTS.indexOf(name) === -1) { if (debug) console.warn('[analytics] unknown event', name); return; }
    var evt = Object.assign({ event: name, page: location.pathname, ts: new Date().toISOString() }, params || {});
    if (debug) console.info('[analytics]', name, evt, 'consent=' + consent());
    if (consent() === 'granted') { window.dataLayer.push(evt); send([evt]); }
    else if (consent() === null) queue.push(evt);   // held in memory only until a choice is made
  }
  var opener = null;    // the "Cookie settings" button that reopened the banner, if any
  function setConsent(choice) {
    store.set(CONSENT_KEY, { analytics: choice, version: document.body.getAttribute('data-consent-version'), at: new Date().toISOString() });
    gtag('consent', 'update', { analytics_storage: choice === 'granted' ? 'granted' : 'denied' });
    if (choice === 'granted') { queue.forEach(function (e) { window.dataLayer.push(e); }); send(queue); }
    queue = [];
    track('consent_update', { analytics: choice });
    var banner = $('[data-consent]');
    if (banner) {
      var hadFocus = banner.contains(document.activeElement);
      banner.hidden = true;
      document.documentElement.classList.remove('has-consent-banner');
      document.documentElement.style.scrollPaddingBottom = '';
      document.documentElement.style.removeProperty('--consent-h');
      // Do not drop focus to <body>: go back to the opener, or on to the page content.
      if (hadFocus) { var to = opener && document.contains(opener) ? opener : $('#main'); if (to) to.focus({ preventScroll: true }); }
    }
    opener = null;
  }
  // While the banner is visible, reserve its height so focused controls are not hidden behind it.
  // --consent-h also pads the end of the page by the same amount, so the last footer links can
  // scroll clear of the banner (WCAG 2.4.11; UX P1-1).
  // No layout read at start-up (perf R2): the CSS defaults (v4-platform.css: 220px / 240px) hold
  // for the first paint; a ResizeObserver reports the banner's real height after layout (no forced
  // reflow) and the value is written in the next frame, so it never invalidates the first paint.
  // The observer also follows later size changes (resize, zoom, text wrap).
  var fitObserver = null, fitFrame = 0, bannerH = 0;
  // Short viewports (400% zoom): the banner is in the normal flow (v4-platform.css), so nothing is reserved.
  var inFlow = window.matchMedia ? window.matchMedia('(max-height: 480px)') : { matches: false };
  function applyFit(banner) {
    fitFrame = 0;
    if (banner.hidden || !bannerH) return;
    if (inFlow.matches) { document.documentElement.style.scrollPaddingBottom = ''; document.documentElement.style.removeProperty('--consent-h'); return; }
    var h = (bannerH + 24) + 'px';
    document.documentElement.style.scrollPaddingBottom = h;
    document.documentElement.style.setProperty('--consent-h', h);
  }
  function showBanner(banner) {
    banner.hidden = false;
    document.documentElement.classList.add('has-consent-banner');
    if (fitObserver) { requestAnimationFrame(function () { applyFit(banner); }); return; }
    if (window.ResizeObserver) {
      fitObserver = new ResizeObserver(function (entries) {
        var e = entries[entries.length - 1], b = e.borderBoxSize && (e.borderBoxSize[0] || e.borderBoxSize);
        var h = Math.round(b && b.blockSize != null ? b.blockSize : e.target.getBoundingClientRect().height);
        if (!h) return;   // hidden
        bannerH = h;
        if (!fitFrame) fitFrame = requestAnimationFrame(function () { applyFit(banner); });
      });
      fitObserver.observe(banner);
    } else {
      // Old browsers: measure after the first paint.
      var fit = function () { if (!banner.hidden) { bannerH = banner.offsetHeight; applyFit(banner); } };
      requestAnimationFrame(function () { setTimeout(fit, 0); });
      window.addEventListener('resize', fit, { passive: true });
      fitObserver = true;
    }
  }
  OMMO.track = track;
  OMMO.setConsent = setConsent;
  OMMO.consent = consent;

  onReady(function () {
    var banner = $('[data-consent]');
    if (banner && consent() === null) showBanner(banner);
    $$('[data-consent-choice]').forEach(function (b) { b.addEventListener('click', function () { setConsent(b.getAttribute('data-consent-choice')); }); });
    $$('[data-consent-open]').forEach(function (b) { b.addEventListener('click', function () { if (banner) { opener = b; showBanner(banner); var btn = $('[data-consent-choice]', banner); if (btn) btn.focus(); } }); });

    track('page_view', { title: document.title, referrer: bare(document.referrer) || null, page_type: document.body.getAttribute('data-page') });
    var pageType = document.body.getAttribute('data-page');
    if (pageType === 'case') track('case_view', { case: ($('[data-case-slug]') || {}).getAttribute ? $('[data-case-slug]').getAttribute('data-case-slug') : null });
    if (pageType === 'rfp') track('rfp_hub_view');

    // Declarative click tracking: data-track="event" plus data-* params.
    document.addEventListener('click', function (e) {
      var el = e.target.closest('[data-track]');
      if (el) {
        var p = {};
        ['cta', 'case', 'solution', 'asset', 'video'].forEach(function (k) { var v = el.getAttribute('data-' + k); if (v) p[k] = v; });
        p.label = (el.textContent || '').trim().slice(0, 80);
        track(el.getAttribute('data-track'), p);
      }
      var a = e.target.closest('a[href]');
      if (a && a.host && a.host !== location.host) track('outbound_click', { url: bare(a.href) });
      if (a && a.closest('.nav, .mega, .drawer')) track('nav_click', { label: (a.textContent || '').trim().slice(0, 80), href: bare(a.getAttribute('href')) });
    });
    $$('[data-track-toggle]').forEach(function (d) {
      d.addEventListener('toggle', function () { if (d.open) track(d.getAttribute('data-track-toggle'), { label: ($('summary', d).textContent || '').trim().slice(0, 80) }); });
    });

    // Scroll depth (25/50/75/100) and case-study 75% read.
    var marks = [25, 50, 75, 100], fired = {};
    var onScroll = function () {
      var h = document.documentElement;
      var pct = Math.round(((h.scrollTop + window.innerHeight) / h.scrollHeight) * 100);
      marks.forEach(function (m) {
        if (pct >= m && !fired[m]) { fired[m] = true; track('scroll_depth', { percent: m }); if (m === 75 && pageType === 'case') track('case_read_75'); }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
  });
})();
