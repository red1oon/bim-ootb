// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// pictures_ui.js - the page's half of "adjust an existing picture" (bim-compiler prompts/PDF_EDITING_BASICS.md E3a R8): click an adjustable picture -> a box with four corner handles on the page and a "Picture" panel
//   in the side panel (turn, flip, crop, replace, delete; what the file still holds is said in words). Drag the body = move; drag a corner = resize keeping proportions (Shift = free); arrow keys nudge 1 pt (Shift 10); Delete removes.
//   NO PDF code here: every change is ONE call of PdfPictures.rewrite on the file's bytes, then the host's own swapTo / pushUndo / afterChange (index.html), so a picture edit is undone, recorded in the history and
//   saved exactly like a text edit. Nothing is uploaded: a replacement picture is read on this device.
// attach(host) with host = { S, swapTo, pushUndo, afterChange, stat }   select(t)   clear()   sync()   (t = a layer target of kind 'image' with t.pic from PdfPictures.list)
(function (root, factory) { root.PicturesUI = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var H = null, cur = null, cropMode = null, panel = null, panelH = null, drag = null, notes = '';
  var SAY_FILE = 'Nothing is uploaded: a picture you choose is read on this device. Any change to the file breaks a real digital signature it carries (a picture of a signature is not one).';
  var CSS = '.pic-sel{position:absolute;border:2px solid #1769e0;box-sizing:border-box;z-index:6;touch-action:none;cursor:move;background:rgba(23,105,224,.06)}' +
    '.pic-h{position:absolute;width:14px;height:14px;background:#fff;border:2px solid #1769e0;box-sizing:border-box;touch-action:none;z-index:7}' +
    '.pic-h[data-h=tl]{left:-8px;top:-8px;cursor:nwse-resize}.pic-h[data-h=tr]{right:-8px;top:-8px;cursor:nesw-resize}.pic-h[data-h=bl]{left:-8px;bottom:-8px;cursor:nesw-resize}.pic-h[data-h=br]{right:-8px;bottom:-8px;cursor:nwse-resize}' +
    '.pic-e{position:absolute;background:#d9480f;touch-action:none;z-index:7}.pic-e[data-e=l],.pic-e[data-e=r]{top:0;bottom:0;width:8px;cursor:ew-resize}.pic-e[data-e=t],.pic-e[data-e=b]{left:0;right:0;height:8px;cursor:ns-resize}' +
    '.pic-e[data-e=l]{left:-4px}.pic-e[data-e=r]{right:-4px}.pic-e[data-e=t]{top:-4px}.pic-e[data-e=b]{bottom:-4px}' +
    '.pic-sel.crop{border-color:#d9480f;border-style:dashed;cursor:default}' +
    '#pic-panel button{margin:2px 2px 2px 0}#pic-panel .pic-n{font-size:12px;color:#445;margin-top:6px;line-height:1.35}#pic-panel .pic-g{font-size:12px;color:#223;margin:4px 0}';
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function log(s) { console.log(s); }
  function r2(v) { return Math.round(v * 100) / 100; }
  function pageDiv(p) { return document.querySelector('.pg[data-p="' + p + '"]'); }
  function dims() { return H.S.info.sizes[H.S.layer.page - 1]; }   // [W, H] in page points
  function place(e, b, W, Hh) { e.style.left = (b[0] / W * 100) + '%'; e.style.top = (b[1] / Hh * 100) + '%'; e.style.width = ((b[2] - b[0]) / W * 100) + '%'; e.style.height = ((b[3] - b[1]) / Hh * 100) + '%'; }
  function attach(host) {
    H = host; var st = el('style'); st.textContent = CSS; document.head.appendChild(st);
    var aside = document.querySelector('aside'); if (aside) { panelH = el('h3', '', 'Picture'); panelH.id = 'pic-h'; panelH.hidden = true; panel = el('div'); panel.id = 'pic-panel'; panel.hidden = true; aside.insertBefore(panelH, aside.firstChild); aside.insertBefore(panel, panelH.nextSibling); }
    document.addEventListener('keydown', function (e) {
      if (!cur || cropMode || H.S.busy) return; var tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable)) return; if (e.ctrlKey || e.metaKey || e.altKey) return;
      var step = e.shiftKey ? 10 : 1, k = e.key;
      if (k === 'ArrowLeft') { e.preventDefault(); nudge(-step, 0); } else if (k === 'ArrowRight') { e.preventDefault(); nudge(step, 0); } else if (k === 'ArrowUp') { e.preventDefault(); nudge(0, -step); } else if (k === 'ArrowDown') { e.preventDefault(); nudge(0, step); }
      else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); act({ op: 'delete' }); } else if (k === 'Escape') clear();
    });
  }
  function clear() { var had = !!cur; cur = null; cropMode = null; drag = null; document.querySelectorAll('.pic-sel').forEach(function (x) { x.remove(); }); if (panel) { panel.hidden = true; panelH.hidden = true; panel.textContent = ''; } if (had) log('§PIC-SELECT none=true'); }
  // the layer was rebuilt (an edit, a scroll to another page): the box follows the picture if it is still there, else goes
  function sync() {
    if (!cur || !H.S.layer) return clear(); var L = H.S.layer, id = cur.pic.id;
    var t = L.targets.list.filter(function (x) { return x.kind === 'image' && !x.lock && x.pic && x.pic.id === id; })[0]; if (!t || L.page !== cur.page) return clear(); show(t);
  }
  function select(t, keep) { if (!H || !t || !t.pic || t.lock) return; cropMode = null; if (!keep) notes = ''; show(t); render(); log('§PIC-SELECT page=' + H.S.layer.page + ' pic=' + t.pic.id + ' box=' + t.pic.box.join(',') + ' crop=' + (t.pic.crop ? t.pic.crop.join(',') : 'none') + ' lock=none'); }
  function show(t) {
    document.querySelectorAll('.pic-sel').forEach(function (x) { x.remove(); });
    var L = H.S.layer, div = pageDiv(L.page); if (!div) return; var d = dims(), W = d[0], Hh = d[1];
    cur = { t: t, pic: t.pic, page: L.page, box: t.pic.visible.slice() };
    var ov = el('div', 'pic-sel' + (cropMode ? ' crop' : '')); ov.dataset.pic = t.pic.id; ov.dataset.page = L.page; place(ov, cropMode ? cropMode.rect : cur.box, W, Hh);
    if (cropMode) ['l', 'r', 't', 'b'].forEach(function (e) { var h = el('div', 'pic-e'); h.dataset.e = e; ov.appendChild(h); });
    else ['tl', 'tr', 'bl', 'br'].forEach(function (c) { var h = el('div', 'pic-h'); h.dataset.h = c; ov.appendChild(h); });
    ov.addEventListener('pointerdown', down); div.appendChild(ov); cur.ov = ov; render();
  }
  function upright() { var m = cur.pic.m; return Math.abs(m[1]) < 1e-9 && Math.abs(m[2]) < 1e-9; }
  // ── the panel ──
  function btn(id, label, title, fn) { var b = el('button', '', label); b.id = id; b.type = 'button'; b.title = title; b.addEventListener('click', fn); return b; }
  function render() {
    if (!panel || !cur) return; var p = cur.pic, b = p.box, vb = cur.box; panel.textContent = ''; panelH.hidden = false; panel.hidden = false;
    var g = el('div', 'pic-g'); g.id = 'pic-box'; g.textContent = 'Page ' + cur.page + ', picture ' + p.objNum + ': at ' + r2(b[0]) + ', ' + r2(b[1]) + ' pt, ' + r2(b[2] - b[0]) + ' x ' + r2(b[3] - b[1]) + ' pt' + (p.crop ? ' (cropped to ' + r2(p.crop[2] - p.crop[0]) + ' x ' + r2(p.crop[3] - p.crop[1]) + ')' : '') + '.'; panel.appendChild(g);
    if (cropMode) {
      panel.appendChild(el('div', 'pic-g', 'Drag the orange edges to choose what shows, then Apply crop.')); panel.appendChild(btn('pic-crop-apply', 'Apply crop', 'Cut the picture to the box', function () { applyCrop(); })); panel.appendChild(btn('pic-crop-cancel', 'Cancel', 'Leave the picture as it is', function () { cropMode = null; show(cur.t); }));
    } else {
      [['pic-turn-l', 'Turn left', 'Turn 90 degrees anticlockwise', { op: 'rotate', deg: -90 }], ['pic-turn-r', 'Turn right', 'Turn 90 degrees clockwise', { op: 'rotate', deg: 90 }], ['pic-flip-h', 'Flip across', 'Mirror left to right', { op: 'flip', axis: 'h' }], ['pic-flip-v', 'Flip up-down', 'Mirror top to bottom', { op: 'flip', axis: 'v' }]].forEach(function (x) { panel.appendChild(btn(x[0], x[1], x[2], function () { act(x[3]); })); });
      panel.appendChild(btn('pic-crop', 'Crop', 'Choose the part of the picture that shows', function () { cropMode = { rect: (p.crop || p.box).slice() }; show(cur.t); }));
      if (p.crop) panel.appendChild(btn('pic-uncrop', 'Remove crop', 'Show the whole picture again', function () { act({ op: 'uncrop' }); }));
      panel.appendChild(btn('pic-replace', 'Replace…', 'Choose another PNG or JPEG picture for this place', function () { pickImage(); }));
      panel.appendChild(btn('pic-delete', 'Delete', 'Remove this picture from the page (Delete key)', function () { act({ op: 'delete' }); }));
      panel.appendChild(btn('pic-done', 'Done', 'Leave the picture', function () { clear(); }));
      panel.appendChild(el('div', 'pic-g', 'Drag the picture to move it; drag a corner to resize it' + (upright() ? ' (Shift: free, no proportions)' : '') + '. Arrow keys nudge 1 pt (Shift: 10).'));
    }
    var n = el('div', 'pic-n'); n.id = 'pic-note'; n.textContent = (notes ? notes + ' ' : '') + SAY_FILE; panel.appendChild(n);
  }
  function pickImage() {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/png,image/jpeg'; inp.style.display = 'none'; document.body.appendChild(inp);
    inp.addEventListener('change', function () { var f = inp.files && inp.files[0]; inp.remove(); if (!f) return; var rd = new FileReader(); rd.onload = function () { act({ op: 'replace', image: new Uint8Array(rd.result), imageName: f.name }); }; rd.readAsArrayBuffer(f); });
    inp.click();
  }
  // ── the pointer: move (body), resize (corner), crop edges ──
  function scale() { var r = cur.ov.parentNode.getBoundingClientRect(), d = dims(); return { kx: d[0] / r.width, ky: d[1] / r.height }; }
  function down(ev) {
    if (!cur || H.S.busy || (ev.button != null && ev.button > 0)) return; var tg = ev.target, h = tg.dataset && tg.dataset.h, e = tg.dataset && tg.dataset.e, k = scale();
    ev.preventDefault(); ev.stopPropagation();
    if (cropMode) { if (!e) return; drag = { kind: 'edge', e: e, x: ev.clientX, y: ev.clientY, k: k, r0: cropMode.rect.slice() }; }
    else if (h) drag = { kind: 'resize', h: h, x: ev.clientX, y: ev.clientY, k: k, b0: cur.box.slice(), free: !!ev.shiftKey };
    else drag = { kind: 'move', x: ev.clientX, y: ev.clientY, k: k, b0: cur.box.slice() };
    try { cur.ov.setPointerCapture(ev.pointerId); } catch (x) { /* no capture */ }
    cur.ov.addEventListener('pointermove', moveFn); cur.ov.addEventListener('pointerup', upFn); cur.ov.addEventListener('pointercancel', cancelFn);
  }
  function geom(ev) {   // the dragged box in page points
    var dx = (ev.clientX - drag.x) * drag.k.kx, dy = (ev.clientY - drag.y) * drag.k.ky, b = drag.b0, W = null;
    if (drag.kind === 'move') return { b: [b[0] + dx, b[1] + dy, b[2] + dx, b[3] + dy], dx: dx, dy: dy };
    if (drag.kind === 'edge') { var r = drag.r0.slice(), p = cur.pic.box; if (drag.e === 'l') r[0] = Math.max(p[0], Math.min(r[2] - 1, r[0] + dx)); if (drag.e === 'r') r[2] = Math.min(p[2], Math.max(r[0] + 1, r[2] + dx)); if (drag.e === 't') r[1] = Math.max(p[1], Math.min(r[3] - 1, r[1] + dy)); if (drag.e === 'b') r[3] = Math.min(p[3], Math.max(r[1] + 1, r[3] + dy)); return { b: r }; }
    var w0 = b[2] - b[0], h0 = b[3] - b[1], ax = /l$/.test(drag.h) ? b[2] : b[0], ay = /^t/.test(drag.h) ? b[3] : b[1], hx = /l$/.test(drag.h) ? b[0] : b[2], hy = /^t/.test(drag.h) ? b[1] : b[3];   // the corner opposite the handle stays
    var nx = hx + dx, ny = hy + dy, sx = Math.abs(nx - ax) / w0, sy = Math.abs(ny - ay) / h0, free = drag.free && upright();
    if (!free) sx = sy = Math.max(sx, sy); sx = Math.max(0.02, Math.min(50, sx)); sy = Math.max(0.02, Math.min(50, sy));
    var nw = w0 * sx, nh = h0 * sy, X0 = /l$/.test(drag.h) ? ax - nw : ax, Y0 = /^t/.test(drag.h) ? ay - nh : ay; W = [X0, Y0, X0 + nw, Y0 + nh];
    return { b: W, sx: sx, sy: sy, anchor: (/^t/.test(drag.h) ? 'b' : 't') + (/l$/.test(drag.h) ? 'r' : 'l'), free: free };
  }
  function moveFn(ev) { if (!drag) return; var g = geom(ev), d = dims(); place(cur.ov, g.b, d[0], d[1]); }
  function endDrag() { if (!cur || !cur.ov) { drag = null; return; } cur.ov.removeEventListener('pointermove', moveFn); cur.ov.removeEventListener('pointerup', upFn); cur.ov.removeEventListener('pointercancel', cancelFn); }
  function cancelFn() { endDrag(); drag = null; if (cur) show(cur.t); }
  function upFn(ev) {
    var d0 = drag; endDrag(); if (!d0) return; var g = geom(ev); drag = null;
    if (d0.kind === 'edge') { cropMode.rect = g.b; place(cur.ov, g.b, dims()[0], dims()[1]); return; }
    if (Math.hypot(ev.clientX - d0.x, ev.clientY - d0.y) < 3) { if (cur) show(cur.t); return; }   // a click, not a drag
    if (d0.kind === 'move') act({ op: 'move', dx: r2c(g.dx), dy: r2c(g.dy) });
    else act(Object.assign({ op: 'resize', sx: g.sx, anchor: g.anchor }, g.free ? { sy: g.sy } : {}));
  }
  function r2c(v) { return Math.round(v * 1000) / 1000; }
  function nudge(dx, dy) { act({ op: 'move', dx: dx, dy: dy }); }
  function applyCrop() { var r = cropMode.rect; cropMode = null; act({ op: 'crop', rect: r.map(r2c) }); }
  // ── one commit: one write, one undo step, one history entry (as layerEdit in index.html) ──
  function act(edit) { if (!cur) return Promise.resolve(); return runEdit(edit, cur.pic, cur.t); }
  // E3b: an edit that is not on the selected picture (an insert) goes through the same write / undo / history path
  function commit(edit) { return runEdit(edit, null, null); }
  async function runEdit(edit, pic, t) {
    var S = H.S; if (S.busy || !S.layer) return; var p = S.layer.page, said = '', pid = pic ? pic.id : '-';
    S.busy = true;
    try {
      var W = await PdfPictures.rewrite(S.bytes, [Object.assign({ page: p }, pic ? { pic: pic.id } : {}, edit)]);
      if (!W.ok) { var rf = W.refused[0]; log('§PIC-EDIT page=' + p + ' pic=' + pid + ' op=' + edit.op + ' ok=false reason=' + rf.reason + ' message="' + rf.message + '"'); H.stat('The picture was not changed: ' + rf.message + '.'); notes = ''; if (t) show(t); return; }
      var ch = W.changes[0], before = S.bytes, r = await H.swapTo(W.bytes, p); if (!r.ok) { log('§PIC-EDIT page=' + p + ' pic=' + pid + ' op=' + edit.op + ' ok=false reason=reopen-' + r.named); H.stat('The rewritten PDF did not open again (' + r.message + ').'); return; }
      S.edits++; var sheet = PdfHistory.pictureSheetOf(p);
      H.pushUndo({ before: before, after: W.bytes, edit: edit, change: ch, changes: W.changes, cell: ch.cell, cells: [ch.cell], fs: null, sheet: sheet, page: p, pic: true });
      said = words(edit, ch); notes = kept(ch);
      var R2 = await H.afterChange(p, [ch.cell], sheet, ch.newText, 'you', null);
      var nt = S.layer && S.layer.page === p ? S.layer.targets.list.filter(function (x) { return x.kind === 'image' && !x.lock && x.pic && x.pic.id === ch.after.image; })[0] : null;
      H.stat(said + ' ' + (ch.kept ? kept(ch) + ' ' : '') + 'Ctrl+Z undoes it.'); document.getElementById('b-pdf').disabled = false;
      log('§PIC-EDIT page=' + p + ' pic=' + pid + ' op=' + edit.op + ' ok=true before=' + (ch.before.box ? ch.before.box.join(',') : 'none') + ' after=' + (ch.after.box ? ch.after.box.join(',') : 'none') + ' crop=' + (ch.after.crop ? ch.after.crop.join(',') : 'none') + ' image=' + ch.after.image + ' cell=' + ch.cell + ' entries=' + S.history.length + ' bytes=' + W.bytes.length + ' edits=' + S.edits);
      if (nt && edit.op !== 'delete') { cur = null; select(nt, true); } else clear();   /* the new picture of an insert is selected too: drag to place, corner to resize, arrows to nudge */
    } catch (e) { log('§PIC-EDIT page=' + p + ' pic=' + pid + ' op=' + edit.op + ' ok=false reason=error message="' + String((e && e.message) || e).replace(/"/g, "'") + '"'); H.stat('The picture was not changed: ' + ((e && e.message) || e) + '.'); } finally { S.busy = false; }
  }
  function words(edit, ch) {
    var b0 = ch.before.box, b1 = ch.after.box;
    if (edit.op === 'move') return 'The picture moved by ' + r2(edit.dx) + ' pt across and ' + r2(edit.dy) + ' pt down.';
    if (edit.op === 'resize') return 'The picture is now ' + r2(b1[2] - b1[0]) + ' x ' + r2(b1[3] - b1[1]) + ' pt' + (edit.sy == null || Math.abs(edit.sx - edit.sy) < 1e-9 ? ' (proportions kept).' : ' (proportions changed, as you asked).');
    if (edit.op === 'rotate') return 'The picture was turned ' + (edit.deg > 0 ? 'right' : 'left') + ' ' + Math.abs(edit.deg) + ' degrees.';
    if (edit.op === 'flip') return 'The picture was flipped ' + (edit.axis === 'h' ? 'across' : 'up-down') + '.';
    if (edit.op === 'insert') return 'The picture was added' + (edit.imageName ? ' (' + edit.imageName + ')' : '') + (edit.seeThrough != null ? ', white made see-through at cut-off ' + edit.seeThrough : '') + '. Drag it to place it, drag a corner to resize it, or use the arrow keys.';
    if (edit.op === 'crop') return 'Cropped.'; if (edit.op === 'uncrop') return 'The crop was removed.';
    if (edit.op === 'delete') return 'The picture was deleted.'; if (edit.op === 'replace') return 'The picture was replaced' + (edit.imageName ? ' by ' + edit.imageName : '') + ', fitted in the old place with its own proportions.';
    return 'Done.';
  }
  function kept(ch) {   // R5: what the file still holds
    if (ch.op === 'crop') return 'The part outside is still inside the file (the pixels are kept; only what shows changed).';
    if (ch.op === 'delete' || ch.op === 'replace') return 'The old picture is no longer drawn; it may stay unused inside the file.';
    return '';
  }
  return { attach: attach, select: select, clear: clear, sync: sync, commit: commit, state: function () { return { cur: cur && { page: cur.page, pic: cur.pic.id, box: cur.box }, cropMode: !!cropMode }; } };
});
