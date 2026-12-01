// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// code_scan.js - find the QR codes on a PDF's pages, ON THE DEVICE (bim-compiler prompts/SHEET_FRONT_DOOR.md §43 (2)). The page is drawn by pdf.js on a canvas and read by
//   (1) the browser's own BarcodeDetector where it exists, else (2) jsQR 1.4.0 (Apache-2.0, lib/jsqr/, vendored UNMODIFIED, sha256 beside it), loaded LAZILY: only when a page might carry a code
//   (it holds a picture, or hundreds of drawn rectangles - a code drawn as vectors). A page that cannot carry one is never drawn for this and no decoder is fetched. No network beyond the page's own files.
// API: scan(pdfjsLib, doc, { onCode, onPage(p, n, foundSoFar), noDetector }) -> { codes:[{ page, bytes, via, box }],   box = { x, y, w, h } FRACTIONS of the page, top-left origin (§49.1 (1): the bubble's target sits on it) pages, might, drawn, decoder:'none'|'BarcodeDetector'|'jsQR', loaded, ms }
//      mightCarry(pdfjsLib, page) -> { might, images, paths }      the cheap test (the page's operator list; nothing drawn)
//      DECODER: { loads } how many times the fallback decoder was fetched this session (the lazy witness reads it)
// Limits: a code smaller than about 20 pixels a module at 1800 px across is not found; BarcodeDetector hands back TEXT (a payload in a non-UTF-8 character set may differ from jsQR's bytes).
(function (root, factory) { root.PdfCodes = factory(typeof document !== 'undefined' && document.currentScript && document.currentScript.src ? document.currentScript.src : ''); })(typeof self !== 'undefined' ? self : this, function (me) {
  'use strict';
  var BASE = me ? me.replace(/[^\/]*(\?.*)?$/, '') : '', JSQR = 'lib/jsqr/jsQR.js', DECODER = { loads: 0, state: 'none' }, WIDTH = 1800, RETRY = 1200, MAXSCALE = 4, PATHS = 150, MULTI = 8;
  function log(s) { try { console.log(s); } catch (e) { /* no console */ } }
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('could not load ' + src)); }; document.head.appendChild(s); }); }
  function fallback() {   // jsQR, fetched once, only when asked for
    if (typeof window !== 'undefined' && typeof window.jsQR === 'function') return Promise.resolve(window.jsQR);
    if (DECODER.promise) return DECODER.promise;
    DECODER.loads++; DECODER.state = 'loading';
    DECODER.promise = loadScript(BASE + JSQR).then(function () { DECODER.state = 'ready'; return window.jsQR; }).catch(function (e) { DECODER.state = 'failed'; DECODER.promise = null; throw e; });
    return DECODER.promise;
  }
  async function mightCarry(pdfjsLib, page) {
    var OPS = pdfjsLib.OPS, ol = await page.getOperatorList(), images = 0, paths = 0, i;
    var img = [OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintImageMaskXObject, OPS.paintJpegXObject].filter(function (x) { return x != null; });
    for (i = 0; i < ol.fnArray.length; i++) { var f = ol.fnArray[i]; if (img.indexOf(f) >= 0) images++; else if (f === OPS.constructPath) paths += (ol.argsArray[i][0] || []).length; }
    return { might: images > 0 || paths >= PATHS, images: images, paths: paths };
  }
  function canvasOf(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  async function detectorOf() {   // the browser's own reader, if there is one that reads QR
    try { if (typeof BarcodeDetector === 'undefined') return null; if (BarcodeDetector.getSupportedFormats) { var f = await BarcodeDetector.getSupportedFormats(); if (f.indexOf('qr_code') < 0) return null; } return new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { return null; }
  }
  function boxOf(pts, w, h) {   // corner points in canvas pixels -> the code's box as fractions of the page (a relayout at any width keeps it on the code)
    if (!pts || pts.length < 4) return null;
    var xs = pts.map(function (a) { return a.x; }), ys = pts.map(function (a) { return a.y; }), x0 = Math.max(0, Math.min.apply(null, xs)), y0 = Math.max(0, Math.min.apply(null, ys)), x1 = Math.min(w, Math.max.apply(null, xs)), y1 = Math.min(h, Math.max.apply(null, ys));
    var r = function (v) { return Math.round(v * 1e5) / 1e5; };
    return { x: r(x0 / w), y: r(y0 / h), w: r((x1 - x0) / w), h: r((y1 - y0) / h) };
  }
  function square(r, bx, w, h) {   // a QR code holds something and is square: an empty or stretched read is a drawing misread (§49.1)
    var asp = bx ? (bx.w * w) / Math.max(1e-6, bx.h * h) : 0; return r.binaryData.length > 0 && asp >= 0.8 && asp <= 1.25;
  }
  function blank(d, w, h, loc) {   // white out a found code (its box) so the next one can be found
    var c = [loc.topLeftCorner, loc.topRightCorner, loc.bottomRightCorner, loc.bottomLeftCorner], xs = c.map(function (a) { return a.x; }), ys = c.map(function (a) { return a.y; });
    var x0 = Math.max(0, Math.floor(Math.min.apply(null, xs)) - 6), x1 = Math.min(w, Math.ceil(Math.max.apply(null, xs)) + 6), y0 = Math.max(0, Math.floor(Math.min.apply(null, ys)) - 6), y1 = Math.min(h, Math.ceil(Math.max.apply(null, ys)) + 6);
    for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) { var i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = 255; }
  }
  async function scan(pdfjsLib, doc, opts) {
    opts = opts || {}; var t0 = Date.now(), out = { codes: [], pages: doc.numPages, might: 0, drawn: 0, decoder: 'none', loaded: false, ms: 0 }, det = null, detTried = false;
    for (var p = 1; p <= doc.numPages; p++) {
      if (opts.onPage) { try { opts.onPage(p, doc.numPages, out.codes.length); } catch (e) { /* the page's own business */ } }   // §49.4 (1): the page says how far the search is
      var page = await doc.getPage(p), m = await mightCarry(pdfjsLib, page);
      if (!m.might) { page.cleanup(); continue; }
      out.might++;
      if (!detTried && !opts.noDetector) { det = await detectorOf(); detTried = true; }
      var base = page.getViewport({ scale: 1 }), scale = Math.min(MAXSCALE, Math.max(1, WIDTH / base.width)), vp = page.getViewport({ scale: scale }), w = Math.round(vp.width), h = Math.round(vp.height), cv = canvasOf(w, h), ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
      await page.render({ canvasContext: ctx, viewport: vp }).promise; out.drawn++;
      var found = 0, enc = new TextEncoder();
      if (det) { try { var rs = (await det.detect(cv)).filter(function (r) { return r.rawValue; }); rs.forEach(function (r) { found++; out.codes.push({ page: p, bytes: enc.encode(r.rawValue), via: 'BarcodeDetector', box: boxOf(r.cornerPoints || (r.boundingBox ? [{ x: r.boundingBox.x, y: r.boundingBox.y }, { x: r.boundingBox.x + r.boundingBox.width, y: r.boundingBox.y }, { x: r.boundingBox.x + r.boundingBox.width, y: r.boundingBox.y + r.boundingBox.height }, { x: r.boundingBox.x, y: r.boundingBox.y + r.boundingBox.height }] : null), w, h) }); if (opts.onCode) opts.onCode(out.codes[out.codes.length - 1]); }); if (found) out.decoder = 'BarcodeDetector'; } catch (e) { found = 0; } }
      if (!found) {   // no browser reader, or it saw nothing: the vendored one (fetched now, once)
        var jq = await fallback(), id = ctx.getImageData(0, 0, w, h), d = id.data, rej0 = 0; out.loaded = true;
        for (var k = 0; k < MULTI; k++) {
          var r2 = jq(d, w, h, { inversionAttempts: 'attemptBoth' }); if (!r2) break;
          var L = r2.location, b2 = boxOf([L.topLeftCorner, L.topRightCorner, L.bottomRightCorner, L.bottomLeftCorner], w, h);
          if (!square(r2, b2, w, h)) { rej0++; blank(d, w, h, r2.location); continue; }   // measured 2026-12-01: 7 of 91 public invoices gave an EMPTY read here (a drawing misread), each shown as a code
          found++; out.codes.push({ page: p, bytes: new Uint8Array(r2.binaryData), via: 'jsQR', box: b2 }); if (opts.onCode) opts.onCode(out.codes[out.codes.length - 1]);
          blank(d, w, h, r2.location);
        }
        // §49.1: jsQR reads ONE code a call and, with several codes on a page, can pair finder patterns of DIFFERENT codes and read none (measured: 2 of 6 codes on a made page). The rest of the page
        //   (found codes already blanked) is read again in overlapping tiles of half the page's short side, so one tile holds one code. A code bigger than a tile is read by the whole-page pass above.
        //   Only on a page the whole-page pass found a code on (a page known to carry codes may carry more): measured on SIX's 70-page guideline, tiling EVERY page took 110 s against 29 s and
        //   read 6 empty, non-square "codes" out of drawings; a page with none found keeps exactly the earlier behaviour and cost.
        var T = Math.round(Math.min(w, h) / 2), st = Math.round(T / 2), tiles = 0, tf = 0, rej = 0;
        for (var ty = 0; ty < h && found > 0 && found < MULTI; ty += st) for (var tx = 0; tx < w && found < MULTI; tx += st) {
          var x0 = Math.min(tx, Math.max(0, w - T)), y0 = Math.min(ty, Math.max(0, h - T)), tw = Math.min(T, w - x0), th = Math.min(T, h - y0); if (tw < 40 || th < 40) continue;
          tiles++;
          for (var k2 = 0; k2 < 2 && found < MULTI; k2++) {
            var sub = new Uint8ClampedArray(tw * th * 4); for (var yy = 0; yy < th; yy++) sub.set(d.subarray(((y0 + yy) * w + x0) * 4, ((y0 + yy) * w + x0 + tw) * 4), yy * tw * 4);
            var r3 = jq(sub, tw, th, { inversionAttempts: 'attemptBoth' }); if (!r3) break;
            var L3 = r3.location, pts = [L3.topLeftCorner, L3.topRightCorner, L3.bottomRightCorner, L3.bottomLeftCorner].map(function (a) { return { x: a.x + x0, y: a.y + y0 }; }), bx = boxOf(pts, w, h);
            if (!square(r3, bx, w, h)) { rej++; blank(d, w, h, { topLeftCorner: pts[0], topRightCorner: pts[1], bottomRightCorner: pts[2], bottomLeftCorner: pts[3] }); continue; }   // a QR code is square and holds something: an empty or stretched read is a drawing misread
            found++; tf++; out.codes.push({ page: p, bytes: new Uint8Array(r3.binaryData), via: 'jsQR', box: boxOf(pts, w, h) }); if (opts.onCode) opts.onCode(out.codes[out.codes.length - 1]);
            blank(d, w, h, { topLeftCorner: pts[0], topRightCorner: pts[1], bottomRightCorner: pts[2], bottomLeftCorner: pts[3] });
          }
          if (x0 + tw >= w) break;
        }
        log('§PDFCODES-TILES page=' + p + ' tile=' + T + 'px tiles=' + tiles + ' foundInTiles=' + tf + ' rejected=' + rej + ' rejectedWholePage=' + rej0 + (tiles ? '' : ' (skipped: the whole page held no code)'));
        // A page that could hold a code but gave none is drawn ONCE more, smaller, and read again: jsQR misses some codes at one size only (measured 2026-12-01: a vector-drawn code
        //   on a letter was missed at 1800 px across and read at 1500, 1200, 900 and 600 px - 2 of 5 made placements; found by the FILM 7 build). Pages that held a code are not drawn again.
        var retried = false;
        if (!found && RETRY < w) {
          retried = true; var vp2 = page.getViewport({ scale: scale * RETRY / w }), w2 = Math.round(vp2.width), h2 = Math.round(vp2.height), cv2 = canvasOf(w2, h2), ctx2 = cv2.getContext('2d', { willReadFrequently: true });
          ctx2.fillStyle = '#fff'; ctx2.fillRect(0, 0, w2, h2); await page.render({ canvasContext: ctx2, viewport: vp2 }).promise;
          var d2 = ctx2.getImageData(0, 0, w2, h2).data;
          for (var k3 = 0; k3 < MULTI; k3++) {
            var r4 = jq(d2, w2, h2, { inversionAttempts: 'attemptBoth' }); if (!r4) break;
            var L4 = r4.location, b4 = boxOf([L4.topLeftCorner, L4.topRightCorner, L4.bottomRightCorner, L4.bottomLeftCorner], w2, h2);
            blank(d2, w2, h2, r4.location); if (!square(r4, b4, w2, h2)) { rej0++; continue; }
            found++; out.codes.push({ page: p, bytes: new Uint8Array(r4.binaryData), via: 'jsQR', box: b4 }); if (opts.onCode) opts.onCode(out.codes[out.codes.length - 1]);
          }
          cv2.width = 0; cv2.height = 0;
        }
        if (retried) log('§PDFCODES-RETRY page=' + p + ' width=' + RETRY + ' found=' + found);
        if (found) out.decoder = 'jsQR'; else if (out.decoder === 'none') out.decoder = 'jsQR';
      }
      out.codes.forEach(function (c) { if (c.page === p) log('§PDFCODES-BOX page=' + p + ' via=' + c.via + ' box=' + JSON.stringify(c.box)); });
      cv.width = 0; cv.height = 0; page.cleanup();
      log('§PDFCODES-PAGE page=' + p + ' images=' + m.images + ' paths=' + m.paths + ' size=' + w + 'x' + h + ' found=' + found + ' via=' + (found ? out.codes[out.codes.length - 1].via : (det ? 'BarcodeDetector+jsQR' : 'jsQR')));
    }
    out.ms = Date.now() - t0;
    log('§PDFCODES pages=' + out.pages + ' mightCarry=' + out.might + ' drawn=' + out.drawn + ' found=' + out.codes.length + ' decoder=' + out.decoder + ' fallbackLoads=' + DECODER.loads + ' ms=' + out.ms + ' heapMB=' + (typeof performance !== 'undefined' && performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1));
    return out;
  }
  return { scan: scan, mightCarry: mightCarry, DECODER: DECODER };
});
