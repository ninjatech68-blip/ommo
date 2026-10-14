/* D-01 exploded campaign assembly: scroll-driven with GSAP ScrollTrigger
   (self-hosted; GSAP writes styles through the CSSOM, so CSP holds).
   The markup is the finished drawing. This script only starts from the
   assembled state and scrubs to it, on wide screens with motion allowed.
   Storyboard: docs/blueprint/04-motion-grammar.md §4a, without the MLR section (owner, 6 Oct 2026). */
(function () {
  'use strict';
  var root = document.querySelector('[data-xp]');
  if (!root || !window.gsap || !window.ScrollTrigger) return;
  var gsap = window.gsap;
  gsap.registerPlugin(window.ScrollTrigger);
  // ScrollTrigger measures by jumping the page to the top and back. With CSS scroll-behavior: smooth
  // (base.css) those jumps animate, so it measured mid-scroll and set the pin's start off by the
  // current scroll position: on anchored loads the drawing pinned over the section heading. GSAP's
  // guidance is to not use smooth scroll-behavior with ScrollTrigger, so this page scrolls instantly.
  document.documentElement.style.scrollBehavior = 'auto';

  var q = function (s) { return root.querySelector(s); };
  var qa = function (s) { return gsap.utils.toArray(root.querySelectorAll(s)); };
  var steps = qa('.xp__step');
  var BEATS = [0.22, 0.5, 0.66, 0.84];
  var setStep = function (p) {
    var n = 0; while (n < BEATS.length && p >= BEATS[n]) n++;
    steps.forEach(function (s, i) { s.classList.toggle('is-on', i === n); });
  };

  gsap.matchMedia().add('(min-width: 64em) and (min-height: 520px) and (prefers-reduced-motion: no-preference)', function () {
    // The pinned frame fills the screen below the sticky header (v4-viewport.css), so it fits at any zoom.
    var setHdr = function () { var hh = document.querySelector('.hdr'); document.documentElement.style.setProperty('--hdr-h', (hh ? hh.offsetHeight : 0) + 'px'); };
    setHdr(); window.addEventListener('resize', setHdr, { passive: true });
    root.classList.add('is-animated');
    var slabs = qa('.xp-slab');
    var hdr = document.querySelector('.hdr');
    var tl = gsap.timeline({
      defaults: { ease: 'power2.inOut', duration: 1 },
      scrollTrigger: {
        trigger: q('.xp__pin'), start: function () { return 'top ' + (hdr ? hdr.offsetHeight : 0) + 'px'; }, end: '+=220%',
        scrub: 0.5, pin: true, anticipatePin: 1, invalidateOnRefresh: true, fastScrollEnd: true,
        onUpdate: function (self) { setStep(self.progress); },
      },
    });
    var at = function (p) { return p * 10; };   // timeline length 10 = progress 0..1
    tl.set({}, {}, 10)
      // construction grid shows while the drawing is built, then is erased
      .fromTo(q('.bp-grid'), { opacity: 0 }, { opacity: 0.7, duration: at(0.06) }, 0)
      .to(q('.bp-grid'), { opacity: 0, duration: at(0.06) }, at(0.9))
      // beat 1: one campaign (assembled, plates seated, annotations hidden)
      .from(slabs, { x: function (i, el) { return parseFloat(el.getAttribute('data-dx')) || 0; }, duration: at(0.2), ease: 'power3.inOut', stagger: { each: at(0.004), from: 'center' } }, at(0.2))
      .from(qa('.xp-plate--ai'), { y: function (i, el) { return parseFloat(el.getAttribute('data-dy')) || 0; }, duration: at(0.12) }, at(0.48))
      .from(qa('.xp-plate--plat'), { y: function (i, el) { return parseFloat(el.getAttribute('data-dy')) || 0; }, duration: at(0.1) }, at(0.6))
      .fromTo(q('.xp-core'), { autoAlpha: 1 }, { autoAlpha: 0, duration: at(0.06) }, at(0.2))
      // beat 2: phases and callouts
      .from(q('.xp-spans'), { autoAlpha: 0, y: 8, duration: at(0.06) }, at(0.36))
      .from(qa('.xp-callouts > *'), { autoAlpha: 0, duration: at(0.02), stagger: at(0.004) }, at(0.38))
      // beat 3: Cortex ties and label
      .from(qa('.xp-ties > *'), { autoAlpha: 0, duration: at(0.03), stagger: at(0.003) }, at(0.54))
      .from(q('.xp-label--ai'), { autoAlpha: 0, duration: at(0.04) }, at(0.56))
      // beat 4: platform foundation label
      .from(q('.xp-label--plat'), { autoAlpha: 0, duration: at(0.04) }, at(0.66))
      // beat 5: the return loop
      .from(q('.xp-loop'), { autoAlpha: 0, duration: at(0.06) }, at(0.84));
    setStep(0);
    return function () {
      root.classList.remove('is-animated');
      steps.forEach(function (s, i) { s.classList.toggle('is-on', i === steps.length - 1); });
    };
  });

  // Keep the pin in step with the real page. ScrollTrigger measures when this script runs; web fonts,
  // images and the sticky header can still change the page height afterwards, which left the pin
  // starting too early (the drawing pinned over the section heading) and pushed anchor targets away
  // once the pin spacer was inserted. Re-measure when anything settles, then honour the URL's anchor.
  var ST = window.ScrollTrigger;
  var target = function () { var h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch (e) { /* raw */ } return h ? document.getElementById(h) : null; };
  var landed = false;
  var settle = function () {
    ST.refresh();
    var t = target();
    // Only the first settle after an anchored load moves the page; later ones never fight the visitor.
    if (t && !landed) { landed = true; t.scrollIntoView({ block: 'start' }); ST.update(); }
  };
  var queued = null;
  var later = function () { clearTimeout(queued); queued = setTimeout(settle, 120); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
  // Any later change in page height (late images, review bar, consent banner) re-measures, without scrolling.
  if (window.ResizeObserver) {
    var lastH = document.documentElement.scrollHeight;
    new ResizeObserver(function () { var h = document.documentElement.scrollHeight; if (Math.abs(h - lastH) > 4) { lastH = h; clearTimeout(queued); queued = setTimeout(function () { ST.refresh(); }, 150); } }).observe(document.body);
  }
  // In-page anchor clicks: the spacer already exists, so the browser lands correctly; refresh keeps it exact.
  window.addEventListener('hashchange', function () { var t = target(); if (t) { ST.refresh(); t.scrollIntoView({ block: 'start' }); } });
})();
