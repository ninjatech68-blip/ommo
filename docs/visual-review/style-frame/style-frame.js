// Style frame: arms the draw-on motion of the redrawn diagrams and plays it once as each enters view.
// Without this file, or with reduced motion, every drawing shows complete.
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var els = document.querySelectorAll('.sf-draw');
  document.documentElement.classList.add('js-armed');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.25 });
  els.forEach(function (el) { io.observe(el); });
})();
