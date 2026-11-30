/* SOUND TEST — the coin-op ROM-test idiom, as a reusable overlay.
   ==========================================================================
   Every serious 1980s coin-op had one: a hex-indexed list of every sound in
   the ROM and a way to trigger each. Capcom shipped it in 1943 and
   Gun.Smoke; it is what MAME's F3 service mode still shows you. It was a
   *diagnostic*, and it became a beloved feature by accident, because it is
   the only place a player can hear the whole score and the whole SFX bank
   deliberately instead of in the middle of being shot at.

   polyasset grafts it because ornaments especially deserve to be heard on
   purpose: they quote the score, and you cannot notice that in the middle
   of a portal transit.

   GAME-AGNOSTIC. Everything comes from a descriptor JSON
   (`polyasset/soundtest.json`) that `polyasset soundtest` generates per
   game, so this file is identical in every title.

   Controls: arrows/WASD move · Enter/Space play · [ ] page · Esc close.

   Doctrine: POLYASSET_PLAYBOOK §Sound test (the coin-op ROM test) ·
   SPLASH_AND_CREDITS_PLAYBOOK.
   ========================================================================== */
(function () {
  'use strict';

  var DESC = './polyasset/soundtest.json';
  var PAGE = 16;                 // one hex page, like the real thing
  var entries = [];
  var cfg = {};
  var cursor = 0;
  var open = false;
  var root = null;
  var ctx = null;
  var master = null;
  var current = null;

  function hex(n, w) {
    var s = n.toString(16).toUpperCase();
    while (s.length < (w || 2)) s = '0' + s;
    return s;
  }

  function audioCtx() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
  }

  // ---- playback -----------------------------------------------------------
  // Three entry kinds, in the order a coin-op would list them:
  //   sfx      -> hand back to the game's own bank (nothing is duplicated)
  //   ornament -> a polyasset .doa/.wav derived from the score
  //   music    -> a catalogue track, played through the game's music system
  function stop() {
    try { if (current && current.stop) current.stop(0); } catch (e) {}
    current = null;
  }

  function playEntry(e) {
    stop();
    if (!e) return;
    if (e.kind === 'sfx') {
      // The game already owns these. Never re-ship a copy for the test.
      try {
        if (window.polyassetSoundTestFx) window.polyassetSoundTestFx(e.id);
      } catch (_) {}
      return;
    }
    if (e.kind === 'music') {
      try {
        if (window.RiderMusic && window.RiderMusic.playTrack) {
          window.RiderMusic.playTrack(e.id);
        } else if (window.polyassetSoundTestMusic) {
          window.polyassetSoundTestMusic(e.id);
        }
      } catch (_) {}
      return;
    }
    var c = audioCtx();
    if (!c) return;
    if (c.state === 'suspended') c.resume().catch(function () {});
    var url = e.file;
    var play = function (buf) {
      try {
        var s = c.createBufferSource();
        s.buffer = buf; s.connect(master); s.start(0);
        current = s;
      } catch (_) {}
    };
    // Prefer the house file through the glue; fall back to the twin.
    var viaGlue = (window.polyasset && window.polyasset.sound && e.house)
      ? window.polyasset.sound(e.house, c).then(function (r) {
          if (r && r.ok && r.decoded && r.decoded.audioBuffer) return r.decoded.audioBuffer;
          throw new Error('glue miss');
        })
      : Promise.reject(new Error('no glue'));
    viaGlue.catch(function () {
      return fetch(url).then(function (r) { return r.arrayBuffer(); })
        .then(function (b) {
          return new Promise(function (res, rej) { c.decodeAudioData(b, res, rej); });
        });
    }).then(play).catch(function () {});
  }

  // ---- the screen ---------------------------------------------------------
  function style() {
    return [
      'position:fixed', 'inset:0', 'z-index:99999',
      'background:#000', 'color:#e8b24a',
      'font:14px/1.5 ui-monospace,Consolas,"Courier New",monospace',
      'padding:4vh 4vw', 'overflow:auto', 'letter-spacing:0.06em'
    ].join(';');
  }

  function render() {
    if (!root) return;
    var page = Math.floor(cursor / PAGE);
    var start = page * PAGE;
    var rows = entries.slice(start, start + PAGE);
    var title = cfg.title || 'SOUND TEST';
    var h = [];
    h.push('<div style="color:#fff;font-weight:700">' + title + '</div>');
    h.push('<div style="opacity:.55;margin:.2em 0 1em">' +
           (cfg.subtitle || 'ROM TEST · SELECT AND PLAY') +
           '  —  PAGE ' + hex(page, 1) + '/' + hex(Math.max(0, Math.ceil(entries.length / PAGE) - 1), 1) +
           '</div>');
    h.push('<table style="border-collapse:collapse">');
    rows.forEach(function (e, i) {
      var idx = start + i;
      var on = idx === cursor;
      var mark = on ? '&#9654;' : '&nbsp;';
      var col = e.kind === 'ornament' ? '#7fd3ff'
              : e.kind === 'music' ? '#c9a0ff' : '#e8b24a';
      h.push('<tr style="' + (on ? 'background:#1c1608;' : '') + '">' +
             '<td style="padding:.1em .8em .1em 0;color:#fff">' + mark + '</td>' +
             '<td style="padding:.1em 1.2em .1em 0;color:#fff">' + hex(idx) + '</td>' +
             '<td style="padding:.1em 1.2em .1em 0;color:' + col + '">' + e.label + '</td>' +
             '<td style="padding:.1em 1.2em .1em 0;opacity:.5">' + (e.kind || '') + '</td>' +
             '<td style="padding:.1em 0;opacity:.45">' + (e.note || '') + '</td>' +
             '</tr>');
    });
    h.push('</table>');
    h.push('<div style="margin-top:1.4em;opacity:.5">' +
           '&#8593;&#8595; SELECT &nbsp; ENTER PLAY &nbsp; [ ] PAGE &nbsp; ESC EXIT</div>');
    if (cfg.footer) {
      h.push('<div style="margin-top:1em;opacity:.4;max-width:70ch">' + cfg.footer + '</div>');
    }
    root.innerHTML = h.join('');
  }

  function show() {
    if (open) return;
    if (!entries.length) return;
    open = true;
    root = document.createElement('div');
    root.setAttribute('style', style());
    root.setAttribute('data-polyasset', 'soundtest');
    document.body.appendChild(root);
    render();
  }

  function hide() {
    stop();
    open = false;
    if (root && root.parentNode) root.parentNode.removeChild(root);
    root = null;
  }

  function onKey(ev) {
    // The opener. F3 by default because that is MAME's service-mode key and
    // this is that screen. A game can rebind or disable it in the descriptor
    // (`openKey`: "F3" | "" to disable) — the module never assumes a game's
    // key map beyond this one.
    var openKey = cfg.openKey === undefined ? 'F3' : cfg.openKey;
    if (!open && openKey && ev.key === openKey) {
      show();
      ev.preventDefault();
      ev.stopPropagation();
      return;
    }
    if (!open) return;
    var k = ev.key;
    // Backspace is a full alias for Escape: in browser fullscreen the
    // browser eats Escape before the page sees it, and no page may prevent
    // that. See POLYASSET_PLAYBOOK §Escape in fullscreen.
    if (k === 'Backspace') k = 'Escape';
    if (k === 'Escape') { hide(); }
    else if (k === 'ArrowDown' || k === 's' || k === 'S') { cursor = Math.min(entries.length - 1, cursor + 1); render(); }
    else if (k === 'ArrowUp' || k === 'w' || k === 'W') { cursor = Math.max(0, cursor - 1); render(); }
    else if (k === ']') { cursor = Math.min(entries.length - 1, cursor + PAGE); render(); }
    else if (k === '[') { cursor = Math.max(0, cursor - PAGE); render(); }
    else if (k === 'Enter' || k === ' ') { playEntry(entries[cursor]); }
    else { return; }
    ev.preventDefault();
    ev.stopPropagation();
  }

  window.addEventListener('keydown', onKey, true);

  fetch(DESC).then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      if (!j) return;
      cfg = j;
      entries = j.entries || [];
    })
    .catch(function () {});

  window.polyassetSoundTest = {
    show: show, hide: hide,
    toggle: function () { open ? hide() : show(); },
    isOpen: function () { return open; },
    entries: function () { return entries.slice(); }
  };
})();
