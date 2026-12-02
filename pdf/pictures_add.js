// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// pictures_add.js - the page's "Add a picture" section (bim-compiler prompts/PDF_EDITING_BASICS.md E3b): choose a PNG or JPEG and add it to the page being edited; the SIGNATURE / STAMP use makes the white background see-through by a
//   stated, deterministic rule (PdfPictures.seeThrough: brightness Y = (299 R + 587 G + 114 B + 500) div 1000, cut-off T, alpha = round(255 x clamp((T - Y) / 32, 0, 1))) and can be kept on THIS device for the next document
//   (local storage, one key; nothing is uploaded). A picture of a signature is NOT a legal digital signature, and any change breaks a real one: both are said in the section, always.
//   No PDF code here: the new picture is ONE PdfPictures.rewrite call (op 'insert') through PicturesUI.commit (the same write / undo / history path as every picture edit), then it is selected (drag, resize, nudge = E3a).
// attach(host) with host = { S, stat }   refresh()   (called when a layer is built: the buttons follow the open file and the stored signature)
(function (root, factory) { root.PicturesAdd = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var KEY = 'pdfpage.signature.v1', MAX_KEEP = 1.5 * 1048576, MAX_SIDE = 1600, H = null, last = null, ui = {};
  var RULE = 'See-through rule for a signature or stamp: a pixel at least as bright as the cut-off becomes see-through, one at least 32 darker stays solid, between the two it fades; the colours are never changed.';
  var LEGAL = 'A picture of a signature is not a legal digital signature: it cannot be verified (a real one needs a certificate). Any change made here breaks a real digital signature the document already carries.';
  var LOCAL = 'Nothing is uploaded: a picture is read on this device. A kept signature stays in this browser on this device only.';
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function log(s) { console.log(s); }
  function btn(id, label, title, fn) { var b = el('button', '', label); b.id = id; b.type = 'button'; b.title = title; b.addEventListener('click', fn); return b; }
  function b64of(u) { var s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }
  function bytesOfB64(b) { var s = atob(b), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  function stored() { try { var t = localStorage.getItem(KEY); if (!t) return null; var o = JSON.parse(t); return o && o.v === 1 && o.b64 ? o : null; } catch (e) { return null; } }
  function threshold() { var v = Number(ui.th.value); return Number.isInteger(v) && v >= 50 && v <= 255 ? v : null; }
  function attach(host) {
    H = host; var aside = document.querySelector('aside'); if (!aside) return;
    var h = el('h3', '', 'Add a picture'), box = el('div'); box.id = 'pa-panel'; h.id = 'pa-h';
    ui.add = btn('pa-add', 'Add picture…', 'Choose a PNG or JPEG and add it to the page being edited', function () { choose('picture'); });
    ui.sig = btn('pa-sig', 'Add signature or stamp…', 'Choose a PNG or JPEG of a signature or stamp; its white background is made see-through', function () { choose('signature'); });
    var lab = el('label', '', 'See-through cut-off (50 to 255) '); lab.htmlFor = 'pa-th'; ui.th = el('input'); ui.th.id = 'pa-th'; ui.th.type = 'number'; ui.th.min = '50'; ui.th.max = '255'; ui.th.step = '1'; ui.th.value = '200'; ui.th.setAttribute('aria-label', 'See-through cut-off for a signature or stamp, 50 to 255');
    ui.keep = btn('pa-keep', 'Keep my signature on this device', 'Remember the signature just added, in this browser, for the next document', keep);
    ui.use = btn('pa-use', 'Use my saved signature', 'Add the signature kept on this device', useSaved);
    ui.forget = btn('pa-forget', 'Forget my saved signature', 'Remove the signature kept on this device', forget);
    ui.say = el('div', 'pic-g'); ui.say.id = 'pa-say';
    var rule = el('div', 'pic-n', RULE), legal = el('div', 'pic-n', LEGAL), local = el('div', 'pic-n', LOCAL); rule.id = 'pa-rule'; legal.id = 'pa-legal'; local.id = 'pa-local';
    [ui.add, ui.sig, el('br'), lab, ui.th, el('br'), ui.keep, ui.use, ui.forget, ui.say, rule, legal, local].forEach(function (x) { box.appendChild(x); });
    var anchor = document.getElementById('pic-panel'), after = anchor ? anchor.nextSibling : aside.firstChild; aside.insertBefore(h, after); aside.insertBefore(box, h.nextSibling); refresh();
  }
  function refresh() {
    if (!ui.add) return; var open = !!(H.S.info && H.S.doc && H.S.layer), st = stored();
    ui.add.disabled = ui.sig.disabled = !open; ui.keep.disabled = !last; ui.use.disabled = !st || !open; ui.forget.disabled = !st;
    ui.say.textContent = st ? 'A signature is kept on this device (' + st.name + ', cut-off ' + st.T + '). Nothing is uploaded.' : 'No signature is kept on this device.';
  }
  function choose(kind) {
    var T = kind === 'signature' ? threshold() : null; if (kind === 'signature' && T == null) { H.stat('The see-through cut-off must be a whole number from 50 to 255.'); return; }
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/png,image/jpeg'; inp.style.display = 'none'; document.body.appendChild(inp);
    inp.addEventListener('change', function () { var f = inp.files && inp.files[0]; inp.remove(); if (!f) return; var rd = new FileReader(); rd.onload = function () { addBytes(kind, f.name, new Uint8Array(rd.result), T); }; rd.readAsArrayBuffer(f); });
    inp.click();
  }
  // a JPEG signature: its pixels come from the browser's own decoder (a canvas), at most MAX_SIDE px on the longest side; the engine then applies the rule to THESE pixels
  async function jpegPixels(bytes) {
    var bmp = await createImageBitmap(new Blob([bytes], { type: 'image/jpeg' })), sc = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * sc)), h = Math.max(1, Math.round(bmp.height * sc));
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var cx = cv.getContext('2d', { willReadFrequently: true }); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(bmp, 0, 0, w, h); var id = cx.getImageData(0, 0, w, h).data, rgb = new Uint8Array(w * h * 3);
    for (var i = 0, n = w * h; i < n; i++) { rgb[i * 3] = id[i * 4]; rgb[i * 3 + 1] = id[i * 4 + 1]; rgb[i * 3 + 2] = id[i * 4 + 2]; }
    return { ok: true, kind: 'jpeg-pixels', width: w, height: h, colorSpace: { name: 'DeviceRGB' }, bpc: 8, data: rgb, pixels: true, reducedFrom: sc < 1 ? bmp.width + 'x' + bmp.height : null };
  }
  // where a new picture goes: centred on the page, 96 px per inch (0.75 pt per px), at most 40% of the page's width and height, proportions kept
  function defaultRect(w, h, W, Hh) { var pw = w * 0.75, ph = h * 0.75, s = Math.min(1, 0.4 * W / pw, 0.4 * Hh / ph), rw = pw * s, rh = ph * s; return [W / 2 - rw / 2, Hh / 2 - rh / 2, W / 2 + rw / 2, Hh / 2 + rh / 2].map(function (v) { return Math.round(v * 100) / 100; }); }
  async function addBytes(kind, name, bytes, T, fromSaved) {
    var S = H.S; if (S.busy || !S.layer || !S.info) return; var p = S.layer.page, d = await PdfPictures.decodeImage(bytes);
    if (!d.ok) { log('§PIC-EDIT page=' + p + ' pic=- op=insert ok=false reason=' + d.reason + ' message="' + d.message + '"'); H.stat('The picture was not added: ' + d.message + '.'); return; }
    if (kind === 'signature' && d.kind === 'jpeg') { try { d = await jpegPixels(bytes); } catch (e) { H.stat('The picture was not added: the browser could not read this JPEG (' + ((e && e.message) || e) + ').'); return; } }
    var sz = S.info.sizes[p - 1], rect = defaultRect(d.width, d.height, sz[0], sz[1]), edit = { op: 'insert', image: Object.assign({ pixels: true }, d), rect: rect, imageName: name }; if (kind === 'signature') edit.seeThrough = T;
    log('§PIC-ADD kind=' + kind + ' name="' + String(name).replace(/"/g, "'") + '" page=' + p + ' px=' + d.width + 'x' + d.height + ' rect=' + rect.join(',') + (kind === 'signature' ? ' cutoff=' + T : '') + (d.reducedFrom ? ' reducedFrom=' + d.reducedFrom : '') + ' saved=' + !!fromSaved);
    await PicturesUI.commit(edit); if (kind === 'signature') { last = { name: name, kind: d.kind === 'jpeg-pixels' ? 'jpeg' : d.kind, bytes: bytes, T: T }; } refresh();
  }
  function keep() {
    if (!last) return; if (last.bytes.length > MAX_KEEP) { H.stat('This signature file is ' + (last.bytes.length / 1048576).toFixed(1) + ' MB: too large to keep on this device (the limit is 1.5 MB). Use a smaller picture.'); log('§PIC-KEEP ok=false reason=too-large bytes=' + last.bytes.length); return; }
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, name: last.name, kind: last.kind, b64: b64of(last.bytes), T: last.T })); /*MUT-KEEPUP*/ } catch (e) { H.stat('The signature could not be kept on this device (' + ((e && e.message) || e) + ').'); log('§PIC-KEEP ok=false reason=storage'); return; }
    H.stat('Your signature is kept on this device (this browser only). Nothing is uploaded.'); log('§PIC-KEEP ok=true key=' + KEY + ' bytes=' + last.bytes.length + ' cutoff=' + last.T); refresh();
  }
  function useSaved() { var st = stored(); if (!st) return; var T = st.T /*MUT-USET*/; ui.th.value = String(T); addBytes('signature', st.name, bytesOfB64(st.b64), T, true); }
  function forget() { localStorage.removeItem(KEY) /*MUT-FORGET*/; last = null; H.stat('Your saved signature was removed from this device.'); log('§PIC-FORGET ok=true key=' + KEY + ' left=' + !!stored()); refresh(); }
  return { attach: attach, refresh: refresh, KEY: KEY, defaultRect: defaultRect };
});
