// Diagram kit: a short fade-in and "Show as list" (reduced-motion safe). Owned by the diagram squad.
// 1. "Show as list": every kit figure has a hidden button; this script shows it and toggles the
//    text equivalent on phones (aria-expanded). Without this script the list is visible on phones.
// 2. Fade-in (one short fade per drawing, v5-kit.css): arms a figure only when motion is allowed and IntersectionObserver exists; without
//    this script, with reduced motion, or in print, every drawing shows complete. Each figure plays once.
(function () {
  var figs = document.querySelectorAll('[data-k-draw]');
  if (!figs.length) return;
  Array.prototype.forEach.call(figs, function (f) {
    var b = f.querySelector('.k-listbtn');
    if (!b) return;
    f.classList.add('k-js');
    b.hidden = false;
    b.addEventListener('click', function () {
      var open = f.classList.toggle('k-list-open');
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.textContent = open ? 'Hide list' : 'Show as list';
    });
  });

  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  function show(f) { f.classList.add('is-in'); }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      // A figure scrolled past (top above the view) is completed too, so a fast scroll never leaves one undrawn.
      if (!en.isIntersecting && en.boundingClientRect.top >= 0) return;
      var f = en.target;
      requestAnimationFrame(function () { show(f); });
      io.unobserve(f);
    });
  }, { threshold: 0, rootMargin: '0px 0px -10% 0px' });
  var armed = [];
  Array.prototype.forEach.call(figs, function (f) {
    // A figure already in view on load is shown at once (no flash of an empty frame).
    var r = f.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.9 && r.bottom > 0) return;
    f.classList.add('k-armed');
    armed.push(f);
    io.observe(f);
  });
  // Print and save-as-PDF: complete every drawing first (the print stylesheet is a second guard).
  window.addEventListener('beforeprint', function () { armed.forEach(show); });
})();
