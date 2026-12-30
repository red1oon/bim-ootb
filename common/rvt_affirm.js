// SPDX-License-Identifier: MIT
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/RVT_AFFIRMATION_BOX.md (owner 2026-12-18: wording B; Witness: W-RVT-AFFIRM). Read the § log after every run.
//        2026-12-30, owner: the same content as a statement and four short lines (the RVT lane's log, section RVT-AFFIRM-COMPACT).
// ISSUE: a Revit (.rvt) file may be opened or written here only by a licensed Revit user, for interoperability. The user must affirm that ONCE per browser storage
//        (clearing site data brings the box back) before any .rvt byte is read or written, in the Viewer's Open door and in the Modeller's open and Save back.
// WHAT:  RvtAffirm.ensure(ctx) -> Promise<{ok, shown}>. Stored record in localStorage 'bimootb_rvt_affirm_v1' = {v, textHash, at}. A changed text re-asks.
//        Cancel / Esc = declined: nothing stored, ok:false, the caller must not read the file. Storage unavailable = ask every time (fail closed).
//        Nothing is sent anywhere. Logs: §RVT_AFFIRM state=affirmed|declined|already ctx=<where> shown=<bool>.
(function (root) {
  'use strict';
  var KEY = 'bimootb_rvt_affirm_v1', V = 1;
  var TEXT = {
    title: 'Revit file support: please confirm',
    q: 'I am a licensed Revit user, and opening or saving a Revit file here is consistent with my Autodesk license agreement.',
    points: [
      'Revit files are supported for interoperability, for licensed Revit users only.',
      'BIM-OOTB is independent of Autodesk: not affiliated, endorsed or sponsored, with no Autodesk code or SDK.',
      'No Autodesk program was disassembled. Support is built from third-party clean-room readers and from files saved by licensed Revit users.',
      'We do not wish to be complicit in any contravention of US law governing commercial software.'
    ],
    yes: 'I affirm', no: 'Cancel'
  };
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(16); }
  var TEXT_HASH = hash([TEXT.title, TEXT.q].concat(TEXT.points, [TEXT.yes, TEXT.no]).join('|'));
  function read() { try { var r = JSON.parse(localStorage.getItem(KEY) || 'null'); return r && r.v === V && r.textHash === TEXT_HASH ? r : null; } catch (e) { return null; } }
  function log(state, ctx, shown) { console.log('§RVT_AFFIRM state=' + state + ' ctx=' + (ctx || '?') + ' shown=' + !!shown + ' text=' + TEXT_HASH); }
  var pending = null;
  function show(ctx) {
    return new Promise(function (resolve) {
      var prev = document.activeElement, ov = document.createElement('div');
      ov.id = 'rvt-affirm'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'rvt-affirm-t');
      ov.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font:14px/1.5 system-ui,sans-serif';
      var box = document.createElement('div');
      box.style.cssText = 'max-width:520px;margin:16px;background:#fff;color:#111;border-radius:10px;padding:20px 22px;box-shadow:0 10px 40px rgba(0,0,0,.4)';
      function el(tag, txt, css) { var e = document.createElement(tag); e.textContent = txt; if (css) e.style.cssText = css; return e; }
      var t = el('h2', TEXT.title, 'margin:0 0 10px;font-size:17px'); t.id = 'rvt-affirm-t';
      var bar = document.createElement('div'); bar.style.cssText = 'display:flex;gap:10px;justify-content:flex-end;margin-top:16px';
      var no = el('button', TEXT.no, 'padding:8px 16px;border:1px solid #888;background:#fff;border-radius:6px;cursor:pointer'), yes = el('button', TEXT.yes, 'padding:8px 16px;border:0;background:#0b6;color:#fff;border-radius:6px;cursor:pointer;font-weight:600');
      no.id = 'rvt-affirm-no'; yes.id = 'rvt-affirm-yes'; no.type = yes.type = 'button';
      bar.appendChild(no); bar.appendChild(yes);
      var ul = document.createElement('ul'); ul.id = 'rvt-affirm-points'; ul.style.cssText = 'margin:0;padding-left:20px';
      TEXT.points.forEach(function (x) { ul.appendChild(el('li', x, 'margin:0 0 6px')); });
      var q = el('p', TEXT.q, 'margin:0 0 10px;font-weight:600'); q.id = 'rvt-affirm-q';
      box.appendChild(t); box.appendChild(q); box.appendChild(ul); box.appendChild(bar);
      ov.appendChild(box); document.body.appendChild(ov);
      function done(ok) { document.removeEventListener('keydown', key, true); if (ov.parentNode) ov.parentNode.removeChild(ov); try { if (prev && prev.focus) prev.focus(); } catch (e) { } resolve(ok); }
      function key(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); }
        else if (e.key === 'Tab') { var f = [no, yes], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + 2) % 2].focus(); }
      }
      document.addEventListener('keydown', key, true);
      yes.addEventListener('click', function () { done(true); }); no.addEventListener('click', function () { done(false); });
      no.focus();   // the safe default
    });
  }
  function ensure(ctx) {
    if (read()) { log('already', ctx, false); return Promise.resolve({ ok: true, shown: false }); }
    if (pending) return pending.then(function (r) { return { ok: r.ok, shown: false }; });   // two routes at once share ONE box
    pending = show(ctx).then(function (ok) {
      if (ok) { try { localStorage.setItem(KEY, JSON.stringify({ v: V, textHash: TEXT_HASH, at: new Date().toISOString() })); } catch (e) { /* storage unavailable: this time only */ } }
      log(ok ? 'affirmed' : 'declined', ctx, true); pending = null; return { ok: ok, shown: true };
    });
    return pending;
  }
  var API = { ensure: ensure, KEY: KEY, TEXT: TEXT, TEXT_HASH: TEXT_HASH, hash: hash };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.RvtAffirm = API;
})(typeof window !== 'undefined' ? window : this);
