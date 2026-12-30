// SPDX-License-Identifier: MIT
// first_step.js — what a newcomer meets: the house, the card with three choices, "keep it on this computer" (prompts/SPEC_FIRST_STEP.md — Witness: W-FIRST-STEP).
// Loaded only when needed: by ?start=duplex, by the person's first own change, or by the two rows in Help. It opens nothing itself: the Open panel's own doors do.
(function (root, factory) { root.FirstStep = factory(); })(window, function () {
  'use strict';
  var TAG = '§FIRST-STEP', CHOICE = 'mod_start_choice', OFFERED = 'mod_keep_offered', GUIDE = 'https://red1oon.github.io/BIMCompiler/OFFLINE_INSTALL_GUIDE/';
  function stored(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* a private window: asked again next time */ } }
  function gone(id) { var e = document.getElementById(id); if (e) e.remove(); }
  // a card in the middle, or aside so that the house beside it is seen: a title and rows [{id, label, line, go}]
  function panel(id, title, rows, closable, aside) {
    gone(id); var d = document.createElement('div'); d.id = id; d.className = aside ? 'fs-aside' : 'fs-mid'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', title);
    d.style.cssText = 'position:fixed;z-index:60;width:340px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;background:rgba(20,22,30,.95);border:1px solid #39404f;border-radius:14px;padding:18px;color:#e2e6ee;font:14px system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.55)';
    d.innerHTML = '<div style="display:flex;align-items:center;margin-bottom:12px"><b style="flex:1;font-size:17px">' + title + '</b>' + (closable ? '<button data-close aria-label="Close" style="background:none;border:0;color:#8b94a7;font-size:18px;cursor:pointer;padding:4px 8px">✕</button>' : '') + '</div>' +
      rows.map(function (r) { return '<button data-go="' + r.id + '" style="display:block;width:100%;text-align:left;margin-top:8px;padding:11px 14px;background:#232733;border:1px solid #39404f;border-radius:10px;color:inherit;font:inherit;cursor:pointer"><b>' + r.label + '</b><span data-line style="display:block;margin-top:2px;color:#9aa3b5;font-size:12.5px">' + r.line + '</span></button>'; }).join('');
    d.addEventListener('click', function (ev) { if (ev.target.closest('[data-close]')) { d.remove(); return; } var b = ev.target.closest('[data-go]'); if (b) rows.filter(function (r) { return r.id === b.getAttribute('data-go'); })[0].go(); });
    if (!document.getElementById('fs-css')) { var c = document.createElement('style'); c.id = 'fs-css'; c.textContent = '.fs-mid{left:50%;top:50%;transform:translate(-50%,-50%)}.fs-aside{right:84px;top:50%;transform:translateY(-50%)}@media(max-width:700px){.fs-aside{right:auto;left:16px;top:auto;bottom:16px;transform:none}}'; document.head.appendChild(c); }
    document.body.appendChild(d); return d;
  }

  // the three choices. None deletes anything: the house's changes and the plain page's drawing are kept in two logs
  function card(why) {
    var B = window.Bonsai;
    panel('first-step', 'A real house, ready to change', [
      { id: 'house', label: 'Change this house', line: 'Move a wall, add a door. Undo takes anything back.', go: function () { store(CHOICE, 'house'); gone('first-step'); if (window.__dwName !== 'Duplex') B.openDoor.resident('Duplex'); window.setStat('Click a wall to pick it. Ctrl+Z takes back your last change.'); console.log(TAG + ' choice=house'); } },
      { id: 'file', label: 'Open my own file', line: 'IFC, Revit (.rvt) or a saved drawing (.db). It stays on this computer.', go: function () { console.log(TAG + ' choice=file (the card goes when a file is picked)'); window.addEventListener('modeller:file-picked', function () { gone('first-step'); }, { once: true }); B.openDoor.local(); } },
      { id: 'empty', label: 'Start from an empty page', line: 'Draw your own, from the first wall.', go: function () { store(CHOICE, 'empty'); console.log(TAG + ' choice=empty'); location.href = 'modeller.html'; } }
    ], why === 'help', true);
    console.log(TAG + ' card shown why=' + why);
  }
  // ?start=duplex: after the page has restored what was drawn here, so that a person's own work is never covered (§1's table)
  function start() {
    var last = stored(CHOICE), own = window.Bonsai.oplog.length;
    if (last === 'empty' || (!last && own)) { console.log(TAG + ' start: own page kept choice=' + last + ' parts=' + own); return; }
    console.log(TAG + ' start: the house choice=' + last); window.setStat('Opening the house…'); window.Bonsai.openDoor.resident('Duplex'); if (!last) card('first-visit');
    var t0 = Date.now(); window.addEventListener('bonsai:oplog', function up() { if (!window.Bonsai.group().children.length) return; window.removeEventListener('bonsai:oplog', up); window.setStat('Drag to turn the house, scroll to come closer.'); console.log(TAG + ' house drawn ms=' + (Date.now() - t0)); });
  }

  // ── keep it on this computer (§3) ──
  function keepCard() {
    gone('keep-line'); var ios = /iPhone|iPad|iPod/.test(navigator.platform), offer = window._installPrompt;
    var d = panel('keep-card', 'Keep it on this computer', [
      { id: 'offline', label: 'Keep it for use without the network', line: 'Stores the whole Modeller here and checks every file.', go: function () { if (!window.Offline) { window.setStat('This browser cannot keep a page for use without the network.'); return; } gone('keep-card'); window.Offline.choose(); } },
      { id: 'install', label: 'Install it as an app', line: offer ? 'Its own window and icon.' : ios ? 'Tap Share, then Add to Home Screen.' : 'In your browser’s menu, choose Install or Add to Home screen.', go: function () { if (!offer) return; offer.prompt(); offer.userChoice.then(function (r) { console.log(TAG + ' install=' + r.outcome); window._installPrompt = null; gone('keep-card'); }); } },
      { id: 'self', label: 'Download everything and run it yourself', line: 'For a place with no network at all. The guide opens in a new tab.', go: function () { window.open(GUIDE, '_blank', 'noopener'); } }
    ], true);
    console.log(TAG + ' keep card shown installable=' + !!offer);
    if (window.Offline) window.Offline.status().then(function (st) { if (st.chosen && st.ready) d.querySelector('[data-go=offline] [data-line]').textContent = 'Done: ' + st.text; }).catch(function (e) { console.warn(TAG + ' status ' + e.message); });
  }
  // the quiet line after the first own change: once on a device, and not where the choice was already made
  async function offerKeep() {
    if (stored(OFFERED) || !window.Offline) return; store(OFFERED, '1');
    var st = await window.Offline.status().catch(function () { return {}; }); if (st.chosen) return;
    var d = document.createElement('div'); d.id = 'keep-line'; d.setAttribute('role', 'status');
    d.style.cssText = 'position:fixed;left:50%;bottom:100px;transform:translateX(-50%);z-index:42;display:flex;gap:6px;align-items:center;background:rgba(20,22,30,.92);border:1px solid #39404f;border-radius:9px;padding:4px 6px 4px 12px;font:13px system-ui,sans-serif';
    d.innerHTML = '<button data-keep style="background:none;border:0;color:#9fd4f7;font:inherit;cursor:pointer;padding:5px 0">Keep it on this computer</button><button data-close aria-label="Close" style="background:none;border:0;color:#8b94a7;font:inherit;cursor:pointer;padding:5px 8px">✕</button>';
    d.addEventListener('click', function (ev) { if (ev.target.closest('[data-keep]')) keepCard(); else if (ev.target.closest('[data-close]')) d.remove(); });
    document.body.appendChild(d); console.log(TAG + ' keep line shown after the first own change');
  }
  return { start: start, card: card, keepCard: keepCard, offerKeep: offerKeep };
});
