// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// merge_copies_ui.js - the "Merge another copy" panel of pdf/index.html (F3, bim-compiler prompts/PDF_EDITING_BASICS.md F3.2). No PDF, merge or history code here: PdfMerge (merge_copies.js)
//   computes and writes, the page's own swapTo / pushUndo / buildLayer / showHistory (handed in as `host`) keep the document, the undo stack and the history.
// attach(host) with host = { S, stat, swapTo, pushUndo, buildLayer, showHistory, undoButtons, go, openOther(bytes) -> PdfOpen result, env }
// Panel: #mc-btn (choose the other copy) / #mc-file, #mc-say (one sentence), #mc-list (what each side changed), #mc-go (Merge). Log lines: §MERGE-UI-*.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.MergeCopiesUI = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var H = null, $ = function (id) { return document.getElementById(id); }, cur = null;   // cur = { B, plan, picks, name }
  function log(s) { console.log(s); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function say(t, cls) { var s = $('mc-say'); if (!s) return; s.textContent = t; s.className = cls || 'none'; log('§MERGE-UI-SAY class=' + (cls || 'none') + ' text="' + t + '"'); }
  function A() { var S = H.S; return { bytes: S.bytes, items: S.info.items, lines: S.lines }; }
  function reset() { cur = null; var l = $('mc-list'); if (l) l.innerHTML = ''; var g = $('mc-go'); if (g) { g.hidden = true; g.disabled = true; } say(H && H.S.info ? 'Load another copy of this PDF to bring its changes in.' : 'No file open', 'none'); sync(); }
  function sync() { var b = $('mc-btn'); if (b && H) b.disabled = !(H.S.info && H.S.info.textDone) || H.S.busy; }
  function ready() { var go = $('mc-go'); if (!go || !cur) return false; var all = cur.plan.conflicts.every(function (c) { return cur.picks[c.key] === 'a' || cur.picks[c.key] === 'b'; }); go.disabled = !(all && cur.plan.mergeable); return !go.disabled; }
  var OTHER = { 'empty': 'The other file is empty.', 'not-a-pdf': 'The other file is not a PDF.', 'needs-password': 'The other copy is password-protected: it cannot be read here, so it is not merged.', 'wrong-password': 'The other copy is password-protected: it is not merged.', 'damaged': 'The other file is damaged and could not be opened.' };

  async function choose(file) {
    if (!H.S.info || H.S.busy) return;
    await H.S.pend; var bytes = new Uint8Array(await file.arrayBuffer()), r = await H.openOther(bytes);
    if (!r.ok) { var t = OTHER[r.named] || 'The other file could not be read (' + r.message + ').'; log('§MERGE-UI-OTHER ok=false named=other-unreadable reason=' + r.named); cur = null; $('mc-list').innerHTML = ''; $('mc-go').hidden = true; say(t, 'bad'); return; }
    var plan = await PdfMerge.inspect(H.env, A(), { bytes: bytes, items: r.items, lines: r.history });
    cur = { B: { bytes: bytes, items: r.items, lines: r.history }, plan: plan, picks: {}, name: file.name }; render();
  }
  function section(host, title, rows, cls) { if (!rows.length) return; var h = el('div', 'mc-h', title); host.appendChild(h); rows.forEach(function (r) { var d = el('div', 'mc-r' + (cls ? ' ' + cls : ''), r.text || r); host.appendChild(d); }); }
  function render() {
    var P = cur.plan, host = $('mc-list'), go = $('mc-go'); host.innerHTML = ''; go.hidden = true;
    if (!P.ok) { log('§MERGE-UI-PLAN ok=false named=' + P.named); say(P.message, 'bad'); return; }
    var write = P.changes.filter(function (c) { return c.status === 'write'; }), same = P.changes.filter(function (c) { return c.status === 'same'; }), follows = P.changes.filter(function (c) { return c.status === 'follows' && c.before != null; }), refused = P.refused;
    section(host, 'Changed in the other copy, will be written here (' + write.length + ')', write.map(function (c) { return { text: c.words }; }), 'mc-w');
    section(host, 'Totals that follow (' + (follows.length + P.follows.length) + ')', follows.map(function (c) { return { text: c.words }; }).concat(P.follows.map(function (c) { return { text: 'Page ' + c.page + ', ' + c.cell + ' is a total both copies changed: it will follow the figures (this copy\'s change and the other copy\'s)' }; })), 'mc-f');
    if (refused.length) section(host, 'Cannot be written here (' + refused.length + '): nothing is merged', refused.map(function (c) { return { text: c.words }; }), 'mc-x');
    if (P.conflicts.length) {
      host.appendChild(el('div', 'mc-h', 'Changed differently in both copies (' + P.conflicts.length + '): pick one for each'));
      P.conflicts.forEach(function (c, i) {
        var d = el('div', 'mc-r mc-c'); d.dataset.key = c.key; d.appendChild(el('div', 'mc-t', c.words));
        ['a', 'b'].forEach(function (w) { var b = el('button', 'mc-pick', w === 'a' ? 'Keep this copy\'s: ' + (c.a ? c.a.v : '(empty)') : 'Take the other copy\'s: ' + (c.b ? c.b.v : '(empty)')); b.type = 'button'; b.dataset.pick = w; b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', function () { pick(c.key, w, d); }); d.appendChild(b); });
        host.appendChild(d);
      });
    }
    section(host, 'Changed in the other copy, not merged (' + P.notMerged.length + ')', P.notMerged.map(function (n) { return { text: n.words }; }), 'mc-n');
    section(host, 'Already in this file: ' + P.mine.length + (P.mine.length === 1 ? ' change' : ' changes') + ' of this copy since the shared start' + (P.same ? ', ' + P.same + ' recorded the same in both' : ''), P.mine.map(function (c) { return { text: 'Page ' + c.page + ', ' + (c.kind === 'text' ? 'text no. ' + Number(String(c.cell).slice(1)) : 'figure ' + c.cell) + ': ' + c.before + ' -> ' + c.after + (c.who ? ' (' + c.who + (c.at ? ', ' + String(c.at).slice(0, 16).replace('T', ' ') : '') + ')' : '') }; }), 'mc-m');
    var counts = write.length + ' to write, ' + same.length + ' already the same, ' + P.conflicts.length + ' to pick, ' + P.notMerged.length + ' not merged';
    log('§MERGE-UI-PLAN ok=true ' + counts.replace(/, /g, ' ').replace(/ to write/, ' write').replace(/ already the same/, ' same').replace(/ to pick/, ' conflicts').replace(/ not merged/, ' notMerged') + ' refused=' + refused.length + ' totalsFollow=' + (follows.length + P.follows.length));
    go.hidden = false; go.textContent = 'Merge'; ready();
    say('Other copy "' + cur.name + '": ' + P.theirsEntries + (P.theirsEntries === 1 ? ' entry' : ' entries') + ' since the shared start. ' + counts + '.' + (P.conflicts.length ? ' Pick A or B for each conflict, then Merge.' : refused.length ? '' : ' Press Merge to write them here.'), refused.length ? 'bad' : 'good');
  }
  function pick(key, w, row) {
    cur.picks[key] = w; row.querySelectorAll('.mc-pick').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.pick === w)); });
    log('§MERGE-UI-PICK key="' + key + '" pick=' + w + ' ready=' + ready());
  }
  async function go() {
    var S = H.S; if (!cur || !cur.plan.ok || S.busy || !ready()) return;
    S.busy = true; $('mc-go').disabled = true;
    try {
      await S.pend; var a = A(), at = new Date().toISOString(), C = await PdfMerge.commit(H.env, a, cur.B, cur.picks, { actor: 'you', at: at });
      if (!C.ok) { say(C.message, 'bad'); log('§MERGE-UI-DONE ok=false named=' + C.named); return; }
      var before = S.bytes, snapBefore = S.snap, pages = C.pages.length ? C.pages : [S.editPage || 1];
      if (C.pages.length) for (var i = 0; i < C.pages.length; i++) { var r = await H.swapTo(C.bytes, C.pages[i]); if (!r.ok) { await H.swapTo(before, C.pages[0]); say('The merged file did not open again (' + r.message + '). Nothing is merged.', 'bad'); log('§MERGE-UI-DONE ok=false named=reopen'); return; } }
      var R = await PdfMerge.reconcile(H.env, a, C, S.info.items, 'you', at);
      if (!R.ok) { for (var j = 0; j < C.pages.length; j++) await H.swapTo(before, C.pages[j]); say(R.message, 'bad'); log('§MERGE-UI-DONE ok=false named=' + R.named); return; }
      R.entries.forEach(function (e, k) { S.history.push(e); S.lines.push(R.lines[k]); }); S.snap = R.snapshot; S.edits++;
      var u = { merge: true, before: before, after: C.bytes, page: pages[0], pages: pages, snapBefore: snapBefore, snapAfter: R.snapshot, changes: C.changes, change: C.changes[0] || { cell: 'merge', oldText: '', newText: '' }, cell: 'merge', cells: [], sheet: 'merge' };
      H.pushUndo(u); await H.showHistory(); H.go(pages[0]); await H.buildLayer(); $('b-pdf').disabled = false;
      var n = C.res.filter(function (x) { return x.status === 'write'; }).length, kept = cur.plan.conflicts.length;
      cur = null; $('mc-list').innerHTML = ''; $('mc-go').hidden = true;
      say('Merged: ' + n + (n === 1 ? ' change' : ' changes') + ' from the other copy written here' + (kept ? ', ' + kept + (kept === 1 ? ' conflict' : ' conflicts') + ' settled by your picks' : '') + (R.followed.length ? ', ' + R.followed.length + ' total(s) followed' : '') + '. ' + C.otherEntries + ' of its entries are carried in this file\'s history. Ctrl+Z undoes it.', 'good');
      H.stat($('mc-say').textContent);
      log('§MERGE-UI-DONE ok=true writes=' + n + ' pages=' + C.pages.join(',') + ' entries=' + S.history.length + ' followed=' + R.followed.length + ' bytes=' + C.bytes.length + ' edits=' + S.edits);
    } catch (e) { say('The merge stopped: ' + ((e && e.message) || e) + '. Nothing was changed.', 'bad'); log('§MERGE-UI-DONE ok=false named=error message="' + ((e && e.message) || e) + '"'); }
    finally { S.busy = false; sync(); if (cur) ready(); H.undoButtons(); }
  }
  // undo / redo of a merge step (R10): the bytes come back exactly, the history gets ONE entry that returns (or re-applies) every cell the merge changed
  async function step(u, dir) {
    var S = H.S, bytes = dir === 'undo' /*MUT-UNDO*/ ? u.before : u.after, target = dir === 'undo' ? u.snapBefore : u.snapAfter;
    for (var i = 0; i < u.pages.length; i++) { var r = await H.swapTo(bytes, u.pages[i]); if (!r.ok) throw new Error('the ' + dir + ' did not open (' + r.message + ')'); }
    var rec = await PdfMerge.turn(H.env, S.history, S.snap, target || {}, 'you (' + dir + ')');
    if (rec.entry) { S.history.push(rec.entry); S.lines.push(rec.line); }
    S.snap = target; S.editPage = u.page; H.go(u.page); await H.showHistory(); await H.buildLayer();
    H.stat('The merge is ' + (dir === 'undo' ? 'undone' : 'done again') + ' (' + dir + '); the file is exactly as it was ' + (dir === 'undo' ? 'before' : 'after') + ' it.');
    log('§MERGE-UI-' + dir.toUpperCase() + ' pages=' + u.pages.join(',') + ' bytes=' + bytes.length + ' entries=' + S.history.length + ' recorded=' + !!rec.entry + ' ops=' + (rec.entry ? rec.entry.ops : 0));
    reset();
  }
  function attach(host) {
    H = host; var b = $('mc-btn'), f = $('mc-file'); if (!b || !f) return;
    b.addEventListener('click', function () { if (!b.disabled) f.click(); });
    f.addEventListener('change', function () { var file = f.files && f.files[0]; f.value = ''; if (file) choose(file).catch(function (e) { say('The other copy could not be read: ' + ((e && e.message) || e), 'bad'); }); });
    $('mc-go').addEventListener('click', go);
    reset();
  }
  return { attach: attach, reset: reset, sync: sync, step: step, state: function () { return cur; } };
});
