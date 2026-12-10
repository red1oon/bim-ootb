// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — here_offers.js: WHAT'S HERE follow-up OFFERS (prompts/NLP_GUIDED_CATEGORIES.md "Item 4b" = spec (e); owner 2026-12-09: "offers, BIM: do you want to check the PSET family … ERP: Do you want to
//   see the order for this content (material in bin)? BOM breakdown if applicable? Or its trace? … in glass just the movement number and reads it out, so user can confirm easily").
//   Witness: viewer/tests/witness_here_offers.js (W-HERE-OFFERS) + viewer/tests/probe_here_offers.js (P-HERE-OFFERS). READ THEIR LOGS after every run.
// PURE: no DOM, no engine. An OFFER = { key, group?, ask, yes() -> { say, offers: [child offers], doc: { label, lines } | null, endGroup } }. The facade (find_talk.js) holds ONE queue of them under ONE app
//   term; "yes" says the answer and puts the children FIRST, "no" asks the next, "stop" ends. An offer is only BUILT when the data answers it (NL rule 4) — never a question with an empty answer.
//   The BIM side reads the two elements' real fields (no pset: the extracted DBs carry none, measured in spec (e)); a value the extractor marked as derived ("≈ …") is left out, never said as fact.
//   The ERP side reads the store through q(sql, params) -> [row objects, lower-case keys] (the seed / this device's store, never an ERP engine: PHONE MEMORY GUARD rule 1).
(function (root) {
  'use strict';
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DISC = { ARC: 'architecture', STR: 'structure', MEP: 'MEP' };   // presentation of the model's own codes (decoder.js maps the words back)
  function mk(msg) { return function (k, repl, d) { var t = msg ? msg(k, repl, d) : null; if (t) return t; t = d; Object.keys(repl || {}).forEach(function (n) { t = t.split('{' + n + '}').join(repl[n]); }); return t; }; }
  function stated(v) { v = v == null ? '' : String(v).trim(); return v && v.charAt(0) !== '≈' && v !== 'Unknown' && v !== '?' ? v : ''; }   // "≈" = derived by the extractor, "Unknown" = no value
  function nameWords(v) { return stated(v).replace(/:\d+$/, ''); }   // the model's own type name, minus the extractor's trailing element-id suffix (go_there.js _known does the same)
  function clsWord(c) { return String(c || '').replace(/^Ifc/, '').replace('StandardCase', '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase(); }
  function dateWords(v) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || '')); return m ? (+m[3]) + ' ' + MONTHS[+m[2] - 1] + ' ' + m[1] : ''; }
  function qtyWords(n) { n = Math.abs(+n || 0); return String(+n.toFixed(4)); }
  function clip(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; }

  // ── BIM: how two clashing elements are connected. a / b = { cls, name, disc, mat, storey, room } (the DB's own fields). Shared values first, then what each one is.
  function connect(a, b, msg) {
    var T = mk(msg), parts = [], same = {};
    function sh(k) { var x = stated(a[k]), y = stated(b[k]); return x && x === y ? x : ''; }
    if (sh('storey')) { same.storey = 1; parts.push(T('here_both_on', { v: sh('storey') }, 'Both are on {v}.')); }
    if (sh('room')) { same.room = 1; parts.push(T('here_both_in', { v: sh('room') }, 'Both are in {v}.')); }
    if (sh('disc')) { same.disc = 1; parts.push(T('here_both_disc', { v: DISC[sh('disc')] || sh('disc') }, 'Both are {v}.')); }
    if (sh('mat')) { same.mat = 1; parts.push(T('here_both_mat', { v: sh('mat') }, 'Both are {v}.')); }
    function one(e) { var w = [clsWord(e.cls)]; if (nameWords(e.name)) w.push(nameWords(e.name)); if (!same.disc && stated(e.disc)) w.push(DISC[stated(e.disc)] || stated(e.disc)); if (!same.mat && stated(e.mat)) w.push(stated(e.mat));
      if (!same.storey && stated(e.storey)) w.push(stated(e.storey)); if (!same.room && stated(e.room)) w.push(stated(e.room)); return w.filter(Boolean).join(', '); }
    parts.push(T('here_one_is', { v: one(a) }, 'One is a {v}.')); parts.push(T('here_other_is', { v: one(b) }, 'The other is a {v}.'));
    return parts.join(' ');
  }
  function connectOffer(a, b, msg) {
    if (!a || !b) return null; var T = mk(msg);
    return { key: 'connect', ask: T('here_offer_connect', null, 'Do you want to see how they are connected?'), yes: function () { return { say: connect(a, b, msg), offers: [] }; } };
  }

  // ── Issues (the Issue Log's own notes): one at a time, the next only after a yes
  function issueOffers(list, msg) {
    var T = mk(msg), L = (list || []).filter(function (it) { return it && (stated(it.notes) || stated(it.name)); });
    function at(k) { return { key: 'issue', ask: k === 0 ? (L.length === 1 ? T('here_offer_issue_1', null, 'Do you want to hear it?') : T('here_offer_issue_first', null, 'Do you want to hear the first one?')) : T('here_offer_issue_next', null, 'Do you want to hear the next one?'),
      yes: function () { var it = L[k], s = (stated(it.notes) ? clip(it.notes, 80) + '. ' : '') + (stated(it.name) ? T('here_issue_on', { v: stated(it.name) }, 'On {v}.') : ''); return { say: s.replace(/\.\.\s/g, '. ').trim(), offers: k + 1 < L.length ? [at(k + 1)] : [] }; } }; }
    return L.length ? [at(0)] : [];
  }

  // ── ERP at a bin. Every document read is a confirm by number: "<PrintName> <DocumentNo>, … Is that the one?" -> yes: the card + the glasses get the number ONLY.
  function docOffers(rows, group, msg, lineOf) {
    var T = mk(msg);
    return rows.map(function (r) { var label = r.printname + ' ' + r.documentno; return { key: 'doc', group: group, label: label, ask: lineOf(r) + ' ' + T('here_is_that_one', null, 'Is that the one?'),
      yes: function () { return { say: T('here_showing', { v: label }, 'Showing {v}.'), offers: [], doc: { label: label, lines: [lineOf(r)] }, endGroup: true }; } }; });
  }
  function glassesOf(doc) { return { doc: doc.label }; }   // the glasses show ONLY the document number (owner: "in glass just the movement number")
  function binOffers(q, loc, msg, mut) {
    var T = mk(msg), L = q('SELECT m_locator_id, value FROM m_locator WHERE m_locator_id = ?', [loc]);
    if (!L.length) return [];   // not a bin of this store: no bin offer (the data decides)
    var oh = q('SELECT s.m_product_id AS id, p.name AS name, SUM(s.qtyonhand) AS qty FROM m_storageonhand s JOIN m_product p ON p.m_product_id = s.m_product_id WHERE s.m_locator_id = ? GROUP BY s.m_product_id, p.name HAVING SUM(s.qtyonhand) <> 0 ORDER BY qty DESC, p.name', [loc]);
    var asOf = (q('SELECT MAX(movementdate) AS d FROM m_transaction', [])[0] || {}).d;
    function productOffers(i) {
      var p = oh[i], out = [];
      var ords = q('SELECT DISTINCT o.c_order_id, o.documentno, d.printname, o.dateordered, bp.name AS partner, (SELECT SUM(ol.qtyordered) FROM c_orderline ol WHERE ol.c_order_id = o.c_order_id AND ol.m_product_id = ?) AS qty FROM m_transaction t JOIN m_inoutline il ON il.m_inoutline_id = t.m_inoutline_id JOIN m_inout io ON io.m_inout_id = il.m_inout_id JOIN c_order o ON o.c_order_id = io.c_order_id JOIN c_doctype d ON d.c_doctype_id = o.c_doctype_id LEFT JOIN c_bpartner bp ON bp.c_bpartner_id = o.c_bpartner_id WHERE t.m_locator_id = ? AND t.m_product_id = ? AND t.movementtype = \'V+\' ORDER BY o.dateordered DESC, o.c_order_id DESC', [p.id, loc, p.id]);
      if (ords.length) out.push({ key: 'order', ask: T('here_offer_order', null, 'Do you want to see its order?'), yes: function () {
        return { say: '', offers: docOffers(ords, 'order:' + p.id, msg, function (r) { return [r.printname + ' ' + r.documentno, r.qty != null ? qtyWords(r.qty) + ' ' + p.name : '', r.partner || '', dateWords(r.dateordered)].filter(Boolean).join(', ') + '.'; }) }; } });
      var bom = mut === 'bomAlways' ? (q('SELECT pp_product_bom_id AS id FROM pp_product_bom WHERE isactive = \'Y\' ORDER BY pp_product_bom_id LIMIT 1', [])[0] || null)
        : (q('SELECT pp_product_bom_id AS id FROM pp_product_bom WHERE m_product_id = ? AND isactive = \'Y\' ORDER BY pp_product_bom_id LIMIT 1', [p.id])[0] || null);
      if (bom) out.push({ key: 'bom', ask: T('here_offer_bom', null, 'Do you want its BOM?'), yes: function () {
        var ls = q('SELECT p.name AS name, bl.qtybom AS qty FROM pp_product_bomline bl JOIN m_product p ON p.m_product_id = bl.m_product_id WHERE bl.pp_product_bom_id = ? AND bl.isactive = \'Y\' ORDER BY bl.line, bl.pp_product_bomline_id', [bom.id]);
        return { say: T('here_bom_parts', { n: ls.length }, '{n} parts.') + ' ' + ls.map(function (l) { return l.name + ' ' + qtyWords(l.qty); }).join(', ') + '.', offers: [] }; } });
      var tr = q('SELECT t.m_transaction_id AS id, t.movementtype AS mt, t.movementdate AS dt, t.movementqty AS qty, COALESCE(io.documentno, mv.documentno, iv.documentno) AS documentno, COALESCE(dio.printname, dmv.printname, div.printname) AS printname FROM m_transaction t '
        + 'LEFT JOIN m_inoutline il ON il.m_inoutline_id = t.m_inoutline_id LEFT JOIN m_inout io ON io.m_inout_id = il.m_inout_id LEFT JOIN c_doctype dio ON dio.c_doctype_id = io.c_doctype_id '
        + 'LEFT JOIN m_movementline ml ON ml.m_movementline_id = t.m_movementline_id LEFT JOIN m_movement mv ON mv.m_movement_id = ml.m_movement_id LEFT JOIN c_doctype dmv ON dmv.c_doctype_id = mv.c_doctype_id '
        + 'LEFT JOIN m_inventoryline vl ON vl.m_inventoryline_id = t.m_inventoryline_id LEFT JOIN m_inventory iv ON iv.m_inventory_id = vl.m_inventory_id LEFT JOIN c_doctype div ON div.c_doctype_id = iv.c_doctype_id '
        + 'WHERE t.m_locator_id = ? AND t.m_product_id = ? ORDER BY t.movementdate DESC, t.m_transaction_id DESC', [mut === 'traceOtherBin' ? -1 : loc, p.id]);
      if (mut === 'traceOtherBin') tr = q('SELECT t.m_transaction_id AS id, t.movementtype AS mt, t.movementdate AS dt, t.movementqty AS qty, \'?\' AS documentno, \'?\' AS printname FROM m_transaction t WHERE t.m_locator_id <> ? AND t.m_product_id = ? ORDER BY t.movementdate DESC', [loc, p.id]).concat(tr);
      tr = tr.filter(function (r) { return r.documentno != null && r.printname != null; });   // a transaction with no document behind it is not read as one (named edge: production / project issue rows)
      if (tr.length) out.push({ key: 'trace', ask: T('here_offer_trace', null, 'Do you want its trace?'), yes: function () {
        return { say: asOf ? T('here_as_of', { v: dateWords(asOf) }, 'As of {v}.') : '', offers: docOffers(tr, 'trace:' + p.id, msg, function (r) { return [r.printname + ' ' + r.documentno, qtyWords(r.qty) + ' ' + p.name + ' ' + (+r.qty < 0 ? T('here_out', null, 'out') : T('here_in', null, 'in')), dateWords(r.dt)].filter(Boolean).join(', ') + '.'; }) }; } });
      if (i + 1 < oh.length) out.push({ key: 'next-product', ask: T('here_offer_next_product', null, 'Do you want the next product?'), yes: function () { return { say: oh[i + 1].name + ', ' + qtyWords(oh[i + 1].qty) + '.', offers: productOffers(i + 1) }; } });
      return out;
    }
    return [{ key: 'bin', ask: T('here_offer_bin', null, 'Do you want to see what is in this bin?'), yes: function () {
      if (!oh.length) return { say: T('here_bin_empty', null, 'Nothing is on hand here.'), offers: [] };
      return { say: (oh.length === 1 ? T('here_bin_count_1', null, '1 product here.') : T('here_bin_count', { n: oh.length }, '{n} products here.')) + ' ' + oh[0].name + ', ' + qtyWords(oh[0].qty) + '.', offers: productOffers(0) }; } }];
  }

  // ── Item 5 (spec (h)) "Are you stopping to work here?": spot = { id, taskDisc: <the mission task's element discipline, here> | null, present: [{ disc, n }] most elements first }. The shell (ARC) is
  //   what the walk carries, so it is never offered. yes -> the task's discipline (the data decides), else the present disciplines one at a time (a yes ends that group). null = nothing to offer.
  var SHELL = 'ARC', DISC_WORDS = { ARC: 'architecture', STR: 'structure', MEP: 'services', ACMV: 'air-conditioning', PLB: 'plumbing', ELEC: 'electrical', FP: 'fire protection' };
  function discWord(d, T) { return T('disc_word_' + String(d).toLowerCase(), null, DISC_WORDS[d] || String(d)); }
  function stopWork(spot, msg, mut) {
    var T = mk(msg); if (!spot) return null;
    var present = (spot.present || []).filter(function (p) { return p && p.disc && p.disc !== SHELL && p.n > 0; });
    if (!spot.taskDisc && !present.length) return null;
    function shown(d, why) { return { say: T('here_showing_disc', { v: discWord(d, T) }, 'Showing the {v} here.'), show: { disc: d, why: why }, offers: [] }; }
    return { key: 'stop-work', ask: T('here_offer_stop_work', null, 'Are you stopping to work here?'), yes: function () {
      if (spot.taskDisc) return shown(mut === 'fixedServices' ? 'MEP' : spot.taskDisc, 'task');
      var g = 'stop:' + (spot.id || '');
      return { say: '', offers: present.map(function (p) { return { key: 'disc', group: g, ask: T('here_offer_disc', { v: discWord(p.disc, T) }, 'Do you want to see the {v} here?'), yes: function () { var r = shown(p.disc, 'offer'); r.endGroup = true; return r; } }; }) };
    } };
  }

  // ── Item 6 (CONSTRUCTION CHAIN C4 / C5). el = the scanned element { guid, cls, storey, name }; file = the loaded mission file (its materials = HQ's A.projectFigures lines). The figure is the mission's own:
  //   a material whose cls == el.cls, and only on a storey of the mission's own tasks (its scope). -> { m, text } | null. Nothing is computed here beyond planned - issued.
  function materialFigure(el, file, msg, mut) {
    if (!el || !el.cls || !file || !file.mission) return null; var T = mk(msg), mats = file.mission.materials || [], tasks = file.tasks || [];
    var inScope = mut === 'figureAnyStorey' || tasks.some(function (t) { return String(t.storey) === String(el.storey); }); if (!inScope) return null;
    var m = mats.filter(function (x) { return x && x.cls === el.cls && isFinite(+x.planned); })[0]; if (!m) return null;
    var u = String(m.uom || '').toLowerCase();
    return { m: m, text: T('here_figure', { n: clip(m.name, 50), p: qtyWords(m.planned), i: qtyWords(m.issued), u: u }, '{n}: {p} {u} planned, {i} issued.').replace(/\s+/g, ' ') };
  }
  // "Is a part missing here?" — only where materialFigure found a figure. yes -> the report (pick:false) + the pick offer ONLY when planned - issued > 0; its yes -> the same ref, pick:true.
  //   report(o) is the page's outbox hand-off; the offer only builds the payload (pure).
  function missingOffer(fig, el, file, msg, at) {
    if (!fig || !fig.m || !el || !el.guid) return null; var T = mk(msg), m = fig.m, open = +(+m.planned - +m.issued).toFixed(4), u = String(m.uom || '').toLowerCase(), ref = at || '';
    var base = { v: 1, kind: 'missing-part', mission: file.mission.id, ref: ref, guid: el.guid, element: stated(el.name) ? nameWords(el.name) : el.guid, project: file.mission.project, product: m.id, name: m.name, uom: m.uom || '',
      planned: +m.planned, issued: +m.issued, as_of: file.mission.figures_as_of || null };
    function rep(pick) { var r = {}; Object.keys(base).forEach(function (k) { r[k] = base[k]; }); r.pick = pick; return r; }
    return { key: 'missing', ask: T('here_offer_missing', null, 'Is a part missing here?'), yes: function () {
      var kids = open > 0 ? [{ key: 'missing-pick', ask: T('here_offer_missing_pick', { q: qtyWords(open), u: u, n: clip(m.name, 50) }, 'Do you want to request the missing part? {q} {u} of {n} not yet issued.').replace(/\s+/g, ' '),
        yes: function () { return { say: T('here_requested', null, 'Requested.'), offers: [], report: rep(true) }; } }] : [];
      return { say: T('here_noted', null, 'Noted for the office.'), offers: kids, report: rep(false) }; } };
  }

  var API = { materialFigure: materialFigure, missingOffer: missingOffer, stopWork: stopWork, SHELL: SHELL, connect: connect, connectOffer: connectOffer, issueOffers: issueOffers, binOffers: binOffers, glassesOf: glassesOf, dateWords: dateWords, stated: stated };
  if (root) root.HereOffers = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : null);
