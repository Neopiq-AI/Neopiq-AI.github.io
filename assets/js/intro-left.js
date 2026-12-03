/* intro-left.js - the places left in Enterprise's introductory offer (ENTONLINE, 2026-12-02; the owner: "sell enterprise
 * online", the introductory price for the first 10 organisations, applied automatically).
 * The Enterprise card says "Introductory offer: 44% off for the first 12 months - for the first 10 organisations" from
 * data/plans.json (render.py). This file asks the ChatAdmin hub how many places are left and writes " (7 left)" into
 * the card's [data-intro-left] element - nothing else. Without JavaScript, or when the hub does not answer, the
 * sentence reads complete without the number.
 *
 * What the request carries: nothing. A plain GET of the hub's public count (/api/commercial/intro-offer: no sign-in,
 * no tenant, a number from 0 to 10), credentials omit (no cookie), no body, no identifier; the hub allows this site by
 * CORS. Nothing is stored. Not at all for an automated browser (navigator.webdriver) or a visitor with Save-Data on.
 *
 * check-site.py rule 9 names this file as one that may make a request, to the product address only (HUB below must be
 * the origin of app.html's product address, like wake.js).
 */
(function () {
  'use strict';
  var HUB = 'https://app.neopiq.ai';

  /* The words per page language (render.py LANGUAGES; WEBFR 2026-12-03: French); English for any other language. */
  var WORDS = {
    en: { none: ' (all places taken)', left: ' ({n} left)' },
    de: { none: ' (alle Plätze vergeben)', left: ' (noch {n} frei)' },
    fr: { none: ' (toutes les places sont prises)', left: ' (plus que {n})' }
  };

  function words(left, offered) {
    var lang = (document.documentElement.getAttribute('lang') || '').slice(0, 2);
    var w = WORDS.hasOwnProperty(lang) ? WORDS[lang] : WORDS.en;
    if (!offered || left < 1) { return w.none; }
    return w.left.replace('{n}', String(left));
  }

  function fill() {
    var spots = document.querySelectorAll('[data-intro-left]');
    var nav = window.navigator || {};
    if (!spots.length || nav.webdriver || (nav.connection && nav.connection.saveData)) { return; }
    if (typeof window.fetch !== 'function') { return; }
    try {
      window.fetch(HUB + '/api/commercial/intro-offer', { method: 'GET', credentials: 'omit', cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d || typeof d.remaining !== 'number') { return; }
          var text = words(Math.max(0, Math.floor(d.remaining)), d.offered === true);
          for (var i = 0; i < spots.length; i += 1) { spots[i].textContent = text; }
        })
        .catch(function () { /* the sentence stands without the number */ });
    } catch (e) { /* an old browser: the sentence stands without the number */ }
  }

  if (document.readyState === 'complete') {
    fill();
  } else {
    window.addEventListener('load', fill);
  }
}());
