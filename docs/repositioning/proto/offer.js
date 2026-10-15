// ---- offer panels: single-open accordion (docs/repositioning/02-offer-component-spec.md)
// Port: paste this block into src/assets/js/ui.js (it uses $, $$, onReady, OMMO.track from core.js/analytics.js).
// Markup ships every group open and every button aria-expanded="true", so without JS all content is readable.
onReady(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var stacked = window.matchMedia('(max-width: 63.99em)');

  $$('[data-offer]').forEach(function (root) {
    var items = $$('.offer__item', root);
    var btns = items.map(function (it) { return $('.offer__trigger', it); });
    var panels = btns.map(function (b) { return document.getElementById(b.getAttribute('aria-controls')); });
    var evt = root.getAttribute('data-track-open');
    var current = -1;

    // A hash may name the group (#offer-growth), its panel or its button.
    function indexFromHash() {
      var h = location.hash.slice(1);
      if (!h) return -1;
      for (var i = 0; i < items.length; i++) if (items[i].id === h || panels[i].id === h || btns[i].id === h) return i;
      return -1;
    }

    function open(idx, opts) {
      opts = opts || {};
      items.forEach(function (it, i) {
        var on = i === idx;
        it.classList.toggle('is-open', on);
        btns[i].setAttribute('aria-expanded', String(on));
        // Single-open group: the open header cannot collapse its own panel (APG accordion).
        if (on) btns[i].setAttribute('aria-disabled', 'true'); else btns[i].removeAttribute('aria-disabled');
        panels[i].hidden = !on;
      });
      var changed = idx !== current;
      current = idx;
      if (!changed) return;
      if (opts.track && evt && OMMO.track) OMMO.track(evt, { group: btns[idx].getAttribute('data-group'), position: idx + 1, method: opts.track });
      if (opts.updateHash && history.replaceState) history.replaceState(null, '', '#' + items[idx].id);
      // Stacked layout: closing a long panel above can push the new header off screen; bring it back.
      if (opts.reveal && stacked.matches) {
        var top = btns[idx].getBoundingClientRect().top;
        if (top < 96 || top > window.innerHeight - 80) items[idx].scrollIntoView({ block: 'start', behavior: reduce.matches ? 'auto' : 'smooth' });
      }
    }

    var start = indexFromHash();
    var initial = start > -1 ? start : Math.max(0, items.findIndex(function (it) { return it.classList.contains('is-open'); }));
    open(initial);
    root.setAttribute('data-offer-ready', '');
    if (start > -1) items[start].scrollIntoView({ block: 'start' });   // layout changed under the browser's own fragment scroll

    btns.forEach(function (b, i) {
      b.addEventListener('click', function (e) {
        if (i === current) return;
        // e.detail is 0 when Enter/Space activated the button.
        open(i, { track: e.detail === 0 ? 'key' : 'click', updateHash: true, reveal: true });
      });
      // Optional APG accordion keys: move focus between headers, do not open.
      b.addEventListener('keydown', function (e) {
        var k = e.key, n = -1, last = btns.length - 1;
        if (k === 'ArrowDown' || k === 'ArrowRight') n = i === last ? 0 : i + 1;
        else if (k === 'ArrowUp' || k === 'ArrowLeft') n = i === 0 ? last : i - 1;
        else if (k === 'Home') n = 0;
        else if (k === 'End') n = last;
        if (n > -1) { e.preventDefault(); btns[n].focus(); }
      });
    });

    window.addEventListener('hashchange', function () {
      var i = indexFromHash();
      if (i > -1) { open(i, { track: 'hash' }); items[i].scrollIntoView({ block: 'start', behavior: reduce.matches ? 'auto' : 'smooth' }); }
    });
  });
});
