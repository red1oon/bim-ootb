#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-AUDIT (bim-compiler prompts/PDF_EDITING_BASICS.md F1.3: "what does this file leak" audit - facts only). READ THE LOG after every run; the exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: a user cannot see what a PDF holds besides its pages (information fields, XMP, attached files incl. this page's own history, JavaScript, link targets, comments, form values, layers,
//   bookmarks, earlier saves left by incremental updates, objects nothing refers to). Does the audit count every kind right, does Remove remove exactly that kind, and is the panel the engine's truth in words that state facts only?
// Cases (verdict `§AUD-<case> verdict=PASS|FAIL|INCONCLUSIVE judged=N failed=M`, then `§AUD-VERDICT`):
//   AU1 COUNTS     a made file with KNOWN numbers of every kind: the audit reports them, and each agrees with an independent reader (pdfdetach, pdf.js, pdfinfo, the witness's own reachability + raw object scan)    -> "the audit miscounts or misses a kind"
//   AU2 REMOVE     each removable kind alone: its count 0, every other count as in a plain rewrite, the kind's own string found by the raw scan before and not after, text and rasters unchanged                  -> "Remove does nothing / removes too much"
//   AU3 REVISIONS  an incremental update left the old Info and the old page 2 content inside the file: counted, found by the raw scan, gone after the clean copy (poppler never showed them)                 -> the forensic one
//   AU4 PAGE       real Chromium: the panel lists the file's items with counts, in facts-only words; Remove on a kind; the page's own history is listed and its removal empties the history; Remove all                -> "the panel is a different truth from the engine"
// Command: node pdf/tests/witness_audit.js   (AUD_MUTANTS=1 adds the mutant sweep)
'use strict';
var fs = require('fs'), path = require('path'), cp = require('child_process');
var K = require('./redact_kit.js'), ROOT = K.ROOT, FX = require('./redact_fixture.js');
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var MUTANTS = {
  'xmp-not-removed': { kills: 'AU2', edits: [{ file: 'redact.js', from: "k === 'Metadata' && drop.xmp", to: "k === 'Metadata' && false" }] },
  'revisions-kept': { kills: 'AU3', edits: [{ file: 'redact.js', from: '/*MUT-REVKEPT*/', to: 'b = bytes;' }] },
  'audit-misses-revisions': { kills: 'AU3', edits: [{ file: 'audit.js', from: "add('revisions', Math.max(0, secs.length - 1)", to: "add('revisions', 0" }] },
  'audit-misses-history': { kills: 'AU4', edits: [{ file: 'audit.js', from: 'emb.push({ name: name', to: 'if (name === HISTORY) return; emb.push({ name: name' }] },
  'remove-leaves-orphans': { kills: 'AU2', edits: [{ file: 'redact.js', from: '/*MUT-ORPHANS*/', to: "Object.keys(F.xref).forEach(function (k) { var x = F.xref[k]; if (!nodes[k] && x.use && x.type === 1 && Number(k) > 0) { var o = F.obj(Number(k)); if (o) nodes[k] = { val: o.val, changed: false, o: o, data: null }; } });" }] },
  'panel-says-safe': { kills: 'AU4', edits: [{ file: 'audit_ui.js', from: "'Looked at: '", to: "'Looked at, all safe: '" }] }
};
var ORDER = ['AU1', 'AU2', 'AU3', 'AU4'], H = K.harness('AUD', ORDER, MUTANTS), check = H.check, J = H.J, CAP = [];
var D = H.mutantDir(), RX = require(path.join(D, 'redact.js')), AU = require(path.join(D, 'audit.js')), PW = require(path.join(D, 'pdf_write.js'));
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
console.log = function (s) { CAP.push(String(s)); };
var tf = K.tmpFile, sha = K.sha, kinds = ['info', 'xmp', 'id', 'embedded', 'javascript', 'links', 'annots', 'forms', 'layers', 'bookmarks', 'pagelabels', 'thumbs', 'alt', 'appdata', 'revisions', 'unreferenced', 'objstreams', 'trailing'];
var VERDICT_WORDS = /\b(safe|unsafe|clean|cleaned|leak|leaks|leaked|secure|insecure|risk|risky|danger|dangerous|sensitive|confidential|private|harmless|ok|fine|good|bad)\b/i;
function counts(a) { var o = {}; (a.items || []).forEach(function (i) { o[i.kind] = i.count; }); return o; }
function reachCount(bytes) {   // the witness's own graph walk over the raw objects of a classic file: the objects no path from /Root or /Info reaches
  var o = K.objScan(bytes), s = Buffer.from(bytes).toString('latin1'), tr = s.slice(s.lastIndexOf('trailer')), roots = [(/\/Root (\d+) 0 R/.exec(tr) || [])[1], (/\/Info (\d+) 0 R/.exec(tr) || [])[1]].filter(Boolean), seen = {}, todo = roots.slice();
  while (todo.length) { var n = todo.pop(); if (seen[n] || !o[n]) continue; seen[n] = 1; ((o[n].split('stream')[0]).match(/(\d+) 0 R/g) || []).forEach(function (r) { todo.push(r.split(' ')[0]); }); }
  return Object.keys(o).filter(function (n) { return !seen[n]; }).length;
}
function versionsOf(bytes, n) { var s = Buffer.from(bytes).toString('latin1'), re = new RegExp('(?:^|[\\r\\n])' + n + ' 0 obj\\b', 'g'); return (s.match(re) || []).length; }
async function pdfjsFacts(bytes) {
  var doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), disableFontFace: true }).promise, out = {};
  var md = await doc.getMetadata(); out.info = md.info || {}; out.xmp = !!md.metadata; out.outline = ((await doc.getOutline()) || []).length; var at = await doc.getAttachments(); out.attach = at ? Object.keys(at).sort() : [];
  out.labels = await doc.getPageLabels(); out.js = ((await doc.getJavaScript()) || []).length; var oc = await doc.getOptionalContentConfig(), gs = oc.getGroups ? oc.getGroups() : {}; out.layers = []; Object.keys(gs).forEach(function (k) { out.layers.push({ name: gs[k].name, visible: oc.isVisible ? oc.isVisible({ type: 'OCG', id: k }) : gs[k].visible }); });
  out.annots = []; for (var p = 1; p <= doc.numPages; p++) { var pg = await doc.getPage(p), an = await pg.getAnnotations(); an.forEach(function (a) { out.annots.push({ p: p, st: a.subtype, url: a.url || null, title: a.titleObj ? a.titleObj.str : null }); }); }
  out.fields = Object.keys((await doc.getFieldObjects()) || {}); await doc.destroy(); return out;
}

