// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// door_marks_panel.js - the "Mark for the ERP" panel of the PDF page (browser only). Loaded on FIRST USE (a page that never marks loads none of it): pdf/index.html fetches door_roles.js, door_marks.js,
//   ../erp/sheet_door.js and this file when the button is pressed, or when a file is opened that carries marks.
// Implementing bim-compiler prompts/SHEET_FRONT_DOOR.md §34.2 - Witness: W-PDF-MARKS (pdf/tests/witness_pdf_marks.js). All judgement is DoorMarks (pure); this file is the screen: press a role, then press the text on the page
//   (or its cell in the grid), and the role shows the printed value. The page never talks to the ERP: it hands back a file (the page's Download PDF / Download .xlsx carry the marks).
// §50 (SHEET_FRONT_DOOR.md): the marks may be pressed on ANY page (a page selector in the panel; a mark records its page) and a table may continue over later pages ("This page continues the table": the columns are found BY POSITION, DoorMarks.continueBlock).
// host = { reader(page): the reader's result of that page WITH text cells (SHEET_FRONT_DOOR §50.2b), go(page), layer(): the page's edit layer { page, R, fileWhy } | null, sheetOf(page), stat(text), record(text|null): Promise (marking is a recorded change), pageDiv(page), size(page): [w, h], marked(tpl|null) }
(function (root) {
  'use strict';
  var DM = root.DoorMarks, SD = root.SheetDoor, ROLES = root.DoorRoles, host = null, P = null, box = null, over = null, lastText = null, lastVerdict = null, styled = false;
  function log(s) { try { console.log(s); } catch (e) { /* no console */ } }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var CSS = 'main.marking{grid-template-columns:minmax(0,240px) minmax(0,1fr) 340px}main.sheet.marking{grid-template-columns:minmax(0,240px) minmax(0,1fr) minmax(0,1fr) 340px}#mk{overflow:auto;min-height:0;background:var(--panel);color:var(--ink);border-left:1px solid var(--line);padding:10px 12px;font-size:13px}#mk[hidden]{display:none}' +
    '#mk h3{margin:0 0 6px;font-size:14px;display:flex;justify-content:space-between;align-items:center}#mk h4{margin:10px 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--mute)}#mk p{margin:4px 0;color:var(--mute)}' +
    '#mk .mk-kind label{display:block;padding:2px 0}#mk ul{list-style:none;margin:0;padding:0}#mk li{display:flex;gap:6px;align-items:center;padding:2px 0}#mk li .mk-r{flex:0 0 112px;text-align:left;min-height:30px;padding:3px 8px}#mk li .mk-r[aria-pressed=true]{background:var(--accent);color:#fff;border-color:var(--accent)}' +
    '#mk li .mk-v{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#mk li .mk-v.none{color:var(--mute)}#mk li .mk-x{min-height:26px;padding:0 7px}#mk details{margin-top:8px}#mk summary{cursor:pointer;color:var(--mute)}' +
    '#mk .mk-date{display:flex;gap:6px;align-items:center;margin:4px 0}#mk .mk-date input{font:inherit;color:var(--ink);background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:4px 8px;min-height:30px;width:12ch}' +
    '#mk .mk-note{padding:6px 8px;border-radius:6px;border:1px solid var(--line);margin:6px 0}#mk #mk-verdict{padding:8px 10px;border-radius:6px;border:1px solid var(--line);margin-top:10px}#mk #mk-verdict.good{border-color:var(--good);color:var(--good)}#mk #mk-verdict.bad{border-color:var(--bad);color:var(--bad)}#mk #mk-verdict.warn{border-color:var(--warn);color:var(--warn)}' +
    '.mk-over{position:absolute;inset:0;z-index:3;pointer-events:none}.mk-over.pick{pointer-events:auto;cursor:crosshair;background:rgba(31,111,235,.05)}.mk-c{position:absolute;display:block;padding:0;margin:0;border:1px solid rgba(31,111,235,.55);background:rgba(31,111,235,.10);border-radius:2px;cursor:crosshair;min-height:0}.mk-c:hover,.mk-c:focus-visible{background:rgba(31,111,235,.35);outline:2px solid var(--accent)}' +
    '.mk-hit{position:absolute;pointer-events:none;outline:2px solid #c2410c;outline-offset:1px;border-radius:2px;background:rgba(194,65,12,.10)}.mk-hit .lbl{position:absolute;left:0;bottom:100%;font-size:10px;line-height:12px;white-space:nowrap;color:#fff;background:#c2410c;padding:0 3px;border-radius:2px}' +
    '@media (max-width:760px){main.marking,main.sheet.marking{display:flex;flex-direction:column}#mk{order:0;border-left:0;border-bottom:1px solid var(--line)}}';

  var STORE = function () { return P; };
  function rd(p) { var L = host.layer(); return host.reader ? host.reader(p) : (L && L.page === p ? L.R : null); }
  function base() { return DM.baseOf({ sheet: P.picks.sheet }); }
  function linesPage() { return P.picks.linesPage != null ? P.picks.linesPage : base(); }
  function textAt(a) { var q = DM.qual(a), R = rd(q.page || base()); return R && R.sheet[q.cell] ? R.sheet[q.cell].text : null; }
  function pageNow() { return P && P.page ? P.page : 1; }
  function fmtList(vals) { return vals.length ? vals.slice(0, 3).join(', ') + (vals.length > 3 ? ', ...' : '') : ''; }

  // ── the state the screen shows: picks (what is pressed so far) -> the engine's marks -> the verdict ──
  function fresh(R) {
    var picks = { kind: null, sheet: host.sheetOf(1), header: {}, cols: {}, dateFormat: '', from: null, to: null }, s = DM.suggest(SD, R), note = null;
    if (s) { picks.header.subtotal = s.subtotal; picks.cols.amount = s.amount; picks.from = s.from; picks.to = s.to; note = 'From the page\'s own arithmetic: columns ' + s.pair[0] + ' and ' + s.pair[1] + ' multiply to column ' + s.amount + ' on rows ' + s.from + ' to ' + s.to + ', and ' + s.subtotal + ' adds those rows up. So ' + s.subtotal + ' is filled in as the Subtotal and column ' + s.amount + ' as the Amount. Press the Quantity column, then the Price column (the page cannot tell which of ' + s.pair[0] + ' and ' + s.pair[1] + ' is which).'; }
    log('§PDFMARKS-SUGGEST proved=' + !!s + (s ? ' subtotal=' + s.subtotal + ' amount=' + s.amount + ' pair=' + s.pair.join('+') + ' rows=' + s.from + '-' + s.to : ''));
    return { picks: picks, note: note };
  }
  function current() { var L = host.layer(); return L && L.R ? L : null; }
  function judged() {
    var T = DM.template(P.picks, rd), J = DM.judge(SD, T.tpl, rd);
    if (T.problems.length) { J.problems = T.problems.concat(J.problems); J.ready = false; J.verdict = 'NOT-READY'; J.words = J.problems.concat(J.missing).join(' '); }
    return { tpl: T.tpl, J: J };
  }
  function empty(tpl) { return !tpl.fixed && !Object.keys(tpl.header).length && !Object.keys(tpl.lines.cols).length && !(tpl.formats && tpl.formats.date); }

  // ── the screen ──
  function ensureBox() {
    if (box) return box;
    if (!styled) { var st = el('style'); st.textContent = CSS; document.head.appendChild(st); styled = true; }
    box = el('section'); box.id = 'mk'; box.setAttribute('aria-label', 'Mark for the ERP'); document.getElementById('main').appendChild(box); wireBox(); return box;   // a column of the page's own layout, so it never covers the page it marks
  }
  function rowFor(d, where, L) {
    var li = el('li'), b = el('button', 'mk-r', d.label); b.type = 'button'; b.dataset.role = d.role; b.dataset.where = where; b.title = d.hint || ''; b.setAttribute('aria-pressed', P.active && P.active.role === d.role && P.active.where === where ? 'true' : 'false');
    var v = el('span', 'mk-v'), shown = '';
    if (where === 'header') { var a = P.picks.header[d.role]; if (a) { var q = DM.qual(a), tx = textAt(a); shown = (q.page ? q.cell + ' (page ' + q.page + ')' : a) + ': ' + (tx != null ? tx : '(nothing there now)'); } }
    else { var c = P.picks.cols[d.role]; if (c) { var vals = [], T = DM.template(P.picks, rd).tpl, RL = rd(linesPage()) || { sheet: {} }; for (var r = T.lines.from; T.lines.from > 0 && r <= T.lines.to; r++) if (RL.sheet[c + r]) vals.push(RL.sheet[c + r].text); shown = 'column ' + c + (linesPage() !== base() ? ' (page ' + linesPage() + ')' : '') + (vals.length ? ': ' + fmtList(vals) : ''); } }
    v.textContent = shown || 'not marked'; if (!shown) v.className = 'mk-v none'; v.dataset.value = shown; v.dataset.role = d.role;
    var x = el('button', 'mk-x', '×'); x.type = 'button'; x.title = 'Clear ' + d.label; x.setAttribute('aria-label', 'Clear ' + d.label); x.dataset.clear = d.role; x.dataset.where = where; x.hidden = !shown;
    li.appendChild(b); li.appendChild(v); li.appendChild(x); return li;
  }
  function render() {
    var L = current(), b = ensureBox(); b.innerHTML = ''; setOpen(true);
    var h = el('h3', '', 'Mark for the ERP'), cl = el('button', '', '\u2715 Close'); cl.type = 'button'; cl.id = 'mk-close'; cl.title = 'Close (Esc)'; cl.setAttribute('aria-label', 'Close'); h.appendChild(cl); b.appendChild(h);
    if (!L) { b.appendChild(el('p', '', 'Open a PDF first.')); return; }
    if (L.fileWhy) { b.appendChild(el('p', '', 'This page cannot carry marks: ' + L.fileWhy.message + '.')); return; }
    if (!Object.keys((rd(pageNow()) || { sheet: {} }).sheet).length && pageNow() === 1 && host.pageCount() === 1) { b.appendChild(el('p', '', 'The page found no text to mark.')); return; }
    b.appendChild(el('p', '', 'Say which text on the page is which. Press a name below, then press that text on the page (or its cell in the grid). Then Download PDF or Download .xlsx, and drag the file onto the ERP.'));
    if (host.pageCount && host.pageCount() > 1) {   // §50: the page the next press is made on
      var pr = el('div', 'mk-date'), pl = el('label', '', 'You are marking page'), ps = el('select'); ps.id = 'mk-page'; pl.htmlFor = 'mk-page'; ps.setAttribute('aria-label', 'The page you are marking');
      for (var pgn = 1; pgn <= host.pageCount(); pgn++) { var op = el('option', '', String(pgn)); op.value = String(pgn); if (pgn === pageNow()) op.selected = true; ps.appendChild(op); }
      pr.appendChild(pl); pr.appendChild(ps); pr.appendChild(el('span', 'mk-v none', 'of ' + host.pageCount())); b.appendChild(pr);
      if (!Object.keys((rd(pageNow()) || { sheet: {} }).sheet).length) b.appendChild(el('p', '', 'Page ' + pageNow() + ' has no text this page can read, so nothing can be marked on it.'));
    }
    if (P.note) { var n = el('div', 'mk-note', P.note); n.id = 'mk-note'; b.appendChild(n); }
    b.appendChild(el('h4', '', 'Document'));
    var kinds = el('div', 'mk-kind'); ROLES.kinds.forEach(function (k) { var lb = el('label'), i = el('input'); i.type = 'radio'; i.name = 'mk-kind'; i.value = k.key; i.checked = P.picks.kind === k.key; lb.appendChild(i); lb.appendChild(document.createTextNode(' ' + k.label)); kinds.appendChild(lb); }); b.appendChild(kinds);
    var inGroup = function (list, where, groups) { return list.filter(function (d) { return (d.where || where) === where && groups.indexOf(d.group) >= 0; }); };
    b.appendChild(el('h4', '', 'On the page'));
    var u1 = el('ul'); inGroup(ROLES.header.concat(ROLES.checks), 'header', ['main']).forEach(function (d) { u1.appendChild(rowFor(d, 'header', L)); }); b.appendChild(u1);
    var dr = el('div', 'mk-date'), dl = el('label', '', 'Date is written'), di = el('input'); di.id = 'mk-datefmt'; di.value = P.picks.dateFormat || ''; di.placeholder = 'dd/MM/yyyy'; di.setAttribute('aria-label', 'How the date is written, for example dd/MM/yyyy'); dl.htmlFor = 'mk-datefmt'; dr.appendChild(dl); dr.appendChild(di);
    var dsay = el('span', 'mk-v none'); dsay.id = 'mk-dateread'; dr.appendChild(dsay); b.appendChild(dr); dateRead(dsay, di.value);
    b.appendChild(el('h4', '', 'The lines (press any cell of the column)'));
    var u2 = el('ul'); inGroup(ROLES.lines.concat(ROLES.checks), 'lines', ['main']).forEach(function (d) { u2.appendChild(rowFor(d, 'lines', L)); }); b.appendChild(u2);
    var T = DM.template(P.picks, rd).tpl; if (T.lines.from > 0) b.appendChild(el('p', '', 'Lines: ' + (linesPage() !== base() || (T.lines.more || []).length ? 'page ' + linesPage() + ', ' : '') + 'rows ' + T.lines.from + ' to ' + T.lines.to + '.'));
    (T.lines.more || []).forEach(function (m) { var pm = el('p', 'mk-more', 'The table continues on page ' + m.page + ': rows ' + m.from + ' to ' + m.to + '.'), xb = el('button', 'mk-x', '×'); xb.type = 'button'; xb.title = 'Remove the continuation on page ' + m.page; xb.setAttribute('aria-label', 'Remove the continuation on page ' + m.page); xb.dataset.dropmore = String(m.page); pm.appendChild(document.createTextNode(' ')); pm.appendChild(xb); b.appendChild(pm); });
    if (host.pageCount && host.pageCount() > 1 && T.lines.from > 0 && pageNow() !== linesPage()) { var cb = el('button', '', 'This page continues the table'); cb.type = 'button'; cb.id = 'mk-continue'; cb.title = 'Find the same columns on this page by where they sit, and add its rows to the lines'; b.appendChild(cb); }
    var dt = el('details'), sm = el('summary', '', 'More: the currency, a new partner, a charge'), u3 = el('ul'); dt.appendChild(sm);
    inGroup(ROLES.header, 'header', ['more', 'newpartner']).forEach(function (d) { u3.appendChild(rowFor(d, 'header', L)); }); inGroup(ROLES.lines, 'lines', ['more']).forEach(function (d) { u3.appendChild(rowFor(d, 'lines', L)); }); dt.appendChild(u3);
    if (['currency', 'countrycode', 'partnername', 'address1', 'address2', 'city', 'postal', 'regionname', 'contactname', 'email', 'phone'].some(function (r) { return P.picks.header[r]; }) || P.picks.cols.charge) dt.open = true; b.appendChild(dt);
    var vd = el('div', '', ''); vd.id = 'mk-verdict'; b.appendChild(vd); verdictInto(vd);
  }
  function dateRead(span, fmt) {
    var a = P.picks.header.date, kt = a ? textAt(a) : null;
    if (!a) { span.textContent = 'press the Date first'; return; }
    if (!fmt) { span.textContent = 'type how "' + (kt || '') + '" is written'; return; }
    var r = SD.isoDay(kt || '', fmt); span.textContent = r.ok ? 'reads as ' + r.iso : r.why; span.className = 'mk-v' + (r.ok ? '' : ' none'); span.dataset.iso = r.ok ? r.iso : '';
  }
  function verdictInto(vd) {
    var j = judged(), J = j.J; vd = vd || document.getElementById('mk-verdict'); if (!vd) return j;
    vd.textContent = empty(j.tpl) ? 'Nothing is marked yet.' : (J.ready ? J.words : (J.problems.length ? 'Not ready: ' : 'Not ready yet: ') + J.words); vd.className = empty(j.tpl) ? '' : J.ready ? 'good' : J.problems.length ? 'bad' : 'warn'; vd.dataset.verdict = J.verdict;
    return j;
  }
  // ── the page's own layer: every text the reader found, pressable while a role is chosen; what is marked is outlined ──
  function mountOver() {
    if (over) { over.remove(); over = null; }
    var L = current(); if (!L || L.fileWhy || !box || box.hidden) return;
    var pg = pageNow(), R = rd(pg), div = host.pageDiv(pg), size = host.size(pg); if (!R || !div || !size) return;
    over = el('div', 'mk-over' + (P.active ? ' pick' : '')); over.dataset.page = pg; var W = size[0], H = size[1];
    var put = function (e, bx) { e.style.left = (bx[0] / W * 100) + '%'; e.style.top = (bx[1] / H * 100) + '%'; e.style.width = (Math.max(0.5, bx[2] - bx[0]) / W * 100) + '%'; e.style.height = (Math.max(0.5, bx[3] - bx[1]) / H * 100) + '%'; };
    var T = DM.template(P.picks, rd).tpl, hit = function (page, cell, text) { if (page !== pg) return; var m = R.map[cell]; if (!m) return; var e = el('div', 'mk-hit'); e.dataset.cell = cell; put(e, m.box); e.appendChild(el('span', 'lbl', text)); over.appendChild(e); };
    Object.keys(T.header).forEach(function (r) { var q = DM.qual(T.header[r]); hit(q.page || base(), q.cell, DM.label('header', r)); });
    var blocks = [{ page: linesPage(), from: T.lines.from, cols: T.lines.cols }].concat((T.lines.more || []).map(function (m) { return { page: m.page, from: m.from, cols: m.cols }; }));
    blocks.forEach(function (bk) { Object.keys(bk.cols || {}).forEach(function (r) { if (bk.from > 0) hit(bk.page, bk.cols[r] + bk.from, DM.label('lines', r)); }); });   // a column is outlined at its first line, on each page it continues on
    if (P.active) Object.keys(R.sheet).forEach(function (a) { var m = R.map[a]; if (!m || m.page !== pg) return; var c = el('button', 'mk-c'); c.type = 'button'; c.dataset.a = a; c.setAttribute('aria-label', 'Mark ' + R.sheet[a].text + ' as ' + DM.label(P.active.where, P.active.role)); put(c, m.box); over.appendChild(c); });
    div.appendChild(over);
  }
  // ── pressing ──
  function press(a, gridPage) {
    var L = current(), act = P.active, pg = gridPage || pageNow(), R = rd(pg); if (!L || !act || !R || !R.sheet[a]) return;
    var role = act.role, where = act.where, c = DM.split(a);
    if (where === 'header') P.picks.header[role] = DM.qualify(pg, a, base());
    else {
      var hasCols = Object.keys(P.picks.cols).length > 0;
      if (hasCols && pg !== linesPage()) { if (host.said) host.said('The lines are marked on page ' + linesPage() + '. To add this page\'s rows, press "This page continues the table".'); log('§PDFMARKS-REFUSED-COLUMN role=' + role + ' page=' + pg + ' linesPage=' + linesPage()); P.active = null; render(); mountOver(); return; }
      if (!hasCols) { if (pg !== base()) P.picks.linesPage = pg; else delete P.picks.linesPage; P.picks.more = []; }
      P.picks.cols[role] = c.col;
    }
    P.active = null; log('§PDFMARKS-SET role=' + role + ' where=' + where + ' cell=' + a + ' page=' + pg + ' value="' + R.sheet[a].text + '"'); changed('press');
  }
  // §50: this page carries on the table - its columns found by position (the reader letters each page by itself), its rows laid after the earlier ones
  function continueHere() {
    var pg = pageNow(), T = DM.template(P.picks, rd), first = linesPage(), R1 = rd(first), R2 = rd(pg); if (!R1 || !R2 || pg === first) return;
    var cb = DM.continueBlock(T.tpl, R1, pg, R2);
    if (!cb.ok) { log('§PDFMARKS-CONTINUE page=' + pg + ' ok=false problems=' + JSON.stringify(cb.problems)); if (host.said) host.said(cb.problems.join(' ')); P.note = cb.problems.join(' '); render(); mountOver(); return; }
    P.picks.more = (P.picks.more || []).filter(function (m) { return m.page !== pg; }).concat([cb.block]).sort(function (x, y) { return x.page - y.page; }); P.note = null;
    log('§PDFMARKS-CONTINUE page=' + pg + ' ok=true rows=' + cb.block.from + '-' + cb.block.to + ' cols=' + JSON.stringify(cb.block.cols)); changed('continue');
  }
  function clear(where, role) {
    if (where === 'header') delete P.picks.header[role]; else { delete P.picks.cols[role]; if (!['qty', 'price', 'amount'].some(function (r) { return P.picks.cols[r]; })) { P.picks.from = P.picks.to = null; P.picks.more = []; delete P.picks.linesPage; } }
    log('§PDFMARKS-CLEAR role=' + role + ' where=' + where); changed('clear');
  }
  function changed(why) {
    var j = judged(), text = empty(j.tpl) ? null : DM.text(j.tpl); render(); mountOver();
    log('§PDFMARKS-VERDICT why=' + why + ' ready=' + j.J.ready + ' verdict=' + j.J.verdict + ' missing=' + j.J.missing.length + ' problems=' + j.J.problems.length + ' words="' + (j.J.ready ? j.J.words : j.J.problems.concat(j.J.missing).join(' ')) + '"');
    lastVerdict = j.J.verdict;
    if (text !== lastText) { lastText = text; host.marked(text ? j.tpl : null); host.record(text).then(function () { log('§PDFMARKS-RECORDED marks=' + (text ? 'set' : 'cleared') + ' bytes=' + (text ? text.length : 0)); }); }
    if (host.said) host.said(j.J.ready ? 'Marked: ' + j.J.words : (empty(j.tpl) ? 'The marks were cleared.' : 'Marked, but not ready: ' + j.J.words));
  }
  function wireBox() {   // per panel: a new file gets a new panel (reset removes it), and the new one must answer too
    box.addEventListener('click', function (e) {
      var t = e.target; if (t.id === 'mk-close') { close(); return; }
      if (t.dataset && t.dataset.clear) { clear(t.dataset.where, t.dataset.clear); return; }
      if (t.id === 'mk-continue') { continueHere(); return; }
      if (t.dataset && t.dataset.dropmore) { P.picks.more = (P.picks.more || []).filter(function (m) { return String(m.page) !== t.dataset.dropmore; }); log('§PDFMARKS-CONTINUE-DROP page=' + t.dataset.dropmore); changed('drop-continue'); return; }
      if (t.classList && t.classList.contains('mk-r')) { var same = P.active && P.active.role === t.dataset.role && P.active.where === t.dataset.where; P.active = same ? null : { where: t.dataset.where, role: t.dataset.role }; render(); mountOver(); var again = box.querySelector('.mk-r[data-role="' + t.dataset.role + '"][data-where="' + t.dataset.where + '"]'); if (again) again.focus(); log('§PDFMARKS-ACTIVE role=' + (P.active ? P.active.role : 'none')); }
    });
    box.addEventListener('change', function (e) {
      var t = e.target;
      if (t.id === 'mk-page') { P.page = Number(t.value); P.active = null; log('§PDFMARKS-PAGE page=' + P.page); render(); mountOver(); if (host.go) host.go(P.page); }
      else if (t.name === 'mk-kind') { P.picks.kind = t.value; log('§PDFMARKS-KIND kind=' + t.value); changed('kind'); }
      else if (t.id === 'mk-datefmt') { P.picks.dateFormat = t.value.trim(); log('§PDFMARKS-DATEFORMAT format="' + P.picks.dateFormat + '"'); changed('date-format'); }
    });
    box.addEventListener('input', function (e) { if (e.target.id === 'mk-datefmt') dateRead(document.getElementById('mk-dateread'), e.target.value.trim()); });
  }
  function wireDoc() {   // once per page
    document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if (P && P.active) { P.active = null; render(); mountOver(); return; } var t = e.target; if (box && !box.hidden && !(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable))) { e.preventDefault(); close(); } });   // SHEET_FRONT_DOOR 46: Escape closes the panel (a pressed role is cancelled first)
    // the grid: a press on a cell while a role is chosen marks it (capture phase: the grid's own click/edit never sees it)
    document.addEventListener('click', function (e) { var td = e.target && e.target.closest ? e.target.closest('#grid td[data-a]') : null; if (td && P && P.active) { e.stopPropagation(); e.preventDefault(); press(td.dataset.a, host.gridPage ? host.gridPage() : null); } }, true);
    document.addEventListener('click', function (e) { var c = e.target && e.target.closest ? e.target.closest('.mk-c') : null; if (c && P && P.active) { e.stopPropagation(); press(c.dataset.a); } });
  }
  var wired = false;
  // show({ marks: tpl|null }): open the panel; with the file's own marks when it carries them, else fresh with what the page's arithmetic proved
  function show(o) {
    var L = current(); o = o || {};
    if (!P || o.reset) { var R1 = rd(1), f = L && !L.fileWhy && R1 && Object.keys(R1.sheet).length ? (o.marks ? { picks: DM.picksOf(o.marks), note: null } : fresh(R1)) : { picks: { kind: null, sheet: 'Report', header: {}, cols: {}, dateFormat: '', from: null, to: null }, note: null }; P = { picks: f.picks, note: f.note, active: null, page: 1 }; lastText = o.marks ? DM.text(o.marks) : null; }
    ensureBox(); if (!wired) { wired = true; wireDoc(); }
    render(); mountOver();
    var j = L && !L.fileWhy && rd(1) && Object.keys(rd(1).sheet).length ? judged() : null; if (j) lastVerdict = j.J.verdict;
    log('§PDFMARKS-SHOW from=' + (o.marks ? 'file' : 'button') + ' ready=' + (j ? j.J.ready : 'n/a') + ' verdict=' + (j ? j.J.verdict : 'n/a') + (j ? ' words="' + (j.J.ready ? j.J.words : j.J.problems.concat(j.J.missing).join(' ')) + '"' : ''));
  }
  function setOpen(on) { var m = document.getElementById('main'), was = m.classList.contains('marking'); if (box) box.hidden = !on; m.classList.toggle('marking', on); if (was !== on) window.dispatchEvent(new Event('resize')); }   // the pages are laid out again for the width that is left
  function close() { var was = box && !box.hidden; if (box) setOpen(false); if (was) { var mb = document.getElementById('b-mark'); if (mb) mb.focus(); } if (over) { over.remove(); over = null; } if (P) P.active = null; log('§PDFMARKS-CLOSE'); }
  function reset() { P = null; lastText = null; lastVerdict = null; if (box) { setOpen(false); box.remove(); box = null; } if (over) { over.remove(); over = null; } }
  // the page changed under the marks (an edit, undo, redo, a new layout): the same marks are judged again on the new page and the change is said
  function refresh(why) {
    if (!P || !box || box.hidden || !current() || current().fileWhy) { if (over) mountOver(); return; }
    var before = lastVerdict, j = judged(); render(); mountOver();
    if (before && j.J.verdict !== before) { log('§PDFMARKS-REJUDGE why=' + why + ' from=' + before + ' to=' + j.J.verdict + ' words="' + (j.J.ready ? j.J.words : j.J.problems.concat(j.J.missing).join(' ')) + '"'); if (host.said) host.said('The page changed, so the marks were checked again: ' + (j.J.ready ? j.J.words : 'not ready: ' + j.J.words)); }
    else log('§PDFMARKS-REJUDGE why=' + why + ' from=' + before + ' to=' + j.J.verdict + ' same=true');
    lastVerdict = j.J.verdict;
  }
  function init(h) { host = h; }
  function verdictNow() { if (!P || !current() || current().fileWhy) return null; var j = judged(); return { ready: j.J.ready, verdict: j.J.verdict, words: j.J.ready ? j.J.words : j.J.problems.concat(j.J.missing).join(' ') }; }
  root.DoorMarksPanel = { init: init, show: show, close: close, reset: reset, refresh: refresh, verdict: verdictNow, active: function () { return P && P.active; }, state: STORE };
})(typeof self !== 'undefined' ? self : this);
