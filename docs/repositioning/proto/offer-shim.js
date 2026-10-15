// PROTOTYPE SHIM (do not port): the helpers src/assets/js/core.js and analytics.js
// already provide on the site ($, $$, onReady, OMMO.track).
var $ = function (sel, root) { return (root || document).querySelector(sel); };
var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
var onReady = function (fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); };
var OMMO = window.OMMO = window.OMMO || {};
window.__offerEvents = [];
OMMO.track = function (name, params) {
  window.__offerEvents.push(Object.assign({ event: name }, params || {}));
  if (window.console) console.info('[analytics]', name, params);
};
// Declarative click tracking, as analytics.js does for [data-track].
document.addEventListener('click', function (e) {
  var el = e.target.closest && e.target.closest('[data-track]');
  if (el) { e.preventDefault(); OMMO.track(el.getAttribute('data-track'), { solution: el.getAttribute('data-solution') }); }
});
