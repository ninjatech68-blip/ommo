// Dialogs, tabs, tooltips.
onReady(function () {
  // ---- dialogs (native <dialog>: focus trap, Esc and inert background built in)
  var lastTrigger = null;
  var mobile = document.getElementById('drawer');
  // Mobile drawer (perf R4, INP): showModal() made the whole ~900-element document inert and
  // restyled it inside the click. The drawer is pre-rendered off screen (components.css) and opened
  // non-modally: the tap only flips [open] (visibility + transform), so the next frame paints at once.
  // Modal behaviour is kept, one frame later: everything outside the drawer becomes inert (focus
  // trap, hidden from assistive tech), focus moves in, Esc and a click outside close it, and focus
  // returns to the menu button (the 'close' handler below).
  var inerted = [], drawerTimer = 0;
  var afterPaint = function (fn) { requestAnimationFrame(function () { drawerTimer = setTimeout(fn, 0); }); };
  function openDrawer() {
    // The attribute, not show(): show() runs the dialog focusing steps inside the tap, which forces a
    // style and layout pass. close() and the 'close' event work the same for an [open] dialog.
    mobile.setAttribute('open', '');
    clearTimeout(drawerTimer);
    afterPaint(function () {
      if (!mobile.open) return;
      inerted = Array.prototype.filter.call(document.body.children, function (el) { return el !== mobile && !el.inert && el.tagName !== 'SCRIPT'; });
      inerted.forEach(function (el) { el.inert = true; });
      var f = mobile.querySelector('[autofocus], [data-dialog-close]');
      if (f) f.focus();
    });
  }
  function drawerClosed() {
    clearTimeout(drawerTimer);
    inerted.forEach(function (el) { el.inert = false; });
    inerted = [];
  }
  if (mobile) {
    mobile.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mobile.open) { e.preventDefault(); mobile.close(); } });
    // Outside the drawer everything is inert, so a tap there targets <body>/<html>: treat it as the backdrop.
    document.addEventListener('click', function (e) { if (mobile.open && !mobile.contains(e.target) && !e.target.closest('[data-dialog-open]')) mobile.close(); });
    mobile.addEventListener('close', drawerClosed);
  }
  OMMO.openDialog = function (id, trigger) {
    var d = document.getElementById(id);
    if (!d || typeof d.showModal !== 'function') return;
    lastTrigger = trigger || document.activeElement;
    if (d === mobile) { if (!d.open) openDrawer(); return; }
    d.showModal();
  };
  $$('[data-dialog-open]').forEach(function (b) {
    b.addEventListener('click', function (e) { var d = document.getElementById(b.getAttribute('data-dialog-open')); if (d && typeof d.showModal === 'function') { e.preventDefault(); OMMO.openDialog(d.id, b); } });
  });
  $$('dialog').forEach(function (d) {
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-dialog-close]')) d.close();
      else if (e.target === d) { var r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); }
    });
    d.addEventListener('close', function () { if (lastTrigger && lastTrigger.focus) lastTrigger.focus(); });
  });
  // Close the mobile menu after following a link (an in-page link would otherwise leave it open).
  if (mobile)mobile.addEventListener('click', function (e) { if (e.target.closest('a[href]') && mobile.open) { lastTrigger = null; mobile.close(); } });

  // ---- tabs (WAI-ARIA tabs with roving tabindex and arrow keys)
  $$('[data-tabs]').forEach(function (root) {
    var tabs = $$('[role="tab"]', root);
    var evt = root.getAttribute('data-track-tabs');
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); if (evt) OMMO.track(evt, { step: t.getAttribute('data-step') }); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = null;
        if (k === 'ArrowRight' || k === 'ArrowDown') n = tabs[(i + 1) % tabs.length];
        if (k === 'ArrowLeft' || k === 'ArrowUp') n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (k === 'Home') n = tabs[0];
        if (k === 'End') n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
    // A link to #<tab id> (for example from the homepage lifecycle) opens that tab.
    var fromHash = function () {
      var target = location.hash && tabs.filter(function (t) { return '#' + t.id === location.hash; })[0];
      if (target) select(target);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
  });

  // ---- tooltips: hover/focus via CSS; tap toggles on touch; Esc dismisses.
  // Keep a shown tooltip inside the viewport on narrow screens.
  function clamp(b) {
    var tip = b.nextElementSibling;
    if (!tip) return;
    tip.style.transform = '';
    requestAnimationFrame(function () {
      var r = tip.getBoundingClientRect();
      if (!r.width) return;
      var shift = r.left < 8 ? 8 - r.left : r.right > window.innerWidth - 8 ? window.innerWidth - 8 - r.right : 0;
      if (shift) tip.style.transform = 'translateX(calc(-50% + ' + Math.round(shift) + 'px))';
    });
  }
  // WCAG 1.4.13: Escape dismisses any visible tooltip without moving pointer or focus.
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { $$('[data-tip].is-open').forEach(function (x) { x.classList.remove('is-open'); }); document.body.classList.add('tips-dismissed'); }
  });
  document.addEventListener('mousemove', function () { document.body.classList.remove('tips-dismissed'); }, { passive: true });
  document.addEventListener('focusin', function () { document.body.classList.remove('tips-dismissed'); });
  $$('[data-tip]').forEach(function (b) {
    ['mouseenter', 'focus', 'click'].forEach(function (ev) { b.addEventListener(ev, function () { clamp(b); }); });
    // Tap toggles (touch); a class, not aria-expanded, since this is a tooltip, not a disclosure.
    b.addEventListener('click', function () { b.classList.toggle('is-open'); document.body.classList.remove('tips-dismissed'); });
    b.addEventListener('blur', function () { b.classList.remove('is-open'); });
  });
});

