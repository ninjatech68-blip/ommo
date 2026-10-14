// OCO admin: progressive enhancement only (every page works without it).
(function () {
  'use strict';
  // Move focus to an error summary so screen reader users hear it first.
  var summary = document.querySelector('[data-focus]');
  if (summary) summary.focus();

  // Character counters for fields with a limit.
  document.querySelectorAll('[data-max]').forEach(function (el) {
    var max = Number(el.getAttribute('data-max'));
    var out = document.querySelector('[data-counter-for="' + el.id + '"]');
    if (!out) return;
    var update = function () {
      var n = el.value.length;
      out.textContent = n + ' of ' + max + ' characters' + (n > max ? ' (' + (n - max) + ' over)' : '');
      out.classList.toggle('is-over', n > max);
    };
    el.addEventListener('input', update);
    update();
  });

  // Confirmation for destructive actions, built into the page (no window.confirm).
  document.querySelectorAll('[data-confirm]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      if (btn.getAttribute('data-armed') === '1') return;
      e.preventDefault();
      btn.setAttribute('data-armed', '1');
      btn.setAttribute('data-label', btn.textContent);
      btn.textContent = 'Click again to confirm';
      setTimeout(function () { btn.removeAttribute('data-armed'); btn.textContent = btn.getAttribute('data-label'); }, 5000);
    });
  });

  // Long-running submits (build, publish): show progress and prevent double submits.
  document.querySelectorAll('[data-busy]').forEach(function (btn) {
    var form = btn.form;
    if (!form) return;
    form.addEventListener('submit', function () {
      setTimeout(function () { btn.disabled = true; btn.textContent = btn.getAttribute('data-busy'); }, 0);
    });
  });
})();
