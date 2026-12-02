// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// forms.js - fill in the form fields (AcroForm) of a PDF, in place: the ONE owner of "the form of this file". Text, check boxes, radio groups, combo and list fields.
//   The value is written as /V (and /AS for buttons) AND the field's appearance stream is regenerated, so poppler, ghostscript and pdf.js show it without /NeedAppearances.
//   Everything the file holds besides the filled fields' dictionaries and their new appearance objects is copied byte for byte (PdfFile.build, the one writer).
// Implementing bim-compiler prompts/PDF_EDITING_BASICS.md E4 - Witness: W-FORM-FILL (pdf/tests/witness_form_fill.js).
// Clean room: written from ISO 32000-2 §12.7 (interactive forms: field tree, flags, /DA /Q /MaxLen /Opt, button states), §12.5.5 (appearance streams), §9 (text, fonts).
// list(bytes) -> Promise<{ ok, fields:[{ id, n, name, kind, page, widgets:[{page, rect, hidden, on}], value, options, flags, maxLen, lock, why }], file: null | { reason, message }, pages }>
//   rect = page points, y down, as pdf.js draws the page (crop box origin and /Rotate applied). kind = text | checkbox | radio | choice | signature | pushbutton | unknown.
// fill(bytes, fills, opts) -> Promise<{ ok, bytes, changes:[{ name, n, kind, page, before, after }], refused:[{ name, reason, message }] }>   fills = [{ name, value }]
//   value: a string (text, combo, list, a radio's state name) | a boolean (check box) | an array of strings (multi-select list). ALL OR NOTHING; a refusal is always named; a refused fill leaves the file as it came.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./pdf_write.js')); else root.PdfForms = factory(root.PdfWrite); })(typeof self !== 'undefined' ? self : this, function (PW) {
  'use strict';
  var C = PW.kit, fail = C.fail, ser = C.ser, fmt = C.fmt, bytesOf = C.bytesOf;
  var FF = { RO: 1, MULTI: 4096, PASS: 8192, NOTOG: 16384, RADIO: 32768, PUSH: 65536, COMBO: 131072, EDIT: 262144, FILE: 1048576, MSEL: 2097152, COMB: 16777216, RICH: 33554432 };
  function log(s) { if (typeof console !== 'undefined') console.log(s); }
  // ── text strings (ISO 32000-2 §7.9.2): PDFDocEncoding / UTF-16 ──
  var PDFDOC = { 0x80: '•', 0x81: '†', 0x82: '‡', 0x83: '…', 0x84: '—', 0x85: '–', 0x86: 'ƒ', 0x87: '⁄', 0x88: '‹', 0x89: '›', 0x8A: '−', 0x8B: '‰', 0x8C: '„', 0x8D: '“', 0x8E: '”', 0x8F: '‘', 0x90: '’', 0x91: '‚', 0x92: '™', 0x93: 'ﬁ', 0x94: 'ﬂ', 0x95: 'Ł', 0x96: 'Œ', 0x97: 'Š', 0x98: 'Ÿ', 0x99: 'Ž', 0x9A: 'ı', 0x9B: 'ł', 0x9C: 'œ', 0x9D: 'š', 0x9E: 'ž', 0xA0: '€' };
  function decodeText(v) {
    if (v == null || !v.str) return typeof v === 'string' ? v : '';
    var a = v.str, s = '', i;
    if (a.length >= 2 && a[0] === 0xFE && a[1] === 0xFF) { for (i = 2; i + 1 < a.length; i += 2) s += String.fromCharCode(a[i] * 256 + a[i + 1]); return s; }
    if (a.length >= 2 && a[0] === 0xFF && a[1] === 0xFE) { for (i = 2; i + 1 < a.length; i += 2) s += String.fromCharCode(a[i + 1] * 256 + a[i]); return s; }
    if (a.length >= 3 && a[0] === 0xEF && a[1] === 0xBB && a[2] === 0xBF) return new TextDecoder().decode(new Uint8Array(a.slice(3)));
    for (i = 0; i < a.length; i++) s += a[i] >= 0x80 && a[i] <= 0xA0 && PDFDOC[a[i]] ? PDFDOC[a[i]] : String.fromCharCode(a[i]);
    return s;
  }
  function encodeText(s) {   // ASCII -> PDFDocEncoding bytes; anything else -> UTF-16BE with a BOM (always readable)
    s = String(s); var out = [], i;
    if (/^[\x00-\x7F]*$/.test(s)) { for (i = 0; i < s.length; i++) out.push(s.charCodeAt(i)); return { str: out }; }
    out.push(0xFE, 0xFF); for (i = 0; i < s.length; i++) { var c = s.charCodeAt(i); out.push(c >> 8, c & 255); } return { str: out };
  }
  var NL = function (s) { return String(s).replace(/\r\n?|\n/g, '\r'); };   // a text value's line break is CR (Acrobat's convention); the reader gives it back as it is
  var UN = function (s) { return String(s).replace(/\r\n?/g, '\n'); };

  // ── the field tree ──
  function num(F, v) { v = F.res(v); return typeof v === 'number' ? v : null; }
  function nameOf(F, v) { v = F.res(v); return v && v.name != null ? v.name : null; }
  function boxOf(F, v) { v = F.res(v); if (!Array.isArray(v) || v.length < 4) return null; var a = v.slice(0, 4).map(function (x) { return num(F, x); }); if (a.some(function (x) { return x === null; })) return null; return [Math.min(a[0], a[2]), Math.min(a[1], a[3]), Math.max(a[0], a[2]), Math.max(a[1], a[3])]; }
  // widget /Rect (page space, y up) -> page points as pdf.js draws it (y down), the page's own box and turn applied
  function toView(rect, box, rot) {
    var x0 = box[0], y0 = box[1], x1 = box[2], y1 = box[3], pt = function (x, y) { return rot === 90 ? [y - y0, x - x0] : rot === 180 ? [x1 - x, y - y0] : rot === 270 ? [y1 - y, x1 - x] : [x - x0, y1 - y]; };
    var a = pt(rect[0], rect[1]), b = pt(rect[2], rect[3]); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
  }
  function daOf(da) {   // "/Helv 12 Tf 0 g" -> { font, size, color }
    var out = { font: null, size: 0, color: '0 g' };
    if (!da || !da.str) return out; var lx = new C.Lex(new Uint8Array(da.str)), t, st = [];
    while ((t = lx.next())) {
      if (t.t === 'kw' && t.v === 'Tf') { var sz = st[st.length - 1], fn = st[st.length - 2]; if (fn && fn.t === 'name') out.font = fn.v; if (sz && sz.t === 'num') out.size = sz.v; st = []; }
      else if (t.t === 'kw' && (t.v === 'g' || t.v === 'rg' || t.v === 'k')) { var n = t.v === 'g' ? 1 : t.v === 'rg' ? 3 : 4, a = st.slice(-n); if (a.length === n && a.every(function (x) { return x.t === 'num'; })) out.color = a.map(function (x) { return fmt(x.v); }).join(' ') + ' ' + t.v; st = []; }
      else st.push(t);
    }
    return out;
  }
  var INH = ['FT', 'Ff', 'V', 'DA', 'Q', 'MaxLen', 'Opt', 'DR', 'TI'];
  async function model(bytes) {
    var F = await new C.PdfFile(bytes).load(), root = F.res(F.trailer.Root), cat = root && root.dict; if (!cat) throw fail('damaged', 'the file has no catalog');
    var af = F.res(cat.AcroForm); if (!af || !af.dict) throw fail('no-form', 'this PDF has no form fields (no AcroForm)');
    if (af.dict.XFA != null) throw fail('xfa', 'this PDF\'s form is an XFA form: its fields live in XML this page does not edit');
    var perms = F.res(cat.Perms); if (perms && perms.dict && perms.dict.DocMDP != null) throw fail('signed', 'this PDF is digitally signed: any edit breaks a digital signature');
    var pages = F.pages(), annotPage = {}, pageByNum = {}, pageInfo = pages.map(function (pg, i) {
      if (pg.num != null) pageByNum[pg.num] = i + 1;
      var an = F.res(pg.dict.Annots); (Array.isArray(an) ? an : []).forEach(function (r) { if (r && r.ref != null && annotPage[r.ref] == null) annotPage[r.ref] = i + 1; });
      var box = boxOf(F, pg.inh.CropBox) || boxOf(F, pg.inh.MediaBox) || [0, 0, 612, 792], rot = ((num(F, pg.inh.Rotate) || 0) % 360 + 360) % 360; return { box: box, rot: rot };
    });
    var dr = F.res(af.dict.DR), drFonts = dr && dr.dict ? F.res(dr.dict.Font) : null, afDA = F.res(af.dict.DA), afQ = num(F, af.dict.Q) || 0, fields = [], fontCache = {}, seenSig = false;
    var fontOf = async function (name, own) {   // the DA font: standard-14 (written through a WinAnsi resource of the stream itself), another one-byte font (referenced), or why it cannot be used
      var key = name || '', entry = null, drs = [own, drFonts];
      for (var i = 0; i < drs.length && !entry; i++) { var d = F.res(drs[i]); if (d && d.dict && d.dict[name] != null) entry = d.dict[name]; }
      if (fontCache[key + '|' + JSON.stringify(entry)]) return fontCache[key + '|' + JSON.stringify(entry)];
      var out;
      if (!entry) out = { name: name || 'Helv', base: 'Helvetica', std: true, f: C.stdFont('Helvetica'), res: null, absent: !!name };
      else {
        var fo = F.res(entry), fd = fo && fo.dict, base = fd ? (nameOf(F, fd.BaseFont) || '').replace(/^[A-Z]{6}\+/, '') : '';
        if (fd && C.STD_FACES[base] !== undefined && !fd.FontDescriptor) out = { name: name, base: base, std: true, f: C.stdFont(base), res: null };
        else { var f = await C.loadFont(F, entry); out = { name: name, base: base || f.name, std: false, f: f, res: entry, bad: f.ok ? null : f.why }; }
      }
      return (fontCache[key + '|' + JSON.stringify(entry)] = out);
    };
    var widgetOf = function (ref, d, inh) {
      var rect = boxOf(F, d.Rect), pn = (ref && ref.ref != null && annotPage[ref.ref]) || (d.P && d.P.ref != null && pageByNum[d.P.ref]) || 1, pi = pageInfo[pn - 1] || pageInfo[0];
      var ap = F.res(d.AP), nn = ap && ap.dict ? F.res(ap.dict.N) : null, states = nn && nn.dict && !nn.stream ? Object.keys(nn.dict) : null, mk = F.res(d.MK), flags = num(F, d.F) || 0;
      return { ref: ref && ref.ref != null ? ref.ref : null, page: pn, rect: rect ? toView(rect, pi.box, pi.rot) : null, raw: rect, hidden: !!(flags & 2 || flags & 32), states: states, on: states ? states.filter(function (s) { return s !== 'Off'; })[0] || null : null,
        mkR: mk && mk.dict ? num(F, mk.dict.R) || 0 : 0, d: d };
    };
    var n = 0;
    async function walk(ref, inh, prefix, depth) {
      var o = ref && ref.ref != null ? F.obj(ref.ref) : null, d = o && o.val && o.val.dict; if (!d || depth > 32) return;
      var mine = Object.assign({}, inh); INH.forEach(function (k) { if (d[k] != null) mine[k] = d[k]; });
      var t = d.T != null ? decodeText(F.res(d.T)) : null, name = t != null ? (prefix ? prefix + '.' + t : t) : prefix, kids = F.res(d.Kids), kd = [];
      if (Array.isArray(kids)) kd = kids.map(function (k) { var ko = k && k.ref != null ? F.obj(k.ref) : null; return ko && ko.val && ko.val.dict ? { ref: k, d: ko.val.dict } : null; }).filter(Boolean);
      var sub = kd.filter(function (k) { return k.d.T != null; });
      if (sub.length) { for (var i = 0; i < kd.length; i++) await walk(kd[i].ref, mine, name, depth + 1); return; }
      // a terminal field: its widgets are its kids without a name, or itself (a merged field/widget dictionary)
      var ws = kd.length ? kd.map(function (k) { return widgetOf(k.ref, k.d, mine); }) : [widgetOf(ref, d, mine)];
      n++;
      var ft = nameOf(F, mine.FT), ff = num(F, mine.Ff) || 0, kind = ft === 'Tx' ? 'text' : ft === 'Ch' ? 'choice' : ft === 'Sig' ? 'signature' : ft === 'Btn' ? (ff & FF.PUSH ? 'pushbutton' : ff & FF.RADIO ? 'radio' : 'checkbox') : 'unknown';
      var rec = { id: 'f' + n, n: n, name: name || '', kind: kind, page: (ws.filter(function (w) { return w.rect; })[0] || ws[0] || { page: 1 }).page, widgets: ws, flags: ff, maxLen: num(F, mine.MaxLen), obj: ref.ref, d: d, inh: mine, value: null, options: null, lock: null, why: null };
      var V = F.res(mine.V);
      if (kind === 'text') rec.value = V && V.str ? UN(decodeText(V)) : '';
      else if (kind === 'checkbox' || kind === 'radio') {
        var on = ws.map(function (w) { var a = nameOf(F, w.d.AS); return a && a !== 'Off' ? a : null; }).filter(Boolean)[0] || null, vn = V && V.name != null ? V.name : null;
        rec.value = kind === 'checkbox' ? !!(on || (vn && vn !== 'Off' && !ws.some(function (w) { return w.d.AS != null; }))) : (on || (vn && vn !== 'Off' ? vn : ''));
        rec.states = ws.map(function (w) { return w.on; }); var ro = F.res(mine.Opt); rec.labels = ws.map(function (w, i) { var l = Array.isArray(ro) ? F.res(ro[i]) : null; return l && l.str ? decodeText(l) : w.on; });   // /Opt names a radio's choices by index (the states may be 0, 1, ...)
      } else if (kind === 'choice') {
        var opt = F.res(mine.Opt); rec.options = (Array.isArray(opt) ? opt : []).map(function (x) { var y = F.res(x); return Array.isArray(y) ? { value: decodeText(F.res(y[0])), display: decodeText(F.res(y[1])) } : { value: decodeText(y), display: decodeText(y) }; });
        rec.value = ff & FF.MSEL ? (Array.isArray(V) ? V.map(function (x) { return decodeText(F.res(x)); }) : V && V.str ? [decodeText(V)] : []) : (V && V.str ? decodeText(V) : (Array.isArray(V) && V[0] ? decodeText(F.res(V[0])) : ''));
      } else if (kind === 'signature') { rec.signed = !!(V && (V.dict || V.ref != null)); if (rec.signed) seenSig = true; }
      // locks (E4.2 R3)
      var lock = function (r, m) { if (!rec.lock) { rec.lock = r; rec.why = m; } };
      if (kind === 'signature') lock('signature', 'a signature is never filled here: any edit breaks a digital signature');
      else if (kind === 'pushbutton') lock('button', 'a button runs an action; there is nothing to fill');
      else if (kind === 'unknown') lock('unknown-kind', 'this field has no type the page can fill');
      else if (ff & FF.RO) lock('read-only', 'the form\'s author made this field read only');
      else if (kind === 'text' && ff & FF.FILE) lock('file-select', 'a file-select field holds a path, not text');
      else if (kind === 'text' && ff & FF.RICH && d.RV != null) lock('rich-text', 'a rich-text field: its formatted text would no longer match the value');
      else if ((kind === 'text' || kind === 'choice') && ws.some(function (w) { return w.mkR; })) lock('rotated-field', 'the field is rotated inside its box; its appearance is not rewritten');
      else if ((kind === 'checkbox' || kind === 'radio') && !ws.every(function (w) { return w.on; })) lock('no-on-state', 'a widget of this field has no "on" appearance in the file, so there is nothing to show when it is checked');
      if (!rec.lock && (kind === 'text' || kind === 'choice')) {
        var da = daOf(F.res(mine.DA) || afDA), fo = await fontOf(da.font, mine.DR); rec.font = fo;
        if (fo.bad) lock('font', 'the field\'s font cannot be used: ' + fo.bad);
      }
      fields.push(rec);
    }
    var top = F.res(af.dict.Fields); if (!Array.isArray(top)) throw fail('no-form', 'this PDF\'s form lists no fields (the AcroForm has no /Fields array)');
    for (var i = 0; i < top.length; i++) await walk(top[i], { DA: afDA && afDA.str ? afDA : null, Q: afQ }, '', 0);
    if (!fields.length) throw fail('no-form', 'this PDF\'s form lists no fields');
    if (seenSig) throw fail('signed', 'this PDF is digitally signed: any edit breaks a digital signature');
    return { F: F, af: af, fields: fields, pageInfo: pageInfo, afDA: afDA, afQ: afQ };
  }
  function publicField(r) {
    return { id: r.id, n: r.n, name: r.name, kind: r.kind, page: r.page, obj: r.obj, widgets: r.widgets.map(function (w) { return { page: w.page, rect: w.rect, hidden: w.hidden, on: w.on, ref: w.ref }; }), value: r.value, options: r.options, flags: r.flags, maxLen: r.maxLen, lock: r.lock, why: r.why, states: r.states || null, labels: r.labels || null, comb: !!(r.flags & FF.COMB), multiline: !!(r.flags & FF.MULTI), password: !!(r.flags & FF.PASS), multi: !!(r.flags & FF.MSEL), combo: !!(r.flags & FF.COMBO), edit: !!(r.flags & FF.EDIT) };
  }
  async function list(bytes) {
    var out = { ok: false, fields: [], file: null, pages: 0 };
    try {
      if (!bytes || !bytes.length) throw fail('not-a-pdf', 'the file is empty');
      var M = await model(bytes); out.ok = true; out.fields = M.fields.map(publicField); out.pages = M.pageInfo.length;
    } catch (e) { out.file = { reason: e && e.named ? e.named : 'damaged', message: (e && e.message) || String(e) }; }
    var kinds = {}, locked = {}; out.fields.forEach(function (f) { kinds[f.kind] = (kinds[f.kind] || 0) + 1; if (f.lock) locked[f.lock] = (locked[f.lock] || 0) + 1; });
    log('§FORM_LIST ok=' + out.ok + ' fields=' + out.fields.length + ' kinds=' + JSON.stringify(kinds) + ' locked=' + JSON.stringify(locked) + (out.file ? ' file=' + out.file.reason + ' message="' + out.file.message + '"' : ''));
    return out;
  }

  // ── appearance streams (ISO 32000-2 §12.5.5, §12.7.4.3) ──
  function colorOps(F, arr, stroke) { var a = F.res(arr); if (!Array.isArray(a)) return ''; var v = a.map(function (x) { return num(F, x); }); if (v.some(function (x) { return x === null; })) return ''; var op = v.length === 1 ? (stroke ? 'G' : 'g') : v.length === 3 ? (stroke ? 'RG' : 'rg') : v.length === 4 ? (stroke ? 'K' : 'k') : ''; return op ? v.map(fmt).join(' ') + ' ' + op + '\n' : ''; }
  function gw(fu, ch) { var c = fu.f.code[ch], w = fu.f.w[c]; return w != null ? w : (fu.f.dw || 0); }   // a glyph's width in 1/1000 em (a composite font's default width when its /W does not list the code)
  function widthOf(fu, s) { var w = 0; for (var i = 0; i < s.length; i++) w += gw(fu, s[i]); return w / 1000; }
  function codes(fu, s) { var o = '', two = fu.f.bpc === 2; for (var i = 0; i < s.length; i++) { var c = fu.f.code[s[i]]; /*MUT-GARBLE*/ o += two ? ('000' + c.toString(16)).slice(-4) : ('0' + (c & 255).toString(16)).slice(-2); } return '<' + o + '>'; }
  // every character the font can show, else the named refusal (E4.2 R6)
  function covers(field, fu, s) {
    if (C.SHAPED.test(s)) return { reason: 'glyph-missing', message: 'field "' + field.name + '": ' + C.scriptOf(s) + ' text needs shaping that a form font cannot do; the value is not written' };
    for (var i = 0; i < s.length; i++) {
      var ch = s[i]; if (ch === '\n') continue;
      if (fu.f.code[ch] == null || !(gw(fu, ch) > 0 || ch === ' ')) { var u = ch.charCodeAt(0).toString(16).toUpperCase(); return { reason: 'glyph-missing', message: 'field "' + field.name + '": the font "' + fu.base + '" has no "' + (ch === '\t' ? 'TAB' : ch) + '" (U+' + ('0000' + u).slice(-4) + '); the value is not written' }; }
    }
    return null;
  }
  function wrap(fu, text, sz, avail) {
    var lines = [];
    String(text).split('\n').forEach(function (para) {
      var words = para.split(' '), cur = '';
      words.forEach(function (w) {
        var t = cur ? cur + ' ' + w : w;
        if (widthOf(fu, t) * sz <= avail || !cur) {
          if (!cur && widthOf(fu, w) * sz > avail) { var piece = ''; for (var i = 0; i < w.length; i++) { if (widthOf(fu, piece + w[i]) * sz > avail && piece) { lines.push(piece); piece = ''; } piece += w[i]; } cur = piece; } else cur = t;
        } else { lines.push(cur); cur = w; }
      });
      lines.push(cur);
    });
    return lines;
  }
  // one widget's /Tx (text, combo) or list-box appearance; returns { bytes (the object body), lines }
  function textAP(M, rec, w, fu, da, shown, num0) {
    var F = M.F, rw = w.raw[2] - w.raw[0], rh = w.raw[3] - w.raw[1], mk = F.res(w.d.MK), mkd = mk && mk.dict ? mk.dict : {}, bs = F.res(w.d.BS), bsw = bs && bs.dict && num(F, bs.dict.W) != null ? num(F, bs.dict.W) : (Array.isArray(F.res(w.d.Border)) ? num(F, F.res(w.d.Border)[2]) : 1);
    if (bsw === null || bsw === undefined) bsw = 1;
    var bg = colorOps(F, mkd.BG, false), bc = colorOps(F, mkd.BC, true), q = num(F, rec.inh.Q) || 0, pad = bsw + 2, avail = Math.max(1, rw - 2 * pad), sz = da.size, ops = '', lines = 1;
    var multi = rec.kind === 'text' && (rec.flags & FF.MULTI), comb = rec.kind === 'text' && (rec.flags & FF.COMB) && rec.maxLen > 0, list = rec.kind === 'choice' && !(rec.flags & FF.COMBO);
    var text = rec.kind === 'text' && (rec.flags & FF.PASS) ? shown.replace(/[^\n]/g, '*') : shown;
    if (list) {
      sz = sz || 12; var rowh = sz * 1.15, y = rh - bsw, selected = rec.chosen || [], ti = num(F, rec.inh.TI) || 0;
      for (var i = ti; i < rec.options.length && y - rowh > -rowh / 2; i++) { var sel = selected.indexOf(i) >= 0; if (sel) ops += '0.6 0.75 0.85 rg ' + fmt(bsw) + ' ' + fmt(y - rowh) + ' ' + fmt(rw - 2 * bsw) + ' ' + fmt(rowh) + ' re f\n'; ops += 'BT ' + da.color + ' /' + C.escName(fu.name) + ' ' + fmt(sz) + ' Tf ' + fmt(pad) + ' ' + fmt(y - rowh + sz * 0.25) + ' Td ' + codes(fu, rec.options[i].display) + ' Tj ET\n'; y -= rowh; }
      lines = rec.options.length - ti;
    } else if (comb) {
      sz = sz || Math.max(4, Math.min(12, rh - 2 * bsw - 2)); var cw = (rw - 2 * bsw) / rec.maxLen, by = (rh - sz) / 2 + sz * 0.21; ops += 'BT ' + da.color + ' /' + C.escName(fu.name) + ' ' + fmt(sz) + ' Tf\n'; var px = 0, py = 0;
      for (var k = 0; k < text.length && k < rec.maxLen; k++) { var x = bsw + k * cw + (cw - widthOf(fu, text[k]) * sz) / 2; ops += fmt(x - px) + ' ' + fmt(by - py) + ' Td ' + codes(fu, text[k]) + ' Tj\n'; px = x; py = by; } ops += 'ET\n';
    } else if (multi) {
      sz = sz || 12; var ls = wrap(fu, text, sz, avail), lead = sz * 1.15, y0 = rh - pad - sz * 0.8, px2 = 0, py2 = 0; lines = ls.length;
      ops += 'BT ' + da.color + ' /' + C.escName(fu.name) + ' ' + fmt(sz) + ' Tf\n';
      ls.forEach(function (ln, i) { var tw = widthOf(fu, ln) * sz, x = q === 1 ? (rw - tw) / 2 : q === 2 ? rw - pad - tw : pad, y = y0 - i * lead; if (ln) ops += fmt(x - px2) + ' ' + fmt(y - py2) + ' Td ' + codes(fu, ln) + ' Tj\n'; if (ln) { px2 = x; py2 = y; } }); ops += 'ET\n';
    } else {
      var one = text.replace(/\n/g, ' ');
      if (!sz) { sz = Math.max(4, Math.min(12, (rh - 2 * bsw - 2) / 1.15)); var tw0 = widthOf(fu, one) * sz; if (tw0 > avail) sz = Math.max(4, Math.floor(sz * avail / tw0 * 10) / 10); }
      var tw1 = widthOf(fu, one) * sz, x1 = q === 1 ? (rw - tw1) / 2 : q === 2 ? rw - pad - tw1 : pad, y1 = (rh - sz) / 2 + sz * 0.21;
      if (one) ops += 'BT ' + da.color + ' /' + C.escName(fu.name) + ' ' + fmt(sz) + ' Tf ' + fmt(x1) + ' ' + fmt(y1) + ' Td ' + codes(fu, one) + ' Tj ET\n';
    }
    var body = '/Tx BMC\nq\n' + bg + (bg ? '0 0 ' + fmt(rw) + ' ' + fmt(rh) + ' re f\n' : '') + (bc && bsw ? bc + fmt(bsw) + ' w ' + fmt(bsw / 2) + ' ' + fmt(bsw / 2) + ' ' + fmt(rw - bsw) + ' ' + fmt(rh - bsw) + ' re S\n' : '') + 'q ' + fmt(bsw) + ' ' + fmt(bsw) + ' ' + fmt(rw - 2 * bsw) + ' ' + fmt(rh - 2 * bsw) + ' re W n\n' + ops + 'Q\nQ\nEMC\n';
    var font = fu.std ? { dict: { Type: { name: 'Font' }, Subtype: { name: 'Type1' }, BaseFont: { name: fu.base }, Encoding: { name: 'WinAnsiEncoding' } } } : fu.res, fd = {}; fd[fu.name] = font;
    var dict = { Type: { name: 'XObject' }, Subtype: { name: 'Form' }, BBox: [0, 0, rw, rh], Matrix: [1, 0, 0, 1, 0, 0], Resources: { dict: { Font: { dict: fd }, ProcSet: [{ name: 'PDF' }, { name: 'Text' }] } }, Length: body.length };
    return { obj: bytesOf(num0 + ' 0 obj\n' + ser({ dict: dict }) + '\nstream\n' + body + 'endstream\nendobj\n'), lines: lines, size: sz };
  }

  // ── fill ──
  function sameValue(rec, v) {
    if (rec.kind === 'checkbox') return !!v === !!rec.value;
    if (rec.kind === 'choice' && rec.flags & FF.MSEL) { var a = (Array.isArray(v) ? v : v === '' || v == null ? [] : [v]).slice().sort(), b = (rec.value || []).slice().sort(); return a.length === b.length && a.every(function (x, i) { return x === b[i]; }); }
    return UN(String(v == null ? '' : v)) === UN(String(rec.value == null ? '' : rec.value));
  }
  async function fill(bytes, fills, opts) {
    var refused = [], changes = [], out = bytes, t0 = Date.now(), M = null, mutated = 0;
    var no = function (name, reason, message) { refused.push({ name: name, reason: reason, message: message }); };
    try {
      if (!bytes || !bytes.length) throw fail('not-a-pdf', 'the file is empty');
      if (!Array.isArray(fills) || !fills.length) throw fail('no-fills', 'no value was given');
      M = await model(bytes);
      var F = M.F, byName = {}, mods = {}, news = {}, size = Number(F.trailer.Size) || 0; Object.keys(F.xref).forEach(function (k) { if (Number(k) >= size) size = Number(k) + 1; });
      M.fields.forEach(function (r) { if (!(r.name in byName)) byName[r.name] = r; });
      var dictOf = function (num0, obj) { return mods[num0] || (mods[num0] = { obj: obj, val: { dict: Object.assign({}, obj.val.dict) } }); };
      for (var fi = 0; fi < fills.length; fi++) {
        var fl = fills[fi], rec = byName[fl && fl.name], v = fl && fl.value;
        if (!rec) { no(fl && fl.name, 'no-such-field', 'the form has no field named "' + (fl && fl.name) + '"'); continue; }
        if (rec.lock) { no(rec.name, rec.lock, 'field "' + rec.name + '" is locked: ' + rec.why); continue; }
        var before = rec.value, after = v, fobj = F.obj(rec.obj), fdict = dictOf(rec.obj, fobj).val.dict, res = null;
        if (rec.kind === 'text') {
          if (typeof v !== 'string') { no(rec.name, 'bad-value', 'field "' + rec.name + '" takes text'); continue; }
          if (!(rec.flags & FF.MULTI) && /[\r\n]/.test(v)) { no(rec.name, 'bad-value', 'field "' + rec.name + '" is a one-line field: the text has a line break'); continue; }
          if (rec.maxLen > 0 && v.length > rec.maxLen) { no(rec.name, 'too-long', 'field "' + rec.name + '" holds at most ' + rec.maxLen + ' characters; the text has ' + v.length); continue; }
          if (sameValue(rec, v)) { delete mods[rec.obj]; continue; }
          var da = daOf(F.res(rec.inh.DA) || M.afDA), g = covers(rec, rec.font, v); if (g) { no(rec.name, g.reason, g.message); continue; }
          if (v === '') delete fdict.V; else fdict.V = encodeText(NL(v));
          for (var wi = 0; wi < rec.widgets.length; wi++) { var w = rec.widgets[wi]; if (!w.raw) continue; var an = size++, ap = textAP(M, rec, w, rec.font, da, v, an); news[an] = ap.obj; var wd = dictOf(w.ref, F.obj(w.ref)).val.dict, apd = F.res(w.d.AP), nd = { dict: Object.assign({}, apd && apd.dict ? apd.dict : {}) }; nd.dict.N = { ref: an, gen: 0 }; wd.AP = nd; log('§FORM_FILL-AP field=' + rec.name + ' kind=text widget=' + wi + ' font=' + rec.font.base + (rec.font.std ? '(standard)' : '') + ' size=' + ap.size + ' lines=' + ap.lines + ' comb=' + !!(rec.flags & FF.COMB) + ' obj=' + an); }
          if (rec.widgets.length && rec.widgets[0].ref === rec.obj) { /* merged: one object holds V and AP */ }
        } else if (rec.kind === 'checkbox') {
          if (typeof v !== 'boolean') { no(rec.name, 'bad-value', 'field "' + rec.name + '" is a check box: true or false'); continue; }
          if (sameValue(rec, v)) { delete mods[rec.obj]; continue; }
          if (!v && rec.flags & FF.NOTOG) { no(rec.name, 'cannot-clear', 'field "' + rec.name + '" cannot be cleared once checked (NoToggleToOff)'); continue; }
          var onName = rec.widgets.filter(function (x) { return x.on; })[0].on; fdict.V = { name: v ? onName : 'Off' };
          rec.widgets.forEach(function (x) { dictOf(x.ref, F.obj(x.ref)).val.dict.AS = { name: v ? x.on : 'Off' }; });
        } else if (rec.kind === 'radio') {
          if (typeof v !== 'string') { no(rec.name, 'bad-value', 'field "' + rec.name + '" is a radio group: one of ' + rec.labels.join(', ')); continue; }
          var li = rec.labels.indexOf(v); if (li >= 0 && rec.states.indexOf(v) < 0) v = rec.states[li];   // a choice by its /Opt name or by its state name
          if (v === '' || v === 'Off') { if (rec.flags & FF.NOTOG) { no(rec.name, 'cannot-clear', 'field "' + rec.name + '" cannot be cleared once chosen (NoToggleToOff)'); continue; } v = 'Off'; }
          else if (rec.states.indexOf(v) < 0) { no(rec.name, 'unknown-state', 'field "' + rec.name + '" has no choice "' + v + '"; it has ' + rec.labels.join(', ')); continue; }
          if (sameValue(rec, v === 'Off' ? '' : v)) { delete mods[rec.obj]; continue; }
          after = v === 'Off' ? '' : v; fdict.V = { name: v };
          rec.widgets.forEach(function (x) { dictOf(x.ref, F.obj(x.ref)).val.dict.AS = { name: x.on === v ? v : 'Off' }; });
          if (rec.widgets.length === 1 && rec.widgets[0].ref !== rec.obj) { /* a one-widget group: its kid was updated above */ }
        } else if (rec.kind === 'choice') {
          var isMulti = !!(rec.flags & FF.MSEL), isCombo = !!(rec.flags & FF.COMBO), vals = Array.isArray(v) ? v : [v];
          if (!vals.every(function (x) { return typeof x === 'string'; }) || (!isMulti && vals.length > 1)) { no(rec.name, 'bad-value', 'field "' + rec.name + '" ' + (isMulti ? 'takes a list of choices' : 'takes one choice')); continue; }
          var exp = rec.options.map(function (o) { return o.value; }), badOpt = vals.filter(function (x) { return x !== '' && exp.indexOf(x) < 0; })[0];
          if (badOpt !== undefined && !(isCombo && rec.flags & FF.EDIT)) { no(rec.name, 'unknown-option', 'field "' + rec.name + '" has no choice "' + badOpt + '"; it has ' + exp.join(', ')); continue; }
          after = isMulti ? vals.filter(Boolean) : vals[0];
          if (sameValue(rec, after)) { delete mods[rec.obj]; continue; }
          var da2 = daOf(F.res(rec.inh.DA) || M.afDA), shown = isMulti ? '' : (rec.options.filter(function (o) { return o.value === vals[0]; })[0] || { display: vals[0] }).display, bad = isCombo ? covers(rec, rec.font, shown) : covers(rec, rec.font, rec.options.map(function (o) { return o.display; }).join('')); if (bad) { no(rec.name, bad.reason, bad.message); continue; }
          rec.chosen = vals.map(function (x) { return exp.indexOf(x); }).filter(function (i) { return i >= 0; }).sort(function (a, b) { return a - b; });
          if (isMulti) { if (after.length) { fdict.V = after.map(encodeText); fdict.I = rec.chosen; } else { delete fdict.V; delete fdict.I; } } else { if (after === '') delete fdict.V; else fdict.V = encodeText(after); delete fdict.I; if (!isCombo && rec.chosen.length) fdict.I = rec.chosen; }
          for (var wj = 0; wj < rec.widgets.length; wj++) { var w2 = rec.widgets[wj]; if (!w2.raw) continue; var an2 = size++, ap2 = textAP(M, rec, w2, rec.font, da2, shown, an2); news[an2] = ap2.obj; var wd2 = dictOf(w2.ref, F.obj(w2.ref)).val.dict, apd2 = F.res(w2.d.AP), nd2 = { dict: Object.assign({}, apd2 && apd2.dict ? apd2.dict : {}) }; nd2.dict.N = { ref: an2, gen: 0 }; wd2.AP = nd2; log('§FORM_FILL-AP field=' + rec.name + ' kind=choice widget=' + wj + ' font=' + rec.font.base + (rec.font.std ? '(standard)' : '') + ' size=' + ap2.size + ' rows=' + ap2.lines + ' obj=' + an2); }
        }
        changes.push({ name: rec.name, n: rec.n, kind: rec.kind, page: rec.page, before: before, after: after }); mutated++;
      }
      if (!refused.length && changes.length) {
        var replaced = {}; Object.keys(mods).forEach(function (k) { var m = mods[k]; replaced[k] = bytesOf(k + ' ' + m.obj.gen + ' obj\n' + ser(m.val) + '\nendobj\n'); }); Object.keys(news).forEach(function (k) { replaced[k] = news[k]; });
        /*MUT-NOREWRITE*/ out = await F.build(replaced);
        // the last word before a file is handed back: it opens again and says what was asked (a self-check by the same reader; the witness uses others)
        var M2 = await model(out), by2 = {}; M2.fields.forEach(function (r) { by2[r.name] = r; });
        changes.forEach(function (c) { var r = by2[c.name]; if (!r || !sameValue(r, c.after === undefined ? '' : c.after)) throw fail('self-check', 'the rewritten file does not read back as asked for field "' + c.name + '" (not written)'); });
      }
    } catch (e) { no(null, e && e.named ? e.named : 'damaged', (e && e.message) || String(e)); }
    var ok = !refused.length; if (!ok) { out = bytes; changes = []; }
    if (ok && !changes.length) out = bytes;
    refused.forEach(function (r) { log('§FORM_FILL-REFUSED field=' + (r.name || '?') + ' reason=' + r.reason + ' message="' + r.message + '"'); });
    log('§FORM_FILL ok=' + ok + ' fills=' + (Array.isArray(fills) ? fills.length : 0) + ' applied=' + changes.length + ' refused=' + refused.length + ' bytesIn=' + (bytes ? bytes.length : 0) + ' bytesOut=' + out.length + ' ms=' + (Date.now() - t0) + (changes.length ? ' fields=' + changes.map(function (c) { return c.name + ':' + c.kind; }).join(',') : ''));
    return { ok: ok, bytes: out, changes: changes, refused: refused, same: ok && !changes.length };
  }
  return { list: list, fill: fill, decodeText: decodeText, encodeText: encodeText, toView: toView, FF: FF };
});
