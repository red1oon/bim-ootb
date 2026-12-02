// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// verify_ui.js - the screen of "Verify this file": a side-panel button and a panel with verify.js's words (facts, no verdict words), the file's SHA-256 and a Copy button.
// Implementing bim-compiler prompts/PDF_EDITING_BASICS.md F2 (F2.2 R2-R4) - Witness: W-VERIFY page cases (VF1-VF6). Nothing here judges: it shows what Verify.report says of the file AS OPENED.
// attach({ stat }) once; opened(bytes, name, check) when a file has been opened (PdfHistory.check's result); reset() when it is closed; open() / close() the panel.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.VerifyUI = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var G = typeof window !== 'undefined' ? window : {}, H = null, F = null, panel = null, btn = null, styled = false, seq = 0;
  function log(s) { if (typeof console !== 'undefined') console.log(s); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function css() {
    if (styled) return; styled = true; var s = el('style');
    s.textContent = '#vf-panel{position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:26;width:min(560px,94vw);max-height:80vh;overflow:auto;background:var(--panel,#fff);color:var(--ink,#1c2430);border:1px solid var(--accent,#1f6feb);border-radius:8px;box-shadow:0 8px 30px rgba(0,0,0,.32);padding:10px 14px 12px;font-size:14px;line-height:1.45}' +
      '#vf-panel[hidden]{display:none}#vf-panel .vf-h{font-weight:700;font-size:15px;margin:0 26px 6px 0}#vf-panel .vf-x{position:absolute;top:6px;right:8px;border:0;background:transparent;color:inherit;cursor:pointer;font-size:16px;min-height:0;padding:0 4px}' +
      '#vf-panel p{margin:6px 0;overflow-wrap:anywhere}#vf-panel .vf-sha{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0}#vf-panel code{font:12px/1.35 ui-monospace,monospace;background:var(--bg,#f4f5f7);border:1px solid var(--line,#d5dae1);border-radius:4px;padding:3px 6px;overflow-wrap:anywhere}' +
      '#vf-panel .vf-scope{color:var(--mute,#5c6776);font-size:13px}#vf-panel button.vf-copy{min-height:28px;padding:2px 10px}#vf-sec{margin:4px 0 2px}#vf-btn{display:block;width:100%;margin:4px 0 2px}';
    document.head.appendChild(s);
  }
  function section() {   // the side panel's own section, made here (the page's markup stays as it is): a heading and one button
    if (btn) return; var aside = document.querySelector('aside'); if (!aside) return; css();
    var h = el('h3', '', 'Verify'); h.id = 'vf-h'; btn = el('button', '', 'Verify this file'); btn.id = 'vf-btn'; btn.type = 'button'; btn.disabled = true; btn.title = 'What this file says about itself: the history it carries, and its SHA-256 to compare with a number you were given';
    btn.addEventListener('click', function () { open(); }); var hist = Array.prototype.filter.call(aside.querySelectorAll('h3'), function (x) { return x.textContent === 'History'; })[0];
    var xh = el('h3', '', 'Explain'), xs = el('div', 'none', 'Click a figure on the page: how its number is produced.'); xs.id = 'ex-hint';   // F2b: the way in (a figure is clicked on the page itself)
    if (hist) { aside.insertBefore(h, hist); aside.insertBefore(btn, hist); aside.insertBefore(xh, hist); aside.insertBefore(xs, hist); } else { aside.appendChild(h); aside.appendChild(btn); aside.appendChild(xh); aside.appendChild(xs); }
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return 'clipboard'; } catch (e) { /* fall back */ }
    var t = el('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } t.remove(); return ok ? 'execCommand' : null;
  }
  async function open() {
    if (!F) return null; var my = ++seq, r = await G.Verify.report(G.PdfHistory, F.check, F.bytes); if (my !== seq || !F) return null;
    if (!panel) { css(); panel = el('div'); panel.id = 'vf-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Verify this file'); document.body.appendChild(panel); }
    panel.hidden = false; panel.innerHTML = ''; panel.dataset.state = r.state;
    var x = el('button', 'vf-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', close); panel.appendChild(x);
    panel.appendChild(el('div', 'vf-h', 'Verify this file: ' + r.title));
    r.lines.forEach(function (l) {
      if (l.indexOf('SHA-256 of the file as opened: ') === 0) {
        var row = el('div', 'vf-sha'); row.appendChild(el('span', '', 'SHA-256 of the file as opened:')); var c = el('code', '', r.sha); c.id = 'vf-sha'; row.appendChild(c);
        var b = el('button', 'vf-copy', 'Copy'); b.type = 'button'; b.id = 'vf-copy'; b.addEventListener('click', async function () { var how = await copy(r.sha); b.textContent = how ? 'Copied' : 'Could not copy'; log('§VERIFY-COPY ok=' + !!how + ' via=' + how + ' length=' + r.sha.length); }); row.appendChild(b); panel.appendChild(row);
      } else panel.appendChild(el('p', l === G.Verify.SCOPE ? 'vf-scope' : '', l));
    });
    log('§VERIFY-PANEL state=' + r.state + ' file="' + F.name + '" lines=' + r.lines.length + ' text="' + r.lines.join(' | ').replace(/"/g, "'") + '"');
    return r;
  }
  function close() { seq++; if (panel) panel.hidden = true; }
  function opened(bytes, name, check) { section(); F = { bytes: bytes, name: name, check: check }; if (btn) btn.disabled = false; if (panel && !panel.hidden) open(); }
  function reset() { F = null; close(); if (btn) btn.disabled = true; }
  function attach(h) { H = h || {}; section(); document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !e.defaultPrevented && panel && !panel.hidden) { e.preventDefault(); close(); } }); }
  return { attach: attach, opened: opened, reset: reset, open: open, close: close };
});