// Review builds: verify flags are shown by default, so anyone the build is shared
// with sees which figures are unverified. A reviewer can hide them for this browser.
(function () {
  var ft = document.querySelector('[data-flags-toggle]');
  if (!ft) return;
  var on = true;
  try { on = localStorage.getItem('showFlags') !== '0'; } catch (e) { /* storage blocked */ }
  var apply = function () {
    document.documentElement.classList.toggle('show-flags', on);
    ft.setAttribute('aria-pressed', String(on));
    ft.textContent = on ? 'Hide verify flags' : 'Show verify flags';
  };
  apply();
  ft.addEventListener('click', function () { on = !on; try { localStorage.setItem('showFlags', on ? '1' : '0'); } catch (e) { /* ignore */ } apply(); });
})();

// Blueprint figures that draw once when they first come into view.
// Armed only when motion is allowed; without JS the finished drawing shows.
(function () {
  var figs = document.querySelectorAll('[data-bp-draw]');
  if (!figs.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var f = en.target;
      requestAnimationFrame(function () { f.classList.add('is-drawn'); });
      io.unobserve(f);
    });
  }, { threshold: 0.3 });
  Array.prototype.forEach.call(figs, function (f) { f.classList.add('bp-armed'); io.observe(f); });
})();

// ---- hero video: decorative, desktop only, loaded after the page; never for reduced motion or data saver.
onReady(function () {
  var v = $('[data-hero-video]');
  if (!v) return;
  var btn = $('[data-hero-video-toggle]');
  var wide = window.matchMedia('(min-width: 64em)');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var conn = navigator.connection || {};
  // Slow links keep the poster (perf R1): data saver or 2G/3G. Not navigator.connection.downlink: a fresh Chrome profile
  // reports ~1.5 Mbps on fast links, which would drop the video for most first visits.
  var lite = conn.saveData || /(^|-)[23]g$/.test(conn.effectiveType || '');
  var started = false, userPaused = false, inView = true;

  function label() { var on = !v.paused; btn.setAttribute('aria-label', on ? 'Pause background video' : 'Play background video'); btn.classList.toggle('is-paused', !on); }
  function play() { if (userPaused || !inView || document.hidden || still.matches) return; var p = v.play(); if (p && p.catch) p.catch(function () { label(); }); }
  // Reduced motion, data saver, 2G: the server-rendered poster <img> (pages-home.mjs) stays as the still; the video never loads.
  function showStill() {}

  function start() {
    if (started || !wide.matches) return;
    started = true;
    if (still.matches || lite) { showStill(); return; }
    // Pick the smallest file that stays sharp: the video box is ~54% of the viewport wide, so most
    // laptops need ≤ 1920 device px (the 1080p file, ~2 MB); larger high-density boxes get 1440p (~3.9 MB).
    var devicePx = Math.round(window.innerWidth * 0.54 * (window.devicePixelRatio || 1));
    var sd = devicePx <= 1920 && v.getAttribute('data-webm-sd');
    [[sd ? 'data-webm-sd' : 'data-webm', 'video/webm'], [sd ? 'data-mp4-sd' : 'data-mp4', 'video/mp4']].forEach(function (s) {
      var el = document.createElement('source'); el.src = v.getAttribute(s[0]); el.type = s[1]; v.appendChild(el);
    });
    v.addEventListener('playing', function () { v.classList.add('is-ready'); label(); });
    v.addEventListener('pause', label);
    v.load();
    if (btn) {
      btn.hidden = false;
      btn.addEventListener('click', function () { if (v.paused) { userPaused = false; play(); } else { userPaused = true; v.pause(); } });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { inView = es[0].isIntersecting; if (inView) play(); else v.pause(); }).observe(v);
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) v.pause(); else play(); });
    if (still.addEventListener) still.addEventListener('change', function () { if (still.matches) v.pause(); else play(); });
    play();
  }

  // Wait for the page to finish loading, then for an idle moment, so the video never competes with first paint.
  function later() { (window.requestIdleCallback || function (f) { setTimeout(f, 200); })(start, { timeout: 2000 }); }
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
  if (wide.addEventListener) wide.addEventListener('change', function () { if (wide.matches) { start(); play(); } else if (started) v.pause(); });
});

