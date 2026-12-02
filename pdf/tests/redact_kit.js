// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// redact_kit.js - the witness side of F1 (bim-compiler prompts/PDF_EDITING_BASICS.md F1): INDEPENDENT readers and the RAW BYTE SCAN. It shares no code with pdf/redact.js or pdf/audit.js.
//   rawFinds(bytes, needle) -> [place...]   every place the string is in the file: the raw bytes, a string written as UTF-16 or as hex, and (after inflating EVERY stream with node zlib) inside a stream,
//                                            as text and as the text a content stream draws (the strings of its Tj / TJ operators, joined). [] = nowhere.
//   popplerText / gsText / minerText / pdfdetach / pdfinfo / xmpOf: the other readers. A needle written through an Identity-H font subset is a glyph number, not letters: only the TEXT readers can find that.
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), zlib = require('zlib'), crypto = require('crypto');
var EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'f1_empty_')), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'f1_kit_')), seq = 0;
function tmpFile(bytes) { var f = path.join(TMP, 'k' + (++seq) + '.pdf'); fs.writeFileSync(f, bytes); return f; }
function sha(b) { return crypto.createHash('sha256').update(Buffer.from(b.buffer, b.byteOffset, b.length)).digest('hex'); }
function same(a, b) { return a.length === b.length && Buffer.from(a.buffer, a.byteOffset, a.length).equals(Buffer.from(b.buffer, b.byteOffset, b.length)); }
function variants(needle) {
  var l1 = Buffer.from(needle, 'latin1'), u16 = Buffer.from(needle, 'utf16le').swap16(), out = [['latin1', l1], ['utf16be', u16], ['utf8', Buffer.from(needle, 'utf8')], ['utf16le', Buffer.from(needle, 'utf16le')]];
  out.push(['hex', Buffer.from(l1.toString('hex'), 'latin1')], ['hex-utf16', Buffer.from(u16.toString('hex'), 'latin1')], ['HEX', Buffer.from(l1.toString('hex').toUpperCase(), 'latin1')], ['HEX-utf16', Buffer.from(u16.toString('hex').toUpperCase(), 'latin1')]);
  return out;
}
function has(buf, v) { return buf.indexOf(v) >= 0; }
// the text a content stream DRAWS: every Tj / TJ's strings (literal or hex), joined, one line per operator
function drawn(text) {
  var out = [], re = /\[((?:[^\]\\]|\\.)*)\]\s*TJ|(\((?:[^()\\]|\\.)*\)|<[0-9A-Fa-f\s]*>)\s*(?:Tj|'|")/g, m;
  function strs(s) { var r = '', q = /\(((?:[^()\\]|\\.)*)\)|<([0-9A-Fa-f\s]*)>/g, k; while ((k = q.exec(s))) { if (k[1] !== undefined) r += k[1].replace(/\\([()\\])/g, '$1').replace(/\\(\d{1,3})/g, function (_, o) { return String.fromCharCode(parseInt(o, 8)); }); else { var h = k[2].replace(/\s+/g, ''); if (h.length % 2) h += '0'; for (var i = 0; i < h.length; i += 2) r += String.fromCharCode(parseInt(h.substr(i, 2), 16)); } } return r; }
  while ((m = re.exec(text))) out.push(m[1] !== undefined ? strs(m[1]) : strs(m[2]));
  return out.join('\n');
}
function streams(bytes) {   // every stream's raw bytes with the object number, from a scan of the raw file (not the cross-reference: dead objects are streams too)
  var s = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length).toString('latin1'), re = /(?:^|[\r\n])(\d+) (\d+) obj\b/g, m, out = [], all = [];
  while ((m = re.exec(s))) all.push({ n: Number(m[1]), at: m.index + (m[0][0] === '\r' || m[0][0] === '\n' ? 1 : 0) });
  all.forEach(function (o, i) { var end = i + 1 < all.length ? all[i + 1].at : s.length, body = s.slice(o.at, end), a = body.search(/stream\r?\n/); if (a < 0) return; var from = a + (body[a + 6] === '\r' ? 8 : 7), b = body.lastIndexOf('endstream'); if (b < from) b = body.length; out.push({ n: o.n, raw: Buffer.from(body.slice(from, b), 'latin1'), head: body.slice(0, a) }); });
  return out;
}
function inflated(raw) { try { return zlib.inflateSync(raw); } catch (e) { try { return zlib.inflateSync(raw, { finishFlush: zlib.constants.Z_SYNC_FLUSH }); } catch (e2) { return null; } } }
function rawFinds(bytes, needle) {
  var buf = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length), V = variants(needle), where = [], seen = {};
  function note(w) { if (!seen[w]) { seen[w] = 1; where.push(w); } }
  V.forEach(function (v) { if (has(buf, v[1])) note('file:' + v[0]); });
  streams(bytes).forEach(function (st) {
    var z = inflated(st.raw); if (!z) return; var txt = z.toString('latin1');
    V.forEach(function (v) { if (has(z, v[1])) note('stream ' + st.n + ' (inflated):' + v[0]); });
    var d = drawn(txt); if (d && d.replace(/\s+/g, '').indexOf(needle.replace(/\s+/g, '')) >= 0) note('stream ' + st.n + ' (drawn text)');
    var nested = z.toString('latin1'); if (/^%PDF-/.test(nested)) rawFinds(new Uint8Array(z), needle).forEach(function (w) { note('stream ' + st.n + ' > ' + w); });
  });
  var d0 = drawn(buf.toString('latin1')); if (d0 && d0.replace(/\s+/g, '').indexOf(needle.replace(/\s+/g, '')) >= 0) note('file (drawn text, uncompressed)');
  return where;
}
function popplerText(f, p) { var a = ['-raw']; if (p) a.push('-f', String(p), '-l', String(p)); var o = cp.spawnSync('pdftotext', a.concat([f, '-']), { encoding: 'utf8', maxBuffer: 1 << 26 }); return o.stdout || ''; }
function gsText(f, p) { var a = ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=txtwrite']; if (p) a.push('-dFirstPage=' + p, '-dLastPage=' + p); var o = cp.spawnSync('gs', a.concat(['-sOutputFile=-', f]), { encoding: 'utf8', maxBuffer: 1 << 26 }); return o.stdout || ''; }
function minerText(f, p) { var o = cp.spawnSync('python3', ['-c', 'import sys\nfrom pdfminer.high_level import extract_text\nsys.stdout.write(extract_text(sys.argv[1], page_numbers=([int(sys.argv[2]) - 1] if sys.argv[2] != "0" else None)))', f, String(p || 0)], { encoding: 'utf8', maxBuffer: 1 << 26, cwd: EMPTY }); return o.stdout || ''; }
function pdfinfo(f) { var o = cp.spawnSync('pdfinfo', ['-meta', f], { encoding: 'utf8', maxBuffer: 1 << 26 }); return o.stdout || ''; }
function pdfdetachList(f) { var o = cp.spawnSync('pdfdetach', ['-list', f], { encoding: 'utf8' }); return o.stdout || ''; }
function pdfdetachAll(f) { var d = fs.mkdtempSync(path.join(TMP, 'det_')); cp.spawnSync('pdfdetach', ['-saveall', '-o', d + '/', f], { encoding: 'utf8' }); return fs.readdirSync(d).map(function (n) { return { name: n, bytes: fs.readFileSync(path.join(d, n)) }; }); }
function squash(s) { return String(s).replace(/\s+/g, ''); }
function readersFind(bytes, needle) {   // which of the text readers (poppler, ghostscript, pdfminer) see the string anywhere in the file
  var f = tmpFile(bytes), out = [], n = squash(needle);
  if (squash(popplerText(f)).indexOf(n) >= 0) out.push('poppler'); if (squash(gsText(f)).indexOf(n) >= 0) out.push('ghostscript'); if (squash(minerText(f)).indexOf(n) >= 0) out.push('pdfminer');
  var det = pdfdetachAll(f); det.forEach(function (d) { if (d.bytes.indexOf(Buffer.from(needle, 'latin1')) >= 0) out.push('pdfdetach:' + d.name); });
  if (pdfinfo(f).indexOf(needle) >= 0) out.push('pdfinfo');
  return out;
}
function everywhere(bytes, needle) { return { raw: rawFinds(bytes, needle), readers: readersFind(bytes, needle) }; }
function toks(t) { return String(t).split(/\s+/).filter(Boolean); }
function multiset(a) { var m = {}; a.forEach(function (t) { m[t] = (m[t] || 0) + 1; }); return m; }
function diffToks(before, after) { var b = multiset(before), a = multiset(after), removed = [], added = []; Object.keys(b).forEach(function (k) { for (var i = 0; i < b[k] - (a[k] || 0); i++) removed.push(k); }); Object.keys(a).forEach(function (k) { for (var i = 0; i < a[k] - (b[k] || 0); i++) added.push(k); }); return { removed: removed.sort(), added: added.sort() }; }
function objScan(bytes) { var s = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length).toString('latin1'), re = /(?:^|[\r\n])(\d+) (\d+) obj\b([\s\S]*?)\bendobj/g, m, out = {}; while ((m = re.exec(s))) out[m[1]] = m[3]; return out; }
function raster(f, p, r) { var base = path.join(TMP, 'r' + (++seq)); cp.spawnSync('pdftoppm', ['-gray', '-r', String(r || 60), '-f', String(p), '-l', String(p), f, base]); var fn = fs.readdirSync(TMP).filter(function (x) { return x.indexOf(path.basename(base)) === 0; })[0]; return fn ? fs.readFileSync(path.join(TMP, fn)) : null; }
module.exports = { rawFinds: rawFinds, everywhere: everywhere, readersFind: readersFind, popplerText: popplerText, gsText: gsText, minerText: minerText, pdfinfo: pdfinfo, pdfdetachList: pdfdetachList, pdfdetachAll: pdfdetachAll, tmpFile: tmpFile, sha: sha, same: same, toks: toks, diffToks: diffToks, objScan: objScan, raster: raster, streams: streams, inflated: inflated, squash: squash, TMP: TMP, EMPTY: EMPTY };
