// proj_order_ui.js — §S9 Modeller half: read + open the ERP Project Order of the SELECTED parts (bim-compiler prompts/TM_4D5D_VARIANCE_LANE.md §S9).
// ⚠ DO NOT REMOVE. The Modeller carries NO fold logic, NO rates, NO ERP schema. On the FIRST click of the "ERP" button it lazily <script>-loads the
// Viewer-side owners read-only (proj_fold.js, vo_fold.js, proj_control.js, proj_order_state.js — plus everything edit_delta_ui.js already loads) and calls
// ProjOrderState (the ONE owner, also used by the Viewer's › ERP path). Nothing loads at Open, nothing loads on selection: the 27 MB ERP seed is only
// fetched when the user asks (button click) and only if the OPFS project-orders store the Viewer/ERP already share is absent.
// red1's flow: no Project Order -> Generate. Has one and the part is EDITED -> a VARIANT item of that same order: A) Delete & re-issue (only while NOT
// committed) or B) Variation Order (required once committed). "Committed" is read from records (ProjOrderState.readState).
(function () {
  'use strict';
  var SRC = ['../viewer/proj_fold.js?v=56b2a34e', '../viewer/vo_fold.js?v=a7f1ee6d', '../viewer/proj_control.js?v=a548cdb2', '../viewer/proj_order_state.js?v=73eb6473', '../viewer/vo_seal.js?v=d99a5d40', '../viewer/change_ledger.js?v=84c11a77'];
  var _loaded = null, _store = null, _busy = false, _sel = [];

  function _load(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('load ' + src)); }; document.body.appendChild(s); }); }
  function _ensure() {
    if (!_loaded) {
      _loaded = (window.EditDeltaUI && window.EditDeltaUI.ensure ? window.EditDeltaUI.ensure() : Promise.resolve(false)).then(function (ok) {
        if (!ok) throw new Error('edit_delta owners not available');
        return SRC.reduce(function (p, s) { return p.then(function () { return _load(s); }); }, Promise.resolve());
      }).then(function () { console.log('§S9-LAZY modeller loaded ERP owners'); return true; }).catch(function (e) { console.warn('§S9-LAZY LOAD_FAIL ' + e.message); _loaded = null; return false; });
    }
    return _loaded;
  }
  function _env() {
    var e = window.EditDelta.envFromGlobals();
    e.EditDelta = window.EditDelta; e.ProjFold = window.ProjFold; e.VoFold = window.VoFold; e.ProjControl = window.ProjControl; e.RATES_DEFAULT = window.RATES_DEFAULT;
    return e;
  }
  function _now() { return new Date().toISOString().replace('T', ' ').slice(0, 19); }
  function _cur() { return window.__S8_LOCALE_CUR || 'RM'; }
  async function _building() { return window.ProjOrderState.projectKey(window.__dwName, await _bdb()); }   // the ERP Project Value: measured Viewer label, else the model's own IFC name, else its loaded name (generic for any user IFC)
  async function _fb() { var db = await _bdb(); return function (g) { return window.EditDeltaUI.opRecord(g, db); }; }

  // the selection -> {guids, edits(by guid), edited}
  function _selection() {
    var O = window.Bonsai && window.Bonsai.oplog, ids = Array.from((window.Bonsai && window.Bonsai._selSet) || []);
    var g = window.__arcGuidByFid || {}, ED = window.EditDelta, guids = [], fidOf = {};
    ids.forEach(function (f) { if (g[f]) { guids.push(g[f]); fidOf[g[f]] = f; } });
    var net = (ED && O && O.db) ? ED.netEdits(O._geomOps().slice(0, O.cursor)) : new Map();
    var edits = {}, edited = false;
    guids.forEach(function (gu) { var n = net.get(fidOf[gu]); if (n && (n.fx !== 1 || n.fy !== 1 || n.fz !== 1)) { edits[gu] = n; edited = true; } });
    return { guids: guids, edits: edits, edited: edited };
  }

  async function _db() {
    if (_store) return _store;
    var SQL = window.SQL || await window.initSqlJs({ locateFile: function (f) { return new URL((f === 'sql-wasm.wasm' ? '../common/lib/' : 'lib/') + f, location.href).href; } });
    _store = await window.ProjOrderState.openStore(SQL, function () { return fetch('../erp/ad_seed.db').then(function (r) { if (!r.ok) throw new Error('seed HTTP ' + r.status); return r.arrayBuffer(); }); });
    return _store;
  }

  var PANEL_CSS = 'position:fixed;z-index:9998;left:14px;bottom:172px;display:none;width:min(560px,92vw);background:rgba(10,10,30,0.94);color:#dfe6f2;font:12px/1.4 system-ui,sans-serif;padding:8px 10px;border-radius:6px;border:1px solid rgba(79,195,247,0.45)';
  var BTN_CSS = 'position:fixed;z-index:9998;left:14px;bottom:84px;display:none;background:rgba(10,10,30,0.9);color:#4fc3f7;font:12px system-ui,sans-serif;padding:4px 10px;border-radius:5px;border:1px solid rgba(79,195,247,0.45);cursor:pointer';
  function _el(id, tag, css) { var e = document.getElementById(id); if (!e) { e = document.createElement(tag || 'div'); e.id = id; e.style.cssText = css; document.body.appendChild(e); } return e; }

  function _btn(id, label, title, onclick, disabled) {
    var b = document.createElement('button'); b.id = id; b.textContent = label; b.title = title || ''; b.disabled = !!disabled;
    b.style.cssText = 'margin:4px 6px 0 0;padding:3px 9px;border-radius:4px;border:1px solid rgba(79,195,247,0.5);background:' + (disabled ? '#222' : '#12384f') + ';color:' + (disabled ? '#777' : '#e8f6ff') + ';cursor:' + (disabled ? 'not-allowed' : 'pointer');
    if (!disabled) b.onclick = onclick; return b;
  }
  function _money(s) { var n = Number(s); return isNaN(n) ? String(s) : n.toLocaleString(undefined, { maximumFractionDigits: 2 }); }

  // ═══ §S11 SEALED VARIATION ORDER (bim-compiler prompts/TM_4D5D_VARIANCE_LANE.md §S11) ═════════════════════════════════════════════════════════
  // A VO sent from here gets a short SEAL suffix on its Description (VoSeal.compose over the active edit ops' op_hash + amount + pack); every render re-checks it (VoSeal.verify).
  // Tamper-EVIDENT only: the op-log's edge signer is the demo key. The word is "sealed", never "certified" (certify = the ERP DocAction, S9 Q2).
  var EDIT_OPS = "('GEOM_MOVE','GEOM_SCALE','GEOM_ROTATE','GEOM_GRID_MOVE')";
  async function _sha(s) { var b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return Array.from(new Uint8Array(b)).map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function _editOpRows() {   // EVERY edit op row, id order, undone ones included (they stay in kernel_ops)
    var O = window.Bonsai && window.Bonsai.oplog; if (!O || !O.db) return [];
    var r = O.db.exec("SELECT id, op_hash, undone FROM kernel_ops WHERE op_type IN " + EDIT_OPS + " ORDER BY id");
    return r.length ? r[0].values.map(function (v) { return { id: v[0], hash: v[1], undone: !!v[2] }; }) : [];
  }
  function _pack() { return window.RATE_TEMPLATE_NAME || ''; }
  async function _sealVO(db, orderId, docNo, building) {
    var row = db.exec('SELECT GrandTotal, Description FROM C_Order WHERE C_Order_ID=?', [orderId]); if (!row.length) return null;
    if (window.VoSeal.parse(row[0].values[0][1])) return null;                  // an idempotent re-send of the same delta keeps its first seal
    var C = await window.VoSeal.compose(_sha, { building: building, pack: _pack(), grandTotal: row[0].values[0][0], ops: _editOpRows() });
    if (!C) return null;
    db.run('UPDATE C_Order SET Description = Description || ? WHERE C_Order_ID = ?', [C.suffix, orderId]);
    console.log('§S11-SEAL issued doc=' + docNo + ' seal=' + C.seal.slice(0, 16) + ' tip=' + C.tip.slice(0, 8) + ' n=' + C.n);
    return C;
  }
  async function _verifyAll(vos, building) {
    var ops = _editOpRows(), out = {};
    for (var i = 0; i < vos.length; i++) {
      var v = vos[i], r = await window.VoSeal.verify(_sha, v.desc, { building: building, pack: _pack(), grandTotal: v.total, ops: ops });
      out[v.docNo] = r; console.log('§S11-VERIFY doc=' + v.docNo + ' outcome=' + r.outcome);
    }
    return out;
  }

  async function render(msg) {
    var panel = _el('s9-panel', 'div', PANEL_CSS), sel = _selection();
    if (!sel.guids.length) { panel.style.display = 'none'; return; }
    panel.style.display = 'block';
    if (!(await _ensure())) { panel.textContent = 'ERP owners could not be loaded.'; return; }
    // a model made here (2D drawings converted, or drawn) has no opened building database to price from: say so and name the route that works, instead of an empty panel (CAPEX_DASHBOARD.md §5.80)
    if (!(await _bdb())) { panel.innerHTML = '<div id="s9-nodb">This model was made in the Modeller, so there is no opened building database to price it from.<br>To send it to the ERP: <b>Export ▸ Viewer database (.db)</b>, open that file in the Viewer, select parts in the Find panel and press <b>› ERP</b>.</div>'; console.log('§S9-NO-BUILDING-DB parts=' + sel.guids.length + ' (no open building database: the Viewer route is named)'); return; }
    var PS = window.ProjOrderState, env = _env(), st = await _db(), db = st.db, building = await _building(), fb = await _fb();
    var priced = PS.pricedRowsFor(await _bdb(), sel.guids, env, sel.edits, fb);
    var classes = priced.rows.map(function (r) { return r.cls; });
    var state = PS.readState(db, building, classes, env), dec = PS.decide(state, sel.edited);
    var sumCost = priced.rows.reduce(function (s, r) { return s + r.cost; }, 0);
    // scope note, from records: does the Project Order hold MORE for these classes than the selected (unedited) parts price at? Then A re-issues from the selection only.
    var base = PS.pricedRowsFor(await _bdb(), sel.guids, env, null, fb), baseCost = base.rows.reduce(function (s, r) { return s + r.cost; }, 0);
    var poForClasses = state.generated ? state.lines.filter(function (l) { return classes.indexOf(l.cls) >= 0; }).reduce(function (s, l) { return s + Number(l.amt); }, 0) : 0;
    var scopeNote = state.generated && state.inPO.length && poForClasses !== baseCost ? (poForClasses > baseCost ? 'more' : 'less') : null;
    console.log('§S9-STATE building=' + building + ' parts=' + sel.guids.length + ' edited=' + sel.edited + ' generated=' + state.generated + (state.generated ? ' project=' + state.projectId + ' plannedAmt=' + state.plannedAmt + ' committed=' + state.committed.is + ' vos=' + state.vos.length : '') +
      ' kind=' + dec.kind + ' actions=' + dec.actions.join('|') + ' partsCost=' + sumCost + ' scopeNote=' + (scopeNote || 'none') + ' store=' + st.src);
    var html = '<div style="color:#4fc3f7;font-weight:bold">ERP · Project Order for ' + sel.guids.length + ' selected part' + (sel.guids.length > 1 ? 's' : '') + '</div>';
    if (!state.generated || !state.inPO.length) html += '<div id="s9-state">Not generated yet. These parts price at <b>' + _cur() + ' ' + _money(sumCost) + '</b> (' + priced.rows.length + ' line' + (priced.rows.length > 1 ? 's' : '') + ').</div>';
    else {
      html += '<div id="s9-state">Project Order <b>' + state.value + '</b> (#' + state.projectId + ') · planned <b>' + _cur() + ' ' + _money(state.plannedAmt) + '</b> · ' + state.lines.length + ' line(s) · ' +
        (state.committed.is ? 'committed to a vendor (' + state.committed.why.join('; ') + ')' : 'not committed') + (state.vos.length ? ' · ' + state.vos.length + ' Variation Order(s)' : '') + '</div>';
      if (state.contract) html += '<div style="opacity:.75">Contract: original ' + _money(state.contract.original) + ' + approved VOs ' + _money(state.contract.approvedVOs) + ' = revised ' + _money(state.contract.revised) + '</div>';
      if (scopeNote) html += '<div id="s9-scope" style="color:#ffcf8b">Note: the Project Order holds ' + scopeNote + ' for these classes (' + _money(poForClasses) + ') than the selected parts price at (' + _money(baseCost) + ') - A re-issues from the selected parts only.</div>';
      var seals = state.vos.length ? await _verifyAll(state.vos, building) : {};
      if (state.vos.length) html += '<div id="s9-vos" style="opacity:.85">Variation Orders (status read from the ERP record): ' + state.vos.map(function (v) { return v.docNo + ' · ' + PS.voStatusLabel(v.status) + ' · ' + _money(v.total) + ' · <span class="s11-seal" data-outcome="' + seals[v.docNo].outcome + '">' + seals[v.docNo].text + '</span>'; }).join(' | ') + '</div>';
      if (dec.kind === 'variant') html += '<div style="color:#ffd166" id="s9-variant">These parts are edited: a variant item of this Project Order. Choose A or B.</div>';
    }
    if (msg) html += '<div id="s9-msg" style="color:#8be28b">' + msg + '</div>';
    panel.innerHTML = html;
    var row = document.createElement('div'); panel.appendChild(row);
    if (dec.actions.indexOf('generate') >= 0) row.appendChild(_btn('s9-generate', 'Generate Project Order', 'Fold these parts into a new C_Project (the same engine as the Viewer › ERP button)', function () { act('generate'); }));
    if (dec.kind === 'variant') {
      row.appendChild(_btn('s9-a', 'A · Delete & re-issue (from the selection)', dec.refuseDeleteReissue ? 'Not allowed: ' + dec.refuseDeleteReissue : 'Delete this Project Order and issue a fresh one from the edited parts (work has not started)', function () { act('deleteReissue'); }, !!dec.refuseDeleteReissue));
      row.appendChild(_btn('s9-b', 'B · Issue Variation Order', 'Add the change as a Variation Order on the same Project Order', function () { act('issueVO'); }));
      if (dec.refuseDeleteReissue) { var r = document.createElement('div'); r.id = 's9-refuse'; r.style.cssText = 'color:#ff9b9b;margin-top:4px'; r.textContent = 'A is not available: ' + dec.refuseDeleteReissue; panel.appendChild(r); }
    }
    if (state.generated) { var a = document.createElement('a'); a.id = 's9-open'; a.textContent = 'Open in ERP ↗'; a.href = state.url; a.target = '_blank'; a.rel = 'noopener'; a.style.cssText = 'margin-left:6px;color:#4fc3f7'; row.appendChild(a); }
  }

  async function _bdb() { return window.OpenBuildingDb ? window.OpenBuildingDb.get() : null; }   // U7: the Open building's own DB, via its one reader (open_building_db.js)

  async function act(kind) {
    if (_busy) return; _busy = true;
    try {
      var PS = window.ProjOrderState, env = _env(), st = await _db(), db = st.db, building = await _building(), sel = _selection(), fb = await _fb();
      var bdb = await _bdb(), priced = PS.pricedRowsFor(bdb, sel.guids, env, sel.edits, fb);
      var state = PS.readState(db, building, priced.rows.map(function (r) { return r.cls; }), env), msg = '';
      if (kind === 'generate') { var r = PS.generate(db, building, priced.rows, env, _now(), _cur()); msg = 'Generated Project Order #' + r.projectId + ' · planned ' + _money(r.plannedAmt) + '.'; }
      else if (kind === 'deleteReissue') { var d = PS.deleteReissue(db, building, priced.rows, env, _now(), _cur(), state); msg = d.ok ? 'Deleted and re-issued: Project Order #' + d.result.projectId + ' · planned ' + _money(d.result.plannedAmt) + ' (' + d.projectRowsAfter + ' Project Order).' : 'Refused: ' + d.reason; }
      else if (kind === 'issueVO') {
        var ex = {}; state.lines.forEach(function (l) { ex[l.cls] = l.amt; });
        var vr = PS.voRowsFromEdit(bdb, sel.guids, env, sel.edits, fb, ex);
        if (!vr.length) msg = 'Nothing to send: the order line already holds these quantities.';
        else { var v = PS.issueVO(db, building, vr, env, _now(), _cur()); await _sealVO(db, v.orderId, v.docNo, building); msg = 'Variation Order ' + (v.docNo || '') + ' sent · ' + _money(v.grandTotal) + ' · status ' + PS.voStatusLabel('DR') + ' (approval is done on the ERP side).'; }
      }
      var ok = await PS.persist(db);
      console.log('§S9-ACT kind=' + kind + ' persisted=' + ok);
      await render(msg);
    } catch (e) { console.warn('§S9-ACT ERROR ' + kind + ' ' + (e && e.stack || e)); } finally { _busy = false; }
  }

  function refreshButton() {
    var b = _el('s9-erp-btn', 'button', BTN_CSS); b.textContent = 'ERP ▸ Project Order';
    b.title = 'Read / generate / open the ERP Project Order of the selected parts';
    b.onclick = function () { render(); };
    var has = window.Bonsai && window.Bonsai._selSet && window.Bonsai._selSet.size > 0;
    b.style.display = has ? 'block' : 'none';
    var p = document.getElementById('s9-panel'); if (p && !has) p.style.display = 'none';
  }

  // ═══ §S10 CHANGE LEDGER (bim-compiler prompts/TM_4D5D_VARIANCE_LANE.md §S10) ═══════════════════════════════════════════════════════════════════
  // One line above the history bar while the session holds a net edit: parts changed · material Δ (S9 order-line basis, summed over ALL edited parts) · labour-days (S8; finish
  // date not re-solved) · gate RED/ORANGE = SdgGate.evaluate(baseline AABBs, now, every edited part) — computed from the CURRENT state, so undo / revertRed / acceptOrange lower it.
  // ChangeLedger (viewer/change_ledger.js) is the pure composer; this block only reads the op-log + live boxes and shows its line. Click -> the S9 panel on ALL edited parts.
  var EDIT_T = { GEOM_MOVE: 1, GEOM_SCALE: 1, GEOM_ROTATE: 1, GEOM_GRID_MOVE: 1 }, _base = null, _lseq = 0, _lastLedger = null;
  var LEDGER_CSS = 'position:fixed;z-index:9997;left:252px;bottom:92px;display:none;max-width:min(720px,calc(100vw - 270px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;background:rgba(10,10,30,0.9);color:#ffd166;font:11px/1.35 system-ui,sans-serif;padding:4px 9px;border-radius:5px;border:1px solid rgba(255,209,102,0.4)';
  function _activeEdits() { var O = window.Bonsai && window.Bonsai.oplog; if (!O || !O.db) return []; return O._geomOps().slice(0, O.cursor).filter(function (o) { return EDIT_T[o.op_type]; }); }
  function _dwRows() {   // §S12: every op-log row a Walk generated (parameters._dw), undone ones included; the LIKE filter runs inside SQLite so a 35k-part resident is not JSON-parsed row by row
    var O = window.Bonsai && window.Bonsai.oplog; if (!O || !O.db) return [];
    // §COMMIT-TAIL (bim-ootb prompts/SPEC_INCREMENTAL_FOLD.md §8): the op-log read the OpLog keeps already holds every GEOM row parsed (undone
    // included) — read it there, not by a 35k-row LIKE scan 150 ms after every edit (Terminal: ~80 ms). A row whose text names "_dw" below
    // the top level came back with dw:null here before and every consumer (ChangeLedger.productivity, nGen) drops dw:null rows: same result.
    if (O._allGeom) return O._allGeom().filter(function (o) { return (o.op_type === 'GEOM_INSERT' || o.op_type === 'GEOM_SWEEP') && o.p && o.p._dw; })
      .map(function (o) { return { id: o.id, op_type: o.op_type, undone: !!o.undone, dw: o.p._dw }; });
    var r = O.db.exec("SELECT id, op_type, undone, parameters FROM kernel_ops WHERE op_type IN ('GEOM_INSERT','GEOM_SWEEP') AND parameters LIKE '%\"_dw\"%' ORDER BY id");
    if (!r.length) return [];
    return r[0].values.map(function (v) { var P; try { P = JSON.parse(v[3]); } catch (e) { P = null; } return { id: v[0], op_type: v[1], undone: !!v[2], dw: P && P._dw ? P._dw : null }; });
  }
  function _snapBase() {   // the "as opened" boxes: refreshed whenever the session holds NO net edit, so a Walk that added parts before the first edit is part of the baseline
    if (typeof window.__gateBoxes !== 'function' || !window.__arcGuidByFid) return false;
    var b = window.__gateBoxes(); if (!b || !Object.keys(b).length) return false; _base = b; return true;
  }
  async function refreshLedger() {
    var seq = ++_lseq, box = _el('s10-ledger', 'div', LEDGER_CSS);
    try { return await _refreshLedger(seq, box); } finally { if (window.__stackBottom) window.__stackBottom(); }   // §9e.b: the bottom-left stack is placed by modeller.html (_stackBottom)
  }
  async function _refreshLedger(seq, box) {
    var nEdits = _activeEdits().length, dwRows = _dwRows(), nGen = dwRows.filter(function (r) { return r.dw && !r.undone; }).length;
    if (!nEdits) _snapBase();                                                  // the baseline follows every clean state (a Walk before the first edit is part of it)
    if (!nEdits && !nGen) { box.style.display = 'none'; _lastLedger = null; return null; }   // §S10 rule 1 + §S12 rule 5: nothing edited and nothing generated -> nothing shown
    var t0 = performance.now(), L = null;
    try {
      if (!(await _ensure())) { box.textContent = 'Δ session — owners could not be loaded (—)'; box.style.display = 'block'; return null; }
      var bdb = await _bdb(); if (seq !== _lseq) return null;
      var O0 = window.Bonsai.oplog, net0 = nEdits ? window.EditDelta.netEdits(O0._geomOps().slice(0, O0.cursor)) : new Map(), fids0 = [];
      net0.forEach(function (n, fid) { if (n.ops) fids0.push(fid); });
      var P = window.ChangeLedger.productivity(dwRows, window.__dwWalks, fids0);
      if (!nEdits) {                                                            // generated, nothing edited: the best case still shows
        L = null; _lastLedger = null; box.textContent = window.ChangeLedger.productivityLine(P, 0); box.title = 'What the Walk generated; nothing edited yet'; box.style.display = 'block';
        window.ChangeLedger.logProductivity(P, 0); return null;
      }
      var O = window.Bonsai.oplog, ED = window.EditDelta, net = ED.netEdits(O._geomOps().slice(0, O.cursor)), g = window.__arcGuidByFid || {}, edits = {}, fids = [];
      net.forEach(function (n, fid) { if (!n.ops) return; fids.push(fid); if (g[fid]) edits[g[fid]] = n; });
      var gate = null;
      if (_base && window.SdgGate && typeof window.__gateBoxes === 'function') { var r = window.SdgGate.evaluate(_base, window.__gateBoxes(), fids, window.__gateRel(), {}); gate = { red: r.red, orange: r.orange }; }
      if (!bdb) { box.textContent = 'Δ ' + fids.length + ' edit' + (fids.length === 1 ? '' : 's') + ' · cost — (no opened building database to price from) · ' + (gate ? 'gate RED ' + gate.red.length + ' · ORANGE ' + gate.orange.length : 'gate —'); box.style.display = 'block'; return null; }
      L = window.ChangeLedger.compose(bdb, edits, _env(), { fallback: await _fb(), gate: gate });
      if (seq !== _lseq) return null;                                          // a newer edit/undo superseded this refresh
      var nAll = fids.length, gtxt = gate ? 'gate RED ' + gate.red.length + ' · ORANGE ' + gate.orange.length : 'gate —';
      if (!L) {                                                                // §S12 rule 8: edited parts WITHOUT a building record (a Walk's fixtures, a library insert) are counted and said to be unpriced, never hidden
        _lastLedger = null; var un = 'Δ ' + nAll + ' edit' + (nAll === 1 ? '' : 's') + ' · cost — (no building record to price these parts) · ' + gtxt;
        box.textContent = P.generated ? window.ChangeLedger.productivityLine(P, nAll) + ' · ' + un.replace(/^Δ \d+ edits? · /, '') : un;
        box.title = 'Edited parts without a building record are counted, not priced'; box.style.display = 'block'; if (P.generated) window.ChangeLedger.logProductivity(P, nAll); return null;
      }
      L.fids = fids; _lastLedger = L;
      var ltxt = window.ChangeLedger.line(L); if (nAll !== L.edits) ltxt = ltxt.replace(/^Δ \d+ edits? · /, 'Δ ' + nAll + ' edits · ').replace('(projected, order-line basis)', '(projected, order-line basis; ' + L.edits + ' of ' + nAll + ' parts priced)');   // a mixed edit set: say which part of it the cost covers
      box.textContent = P.generated ? window.ChangeLedger.productivityLine(P, nAll) + ' · ' + ltxt.replace(/^Δ \d+ edits? · /, '') : ltxt;   // §S12 rule 4: the prefix only when a Walk generated something; else the §S10 text byte-for-byte
      if (P.generated) window.ChangeLedger.logProductivity(P, fids.length); box.title = 'Open the ERP Project Order panel on all ' + fids.length + ' edited part(s)'; box.style.display = 'block';
      window.ChangeLedger.logLine(L, Math.round(performance.now() - t0));
      return L;
    } catch (e) { console.warn('§S10-LEDGER ERROR ' + (e && e.stack || e)); box.textContent = 'Δ session — could not be computed (—)'; box.style.display = 'block'; return null; }
  }
  function openLedger() { var L = _lastLedger; if (!L || !window.Bonsai.selectMany) return; window.Bonsai.selectMany(L.fids); refreshButton(); render(); }
  (function () { var b = _el('s10-ledger', 'div', LEDGER_CSS); b.onclick = openLedger; })();
  var _lt = null;
  window.addEventListener('bonsai:oplog', function () { clearTimeout(_lt); _lt = setTimeout(refreshLedger, 150); });   // after the fold settles, like the S8 pin; one refresh per burst (a Walk fires one event per commit)
  (function poll(n) { if (_snapBase() || n > 40) return; setTimeout(function () { poll(n + 1); }, 500); })(0);   // first baseline once the resident's parts exist

  window.addEventListener('dagevu:select', refreshButton);
  window.addEventListener('bonsai:oplog', function () { var p = document.getElementById('s9-panel'); if (p && p.style.display === 'block') setTimeout(function () { render(); }, 120); });
  window.ProjOrderUI = { render: render, act: act, selection: _selection, store: function () { return _db(); }, ledger: refreshLedger, ledgerState: function () { return _lastLedger; }, ensure: _ensure };
})();
