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
  // Slow links keep the poster (perf R1): data saver or 2G. Not navigator.connection.downlink: a fresh Chrome profile
  // reports ~1.5 Mbps on fast links, which would drop the video for most first visits. Not '3g' either: Chrome reports
  // '3g' whenever round trips pass ~270 ms, so a fast link behind a VPN or corporate proxy lost the video.
  var lite = conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '');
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
    var share = v.closest('.hero--center') ? 1 : 0.54;   // centred hero: the video spans the full width
    var devicePx = Math.round(window.innerWidth * share * (window.devicePixelRatio || 1));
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

// ---- offer panels (docs/repositioning/02-offer-component-spec.md)
// Markup ships every group open with plain-heading titles, so without JS all content reads.
// Modes, picked per viewport and re-picked when it changes:
//   scroll  >= 64em, motion allowed, viewport at least 680px tall: the row sits in a sticky
//           frame inside a tall track; scrolling through the track opens 01 -> 02 -> 03 -> 04.
//           A title click scrolls to that group's place in the track, so state and scroll agree.
//   click   >= 64em with reduced motion or a short viewport: single-open click accordion.
//   stack   < 64em: every group open and stacked; titles stay plain headings.
// SCROLL_MODE: set false to make desktop click-only (tried 15 Dec 2026; the owner kept scroll mode).
onReady(function () {
  var SCROLL_MODE = true;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var wide = window.matchMedia('(min-width: 64em)');
  var tall = window.matchMedia('(min-height: 520px)');   // short laptop screens at 100% zoom included; the frame sizes to the screen (v4-platform.css, short screens)
  var hdr = $('.hdr');
  // Click-through guard (QA D1): the panel that opens lands where the pill was, so the second
  // click of a double-click (or a fast repeat click) would hit a card link. Pointer activation
  // of panel links is ignored briefly after any open; keyboard activation (detail 0) is not.
  var GUARD_MS = 500;
  var now = function () { return Date.now(); };
  var scrollToY = function (y, smooth) { try { window.scrollTo({ top: y, behavior: smooth ? 'smooth' : 'instant' }); } catch (e) { window.scrollTo(0, y); } };

  $$('[data-offer]').forEach(function (root) {
    var trackEl = root.closest('[data-offer-track]');
    var frameEl = trackEl && $('.offer__frame', trackEl);
    var items = $$('.offer__item', root);
    var heads = items.map(function (it) { return $('.offer__trigger', it); });
    var ids = heads.map(function (h) { return h.id; });
    var groups = heads.map(function (h) { return h.getAttribute('data-group'); });
    var panels = heads.map(function (h) { return document.getElementById(h.getAttribute('data-controls')); });
    var evt = root.getAttribute('data-track-open');
    var mode = '', current = -1, openedAt = 0, guardTimer = null;
    var top = 0, step = 0, lockUntil = 0, lockTarget = -1, ticking = false;
    var revealOn = false;

    // Desktop titles become buttons (APG accordion); below 64em they stay headings.
    var btns = heads.map(function (h, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'offer__trigger';
      b.setAttribute('aria-controls', panels[i].id);
      b.setAttribute('data-group', groups[i]);
      b.addEventListener('click', function (e) {
        if (e.detail > 1) return;                       // second click of a double-click
        var method = e.detail === 0 ? 'key' : 'click';   // e.detail is 0 when Enter/Space activated the button
        if (mode === 'scroll') {
          // Scroll mode: travel to the group; the panels slide with the scroll on the way.
          if (evt && OMMO.track && i !== current) OMMO.track(evt, { group: groups[i], position: i + 1, method: method });
          if (history.replaceState) history.replaceState(history.state, '', '#' + items[i].id);
          goTo(i, !reduce.matches);
          return;
        }
        if (i === current) return;
        open(i, { track: method, updateHash: true, guard: true });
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
      return b;
    });
    var asButtons = false;
    function setTriggers(on) {
      if (on === asButtons) return;
      asButtons = on;
      items.forEach(function (it, i) {
        var from = on ? heads[i] : btns[i], to = on ? btns[i] : heads[i];
        if (!from.parentNode) return;
        var hadFocus = document.activeElement === from;
        while (from.firstChild) to.appendChild(from.firstChild);
        from.removeAttribute('id'); to.id = ids[i];
        from.parentNode.replaceChild(to, from);
        if (hadFocus && on) to.focus({ preventScroll: true });
      });
    }

    // A hash may name the group (#wwd-growth), its panel or its title, or use the spec's
    // forms: the bare group id (#growth) or #offer-<group> (QA D4).
    function indexFromHash() {
      var h = location.hash.slice(1);
      if (!h) return -1;
      try { h = decodeURIComponent(h); } catch (e) { /* keep raw */ }
      for (var i = 0; i < items.length; i++) {
        if (items[i].id === h || panels[i].id === h || ids[i] === h || groups[i] === h || 'offer-' + groups[i] === h) return i;
      }
      return -1;
    }

    function guard() {
      openedAt = now();
      root.setAttribute('data-offer-opening', '');
      clearTimeout(guardTimer);
      guardTimer = setTimeout(function () { root.removeAttribute('data-offer-opening'); }, GUARD_MS);
    }

    function open(idx, opts) {
      opts = opts || {};
      // Motion only answers a visitor's action: the first layout appears without transitions
      // or the entry animation (data-offer-still), so nothing paints mid-transition on load.
      if (opts.track || opts.scroll) root.removeAttribute('data-offer-still');
      var changed = idx !== current;
      if (changed && (opts.guard || opts.scroll)) guard();
      items.forEach(function (it, i) {
        var on = i === idx;
        // Only the two groups that swap get the header fade (see v4-offer.css, calm motion).
        if (it.classList.contains('is-open') !== on) { it.classList.add('is-changing'); clearTimeout(it._chg); it._chg = setTimeout(function () { it.classList.remove('is-changing'); }, 900); }
        it.classList.toggle('is-open', on);
        btns[i].setAttribute('aria-expanded', String(on));
        // Single-open group: the open header cannot collapse its own panel (APG accordion).
        if (on) btns[i].setAttribute('aria-disabled', 'true'); else btns[i].removeAttribute('aria-disabled');
        panels[i].hidden = !on;
      });
      current = idx;
      resetScrubCache();
      if (!changed) return;
      // Analytics only for a visitor's choice (click, key or link), never for scrolling.
      if (opts.track && evt && OMMO.track) OMMO.track(evt, { group: groups[idx], position: idx + 1, method: opts.track });
      if (opts.updateHash && history.replaceState) history.replaceState(history.state, '', '#' + items[idx].id);
    }

    // ---- scroll mode geometry: measured on mode entry and resize only; each frame reads one rect.
    // All reads come first, then all writes (perf R2: one layout, never a read after a write).
    // At start-up this runs inside the frame's ResizeObserver callback, where layout is already
    // clean, so it forces no layout before the first paint.
    var viewTop = null, docTop = 0;   // track top (viewport / document px) read here, for the first scrub without a re-read
    // Start-up (initCall): geometry is read after the first layout, not in this handler. awaitFirst: scroll
    // mode waits for that first measure (the frame's ResizeObserver, or the afterLayout backup below).
    var initCall = false, awaitFirst = false, pendingHash = -1;
    // Run fn once, right after the next layout and before that frame paints (no forced layout).
    function afterLayout(el, fn) {
      if (window.ResizeObserver) { var ro = new ResizeObserver(function () { ro.disconnect(); fn(); }); ro.observe(el); }
      else requestAnimationFrame(function () { setTimeout(fn, 0); });
    }
    function firstScroll() {
      awaitFirst = false;
      seedTop = viewTop; update();
      if (pendingHash > -1) { var i = pendingHash; pendingHash = -1; lockTarget = positionFor(i, docTop); scrollToY(lockTarget, false); }
    }
    function measure() {
      if (!trackEl || !frameEl) return;
      var hdrH = hdr ? hdr.getBoundingClientRect().height : 0;
      var frameOH = frameEl.offsetHeight;
      var trackW = trackEl.clientWidth, rootW = root.clientWidth;
      viewTop = trackEl.getBoundingClientRect().top;   // the track's own height and --offer-top do not move its top
      docTop = viewTop + window.pageYOffset;
      var vw = window.innerWidth, vh = window.innerHeight;
      top = Math.round(hdrH + 16);
      trackEl.style.setProperty('--offer-top', top + 'px');
      // UX R-P1-2: about 40% less scroll than before (4 steps of 80% of the screen): each step is 56% of the
      // screen and the last group holds for HOLD of a step, then the page moves on.
      step = Math.max(240, Math.round(vh * 0.56));
      trackEl.style.height = (frameOH + Math.round((items.length - 1 + HOLD) * step)) + 'px';
      trackEl.style.setProperty('--offer-step', step + 'px');   // read by the tests (track geometry)
      // Content width of an open panel, from the same rules as v4-offer.css: pills are
      // clamp(72px, 5.6vw, 84px), gaps 16px, open padding clamp(22px, 2.2vw, 32px).
      var pill = Math.min(84, Math.max(72, 0.056 * vw)), pad = Math.min(32, Math.max(22, 0.022 * vw));
      // Measured from the track (a fixed-width block), never from the row, whose width depends on
      // this value: reading the row here fed back into itself inside grid containers (home page).
      // The row is a fixed-width block in scroll mode (v4-platform.css, short screens), so its width is safe to read here;
      // it can be narrower than the track, and the slide must fit the row exactly.
      var avail = Math.min(trackW, rootW || trackW);
      var openW = Math.max(320, Math.floor(avail - (items.length - 1) * (pill + 16) - 2 * pad - 2));
      if (Math.abs(openW - (root._openW || 0)) > 1) { root._openW = openW; root.style.setProperty('--offer-open-w', openW + 'px'); }
      // Slide geometry: every group is a full-size panel moved with translateX and cut with clip-path,
      // so scrolling never changes layout (no layout shift, CLS 0). free = width shared by the two moving groups.
      geo = { pill: pill, gap: 16, free: Math.max(0, avail - items.length * pill - (items.length - 1) * 16) };
      root.style.setProperty('--offer-pill-w', Math.round(pill) + 'px');
      root.style.setProperty('--offer-full-w', Math.round(pill + geo.free) + 'px');
      root.style.setProperty('--offer-pad', Math.round(pad) + 'px');
      lastP = -1;
    }
    function trackTop() { return trackEl.getBoundingClientRect().top + window.pageYOffset; }
    // Each group owns one step of the track: it holds fully open for the first HOLD of the step,
    // then slides into the next group over the rest. A link or click lands mid-hold.
    var HOLD = 0.4;
    function positionFor(i, base) { return Math.round((base != null ? base : trackTop()) - top + i * step + step * HOLD * 0.5); }
    function goTo(i, smooth) {
      if (mode !== 'scroll') return;
      lockTarget = positionFor(i);
      if (!smooth || !window.requestAnimationFrame) { scrollToY(lockTarget, false); return; }
      glide(lockTarget);
    }
    // A short eased glide to a group's place (the browser's own smooth scroll crawls while the
    // panels re-lay out each frame). Any wheel, touch or key input from the visitor stops it.
    var glideId = 0;
    function stopGlide() { glideId++; }
    function glide(to) {
      var id = ++glideId, from = window.pageYOffset, dist = to - from;
      if (Math.abs(dist) < 2) return;
      var dur = Math.min(1100, Math.max(500, Math.abs(dist) * 0.6)), t0 = 0;
      function frame(ts) {
        if (id !== glideId) return;
        if (!t0) t0 = ts;
        var k = Math.min(1, (ts - t0) / dur);
        var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;   // ease in-out cubic
        scrollToY(Math.round(from + dist * e), false);
        if (k < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }
    ['wheel', 'touchstart', 'keydown'].forEach(function (ev) { window.addEventListener(ev, function (e) { if (ev !== 'keydown' || /^(Arrow|Page|Home|End| )/.test(e.key)) stopGlide(); }, { passive: true }); });
    // The frame's height settles after fonts and images; keep the track geometry in step with it.
    // Height only: width changes come through the resize handler, and re-measuring on width would loop.
    var frameH = 0;
    if (window.ResizeObserver && frameEl) new ResizeObserver(function (entries) {
      var hgt = Math.round(entries[0].contentRect.height);
      if (mode !== 'scroll' || Math.abs(hgt - frameH) < 2) return;
      frameH = hgt; measure();
      if (awaitFirst) firstScroll(); else onScroll();
    }).observe(frameEl);
    var seedTop = null;   // first scrub only: the track top measure() already read (requestAnimationFrame passes a timestamp, so not a parameter)
    function update() {
      var seed = seedTop; seedTop = null;
      ticking = false;
      if (mode !== 'scroll' || !step) return;
      var n = items.length;
      var tt = seed != null ? seed : trackEl.getBoundingClientRect().top;
      var local = Math.max(0, (top - tt) / step);
      var i = Math.min(n - 1, Math.floor(local));
      var f = local - i, t = f <= HOLD || i >= n - 1 ? 0 : (f - HOLD) / (1 - HOLD);
      t = t * t * (3 - 2 * t);                                   // ease in and out of each slide
      scrub(Math.min(n - 1, i + t));
    }
    // p runs from 0 to n-1: the integer part is the open group, the fraction how far the next
    // has slid in. Widths share one flex-grow of 1 between the two groups in motion; content
    // fades and drifts only in the outer half of each slide, so nothing swaps while visible.
    var lastP = -1, SHOW = 0.15, geo = null;
    // Last values scrub() wrote per group (it._s); cleared whenever something else writes the same state.
    function resetScrubCache() { items.forEach(function (it) { it._s = null; }); }
    function scrub(p) {
      if (Math.abs(p - lastP) < 0.001) return;
      lastP = p;
      var idx = Math.round(p);
      if (idx !== current) open(idx, { scroll: true });
      var x = 0, full = geo ? geo.pill + geo.free : 0;
      items.forEach(function (it, k) {
        var w = Math.max(0, 1 - Math.abs(p - k));
        // Perf (01 P2, 06 P1-5): every write below happens only when its value changes, so a scroll
        // frame touches just the two groups in motion. Moving groups use transform/opacity; the
        // clip-path cut is paint-only (no layout).
        var s = it._s || (it._s = { head: it.querySelector('.offer__h') });
        if (geo) {
          // Perf (final round): the group (an overflow clip with rounded corners) moves so its right edge sits at
          // the visible width, and its body moves back by the same amount, so the content stays put and is cut by
          // the moving edge. Both are transforms on their own layers: no repaint per frame (clip-path repainted).
          var vis = geo.pill + w * geo.free, cut = Math.max(0, full - vis);
          var tf = 'translate3d(' + (x - cut).toFixed(1) + 'px,0,0)', bf = 'translate3d(' + cut.toFixed(1) + 'px,0,0)';
          if (s.tf !== tf) { s.tf = tf; it.style.transform = tf; }
          if (s.bf !== bf && it._body) { s.bf = bf; it._body.style.transform = bf; }
          x += vis + geo.gap;
        }
        // A group that has slid in past SHOW is drawn as a panel, so a slide reads as one panel
        // giving way to the next (a curtain), never as a wide empty pill. Only the current group
        // is exposed to assistive tech; the one sliding past is inert and hidden from it.
        var shown = k === idx || w >= SHOW;
        var extra = shown && k !== idx;
        if (s.shown !== shown) { s.shown = shown; it.classList.toggle('is-open', shown); panels[k].hidden = !shown; }
        if (s.extra !== extra) {
          s.extra = extra;
          if (extra) { panels[k].setAttribute('aria-hidden', 'true'); panels[k].inert = true; }
          else { panels[k].removeAttribute('aria-hidden'); panels[k].inert = false; }
        }
        // Content fades with the slide: full from 60% width, gone below SHOW.
        var o = shown ? Math.min(1, Math.max(0, (w - SHOW) / (0.6 - SHOW))) : 1;
        if (k === idx && w >= 0.999) o = 1;
        var os = o.toFixed(2), po = shown ? os : '';
        if (s.head && s.ho !== os) { s.ho = os; s.head.style.opacity = os; }
        if (s.po !== po) { s.po = po; panels[k].style.opacity = po; }
        if (pills[k]) { var pl = Math.min(1, Math.max(0, 1 - (w - 0.08) / 0.22)).toFixed(2); if (s.pl !== pl) { s.pl = pl; pills[k].style.opacity = pl; } }
      });
    }
    // Pill overlays (scroll mode): the blue pill is drawn over each panel and fades as it opens,
    // so the panel underneath never switches layout. Decorative; the real control is the title button.
    var pills = [];
    // Scroll mode only: each group's content moves into one body element (the counter-translated layer).
    function wrapBodies() {
      items.forEach(function (it) {
        if (it._body) return;
        var had = it.contains(document.activeElement) ? document.activeElement : null;
        var b = document.createElement('div'); b.className = 'offer__body';
        while (it.firstChild) b.appendChild(it.firstChild);
        it.appendChild(b); it._body = b;
        if (had) had.focus({ preventScroll: true });
      });
    }
    function unwrapBodies() {
      items.forEach(function (it) {
        var b = it._body; if (!b) return;
        var had = b.contains(document.activeElement) ? document.activeElement : null;
        while (b.firstChild) it.insertBefore(b.firstChild, b);
        it.removeChild(b); it._body = null;
        if (had) had.focus({ preventScroll: true });
      });
    }
    function addPills() {
      wrapBodies();
      resetScrubCache();
      pills = items.map(function (it, k) {
        var d = document.createElement('div');
        d.className = 'offer__pill';
        d.setAttribute('aria-hidden', 'true');
        var t = btns[k];
        ['.offer__label', '.offer__plus'].forEach(function (sel) { var n = t.querySelector(sel); if (n) d.appendChild(n.cloneNode(true)); });
        // No focus change on press: clicking a non-focusable overlay would otherwise move focus to <main>
        // (tabindex -1 for the skip link) and the browser would scroll to it, fighting the glide.
        d.addEventListener('mousedown', function (e) { e.preventDefault(); });
        d.addEventListener('click', function () { if (k !== current) { if (evt && OMMO.track) OMMO.track(evt, { group: groups[k], position: k + 1, method: 'click' }); goTo(k, !reduce.matches); } });
        (it._body || it).appendChild(d);
        return d;
      });
    }
    function removePills() { pills.forEach(function (d) { if (d.parentNode) d.parentNode.removeChild(d); }); pills = []; }
    function clearScrub() {
      lastP = -1; resetScrubCache();
      items.forEach(function (it, k) {
        it.style.removeProperty('flex-grow'); it.style.removeProperty('transform'); it.style.removeProperty('clip-path');
        if (it._body) it._body.style.removeProperty('transform');
        var head = it.querySelector('.offer__h'); if (head) head.style.removeProperty('opacity');
        panels[k].style.removeProperty('opacity');
        panels[k].removeAttribute('aria-hidden'); panels[k].inert = false;
      });
    }
    function onScroll() {
      if (ticking) return;
      if (mode === 'scroll') { ticking = true; requestAnimationFrame(update); }
      else if (mode === 'stack' && armed.length) { ticking = true; requestAnimationFrame(reveal); }
    }

    // ---- stack mode: cards rise in as they enter the viewport. Only cards still below the fold
    // are armed, and only when motion is allowed, so the resting state is always visible.
    // A card is shown once its top has come above 94% of the viewport, including when a fast jump
    // (End key, fling) skips past it. All rects are read first, then classes are written.
    var armed = [];
    function reveal() {
      ticking = false;
      if (!armed.length) return;
      var line = window.innerHeight * 0.94;
      var due = armed.filter(function (c) { return c.getBoundingClientRect().top < line; });
      if (!due.length) return;
      due.forEach(function (c) { c.classList.remove('is-armed'); });
      armed = armed.filter(function (c) { return due.indexOf(c) === -1; });
    }
    function armReveal() {
      if (revealOn || reduce.matches || !window.requestAnimationFrame) return;
      revealOn = true;
      var h = window.innerHeight;
      armed = $$('.offer-card', root).filter(function (card) { return card.getBoundingClientRect().top > h; });
      armed.forEach(function (card) { card.classList.add('is-armed'); });
    }
    function disarm() {
      revealOn = false; armed = [];
      $$('.offer-card.is-armed', root).forEach(function (c) { c.classList.remove('is-armed'); });
    }
    root.addEventListener('focusin', function (e) { var c = e.target.closest && e.target.closest('.offer-card.is-armed'); if (c) c.classList.remove('is-armed'); });

    function pickMode() { return !wide.matches ? 'stack' : (SCROLL_MODE && !reduce.matches && tall.matches && trackEl ? 'scroll' : 'click'); }
    function applyMode() {
      var m = pickMode();
      if (m === mode) { if (m === 'scroll') { measure(); onScroll(); } return; }
      var keep = current;
      if (mode === 'scroll') { clearScrub(); removePills(); unwrapBodies(); }
      mode = m;
      root.setAttribute('data-offer-mode', m);
      if (trackEl) {
        if (m === 'scroll') trackEl.setAttribute('data-offer-scroll', '');
        else { trackEl.removeAttribute('data-offer-scroll'); trackEl.style.removeProperty('height'); trackEl.style.removeProperty('--offer-top'); }
      }
      if (m === 'stack') {
        setTriggers(false);
        items.forEach(function (it) { it.classList.add('is-open'); });
        panels.forEach(function (p) { p.hidden = false; });
        current = -1;
        if (initCall) afterLayout(root, function () { armReveal(); bootHash(); }); else armReveal();
        return;
      }
      disarm();
      setTriggers(true);
      current = -1;
      open(keep > -1 ? keep : Math.max(0, indexFromHash()));
      if (m === 'scroll') {
        addPills();
        // Start-up: the frame's ResizeObserver measures after the first layout (firstScroll); no RO: after the first paint.
        if (initCall) { awaitFirst = true; afterLayout(root, function () { if (awaitFirst) { measure(); firstScroll(); } }); }
        else { measure(); requestAnimationFrame(update); }
      } else if (initCall) afterLayout(root, bootHash);
    }

    // Pointer clicks on panel links right after an open are dropped (see GUARD_MS).
    root.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('.offer__panel a[href]');
      if (a && e.detail > 0 && now() - openedAt < GUARD_MS) { e.preventDefault(); e.stopPropagation(); }
    }, true);

    root.setAttribute('data-offer-still', '');
    var pendingStart = -1;
    function bootHash() { if (pendingStart > -1) { var i = pendingStart; pendingStart = -1; items[i].scrollIntoView({ block: 'start' }); } }
    var start = indexFromHash();
    current = start > -1 ? start : 0;
    initCall = true; applyMode(); initCall = false;
    root.setAttribute('data-offer-ready', '');
    if (start > -1) {
      // The layout changed under the browser's own fragment scroll.
      if (mode === 'scroll') pendingHash = start; else pendingStart = start;   // applied after the first layout
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    var resizeTimer = null;
    window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(applyMode, 120); }, { passive: true });
    [reduce, wide, tall].forEach(function (mq) { if (mq.addEventListener) mq.addEventListener('change', applyMode); });

    window.addEventListener('hashchange', function () {
      var i = indexFromHash();
      if (i < 0) {
        // Back to the hash-less URL restores the default group, without scrolling (QA D5).
        if (!location.hash && mode === 'click') open(0);
        return;
      }
      if (mode === 'stack') { items[i].scrollIntoView({ block: 'start', behavior: reduce.matches ? 'auto' : 'smooth' }); return; }
      if (mode === 'scroll') { goTo(i, !reduce.matches); return; }   // the slide follows the scroll
      open(i, { track: 'hash' });
      items[i].scrollIntoView({ block: 'start', behavior: reduce.matches ? 'auto' : 'smooth' });
    });
  });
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
