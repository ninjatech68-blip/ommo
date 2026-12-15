// Case-study library filter. All cards are in the HTML (crawlable, works
// without JS); this progressively hides non-matching cards and keeps the URL
// in sync so filtered views can be shared by sales.
onReady(function () {
  var form = $('[data-case-filter]');
  if (!form) return;
  var cards = $$('[data-results] .case-tile');
  var count = $('[data-results-count]');
  var empty = $('[data-empty]');
  var selects = $$('[data-filter]', form);
  var params = new URLSearchParams(location.search);
  // Shared links made before the 8 Oct 2026 repositioning use retired service values.
  // Same map as LEGACY_TOPIC_ALIASES in src/lib/form-schema.mjs (a unit test keeps them equal).
  var SERVICE_ALIASES = { 'audience-journey-strategy': 'omnichannel-strategy-orchestration', 'measurement-analytics': 'omnichannel-strategy-orchestration', 'content-mlr-operations': 'campaign-operations', 'field-virtual-engagement': 'omnichannel-activation', 'platform-integration-automation': 'marketing-operations' };
  selects.forEach(function (s) {
    var v = params.get(s.name);
    if (v && s.name === 'service' && Object.prototype.hasOwnProperty.call(SERVICE_ALIASES, v)) v = SERVICE_ALIASES[v];
    if (v) s.value = v;
  });

  function apply(fromUser) {
    var f = {}; selects.forEach(function (s) { if (s.value) f[s.name] = s.value; });
    var shown = 0;
    cards.forEach(function (card) {
      var ok = (!f.service || card.getAttribute('data-services').split(' ').indexOf(f.service) !== -1) &&
        (!f.therapy || card.getAttribute('data-therapy') === f.therapy) &&
        (!f.stage || card.getAttribute('data-stage') === f.stage) &&
        (!f.industry || card.getAttribute('data-industry') === f.industry);
      card.hidden = !ok;
      if (ok) shown++;
    });
    var active = Object.keys(f).length;
    count.textContent = active ? 'Showing ' + shown + ' of ' + cards.length + ' case studies' : 'Showing all ' + cards.length + ' case studies';
    empty.hidden = shown !== 0;
    var q = new URLSearchParams(f).toString();
    history.replaceState(null, '', location.pathname + (q ? '?' + q : ''));
    if (fromUser) OMMO.track('case_filter', Object.assign({ results: shown }, f));
    if (activeEl) activeEl.textContent = active ? ' (' + active + ')' : '';
  }

  // Phones and tablets: the filters fold behind one button so the first results show on the first
  // screens; they start open when a shared link already sets a filter. Wider screens always show them.
  var toggle = $('[data-filter-toggle]');
  var activeEl = toggle && $('[data-filter-active]', toggle);
  var narrow = window.matchMedia('(max-width: 63.99em)');
  function setOpen(on) { form.hidden = !on; toggle.setAttribute('aria-expanded', on ? 'true' : 'false'); }
  function fit() {
    if (!toggle) return;
    toggle.hidden = !narrow.matches;
    if (!narrow.matches) { form.hidden = false; return; }
    setOpen(selects.some(function (s) { return s.value; }));
  }
  if (toggle) {
    toggle.addEventListener('click', function () {
      var on = form.hidden; setOpen(on);
      if (on) selects[0].focus();
    });
    if (narrow.addEventListener) narrow.addEventListener('change', fit);
  }
  form.addEventListener('change', function () { apply(true); });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  $$('[data-filter-reset]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); selects.forEach(function (s) { s.value = ''; }); apply(true); selects[0].focus(); });
  });
  apply(false);
  fit();
});
