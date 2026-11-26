/* NOT LOADED since the final round (15 Oct 2026): the How we work drawing is a CSS scroll-driven animation
   (v3.css), and no page sets motion: true. Kept only because src/build.mjs still copies it; drop it there. */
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

  // Perf R3: a pinned ScrollTrigger measures the page (dozens of layouts at 4x CPU) when it is created and
  // once more in the next frame (its queued refresh-all). Those two are the only measuring passes: no refresh
  // at fonts.ready or load from this script (it used to add up to three) or from ScrollTrigger itself
  // (DOMContentLoaded/load auto-refresh off). A later real change in page height (a font swap that moves
  // text, late images, the consent banner) re-measures once, through the ResizeObserver below.
  var ST = window.ScrollTrigger;
  ST.config({ autoRefreshEvents: 'visibilitychange,resize' });
  var loaded = new Promise(function (ok) { if (document.readyState === 'complete') ok(); else window.addEventListener('load', ok); });
  // The anchor lands after the first refresh that follows load (the pin spacer then has its final size).
  var refreshedAfterLoad = new Promise(function (ok) { loaded.then(function () { var done = false; var go = function () { if (!done) { done = true; ST.removeEventListener('refresh', go); setTimeout(ok, 0); } }; ST.addEventListener('refresh', go); setTimeout(go, 400); }); });

  var mq = window.matchMedia('(min-width: 64em) and (min-height: 520px) and (prefers-reduced-motion: no-preference)');
  var ctx = null, alive = false;
  function enter() {
    alive = true;
    // The frame layout (v4-platform.css, short screens) applies at once; the tweens and the pin follow when the page has settled.
    root.classList.add('is-animated');
    setStep(0);
    if (!ctx) ctx = gsap.context(build);
    refreshedAfterLoad.then(function () { if (alive) settled(); });
  }
  function leave() {
    alive = false;
    if (ctx) { ctx.revert(); ctx = null; }
    root.classList.remove('is-animated');
    steps.forEach(function (s, i) { s.classList.toggle('is-on', i === steps.length - 1); });
  }
  // The pinned frame fills the screen below the sticky header (v4-platform.css, short screens), so it fits at any zoom.
  var setHdr = function () { if (!ctx) return; var hh = document.querySelector('.hdr'); document.documentElement.style.setProperty('--hdr-h', (hh ? hh.offsetHeight : 0) + 'px'); };
  window.addEventListener('resize', setHdr, { passive: true });
  function build() {
    var hh0 = document.querySelector('.hdr'); document.documentElement.style.setProperty('--hdr-h', (hh0 ? hh0.offsetHeight : 0) + 'px');
    var slabs = qa('.xp-slab');
    // Read every animated element's transform once, in one batch (one layout), before any tween writes:
    // GSAP caches the parsed transform, so building the tweens no longer alternates write/read (layout thrash).
    qa('.xp-slab, .xp-plate--ai, .xp-plate--plat, .xp-spans, .xp-callouts > *, .xp-ties > *, .xp-label--ai, .xp-label--plat, .xp-loop, .xp-core, .bp-grid').forEach(function (el) { gsap.getProperty(el, 'x'); });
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
  }
  if (mq.matches) enter();
  if (mq.addEventListener) mq.addEventListener('change', function () { if (mq.matches) enter(); else leave(); });

  // After the single measure: honour the URL's anchor once (the pin spacer now exists), then re-measure only
  // when the page height really changes later (late images, consent banner). The spacer's own height is
  // recorded after each measure, so a refresh never triggers another one.
  var target = function () { var h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch (e) { /* raw */ } return h ? document.getElementById(h) : null; };
  var landed = false, isSettled = false, queued = null, lastH = 0;
  // A pinned trigger makes ScrollTrigger queue one full refresh in the next frame; every refresh (that one
  // included) records the page height it produced, so only a later, real change re-measures.
  ST.addEventListener('refresh', function () { lastH = document.documentElement.scrollHeight; });
  function settled() {
    isSettled = true;
    lastH = document.documentElement.scrollHeight;
    var t = target();
    if (t && !landed) { landed = true; t.scrollIntoView({ block: 'start' }); ST.update(); }
  }
  if (window.ResizeObserver) {
    new ResizeObserver(function () {
      if (!isSettled) return;
      var h = document.documentElement.scrollHeight;
      if (Math.abs(h - lastH) > 24) { clearTimeout(queued); queued = setTimeout(function () { if (Math.abs(document.documentElement.scrollHeight - lastH) > 24) ST.refresh(); }, 250); }
    }).observe(document.body);
  }
  // In-page anchor clicks: the spacer already exists, so the browser lands correctly; refresh keeps it exact.
  window.addEventListener('hashchange', function () { var t = target(); if (t) { ST.refresh(); t.scrollIntoView({ block: 'start' }); } });
})();
