// Diagram kit v2: start the draw-on when a drawing enters the view (reduced-motion safe). Owned by the diagram squad.
// Arms a figure only when motion is allowed and IntersectionObserver exists; without this script,
// or with reduced motion, every drawing shows complete. Each figure plays once.
(function () {
  var figs = document.querySelectorAll('[data-k-draw]');
  if (!figs.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var f = en.target;
      requestAnimationFrame(function () { f.classList.add('is-in'); });
      io.unobserve(f);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
  Array.prototype.forEach.call(figs, function (f) {
    // A figure already in view on load is shown at once (no flash of an empty frame).
    var r = f.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.9 && r.bottom > 0) return;
    f.classList.add('k-armed');
    io.observe(f);
  });
})();
