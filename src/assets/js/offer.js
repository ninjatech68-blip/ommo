// ---- What we do operations map (src/templates/offer.mjs, v4-offer.css)
// The map is static: every lane is visible and #<prefix>-<group> anchors are the lane ids, so the
// browser scrolls to them and CSS :target lights the lane up. This script only maps the older hash
// forms (the bare group id, #growth, and #offer-<group>, QA D4) to the lane on this page, and marks
// the map ready. No scroll listeners, no layout reads on scroll.
onReady(function () {
  var root = document.querySelector('[data-offer]');
  if (!root) return;
  var prefix = root.getAttribute('data-offer-prefix') || 'offer';
  function resolve() {
    var h = location.hash.slice(1);
    if (!h) return;
    try { h = decodeURIComponent(h); } catch (e) { /* keep raw */ }
    if (document.getElementById(h)) return;
    var g = h.replace(/^offer-/, '');
    var lane = root.querySelector('[data-group="' + g.replace(/[^a-z0-9-]/gi, '') + '"]');
    if (!lane) return;
    // Rewrite the URL to the lane id so :target applies, then land on it.
    if (history.replaceState) history.replaceState(history.state, '', '#' + prefix + '-' + g);
    lane.scrollIntoView({ block: 'start' });
    lane.classList.add('is-target');
  }
  resolve();
  window.addEventListener('hashchange', resolve);
  root.setAttribute('data-offer-ready', '');
});