async function main() {
  if (cp.spawnSync('pdftotext', ['-v']).status === null) { ORDER.forEach(function (c) { H.inconclusive(c, 'poppler is missing: nothing was judged'); }); return H.finish(); }
  var O = { js: 1, ocg: 1, labels: 1, thumb: 1, id: 1, form: 1, alt: 1, piece: 1 }, base = await FX.kitchen(O), withHist = await FX.history(base.bytes), M = base.meta.counts;
  // ── AU1 ──
  await H.guard('AU1', async function () {
    var a = await AU.scan(withHist), c = counts(a), it = function (k) { return AU.item(a, k); };
    check('AU1', 'ok', 'the audit reads the made file (ok, ' + a.pages + ' pages)', a.ok && a.pages === 2, a);
    var want = { info: M.info, xmp: 1, id: 1, embedded: 2, javascript: 1, links: 1, annots: 1, forms: 1, layers: 1, bookmarks: 2, pagelabels: 1, thumbs: 1, alt: 1, appdata: 1, revisions: 0, unreferenced: 2, objstreams: 0, trailing: 0 };
    check('AU1', 'known-counts', 'every kind equals the number the fixture was MADE with: ' + J(want), J(c) === J(want) || kinds.every(function (k) { return c[k] === want[k]; }), { got: c, want: want });
    check('AU1', 'details', 'the facts under the counts: the link target, the comment author, the valued field, the hidden layer, the history entries are those the fixture holds', it('links').detail.list[0].target === 'https://example.com/zorblat/contract' && it('annots').detail.authors['Dana Reviewer'] === 1 && it('forms').detail.valued[0] === 'client' && it('layers').detail.hidden[0] === 'Zorblat notes layer' && it('embedded').detail.files.some(function (f) { return f.history && f.entries === 1; }) && it('info').detail.values.Author === 'Zorblat Dana', { links: it('links').detail, annots: it('annots').detail, forms: it('forms').detail, layers: it('layers').detail, emb: it('embedded').detail });
    // independent readers
    var f = tf(withHist), det = cp.spawnSync('pdfdetach', ['-list', f], { encoding: 'utf8' }).stdout || '', pi = cp.spawnSync('pdfinfo', [f], { encoding: 'utf8' }).stdout || '', pm = cp.spawnSync('pdfinfo', ['-meta', f], { encoding: 'utf8' }).stdout || '', pj = await pdfjsFacts(withHist);
    check('AU1', 'pdfdetach', 'pdfdetach lists the same number of embedded files (' + c.embedded + ')', new RegExp('^' + c.embedded + ' embedded files?').test(det), det);
    check('AU1', 'pdfinfo', 'pdfinfo reads the same Author and Title as the information item, and the XMP block exists (-meta prints it)', /Author:\s+Zorblat Dana/.test(pi) && /Title:\s+Zorblat quarterly note/.test(pi) && /<x:xmpmeta/.test(pm), { pi: pi.slice(0, 200), pm: pm.slice(0, 100) });
    check('AU1', 'pdfjs', 'pdf.js (a different parser) agrees: ' + pj.outline + ' bookmarks, ' + pj.attach.length + ' attachments, ' + pj.js + ' JavaScript, page labels ' + J(pj.labels) + ', a hidden layer, a link url, a comment, the field "client"', pj.outline === c.bookmarks && pj.attach.length === c.embedded && pj.js === c.javascript && pj.labels && pj.labels.length === 2 && pj.layers.some(function (l) { return !l.visible; }) && pj.annots.some(function (x) { return x.url === 'https://example.com/zorblat/contract'; }) && pj.annots.some(function (x) { return x.st === 'Text'; }) && pj.fields.indexOf('client') >= 0, pj);
    var un = reachCount(withHist); check('AU1', 'unreferenced', 'the witness\'s own graph walk (raw objects, refs found by pattern, from /Root and /Info) finds the same number of unreferenced objects: ' + un, un === c.unreferenced, { own: un, audit: c.unreferenced });
    // object streams and revisions on their own variants
    var os = await FX.kitchen(Object.assign({ objstm: 1 }, O)), ao = await AU.scan(os.bytes); check('AU1', 'objstreams', 'a file written with object streams: 1 object stream, with the objects it packs counted', AU.item(ao, 'objstreams').count === 1 && AU.item(ao, 'objstreams').detail.objects >= 8, AU.item(ao, 'objstreams'));
    var inc = FX.incremental(base.bytes, [{ num: base.meta.infoNum, body: '<< /Title (Plain note) >>' }]), ai = await AU.scan(inc), ri = AU.item(ai, 'revisions');
    check('AU1', 'revisions', 'one incremental update: 1 extra cross-reference section, 2 end-of-file markers (own scan: ' + (Buffer.from(inc).toString('latin1').match(/%%EOF/g) || []).length + '), 1 older object version (the Info, which appears ' + versionsOf(inc, base.meta.infoNum) + ' times in the bytes)', ri.count === 1 && ri.detail.eofMarkers === 2 && ri.detail.olderObjects === 1 && ri.detail.olderBytes > 0 && versionsOf(inc, base.meta.infoNum) === 2, ri);
    var tail = new Uint8Array(Buffer.concat([Buffer.from(base.bytes), Buffer.from('\n% a trailing note, 40 bytes after the end ....\n')])), at = await AU.scan(tail);
    check('AU1', 'trailing', 'bytes after the last %%EOF are counted (1 item, 40+ bytes)', AU.item(at, 'trailing').count === 1 && AU.item(at, 'trailing').detail.bytes >= 40, AU.item(at, 'trailing'));
    var bad = await AU.scan(new Uint8Array(Buffer.from('this is not a pdf'))); check('AU1', 'not-a-pdf', 'a file that is not a PDF: ok=false with a reason, no crash', !bad.ok && !!bad.reason, bad);
  });
  // ── AU2 ──
  var plain = null;
  await H.guard('AU2', async function () {
    var b = withHist, c0 = await RX.clean(b, { drop: [] }); check('AU2', 'rewrite-ok', 'a plain full rewrite (no kind dropped) succeeds and keeps every kind but revisions / unreferenced / object streams', c0.ok, c0.refused); if (!c0.ok) return; plain = c0.bytes;
    var a0 = await AU.scan(plain), n0 = counts(a0), orig = counts(await AU.scan(b));
    check('AU2', 'rewrite-counts', 'after the plain rewrite: unreferenced 0, revisions 0, object streams 0, and every other kind unchanged (' + kinds.filter(function (k) { return n0[k] === orig[k]; }).length + ' of ' + kinds.length + ' equal)', n0.unreferenced === 0 && n0.revisions === 0 && n0.objstreams === 0 && kinds.filter(function (k) { return ['unreferenced', 'revisions', 'objstreams'].indexOf(k) < 0; }).every(function (k) { return n0[k] === orig[k]; }), { n0: n0, orig: orig });
    var T = { info: 'Quarterly note', xmp: '<xmp:CreatorTool>', id: '0123456789abcdef0123456789abcdef', embedded: 'Zorblat internal notes', javascript: 'app.alert', links: 'example.com/zorblat/contract', annots: 'Call Zorblat before Friday', bookmarks: 'Zorblat section', pagelabels: 'Zorblat-', thumbs: null, alt: 'A photo of Dana', appdata: 'Private Application Data', history: '"_door_text"' };
    var t0 = [1, 2].map(function (p) { return K.popplerText(tf(plain), p); }), r0 = [1, 2].map(function (p) { return K.raster(tf(plain), p, 60); });
    for (var kind of ['info', 'xmp', 'id', 'embedded', 'history', 'javascript', 'links', 'annots', 'bookmarks', 'pagelabels', 'thumbs', 'alt', 'appdata']) {
      var r = await RX.clean(b, { drop: [kind] }); if (!r.ok) { check('AU2', kind, 'drop ' + kind + ' succeeds', false, r.refused); continue; }
      var a = await AU.scan(r.bytes), n = counts(a), key = kind === 'history' ? 'embedded' : kind, expect = Object.assign({}, n0); expect[key] = kind === 'history' ? n0.embedded - 1 : 0;
      var needle = T[kind], before = needle ? K.rawFinds(plain, needle).length : 1, after = needle ? K.rawFinds(r.bytes, needle).length : 0;
      var t1 = [1, 2].map(function (p) { return K.popplerText(tf(r.bytes), p); }), same = t1[0] === t0[0] && t1[1] === t0[1], r1 = [1, 2].map(function (p) { return K.raster(tf(r.bytes), p, 60); }), pix = kind === 'annots' ? Buffer.compare(r1[1], r0[1]) === 0 : Buffer.compare(r1[0], r0[0]) === 0 && Buffer.compare(r1[1], r0[1]) === 0;
      check('AU2', kind, 'Remove "' + kind + '": its count ' + n0[key] + ' -> ' + n[key] + ', every other kind as in the plain rewrite; ' + (needle ? 'the raw scan finds its string ' + before + ' places before, ' + after + ' after; ' : '') + 'page text equal, rasters equal' + (kind === 'annots' ? ' (page 2; page 1 loses the comment\'s icon)' : ''),
        J(n) === J(expect) && before > 0 && after === 0 && same && pix && (kind !== 'info' || (cp.spawnSync('pdfinfo', [tf(r.bytes)], { encoding: 'utf8' }).stdout || '').indexOf('Zorblat Dana') < 0) && (kind !== 'xmp' || (cp.spawnSync('pdfinfo', ['-meta', tf(r.bytes)], { encoding: 'utf8' }).stdout || '').indexOf('xmpmeta') < 0) && (kind !== 'embedded' || /^0 embedded|^$/.test((cp.spawnSync('pdfdetach', ['-list', tf(r.bytes)], { encoding: 'utf8' }).stdout || '').trim())), { n: n, expect: expect, before: before, after: after, same: same, pix: pix });
    }
    var all = await RX.clean(b, { drop: ['info', 'xmp', 'id', 'embedded', 'javascript', 'links', 'annots', 'bookmarks', 'pagelabels', 'thumbs', 'alt', 'appdata'] }), na = counts(await AU.scan(all.bytes));
    check('AU2', 'all', 'all removable kinds at once: every one of them 0 (forms ' + na.forms + ' and layers ' + na.layers + ' are listed only and stay)', ['info', 'xmp', 'id', 'embedded', 'javascript', 'links', 'annots', 'bookmarks', 'pagelabels', 'thumbs', 'alt', 'appdata', 'unreferenced', 'revisions', 'objstreams'].every(function (k) { return na[k] === 0; }) && na.forms === 1 && na.layers === 1, na);
    check('AU2', 'all-text', 'after Remove all the text of both pages still reads back (poppler) exactly', [1, 2].every(function (p) { return K.popplerText(tf(all.bytes), p) === t0[p - 1]; }), null);
  });
  // ── AU3 ──
  await H.guard('AU3', async function () {
    var oldTitle = 'Quarterly note', oldText = 'Second page: Zorblat again', PI = base.bytes, objs = K.objScan(base.bytes), s = Buffer.from(base.bytes).toString('latin1');
    var p2 = /\/Kids\s*\[\s*(\d+) 0 R\s+(\d+) 0 R/.exec(objs[Object.keys(objs).filter(function (n) { return /\/Type\s*\/Pages\b/.test(objs[n]); })[0]]), pageObj2 = objs[p2[2]], c2 = Number((/\/Contents\s*\[\s*(\d+) 0 R/.exec(pageObj2) || [])[1]), fontName = (/\/Font\s*<<\s*\/(\S+)/.exec(pageObj2) || [])[1];
    var newContent = Buffer.from('<< /Length 62 >>\nstream\nBT /' + fontName + ' 12 Tf 60 780 Td (Second page: rewritten by another tool) Tj ET\nendstream', 'latin1');
    var inc = FX.incremental(base.bytes, [{ num: base.meta.infoNum, body: '<< /Title (Plain note) /Producer (other tool) >>' }, { num: c2, body: newContent }]), a = await AU.scan(inc), ri = AU.item(a, 'revisions');
    check('AU3', 'counted', 'the audit counts the update: ' + ri.count + ' revision, ' + ri.detail.olderObjects + ' older objects (the Info and page 2\'s content), ' + ri.detail.olderBytes + ' bytes; the file ends with 2 %%EOF', ri.count === 1 && ri.detail.olderObjects === 2 && ri.detail.olderBytes > 100 && ri.detail.eofMarkers === 2, ri);
    check('AU3', 'poppler-blind', 'poppler (and ghostscript) read only the CURRENT version: the new title "Plain note" and the new page-2 text, never the old ones', /Title:\s+Plain note/.test(cp.spawnSync('pdfinfo', [tf(inc)], { encoding: 'utf8' }).stdout || '') && K.popplerText(tf(inc), 2).indexOf('rewritten by another tool') >= 0 && K.popplerText(tf(inc), 2).indexOf('Zorblat') < 0 && K.gsText(tf(inc), 2).indexOf('Zorblat') < 0, K.popplerText(tf(inc), 2));
    var t = K.rawFinds(inc, oldTitle), x = K.rawFinds(inc, oldText);
    check('AU3', 'raw-sees-old', 'the raw scan DOES find the old title (' + t.length + ' places) and the old page text (' + x.length + ' places): the old versions are still readable inside the file', t.length > 0 && x.some(function (w) { return /drawn text/.test(w); }), { t: t, x: x });
    var c = await RX.clean(inc, { drop: [] }); check('AU3', 'clean-ok', 'the clean copy is made', c.ok, c.refused); if (!c.ok) return;
    var ac = await AU.scan(c.bytes), t2 = K.rawFinds(c.bytes, oldTitle), x2 = K.rawFinds(c.bytes, oldText);
    check('AU3', 'gone', 'after the clean copy: 0 revisions, 1 %%EOF, the raw scan finds neither the old title nor the old page text (' + t2.length + ', ' + x2.length + '), and the current title and page 2 text still read back', AU.item(ac, 'revisions').count === 0 && AU.item(ac, 'revisions').detail.eofMarkers === 1 && t2.length === 0 && x2.length === 0 && /Title:\s+Plain note/.test(cp.spawnSync('pdfinfo', [tf(c.bytes)], { encoding: 'utf8' }).stdout || '') && K.popplerText(tf(c.bytes), 2).indexOf('rewritten by another tool') >= 0, { t2: t2, x2: x2, ac: AU.item(ac, 'revisions') });
  });
  // ── AU4: the real page ──
  await H.guard('AU4', async function () {
    var P = await K.launch(D); if (!P) return H.inconclusive('AU4', 'puppeteer is missing: the page was not driven');
    try {
      var pg = P.pg, logs = P.logs, inc = FX.incremental(base.bytes, [{ num: base.meta.infoNum, body: '<< /Title (Plain note) /Producer (other tool) >>' }]);
      await P.open(inc); var n = logs.length; await pg.click('#au-go'); await P.waitLog(/^§AUDIT-PANEL/, n, 20000);
      var rows = await pg.$$eval('#au-list li[data-kind]', function (es) { return es.map(function (e) { return { kind: e.dataset.kind, text: e.textContent, buttons: Array.prototype.map.call(e.querySelectorAll('button'), function (b) { return b.textContent; }) }; }); }), eng = counts(await AU.scan(inc));
      var shown = {}; rows.forEach(function (r) { var m = /: (\d+)/.exec(r.text); if (m && r.kind !== 'all') shown[r.kind] = Number(m[1]); });
      var want = {}; Object.keys(eng).forEach(function (k) { if (eng[k]) want[k] = eng[k]; });
      check('AU4', 'panel=engine', 'the panel lists exactly the kinds the engine found, with the same counts: ' + J(want), J(shown) === J(want) || (Object.keys(want).every(function (k) { return shown[k] === want[k]; }) && Object.keys(shown).length === Object.keys(want).length), { shown: shown, want: want });
      var text = await pg.$eval('#au-row', function (e) { return e.textContent; });
      check('AU4', 'facts-only', 'the panel\'s words state facts only: none of the verdict words (safe, unsafe, clean, leak, secure, risk, sensitive, ok, ...) appears in it', !VERDICT_WORDS.test(text) && /Looked at:/.test(text), { hit: (VERDICT_WORDS.exec(text) || [])[0], text: text.slice(0, 200) });
      check('AU4', 'buttons', 'every removable kind has a Remove button, forms and layers have none (listed only), "Remove all" exists', rows.filter(function (r) { return ['forms', 'layers'].indexOf(r.kind) >= 0; }).every(function (r) { return !r.buttons.length; }) && rows.filter(function (r) { return ['forms', 'layers', 'all'].indexOf(r.kind) < 0; }).every(function (r) { return r.buttons.length === 1 && r.buttons[0] === 'Remove'; }) && rows.some(function (r) { return r.kind === 'all'; }), rows.map(function (r) { return r.kind + ':' + r.buttons.join(); }));
      // Remove one kind (XMP) through the page, then the file as downloaded
      n = logs.length; await pg.click('#au-list li[data-kind="xmp"] button'); await P.waitLog(/^§AUDIT-REMOVE kind=xmp/, n, 40000); await P.waitLog(/^§AUDIT-PANEL/, n, 20000); await P.sleep(400);
      var rows2 = await pg.$$eval('#au-list li[data-kind]', function (es) { return es.map(function (e) { return e.dataset.kind; }); }), dl = await P.download(), a1 = counts(await AU.scan(dl.bytes));
      check('AU4', 'remove-xmp', 'Remove on "Metadata block (XMP)": its row is gone, the downloaded file\'s audit has xmp 0, pdfinfo -meta shows no XMP, and the other kinds are as before (info, embedded, links unchanged; revisions and unreferenced rewritten away)', rows2.indexOf('xmp') < 0 && a1.xmp === 0 && (cp.spawnSync('pdfinfo', ['-meta', tf(dl.bytes)], { encoding: 'utf8' }).stdout || '').indexOf('xmpmeta') < 0 && a1.info === eng.info && a1.links === eng.links && a1.bookmarks === eng.bookmarks && a1.revisions === 0 && a1.unreferenced === 0, { rows2: rows2, a1: a1 });
      // the page's own history: edit a line, look inside again, the history is listed, remove it
      await pg.evaluate(function () { window.scrollTo(0, 0); }); var sel = await P.targetSel(1, 'Prepared by the finance team'), ed = sel ? await P.typeOn(sel, 'Prepared by the audit team') : null;
      check('AU4', 'edit', 'an ordinary edit is made so the page has a history of its own', !!ed && /ok=true/.test(ed), ed);
      n = logs.length; await pg.click('#au-go'); await P.waitLog(/^§AUDIT-PANEL/, n, 20000); var emb = await pg.$eval('#au-list li[data-kind="embedded"]', function (e) { return e.textContent; }).catch(function () { return ''; });
      check('AU4', 'history-listed', 'the embedded files item lists this page\'s own history with its entries: "' + emb.slice(0, 160) + '"', /_door_history\.jsonl/.test(emb) && /this page's own history, \d+ entries/.test(emb), emb);
      n = logs.length; await pg.click('#au-list li[data-kind="embedded"] button'); await P.waitLog(/^§AUDIT-REMOVE kind=embedded/, n, 40000); await P.waitLog(/^§RDX-PAGE reopened=true/, n, 20000); await P.sleep(600);
      var st = await pg.evaluate(function () { var S = window.PdfPage.state; return { undo: S.undo.length, lines: S.lines, text: document.getElementById('au-row').textContent }; }), ops = st.lines.map(function (l) { return JSON.parse(l); }).reduce(function (o, e) { return o.concat(e.payload.ops); }, []);
      check('AU4', 'history-removed', 'Remove on the attached files removes the history too: undo steps 0, the history is a new chain of one cell saying "history removed at <time>", and none of the edited text is in it', st.undo === 0 && st.lines.length === 1 && ops.length === 1 && ops[0].sheet === '_door_redact' && /^history removed at \d{4}-/.test(ops[0].after.v) && st.lines.join('').indexOf('Prepared by') < 0 && !/zorblat_notes/.test(st.text.replace(/Found none of.*/, '')), { undo: st.undo, ops: ops, text: st.text.slice(0, 200) });
      var dl2 = await P.download(), det = K.pdfdetachAll(tf(dl2.bytes)).map(function (d) { return d.name; });
      check('AU4', 'download-after', 'the downloaded file carries no zorblat_notes.txt and no edited text in its history (only the new note chain)', det.indexOf('zorblat_notes.txt') < 0 && K.pdfdetachAll(tf(dl2.bytes)).every(function (d) { return d.bytes.toString('utf8').indexOf('Prepared by') < 0; }), det);
      n = logs.length; await pg.click('#au-go'); await P.waitLog(/^§AUDIT-PANEL/, n, 20000); n = logs.length; await pg.click('#au-all'); await P.waitLog(/^§AUDIT-REMOVE kind=all/, n, 40000); await P.waitLog(/^§AUDIT-PANEL/, n, 20000); await P.sleep(400);
      var left = await pg.$$eval('#au-list li[data-kind]', function (es) { return es.map(function (e) { return e.dataset.kind; }).filter(function (k) { return k !== 'all'; }); });
      check('AU4', 'remove-all', 'Remove all: what is still listed is only what cannot be removed here (forms, layers) and this page\'s own new history note (embedded) - ' + J(left), left.every(function (k) { return ['forms', 'layers', 'embedded'].indexOf(k) >= 0; }) && left.indexOf('forms') >= 0 && left.indexOf('layers') >= 0, left);
      check('AU4', 'no-page-errors', 'no page error during the whole flow', P.errs.length === 0, P.errs);
    } finally { await P.close(); }
  });
  H.say('§AUD-LOG shippedScans=' + CAP.filter(function (x) { return /^§AUDIT-SCAN ok=true/.test(x); }).length + ' cleanWrites=' + CAP.filter(function (x) { return /^§RDX-CLEAN ok=true/.test(x); }).length);
  return H.finish();
}
function sweep() {
  var names = Object.keys(MUTANTS), killed = 0;
  names.forEach(function (n) {
    var o = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { AUD_MUTANT: n, AUD_MUTANTS: '' }), encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 }), out = o.stdout || '', line = (out.split('\n').filter(function (l) { return new RegExp('^§AUD-' + MUTANTS[n].kills + ' verdict=').test(l); })[0]) || '', crashed = !/§AUD-VERDICT/.test(out) || /key=crash/.test(out.split('\n').filter(function (l) { return new RegExp('case=' + MUTANTS[n].kills + ' ').test(l); }).join('\n'));
    var st = /verdict=FAIL/.test(line) && !crashed ? 'KILLED' : crashed ? 'CRASHED' : 'SURVIVED'; if (st === 'KILLED') killed++; process.stdout.write('§AUD-MUTANT ' + n + ' kills=' + MUTANTS[n].kills + ' ' + st + ' (' + line.replace(/^§AUD-\S+ /, '') + ')\n');
  });
  process.stdout.write('§AUD-MUTANTS killed=' + killed + '/' + names.length + '\n');
}
main().then(function (code) { if (process.env.AUD_MUTANTS) sweep(); process.exit(code); }).catch(function (e) { process.stdout.write('§AUD-CRASH ' + (e && e.stack || e) + '\n'); process.exit(2); });
