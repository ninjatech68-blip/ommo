// Diagram kit v2: phone drawing, draw-on and "Show as list" (reduced-motion safe). Owned by the diagram squad.
// 1. Phone drawing: only the desktop drawing is in the document; the designed phone drawing ships
//    inert in <template class="k-tpl">. Below 64em this script swaps it in (one SVG in the DOM at a
//    time) and swaps the desktop one back for print. Without this script phones show the text list.
// 2. "Show as list": every kit figure has a hidden button; this script shows it and toggles the
//    text equivalent on phones (aria-expanded). Without this script the list is visible on phones.
// 3. Draw-on (desktop only): the whole <svg> fades in as one composited layer (opacity only, 0.3 s,
//    v5-kit.css), so scrolling past it never repaints the figure. Armed only at >= 64em
//    with motion allowed and IntersectionObserver present; phones, no JS, reduced motion and print
//    show every drawing complete. Each figure plays once.
// Perf fix (27 Nov 2026): no layout reads at startup at all. Which figures start below the view comes from
// IntersectionObserver's first report (computed in the rendering step, never forced), and only those are
// armed, so arming is invisible and a figure already in view never flashes empty. All startup writes
// (phone swap, list buttons) run in one pass with no read in between.
(function () {
  var figs = document.querySelectorAll('[data-k-draw]');
  if (!figs.length) return;
  var mm = window.matchMedia;
  var phone = mm('(max-width: 63.99em)');
  var motion = !phone.matches && 'IntersectionObserver' in window && !mm('(prefers-reduced-motion: reduce)').matches;
  var list = Array.prototype.slice.call(figs);

  // ---- startup writes (no layout reads) ----
  var twins = list.map(function (f) {
    var frame = f.querySelector('.k-frame');
    var tpl = frame && frame.querySelector('template.k-tpl');
    var d = frame && frame.querySelector('.k-svg--d');
    return tpl && d ? { frame: frame, tpl: tpl, d: d, m: null } : null;
  });
  // usePhone(true) puts the phone drawing in place of the desktop one; false restores the desktop drawing.
  function usePhone(on) {
    twins.forEach(function (t) {
      if (!t) return;
      if (on && t.d.parentNode) {
        if (!t.m) t.m = t.tpl.content.firstElementChild.cloneNode(true);
        t.frame.replaceChild(t.m, t.d);
      } else if (!on && t.m && t.m.parentNode) t.frame.replaceChild(t.d, t.m);
    });
  }
  if (phone.matches) usePhone(true);
  var onChange = function (e) { usePhone(e.matches); };
  if (phone.addEventListener) phone.addEventListener('change', onChange); else if (phone.addListener) phone.addListener(onChange);

  list.forEach(function (f) {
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

  var armed = [];
  // Done: drop the armed state (and its will-change layer) once the fade has finished.
  function done(f) { f.classList.remove('k-armed', 'is-in'); }
  function show(f) {
    if (!f.classList.contains('k-armed') || f.classList.contains('is-in')) return;
    f.classList.add('is-in');
    var svg = f.querySelector('.k-svg');
    var t = setTimeout(function () { done(f); }, 600);
    if (svg) svg.addEventListener('transitionend', function te(e) {
      if (e.target !== svg || e.propertyName !== 'opacity') return;
      svg.removeEventListener('transitionend', te); clearTimeout(t); done(f);
    });
  }
  if (motion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        // A figure scrolled past (top above the view) is completed too, so a fast scroll never leaves one undrawn.
        if (!en.isIntersecting && en.boundingClientRect.top >= 0) return;
        var f = en.target;
        requestAnimationFrame(function () { show(f); });
        io.unobserve(f);
      });
    }, { threshold: 0, rootMargin: '0px 0px -10% 0px' });
    // First report only: a figure with any pixel in view (or above it) on load stays complete; one wholly below
    // the view is armed while still off screen (invisible), then handed to io to play when it enters.
    var first = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var f = en.target;
        first.unobserve(f);
        if (en.isIntersecting || en.boundingClientRect.top < 0) return;
        f.classList.add('k-armed');
        armed.push(f);
        io.observe(f);
      });
    }, { threshold: 0 });
    list.forEach(function (f) { first.observe(f); });
  }
  // Print and save-as-PDF: the desktop drawing, complete (the print stylesheet is a second guard).
  window.addEventListener('beforeprint', function () { usePhone(false); armed.forEach(done); });
  window.addEventListener('afterprint', function () { usePhone(phone.matches); });
})();
