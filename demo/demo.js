/* The demo page controller (demo/index.html): scenario buttons, the free-text box, Start over, deep links.
 * The scenarios and the renderer are in ../assets/js/demo-core.js (window.NeopiqDemo), shared with the homepage.
 * Same house rules: no network, no storage, no framework, nothing leaves this page (check-site.py rule 9).
 */
(function () {
  'use strict';
  var D = window.NeopiqDemo;
  if (!D) return;

  var thread = document.getElementById('demo-thread');
  var status = document.getElementById('demo-status');
  var buttons = Array.prototype.slice.call(document.querySelectorAll('.demo-scenarios button[data-scenario]'));
  var form = document.getElementById('demo-form');
  var input = document.getElementById('demo-input');
  var resetBtn = document.getElementById('demo-reset');
  var active = null;
  var EMPTY = 'Pick a scenario, or type a request. Nothing you do here reaches Microsoft or leaves this page.';

  function press(id) {
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-scenario') === id ? 'true' : 'false'); });
  }

  var player = D.create(thread, {
    root: '../',
    status: status,
    convertTemplate: document.getElementById('demo-convert'),
    onStart: function (id) { active = id; press(id); }
  });

  buttons.forEach(function (b) {
    b.addEventListener('click', function () { player.start(b.getAttribute('data-scenario')); });
  });

  if (form) {
    form.hidden = false;   /* shown only with script: without it a submit would put the text in a URL (R2 L5) */
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var text = input.value.trim();
      if (!text) return;
      var id = D.pick(text);
      if (id) {
        player.start(id);
        var note = document.createElement('p');
        note.className = 'msg msg--system';
        note.textContent = 'Nearest scripted scenario for “' + text + '”: ' + D.SCENARIOS[id].label;
        thread.insertBefore(note, thread.firstChild);
      } else {
        active = null;
        press(null);
        player.unknown(text);
      }
      input.value = '';
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      active = null;
      press(null);
      player.empty(EMPTY);
      if (status) status.textContent = 'Cleared.';
    });
  }

  /* The scroll keys on the request list (added 2026-12-23, the review of PR 96). When the list beside the conversation
     is at its end in the key's direction, the browser normally passes PageDown, End or an arrow key on to the page. At
     some window widths, zoom levels and display scalings the list stops less than one screen pixel short of its end;
     the browser then keeps trying to move the list and the page never moves. So: when the list is within 1.5 pixels
     of its end (1.5 screen pixels when zoomed out) and the page has not moved 120 ms after the key, the page moves as
     the browser would have moved it (seven eighths of the window per page key, 40 pixels per arrow, End and Home to the
     end and the top; smooth unless the visitor asks for reduced motion, site.css). Wherever the browser passes the key
     on itself, nothing here acts. A list with room, a key with Shift, Ctrl, Alt or Meta, a key in the text box and the
     one-column layout (the list is part of the page) are left to the browser.
     The same after a mouse press or a tap on a part of the list that cannot take the focus, such as its heading (the
     second review of PR 96): the focus stays on the page body, but the browser scrolls the list that was pressed. So a
     key on the body counts as a key in the list while the last press was inside the list. There the space bar scrolls
     one page down as well (on a request it presses the button, and nothing here acts). */
  var side = document.querySelector('.demo-side');
  var KEY_DIR = { PageDown: 1, End: 1, ArrowDown: 1, PageUp: -1, Home: -1, ArrowUp: -1 };
  var pressedInSide = false;
  if (side) {
    document.addEventListener('mousedown', function (ev) { pressedInSide = side.contains(ev.target); }, true);
    document.addEventListener('keydown', function (ev) {
      var t = ev.target;
      var onBody = t === document.body || t === document.documentElement;
      if (onBody ? !pressedInSide : !side.contains(t)) return;
      var dir = KEY_DIR[ev.key] || (onBody && ev.key === ' ' ? 1 : 0);
      if (!dir || ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      if (t && t.closest && t.closest('input, textarea, select, [contenteditable]')) return;
      var oy = window.getComputedStyle(side).overflowY;
      if (oy !== 'auto' && oy !== 'scroll') return;
      var slack = 1.5 * Math.max(1, 1 / (window.devicePixelRatio || 1));
      var room = dir > 0 ? side.scrollHeight - side.clientHeight - side.scrollTop : side.scrollTop;
      if (room > slack) return;
      var root = document.scrollingElement || document.documentElement;
      var y0 = window.scrollY;
      var step = ev.key.indexOf('Arrow') === 0 ? 40 : Math.round(root.clientHeight * 0.875);
      var target = ev.key === 'End' ? root.scrollHeight : (ev.key === 'Home' ? 0 : y0 + dir * step);
      window.setTimeout(function () {
        if (Math.abs(window.scrollY - y0) > 0.5) return;
        side.scrollTop = dir > 0 ? side.scrollHeight : 0;
        window.scrollTo(0, target);
      }, 120);
    });
  }

  /* deep links: demo/#joiner, #leaver, #licences, #roles, #folder, #azure, #powerplatform, #copilot; #mailbox (the
     shared-mailbox request until 2026-12-03 - mailboxes are read only in ChatAdmin) plays the folder request instead */
  var ALIAS = { mailbox: 'folder' };
  var hash = (location.hash || '').replace('#', '');
  hash = ALIAS[hash] || hash;
  if (D.SCENARIOS[hash]) {
    player.start(hash);
  } else {
    player.empty(EMPTY);
  }
  window.addEventListener('hashchange', function () {
    var h = (location.hash || '').replace('#', '');
    h = ALIAS[h] || h;
    if (D.SCENARIOS[h] && h !== active) player.start(h);
  });
})();
