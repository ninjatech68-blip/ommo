// Mega menus (disclosure pattern with pointer hover intent), workflow jump
// links from the hero operating bar, and the sticky mobile CTA.
onReady(function () {
  var buttons = $$('[data-mega]').filter(function (b) { return document.getElementById(b.getAttribute('aria-controls')); });
  var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var openTimer = null, closeTimer = null;
  var openedBy = null;   // 'hover' or 'click': a menu opened by click or keyboard does not close on mouseleave
  function panelOf(b) { return document.getElementById(b.getAttribute('aria-controls')); }
  function openButton() { return buttons.filter(function (b) { return b.getAttribute('aria-expanded') === 'true'; })[0] || null; }
  function closeAll(except) {
    buttons.forEach(function (b) {
      // Runs on every click on the page: write only to a menu that is open (perf, INP).
      if (b === except || b.getAttribute('aria-expanded') !== 'true') return;
      b.setAttribute('aria-expanded', 'false');
      var p = panelOf(b); if (p) p.hidden = true;
    });
    if (!except) openedBy = null;
  }
  function open(b, how) { closeAll(b); b.setAttribute('aria-expanded', 'true'); panelOf(b).hidden = false; openedBy = how; }
  buttons.forEach(function (b) {
    var panel = panelOf(b);
    var li = b.closest('.has-mega');
    b.addEventListener('click', function () {
      var isOpen = b.getAttribute('aria-expanded') === 'true';
      if (isOpen && openedBy !== 'hover') closeAll(); else open(b, 'click');
    });
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeAll(); b.focus(); } });
    if (canHover && li) {
      // Hover intent: open after 150 ms, close 300 ms after leaving both trigger and panel.
      li.addEventListener('mouseenter', function () { clearTimeout(closeTimer); if (openedBy === 'click' && b.getAttribute('aria-expanded') === 'true') return; openTimer = setTimeout(function () { open(b, 'hover'); }, 150); });
      li.addEventListener('mouseleave', function () { clearTimeout(openTimer); closeTimer = setTimeout(function () { if (openedBy === 'hover' && b.getAttribute('aria-expanded') === 'true') closeAll(); }, 300); });
    }
  });
  // WCAG 1.4.13: Escape dismisses an open menu wherever focus is, including a hover-opened one.
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var b = openButton(); if (!b) return;
    var inside = b.closest('.has-mega').contains(document.activeElement);
    closeAll();
    if (inside) b.focus();
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.has-mega')) closeAll(); });
  // Following any link in a panel closes it, so a same-page link (/what-we-do/#wwd-growth while
  // on /what-we-do/) does not leave the menu over the section it just opened (QA D6, UX P1-2).
  $$('.mega a[href]').forEach(function (a) { a.addEventListener('click', function () { closeAll(); }); });
  // Close when focus leaves the item that owns the open panel (including Tab to the next top-level item).
  document.addEventListener('focusin', function (e) {
    var b = openButton(); if (!b) return;
    if (!b.closest('.has-mega').contains(e.target)) closeAll();
  });

  // Sticky header: a soft shadow under the divider once the page has scrolled. Passive listener,
  // one rAF per frame at most, and a class write only when the state changes (no layout read).
  var hdr = $('[data-header]');
  if (hdr) {
    var scrolled = false, ticking = false;
    var syncHeader = function () {
      ticking = false;
      var s = (window.scrollY || window.pageYOffset) > 4;
      if (s !== scrolled) { scrolled = s; hdr.classList.toggle('is-scrolled', s); }
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(syncHeader); } }, { passive: true });
    syncHeader();
  }

  // Operating bar: jump to a workflow stage and select it.
  $$('[data-wf-jump]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var tab = document.getElementById('wf-tab-' + a.getAttribute('data-wf-jump'));
      if (!tab || !tab.offsetParent) return;          // mobile list: let the anchor scroll normally
      e.preventDefault();
      tab.click();
      var band = document.getElementById('workflow');
      (band || tab).scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      tab.focus({ preventScroll: true });
    });
  });

  // WCAG 2.4.11: a control that receives focus must not sit under the fixed consent
  // banner or the sticky CTA. scroll-padding covers focus that scrolls; this covers
  // controls that are already on screen, where the browser does not scroll.
  var unobscureTimer = null;
  function unobscure(t) {
    if (document.activeElement !== t) return;
    var r = t.getBoundingClientRect();
    if (!r.height) return;
    $$('[data-consent]:not([hidden]), .sticky-cta.is-visible').forEach(function (bar) {
      if (bar.contains(t)) return;
      var q = bar.getBoundingClientRect();
      if (!q.height || q.top >= window.innerHeight - 4) return;     // bar is off screen (for example slid away)
      if (r.bottom > q.top - 8 && r.top < q.bottom) window.scrollBy({ top: r.bottom - q.top + 16, behavior: 'auto' });
    });
  }
  document.addEventListener('focusin', function (e) {
    var t = e.target;
    if (!t || !t.getBoundingClientRect || t === document.body) return;
    // Check once the browser's own (possibly smooth) focus scroll has settled.
    clearTimeout(unobscureTimer);
    requestAnimationFrame(function () { unobscure(t); });
    unobscureTimer = setTimeout(function () { unobscure(t); unobscureTimer = setTimeout(function () { unobscure(t); }, 450); }, 450);
  });

  // Sticky mobile CTA appears once the hero's own CTAs have scrolled away, and steps aside while a
  // call-to-action band of the page is on screen, so the same button never shows twice.
  var sticky = $('[data-sticky-cta]');
  var hero = $('.hero .actions') || $('.phero');
  if (sticky && hero && 'IntersectionObserver' in window) {
    var heroGone = false, bandsOn = [];
    var setSticky = function () {
      var show = heroGone && !bandsOn.length;
      sticky.classList.toggle('is-visible', show);
      // Lets CSS reserve the bar's height (scroll-padding) so it never covers a focused control.
      document.documentElement.classList.toggle('has-sticky-cta', show);
    };
    new IntersectionObserver(function (entries) { heroGone = !entries[0].isIntersecting; setSticky(); }).observe(hero);
    var bandIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var i = bandsOn.indexOf(e.target);
        if (e.isIntersecting && i === -1) bandsOn.push(e.target);
        else if (!e.isIntersecting && i > -1) bandsOn.splice(i, 1);
      });
      setSticky();
    });
    $$('.cta-band').forEach(function (b) { bandIO.observe(b); });
  }
});