// ---- old in-page anchors from pre-launch builds (QA D10): send them to the section that replaced them.
onReady(function () {
  var ALIASES = {
    '/how-we-work/': [[/^wfh?-tab-/, 'stages'], [/^capabilities$/, 'workflow'], [/^why$/, 'workflow']],
    '/what-we-do/': [[/^map$/, 'offer']],
    '/': [[/^ph-tab-/, 'do-h']]
  };
  function resolve() {
    var h = location.hash.slice(1);
    if (!h || document.getElementById(h)) return;
    var list = ALIASES[location.pathname] || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i][0].test(h)) {
        var t = document.getElementById(list[i][1]);
        if (!t) return;
        if (history.replaceState) history.replaceState(history.state, '', '#' + list[i][1]);
        (t.closest('section') || t).scrollIntoView({ block: 'start' });
        return;
      }
    }
  }
  resolve();
  window.addEventListener('hashchange', resolve);
});

// ---- How we work drawing (final round): CSS scroll-driven (v3.css), no GSAP and no layout reads here.
// At most two CSSOM writes: where typed attr() is unsupported, each part's assembly offset (data-dx / data-dy)
// as a custom property; and the sticky header's height, when it is not the 69px default, read by a
// ResizeObserver (which reports after layout, so it forces none). Without this script the drawing still
// assembles in browsers with typed attr(), and only loses the slide elsewhere.
(function () {
  var xp = document.querySelector('[data-xp]');
  if (!xp || !window.matchMedia || !window.CSS || !CSS.supports('animation-timeline: view()')) return;
  // Written only while the animation can run (the same query as v3.css), so the static drawing carries no inline styles.
  var mq = window.matchMedia('(min-width: 64em) and (min-height: 520px) and (prefers-reduced-motion: no-preference)');
  var set = false;
  function offsets() {
    // Browsers with typed attr() read data-dx/data-dy in the stylesheet (v3.css): no writes, so no restyle.
    if (set || !mq.matches || CSS.supports('width', 'attr(data-dx px, 0px)')) return;
    set = true;
    Array.prototype.forEach.call(xp.querySelectorAll('[data-dx]'), function (el) { el.style.setProperty('--dx', (parseFloat(el.getAttribute('data-dx')) || 0) + 'px'); });
    Array.prototype.forEach.call(xp.querySelectorAll('[data-dy]'), function (el) { el.style.setProperty('--dy', (parseFloat(el.getAttribute('data-dy')) || 0) + 'px'); });
  }
  offsets();
  if (mq.addEventListener) mq.addEventListener('change', offsets);
  var hdr = document.querySelector('.hdr');
  if (hdr && window.ResizeObserver) new ResizeObserver(function (en) {
    var b = en[0].borderBoxSize && en[0].borderBoxSize[0];
    var h = Math.round(b ? b.blockSize : en[0].contentRect.height);
    // 69px is the stylesheet default; write only a different height (zoom, wrapped header), as a
    // custom-property change restyles the whole drawing.
    if (h > 0 && Math.abs(h - (parseFloat(xp.style.getPropertyValue('--hdr-h')) || 69)) > 0.5) xp.style.setProperty('--hdr-h', h + 'px');
  }).observe(hdr);
})();
