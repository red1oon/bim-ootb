// disc_walker.js — the ONE engine every discipline walker shares: Placer / Router / Gate,
// reading the MEASURED terminal_rules.db (mined off the Terminal building). Modeller-only;
// loaded locally from ../modeller/terminal_rules.db (NO OCI). The discipline is a DATA filter
// (WHERE disc=?), never a code fork — grep-clean, like the SDG builders.
//
// ⚠ READ docs/internal/WalkerDoctrine.md FIRST — it indexes every sibling spec this file must obey.
//
// prompts/RESUME_TERMINAL_RULE_MINING.md §CONVERGENCE + §ELEGANT SHARED ABSTRACTION:
//   Placer — rule_placement/rule_space_bom → array-on-a-datum (FP sprinklers, ELEC lights,
//            STR columns, roof plates are ALL "measured cadence on a datum", one code path).
//   Router — rule_routing → from_kind→to_kind chains (pipe runs ≡ duct runs, different rows).
//   Gate   — rule_place_order + rule_avoidance → cross-disc ordering + clash-yield ("as in Terminal").
//
// NON-INVENT: places only from measured rules onto the TARGET building's REAL storeys/footprint.
// The rules carry RELATIVE dz + spacing (these transfer to a new building); absolute Terminal
// z-bands do NOT transfer and are not used for placement. Honest-REFUSE when no rule covers a
// disc, or the building lacks the substrate (no storeys / no network elements to route).
// SOURCE COPY lives in bim-compiler/build/; the deployed copy is bim-ootb/modeller/disc_walker.js
// (the Modeller is its own top-level app now — trilogy viewer/·erp/·modeller/).
(function () {
  'use strict';
  var TAG = '§DW';
  var ROOT = (typeof window !== 'undefined') ? window : {};
  // §ROOM-TYPE-WEIGHT (prompts/DISC_WALK_ROOM_TYPE_AWARE.md, 2026-07-11): geometry-based room-type
  // classifier (modeller/room_type_classifier.js, ported verbatim from bim-compiler) — used ONLY as a
  // FALLBACK inside _spaceTypeFor() below, when a space's real LABEL does not resolve via the existing
  // rule_space_type/rule_space_alias string match. Dual-mode load, same convention as every other
  // sibling module this file already reaches for (RoomTypeClassifier = require(...) in Node, or
  // window.RoomTypeClassifier in browser once modeller/room_type_classifier.js is <script>-tagged).
  var RoomTypeClassifier = (typeof window !== 'undefined') ? window.RoomTypeClassifier :
    (typeof require !== 'undefined' ? (function () { try { return require('./room_type_classifier.js'); } catch (e) { return null; } })() : null);
  var _db = null, _ready = false, _loadedFile = null;
  // §BORROW — per-discipline source map (docs/WalkerDoctrine.md §2). The PRIMARY _db is the building-class
  // ruleset (e.g. duplex_rules.db for residential). A discipline ABSENT from the residential set (e.g. FP/
  // sprinkler) can be BORROWED from another ruleset (e.g. terminal_rules.db) WITHOUT switching the building's
  // class: per-discipline reads (placement/space_bom/routing/shim) route to _dbFor(disc); cross-disc tables
  // (rule_avoidance/place_order, the gate) stay on the PRIMARY _db (residential clearance standard). NON-INVENT:
  // a borrowed discipline reuses that DB's MEASURED rows; nothing is fabricated.
  var _borrow = {};                                              // disc -> borrowed sql.js db handle
  function _dbFor(disc) { return _borrow[disc] || _db; }
  // §ROOM-TYPE-WEIGHT state: opt-in, defaults OFF (null) — every existing caller that never invokes
  // dwSetRoomTypeConfig gets byte-identical behavior (label match only, exactly as before this change).
  var _roomTypeConfig = null;
  function dwSetRoomTypeConfig(config) { _roomTypeConfig = config || null; return !!_roomTypeConfig; }
  // MEASURED disc->room-type density correlation (build/measure_disc_room_type_density.js, real Duplex
  // MEP data, 2026-07-11): PLB and FP each show a real, replicated categorical presence/absence signal
  // by classified room type (PLB concentrates in BATHROOM/UTILITY, ~0 elsewhere; FP concentrates in
  // FOYER, ~0 elsewhere including HALLWAY) — see prompts/DISC_WALK_ROOM_TYPE_AWARE.md for the full table.
  // ELEC is present in EVERY room type (no discriminating presence signal, only a density gradient that
  // n=2-per-type cannot separate from noise) and ACMV has ZERO real elements in the only real MEP
  // substrate this repo has (Duplex — real Malaysian residential units use split-unit A/C, not ducted
  // diffusers) — both are honestly EXCLUDED here, never forced. Adding a disc to this set requires a
  // NEW measured citation, not an assumption.
  var ROOM_TYPE_MEASURED_DISCS = { PLB: true, FP: true };
  // Register/clear a borrowed discipline source. dwBorrow('FP', terminalDb) → FP rules read from terminalDb.
  function dwBorrow(disc, db) { if (db) _borrow[disc] = db; else delete _borrow[disc]; return _borrow; }
  // §SCHED-SOURCE (prompts/DISC_WALK_SCHEDULE_SOURCE.md): room types and schedules read from a named set when the primary has none. The primary is never switched:
  // clearances, gate, routing, shims and measured bands stay on it. _schedDbFor is the ONE read point; the rows are projected, so placements from it carry schedFrom.
  var _schedSource = null;
  function dwScheduleSource(db) { _schedSource = db || null; return !!_schedSource; }
  function _hasSchedule(db) { return !!db && _rows(db, "SELECT 1 FROM sqlite_master WHERE type='table' AND name='rule_space_schedule'").length > 0; }
  function _schedDbFor(disc) { var p = _dbFor(disc); return (!_hasSchedule(p) && _hasSchedule(_schedSource)) ? _schedSource : p; }
  // Browser borrow-by-FILE (docs/WalkerDoctrine.md §2): IDB-cached load + open + register a borrowed discipline
  // from ANOTHER rules file WITHOUT switching the primary. A residential build (duplex_rules primary) lacks FP →
  // dwBorrowFile('FP', SQL, './', 'terminal_rules.db') routes FP's MEASURED rows to terminal_rules; the gate +
  // cross-disc clearances stay on the primary. Reuses _loadDbBuf (same offline cache as dwInit). Idempotent per
  // file. Browser-only (node witnesses use dwBorrow with an fs-opened handle and never reach _loadDbBuf's fetch).
  async function dwBorrowFile(disc, SQL, baseUrl, file) {
    if (_fresh(_borrow[disc], file)) return _borrow[disc];   // already borrowed this file, carrying the stored edit
    var url = dwRulesKey(file, baseUrl);
    var buf = await _loadDbBuf(url);
    var db = new SQL.Database(new Uint8Array(buf));
    db._dwFile = file; _borrow[disc] = db;
    await _openSide(db, file, baseUrl, 'borrow:' + disc);   // §12 rule 1 self-heal patch + §ALL-READERS the user's cells
    console.log(TAG + ' §DW-BORROW ' + disc + ' ← ' + file);
    return db;
  }

  async function dwScheduleSourceFile(SQL, baseUrl, file) {
    if (!file) { _schedSource = null; return null; }
    if (_fresh(_schedSource, file)) return _schedSource;   // already registered, carrying the stored edit
    var db = new SQL.Database(new Uint8Array(await _loadDbBuf(dwRulesKey(file, baseUrl))));
    db._dwFile = file; _schedSource = db;
    await _openSide(db, file, baseUrl, 'schedule');   // §ALL-READERS: patch + the user's cells, as the own rules get them (the node harness already patched here)
    console.log(TAG + ' §DW-SCHED-SOURCE registered ' + file);
    return db;
  }

  function _rows(db, sql) {
    var r = db.exec(sql);
    if (!r.length) return [];
    var cols = r[0].columns, vals = r[0].values;
    return vals.map(function (v) { var o = {}; cols.forEach(function (c, i) { o[c] = v[i]; }); return o; });
  }
  function _esc(s) { return String(s).replace(/'/g, "''"); }
  // §LOD-SEAM (docs/WalkerDoctrine.md §5): map a fixture ifc_class → a SEMANTIC primitive kind. The modeller renders a
  // recognizable shape per kind NOW (POC) and swaps a fine LOD400 component-library mesh later — one seam, same placement.
  // Pure classification (no geometry, no invention); unknown classes fall back to 'box'.
  function _primFor(cls) {
    cls = String(cls || '');
    if (/FireSuppressionTerminal|Sprinkler/i.test(cls)) return 'sprinkler';
    if (/AirTerminal|Diffuser/i.test(cls)) return 'diffuser';
    if (/LightFixture|Lamp/i.test(cls)) return 'light';
    if (/Alarm|Sensor/i.test(cls)) return 'alarm';
    if (/Outlet|ElectricAppliance|SwitchingDevice/i.test(cls)) return 'outlet';
    if (/Valve|FlowController/i.test(cls)) return 'valve';
    if (/Pipe|Duct|FlowSegment|FlowFitting/i.test(cls)) return 'run';
    return 'box';
  }
  function _med(arr) { var a = arr.filter(function (v) { return v != null; }).sort(function (x, y) { return x - y; }); return a.length ? a[Math.floor(a.length / 2)] : 0; }

  // ── INIT ────────────────────────────────────────────────────────────────────────
  // Browser: dwInit(SQL, baseUrl, rulesFile) fetches ../modeller/<rulesFile> (local, no OCI).
  //   rulesFile defaults to 'terminal_rules.db' (large-complex standard, back-compat). Pass
  //   'duplex_rules.db' for the residential standard — building-class select is the caller's
  //   choice; the engine is disc=data-filter, never forked. §DATA-LOCALITY: each modeller/*.db
  //   is its OWN bim-compiler-built copy carrying a `rules_meta` provenance row, printed below so
  //   a STALE copy is detectable in the §-log (never assume modeller mirrors viewer/OCI buildings).
  // Node/witness: dwOpen(db) sets an already-opened sql.js instance directly.
  function dwOpen(db) { _db = db; _ready = !!db; return _ready; }
  // Print the rules_meta provenance (standard/version/built_from) if the DB carries it.
  var _rulesMeta = null;
  function _logProvenance(file) {
    try {
      var r = _db.exec("SELECT key,value FROM rules_meta");
      if (!r.length) { console.log(TAG + ' §DW-PROV ' + file + ' NO rules_meta (unstamped — staleness undetectable)'); return; }
      var m = {}; r[0].values.forEach(function (kv) { m[kv[0]] = kv[1]; }); _rulesMeta = Object.assign({ file: file }, m);   // §D61 read back by the walk's stated-reference line
      console.log(TAG + ' §DW-PROV ' + file + ' standard=' + m.standard + ' version=' + m.version +
        ' built_from=' + m.built_from + ' built_at=' + m.built_at + ' avoidance=' + m.n_avoidance +
        ' [' + (m.clearance_summary || '') + ']');
    } catch (e) { console.log(TAG + ' §DW-PROV ' + file + ' rules_meta read failed: ' + e.message); }
  }
  // §DW_IDB — OFFLINE cache for the rules DB. dwInit hits the network on EVERY open for
  // terminal_rules.db / duplex_rules.db; wrap it with the SHARED bim_ootb_cache/'dbs' store
  // (the same store kernel_ops.js seals into + scene.js cachedFetch reads), so a repeat visit
  // opens the rules with NO network — making the modeller sw.js "terminal_rules.db cached in
  // IndexedDB" claim true. Try IDB hit → on miss fetch + put → bare fetch fallback on any IDB
  // error. Browser-only: node witnesses use dwOpen and never reach this path (indexedDB guard).
  // The IndexedDB cache is an OFFLINE OPTIMISATION, never the source of truth — so NO IDB operation may ever block
  // a rules load. Under concurrent IDB use of the SHARED bim_ootb_cache 'dbs' store (scene.js caching the building
  // DB + a fire-and-forget put + this get all contend), an open/get can hang WITHOUT firing success OR error — the
  // classic silent-inactive-transaction failure. That stalled discWalk's pre-walk borrow → the whole Walk tool
  // rendered nothing for the user (W-E2E-WALK proved this; nondeterministic race). Every IDB await is therefore
  // timeout-guarded: a stall resolves to null and _loadDbBuf falls back to a bare network fetch (deterministic, no hang).
  var IDB_TIMEOUT_MS = 1500;
  function _withTimeout(p, ms, fallback) {
    return Promise.race([p, new Promise(function (res) { setTimeout(function () { res(fallback); }, ms); })]);
  }
  function _openCacheDB() {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    if (ROOT.APP && ROOT.APP.openCacheDB) { try { return _withTimeout(Promise.resolve(ROOT.APP.openCacheDB()), IDB_TIMEOUT_MS, null); } catch (e) { /* fall through */ } }
    return _withTimeout(new Promise(function (res) {          // no version → current (avoid VersionError drift below scene.js v2)
      var rq = indexedDB.open('bim_ootb_cache');
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { res(null); };
      rq.onblocked = function () { res(null); };              // another connection blocks the open → don't wait, fall back to fetch
    }), IDB_TIMEOUT_MS, null);
  }
  function _idbGet(idb, key) {
    return _withTimeout(new Promise(function (res) {
      try { var rq = idb.transaction('dbs', 'readonly').objectStore('dbs').get(key);
        rq.onsuccess = function () { res(rq.result || null); }; rq.onerror = function () { res(null); };
      } catch (e) { res(null); }
    }), IDB_TIMEOUT_MS, null);                                // a hung readonly tx (store-lock contention) → null → MISS → fetch
  }
  function _idbPut(idb, key, buf) {
    try { var tx = idb.transaction('dbs', 'readwrite'); tx.objectStore('dbs').put(buf, key);
      tx.oncomplete = function () { console.log(TAG + ' §DW_IDB_WRITE ' + key + ' size=' + (buf.byteLength / 1024).toFixed(0) + 'KB'); };
      tx.onerror = function () { console.warn(TAG + ' §DW_IDB_WRITE_ERR ' + (tx.error && tx.error.message)); };
    } catch (e) { console.warn(TAG + ' §DW_IDB_WRITE_ERR ' + (e && e.message)); }
  }
  async function _loadDbBuf(url) {
    var idb = await _openCacheDB();
    if (idb && idb.objectStoreNames && idb.objectStoreNames.contains('dbs')) {
      var hit = await _idbGet(idb, url);
      if (hit) { console.log(TAG + ' §DW_IDB_HIT ' + url + ' size=' + (hit.byteLength / 1024).toFixed(0) + 'KB'); return hit; }
      console.log(TAG + ' §DW_IDB_MISS ' + url + ' — fetching');
      var buf = await (await fetch(url)).arrayBuffer();
      _idbPut(idb, url, buf);                                 // fire-and-forget (mirrors kernel_ops persist)
      return buf;
    }
    return (await fetch(url)).arrayBuffer();                  // no IDB / no 'dbs' store → bare fetch
  }
  // §SEAM-W3C (F18): the ONE rules-DB cache/fetch key builder — read, write AND the modeller's stale-cache bust use it.
  function dwRulesKey(file, baseUrl) { return (baseUrl || '../modeller/') + file; }
  // §12 rule 1 (prompts/DISC_WALK_BAND_NO_HOST.md): a rules DB's content fix ships as `patches/<rulesFile>.sql`, applied on EVERY load (the
  // DB CHANGES = MIGRATION SCRIPT + SELF-HEAL LOADER architecture; never a binary). One applier for the page and the node harness.
  function applyRulesPatch(db, file, sqlText) {
    if (!db || !sqlText) { console.log(TAG + ' §DW-RULES-PATCH file=' + file + ' none'); return false; }
    // §PATCH_CHUNK (as str_walker_outliner.js _applyPendingPatch): the browser's sql.js fails with "memory access out of bounds" on one very large SQL string (measured 2026-11-10 on a
    //   1.9 MB rules patch carrying mesh rows). Statement-aware: lines are joined until one ends in ';', then each statement runs on its own.
    try { var _st = [], _buf = []; String(sqlText).split('\n').forEach(function (ln) { if (!ln.trim().length) return; _buf.push(ln); if (/;\s*$/.test(ln)) { _st.push(_buf.join('\n')); _buf = []; } });
      if (_buf.length) _st.push(_buf.join('\n'));
      _st.forEach(function (one) { db.run(one); }); var n = _rows(db, "SELECT 1 FROM sqlite_master WHERE type='table' AND name='rule_storey_floor'").length ? _rows(db, 'SELECT COUNT(*) n FROM rule_storey_floor')[0].n : 0;
      console.log(TAG + ' §DW-RULES-PATCH file=' + file + ' rows=' + n + ' ok'); return true; }
    catch (e) { console.warn(TAG + ' §DW-RULES-PATCH file=' + file + ' error ' + (e && e.message)); return false; }
  }
  // ── USER RULE EDITS (prompts/MODELLER_RULES_EDITOR.md — Witness: W-E2E-RULES-EDIT) ─────────────────────────────
  // An edit is a CELL: { "<table>:<rowid>": { <column>: value } }, stored per rules file. Applied with bound parameters;
  // a row or column that no longer exists is skipped and counted, never invented.
  function userRulesKey(file) { return 'dw_rules_user:' + file; }
  function userRules(file) { try { var t = ROOT.localStorage && ROOT.localStorage.getItem(userRulesKey(file)); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
  function _ident(s) { return /^[A-Za-z_][A-Za-z0-9_]*$/.test(String(s)) ? '"' + s + '"' : null; }
  function applyCells(db, cells) {
    var done = 0, skipped = 0;
    Object.keys(cells || {}).forEach(function (rk) {
      var m = /^([A-Za-z_][A-Za-z0-9_]*):(\d+)$/.exec(rk); if (!m) { skipped++; return; }
      var t = _ident(m[1]); var cols = t ? _rows(db, 'PRAGMA table_info(' + t + ')').map(function (c) { return c.name; }) : [];
      Object.keys(cells[rk]).forEach(function (col) {
        if (!t || cols.indexOf(col) < 0 || !_rows(db, 'SELECT 1 FROM ' + t + ' WHERE rowid=' + (+m[2])).length) { skipped++; return; }
        var st = db.prepare('UPDATE ' + t + ' SET ' + _ident(col) + '=? WHERE rowid=?'); st.run([cells[rk][col], +m[2]]); st.free(); done++;
      });
    });
    return { done: done, skipped: skipped };
  }
  function _userRaw(file) { try { return (ROOT.localStorage && ROOT.localStorage.getItem(userRulesKey(file))) || null; } catch (e) { return null; } }
  // `as` names the role this copy plays (own | schedule | borrow:<disc>); db._dwUser records which stored edit it carries
  // (prompts/MODELLER_RULES_EDITOR.md §ALL-READERS rule 2: a copy whose stored edit is older is reopened).
  function applyUserRules(db, file, as) {
    if (db) db._dwUser = _userRaw(file);
    var u = userRules(file); if (!u || !u.cells) return null;
    try { var r = applyCells(db, u.cells); console.log(TAG + ' §DW-RULES-USER file=' + file + ' cells=' + r.done + ' skipped=' + r.skipped + ' ok as=' + (as || 'own')); return r; }
    catch (e) { console.warn(TAG + ' §DW-RULES-USER file=' + file + ' error ' + (e && e.message) + ' as=' + (as || 'own')); return null; }
  }
  // §ALL-READERS rule 1: ONE opener for a rules file read as schedule source or FP borrow, the same order as dwInit (patch, then the user's cells)
  async function _openSide(db, file, baseUrl, as) { await _patchRulesFromUrl(db, file, baseUrl); applyUserRules(db, file, as); return db; }
  function _fresh(db, file) { return !!db && db._dwFile === file && db._dwUser === _userRaw(file); }
  // Does a rules FILE hold rows for a discipline? (the header's FP-borrow readers; the same cached loader as dwInit)
  var _hasCache = {};
  async function fileHasRules(SQL, baseUrl, file, disc) {
    var k = file + '|' + disc; if (k in _hasCache) return _hasCache[k];
    var db = (file === _loadedFile && _db) ? _db : new SQL.Database(new Uint8Array(await _loadDbBuf(dwRulesKey(file, baseUrl))));
    var n = _rows(db, "SELECT COUNT(*) AS n FROM rule_placement WHERE disc='" + String(disc).replace(/'/g, "''") + "'")[0].n;
    if (db !== _db) db.close();
    return (_hasCache[k] = n > 0);
  }
  async function reloadRules(SQL, baseUrl) { var f = _loadedFile; _ready = false; _loadedFile = null; return dwInit(SQL, baseUrl, f); }
  async function _patchRulesFromUrl(db, file, baseUrl) {
    if (typeof fetch !== 'function') return false;
    var url = (baseUrl || './').replace(/\/?$/, '/') + 'patches/' + file + '.sql', txt = null;
    try { var r = await fetch(url); if (r.ok) txt = await r.text(); } catch (e) { txt = null; }
    return applyRulesPatch(db, file, txt);
  }
  async function dwInit(SQL, baseUrl, rulesFile) {
    var file = rulesFile || 'terminal_rules.db';
    // Building-class select: reload only when the requested standard CHANGES (open a house
    // after a terminal → swap residential rules in). Same file already loaded → no-op.
    if (_ready && _loadedFile === file) return _ready;
    var url = dwRulesKey(file, baseUrl);
    var buf = await _loadDbBuf(url);                          // §DW_IDB: IDB-cached, network only on first open
    _db = new SQL.Database(new Uint8Array(buf));
    _ready = true; _loadedFile = file;
    await _patchRulesFromUrl(_db, file, baseUrl);   // §12 rule 1: self-heal rules patch (prompts/DISC_WALK_BAND_NO_HOST.md)
    applyUserRules(_db, file);                       // prompts/MODELLER_RULES_EDITOR.md rule 4: the user's own edits, after the shipped patch
    var n = function (t) { var r = _db.exec('SELECT COUNT(*) FROM ' + t); return r.length ? r[0].values[0][0] : 0; };
    console.log(TAG + ' dwInit ' + file + ' placement=' + n('rule_placement') + ' routing=' + n('rule_routing') +
      ' place_order=' + n('rule_place_order') + ' avoidance=' + n('rule_avoidance'));
    _logProvenance(file);
    // §12b slice 2 (prompts/DISC_WALK_DRAWN_INTEGRATION.md): the meaning rows for the authoring tool's own properties, read once; absent = nothing is reported
    if (!_nativeMaps && typeof fetch === 'function') { try { var rm = await fetch((baseUrl || '../modeller/') + 'dxf2bim/native_maps.json'); if (rm.ok) _nativeMaps = await rm.json(); } catch (eNm) { console.log(TAG + ' §WALK-ELEC-CIRCUITS maps unavailable ' + eNm.message); } }
    return _ready;
  }
  var _nativeMaps = null;
  function setNativeMaps(m) { _nativeMaps = m || null; }
  // read only: what the opened model itself states about panels and circuits (element_pset_native by meaning). Changes no placement.
  function elecCircuits(bdb) {
    var NP = ROOT.NativeProps || (typeof require === 'function' ? (function () { try { return require('./native_props.js'); } catch (e) { return null; } })() : null);
    if (!NP || !_nativeMaps) return null;
    var c = null; try { c = NP.circuits(bdb, _nativeMaps); } catch (e) { console.log(TAG + ' §WALK-ELEC-CIRCUITS failed ' + e.message); return null; }
    if (c) console.log(TAG + ' ' + NP.line(c));
    return c;
  }
  function loadedFile() { return _loadedFile; }

  // ── TARGET-BUILDING SUBSTRATE ─────────────────────────────────────────────────────
  // Real storeys from the building's OWN elements: median elevation + XY footprint (bbox union).
  function substrate(bdb) {
    var els = _rows(bdb,
      "SELECT m.storey s, t.center_x cx, t.center_y cy, t.center_z cz, " +
      "t.bbox_x bx, t.bbox_y by_, t.bbox_z bz " +
      "FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid");
    var by = {};
    // §STOREY-UNKNOWN-EXCLUDE (found chasing SampleCastle ELEC X-ray shot, 2026-07-13): 'Unknown' is a
    // data-extraction artifact (elements — mostly IfcBuildingElementPart sub-parts — whose storey inherit
    // from a parent failed), not a real floor. Grouping it in here synthesizes a fake storey (bogus median
    // Z + huge bogus footprint from scattered unrelated elements spanning multiple REAL floors), which
    // place() then walks fixtures onto with no real wall to host-bind against — the drifting-fixture bug.
    els.forEach(function (e) { if (e.s == null || e.s === 'Unknown') return; (by[e.s] = by[e.s] || []).push(e); });
    var storeys = [];
    Object.keys(by).forEach(function (s) {
      var g = by[s];
      var z = _med(g.map(function (e) { return e.cz; }));
      var x0 = Math.min.apply(null, g.map(function (e) { return e.cx - e.bx / 2; }));
      var x1 = Math.max.apply(null, g.map(function (e) { return e.cx + e.bx / 2; }));
      var y0 = Math.min.apply(null, g.map(function (e) { return e.cy - e.by_ / 2; }));
      var y1 = Math.max.apply(null, g.map(function (e) { return e.cy + e.by_ / 2; }));
      storeys.push({ name: s, z: z, x0: x0, x1: x1, y0: y0, y1: y1, n: g.length });
    });
    // habitable-ish: positive footprint + more than a trivial element count
    return storeys.filter(function (st) { return (st.x1 - st.x0) > 0.5 && (st.y1 - st.y0) > 0.5 && st.n >= 2; });
  }

  // §SPACE-SCOPED piece 2 (SPACE_SCOPED_DISC_INSTALL_VISION.md, 2026-07-10): a real IfcSpace's own bbox,
  // reshaped into the EXACT same {name,z,x0,x1,y0,y1} shape substrate() already produces per storey — so
  // place()/occupancy() need NO new math, just a narrower input. NON-INVENT: the boundary is the space's
  // own measured bbox (elements_meta/element_transforms), nothing inferred or drawn. Returns null (honest
  // REFUSE upstream in dwWalk) if the guid isn't a real IfcSpace row with a resolved transform.
  function spaceAsStorey(bdb, spaceGuid) {
    var r = _rows(bdb, "SELECT m.storey s, t.center_x cx, t.center_y cy, t.center_z cz, " +
      "COALESCE(t.bbox_x,0) bx, COALESCE(t.bbox_y,0) by_ FROM elements_meta m JOIN element_transforms t " +
      "ON m.guid=t.guid WHERE m.guid='" + _esc(spaceGuid) + "' AND m.ifc_class='IfcSpace'")[0];
    if (!r || !r.bx || !r.by_) return null;
    return { name: r.s, z: r.cz, x0: r.cx - r.bx / 2, x1: r.cx + r.bx / 2, y0: r.cy - r.by_ / 2,
      y1: r.cy + r.by_ / 2, n: 1, spaceGuid: spaceGuid };
  }

  // ── SPACE-SCHEDULE PLACEMENT (Step 2 PLACE of the geometry-hell fix, 2026-07-10) ──────────
  // The Java-era generative placer solved fixture placement in Oct-Dec (schedule per space type ×
  // offset semantics × real room bbox — reproduced a real compile EXACTLY, 43/43, W-SCHED-MINE).
  // Step 1 mined that MEASURED data into rule_space_schedule/rule_space_type/rule_space_alias/
  // rule_code_spacing (projected, verbatim). This section is the JS transcription of the PROVEN
  // Java semantics (SpaceScheduleDAO.resolveQty/computePosition + MEPDevicePlacer.distributeInstance
  // + PlacementCollectorVisitor's FLOOR half-height lift and co-location spacing) — not a new design.
  // OPT-IN via dwWalk(..., {schedule:true}) so every pre-existing walk path stays byte-identical;
  // the default flips only after the DX walkback RSGT (W1-W5) numbers are reviewed.
  // LOD400 LAW (WalkerDoctrine §11, UNBREAKABLE): a schedule device with NO real mesh
  // (geometry_hash NULL, stamped by the miner) is REFUSED with a §-log — never a fallback shape.

  // All REAL spaces of a building. Two real sources, tried in order:
  //  (a) elements_meta IfcSpace rows (piece-1 re-extraction path, e.g. Clinic — 269 spaces);
  //  (b) spatial_structure IfcSpace rows WITH measured center/size (older DAGCompiler tessellation
  //      path, e.g. Duplex — 21 real rooms). Synthetic flood-fill rows (guid 'RM_%' / name '≈',
  //      compile_rooms.py heuristic, ~5/21 recall) are EXCLUDED — they are guesses, not extraction.
  // LongName (the space-TYPE key, e.g. 'Bathroom 1') rides in element_name for (a) and in
  // object_type for (b) (stamped verbatim from the source IFC by scripts/stamp_space_longnames.py).
  function spacesOf(bdb) {
    // §IMPORT_SPACES part 2 (prompts/IMPORT_KEEPS_IFCSPACE.md): the rooms the file itself states, when an importer kept them. Read only, the Find panel keeps owning spatial_structure.
    if (_rows(bdb, "SELECT 1 FROM sqlite_master WHERE type='table' AND name='ifc_spaces'").length) {
      var rec = _rows(bdb, "SELECT guid, COALESCE(NULLIF(long_name,''), NULLIF(object_type,''), name) label, long_name ln, storey, " +
        "center_x cx, center_y cy, center_z cz, COALESCE(size_x,0) bx, COALESCE(size_y,0) by_, COALESCE(size_z,0) bz FROM ifc_spaces");
      var recBox = rec.filter(function (s) { return s.bx > 0.1 && s.by_ > 0.1; });
      if (recBox.length) {
        console.log('§DW-SPACE-SOURCE source=ifc_spaces rooms=' + recBox.length + ' named=' + recBox.filter(function (s) { return s.ln; }).length + ' noBox=' + (rec.length - recBox.length));
        return recBox.map(function (s) {
          return { guid: s.guid, label: s.label, storey: s.storey || 'Unknown',
            x0: s.cx - s.bx / 2, x1: s.cx + s.bx / 2, y0: s.cy - s.by_ / 2, y1: s.cy + s.by_ / 2,
            z0: s.cz - s.bz / 2, z1: s.cz + s.bz / 2 };
        });
      }
    }
    var out = _rows(bdb, "SELECT m.guid guid, COALESCE(m.element_name, m.guid) label, m.storey storey, " +
      "t.center_x cx, t.center_y cy, t.center_z cz, COALESCE(t.bbox_x,0) bx, COALESCE(t.bbox_y,0) by_, " +
      "COALESCE(t.bbox_z,0) bz FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid " +
      "WHERE m.ifc_class='IfcSpace'").filter(function (s) { return s.bx > 0.1 && s.by_ > 0.1; });
    // §LIVEWIRE hardening (2026-07-10, caught by W-DW-LIVEWIRE L4 on real SampleCastle_ARC.db): the
    // shipped ARC residents mostly carry NO spatial_structure table at all — probe sqlite_master first
    // (same idiom as placeMeasured's rule_placement probe) instead of throwing out of the whole walk.
    // §SS-COLS (bim-compiler prompts/PDF2BIM_VECTOR_PROBE.md §66, 2026-12-07): the IFC / Modeller export writes spatial_structure WITHOUT room boxes
    // (modeller/dxf2bim/ifc_extract_core.js:1021: guid, type, name, parent_guid, object_type, predefined_type, elevation); querying center_x there threw
    // 'no such column' out of the whole walk (DE-1 Viewer DB: PLB / ELEC / ACMV ERROR) instead of reaching §NOSPACES. Probe the columns, as the table is probed.
    var ssCols = _rows(bdb, "SELECT 1 FROM sqlite_master WHERE type='table' AND name='spatial_structure'").length ? _rows(bdb, "PRAGMA table_info(spatial_structure)").map(function (r) { return r.name; }) : [];
    if (!out.length && ssCols.length && ['center_x', 'center_y', 'center_z', 'size_x', 'size_y', 'size_z'].some(function (c) { return ssCols.indexOf(c) < 0; }))
      console.log('§DW-SPACE-SOURCE spatial_structure has no room boxes (columns: ' + ssCols.join(',') + '): not a room source');
    else if (!out.length && ssCols.length) {
      out = _rows(bdb, "SELECT guid, COALESCE(NULLIF(object_type,''), name) label, name room_no, " +
        "parent_guid, center_x cx, center_y cy, center_z cz, COALESCE(size_x,0) bx, " +
        "COALESCE(size_y,0) by_, COALESCE(size_z,0) bz FROM spatial_structure WHERE type='IfcSpace' " +
        "AND guid NOT LIKE 'RM\\_%' ESCAPE '\\' AND name NOT LIKE '%≈%'")
        .filter(function (s) { return s.bx > 0.1 && s.by_ > 0.1; });
      var storeyName = {};
      _rows(bdb, "SELECT guid, name FROM spatial_structure WHERE type='IfcBuildingStorey'")
        .forEach(function (r) { storeyName[r.guid] = r.name; });
      out.forEach(function (s) { s.storey = storeyName[s.parent_guid] || 'Unknown'; });
    }
    return out.map(function (s) {
      return { guid: s.guid, label: s.label, storey: s.storey,
        x0: s.cx - s.bx / 2, x1: s.cx + s.bx / 2, y0: s.cy - s.by_ / 2, y1: s.cy + s.by_ / 2,
        z0: s.cz - s.bz / 2, z1: s.cz + s.bz / 2 };
    });
  }

  // LongName → schedule space_type: normalize (upper, spaces→_, strip trailing numbering — the
  // same normalization H6's deriveSpaceType applied), then direct rule_space_type match, then
  // rule_space_alias ('LIVING_ROOM'→LIVING, 'HALLWAY'→CORRIDOR, ...). null = no schedule (skip).
  //
  // §ROOM-TYPE-WEIGHT FALLBACK (prompts/DISC_WALK_ROOM_TYPE_AWARE.md): when the LABEL match above
  // finds nothing (e.g. a synthetic COMPILED room with no semantic name — the case this repo's
  // shipped non-Duplex/Terminal buildings mostly are), and the caller has loaded a room-type config
  // (dwSetRoomTypeConfig) AND this disc has a real MEASURED density signal (ROOM_TYPE_MEASURED_DISCS —
  // today: PLB, FP only; ELEC/ACMV honestly excluded, see that const's comment), classify the space's
  // OWN bbox geometry (area+aspect, same features the classifier trains on) and use ITS type as a
  // second-chance space_type — but ONLY after validating the classifier's `canonical_type` (or its own
  // type name) actually exists in this disc's rule_space_type, so this NEVER returns a type the
  // schedule tables don't recognize. Zero regression: this branch is unreachable whenever the label
  // match above already succeeded, and unreachable entirely until dwSetRoomTypeConfig is called.
  // §SPACE-TYPE-WORDS (prompts/DISC_WALK_SPACE_TYPE_WORDS.md): a real name is qualifier + type. Every mapping stays a row of rule_space_type / rule_space_alias;
  // the guards are derived from those rows, no project's names live here. Runs only after the exact label steps found nothing, so a label typed today is untouched.
  var SPACE_WORD = { minLen: 3, shortOk: { WC: true }, genericTails: 3 };   // §3: a code under minLen letters is an exact label only; a generic noun is the tail of genericTails or more rule names
  var _spaceTypeWordOff = false, _spaceTypeHow = 'none', _spaceTypeAmbiguous = false, _wordIndexOf = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
  function _spaceWordIndex(db) {
    var ix = _wordIndexOf && _wordIndexOf.get(db); if (ix) return ix;
    ix = { to: {}, tail: {} };
    _rows(db, "SELECT value v FROM rule_space_type").forEach(function (r) { ix.to[r.v] = r.v; });
    _rows(db, "SELECT * FROM rule_space_alias").forEach(function (v) {
      var r = { a: v.alias, st: v.space_type_id };
      if (/:whole-label$/.test(String(v.provenance || ''))) return;   // §67: the row states its evidence covers the whole label only ("Zimmer", never the tail of a longer name)
      var tailOfTarget = String(r.st).slice(-(String(r.a).length + 1)) === '_' + r.a;   // says less than its own target
      var code = String(r.a).length < SPACE_WORD.minLen && !SPACE_WORD.shortOk[r.a];
      if (!tailOfTarget && !code && !ix.to[r.a]) ix.to[r.a] = r.st;
    });
    var names = Object.keys(ix.to);
    _rows(db, "SELECT alias a FROM rule_space_alias").forEach(function (r) { names.push(r.a); });
    var tails = {}; names.forEach(function (n) { var i = n.lastIndexOf('_'); if (i > 0) { var w = n.slice(i + 1); tails[w] = (tails[w] || {}); tails[w][n] = true; } });
    Object.keys(tails).forEach(function (w) { if (Object.keys(tails[w]).length >= SPACE_WORD.genericTails) ix.tail[w] = true; });
    if (_wordIndexOf) _wordIndexOf.set(db, ix);
    return ix;
  }
  var _spaceTypePluralOff = false;   // the witness's RED control (dwSpaceTypePluralOff)
  function _spaceTypeByWords(db, label) {
    var words = String(label).normalize('NFC').toUpperCase().split(/[^\p{L}\p{N}]+/u).filter(function (w) { return w && !/^\d+$/.test(w); });
    if (!words.length) return null;
    var ix = _spaceWordIndex(db);
    for (var k = words.length; k >= 1; k--) {   // longest run first; within a length a specific name beats a generic noun, rightmost first
      var specific = [], generic = null;
      for (var i = words.length - k; i >= 0; i--) {
        var run = words.slice(i, i + k).join('_'), t = ix.to[run];
        // §PLURAL (prompts/DISC_WALK_SPACE_TYPE_WORDS.md §11): a run that is not a row is tried once without ONE trailing S ("TOILETS" -> the TOILET row;
        // never "SS", never a run of 3 letters or fewer). Only a row decides: the singular must itself be a type or an alias.
        if (!t && !_spaceTypePluralOff && run.length > 3 && /[^S]S$/.test(run) && ix.to[run.slice(0, -1)]) { run = run.slice(0, -1); t = ix.to[run]; }
        if (!t) continue;
        if (ix.tail[run]) { if (!generic) generic = t; } else if (specific.indexOf(t) < 0) specific.push(t);
      }
      if (specific.length) return { type: specific[0], ambiguous: specific.length > 1 };
      if (generic) return { type: generic, ambiguous: false };
    }
    return null;
  }
  function _spaceTypeFor(disc, sp) {
    var label = (sp && typeof sp === 'object') ? sp.label : sp;   // back-compat: a bare string still works
    var db = _schedDbFor(disc);
    _spaceTypeHow = 'none'; _spaceTypeAmbiguous = false;
    if (label) {
      var norm = String(label).normalize('NFC').toUpperCase().replace(/[\s]+/g, '_').replace(/[_\s]*\d+$/, '').trim();
      if (norm) {
        if (_rows(db, "SELECT 1 FROM rule_space_type WHERE value='" + _esc(norm) + "'").length) { _spaceTypeHow = 'exact'; return norm; }
        var a = _rows(db, "SELECT space_type_id st FROM rule_space_alias WHERE alias='" + _esc(norm) + "'");
        if (a.length) { _spaceTypeHow = 'alias'; return a[0].st; }
      }
      var byWord = _spaceTypeWordOff ? null : _spaceTypeByWords(db, label);   // prompts/DISC_WALK_SPACE_TYPE_WORDS.md §2 step 3
      if (byWord) { _spaceTypeHow = 'word'; _spaceTypeAmbiguous = byWord.ambiguous; return byWord.type; }
    }
    // ── geometry fallback ──
    if (!_roomTypeConfig || !RoomTypeClassifier || !ROOM_TYPE_MEASURED_DISCS[disc]) return null;
    if (!sp || typeof sp !== 'object' || sp.x0 == null || sp.x1 == null || sp.y0 == null || sp.y1 == null) return null;
    var feats = RoomTypeClassifier.featuresFromRects([{
      size_x: sp.x1 - sp.x0, size_y: sp.y1 - sp.y0, center_x: (sp.x0 + sp.x1) / 2, center_y: (sp.y0 + sp.y1) / 2
    }]);
    if (!feats) return null;
    var result = RoomTypeClassifier.classifyRoom(feats, _roomTypeConfig);
    if (result.unclassified || !result.type) return null;
    var tmpl = _roomTypeConfig.templates && _roomTypeConfig.templates[result.type];
    var candidates = [];
    if (tmpl && tmpl.canonical_type) candidates.push(String(tmpl.canonical_type).toUpperCase());
    candidates.push(result.type);
    for (var i = 0; i < candidates.length; i++) {
      if (_rows(db, "SELECT 1 FROM rule_space_type WHERE value='" + _esc(candidates[i]) + "'").length) {
        _spaceTypeHow = 'geometry';
        console.log(TAG + ' §DW-ROOMTYPE ' + disc + ' space "' + (label || sp.guid || '?') + '" — no label match, ' +
          'geometry classifier -> ' + result.type + ' (conf=' + (result.confidence * 100).toFixed(1) +
          '%, area=' + feats.area.toFixed(2) + 'm2 aspect=' + feats.aspect.toFixed(2) + ') -> space_type=' +
          candidates[i] + ' [measured signal: build/measure_disc_room_type_density.js]');
        return candidates[i];
      }
    }
    return null;
  }

  // Ported VERBATIM from SpaceScheduleDAO.resolveQty (§6.12.4 §8): per_area first;
  // orderQty 99/blank → qty_normal, 0 → qty_max, N → budget cap; always ≥ qty_min.
  function _resolveQty(orderQty, e, areaM2) {
    var qty;
    if (e.per_area_normal > 0) qty = Math.ceil(areaM2 * e.per_area_normal);
    else if (orderQty === 0) qty = e.qty_max;
    else if (orderQty === 99 || orderQty < 0) qty = e.qty_normal;
    else qty = orderQty;
    return Math.max(e.qty_min, qty);
  }

  // Ported from SpaceScheduleDAO.computePosition: x by x_ref (MIN edge / MAX edge / CENTER),
  // y by y_ref, z by z_rule (FLOOR: z0+off, CEILING: z1-off, MID: middle).
  function _schedBasePos(sp, e) {
    var px = (sp.x0 + sp.x1) / 2, py = (sp.y0 + sp.y1) / 2, pz = (sp.z0 + sp.z1) / 2;
    if (e.x_ref === 'MIN') px = sp.x0 + (e.edge_x_m || 0);
    else if (e.x_ref === 'MAX') px = sp.x1 - (e.edge_x_m || 0);
    if (e.y_ref === 'MIN') py = sp.y0 + (e.edge_y_m || 0);
    else if (e.y_ref === 'MAX') py = sp.y1 - (e.edge_y_m || 0);
    if (e.z_rule === 'FLOOR') pz = sp.z0 + (e.z_offset_m || 0);
    else if (e.z_rule === 'CEILING') pz = sp.z1 - (e.z_offset_m || 0);
    return [px, py, pz];
  }

  // Ported from MEPDevicePlacer.distributeInstance (qty>1 spreads evenly, spacing len/(n+1))
  // with ONE deliberate correction the DX walkback witness caught on first run (W3 WALL-HOST/
  // FACING, 2026-07-10): Java spread along the space's DOMINANT axis, which drags a wall-anchored
  // rule (x_ref/y_ref MIN|MAX, e.g. WALL_SPACED outlets) OFF its wall into mid-room — Java then
  // compensated post-hoc with collision-shift + ShimMatcher wall-snap. Here the fixture stays ON
  // its anchored wall at source: spread runs ALONG the wall (perpendicular to the anchored edge);
  // only non-anchored rules (CENTER/CENTER, e.g. ceiling grids) use the dominant axis.
  function _schedDistribute(sp, base, i, total, e) {
    var wallX = e && (e.x_ref === 'MIN' || e.x_ref === 'MAX');   // anchored to a ±X wall
    var wallY = e && (e.y_ref === 'MIN' || e.y_ref === 'MAX');   // anchored to a ±Y wall
    var alongX;
    if (wallX && !wallY) alongX = false;                          // spread along the wall (Y)
    else if (wallY && !wallX) alongX = true;                      // spread along the wall (X)
    else alongX = (sp.x1 - sp.x0) >= (sp.y1 - sp.y0);             // corner/centre → dominant axis
    var min = alongX ? sp.x0 : sp.y0, len = alongX ? (sp.x1 - sp.x0) : (sp.y1 - sp.y0);
    var pos = min + (len / (total + 1)) * (i + 1);
    return alongX ? [pos, base[1], base[2]] : [base[0], pos, base[2]];
  }

  // §FACING (bim-compiler prompts/MODELLER_ZOOM_TO_SELECTION.md §FACING, owner 2026-11-09 "Shim, anchor facing, depends on
  // direction"): the unit normal of the face a device is mounted by, written where the walker DECIDES it, never guessed.
  // BOTTOM = hangs under its host (faces down), TOP = sits on it (faces up); SIDE / wall-anchored = the room-side normal.
  function _faceFor(mount) { return mount === 'BOTTOM' ? [0, 0, -1] : (mount === 'TOP' ? [0, 0, 1] : undefined); }
  // Wall-mounted fixtures face INTO the room: yaw from the edge the offset rule anchored to.
  // Convention: yaw = atan2(dir_y, dir_x) of the facing direction (radians, world XY).
  function _schedFacing(e) {
    if (e.x_ref === 'MIN') return 0;                 // on -X wall → faces +X
    if (e.x_ref === 'MAX') return Math.PI;           // on +X wall → faces -X
    if (e.y_ref === 'MIN') return Math.PI / 2;       // on -Y wall → faces +Y
    if (e.y_ref === 'MAX') return -Math.PI / 2;      // on +Y wall → faces -Y
    return 0;
  }

  // ── REAL-WALL SNAP for wall-anchored schedule rules (DX walkback W3 finding, 2026-07-10) ──
  // A space's bbox edge is NOT always a wall (open-plan boundaries, irregular rooms) — anchoring
  // to the bbox edge left switches/fans floating on wall-less sides. Same doctrine as Java's
  // ShimMatcher and hostBind: mount on the NEAREST REAL WALL FACE. The fixture keeps its
  // rule-driven along-wall spread + z; only the mount is corrected to real geometry:
  //   pos'  = nearest wall's inner face + (device_depth/2 + 10mm) toward the room centre,
  //   yaw   = the face normal pointing INTO the room, clamped inside the space bbox.
  // Honest REFUSE-to-snap: no real wall within REACH (1.5m) of the space → keep the bbox-edge
  // position, return snapped:false (caller logs §SCHED-NOWALL) — never an invented wall.
  var _SNAP_REACH = 1.5;
  function _spaceWalls(bdb, sp, geoDb) {
    // BBOX-INTERSECT selection (a long perimeter wall's CENTER can sit far outside this space —
    // filtering by center missed real bordering walls) + _trueMidpoint correction (the measured
    // raw-placement-origin defect on walls, up to 3.12m on Duplex — same fix occupancy() uses).
    var pad = 0.5;
    var raw = _rows(bdb, "SELECT m.guid g, t.center_x x, t.center_y y, t.center_z z, " +
      "COALESCE(t.bbox_x,0) bx, COALESCE(t.bbox_y,0) by_, COALESCE(t.bbox_z,0) bz, " +
      "COALESCE(t.rotation_x,0) rx, COALESCE(t.rotation_y,0) ry, COALESCE(t.rotation_z,0) rot " +
      "FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid WHERE m.ifc_class LIKE '%Wall%' " +
      "AND (t.center_x + COALESCE(t.bbox_x,0)/2) >= " + (sp.x0 - pad) +
      " AND (t.center_x - COALESCE(t.bbox_x,0)/2) <= " + (sp.x1 + pad) +
      " AND (t.center_y + COALESCE(t.bbox_y,0)/2) >= " + (sp.y0 - pad) +
      " AND (t.center_y - COALESCE(t.bbox_y,0)/2) <= " + (sp.y1 + pad));
    return raw.map(function (w) {
      var mid = _trueMidpoint(bdb, w.g, { x: w.x, y: w.y, z: w.z, rx: w.rx, ry: w.ry, rot: w.rot }, geoDb);
      return { x: mid.verified ? mid.x : w.x, y: mid.verified ? mid.y : w.y, bx: w.bx, by_: w.by_,
        z: w.z, bz: w.bz };
    });
  }
  function _snapToWall(spWalls, sp, pos, halfDepth) {
    var best = null, bestD = Infinity;
    spWalls.forEach(function (w) {
      // the wall must EXIST at the fixture's mounting height — a downstand/bulkhead segment
      // whose z-band misses the fixture is not a mount (W3 finding: switches snapped to
      // above-door wall segments that stop 1.5m over their heads).
      if (w.bz > 0 && (pos[2] < w.z - w.bz / 2 - 0.05 || pos[2] > w.z + w.bz / 2 + 0.05)) return;
      var dx = Math.max(Math.abs(pos[0] - w.x) - w.bx / 2, 0);
      var dy = Math.max(Math.abs(pos[1] - w.y) - w.by_ / 2, 0);
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < bestD) { bestD = d; best = w; }
    });
    // No wall in reach of the rule's anchor point = the rule anchored to an OPEN boundary
    // (open-plan edge). A wall-mounted device still needs A wall: relocate to the nearest
    // REAL z-valid wall of the room (any distance inside it), reported via moved. Refuse
    // only when the room has no z-valid wall at all — never an invented mount.
    if (!best) return { snapped: false, pos: pos, yaw: null };
    var moved = bestD > _SNAP_REACH ? bestD : 0;
    var cx = (sp.x0 + sp.x1) / 2, cy = (sp.y0 + sp.y1) / 2;
    var standoff = (halfDepth || 0.05) + 0.01;
    var p = pos.slice(), yaw;
    if (best.bx >= best.by_) {                       // wall runs along X → mount on a ±Y face
      var faceY = (cy >= best.y) ? (best.y + best.by_ / 2) : (best.y - best.by_ / 2);
      var dirY = (cy >= best.y) ? 1 : -1;
      p[1] = faceY + dirY * standoff;
      p[0] = Math.min(Math.max(p[0], Math.max(best.x - best.bx / 2, sp.x0)), Math.min(best.x + best.bx / 2, sp.x1));
      yaw = dirY > 0 ? Math.PI / 2 : -Math.PI / 2;
    } else {                                          // wall runs along Y → mount on a ±X face
      var faceX = (cx >= best.x) ? (best.x + best.bx / 2) : (best.x - best.bx / 2);
      var dirX = (cx >= best.x) ? 1 : -1;
      p[0] = faceX + dirX * standoff;
      p[1] = Math.min(Math.max(p[1], Math.max(best.y - best.by_ / 2, sp.y0)), Math.min(best.y + best.by_ / 2, sp.y1));
      yaw = dirX > 0 ? 0 : Math.PI;
    }
    p[0] = Math.min(Math.max(p[0], sp.x0 + 0.02), sp.x1 - 0.02);
    p[1] = Math.min(Math.max(p[1], sp.y0 + 0.02), sp.y1 - 0.02);
    return { snapped: true, pos: p, yaw: yaw, moved: moved };
  }

  // Place one discipline's scheduled devices into every REAL space (or one space via
  // opts.spaceGuid). Returns { placements, spaces, skippedSpaces, refused } — refused =
  // LOD400-law refusals (no real mesh), honest and counted, never substituted.
  // §SCHED-SOURCE §3.9: a federated building carries the same room once per discipline model. One physical room is served once. Same box = plan corners and floor within SPACE_SAME_M;
  // a copy that can be typed is kept over one that cannot. A building whose rooms are all different keeps its list untouched, in order.
  var SPACE_SAME_M = 0.25;
  var ROOM_ONLY_SHARE = 0.5;   // §ROOM-ONLY (DISC_WALK_SCHEDULE_SOURCE.md §7): "most rooms known" = at least half of the spaces served
  function _oneRoomPerBox(disc, all) {
    if (all.length < 2) return all;
    var keep = [], same = function (a, b) { return Math.abs(a.x0 - b.x0) <= SPACE_SAME_M && Math.abs(a.x1 - b.x1) <= SPACE_SAME_M && Math.abs(a.y0 - b.y0) <= SPACE_SAME_M && Math.abs(a.y1 - b.y1) <= SPACE_SAME_M && Math.abs(a.z0 - b.z0) <= SPACE_SAME_M; };
    all.forEach(function (s) {
      for (var i = 0; i < keep.length; i++) if (same(keep[i], s)) { if (!_spaceTypeFor(disc, keep[i]) && _spaceTypeFor(disc, s)) keep[i] = s; return; }
      keep.push(s);
    });
    if (keep.length < all.length) console.log(TAG + ' §DW-SPACE-ONE-ROOM disc=' + disc + ' rows=' + all.length + ' rooms=' + keep.length + ' (the same room in several federated models is served once)');
    return keep;
  }
  // §L66 (prompts/DXF2BIM_MODELLER_LANE.md): a device the drawing already shows is not placed again. The pairs (device_id -> drawn IFC class + PredefinedType)
  // are rules data (rule_device_drawn, patches/<rules>.sql); the drawn elements are the building DB's own rows (elements_meta + element_predefined_type, the
  // extractor's §ELEMENT_PREDEFINED). -> { map: {device: {'Class|TYPE': 1}}, rows: [{g, k, x, y, z, used}] } or { none: why }
  function _drawnCounts(disc, schedDb, bdb) {
    var prim = _dbFor(disc), rdb = _hasTable(schedDb, 'rule_device_drawn') ? schedDb : (prim && _hasTable(prim, 'rule_device_drawn') ? prim : null);
    if (!rdb) return { none: 'no rule_device_drawn in the rules DB' };
    if (!_hasTable(bdb, 'element_predefined_type')) return { none: 'the building DB states no PredefinedType (no element_predefined_type)' };
    var map = {}; _rows(rdb, 'SELECT device_id d, ifc_class c, predefined_type p FROM rule_device_drawn').forEach(function (r) { (map[r.d] = map[r.d] || {})[r.c + '|' + String(r.p).toUpperCase()] = 1; });
    var pos = _hasTable(bdb, 'element_world_bbox') ? 'b.minZ z, (b.minX + b.maxX) / 2 x, (b.minY + b.maxY) / 2 y FROM element_predefined_type t JOIN elements_meta m ON m.guid = t.guid JOIN element_world_bbox b ON b.guid = t.guid'
      : 't2.center_z z, t2.center_x x, t2.center_y y FROM element_predefined_type t JOIN elements_meta m ON m.guid = t.guid JOIN element_transforms t2 ON t2.guid = t.guid';
    var rows = _rows(bdb, 'SELECT t.guid g, m.ifc_class c, t.predefined_type p, ' + pos).map(function (r) { return { g: r.g, k: r.c + '|' + String(r.p).toUpperCase(), x: r.x, y: r.y, z: r.z, used: false }; });
    return { map: map, rows: rows };
  }
  function placeSchedule(disc, bdb, opts) {
    opts = opts || {};
    var schedDb = _schedDbFor(disc), fromSource = schedDb !== _dbFor(disc);
    if (!_hasSchedule(schedDb)) {
      return { placements: [], spaces: -1, spacesUsed: 0, skippedSpaces: [], refused: {},
        noRules: 'rules DB has no rule_space_schedule (run build/project_rule_space_schedule.py)' };
    }
    var orderQty = (opts.orderQty == null) ? 99 : opts.orderQty;
    var all = spacesOf(bdb);
    if (opts.spaceGuid) all = all.filter(function (s) { return s.guid === opts.spaceGuid; });
    all = _oneRoomPerBox(disc, all);
    // §W7-COLLISION cross-disc coordination: opts.avoid = prior discs' placements. Checked in FULL
    // (not per-space): adjacent space bboxes overlap (Hallway×Stair), so a same-space scan misses
    // real cross-space overlaps.
    var avoidAll = opts.avoid || [];
    var out = [], refused = {}, skipped = [], used = 0, typed = { exact: 0, alias: 0, word: 0, geometry: 0, none: 0, ambiguous: 0, typedNoSchedule: 0 }, served = [];
    var DR = _drawnCounts(disc, schedDb, bdb), drawnN = 0;   // §L66
    if (DR.none) console.log(TAG + ' §SCHED-DRAWN none disc=' + disc + ' (' + DR.none + ')');
    var schedYawN = 0, schedYawMeshN = 0;             // §SCHED-YAW: wall-anchored devices given a mesh-frame yaw (of which: frame measured off the mesh)
    all.forEach(function (sp) {
      var stype = _spaceTypeFor(disc, sp);
      typed[_spaceTypeHow] = (typed[_spaceTypeHow] || 0) + 1; if (_spaceTypeAmbiguous) typed.ambiguous++;
      if (!stype) { skipped.push(sp.label); return; }
      var sched = _rows(schedDb, "SELECT * FROM rule_space_schedule WHERE disc='" + _esc(disc) +
        "' AND space_type_id='" + _esc(stype) + "'");
      if (!sched.length) { typed.typedNoSchedule++; return; }
      used++; served.push(sp);
      var area = (sp.x1 - sp.x0) * (sp.y1 - sp.y0);
      var perAxisCount = {};                          // co-location spreader (Java GAP-10 port)
      var spWalls = null;                             // real walls near this space (lazy, once)
      var spaceStart = out.length;                    // §W7-COLLISION: this space's own placements
      sched.forEach(function (e) {
        var qty = _resolveQty(orderQty, e, area);
        if (qty > 0 && DR.map && DR.map[e.device_id]) {   // §L66 the drawn ones in this room count as placed, each once
          var want = DR.map[e.device_id], got = DR.rows.filter(function (r) { return !r.used && want[r.k] && r.x >= sp.x0 && r.x <= sp.x1 && r.y >= sp.y0 && r.y <= sp.y1 && r.z >= sp.z0 - 0.1 && r.z < sp.z1; }).slice(0, qty);
          if (got.length) { got.forEach(function (r) { r.used = true; }); drawnN += got.length;
            console.log(TAG + ' §SCHED-DRAWN disc=' + disc + ' device=' + e.device_id + ' space=' + sp.label + ' drawn=' + got.length + ' qty ' + qty + '->' + (qty - got.length) + ' [' + got.map(function (r) { return r.k; }).join(',') + ']');
            qty -= got.length; }
        }
        if (qty <= 0) return;
        if (!e.geometry_hash) {                       // LOD400 LAW: no real mesh → REFUSE
          refused[e.device_id] = (refused[e.device_id] || 0) + qty;
          console.log(TAG + ' §LOD400-REFUSE ' + disc + '/' + e.device_id + ' ×' + qty + ' in ' +
            sp.label + ' — no real mesh in the catalog; refused, never a fallback shape');
          return;
        }
        var base = _schedBasePos(sp, e);
        var hz = (e.dim_z_m || 0.1) / 2;
        var wallAnchored = (e.x_ref === 'MIN' || e.x_ref === 'MAX' || e.y_ref === 'MIN' || e.y_ref === 'MAX');
        for (var i = 0; i < qty; i++) {
          var pos = (qty === 1) ? base.slice() : _schedDistribute(sp, base, i, qty, e);
          var yaw = _schedFacing(e);
          if (wallAnchored) {                          // W3 finding: mount on a REAL wall face,
            if (spWalls === null) spWalls = _spaceWalls(bdb, sp, opts.geoDb);   // not the space bbox edge
            var snap = _snapToWall(spWalls, sp, pos, (e.dim_y_m || e.dim_x_m || 0.1) / 2);
            if (snap.snapped) {
              pos = snap.pos; yaw = snap.yaw;
              if (snap.moved) console.log(TAG + ' §SCHED-RELOC ' + disc + '/' + e.device_id + ' in ' +
                sp.label + ' — rule anchored to an OPEN boundary; mounted on the nearest REAL wall ' +
                snap.moved.toFixed(2) + 'm away (real geometry, never an invented mount)');
            } else console.log(TAG + ' §SCHED-NOWALL ' + disc + '/' + e.device_id + ' in ' + sp.label +
              ' — room has no z-valid real wall; kept rule position (never an invented wall)');
          }
          if (e.host_surface === 'FLOOR') pos[2] += hz;      // W-FRIDGE-Z: bottom on floor
          // co-located same-position devices (e.g. two CEILING_CENTER classes): spread by the
          // measured code spacing (rule_code_spacing max_spacing/2), 0.5m fallback — Java GAP-10.
          var key = pos[0].toFixed(2) + '_' + pos[1].toFixed(2) + '_' + pos[2].toFixed(2);
          var idx = (perAxisCount[key] = (perAxisCount[key] || 0) + 1) - 1;
          if (idx > 0) {
            var spc = _rows(schedDb, "SELECT max_spacing_m m FROM rule_code_spacing WHERE " +
              "element_type='" + _esc(e.device_id) + "' AND (space_type='" + _esc(stype) + "' OR space_type='ANY') " +
              "ORDER BY CASE WHEN space_type='" + _esc(stype) + "' THEN 0 ELSE 1 END LIMIT 1");
            var step = (spc.length && spc[0].m > 0) ? spc[0].m / 2 : 0.5;
            if ((sp.x1 - sp.x0) >= (sp.y1 - sp.y0)) pos[0] = Math.min(pos[0] + idx * step, sp.x1 - 0.05);
            else pos[1] = Math.min(pos[1] + idx * step, sp.y1 - 0.05);
          }
          // §W7-COLLISION (BIMEyes item 3, found by the pairwise check 2026-07-10): the code-spacing
          // step alone doesn't clear WIDE co-located devices (CEILING_FAN 1.2m × 0.5m step → 48 real
          // bbox overlaps), and separate per-disc walks can't see each other (fan×diffuser, outlet×
          // sink). Every device slides in 0.1m steps until its MEASURED bbox clears (a) fixtures
          // already placed in this space this walk and (b) the caller-passed `opts.avoid` list
          // (prior discs' placements — cross-disc coordination). Direction: wall-anchored devices
          // slide ALONG their wall run (yaw+90°, staying mounted); free devices along the room's
          // spread axis. Dims are measured; the Java code-spacing base/step semantics are unchanged.
          var dirx, diry;
          if (wallAnchored) { dirx = Math.cos((yaw || 0) + Math.PI / 2); diry = Math.sin((yaw || 0) + Math.PI / 2); }
          else if ((sp.x1 - sp.x0) >= (sp.y1 - sp.y0)) { dirx = 1; diry = 0; } else { dirx = 0; diry = 1; }
          function _clashAt(px, py, pz2) {
            var q, o;
            for (q = 0; q < out.length; q++) {
              o = out[q];
              if (Math.abs(pz2 - o.z) >= ((e.dim_z_m || 0.2) + (o.bz || 0.2)) / 2) continue;
              if (Math.abs(px - o.x) < ((e.dim_x_m || 0.2) + (o.bx || 0.2)) / 2 &&
                  Math.abs(py - o.y) < ((e.dim_y_m || 0.2) + (o.by || 0.2)) / 2) return true;
            }
            for (q = 0; q < avoidAll.length; q++) {
              o = avoidAll[q];
              if (Math.abs(pz2 - o.z) >= ((e.dim_z_m || 0.2) + (o.bz || 0.2)) / 2) continue;
              if (Math.abs(px - o.x) < ((e.dim_x_m || 0.2) + (o.bx || 0.2)) / 2 &&
                  Math.abs(py - o.y) < ((e.dim_y_m || 0.2) + (o.by || 0.2)) / 2) return true;
            }
            return false;
          }
          var basePos = pos.slice(), movedClear = 0, cleared = !_clashAt(pos[0], pos[1], pos[2]);
          [1, -1].forEach(function (sgn) {                     // try +dir first, then −dir from base
            if (cleared) return;
            pos[0] = basePos[0]; pos[1] = basePos[1];
            for (var guard = 0; guard < 200; guard++) {
              var nxp = Math.min(Math.max(pos[0] + 0.1 * sgn * dirx, sp.x0 + 0.05), sp.x1 - 0.05);
              var nyp = Math.min(Math.max(pos[1] + 0.1 * sgn * diry, sp.y0 + 0.05), sp.y1 - 0.05);
              if (Math.abs(nxp - pos[0]) < 1e-9 && Math.abs(nyp - pos[1]) < 1e-9) break;   // clamped
              pos[0] = nxp; pos[1] = nyp; movedClear += 0.1;
              if (!_clashAt(pos[0], pos[1], pos[2])) { cleared = true; break; }
            }
          });
          if (!cleared) { pos[0] = basePos[0]; pos[1] = basePos[1]; console.log(TAG + ' §SCHED-CLASH ' + disc + '/' + e.device_id + ' in ' + sp.label + ' — no clear position in this space (kept rule position, residual overlap reported)'); }
          else if (movedClear > 0.05) console.log(TAG + ' §SCHED-CLEAR ' + disc + '/' + e.device_id + ' in ' +
            sp.label + ' — slid to clear a co-located fixture bbox' + (wallAnchored ? ' (along its wall run)' : ''));
          // §SCHED-YAW (2026-09-30, W-DW-ROT-UNITS re-point): every consumer of a walked placement reads `yaw` (radians —
          // _renderDiscWalk makeRotationZ(p.yaw), _commitDiscWalk placement.rot = p.yaw·180/π), but this path wrote its
          // facing to `rot` only, so all 102 Duplex ELEC fixtures were drawn AND signed at 0° (measured 2026-09-30).
          // `yaw` here is the facing (the wall normal INTO the room, _snapToWall/_schedFacing) re-expressed in the mesh's
          // own frame: the mesh's thin horizontal axis is its depth (MEASURED from the geo buffer — Duplex receptacle
          // 031416… is 0.0587 deep on local X, 23c614…/4730c9… 0.0587 deep on local Y — else the rule's own dims), and that
          // axis is what turns onto the normal: thin X → yaw = facing, thin Y → yaw = facing − π/2. Only wall-anchored
          // devices carry it; a ceiling/floor device has no wall to face and stays unrotated (never an invented turn).
          var meshYaw = null;
          if (wallAnchored && yaw != null) {
            var ext = _meshLocalXY(opts.geoDb || bdb, e.geometry_hash) || { dx: e.dim_x_m || 0, dy: e.dim_y_m || 0, src: 'rule-dims' };
            meshYaw = (ext.dx > 0 && ext.dy > 0 && ext.dy < ext.dx) ? yaw - Math.PI / 2 : yaw;
            schedYawN++; if (ext.src !== 'rule-dims') schedYawMeshN++;
          }
          out.push({ disc: disc, ifc_class: 'IfcFlowTerminal', device: e.device_id,
            x: pos[0], y: pos[1], z: pos[2], storey: sp.storey, spaceGuid: sp.guid,
            space: sp.label, rot: yaw, yaw: meshYaw == null ? undefined : meshYaw, face: (meshYaw != null && yaw != null) ? [Math.cos(yaw), Math.sin(yaw), 0] : undefined,
            bx: e.dim_x_m || null, by: e.dim_y_m || null, bz: e.dim_z_m || null,
            geometry_hash: e.geometry_hash, element_name: e.element_name,
            prim: _primFor('IfcFlowTerminal'),
            prov: 'sched:space-schedule:' + e.placement_rule, src: e.standard || '' });
        }
      });
    });
    if (DR.map) console.log(TAG + ' §SCHED-DRAWN-TOTAL disc=' + disc + ' counted=' + drawnN + ' of drawn mapped rows=' + DR.rows.filter(function (r) { return Object.keys(DR.map).some(function (d) { return DR.map[d][r.k]; }); }).length + ' (a device the drawing shows is not placed again)');
    if (schedYawN) console.log(TAG + ' §SCHED-YAW disc=' + disc + ' wallAnchored=' + schedYawN + ' meshFrameMeasured=' + schedYawMeshN +
      ' ruleDims=' + (schedYawN - schedYawMeshN) + ' (facing → mesh-frame yaw; every consumer reads placement.yaw)');
    console.log(TAG + ' §DW-SPACE-TYPE disc=' + disc + ' spaces=' + all.length + ' exact=' + typed.exact + ' alias=' + typed.alias + ' word=' + typed.word + ' geometry=' + typed.geometry +
      ' none=' + typed.none + ' ambiguous=' + typed.ambiguous + ' typedNoSchedule=' + typed.typedNoSchedule + ' left=' + JSON.stringify(skipped.filter(function (v, i) { return skipped.indexOf(v) === i; }).slice(0, 12)) +
      (!all.length ? ' VACUOUS: no spaces' : typed.none === all.length ? ' INCONCLUSIVE: no space typed' : ''));
    if (fromSource) {
      out.forEach(function (p) { p.schedFrom = schedDb._dwFile || 'schedule source'; });
      console.log(TAG + ' §DW-SCHED-SOURCE disc=' + disc + ' primary=' + (_dbFor(disc)._dwFile || _loadedFile || '?') + ' schedule=' + (schedDb._dwFile || '?') + ' spaces=' + all.length + ' served=' + used + ' (projected rows, not measured on this class)');
    }
    return { placements: out, spaces: all.length, spacesUsed: used, skippedSpaces: skipped, refused: refused, spaceTypes: typed, fromSource: fromSource, served: served };
  }

  // ── §NOSPACES (item 2, RESUME_DISC_WALKER_ENVELOPE_BOUND.md, 2026-07-10): measured-band placement
  // for buildings with NO real IfcSpace rows (Terminal-class). Each rule_placement row IS the zone: its
  // ABSOLUTE measured z-band + n_measured + src_storey_area_m2. Count = n_measured × bandArea/srcArea
  // (the walked building's own rules ⇒ ratio≈1; envelope is the ceiling, §DW-CAP style). Position =
  // envelope-bound grid cells from real ARC elements whose vertical EXTENT intersects the band (true
  // geometric overlap, no invented pad); pitch = the row's own measured mean spacing √(srcArea/n);
  // z = the measured band midpoint. ANTI-CHEAT: the cell query EXCLUDES every rules-generatable class
  // (derived from rule_placement itself, no hand list) — the walker never consults MEP rows even when
  // the caller hands it a full extraction. LOD400 law (WalkerDoctrine §11): each class carries its
  // MINED dominant real mesh hash (rule_mesh_binding, projected by build/project_rule_mesh_binding.py)
  // or the whole class REFUSEs — never a fallback shape.
  // ── §ROOF-PATTERN (row 8, bim-compiler prompts/Modeller/NEXT_0926/SPEC_ROW8_ROOF_PERELEMENT.md, 2026-09-26):
  // a TESSELLATING class is one whose mined unit tiles its source area contiguously —
  //   fill = bbox_dx · bbox_dy · n_measured / src_storey_area_m2 ≥ TESS_FILL   (roof/IfcPlate 0.90; every MEP row ≪ 0.5)
  // — derived from the row's own measured numbers, never a class whitelist. Such a class has NO measured surface in
  // the substrate other than its own element array: MEASURED on Terminal, the canopy is z=f(x,y) (1-D strip profile
  // residual 1.16 m, quadric 1.29 m, the two IfcRoof rows sit 14 m below it), so the band fill below put 10,584 boxes
  // at the flat band-mid z — RMS 2.63 m to the real plates, −68 % count, and 331 fabricated plates on Clinic's glazing.
  // A tessellating row therefore walks PER ELEMENT on the building's OWN measured array (the same input
  // swDeriveTessellation(plates) has always taken) — after MEASURING that it IS an array: modal-unit share, 3-D
  // nearest-neighbour cadence + cv, checked against the rule's mined unit/spacing. Not arrayed (HHS/Clinic glazing
  // panels, cv 0.32/1.25) or absent → REFUSE, never the fill: "represent as one surface, never fabricate a fake array"
  // (red1 2026-06-27). Returns null for a non-tessellating row (caller keeps its byte-identical path).
  var TESS_FILL = 0.5;
  // ── §12 (prompts/DISC_WALK_BAND_NO_HOST.md, owner 2026-11-09 "Re-anchor + host"): a band row borrowed from ANOTHER building keeps that building's
  // storey ladder. When the rules DB states its source floors (rule_storey_floor, from the self-heal patch) and a row's scope names a storey this building
  // does not have, the row is re-anchored by ORDER: source storey k above ground -> this building's storey group k above ground, keeping its height above
  // its own floor. Groups: this building's stated storey elevations, neighbours closer than half the source's smallest floor-to-floor height are one level
  // (data-derived). Ground: the source's lowest floor; the target group nearest elevation 0.000 (the project datum). Null = rule off, today's path.
  function window12aOff() { return !!((typeof globalThis !== 'undefined' && globalThis.__dw12aOff) || (ROOT && ROOT.__dw12aOff)); }   // §12a red control for W-BAND-REANCHOR R6 only (pre-§12a target ladder)
  function _reanchorCtx(disc, db, bdb, rows) {
    if (!_hasTable(db, 'rule_storey_floor')) { console.log(TAG + ' §BAND-REANCHOR ' + disc + ' off reason=no-source-floors (no rule_storey_floor in the rules DB)'); return null; }
    var base = function (s) { return String(s || '').split(' (')[0].trim(); };
    var parts = function (b) { var a = b.split(/\s*[\/+]\s*/); return a.map(function (n, i) { return i === 0 ? n : (/^\d+$/.test(n) ? a[0].replace(/\d+$/, n) : n); }).filter(Boolean); };
    var mine = {}; _rows(bdb, 'SELECT DISTINCT storey s FROM elements_meta WHERE storey IS NOT NULL').forEach(function (r) { mine[r.s] = 1; });
    var elev = _hasTable(bdb, 'storey_elevation') ? _rows(bdb, 'SELECT name, placement_z_m z FROM storey_elevation WHERE placement_z_m IS NOT NULL') : [];
    elev.forEach(function (r) { mine[r.name] = 1; });
    var foreign = rows.filter(function (r) { return parts(base(r.storey_scope)).every(function (n) { return !mine[n]; }); });
    if (!foreign.length) { console.log(TAG + ' §BAND-REANCHOR ' + disc + ' off reason=own-storeys (every row names a storey of this building)'); return null; }
    if (!elev.length) { console.log(TAG + ' §BAND-REANCHOR ' + disc + ' off reason=no-target-elevations (no storey_elevation rows)'); return null; }
    var floors = {}; _rows(db, 'SELECT storey, floor_z FROM rule_storey_floor').forEach(function (r) { floors[r.storey] = +r.floor_z; });
    var named = {}; foreign.forEach(function (r) { parts(base(r.storey_scope)).forEach(function (n) { if (floors[n] != null) named[n] = floors[n]; }); });
    var src = Object.keys(named).map(function (n) { return { name: n, z: named[n] }; }).sort(function (a, b) { return a.z - b.z; });
    if (!src.length) { console.log(TAG + ' §BAND-REANCHOR ' + disc + ' off reason=no-source-floor-for-these-rows'); return null; }
    var f2f = []; for (var i = 1; i < src.length; i++) if (src[i].z - src[i - 1].z > 0) f2f.push(src[i].z - src[i - 1].z);
    var tol = f2f.length ? Math.min.apply(null, f2f) / 2 : 0;   // single source floor: no grouping (each stated storey its own level), logged as tol=0
    var es = elev.map(function (r) { return { name: r.name, z: +r.z }; }).sort(function (a, b) { return a.z - b.z; }), groups = [];
    es.forEach(function (e) { var g = groups[groups.length - 1]; if (g && e.z - g.zHi < tol) { g.names.push(e.name); g.zHi = e.z; } else groups.push({ names: [e.name], z: e.z, zHi: e.z }); });
    // §12a (owner 2026-11-09 "Contains a slab"): a target level is a FLOOR only if one of its storeys contains an IfcSlab (the IFC's
    // own containment, no number). Declared reference levels (top of wall / parapet / a tall element) are dropped, logged notFloor.
    var slabSt = {}; _rows(bdb, "SELECT DISTINCT storey s FROM elements_meta WHERE ifc_class='IfcSlab' AND storey IS NOT NULL").forEach(function (r) { slabSt[r.s] = 1; });
    var notFloor = groups.filter(function (g) { return !g.names.some(function (n) { return slabSt[n]; }); });
    if (window12aOff()) notFloor = [];
    groups = groups.filter(function (g) { return notFloor.indexOf(g) < 0; });
    var g0 = 0, best = Infinity; groups.forEach(function (g, k) { var d = (g.z <= 0 && g.zHi >= 0) ? 0 : Math.min(Math.abs(g.z), Math.abs(g.zHi)); if (d < best) { best = d; g0 = k; } });
    var map = {}; src.forEach(function (s, k) { var g = groups[g0 + k]; map[s.name] = g ? { tgt: g.names[0], tgtFloor: g.z, names: g.names } : null; });
    console.log(TAG + ' §BAND-REANCHOR ' + disc + ' rulesDb=' + (db._dwFile || '?') + ' foreignRows=' + foreign.length + ' tol=' + tol.toFixed(3) + ' sourceFloors=[' + src.map(function (s) { return s.name + ':' + s.z; }).join(', ') +
      '] targetGroups=[' + groups.map(function (g, k) { return (k === g0 ? 'GROUND ' : '') + g.z + '..' + g.zHi + ':' + g.names.join('/'); }).join(' | ') + '] notFloor=[' +
      notFloor.map(function (g) { return g.z + '..' + g.zHi + ':' + g.names.join('/'); }).join(' | ') + '] map={' + src.map(function (s) { return s.name + '->' + (map[s.name] ? map[s.name].tgt + '@' + map[s.name].tgtFloor : 'none'); }).join(', ') + '}');
    return { tol: tol, map: map, forRow: function (r) {
      var b = base(r.storey_scope), ps = parts(b);
      if (!ps.every(function (n) { return !mine[n]; })) return null;   // names a storey of this building: today's path
      if (ps.length > 1) return { skip: 'multi', why: 'multi-storey scope: no single floor to re-anchor to' };
      if (named[b] == null) return { skip: 'noFloor', why: 'no source floor stated: today\'s path', passthrough: true };
      var m = map[b]; if (!m) return { skip: 'noTarget', why: 'no storey of this building at that order' };
      return { src: b, srcFloor: named[b], tgt: m.tgt, tgtFloor: m.tgtFloor, to: [m.tgtFloor + (r.z_band_lo - named[b]), m.tgtFloor + (r.z_band_hi - named[b])] };
    } };
  }
  function _arrayMeasure(els, cell) {
    var hist = {}; els.forEach(function (e) { var k = (+e.bx).toFixed(2) + 'x' + (+e.by_).toFixed(2) + 'x' + (+e.bz).toFixed(2); hist[k] = (hist[k] || 0) + 1; });
    var mk = Object.keys(hist).sort(function (a, b) { return hist[b] - hist[a]; })[0], mu = mk.split('x').map(Number);
    var grid = {}; els.forEach(function (e, i) { var k = Math.floor(e.x / cell) + ',' + Math.floor(e.y / cell) + ',' + Math.floor(e.z / cell); (grid[k] = grid[k] || []).push(i); });
    var ds = [], found = 0;
    els.forEach(function (e, i) {
      var cx = Math.floor(e.x / cell), cy = Math.floor(e.y / cell), cz = Math.floor(e.z / cell), best = Infinity;
      for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) for (var dz = -1; dz <= 1; dz++) {
        var b = grid[(cx + dx) + ',' + (cy + dy) + ',' + (cz + dz)]; if (!b) continue;
        for (var j = 0; j < b.length; j++) { if (b[j] === i) continue; var o = els[b[j]];
          var d = Math.sqrt((o.x - e.x) * (o.x - e.x) + (o.y - e.y) * (o.y - e.y) + (o.z - e.z) * (o.z - e.z)); if (d < best) best = d; }
      }
      if (isFinite(best)) { ds.push(best); found++; }
    });
    var nn = _med(ds), mean = ds.length ? ds.reduce(function (s, v) { return s + v; }, 0) / ds.length : NaN;
    var sd = ds.length ? Math.sqrt(ds.reduce(function (s, v) { return s + (v - mean) * (v - mean); }, 0) / ds.length) : NaN;
    var ux = {}; els.forEach(function (e) { ux[(+e.x).toFixed(3)] = 1; });
    var xs = Object.keys(ux).map(Number).sort(function (a, b) { return a - b; }), dh = {};
    for (var i = 1; i < xs.length; i++) { var dk = (xs[i] - xs[i - 1]).toFixed(3); dh[dk] = (dh[dk] || 0) + 1; }
    var sx = xs.length > 1 ? Number(Object.keys(dh).sort(function (a, b) { return dh[b] - dh[a]; })[0]) : 0;
    return { unit: { bx: mu[0], by: mu[1], bz: mu[2] }, share: hist[mk] / els.length, nn: nn, cv: (mean > 0 ? sd / mean : NaN),
             nnFound: found / els.length, sx: sx, uniqueX: xs.length };
  }
  function _tessellatingWalk(disc, r, bdb, ghash) {
    if (!(r.bbox_dx > 0 && r.bbox_dy > 0 && r.n_measured > 0 && r.src_storey_area_m2 > 0)) return null;
    var fill = r.bbox_dx * r.bbox_dy * r.n_measured / r.src_storey_area_m2;
    if (fill < TESS_FILL) return null;
    var tag = disc + '/' + r.ifc_class, pad = r.bbox_dz > 0 ? r.bbox_dz : 0;
    var bandTxt = '[' + r.z_band_lo.toFixed(2) + ',' + r.z_band_hi.toFixed(2) + ']';
    var hasInst = _rows(bdb, "SELECT 1 FROM sqlite_master WHERE type='table' AND name='element_instances'").length > 0;
    var els = _rows(bdb, 'SELECT m.guid guid, t.center_x x, t.center_y y, t.center_z z, t.bbox_x bx, t.bbox_y by_, t.bbox_z bz' +
      (hasInst ? ', ei.geometry_hash gh' : ', NULL gh') + ' FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid' +
      (hasInst ? ' LEFT JOIN element_instances ei ON ei.guid = m.guid' : '') +
      " WHERE m.ifc_class='" + _esc(r.ifc_class) + "' AND t.center_z >= " + (r.z_band_lo - pad) + ' AND t.center_z <= ' + (r.z_band_hi + pad));
    console.log(TAG + ' §DW-TESSELLATE ' + tag + ' fill=' + fill.toFixed(2) + ' (unit ' + r.bbox_dx.toFixed(2) + '×' + r.bbox_dy.toFixed(2) +
      ' × n ' + r.n_measured + ' / ' + r.src_storey_area_m2.toFixed(0) + ' m² ≥ ' + TESS_FILL + ') → per-element on the measured array; rows of ' +
      r.ifc_class + ' in band' + bandTxt + '=' + els.length);
    if (!els.length) {
      console.log(TAG + ' §ROOF-PATTERN-NOPLATES ' + tag + ' band=' + bandTxt + ' 0 rows → REFUSE (a tessellating class has no other measured surface; never the band fill)');
      return { placements: [], refused: 'no ' + r.ifc_class + ' rows in band' };
    }
    var m = _arrayMeasure(els, 1.0);
    var fine = Math.min(r.spacing_x_m > 0 ? r.spacing_x_m : Infinity, r.spacing_y_m > 0 ? r.spacing_y_m : Infinity);
    function within(a, b, tol) { return b > 0 && a > 0 && Math.abs(a - b) / b <= tol; }
    var ok = m.share >= 0.5 && m.nnFound >= 0.5 && within(m.unit.bx, r.bbox_dx, 0.2) && within(m.unit.by, r.bbox_dy, 0.2) &&
      (!(r.bbox_dz > 0) || within(m.unit.bz, r.bbox_dz, 0.2)) && (!isFinite(fine) || within(m.nn, fine, 0.2)) && m.cv <= 0.10;
    var desc = 'n=' + els.length + ' unit=' + m.unit.bx.toFixed(2) + '×' + m.unit.by.toFixed(2) + '×' + m.unit.bz.toFixed(2) +
      ' share=' + (m.share * 100).toFixed(1) + '% nn=' + (isFinite(m.nn) ? m.nn.toFixed(3) : 'NaN') + ' cv=' + (isFinite(m.cv) ? m.cv.toFixed(3) : 'NaN') +
      ' nnFound=' + (m.nnFound * 100).toFixed(0) + '% sx=' + m.sx.toFixed(3) + ' uniqueX=' + m.uniqueX;
    var ruleTxt = 'rule unit ' + r.bbox_dx.toFixed(2) + '×' + r.bbox_dy.toFixed(2) + '×' + (r.bbox_dz || 0).toFixed(2) + ' spacing ' + (isFinite(fine) ? fine : '-');
    if (!ok) {
      console.log(TAG + ' §ROOF-PATTERN-REFUSE ' + tag + ' ' + desc + ' vs ' + ruleTxt + ' — irregular/non-arrayed: represent as one surface, never a fake array');
      return { placements: [], refused: 'not an array of the rule unit' };
    }
    // §ROOF-PATTERN-PRESENT (review 2026-09-26): the measured array IS the building's own IfcPlate rows, which the ARC seed has
    // already committed (seedArc seeds discipline='ARC' — all 33,324 on Terminal). Re-placing them would sign an exact second
    // copy (RMS 0 by identity, 33k duplicate rows) — not generation. Nothing to generate: report it, place nothing.
    console.log(TAG + ' §ROOF-PATTERN-PRESENT ' + tag + ' ' + desc + ' vs ' + ruleTxt + ' → the building already carries this array (' +
      els.length + ' real ' + r.ifc_class + ', seeded with the ARC) — nothing to generate, 0 placed');
    return { placements: [], refused: 'already present: ' + els.length + ' real ' + r.ifc_class + ' form the measured array — nothing to generate', present: els.length };
  }
  function placeMeasured(disc, bdb, opts) {
    var db = _dbFor(disc);
    if (!_rows(db, "SELECT 1 FROM sqlite_master WHERE type='table' AND name='rule_placement'").length)
      return { noRules: 'rules DB has no rule_placement' };
    var rows = _rows(db, "SELECT * FROM rule_placement WHERE disc='" + _esc(disc) +
      "' AND n_measured>0 AND z_band_lo IS NOT NULL AND z_band_hi IS NOT NULL AND src_storey_area_m2>0");
    if (!rows.length) return { noRules: 'no measured z-band rule_placement rows for ' + disc };
    var bind = {}, verdicts = [];
    var bandMid = {}, bandMidMoved = 0;   // §BAND-MIDPOINT: per-guid corrected midpoints for this walk (+ how many moved >0.5 m)
    if (_rows(db, "SELECT 1 FROM sqlite_master WHERE type='table' AND name='rule_mesh_binding'").length)
      _rows(db, "SELECT ifc_class, geometry_hash FROM rule_mesh_binding WHERE disc='" + _esc(disc) + "'")
        .forEach(function (b) { bind[b.ifc_class] = b.geometry_hash; });
    // §BAND-MIX (bim-compiler prompts/MODELLER_MASTER.md, the Q9 ruling): the mesh mix of a row's own recorded source elements (rule_placement_mix, mined by
    //   build/project_rule_placement_mix.py, shipped as patches/<rules>.sql). Used only for a DEVICE row with no rule_mesh_binding mesh; always provisional.
    var mixOf = {};
    if (_rows(db, "SELECT 1 FROM sqlite_master WHERE type='table' AND name='rule_placement_mix'").length)
      _rows(db, "SELECT ifc_class, storey_scope, geometry_hash, k, n, src_guid, bbox_dx, bbox_dy, bbox_dz FROM rule_placement_mix WHERE disc='" + _esc(disc) + "' ORDER BY ifc_class, storey_scope, k DESC, geometry_hash")
        .forEach(function (m) { var key = m.ifc_class + '|' + m.storey_scope; (mixOf[key] = mixOf[key] || []).push(m); });
    var genCls = _rows(db, 'SELECT DISTINCT ifc_class FROM rule_placement')
      .map(function (r) { return "'" + _esc(r.ifc_class) + "'"; }).join(',');
    // §NOSPACES frame reconciliation: the bands were baked in the 2026-06-28 building-datum frame;
    // the extraction was later re-datumed to site coords. The MEASURED offset (median of each rule
    // row's own src_guids' site z − band mid, stamped by project_rule_mesh_binding.py) converts
    // band → the walked db's frame. Missing key → 0 (bands already in the db's frame).
    var zOffRow = _rows(db, "SELECT value FROM rules_meta WHERE key='z_datum_offset'");
    var zOff = zOffRow.length ? parseFloat(zOffRow[0].value) || 0 : 0;
    // §TE-ARC-DATUM-FIX (bim-compiler RESUME_DISC_WALKER_ENVELOPE_BOUND.md §TE-ARC-DATUM, 2026-07-10,
    // ported from build/disc_walker.js): the baked z_datum_offset targets ONE frame (the mining
    // extraction's) — the shipped Terminal_ARC.db sits 14.66 m below it and every band starved. With
    // rule_frame_ref (per-class mean_z refs in the BAND frame, stamped from measured data), MEASURE
    // the offset from the walked substrate itself: median over shared non-generatable classes of
    // (walked class mean z − ref mean z). Same-frame substrates reproduce the legacy offset exactly;
    // any pure-translation frame reconciles. <3 shared classes → honest fallback, logged.
    if (_rows(db, "SELECT 1 FROM sqlite_master WHERE type='table' AND name='rule_frame_ref'").length) {
      var deltas = [];
      _rows(db, 'SELECT ifc_class, mean_z FROM rule_frame_ref').forEach(function (fr) {
        var w = _rows(bdb, "SELECT COUNT(*) n, AVG(t.center_z) mz FROM elements_meta em " +
          "JOIN element_transforms t ON t.guid = em.guid WHERE em.ifc_class='" + _esc(fr.ifc_class) + "'");
        if (w.length && w[0].n >= 5 && w[0].mz !== null) deltas.push(w[0].mz - fr.mean_z);
      });
      if (deltas.length >= 3) {
        deltas.sort(function (a, b) { return a - b; });
        var mid = deltas[Math.floor(deltas.length / 2)];
        var mad = deltas.map(function (d) { return Math.abs(d - mid); }).sort(function (a, b) { return a - b; });
        zOff = mid;
        console.log(TAG + ' §DW-DATUM ' + disc + ' zOff=' + mid.toFixed(3) + ' measured from walked substrate (' +
          deltas.length + ' ref classes, MAD=' + mad[Math.floor(mad.length / 2)].toFixed(3) + ')');
      } else {
        console.log(TAG + ' §DW-DATUM-FALLBACK ' + disc + ' only ' + deltas.length +
          ' shared ref classes (<3) — legacy z_datum_offset=' + zOff + ' applied');
      }
    }
    var out = [], refused = {}, zones = 0;
    var RA = _reanchorCtx(disc, db, bdb, rows), raNot = { multi: 0, noTarget: 0, noFloor: 0, done: 0 };
    rows.forEach(function (r) {
      r = Object.assign({}, r);
      var ra = RA ? RA.forRow(r) : null;
      if (ra && ra.passthrough) { raNot.noFloor++; ra = null; }
      if (ra && ra.skip) { raNot[ra.skip]++; console.log(TAG + ' §BAND-REANCHOR-ROW ' + disc + '/' + r.ifc_class + ' scope="' + r.storey_scope + '" from=[' + r.z_band_lo + ',' + r.z_band_hi + '] to=none reason=' + ra.why); return; }
      if (ra && ra.to) {                                        // §12 rule 4: target floor + (band - source floor); zOff is not applied to this row
        console.log(TAG + ' §BAND-REANCHOR-ROW ' + disc + '/' + r.ifc_class + ' scope="' + r.storey_scope + '" from=[' + r.z_band_lo + ',' + r.z_band_hi + '] to=[' + ra.to[0].toFixed(4) + ',' + ra.to[1].toFixed(4) + '] src=' + ra.src + '@' + ra.srcFloor + ' target=' + ra.tgt + '@' + ra.tgtFloor);
        r.z_band_lo = ra.to[0]; r.z_band_hi = ra.to[1]; r._reanchor = ra; raNot.done++;
      } else { r.z_band_lo += zOff; r.z_band_hi += zOff; }   // site-frame band from here on (today's path)
      var ghash = bind[r.ifc_class] || null;
      var mix = (!ghash && _MAIN_PIECE_CLASSES.indexOf(r.ifc_class) < 0) ? (mixOf[r.ifc_class + '|' + r.storey_scope] || null) : null;   // §BAND-MIX: a device row only; a run piece is not a device
      if (mix) ghash = mix[0].geometry_hash;                   // the tessellating test below needs a mesh; the per-device mesh is allocated at placement
      if (!ghash) {                                           // LOD400 REFUSE — no mined real mesh
        refused[r.ifc_class] = (refused[r.ifc_class] || 0) + r.n_measured;
        console.log(TAG + ' §LOD400-REFUSE ' + disc + '/' + r.ifc_class + ' ×' + r.n_measured +
          ' band=[' + r.z_band_lo + ',' + r.z_band_hi + '] (no rule_mesh_binding row — no real mesh, never a fallback shape)');
        return;
      }
      // §ROOF-PATTERN: a tessellating row (fill ≥ TESS_FILL) walks per element on the measured array or REFUSES —
      // it never reaches the ARC-cell/top-up fill below. Every other row: null → unchanged path.
      var tess = _tessellatingWalk(disc, r, bdb, ghash);
      if (tess) {
        if (tess.placements.length) { tess.placements.forEach(function (p) { out.push(p); }); zones++; }
        if (tess.refused) verdicts.push(tess.refused);        // a DELIBERATE 0 (present / refused) — the caller must not fall back
        return;                                               // refused → 0 placements (§ROOF-PATTERN-* line carries why)
      }
      var pitch = Math.max(0.5, Math.sqrt(r.src_storey_area_m2 / r.n_measured));
      var els = _rows(bdb,
        'SELECT em.guid g, t.center_x cx, t.center_y cy, t.center_z cz, t.bbox_x bx, t.bbox_y by_, ' +
        'COALESCE(t.rotation_x,0) rx, COALESCE(t.rotation_y,0) ry, COALESCE(t.rotation_z,0) rot FROM elements_meta em ' +
        'JOIN element_transforms t ON t.guid = em.guid ' +
        'WHERE em.ifc_class NOT IN (' + genCls + ",'IfcSpace') " +
        'AND t.center_z + t.bbox_z/2 >= ' + r.z_band_lo + ' AND t.center_z - t.bbox_z/2 <= ' + r.z_band_hi);
      // §BAND-MIDPOINT (2026-09-30, W-DW-DENSITY-TE D3 re-baseline): a raw element_transforms.center is the IFC placement-line
      // ORIGIN, not the element's midpoint (§BUG-A: up to 11.27 m off on 73/2147 elements of this substrate). occupancy()/
      // hostBind already correct it through _trueMidpoint; this band envelope did not, so its bbox and cells — and every
      // §NOSPACES-TOPUP grid point spread across that bbox — could sit up to 9.9 m outside the real building (measured:
      // OFFBOX PLB 47 / ELEC 142 / FP 79 / ACMV 93 placements). Same correction, cached per guid for the walk.
      // The COUNT keeps the miner's own raw-centre bbox (stamp_terminal_src_area.py band_area(): min/max of center ± bbox/2)
      // so ratio ≈ 1 on a building's own rules is byte-identical to before; only WHERE the fixtures go is corrected.
      var rx0 = Infinity, rx1 = -Infinity, ry0 = Infinity, ry1 = -Infinity;
      els.forEach(function (e) {
        rx0 = Math.min(rx0, e.cx - e.bx / 2); rx1 = Math.max(rx1, e.cx + e.bx / 2);
        ry0 = Math.min(ry0, e.cy - e.by_ / 2); ry1 = Math.max(ry1, e.cy + e.by_ / 2);
        var mid = bandMid[e.g] || (bandMid[e.g] = _trueMidpoint(bdb, e.g, { x: e.cx, y: e.cy, z: e.cz, rx: e.rx, ry: e.ry, rot: e.rot }, opts && opts.geoDb));
        if (mid.verified) { if (Math.abs(mid.x - e.cx) > 0.5 || Math.abs(mid.y - e.cy) > 0.5) bandMidMoved++; e.cx = mid.x; e.cy = mid.y; }
      });
      var seen = {}, cells = [];
      var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      els.forEach(function (e) {
        x0 = Math.min(x0, e.cx - e.bx / 2); x1 = Math.max(x1, e.cx + e.bx / 2);
        y0 = Math.min(y0, e.cy - e.by_ / 2); y1 = Math.max(y1, e.cy + e.by_ / 2);
        var k = Math.round(e.cx / pitch) + '_' + Math.round(e.cy / pitch);
        if (!seen[k]) { seen[k] = 1; cells.push({ x: Math.round(e.cx / pitch) * pitch, y: Math.round(e.cy / pitch) * pitch }); }
      });
      // cell quantization can round an edge cell past the measured envelope — clamp back inside
      // (envelope-bound by definition; the envelope itself is measured, not invented).
      cells.forEach(function (c) {
        c.x = Math.min(Math.max(c.x, x0), x1); c.y = Math.min(Math.max(c.y, y0), y1);
      });
      if (!cells.length) {                                    // no ARC envelope in the band → honest skip
        console.log(TAG + ' §NOSPACES-NOCELLS ' + disc + '/' + r.ifc_class + ' band=[' + r.z_band_lo + ',' + r.z_band_hi + '] 0 ARC cells — skipped');
        return;
      }
      // bandArea: SAME XY-bbox footprint formula the mining side used to stamp src_storey_area_m2
      // (stamp_terminal_src_area.py band_area(): min/max of RAW center ± bbox/2) — parity keeps the
      // ratio ≈1 when a building walks its own measured rules; cells stay the position sampler.
      var bandArea = (rx1 - rx0) * (ry1 - ry0);
      var count = Math.round(r.n_measured * bandArea / r.src_storey_area_m2);
      // a thin band (ceiling grids: 0.14–1.6 m) holds few ARC elements — when the area-bound count
      // exceeds the ARC cells, TOP UP from a uniform grid at the row's own MEASURED cadence
      // (spacing_x/y_m mined with the rule) across the measured band bbox. Logged, never silent.
      if (count > cells.length) {
        var gx = r.spacing_x_m > 0 ? r.spacing_x_m : pitch, gy = r.spacing_y_m > 0 ? r.spacing_y_m : pitch;
        var added = 0;
        for (var ux = x0 + gx / 2; ux <= x1 && cells.length < count; ux += gx) {
          for (var uy = y0 + gy / 2; uy <= y1 && cells.length < count; uy += gy) {
            var uk = Math.round(ux / pitch) + '_' + Math.round(uy / pitch);
            if (!seen[uk]) { seen[uk] = 1; cells.push({ x: ux, y: uy }); added++; }
          }
        }
        if (added) console.log(TAG + ' §NOSPACES-TOPUP ' + disc + '/' + r.ifc_class + ' band=[' + r.z_band_lo.toFixed(2) + ',' + r.z_band_hi.toFixed(2) + '] +' + added + ' measured-cadence grid positions (ARC cells ' + (cells.length - added) + ' < count ' + count + ')');
      }
      var placeN = Math.min(count, cells.length), stride = cells.length / Math.max(1, placeN);
      if (count > cells.length) console.log(TAG + ' §DW-CAP ' + disc + '/' + r.ifc_class + ' band=[' + r.z_band_lo + ',' + r.z_band_hi + '] placed=' + placeN + ' of ' + count + ' (envelope is the ceiling)');
      var z = (r.z_band_lo + r.z_band_hi) / 2;
      var alloc = mix ? _mixAllocate(mix, placeN) : null;      // §BAND-MIX: [mix row per device], largest remainder, stable order
      if (alloc) console.log(TAG + ' §BAND-MIX ' + disc + '/' + r.ifc_class + ' scope="' + r.storey_scope + '" placed=' + placeN + ' of=' + mix[0].n + ' meshes=[' + mix.map(function (m) { return String(m.geometry_hash).slice(0, 8) + ':' + alloc.filter(function (a) { return a === m; }).length + '(' + m.k + ' of ' + m.n + ')'; }).join(',') + '] provisional');
      for (var c = 0; c < placeN; c++) {
        var cell = cells[Math.floor(c * stride)];
        if (alloc) { var mm = alloc[c];
          out.push({ disc: disc, ifc_class: r.ifc_class, x: cell.x, y: cell.y, z: z,
            storey: r._reanchor ? r._reanchor.tgt : r.storey_scope, band: [r.z_band_lo, r.z_band_hi], reanchor: r._reanchor ? { from: r.storey_scope, src: r._reanchor.src, tgt: r._reanchor.tgt } : undefined,
            bx: mm.bbox_dx || r.bbox_dx || null, by: mm.bbox_dy || r.bbox_dy || null, bz: mm.bbox_dz || r.bbox_dz || null,
            geometry_hash: mm.geometry_hash, prim: _primFor(r.ifc_class), provisional: true, bandMix: true, meshFrom: mm.src_guid, mix: mm.k + ' of ' + mm.n,
            prov: 'placed:measured-band-mix', src: r.provenance || '' });
          continue; }
        out.push({ disc: disc, ifc_class: r.ifc_class, x: cell.x, y: cell.y, z: z,
          storey: r._reanchor ? r._reanchor.tgt : r.storey_scope, band: [r.z_band_lo, r.z_band_hi], reanchor: r._reanchor ? { from: r.storey_scope, src: r._reanchor.src, tgt: r._reanchor.tgt } : undefined,
          bx: r.bbox_dx || null, by: r.bbox_dy || null, bz: r.bbox_dz || null,
          geometry_hash: ghash, prim: _primFor(r.ifc_class),
          prov: 'placed:measured-band', src: r.provenance || '' });
      }
      zones++;
      console.log(TAG + ' §NOSPACES-ZONE ' + disc + '/' + r.ifc_class + ' band=[' + r.z_band_lo + ',' + r.z_band_hi +
        '] n_measured=' + r.n_measured + ' ratio=' + (bandArea / r.src_storey_area_m2).toFixed(2) + ' placed=' + placeN);
    });
    var bandMidN = Object.keys(bandMid).length;
    if (bandMidN) console.log(TAG + ' §BAND-MIDPOINT disc=' + disc + ' elements=' + bandMidN + ' corrected>0.5m=' + bandMidMoved +
      ' (band envelope + cells on mesh-recovered midpoints, not raw placement origins)');
    if (RA) console.log(TAG + ' §BAND-REANCHOR-SUM ' + disc + ' reanchored=' + raNot.done + ' notPlaced: multiStorey=' + raNot.multi + ' noTargetStorey=' + raNot.noTarget + ' (no source floor -> today\'s path: ' + raNot.noFloor + ')');
    return { placements: out, zones: zones, refused: refused, verdicts: verdicts, reanchor: RA ? raNot : null };
  }

  // §BAND-MIX: n devices over a row's mix [{k, n, ...}] by the largest-remainder method. Quota = n * k / sum(k); floors first, then the largest fractions (ties: the mix's own stable
  //   order, k descending then hash). Returns one mix row per device, grouped in that order. Deterministic: no clock, no randomness.
  function _mixAllocate(mix, n) {
    var tot = mix.reduce(function (a, m) { return a + (+m.k || 0); }, 0) || 1, q = mix.map(function (m, i) { var e = n * (+m.k || 0) / tot; return { i: i, f: Math.floor(e), r: e - Math.floor(e) }; });
    var left = n - q.reduce(function (a, x) { return a + x.f; }, 0);
    q.slice().sort(function (a, b) { return b.r - a.r || a.i - b.i; }).slice(0, left).forEach(function (x) { q[x.i].f++; });
    var out = []; q.forEach(function (x) { for (var j = 0; j < x.f; j++) out.push(mix[x.i]); });
    return out;
  }

  // Reduce a discipline's rule_placement rows to ONE representative per ifc_class
  // (median spacing + dz) — on a new building we have no storey mapping, so we apply
  // the measured cadence once per target storey rather than the Terminal's per-storey rows.
  function repRules(disc) {
    var rules = _rows(_dbFor(disc), "SELECT * FROM rule_placement WHERE disc='" + _esc(disc) + "'");
    var by = {};
    rules.forEach(function (r) { (by[r.ifc_class] = by[r.ifc_class] || []).push(r); });
    return Object.keys(by).map(function (cls) {
      var g = by[cls];
      // AREAL DENSITY (RouteWalker-aligned, supersedes bbox-tiling): when the rule carries the
      // SOURCE storey footprint (src_storey_area_m2, stamped by the re-baked miner), the measured
      // per-storey count n_measured scales by floor area — count = density × target_area — NOT by
      // tiling the bbox at the local cluster pitch (which exploded SC residential PLB to 708k). The
      // pitch (sx/sy) only ARRANGES the count locally. Density = median(n_measured / src_area) over
      // the class's source rows. Rules WITHOUT src_storey_area (e.g. terminal_rules.db, already sparse)
      // → density 0 → the legacy spacing-tile path (back-compat, numerically unchanged).
      var dens = _med(g.map(function (r) {
        return (r.src_storey_area_m2 > 0 && r.n_measured > 0) ? (r.n_measured / r.src_storey_area_m2) : null;
      }));
      // §PRIM (W-DW-PRIM): the class's MEASURED median bbox (stamped by stamp_src_bbox.py off
      // the source meta DB). Lets the modeller render each GENERATED fixture as a BOX of the real
      // class footprint/height, not a uniform 0.18 cube. NON-INVENT: SIZE only — no position/count
      // change; absent (NULL bbox / unstamped DB) → bbox=null → engine keeps the 0.18 fallback.
      var bdx = _med(g.map(function (r) { return r.bbox_dx; }));
      var bdy = _med(g.map(function (r) { return r.bbox_dy; }));
      var bdz = _med(g.map(function (r) { return r.bbox_dz; }));
      var bbox = (bdx > 0 && bdy > 0 && bdz > 0) ? { dx: bdx, dy: bdy, dz: bdz } : null;
      return {
        ifc_class: cls,
        ref_kind: g[0].ref_kind,
        sx: _med(g.map(function (r) { return r.spacing_x_m; })),
        sy: _med(g.map(function (r) { return r.spacing_y_m; })),
        dz: _med(g.map(function (r) { return r.dz; })),
        density: dens || 0,
        n_measured: _med(g.map(function (r) { return r.n_measured; })),
        n_rules: g.length,
        bbox: bbox,
        src: (g[0].src_guids || '').split(',')[0] || ''
      };
    });
  }

  // ── SHIM (host-attach) ────────────────────────────────────────────────────────────
  // Prior-art _shim_attributes/ShimMatcher model: a host-attached device tacks off its
  // host SURFACE frame, not the room centre. We adopt the MODEL (not the Java code): for a
  // ref_kind='host' rule, the device tacks onto a REAL wall in the target storey —
  // position=wall centre, z=floor+measured dz, yaw=wall rotation_z (the host normal = the
  // SHIM facing). NON-INVENT: every position is a real wall; height + count are measured.
  function hostWalls(bdb, storeyName, spaceBBox) {
    var sql = "SELECT t.center_x cx, t.center_y cy, t.rotation_z rot, m.guid guid " +
      "FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid " +
      "WHERE m.storey='" + _esc(storeyName) + "' AND m.ifc_class LIKE '%Wall%'";
    // §SPACE-SCOPED piece 2: the ref_kind='host' placement path (wall-tacked fixtures, e.g. FP alarms) is a
    // SEPARATE code path from occupancy()/place()'s density branch — it doesn't go through occupancy() at
    // all, so it needs its OWN space-scoping. Same shape as _occElements' narrowing: restrict to walls whose
    // CENTER falls inside the space's own real bbox, when one is given. Storey-wide calls (spaceBBox omitted)
    // are unchanged.
    if (spaceBBox) {
      sql += " AND t.center_x BETWEEN " + spaceBBox.x0 + " AND " + spaceBBox.x1 +
        " AND t.center_y BETWEEN " + spaceBBox.y0 + " AND " + spaceBBox.y1;
    }
    return _rows(bdb, sql);
  }
  // Measured per-storey count for a host class (rule_space_bom); 0 = unknown -> one per host.
  function countPer(disc, cls) {
    var r = _rows(_dbFor(disc), "SELECT count_per FROM rule_space_bom WHERE disc='" + _esc(disc) +
      "' AND ifc_class='" + _esc(cls) + "'");
    return r.length ? _med(r.map(function (x) { return x.count_per; })) : 0;
  }

  // ── ARC OCCUPANCY ENVELOPE ──────────────────────────────────────────────────────
  // The disc_walker-native analogue of RouteWalker's arc_envelope: a coarse occupancy grid
  // over the storey's REAL elements, so area-scaled fixtures land on built area (rooms/walls),
  // never in the void between wings. Returns occupied cell centres. NON-INVENT: a cell is
  // occupied only where a real element's XY footprint covers it. Per-element cell span is
  // bounded so one giant slab can't blow up the grid (it still marks its own footprint).
  var _OCC_SPAN = 256;                                       // max cells one element marks per axis
  // §BUG-A-OCC-SCOPE (RESUME_DISC_WALKER_ENVELOPE_BOUND.md ⛔ item 1, MEASURED 2026-07-09): occupancy() reads
  // EVERY element on a storey to build the footprint mask that density/single fixture placement snaps to —
  // and unlike routing classes (pipes/fittings/ducts, measured max delta 0.21m — negligible, left uncorrected),
  // it's dominated by IfcWall*, which carries the SAME raw-placement-line-origin defect proven in hostBind
  // (measured true-midpoint delta up to 3.12m on Duplex, 1.03m SampleCastle). Corrected here the same way.
  // Cached per (bdb,storey) since occupancy() is called once per placement RULE for the same storey (place()
  // loops rules×storeys) — recomputing _trueMidpoint per element on every call would be O(rules) redundant work.
  // `geoDb` (optional, §GEO-SPLIT): threaded through to `_trueMidpoint` for residents whose geometry table
  // lives in a separate handle (Terminal_geo.db). Cache is keyed by `bdb` only — a given bdb is always paired
  // with the same geoDb within one walk, so this doesn't need a second cache dimension.
  var _occMidCache = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
  function _occElements(bdb, st, geoDb) {
    // §SPACE-SCOPED piece 2: a space-scoped "storey" (from spaceAsStorey) carries the SAME name as its
    // real storey, so it needs its OWN cache slot — key on name+spaceGuid, not name alone.
    var cacheKey = st.spaceGuid ? (st.name + '::' + st.spaceGuid) : st.name;
    var byStorey = _occMidCache ? _occMidCache.get(bdb) : null;
    if (!byStorey) { byStorey = {}; if (_occMidCache) _occMidCache.set(bdb, byStorey); }
    if (byStorey[cacheKey]) return byStorey[cacheKey];
    // §SPACE-SCOPED blind-spot-1 (SPACE_SCOPED_DISC_INSTALL_VISION.md, MEASURED 2026-07-10): IfcSpace rows
    // are open floor area, not solid mass — piece 1's extractor fix made them real rows in elements_meta for
    // 5/8 buildings, so without this exclusion the footprint mask would treat empty room area as a no-go
    // obstruction, wrongly starving fixture placement inside the very spaces it's meant to serve.
    var sql = "SELECT m.guid g, t.center_x cx, t.center_y cy, t.center_z cz, COALESCE(t.bbox_x,0) bx, COALESCE(t.bbox_y,0) by_, " +
      "COALESCE(t.rotation_x,0) rx, COALESCE(t.rotation_y,0) ry, COALESCE(t.rotation_z,0) rot " +
      "FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid WHERE m.storey='" + _esc(st.name) +
      "' AND m.ifc_class<>'IfcSpace'";
    // §SPACE-SCOPED piece 2: when scoped to one space (st.spaceGuid set via spaceAsStorey), further narrow
    // to elements whose CENTER falls inside that space's own real bbox — same query shape, one more AND.
    // Reuses st's own x0/x1/y0/y1 (the space's measured boundary, set by spaceAsStorey), no new math.
    if (st.spaceGuid) {
      sql += " AND t.center_x BETWEEN " + st.x0 + " AND " + st.x1 +
        " AND t.center_y BETWEEN " + st.y0 + " AND " + st.y1;
    }
    var raw = _rows(bdb, sql);
    var out = raw.map(function (e) {
      var mid = _trueMidpoint(bdb, e.g, { x: e.cx, y: e.cy, z: e.cz, rx: e.rx, ry: e.ry, rot: e.rot }, geoDb);
      return { cx: mid.verified ? mid.x : e.cx, cy: mid.verified ? mid.y : e.cy, bx: e.bx, by_: e.by_ };
    });
    byStorey[cacheKey] = out;
    return out;
  }
  function occupancy(bdb, st, cell, geoDb) {
    cell = Math.max(cell > 0 ? cell : 1, 0.5);
    var els = _occElements(bdb, st, geoDb);
    var occ = {};
    els.forEach(function (e) {
      var i0 = Math.floor((e.cx - e.bx / 2) / cell), i1 = Math.floor((e.cx + e.bx / 2) / cell);
      var j0 = Math.floor((e.cy - e.by_ / 2) / cell), j1 = Math.floor((e.cy + e.by_ / 2) / cell);
      for (var i = i0; i <= i1 && i < i0 + _OCC_SPAN; i++)
        for (var j = j0; j <= j1 && j < j0 + _OCC_SPAN; j++) occ[i + ',' + j] = 1;
    });
    var cells = Object.keys(occ).map(function (k) {
      var ij = k.split(','); return { x: (+ij[0] + 0.5) * cell, y: (+ij[1] + 0.5) * cell };
    });
    // §SPACE-SCOPED piece 2: _occElements already restricts to elements CENTERED inside the space (when
    // st.spaceGuid is set), but a straddling element's own bbox can still generate a cell that pokes past
    // the space's real boundary (e.g. a slab/covering whose center is barely inside the room). Clip the
    // returned candidate cells to the space's own bbox so every fixture position this feeds into place()
    // stays inside the real boundary the user picked. Storey-wide (non-scoped) calls are BYTE-IDENTICAL —
    // this only fires when a space is the input, never for the existing whole-storey path.
    if (st.spaceGuid) {
      cells = cells.filter(function (c) { return c.x >= st.x0 && c.x <= st.x1 && c.y >= st.y0 && c.y <= st.y1; });
    }
    return cells;
  }

  // ── PLACER ──────────────────────────────────────────────────────────────────────
  var _MAX_PER_STOREY = 50000;                               // legacy spacing-tile backstop (never silent)
  function place(disc, storeys, bdb, geoDb) {
    var reps = repRules(disc), out = [];
    // §PRIM: attach the class's MEASURED bbox (or null) to every placement so the modeller
    // sizes its GENERATED-fixture box per class. SIZE only — count/position untouched.
    function _emit(o, rp) {
      o.bx = rp.bbox ? rp.bbox.dx : null; o.by = rp.bbox ? rp.bbox.dy : null; o.bz = rp.bbox ? rp.bbox.dz : null;
      o.prim = _primFor(o.ifc_class);                         // §LOD-SEAM: semantic primitive kind (modeller render hint)
      out.push(o);
    }
    reps.forEach(function (rp) {
      storeys.forEach(function (st) {
        var w = st.x1 - st.x0, d = st.y1 - st.y0;
        var z = st.z + (rp.dz || 0);
        if (rp.density > 0 && rp.sx > 0) {                  // AREA-SCALED measured count, envelope-placed (FIXTURES only)
          var count = Math.round(rp.density * w * d);       // n_measured × (target_area / src_area)
          if (count > 0) {
            var cells = occupancy(bdb, st, rp.sx, geoDb);
            if (!cells.length) cells = [{ x: (st.x0 + st.x1) / 2, y: (st.y0 + st.y1) / 2 }];
            var cap = cells.length, placeN = Math.min(count, cap), stride = cap / placeN;
            for (var c = 0; c < placeN; c++) {
              var cell = cells[Math.floor(c * stride)];
              _emit({ disc: disc, ifc_class: rp.ifc_class, x: cell.x, y: cell.y, z: z,
                storey: st.name, prov: 'placed:array-density', src: rp.src }, rp);
            }
            if (count > cap) console.log(TAG + ' §DW-CAP ' + disc + '/' + rp.ifc_class + ' storey=' + st.name +
              ' placed=' + placeN + ' of ' + count + ' (envelope is the ceiling)');
          }
        } else if (rp.sx > 0 && rp.sy > 0) {                // legacy measured array → tile the footprint (no src area)
          var nx = Math.max(1, Math.round(w / rp.sx)), ny = Math.max(1, Math.round(d / rp.sy));
          if (nx * ny > _MAX_PER_STOREY) {                  // backstop: never silently emit a runaway count
            var sc = Math.sqrt((nx * ny) / _MAX_PER_STOREY); nx = Math.max(1, Math.round(nx / sc)); ny = Math.max(1, Math.round(ny / sc));
            console.log(TAG + ' §DW-CAP ' + disc + '/' + rp.ifc_class + ' storey=' + st.name + ' tile capped to ' + (nx * ny) + ' (no src area — re-bake to area-scale)');
          }
          for (var i = 0; i < nx; i++) for (var j = 0; j < ny; j++) {
            _emit({ disc: disc, ifc_class: rp.ifc_class, x: st.x0 + (i + 0.5) * (w / nx),
              y: st.y0 + (j + 0.5) * (d / ny), z: z, storey: st.name, prov: 'placed:array', src: rp.src }, rp);
          }
        } else if (rp.ref_kind === 'host' && bdb) {         // SHIM → tack onto real host walls
          var walls = hostWalls(bdb, st.name, st.spaceGuid ? st : null);
          if (walls.length) {
            var cap = countPer(disc, rp.ifc_class);
            var nP = (cap > 0) ? Math.min(cap, walls.length) : walls.length;
            var stride = walls.length / nP;
            for (var k = 0; k < nP; k++) {
              var wl = walls[Math.floor(k * stride)];
              _emit({ disc: disc, ifc_class: rp.ifc_class, x: wl.cx, y: wl.cy, z: z,
                yaw: wl.rot, storey: st.name, prov: 'shim:host-wall', host: wl.guid, src: rp.src }, rp);
            }
          }                                                 // no walls → honest skip (no host surface)
        } else {                                            // single placement (datum rule, no host)
          // ENVELOPE-BIND the single too: a lone datum fixture must still sit on BUILT area, not in a courtyard
          // void at the raw bbox centre. Snap the centre to the nearest occupied cell (same envelope as the array
          // path). NON-INVENT: the cell is a real ARC footprint cell; no occupancy (bare DB) → keep the centre.
          var scx = (st.x0 + st.x1) / 2, scy = (st.y0 + st.y1) / 2;
          var scells = occupancy(bdb, st, rp.sx > 0 ? rp.sx : 1, geoDb);
          if (scells.length) {
            var sbest = scells[0], sbd = Infinity;
            for (var sc = 0; sc < scells.length; sc++) {
              var sdd = (scells[sc].x - scx) * (scells[sc].x - scx) + (scells[sc].y - scy) * (scells[sc].y - scy);
              if (sdd < sbd) { sbd = sdd; sbest = scells[sc]; }
            }
            scx = sbest.x; scy = sbest.y;
          }
          _emit({ disc: disc, ifc_class: rp.ifc_class, x: scx, y: scy,
            z: z, storey: st.name, prov: 'placed:single', src: rp.src }, rp);
        }
      });
    });
    return out;
  }

  // ── HOST-BIND (the anti-float fix for host-bound standalone disciplines) ────────────
  // Density/storey placement scatters fixtures at FOOTPRINT-cell centres → they float mid-room (SH ELEC: 38/38
  // ~3.9m off any wall). But "host-bound standalone" classes (taxonomy class-2: ELEC outlets→wall SIDE, FP
  // alarms→covering BOTTOM, vent grilles→window TOP) are governed by a HOST + a mount face — NOT a joined
  // network (class-1) and NOT a proximity run (class-3). This snaps each placement onto the nearest real host
  // of `shim.host_ifc_class`, on the mount face named by `shim.mount`:
  //   SIDE   — project onto the host's CENTRELINE (host line = centre ± half its dominant horizontal axis),
  //            push to the room-side FACE by half-thickness + shim offset, yaw = host run axis. (walls)
  //   TOP    — snap XY to the host centre, set Z to the host top-face (centre_z + bbox_z/2) + shim offset;
  //            yaw = host run axis. (window grilles, slab-top risers)
  //   BOTTOM — snap XY to the host centre, set Z to the host bottom-face (centre_z − bbox_z/2) − shim offset.
  //            (ceiling-covering alarms/diffusers)
  // NON-INVENT: the host + its geometry are REAL; the shim percept {host_ifc_class, mount, offset_m, height_m}
  // is supplied (sourced from ERP.db `_shim_attributes`), never guessed. A placement with no host within
  // `reach_m` is REFUSED (kept floating + counted) — REFUSE beats fabricate. host_ifc_class matches as a
  // substring so 'IfcWall' still picks up IfcWallStandardCase (backward-compatible with the wall-only path).
  // §BUG-A-TRUE-MIDPOINT (RESUME_DISC_WALKER_ENVELOPE_BOUND.md): element_transforms.center is the raw IFC
  // placement-line origin, NOT a bbox midpoint -- proven off by up to a wall's own half-length on real,
  // non-centred walls (measured: Duplex wall 2O2Fr$t4X7Zf8NOew3FNqI, Y off by 0.81m; bbox_x/y/z themselves ARE
  // reliable, computed as maxXYZ-minXYZ by the extractor -- only the CENTRE is suspect). Recover the TRUE
  // world-bbox midpoint from the host's OWN real mesh (component_geometries via element_instances, mirroring
  // scripts/test_orientation_proof.py's proven P2 BBOX_RECONSTRUCT: R(rotation) @ local_mesh_bbox_corners +
  // centre = world bbox). Available today on Duplex/SampleHouse/SampleCastle (100% wall coverage measured);
  // Terminal has neither this nor elements_rtree -- falls back to the raw (unverified) centre rather than
  // inventing one; callers get `verified:false` and log the uncertainty once per host, never silently trusting
  // an unmeasured number as ground truth (mirrors the existing §DW-NONCARDINAL refuse-and-log precedent).
  // §ROTATION-CONVENTION FIX (RESUME_DISC_WALKER_ENVELOPE_BOUND.md item 3, 2026-07-09): this used to build a
  // literal XYZ rotation matrix straight from (rotation_x, rotation_y, rotation_z) -- but the ACTUAL production
  // renderer takes ONE OF TWO DIFFERENT CODE PATHS depending on whether the element has a genuine 3-axis tilt
  // (modeller/bonsai_library.js:76, `if (pl.rotX || pl.rotY)`, mirrored by arc_editable.js:211's `if (rx||ry)`):
  //   - rx||ry truthy (Terminal doors/windows/furniture/proxies -- 325 real elements): render applies
  //     `new THREE.Euler(rotX, rotZRad, -rotY)` (default 'XYZ' order) -- the render's Y-axis angle is
  //     rotation_z and its Z-axis angle is -rotation_y, NOT rotation_y/rotation_z taken literally.
  //   - rx=ry=0 (the COMMON case -- ordinary wall/door/window yaw, ALL of Duplex/SampleHouse/SampleCastle and
  //     most of Terminal): render takes the SEPARATE plain-Z-axis-yaw path (bonsai_library.js:92-97, standard
  //     cos/sin about Z using rotation_z directly) -- NOT the Euler remap at all.
  // ⚠ A FIRST VERSION OF THIS FIX APPLIED THE EULER REMAP UNCONDITIONALLY and broke the common case: with
  // rx=ry=0, `_eulerXYZ_toQuat(0, rz, 0)` is a PURE Y-AXIS rotation, silently rotating every ordinary yawed
  // wall about the wrong axis (caught by scripts/witness_true_midpoint.js's T5 regression, 65->33 outside on
  // real Duplex -- diffed against a `git stash` baseline to confirm it was a genuine regression, not a
  // pre-existing flake, before concluding anything). Branching on `rx||ry` (matching the render's OWN branch
  // condition exactly) fixes this: the rx=ry=0 case reduces to the ORIGINAL cardinal-Z formula, byte-identical
  // to pre-fix behaviour (zero regression risk on the common case) -- VERIFIED against real Terminal_ARC.db
  // elements (325 with non-zero rotation_y: IfcBuildingElementProxy 242, IfcDoor 36, IfcFurniture 43,
  // IfcWindow 4) using the REAL browser-side THREE.js as ground truth: old (unconditional-literal) formula
  // diverged up to 1.1569m on the tilt cases, this fix matches the real renderer to 0.00000000m across every
  // real case tested (tilt + zero-rotation controls). eulerXYZ_toQuat/quatToMat9 = the EXACT quaternion/matrix
  // math extracted verbatim from modeller/lib/three.core.min.js by the embed-8-arc rotation-consolidation
  // session (prompts/Modeller/DISC_Walker/embed8_scripts/finalize_all_8.js), already proven bit-for-bit
  // correct there (max error 1e-13 to 1e-17) -- reused here, not reinvented.
  function _eulerXYZ_toQuat(ex, ey, ez) {
    var c1 = Math.cos(ex / 2), c2 = Math.cos(ey / 2), c3 = Math.cos(ez / 2), s1 = Math.sin(ex / 2), s2 = Math.sin(ey / 2), s3 = Math.sin(ez / 2);
    return { x: s1 * c2 * c3 + c1 * s2 * s3, y: c1 * s2 * c3 - s1 * c2 * s3, z: c1 * c2 * s3 + s1 * s2 * c3, w: c1 * c2 * c3 - s1 * s2 * s3 };
  }
  function _quatToMat9(q) {
    var x = q.x, y = q.y, z = q.z, w = q.w, x2 = x + x, y2 = y + y, z2 = z + z,
      xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
    return [1 - (yy + zz), xy + wz, xz - wy, xy - wz, 1 - (xx + zz), yz + wx, xz + wy, yz - wx, 1 - (xx + yy)];
  }
  function _eulerMat3(rx, ry, rz) {
    if (rx || ry) {                                   // genuine 3-axis tilt -> render's Euler(rotX,rotZ,-rotY) remap
      var q = _eulerXYZ_toQuat(rx, rz, -ry);
      var m = _quatToMat9(q);
      return [[m[0], m[3], m[6]], [m[1], m[4], m[7]], [m[2], m[5], m[8]]];
    }
    var cc = Math.cos(rz), sc = Math.sin(rz);          // rx=ry=0 -> render's OTHER path: plain cardinal-Z yaw
    return [[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]];
  }
  // §BUG-A CORRECTION (found by an independent reviewer session, re-verified here before touching code): the
  // LIVE building DBs (e.g. ~/bim-ootb/modeller/Duplex_extracted.db, the actual 65/267-outside evidence DB) name
  // this table `base_geometries`, NOT `component_geometries` -- this repo's own committed `deploy/buildings/*`
  // copies happen to use the other name, which is why the fix "worked" there and did NOTHING on the real evidence
  // DB (confirmed: live Duplex has 0 `component_geometries` rows, 170/170 populated `base_geometries` rows).
  // `scripts/measure_narrowphase.js` already carries this exact two-name fallback precedent for the same reason
  // -- mirrored here, not invented.
  var _GEOM_TABLES = ['component_geometries', 'base_geometries'];
  // §GEO-SPLIT (2026-07-09, mirrors real_geometry.js's buildGeometryIndex(db,geoDb), already proven live for
  // Terminal in the modeller): `geoDb` is an OPTIONAL second sql.js handle carrying the geometry table, for
  // residents where element_instances (in `bdb`) and component_geometries (250MB, in a SEPARATE file --
  // Terminal_geo.db) can't be sql.js-JOINed because they're independently-opened databases. Defaults to `bdb`
  // (single-file residents: SampleHouse/Duplex/SampleCastle) -- byte-identical old behaviour when omitted.
  function _geomRow(bdb, ghash, geoDb) {
    var g = geoDb || bdb;
    for (var i = 0; i < _GEOM_TABLES.length; i++) {
      try {
        var r = _rows(g, "SELECT vertices vb FROM " + _GEOM_TABLES[i] + " WHERE geometry_hash='" + _esc(ghash) + "'")[0];
        if (r && r.vb && r.vb.length) return r;
      } catch (e) { /* table doesn't exist on this DB -- try the next name */ }
    }
    return null;
  }
  // §SCHED-YAW: a mesh's LOCAL horizontal extents {dx, dy} read off its own vertex buffer (the geo handle or the building
  // DB), cached per hash; null when the hash is not in this DB. The thin one is the device's depth — what faces a wall.
  var _meshXYCache = {};
  function _meshLocalXY(db, ghash) {
    if (!db || !ghash) return null;
    if (_meshXYCache[ghash] !== undefined) return _meshXYCache[ghash];
    var geo = _geomRow(db, ghash), res = null;
    if (geo && geo.vb && geo.vb.length) {
      var u8 = (geo.vb instanceof Uint8Array) ? geo.vb : new Uint8Array(geo.vb);
      var n3 = Math.floor(u8.byteLength / 4 / 3) * 3, f32 = new Float32Array(u8.buffer, u8.byteOffset, n3);
      var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (var i = 0; i + 2 < f32.length; i += 3) { if (f32[i] < x0) x0 = f32[i]; if (f32[i] > x1) x1 = f32[i]; if (f32[i + 1] < y0) y0 = f32[i + 1]; if (f32[i + 1] > y1) y1 = f32[i + 1]; }
      if (isFinite(x0) && isFinite(y0)) res = { dx: x1 - x0, dy: y1 - y0, src: 'mesh' };
    }
    return (_meshXYCache[ghash] = res);
  }
  function _trueMidpoint(bdb, guid, w, geoDb) {
    var fallback = { x: w.x, y: w.y, z: w.z, verified: false };
    var inst, geo;
    try { inst = _rows(bdb, "SELECT geometry_hash gh FROM element_instances WHERE guid='" + _esc(guid) + "'")[0]; }
    catch (e) { return fallback; }                                // no element_instances table on this DB
    if (!inst || !inst.gh) return fallback;
    geo = _geomRow(bdb, inst.gh, geoDb);
    if (!geo || !geo.vb || !geo.vb.length) return fallback;
    var u8 = (geo.vb instanceof Uint8Array) ? geo.vb : new Uint8Array(geo.vb);
    var n3 = Math.floor(u8.byteLength / 4 / 3) * 3;
    var f32 = new Float32Array(u8.buffer, u8.byteOffset, n3);
    if (f32.length < 3) return fallback;
    var lMin = [Infinity, Infinity, Infinity], lMax = [-Infinity, -Infinity, -Infinity];
    for (var i = 0; i + 2 < f32.length; i += 3) {
      for (var k = 0; k < 3; k++) { var v = f32[i + k]; if (v < lMin[k]) lMin[k] = v; if (v > lMax[k]) lMax[k] = v; }
    }
    var R = _eulerMat3(w.rx || 0, w.ry || 0, w.rot || 0);
    var wMin = [Infinity, Infinity, Infinity], wMax = [-Infinity, -Infinity, -Infinity];
    [0, 1].forEach(function (xi) { [0, 1].forEach(function (yi) { [0, 1].forEach(function (zi) {
      var c = [xi ? lMax[0] : lMin[0], yi ? lMax[1] : lMin[1], zi ? lMax[2] : lMin[2]];
      var wx = R[0][0] * c[0] + R[0][1] * c[1] + R[0][2] * c[2] + w.x;
      var wy = R[1][0] * c[0] + R[1][1] * c[1] + R[1][2] * c[2] + w.y;
      var wz = R[2][0] * c[0] + R[2][1] * c[1] + R[2][2] * c[2] + w.z;
      if (wx < wMin[0]) wMin[0] = wx; if (wx > wMax[0]) wMax[0] = wx;
      if (wy < wMin[1]) wMin[1] = wy; if (wy > wMax[1]) wMax[1] = wy;
      if (wz < wMin[2]) wMin[2] = wz; if (wz > wMax[2]) wMax[2] = wz;
    }); }); });
    return { x: (wMin[0] + wMax[0]) / 2, y: (wMin[1] + wMax[1]) / 2, z: (wMin[2] + wMax[2]) / 2, verified: true, ex: wMax[0] - wMin[0], ey: wMax[1] - wMin[1], ez: wMax[2] - wMin[2] };
  }

  // §TRUNK-BOX (prompts/DISC_WALK_BAND_NO_HOST.md §10.4): THE reader of an element's real box, mesh else row. row = { g, x, y, z, bx, by_, bz, rx, ry, rot }. Row centres sit off the mesh, by metres on some buildings.
  function realBox(bdb, row, geoDb) {
    var mid = _trueMidpoint(bdb, row.g, row, geoDb);
    return mid.verified ? { x: mid.x, y: mid.y, z: mid.z, ex: mid.ex, ey: mid.ey, ez: mid.ez, source: 'mesh' }
      : { x: row.x, y: row.y, z: row.z, ex: row.bx || 0, ey: row.by_ || 0, ez: row.bz || 0, source: 'row' };
  }
  // `geoDb` (optional, §GEO-SPLIT): a SEPARATE sql.js handle carrying the geometry table for residents where
  // it can't live in `bdb` itself (Terminal_geo.db, 250MB, kept apart from Terminal_meta.db). Omitted → old
  // single-file behaviour, unchanged (SampleHouse/Duplex/SampleCastle all embed their own geometry).
  // ── §STOREY-ZBAND — shared, NAMED Z-selection primitives (WalkerDoctrine §10 shape: ONE shared gate,
  // not N point-fixes — same move as real_placement_resolver.js, PR #693). Implements the fix for
  // RESUME_DISC_WALKER_ENVELOPE_BOUND.md §STOREY-UNKNOWN's residual (11/270 SampleCastle ELEC fixtures
  // bound to walls a full storey below: fixture z=8.21 on '02 tweede verdieping' → wall topping 2.62–5.77
  // on '00'/'01'). Witness: W-DW-STOREY-BAND (modeller/tests/witness_dw_storey_band.js).
  //
  // _zOverlaps: closed-interval overlap — the general predicate for "this candidate host physically
  // exists at the height the fixture will occupy". Interval-vs-interval on MEASURED extents, in
  // deliberate contrast to point ± guessed-radius: the flat p.z±1.5m window was tried 2026-07-13 and
  // REVERTED — instrumented post-mortem (§DIAG, logs/wdwsb_DIAG_fallback.log) proved it refused 29
  // fixtures whose rule-z is poisoned (dz mined mid-building: dak IfcFlowController p.z=storeyZ+5.7=17.74),
  // leaving them FLOATING 4m+ above the roof. The window around p.z was the invented constant; the
  // measured intervals below are the tell-tale signal that was there all along.
  function _zOverlaps(a0, a1, b0, b1) { return a1 >= b0 && a0 <= b1; }
  // _mountBand: the placement's MEASURED final SIDE-mount interval [storey median .. mount height].
  // Every endpoint traces to real data: p.storeyZ = median center_z of the storey's own elements
  // (substrate(), extracted geometry); shim.height_m = the mined shim row. p.z is deliberately NOT
  // used — for SIDE mounts the final z is storeyZ+height_m (host-independent, line ~1101 below), while
  // p.z carries the raw rule dz which is only meaningful relative to the SOURCE storey (the poison the
  // reverted window was built around). An explicit measured §NOSPACES band wins untouched; placements
  // where no honest interval can be derived (no storeyZ / no height_m) return null → NO guard, legacy
  // behaviour byte-identical.
  function _mountBand(p, shim) {
    if (p.band) return p.band;
    if (p.storeyZ == null || shim.height_m == null) return null;
    var mz = p.storeyZ + shim.height_m;
    return [Math.min(p.storeyZ, mz), Math.max(p.storeyZ, mz)];
  }
  // §DW-ZTRACE — provenance trace for the final pz of every host-bound placement: which mount branch,
  // which host won, which measured band gated it, and the arithmetic. OFF by default (270-line walks);
  // flip on via DiscWalker.dwTraceZ(true) or window.__dwTraceZ=1 — the reusable version of the one-off
  // instrumentation this bug needed twice.
  var _traceZ = false;
  function dwTraceZ(on) { _traceZ = !!on; return _traceZ; }
  function _ztrace(msg) {
    if (_traceZ || (typeof self !== 'undefined' && self.__dwTraceZ)) console.log(TAG + ' §DW-ZTRACE ' + msg);
  }

  // §WALK-AREAHOST (prompts/DISC_WALK_BAND_NO_HOST.md §10-§10.2, witness W-BAND-NO-HOST B8). An area host holds a device by footprint and height, and the device keeps its X and Y.
  // A data row by host class, never a size threshold: a small ceiling is still an area host.
  // `flatness`: height / narrower plan side must be below it (§10.2, coverings only). `uprightHz`: a host whose mesh reads at or below this share of horizontal face area is not one: the world box of a ring or a diagonal wall can look wide, so the box test passes it (§10.3).
  // `noHost`: what a device with no host becomes; only ceilings are often simply not modelled (§10), so only they are 'unhosted'.
  var _AREA_HOST = { IfcCovering: { flatness: 1, uprightHz: 0.3, noHost: 'unhosted' }, IfcSlab: {}, IfcRoof: {} };
  var _DEEP_HOST_M = 0.15;              // only sizes the §10.1 "not flat" log (its +/- 0.15 m). Nothing is decided on it.
  function _heapMB() { var m = (typeof performance !== 'undefined' && performance.memory) ? performance.memory.usedJSHeapSize : ((typeof process !== 'undefined' && process.memoryUsage) ? process.memoryUsage().heapUsed : 0); return m / 1048576; }
  // Area-weighted |normal z| of a host's mesh, in world orientation: 1 = all flat faces, 0 = all upright. null when no mesh with faces is at hand.
  function _meshHorizontalFrac(bdb, h, geoDb) {
    var inst = _rows(bdb, "SELECT geometry_hash gh FROM element_instances WHERE guid='" + _esc(h.g) + "'")[0], g = geoDb || bdb, r = null;
    if (!inst || !inst.gh) return null;
    for (var i = 0; i < _GEOM_TABLES.length && !r; i++) { try { r = _rows(g, "SELECT vertices vb, faces fb FROM " + _GEOM_TABLES[i] + " WHERE geometry_hash='" + _esc(inst.gh) + "'")[0]; } catch (e) { r = null; } }
    if (!r || !r.vb || !r.fb) return null;
    var vb = new Uint8Array(r.vb), fb = new Uint8Array(r.fb), v = new Float32Array(vb.buffer.slice(vb.byteOffset, vb.byteOffset + (vb.byteLength & ~3))), f = new Int32Array(fb.buffer.slice(fb.byteOffset, fb.byteOffset + (fb.byteLength & ~3)));
    var R = _eulerMat3(h.rx || 0, h.ry || 0, h.rot || 0), nz = 0, area = 0;
    function w(i, k) { return R[k][0] * v[3 * i] + R[k][1] * v[3 * i + 1] + R[k][2] * v[3 * i + 2]; }
    for (var t = 0; t + 2 < f.length; t += 3) {
      var a = f[t], b = f[t + 1], c = f[t + 2];
      if (3 * Math.max(a, b, c) + 2 >= v.length) return null;
      var ux = w(b, 0) - w(a, 0), uy = w(b, 1) - w(a, 1), uz = w(b, 2) - w(a, 2), vx = w(c, 0) - w(a, 0), vy = w(c, 1) - w(a, 1), vz = w(c, 2) - w(a, 2);
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nzz = ux * vy - uy * vx;
      area += Math.sqrt(nx * nx + ny * ny + nzz * nzz); nz += Math.abs(nzz);
    }
    return area > 0 ? nz / area : null;
  }
  // §9 item 3 (DISC_WALK_DRAWN_INTEGRATION.md): a host's PLAN OUTLINE, from its own mesh: every triangle projected to plan in world orientation (a slab's top and bottom faces cover its footprint; upright faces project to nothing).
  // hostBind's area-host path (#2681) tests the world box and the horizontal share only, so this is the one outline test and everything that asks "is this point under that slab" calls it. No mesh: the box stands, counted.
  var _triCache = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
  function _hostTris(bdb, h, geoDb) {
    var c = _triCache && _triCache.get(bdb); if (_triCache && !c) { c = {}; _triCache.set(bdb, c); }
    if (c && c[h.g] !== undefined) return c[h.g];
    var res = null, inst = _rows(bdb, "SELECT geometry_hash gh FROM element_instances WHERE guid='" + _esc(h.g) + "'")[0], g = geoDb || bdb, r = null;
    if (inst && inst.gh) for (var i = 0; i < _GEOM_TABLES.length && !r; i++) { try { r = _rows(g, "SELECT vertices vb, faces fb FROM " + _GEOM_TABLES[i] + " WHERE geometry_hash='" + _esc(inst.gh) + "'")[0]; } catch (e) { r = null; } }
    if (r && r.vb && r.fb) {
      var vb = new Uint8Array(r.vb), fb = new Uint8Array(r.fb), v = new Float32Array(vb.buffer.slice(vb.byteOffset, vb.byteOffset + (vb.byteLength & ~3))), f = new Int32Array(fb.buffer.slice(fb.byteOffset, fb.byteOffset + (fb.byteLength & ~3)));
      var R = _eulerMat3(h.rx || 0, h.ry || 0, h.rot || 0), t = [];
      var wx = function (i) { return R[0][0] * v[3 * i] + R[0][1] * v[3 * i + 1] + R[0][2] * v[3 * i + 2] + h.x; }, wy = function (i) { return R[1][0] * v[3 * i] + R[1][1] * v[3 * i + 1] + R[1][2] * v[3 * i + 2] + h.y; };
      for (var k = 0; k + 2 < f.length; k += 3) {
        if (3 * Math.max(f[k], f[k + 1], f[k + 2]) + 2 >= v.length) { t = null; break; }
        t.push(wx(f[k]), wy(f[k]), wx(f[k + 1]), wy(f[k + 1]), wx(f[k + 2]), wy(f[k + 2]));
      }
      res = t && t.length ? t : null;
    }
    if (c) c[h.g] = res;
    return res;
  }
  var _outlineStats = { box: 0, mesh: 0 };
  function _hostHoldsPoint(bdb, h, geoDb, x, y, boxOnly) {
    if (Math.abs(x - h.tx) > h.ex / 2 || Math.abs(y - h.ty) > h.ey / 2) return false;
    if (boxOnly) return true;
    var t = _hostTris(bdb, h, geoDb); if (!t) { _outlineStats.box++; return true; }
    _outlineStats.mesh++;
    var e = 1e-6;
    for (var i = 0; i < t.length; i += 6) {
      var ax = t[i], ay = t[i + 1], bx = t[i + 2], by = t[i + 3], cx = t[i + 4], cy = t[i + 5];
      if (Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) < 1e-9) continue;   // an upright face projects to a line
      var d1 = (x - bx) * (ay - by) - (ax - bx) * (y - by), d2 = (x - cx) * (by - cy) - (bx - cx) * (y - cy), d3 = (x - ax) * (cy - ay) - (cx - ax) * (y - ay);
      if (!((d1 < -e || d2 < -e || d3 < -e) && (d1 > e || d2 > e || d3 > e))) return true;
    }
    return false;
  }
  function _bindAreaHost(placements, hosts, shim, hostClass, mount, area, unverifiedHosts, bdb, geoDb) {
    var off = shim.offset_m || 0, sign = mount === 'BOTTOM' ? -1 : 1, faceHalf = mount === 'CENTER' ? 0 : 1, sameStorey = !!shim.same_storey;
    var outlineRejected = 0, shapeRejected = 0, multi = 0, deep = 0, depthMax = 0, noHeightTest = 0, bound = [], refusedList = [], boxMesh = 0, boxRow = 0, usedHost = {}, zMoves = [], upright = [], noNormals = 0, heap0 = _heapMB();
    var live = hosts.filter(function (h) {
      if (h.midVerified) boxMesh++; else boxRow++;   // the box the §10.2 table measured
      if (area.flatness != null && h.ez >= area.flatness * Math.min(h.ex, h.ey)) { shapeRejected++; return false; }
      return true;
    });
    placements.forEach(function (p) {
      var bh = null, best = Infinity, n = 0;
      for (var i = 0; i < live.length; i++) {
        var h = live[i];
        if (Math.abs(p.x - h.tx) > h.ex / 2 || Math.abs(p.y - h.ty) > h.ey / 2) continue;
        if (p.band) { if (!_zOverlaps(h.tz - h.ez / 2, h.tz + h.ez / 2, p.band[0], p.band[1])) continue; }
        else if (sameStorey && p.storey != null && h.st !== p.storey && !(shim.storeyAlias && shim.storeyAlias[h.st])) continue;   // §9 item 4: a storey of another file at the same ELEVATION is the same storey
        // Read on first use, so a host no device reaches costs nothing. No mesh with faces: not judged, the box test stands (counted).
        if (area.uprightHz != null) {
          if (h.hz === undefined) { h.hz = _meshHorizontalFrac(bdb, h, geoDb); if (h.hz == null) noNormals++; else if (h.hz <= area.uprightHz) upright.push(h.g + ' hz=' + h.hz.toFixed(2)); }
          if (h.hz != null && h.hz <= area.uprightHz) continue;
        }
        if (shim.outline && !_hostHoldsPoint(bdb, h, geoDb, p.x, p.y, shim.boxOnly)) { outlineRejected++; continue; }   // §9 item 3: the box held the point, the slab's own outline does not
        n++;
        var d = Math.abs(h.tz + sign * faceHalf * (h.ez / 2) - p.z);    // several left: the nearest face in height
        if (d < best) { best = d; bh = h; }
      }
      if (!bh) { refusedList.push(p); return; }
      if (n > 1) multi++;
      if (!p.band && !sameStorey) noHeightTest++;
      if (bh.ez > _DEEP_HOST_M) deep++;
      if (bh.ez > depthMax) depthMax = bh.ez;
      (usedHost[bh.g] = usedHost[bh.g] || { h: bh, n: 0 }).n++;
      zMoves.push(best);
      bound.push({ reanchor: p.reanchor, disc: p.disc, ifc_class: p.ifc_class, x: p.x, y: p.y, z: bh.tz + sign * faceHalf * (bh.ez / 2) + sign * off, yaw: bh.ex >= bh.ey ? 0 : Math.PI / 2,
        storey: p.storey, host: bh.g, mount: mount, face: _faceFor(mount), prov: 'shim:host-' + hostClass + '-' + mount.toLowerCase(),
        bx: p.bx, by: p.by, bz: p.bz, prim: p.prim, src: p.src, snapDist: 0, midVerified: bh.midVerified, band: p.band, geometry_hash: p.geometry_hash, bandMix: p.bandMix, meshFrom: p.meshFrom, mix: p.mix });
    });
    console.log(TAG + ' §WALK-AREAHOST host=' + hostClass + ' mount=' + mount + ' hosts=' + hosts.length + ' boxFromMesh=' + boxMesh + ' boxFromRow=' + boxRow + ' flatness=' + area.flatness + ' shapeRejected=' + shapeRejected + ' input=' + placements.length + ' bound=' + bound.length +
      ' noHostHere=' + refusedList.length + ' multiCandidate=' + multi + ' boundOnDeepHost=' + deep + ' maxHostDepth=' + depthMax.toFixed(2) + ' noHeightTest=' + noHeightTest + ' zMoveP50=' + (zMoves.length ? zMoves.sort(function (a, b) { return a - b; })[zMoves.length >> 1] : 0).toFixed(2) + ' zMoveMax=' + (zMoves.length ? zMoves[zMoves.length - 1] : 0).toFixed(2) + ' hostsUsed=' + Object.keys(usedHost).length + ' uprightRejected=' + upright.length + ' noNormals=' + noNormals + (shim.outline ? ' outlineRejected=' + outlineRejected + (shim.boxOnly ? ' (box only: witness control)' : '') : '') +
      (upright.length ? ' upright=[' + upright.slice(0, 12).join(' ') + (upright.length > 12 ? ' +' + (upright.length - 12) : '') + ']' : '') + ' heapDeltaMB=' + (_heapMB() - heap0).toFixed(1));
    if (!live.length) return { bound: [], refused: placements.length, noHost: true, hostClass: hostClass, shapeRejected: shapeRejected };
    return { bound: bound, refused: refusedList.length, refusedList: refusedList, hostCount: hosts.length, hostClass: hostClass, mount: mount, unverifiedHosts: unverifiedHosts, shapeRejected: shapeRejected, multiCandidate: multi };
  }

  function hostBind(placements, bdb, shim, geoDb, spaceBBox) {
    shim = shim || {};
    var reach = shim.reach_m != null ? shim.reach_m : 6;
    var hostClass = shim.host_ifc_class || 'IfcWall';
    var mount = (shim.mount || 'SIDE').toUpperCase();
    var area = mount !== 'SIDE' && _AREA_HOST[hostClass];
    var hostSql = "SELECT m.guid g, m.storey st, t.center_x x, t.center_y y, t.center_z z, t.bbox_x bx, t.bbox_y by_, t.bbox_z bz, " +
      "t.rotation_x rx, t.rotation_y ry, t.rotation_z rot " +
      "FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid WHERE m.ifc_class LIKE '%" + _esc(hostClass) + "%'";
    // §SPACE-SCOPED piece 2 — EXTENDS the vision doc's original "hostBind needs no change" note (revised,
    // not silently overridden — see SPACE_SCOPED_DISC_INSTALL_VISION.md): the TOP/BOTTOM/CENTER mount branch
    // below re-snaps a placement's x/y to the HOST's own centroid (bh.x/bh.y), not the fixture's original
    // position. Measured on real Clinic data: without this, an ACMV diffuser generated correctly inside
    // CENTER WAITING's own bbox got re-snapped to a same-storey IfcCovering panel centered ~1m OUTSIDE the
    // room — the density/occupancy scoping alone does not guarantee the FINAL bound position stays inside
    // the space the user picked, because hostBind's host search is storey/building-wide by design. This
    // optional 5th param (spaceBBox) narrows host CANDIDATES to the space when the caller opts in — every
    // EXISTING caller (4-arg calls) is byte-identical; only dwWalk's own space-scoped path passes it.
    // An area host's device keeps its own XY, so the centre filter's reason is gone there, and a big ceiling centred outside the room would otherwise lose devices inside it.
    if (spaceBBox && !area) {
      hostSql += " AND t.center_x BETWEEN " + spaceBBox.x0 + " AND " + spaceBBox.x1 +
        " AND t.center_y BETWEEN " + spaceBBox.y0 + " AND " + spaceBBox.y1;
    }
    var hosts = _rows(bdb, hostSql);
    if (!hosts.length) return { bound: [], refused: placements.length, noHost: true, hostClass: hostClass };
    var unverifiedHosts = 0;
    hosts.forEach(function (h) {
      var box = realBox(bdb, h, geoDb);
      h.tx = box.x; h.ty = box.y; h.tz = box.z; h.midVerified = box.source === 'mesh'; h.ex = box.ex; h.ey = box.ey; h.ez = box.ez;
      if (!h.midVerified) {
        unverifiedHosts++;
        console.log(TAG + ' §DW-UNVERIFIED-MIDPOINT host=' + h.g + ' ifc=' + hostClass +
          ' (no mesh geometry on this DB -- raw center used, may be off up to half the host length; RESUME_DISC_WALKER_ENVELOPE_BOUND.md §BUG-A)');
      }
    });
    if (area) return _bindAreaHost(placements, hosts, shim, hostClass, mount, area, unverifiedHosts, bdb, geoDb);
    var off = shim.offset_m || 0;
    var bound = [], refused = 0, refusedList = [];

    if (mount === 'SIDE') {
      // ── wall-face projection (the original, unchanged geometry) ──
      var lines = hosts.map(function (w) {
        var horiz = w.bx >= w.by_ ? 0 : 1;                       // dominant horizontal axis = host run
        var hlen = (horiz === 0 ? w.bx : w.by_) / 2, thick = (horiz === 0 ? w.by_ : w.bx);
        var a = [w.tx, w.ty], b = [w.tx, w.ty]; a[horiz] -= hlen; b[horiz] += hlen;   // §BUG-A: TRUE midpoint, not raw centre
        return { a: a, b: b, horiz: horiz, thick: thick, w: w };
      });
      placements.forEach(function (p) {
        var best = Infinity, bl = null, bpt = null;
        // §STOREY-ZBAND (2026-07-13, closes RESUME_DISC_WALKER_ENVELOPE_BOUND.md §STOREY-UNKNOWN residual):
        // a candidate wall must vertically INTERSECT the placement's measured mount interval — an explicit
        // §NOSPACES band when the placement carries one (schedule/measured-band walks, unchanged), else the
        // derived [storeyZ .. storeyZ+height_m] interval (legacy density walks, previously PURE-2D here —
        // which let a wall two floors down win: z=8.21 fixtures bound to walls topping at 2.62). Placements
        // with neither signal keep the unguarded legacy behaviour (honest: no measured interval, no guard).
        var zband = _mountBand(p, shim);
        for (var i = 0; i < lines.length; i++) {
          var L = lines[i], abx = L.b[0] - L.a[0], aby = L.b[1] - L.a[1];
          if (zband && !_zOverlaps(L.w.tz - L.w.bz / 2, L.w.tz + L.w.bz / 2, zband[0], zband[1])) continue;
          var l2 = abx * abx + aby * aby;
          var t = l2 > 0 ? ((p.x - L.a[0]) * abx + (p.y - L.a[1]) * aby) / l2 : 0;
          t = t < 0 ? 0 : (t > 1 ? 1 : t);
          var cx = L.a[0] + t * abx, cy = L.a[1] + t * aby;
          var d = Math.hypot(p.x - cx, p.y - cy);
          if (d < best) { best = d; bl = L; bpt = [cx, cy]; }
        }
        if (!bl || best > reach) {
          // §STOREY-ZBAND float re-base: a SIDE mount's z NEVER depends on the host (pz below is
          // storeyZ+height_m for every bound sibling) — so a REFUSED placement with the same derivable
          // measured interval keeps its envelope XY but carries that same measured mount z, NOT the raw
          // rule-z (st.z + source dz), which is only meaningful relative to the SOURCE storey and put
          // refused dak fixtures 4m+ above the roof (p.z=17.74 vs real roof 13.36 — the reverted-window
          // post-mortem's actual blowup mechanism). Placements without the derived interval (p.band
          // schedule walks: their z is building-local measured; no-storeyZ/no-height_m: no honest basis)
          // are untouched. XY is never re-based — refusal still means "no real wall here", kept honest.
          if (zband && !p.band && p.storeyZ != null && shim.height_m != null) {
            _ztrace('SIDE REFUSE-REBASE cls=' + p.ifc_class + ' storey="' + p.storey + '" band=' + JSON.stringify(zband) +
              ' rule-z=' + (+p.z).toFixed(2) + ' → z=storeyZ(' + (+p.storeyZ).toFixed(2) + ')+height_m(' + shim.height_m + ')=' +
              (p.storeyZ + shim.height_m).toFixed(2) + (bl ? ' (nearest in-band wall ' + best.toFixed(2) + 'm > reach ' + reach + ')' : ' (no wall intersects band)'));
            p.z = p.storeyZ + shim.height_m;
          } else {
            _ztrace('SIDE REFUSE cls=' + p.ifc_class + ' storey="' + p.storey + '" band=' + JSON.stringify(zband) +
              (bl ? ' nearest=' + bl.w.g + ' dist=' + best.toFixed(2) + '>reach=' + reach : ' no-wall-in-band') +
              ' → floats at rule-z p.z=' + (+p.z).toFixed(2));
          }
          refused++; refusedList.push(p); return;               // no host in reach → honest refuse (stays floating)
        }
        // push from centreline to the room-side face: perpendicular toward the original (floating) point.
        var perpx = p.x - bpt[0], perpy = p.y - bpt[1], pl = Math.hypot(perpx, perpy) || 1;
        var faceOff = bl.thick / 2 + off;
        var fx = bpt[0] + (perpx / pl) * faceOff, fy = bpt[1] + (perpy / pl) * faceOff;
        // Z: preserve the MEASURED rule-z by default (non-invent); use the shim mount height only when the
        // witness supplies a storey base (height isn't measured for that building).
        var pz = (shim.height_m != null && p.storeyZ != null) ? (p.storeyZ + shim.height_m) : p.z;
        _ztrace('SIDE BIND cls=' + p.ifc_class + ' storey="' + p.storey + '" band=' + JSON.stringify(zband) +
          ' host=' + bl.w.g + ' hostStorey="' + bl.w.st + '" hostZ=[' + (bl.w.tz - bl.w.bz / 2).toFixed(2) + ',' +
          (bl.w.tz + bl.w.bz / 2).toFixed(2) + '] pz=' + ((shim.height_m != null && p.storeyZ != null)
            ? ('storeyZ(' + (+p.storeyZ).toFixed(2) + ')+height_m(' + shim.height_m + ')=') : 'rule-z p.z=') + pz.toFixed(2));
        bound.push({ reanchor: p.reanchor, disc: p.disc, ifc_class: p.ifc_class, x: fx, y: fy, z: pz, yaw: bl.horiz === 0 ? 0 : Math.PI / 2,
          storey: p.storey, host: bl.w.g, mount: 'SIDE', face: [perpx / pl, perpy / pl, 0], prov: 'shim:host-' + hostClass + '-side',
          bx: p.bx, by: p.by, bz: p.bz, prim: p.prim, src: p.src, snapDist: +best.toFixed(4), midVerified: bl.w.midVerified,
          band: p.band, geometry_hash: p.geometry_hash, bandMix: p.bandMix, meshFrom: p.meshFrom, mix: p.mix });      // §NOSPACES + §BAND-MIX carry-through (undefined on legacy walks)
      });
      return { bound: bound, refused: refused, refusedList: refusedList, hostCount: hosts.length, hostClass: hostClass, mount: mount, unverifiedHosts: unverifiedHosts };
    }

    // ── TOP / BOTTOM / CENTER: nearest host by XY, bind to its top/bottom/centre face ──
    // CENTER (z = host centre + signed offset) is the natural anchor when the device rides at a fixed rise off
    // the host centre (e.g. SC vent grilles sit above their same-storey window centre). TOP/BOTTOM add a
    // half-extent to reach the named face. `shim.same_storey` constrains host selection to the placement's own
    // storey — required for vertically STACKED hosts (windows stack floor-on-floor; nearest-XY alone is ambiguous).
    // §BUG-A-OCC-SCOPE (2026-07-09, supersedes the earlier "deliberately RAW" note): the earlier scope-out was
    // because the MINED offset (VENT_WINDOW_SHIM) was measured against the window's RAW centre_z, so correcting
    // only the apply side introduced a fresh mismatch. MEASURED (scripts/witness_hostbind_agnostic.js H0): the
    // 7 SC grille-associated windows carry a REAL, consistent Z true-midpoint defect (true_z = raw_z − 0.0835m,
    // MAD≈0 — not noise), so VENT_WINDOW_SHIM's 0.415m raw-measured offset was itself contaminated (true rise
    // is 0.498m). Now BOTH sides use the true midpoint (`tz`, mining re-measured accordingly) — self-consistent.
    // XY uses `bh.x/bh.y` still (no window XY defect was ever measured; §BUG-A's proven defect is wall-linear,
    // not point-host XY — same "don't overfit past the evidence" scope discipline as before, now for X/Y only).
    var sign = mount === 'BOTTOM' ? -1 : 1;                       // TOP=+half above, BOTTOM=−half below, CENTER=face 0
    var faceHalf = mount === 'CENTER' ? 0 : 1;                    // CENTER rides the centre; TOP/BOTTOM the face
    var sameStorey = !!shim.same_storey;
    placements.forEach(function (p) {
      var best = Infinity, bh = null;
      for (var i = 0; i < hosts.length; i++) {
        var h = hosts[i];
        if (sameStorey && p.storey != null && h.st !== p.storey) continue;  // stacked-host disambiguation
        // §NOSPACES stacked-host disambiguation for measured-band placements (no storey names to match):
        // a candidate host must VERTICALLY INTERSECT the placement's own measured z-band — nearest-XY
        // alone binds a ground-floor light to a level-3 covering. No-band placements are untouched
        // (§STOREY-ZBAND scope note: the SIDE-branch _mountBand derivation is NOT applied here — this
        // branch's final pz comes from the HOST's own face, height_m is null on every TOP/BOTTOM/CENTER
        // shim row in both dialects, and the instrumented SampleCastle run proved this branch never fires
        // there (270/270 SIDE, 0 TBC) — no measured evidence a change is needed; same shared predicate).
        if (p.band && !_zOverlaps(h.tz - h.bz / 2, h.tz + h.bz / 2, p.band[0], p.band[1])) continue;
        var d = Math.hypot(p.x - h.x, p.y - h.y);                 // XY proximity = host association
        if (d < best) { best = d; bh = h; }
      }
      if (!bh || best > reach) {
        _ztrace(mount + ' REFUSE cls=' + p.ifc_class + ' storey="' + p.storey + '" band=' + JSON.stringify(p.band || null) +
          (bh ? ' nearest=' + bh.g + ' dist=' + best.toFixed(2) + '>reach=' + reach : ' no-host-in-band') +
          ' → floats at rule-z p.z=' + (+p.z).toFixed(2));
        refused++; refusedList.push(p); return;                   // no host in reach → honest refuse
      }
      var horiz = bh.bx >= bh.by_ ? 0 : 1;                        // host run axis (for yaw)
      var pz = bh.tz + sign * faceHalf * (bh.bz / 2) + sign * off; // named face of the TRUE host + offset
      _ztrace(mount + ' BIND cls=' + p.ifc_class + ' storey="' + p.storey + '" band=' + JSON.stringify(p.band || null) +
        ' host=' + bh.g + ' hostStorey="' + bh.st + '" pz=hostTz(' + bh.tz.toFixed(2) + ')' +
        (faceHalf ? (sign > 0 ? '+' : '-') + 'bz/2(' + (bh.bz / 2).toFixed(2) + ')' : '') +
        (off ? (sign > 0 ? '+' : '-') + 'off(' + off + ')' : '') + '=' + pz.toFixed(2));
      bound.push({ reanchor: p.reanchor, disc: p.disc, ifc_class: p.ifc_class, x: bh.x, y: bh.y, z: pz, yaw: horiz === 0 ? 0 : Math.PI / 2,
        storey: p.storey, host: bh.g, mount: mount, face: _faceFor(mount), prov: 'shim:host-' + hostClass + '-' + mount.toLowerCase(),
        bx: p.bx, by: p.by, bz: p.bz, prim: p.prim, src: p.src, snapDist: +best.toFixed(4), midVerified: bh.midVerified,
        band: p.band, geometry_hash: p.geometry_hash, bandMix: p.bandMix, meshFrom: p.meshFrom, mix: p.mix });        // §NOSPACES + §BAND-MIX carry-through (undefined on legacy walks)
    });
    return { bound: bound, refused: refused, refusedList: refusedList, hostCount: hosts.length, hostClass: hostClass, mount: mount, unverifiedHosts: unverifiedHosts };
  }

  // ── ROUTER ────────────────────────────────────────────────────────────────────────
  // Chain rules need real from/to elements in the TARGET building. Residents have no MEP
  // network → honest 0 (refusal), not a fabricated run.
  function route(disc, bdb) {
    var rr = _rows(_dbFor(disc), "SELECT * FROM rule_routing WHERE disc='" + _esc(disc) + "' AND pattern='nn'");
    var chains = [];
    rr.forEach(function (r) {
      var nf = _rows(bdb, "SELECT COUNT(*) c FROM elements_meta WHERE ifc_class='" + _esc(r.from_kind) + "'");
      var nt = _rows(bdb, "SELECT COUNT(*) c FROM elements_meta WHERE ifc_class='" + _esc(r.to_kind) + "'");
      var cf = nf.length ? nf[0].c : 0, ct = nt.length ? nt[0].c : 0;
      if (cf > 0 && ct > 0) chains.push({ from: r.from_kind, to: r.to_kind, pattern: 'nn', n_from: cf, n_to: ct });
    });
    return chains;
  }

  // ── ROUTER nn-CHAINS (live geometry) ────────────────────────────────────────────────
  // route() above only COUNTS endpoint classes (does the building have both?). routeChains
  // PRODUCES the real network: for each measured 'nn' rule, pair every from-element to its
  // NEAREST to-element in 3D, bounded by the measured max gap. A spatial hash (cell=bound)
  // keeps it O(n) — NOT brute-force n×m (4243×3821 pipe pairs would be 16M). NON-INVENT: every
  // segment joins TWO REAL elements at their REAL element_transforms positions; the only derived
  // thing is the nearest-neighbour pairing, capped at the measured gap so no implausibly long run
  // is fabricated. A from-element with no neighbour within the bound is HONESTLY skipped + counted.
  function _gapParams(pj) {
    var p = {}; try { p = JSON.parse(pj || '{}'); } catch (e) { p = {}; }
    return {                                                  // PLB uses *_m keys; ACMV uses nn_dist_*_m — accept both
      avg: (p.avg_gap_m != null) ? p.avg_gap_m : p.nn_dist_avg_m,
      max: (p.max_m != null) ? p.max_m : p.nn_dist_max_m,
      min: (p.min_m != null) ? p.min_m : p.nn_dist_min_m
    };
  }
  function _loadXYZ(bdb, cls) {
    return _rows(bdb,
      "SELECT m.guid g, t.center_x x, t.center_y y, t.center_z z " +
      "FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid WHERE m.ifc_class='" + _esc(cls) + "'");
  }
  // Same, with the AABB extent — needed for FACE routing (a run's physical line = centre ± half its dominant axis).
  function _loadXYZB(bdb, cls) {
    return _rows(bdb,
      "SELECT m.guid g, t.center_x x, t.center_y y, t.center_z z, t.bbox_x bx, t.bbox_y by_, t.bbox_z bz " +
      "FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid WHERE m.ifc_class='" + _esc(cls) + "'");
  }
  var _DERIVED_MAX_K = 4;                                     // when a rule has no measured max, bound = K×avg (logged)
  // ONE nn pass: for each ANCHOR element find the nearest CAND within `bound` (spatial-hash, O(n)).
  // Returns the paired list {ai, ci, gap} + the no-neighbour count + the mean gap of paired.
  function _nnPass(anchor, cand, bound) {
    var CELL = bound > 0 ? bound : 1, grid = {};
    var ck = function (a, b, c) { return a + ',' + b + ',' + c; };
    cand.forEach(function (p, i) {
      var k = ck(Math.floor(p.x / CELL), Math.floor(p.y / CELL), Math.floor(p.z / CELL));
      (grid[k] = grid[k] || []).push(i);
    });
    var pairs = [], noNbr = 0, sum = 0;
    anchor.forEach(function (f, fi) {
      var ix = Math.floor(f.x / CELL), iy = Math.floor(f.y / CELL), iz = Math.floor(f.z / CELL);
      var best = Infinity, bj = -1;
      for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) for (var dz = -1; dz <= 1; dz++) {
        var arr = grid[ck(ix + dx, iy + dy, iz + dz)]; if (!arr) continue;
        for (var a = 0; a < arr.length; a++) {
          var p = cand[arr[a]];
          if (p.g === f.g) continue;                         // self-pair guard (same-class nn, e.g. IfcMember→IfcMember)
          var d = Math.sqrt((f.x - p.x) * (f.x - p.x) + (f.y - p.y) * (f.y - p.y) + (f.z - p.z) * (f.z - p.z));
          if (d < best) { best = d; bj = arr[a]; }
        }
      }
      if (bj >= 0 && best <= bound) { pairs.push({ ai: fi, ci: bj, gap: best }); sum += best; }
      else { noNbr++; }
    });
    return { pairs: pairs, noNbr: noNbr, mean: pairs.length ? sum / pairs.length : Infinity };
  }
  // ── FACE routing (opt-in) ───────────────────────────────────────────────────────────
  // A duct/pipe RUN connects to a fitting at its END/FACE, not its CENTRE. Centre-nn pairs a large duct by its
  // far centre (inflated gap, wrong partner); FACE-nn measures the node→run LINE distance so the genuine touching
  // run is chosen. NON-INVENT: the line endpoints are MEASURED (centre ± half the dominant AABB axis; rotations are
  // π/2-multiples so the AABB long axis IS the run axis), no invented constant. Default OFF — live dwWalk is unchanged.
  function _segLine(s) {
    var ext = [s.bx || 0, s.by_ || 0, s.bz || 0], ax = 0;
    if (ext[1] > ext[ax]) ax = 1; if (ext[2] > ext[ax]) ax = 2;
    var h = ext[ax] / 2, a = [s.x, s.y, s.z], b = [s.x, s.y, s.z];
    a[ax] -= h; b[ax] += h; return { a: a, b: b, ax: ax };
  }
  // §FACE-SURFACE: MEASURED half-extent of an element's cross-section PERPENDICULAR to a run axis (mean of the two
  // perp half-extents). centre-to-line over-states a bulky element's gap by ~this much; subtracting it (clamped ≥0)
  // yields the surface-to-surface gap. NON-INVENT: bbox-derived, never a constant; 0 bbox → 0 (centre fallback).
  function _perpHalf(bx, by, bz, ax) {
    var e = [bx || 0, by || 0, bz || 0], perp = [0, 1, 2].filter(function (i) { return i !== ax; });
    return (e[perp[0]] / 2 + e[perp[1]] / 2) / 2;
  }
  function _ptSeg(px, py, pz, a, b) {
    var abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
    var apx = px - a[0], apy = py - a[1], apz = pz - a[2];
    var l2 = abx * abx + aby * aby + abz * abz;
    var t = l2 > 0 ? (apx * abx + apy * aby + apz * abz) / l2 : 0;
    t = t < 0 ? 0 : (t > 1 ? 1 : t);
    var cx = a[0] + t * abx, cy = a[1] + t * aby, cz = a[2] + t * abz;
    return Math.sqrt((px - cx) * (px - cx) + (py - cy) * (py - cy) + (pz - cz) * (pz - cz));
  }
  // For each NODE (fitting/terminal) find the nearest RUN by point-to-LINE distance within bound (spatial-hash on
  // the run's endpoints + midpoint, so a long run that spans many cells is still found from the node's cell).
  function _nnPassFace(nodes, runs, bound) {
    var CELL = bound > 0 ? bound : 1, grid = {};
    var ck = function (a, b, c) { return a + ',' + b + ',' + c; };
    var lines = runs.map(_segLine);
    runs.forEach(function (r, i) {
      var L = lines[i];
      [L.a, L.b, [(L.a[0] + L.b[0]) / 2, (L.a[1] + L.b[1]) / 2, (L.a[2] + L.b[2]) / 2]].forEach(function (q) {
        var k = ck(Math.floor(q[0] / CELL), Math.floor(q[1] / CELL), Math.floor(q[2] / CELL));
        (grid[k] = grid[k] || []).push(i);
      });
    });
    var pairs = [], noNbr = 0, sum = 0;
    nodes.forEach(function (f, fi) {
      var ix = Math.floor(f.x / CELL), iy = Math.floor(f.y / CELL), iz = Math.floor(f.z / CELL);
      var best = Infinity, bj = -1, seen = {};
      for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) for (var dz = -1; dz <= 1; dz++) {
        var arr = grid[ck(ix + dx, iy + dy, iz + dz)]; if (!arr) continue;
        for (var a = 0; a < arr.length; a++) {
          var si = arr[a]; if (seen[si]) continue; seen[si] = 1;
          if (runs[si].g === f.g) continue;
          var d = _ptSeg(f.x, f.y, f.z, lines[si].a, lines[si].b);
          if (d < best) { best = d; bj = si; }
        }
      }
      if (bj >= 0 && best <= bound) {
        // §FACE-SURFACE: surface-to-surface gap = centre-line gap − both perp half-sections (measured), clamped ≥0.
        var ax = lines[bj].ax, r = runs[bj];
        var gSurf = Math.max(0, best - _perpHalf(r.bx, r.by_, r.bz, ax) - _perpHalf(f.bx, f.by_, f.bz, ax));
        pairs.push({ ni: fi, ri: bj, gap: best, gapSurface: gSurf }); sum += best;
      }
      else { noNbr++; }
    });
    return { pairs: pairs, noNbr: noNbr, mean: pairs.length ? sum / pairs.length : Infinity };
  }
  function routeChains(disc, bdb, opts) {
    // (rule source = _dbFor(disc) below, so a borrowed discipline routes from its own ruleset)
    opts = opts || {};
    var rr = _rows(_dbFor(disc), "SELECT * FROM rule_routing WHERE disc='" + _esc(disc) + "' AND pattern='nn'");
    var segs = [], byRule = [];
    rr.forEach(function (r) {
      var gp = _gapParams(r.params_json);
      if (gp.avg == null && gp.max == null) {                // no measured gap → cannot bound → honest skip
        byRule.push({ from: r.from_kind, to: r.to_kind, segs: 0, noNbr: 0, skipped: 'no-measured-gap' });
        return;
      }
      var bound = (gp.max != null) ? gp.max : _DERIVED_MAX_K * gp.avg;
      var gapSource = (gp.max != null) ? 'measured-max' : 'derived-from-avg';
      var from = _loadXYZ(bdb, r.from_kind), to = _loadXYZ(bdb, r.to_kind);
      if (!from.length || !to.length) {                      // building lacks one endpoint class → honest 0
        byRule.push({ from: r.from_kind, to: r.to_kind, segs: 0, noNbr: 0, skipped: 'no-endpoints' });
        return;
      }
      // FACE mode (opt-in): pair each NODE to the nearest RUN by point-to-line distance (the run's real face),
      // not centre-to-centre. The RUN is the *Segment class; the NODE is the other. from_guid/to_guid still follow
      // the rule's from_kind/to_kind. NON-INVENT: real positions + measured AABB line; bounded by the measured gap.
      if (opts.toFace) {
        var fromIsRun = /Segment/.test(r.from_kind);
        var runCls = fromIsRun ? r.from_kind : r.to_kind, nodeCls = fromIsRun ? r.to_kind : r.from_kind;
        var runs = _loadXYZB(bdb, runCls), nodes = _loadXYZB(bdb, nodeCls);  // nodes WITH bbox → §FACE-SURFACE gapSurface
        var fp = _nnPassFace(nodes, runs, bound);
        fp.pairs.forEach(function (pr) {
          var nEl = nodes[pr.ni], rEl = runs[pr.ri];
          var fEl = fromIsRun ? rEl : nEl, tEl = fromIsRun ? nEl : rEl;
          segs.push({ disc: disc, rule: 'nn', from_kind: r.from_kind, to_kind: r.to_kind,
            from_guid: fEl.g, to_guid: tEl.g, from: [fEl.x, fEl.y, fEl.z], to: [tEl.x, tEl.y, tEl.z],
            gap: +pr.gap.toFixed(4), gapSurface: +pr.gapSurface.toFixed(4),  // §FACE-SURFACE: surface-to-surface gap
            bound: +(+bound).toFixed(4), gapSource: gapSource, mode: 'face' });
        });
        byRule.push({ from: r.from_kind, to: r.to_kind, segs: fp.pairs.length, noNbr: fp.noNbr,
          bound: +(+bound).toFixed(4), gapSource: gapSource, avg_measured: gp.avg, iterDir: 'node→run-face',
          meanGap: +fp.mean.toFixed(4), mode: 'face' });
        return;
      }
      // The rule declares from→to, but its measured avg gap was mined from whichever endpoint set is the
      // LEAF (one connection per device). Routing the wrong way pairs sparse devices across the room (inflated
      // mean, fabricated long links). So run nn BOTH orientations and KEEP THE TIGHTER (smaller mean gap) — the
      // direction where every iterated element has a genuine nearby partner = the real connectivity. NON-INVENT:
      // both passes use only real positions; we choose the orientation that fabricates the least gap. Segments
      // always record from_guid/to_guid by the RULE's from_kind/to_kind, regardless of which set we iterated.
      var fwd = _nnPass(from, to, bound);                    // anchor=from, cand=to
      var rev = _nnPass(to, from, bound);                    // anchor=to,   cand=from
      var useRev = rev.mean < fwd.mean;
      var chosen = useRev ? rev : fwd;
      var iterDir = useRev ? 'to→from' : 'from→to';
      chosen.pairs.forEach(function (pr) {
        // map the paired indices back to from-class / to-class endpoints (rule semantics, not iteration order)
        var fEl = useRev ? from[pr.ci] : from[pr.ai];
        var tEl = useRev ? to[pr.ai] : to[pr.ci];
        segs.push({ disc: disc, rule: 'nn', from_kind: r.from_kind, to_kind: r.to_kind,
          from_guid: fEl.g, to_guid: tEl.g, from: [fEl.x, fEl.y, fEl.z], to: [tEl.x, tEl.y, tEl.z],
          gap: +pr.gap.toFixed(4), bound: +(+bound).toFixed(4), gapSource: gapSource });
      });
      byRule.push({ from: r.from_kind, to: r.to_kind, segs: chosen.pairs.length, noNbr: chosen.noNbr,
        bound: +(+bound).toFixed(4), gapSource: gapSource, avg_measured: gp.avg, iterDir: iterDir,
        meanGap: +chosen.mean.toFixed(4) });
    });
    return { segs: segs, byRule: byRule };
  }

  // ── PATTERN-TOPOLOGY BRIDGE (RESUME_MODELLER_WALK_SUBSTRATE.md §CAMPAIGN M1, REDIRECTED 2026-07-07: bridge
  // ARC-derived anchors into routewalker.js's ALREADY-PROVEN ad_mep_pattern engine — do not reinvent a second,
  // less-tested generation mechanism here) ──────────────────────────────────────────────────────────────────
  // routewalker.js's _rwApplyPattern/_rwPairSegments is a faithful JS port of RouteWalker.java (same node-type
  // mapping, same nearest-unmatched-anchor pairing, same GRADIENT slope rule, same ARC-clash skip — the engine
  // DAGCompiler's RouteWalkerTest.java exercises 7/7 against HospitalAuckland, PR #450/#456). It is normally
  // anchor-DEPENDENT: it reads PRE-MINED ad_mep_anchor rows keyed to one of 3 hardcoded building names via
  // mep_rw.db (the "drop a BOM assembly" flow, modeller.html autoRouteMEP). This bridges the SAME pairing engine
  // to an ARBITRARY opened ARC-only building by deriving the anchor roles LIVE, mirroring defaultSeed()'s own
  // technique (a real element, heuristically picked, human-confirmable):
  //   METER   = the service-entry door (defaultSeed, IfcDoor)            — CW's mains connection point.
  //   STACK   = the nearest real stair/riser core (defaultSeed, IfcStair) — SP's vertical drain-stack point
  //             (ad_mep_anchor's schema has no separate STACK anchor_type — a METER-typed anchor becomes a
  //             STACK NODE only when the pattern discipline is SP; _rwToNodeType's own mapping, unchanged here).
  //   FIXTURE = this discipline's OWN measured density-placed fixtures (place()) — already non-invented.
  //   JUNCTION= real corridor WAYPOINTS, sampled off SeedTrunk.planTrunk's already-proven, wall-avoiding
  //             Dijkstra backbone (reuses seed_trunk's corridor derivation for WAYPOINT POSITIONS ONLY — the
  //             actual pairing/gradient/clash DECISION is routewalker's own _rwPairSegments, untouched).
  // SCOPE, MEASURED not assumed: `ad_mep_pattern` carries rows for exactly two disciplines, 'CW' (pressurised
  // cold-water supply) and 'SP' (gravity soil/waste drain) — both PLUMBING sub-networks (routewalker.js's own
  // RW_DISC_TO_COORD: CW/SP→DWATER/DRAIN, same table PLB→DWATER). So this bridges disc_walker's 'PLB' discipline
  // to a CW pass + an SP pass. ELEC/ACMV/FP had ZERO ad_mep_pattern rows until §MEP-ROUTE-DISC (2026-09-26,
  // MODELLER_MASTER NEXT #4) MINED and authored them the same way CW/SP were (IFCtoERP.java seedMepPatterns:
  // axis-dominance counts of the discipline's real straight segments + measured nearest-element node roles; every
  // row's `notes` cites its counts and example guids, `source_building` the IFC). A discipline absent from the
  // map below still honestly REFUSES (no pattern to walk) — refuse-beats-fabricate. NON-INVENT: every anchor is a real element
  // position (door/stair/measured-generated-fixture) or a real wall-avoiding corridor waypoint; the pairing/
  // gradient/clash logic is routewalker.js's own proven code, called, never re-implemented.
  //   FP  → FP_TERMINAL_01 (D1): 2,672 'jkrME_pipe_Poly Steel' IfcPipeSegment of SJTII_Terminal — the nearest pipe of
  //         909/909 IfcFireSuppressionTerminal (median 0.053 m); X 1,092 / Y 380 / Z 1,205 drops; product FP_Drop_Pipe.
  //   ACMV → ACMV_TERMINAL_01 (D2): 420 'Rectangular Duct:jkrME_duct_Radius Elbows / Taps' IfcDuctSegment of SJTII_Terminal,
  //         X 204 / Y 156 / Z 60; 713 IfcDuctFitting junctions; 289 IfcAirTerminal fed by flex (157) or a tap (132). No
  //         METER step: the Terminal models no AHU/plant. Product = the section mode 150×150 mm (RW_REAL_CROSSSECTION.ACMV).
  //   ELEC → ELEC_DUPLEX_01 (D3): the Duplex federated MEP's 10 'Conduit with Fittings:Electrical Metallic Tubing (EMT)'
  //         IfcFlowSegment + 8 elbows + 2 IfcFlowTerminal '400 A' panels = a FEEDER (panel rise Z, ceiling mains Y/X); no
  //         source anywhere wires a branch to a fixture, so ELEC routes MAINS ONLY (no JUNCTION→FIXTURE step — SPEC Q4).
  var _RW_PATTERN_DISC = { PLB: ['CW', 'SP'], FP: ['FP'], ACMV: ['ACMV'], ELEC: ['ELEC'] };   // disc_walker disc -> routewalker pattern discipline(s)
  // real IfcStair columns, deduped by XY (mirrors modeller.html's own _seedRisers) — the riser/STACK candidates
  // SeedTrunk climbs and this bridge treats as the SP discipline's STACK proxy.
  function _risers(bdb) {
    var r = _rows(bdb, "SELECT m.guid g, t.center_x x, t.center_y y FROM elements_meta m JOIN element_transforms t " +
      "ON m.guid=t.guid WHERE m.ifc_class LIKE '%Stair%'");
    var out = [];
    r.forEach(function (s) { if (!out.some(function (o) { return Math.hypot(o.x - s.x, o.y - s.y) < 0.5; })) out.push(s); });
    return out;
  }
  // Real STR members (columns/beams/struts) as clash boxes — SAME shape as routewalker.js's own
  // _rwLoadArcEnvelope ({cx,cy,cz,w,d,h}), so the two arrays concat directly into ONE envelope _rwPairSegments
  // already knows how to clash-check against. FOLLOW-UP fix (RESUME_MODELLER_WALK_SUBSTRATE.md, found by
  // witness_str_mep_clash_gate.js M2, 1/63 real penetration): routewalker.js's OWN clash gate
  // (_rwLoadArcEnvelope) only ever queried ARC walls/slabs/roof/covering — a real STR column was never in the
  // bus a pattern-bridged pipe run was checked against. This is the ARC-envelope's exact sibling query, just
  // discipline='STR' + the structural classes, so a routed run now honestly refuses (or the pairing engine
  // routes AROUND it — same clash-skip `_rwPairSegments` already applies to ARC) when it would penetrate real
  // structure, not just real architecture.
  function _strEnvelope(bdb) {
    return _rows(bdb,
      "SELECT t.center_x cx, t.center_y cy, t.center_z cz, t.bbox_x w, t.bbox_y d, t.bbox_z h " +
      "FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid " +
      "WHERE m.discipline='STR' AND m.ifc_class IN ('IfcColumn','IfcBeam','IfcMember')")
      .filter(function (b) { return b.w > 0 && b.d > 0 && b.h > 0; });
  }
  // Correct axis-aligned segment-vs-envelope-box overlap — the REAL fix, found while wiring the STR envelope
  // above. routewalker.js's OWN _rwPairSegments clash-skip calls _rwClashesWithArc with a box shaped
  // [crossSection, crossSection, LEN] — i.e. it ALWAYS treats the THIRD (Z) axis as the pipe's long axis,
  // regardless of whether the run is actually horizontal (X or Y, the common case for a corridor/pattern run).
  // A horizontal run's clash box is therefore a thin 0.075m×0.075m COLUMN at its midpoint that never reaches
  // sideways along the run's real path — so adding _strEnvelope to arcEnv alone did NOT change the segment
  // count (verified: re-ran witness_route_pattern_bridge.js/witness_str_mep_clash_gate.js, chainSegs unchanged,
  // the 2.6cm penetration still present) — the missing envelope was never the actual blocker, the box
  // orientation was. NOT fixed inside routewalker.js itself (a separate file with its own witness suite this
  // session is careful not to widen scope into) — instead this is an ADDITIONAL, correctly-oriented AABB
  // check disc_walker.js applies as an authoritative POST-filter on _rwPairSegments' output. Safe because every
  // pattern step declares a direction_axis (X/Y/Z) — these runs are axis-aligned BY CONSTRUCTION, so a plain
  // axis-aligned box (spanning the segment's real extent on whichever axis it actually moves along, inflated
  // by the pipe's real half cross-section on the other two) is exact, not an approximation.
  function _envelopeClash(from, to, envelope, halfWidth) {
    var minX = Math.min(from[0], to[0]) - halfWidth, maxX = Math.max(from[0], to[0]) + halfWidth;
    var minY = Math.min(from[1], to[1]) - halfWidth, maxY = Math.max(from[1], to[1]) + halfWidth;
    var minZ = Math.min(from[2], to[2]) - halfWidth, maxZ = Math.max(from[2], to[2]) + halfWidth;
    for (var i = 0; i < envelope.length; i++) {
      var e = envelope[i];
      var ox = Math.min(maxX, e.cx + e.w / 2) - Math.max(minX, e.cx - e.w / 2);
      var oy = Math.min(maxY, e.cy + e.d / 2) - Math.max(minY, e.cy - e.d / 2);
      var oz = Math.min(maxZ, e.cz + e.h / 2) - Math.max(minZ, e.cz - e.h / 2);
      if (ox > 0 && oy > 0 && oz > 0) return true;
    }
    return false;
  }
  // Sample SeedTrunk's corridor backbone every `step` metres into JUNCTION-role waypoint anchors. Pure position
  // derivation — no pairing decision made here (that is entirely _rwPairSegments' job on the anchors we hand it).
  function _corridorJunctions(bdb, seed, placements, sub, opts) {
    var ST = (opts && opts.SeedTrunk) || ROOT.SeedTrunk;
    if (!ST) return [];
    var risers = _risers(bdb);
    var net = ST.planTrunk(bdb, placements, seed, risers, { storeys: sub, groundStorey: seed.storey, geoDb: opts && opts.geoDb });
    if (net.refused === true) return [];
    var STEP = (opts && opts.junctionStep > 0) ? opts.junctionStep : 3, out = [], seen = {}, n = 0;
    net.storeys.forEach(function (st) {
      (st.edges || []).forEach(function (poly) {
        var acc = 0;
        for (var i = 1; i < poly.length; i++) {
          var a = poly[i - 1], b = poly[i];
          acc += Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]) + (b[2] - a[2]) * (b[2] - a[2]));
          if (acc >= STEP) {
            var k = b[0].toFixed(2) + ',' + b[1].toFixed(2) + ',' + b[2].toFixed(2);
            if (!seen[k]) { seen[k] = 1; out.push({ anchorId: 'JN' + (n++), anchorType: 'GENERIC', x: b[0], y: b[1], z: b[2], storey: st.name }); }
            acc = 0;
          }
        }
      });
    });
    return out;
  }
  function routePattern(disc, bdb, opts) {
    opts = opts || {};
    var loadSteps = opts.loadPatternSteps || ROOT._rwLoadPatternSteps;
    var pair = opts.pairSegments || ROOT._rwPairSegments;
    var loadArc = opts.loadArcEnvelope || ROOT._rwLoadArcEnvelope;
    if (typeof loadSteps !== 'function' || typeof pair !== 'function') {
      return { segs: [], refused: true, reason: 'routewalker.js pattern engine not loaded' };
    }
    // routewalker.js's _rwLoadPatternSteps reads its OWN module-scope _rwDb (populated only after rwInit(SQL,
    // baseUrl) resolves, today only awaited by the BOM-drop flow's _rwReadyOnce()). Rather than reach into that
    // async init from here (this function stays sync, like routeChains/place — no new async surface on the
    // live walk path), honestly refuse when it hasn't run yet; the caller wires rwInit() before Walk (see
    // RESUME_MODELLER_WALK_SUBSTRATE.md M1 follow-on note) or passes opts.loadPatternSteps/opts.pairSegments
    // directly (a witness's own explicit rwInit, as this file's tests do).
    if (!opts.loadPatternSteps && !(opts.rwReady != null ? opts.rwReady : ROOT._rwReady)) {
      return { segs: [], refused: true, reason: 'routewalker.js mep_rw.db pattern table not loaded (call rwInit first)' };
    }
    var rwDiscs = (opts.rwPatternDisc || _RW_PATTERN_DISC)[disc];
    if (!rwDiscs) return { segs: [], refused: true, reason: 'no ad_mep_pattern coverage for ' + disc + ' (pattern-mapped: ' + Object.keys(opts.rwPatternDisc || _RW_PATTERN_DISC).join('/') + ')' };
    var sub = opts.storeys || substrate(bdb);
    if (!sub.length) return { segs: [], refused: true, reason: 'no habitable storeys' };
    var placements = opts.placements || place(disc, sub, bdb);
    if (!placements.length) return { segs: [], refused: true, reason: 'no measured placement rule for ' + disc };
    var seed = (opts.seed && opts.seed.guid) ? opts.seed : defaultSeed(bdb, {});
    if (seed.refused) return { segs: [], refused: true, reason: seed.reason };
    var riser = defaultSeed(bdb, { classes: ['IfcStair'] });    // STACK proxy; refusal here is honest (e.g. single-storey)
    var junctions = _corridorJunctions(bdb, seed, placements, sub, opts);
    var fixtureAnchors = placements.map(function (p, i) {
      return { anchorId: 'FX' + i, anchorType: 'FIXTURE', x: p.x, y: p.y, z: p.z, storey: p.storey };
    });
    // FOLLOW-UP fix: the clash envelope is ARC (walls/slabs/roof/covering, routewalker.js's own query) PLUS
    // real STR members (columns/beams/struts) — a routed run must clash-refuse against BOTH, not just ARC.
    // opts.arcEnvelope (a caller override) is honoured AS-IS (no STR appended) — that override existed before
    // this fix and callers using it explicitly opt out of the default envelope entirely (e.g. a witness that
    // wants to isolate the ARC-only behaviour). opts.strEnvelope lets a caller override the STR side alone.
    var arcEnv = opts.arcEnvelope ||
      (typeof loadArc === 'function' ? loadArc(bdb) : []).concat(opts.strEnvelope || _strEnvelope(bdb));
    var segs = [], byRule = [];
    rwDiscs.forEach(function (rwd) {
      // Defensive boundary: routewalker.js's rwInit has a KNOWN latent bug (found this pass, not fixed here —
      // out of scope, a separate file with its own witness suite) — it sets its readiness flag TRUE before
      // confirming mep_rw.db actually parsed (a failed/404 fetch can leave _rwReady=true over a garbage DB
      // handle); the first real query against it then throws deep inside loadSteps/pair. That must never crash
      // the WHOLE walk (refuse-beats-fabricate applies to engine failures too, not just missing data) — so this
      // pass is try/catched into an honest per-rwd skip, exactly like assemble()'s own try/catch in modeller.html.
      try {
        var steps = loadSteps(rwd, opts.buildingType || 'GENERIC');
        if (!steps.length) { byRule.push({ from: 'pattern:' + rwd, to: disc, mode: rwd, segs: 0, noNbr: 0, skipped: 'no-pattern-steps' }); return; }
        // METER role: the door-seed feeds CW's mains entry; the stair-riser feeds SP's STACK (via _rwToNodeType's
        // own METER->STACK mapping for discipline='SP') — kept SEPARATE per pass so a stair is never mistaken for
        // a cold-water main and a door is never mistaken for a drain stack.
        var meterAnchor = (rwd === 'SP')
          ? (riser.refused ? null : { anchorId: 'STK0', anchorType: 'METER', x: riser.x, y: riser.y, z: riser.z, storey: riser.storey })
          : { anchorId: 'MTR0', anchorType: 'METER', x: seed.x, y: seed.y, z: seed.z, storey: seed.storey };
        if (!meterAnchor) { byRule.push({ from: 'pattern:' + rwd, to: disc, mode: rwd, segs: 0, noNbr: 0, skipped: 'no-stack-riser' }); return; }
        var anchors = fixtureAnchors.concat(junctions, [meterAnchor]);
        var out = [];
        pair(rwd, steps, anchors, arcEnv, out);
        // Authoritative post-filter (see _envelopeClash above) — routewalker.js's own internal clash-skip
        // mis-orients its box for horizontal runs, so re-check every emitted segment properly before accepting
        // it. halfWidth mirrors routewalker.js's OWN measured pipe cross-section (RW_PIPE_CROSS/1000/2), not an
        // invented constant; opts.pipeHalfWidth lets a caller override for a witness. §MEP-ROUTE-DISC: a bulky
        // discipline (a duct) is checked at ITS real half-section (rwCrossSectionFor, WalkerDoctrine §8) when that is
        // larger — max(), so CW/SP (25.4 / 48.3 mm, both under 75 mm) keep the exact half-width they had (PLB runs unchanged).
        var _xsB = (typeof ROOT.rwCrossSectionFor === 'function') ? ROOT.rwCrossSectionFor(rwd) : null;
        var _realHalf = (_xsB && _xsB.real) ? Math.max(_xsB.w, _xsB.h) / 2 : 0;
        var halfW = (opts.pipeHalfWidth > 0) ? opts.pipeHalfWidth : Math.max(ROOT.RW_PIPE_CROSS ? ROOT.RW_PIPE_CROSS / 1000 / 2 : 0.0375, _realHalf);
        var envClashed = 0;
        out.forEach(function (s) {
          if (_envelopeClash(s.from, s.to, arcEnv, halfW)) { envClashed++; return; }
          segs.push({ disc: disc, rule: 'pattern:' + rwd, from_kind: 'RW_' + rwd, to_kind: 'RW_' + rwd,
            from: s.from, to: s.to, storey: s.storey, mode: 'pattern-bridge', axis: s.axis });
        });
        byRule.push({ from: 'pattern:' + rwd, to: disc, mode: rwd, segs: out.length - envClashed, noNbr: envClashed,
          steps: steps.length, anchors: anchors.length, envelopeClashed: envClashed });
      } catch (e) {
        byRule.push({ from: 'pattern:' + rwd, to: disc, mode: rwd, segs: 0, noNbr: 0, skipped: 'engine-error: ' + (e && e.message) });
      }
    });
    return { segs: segs, refused: false, seed: seed, riser: riser.refused ? null : riser, byRule: byRule,
      anchorCounts: { fixture: fixtureAnchors.length, junction: junctions.length } };
  }

  // ── M5: BEND/TEE FITTING PLACEMENT (RESUME_MODELLER_WALK_SUBSTRATE.md §CAMPAIGN M5 SPEC, 2026-07-07) ──────
  // routePattern()'s (and routewalker.js's own rwRouteSegments()'s) segments are independent straight runs
  // with NO adjacency/merge logic between them (routewalker.js's rwSweepOps maps each 1:1 to its own
  // GEOM_SWEEP) — a direction change today is just two straight tubes meeting at a shared point, rendered as
  // one continuous tube (M4). This bend-finder groups segments of the SAME sub-network (from_kind — 'RW_CW'
  // vs 'RW_SP' are DIFFERENT pipe services and must never be joined into one fake fitting just because they
  // independently sample the same shared corridor JUNCTION waypoint — routePattern computes `junctions` ONCE
  // and re-uses it for BOTH the CW and SP passes, so a coincident coordinate across the two is a sampling
  // artefact, not a real shared pipe joint) by COINCIDENT endpoint (a real shared anchor, rounded to
  // BEND_ANCHOR_TOL decimal places) and classifies what meets there:
  //   N=2, outward vectors ~antiparallel -> STRAIGHT (no fitting — M4's continuous-tube rendering is correct
  //                                          as-is; this is the REGRESSION GUARD the M5 witness checks)
  //   N=2, NOT antiparallel              -> ELBOW (2-way bend)
  //   N=3                                -> TEE (the catalog's only 3-port generic fitting — a documented
  //                                          simplification: this does not distinguish a true in-line branch
  //                                          from a Y/wye junction; the catalog carries no separate wye/cross
  //                                          part, so every 3-way junction maps to the one 3-port fitting it has)
  //   N>=4                               -> REFUSE (no catalog fitting for a 4+-way cross — refuse-beats-
  //                                          fabricate, logged, never a placeholder)
  var BEND_ANCHOR_TOL = 3;                // decimal places for the coincident-endpoint key (~1mm at metre scale)
  var BEND_STRAIGHT_DOT = 0.999;          // dot(u1,u2) <= -this = antiparallel enough to call it a straight run
  function _bendKey(p) { return p[0].toFixed(BEND_ANCHOR_TOL) + ',' + p[1].toFixed(BEND_ANCHOR_TOL) + ',' + p[2].toFixed(BEND_ANCHOR_TOL); }
  function _vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function _vAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function _vLen(v) { return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); }
  function _vNorm(v) { var l = _vLen(v); return l > 1e-9 ? [v[0] / l, v[1] / l, v[2] / l] : [0, 0, 0]; }
  function _vDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function _vCross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }

  // Group segs by shared anchor -> joint descriptors. opts.networkKey overrides the default (from_kind, falling
  // back to disc) grouping — a witness can pass a stricter/looser key to prove the CW/SP separation matters.
  function bendFinder(segs, opts) {
    opts = opts || {};
    var netKey = opts.networkKey || function (s) { return s.from_kind || s.disc; };
    var nets = {};
    (segs || []).forEach(function (s) {
      if (_vLen(_vSub(s.to, s.from)) < 1e-6) return;              // zero-length segment — nothing to bend
      var k = netKey(s); (nets[k] = nets[k] || []).push(s);
    });
    var out = [];
    Object.keys(nets).forEach(function (nk) {
      var byAnchor = {};
      nets[nk].forEach(function (s) {
        var dir = _vNorm(_vSub(s.to, s.from));
        (byAnchor[_bendKey(s.from)] = byAnchor[_bendKey(s.from)] || []).push({ seg: s, out: dir });                 // outward = downstream, away from this anchor
        (byAnchor[_bendKey(s.to)] = byAnchor[_bendKey(s.to)] || []).push({ seg: s, out: [-dir[0], -dir[1], -dir[2]] }); // outward = upstream, away from this anchor
      });
      Object.keys(byAnchor).forEach(function (ak) {
        var touches = byAnchor[ak], n = touches.length;
        if (n < 2) return;
        var coord = ak.split(',').map(Number);
        var vectors = touches.map(function (t) { return t.out; });
        if (n === 2) {
          var dp = _vDot(vectors[0], vectors[1]);
          if (dp <= -BEND_STRAIGHT_DOT) return;                    // antiparallel -> straight-through, no fitting
          out.push({ network: nk, anchor: coord, kind: 'ELBOW', n: 2, vectors: vectors, dot: dp });
        } else if (n === 3) {
          out.push({ network: nk, anchor: coord, kind: 'TEE', n: 3, vectors: vectors });
        } else {
          out.push({ network: nk, anchor: coord, kind: 'REFUSE', n: n, vectors: vectors,
            reason: n + '-way junction has no catalog fitting (elbow/tee only)' });
        }
      });
    });
    return out;
  }

  // ── Fitting rotation: real angle-bisector trig between the adjoining run direction vectors — the genuinely
  // NEW part (M5 SPEC item 4): searched disc_walker.js's own SIDE/TOP/BOTTOM hostBind branches + arc_editable.js's
  // rotation handling for existing bisector/miter/atan2 two-vector-to-rotation logic — NONE found; every existing
  // rotation in this codebase is either a stored single rotation_z or a dominant-AABB-axis pick (0/π/2 only, the
  // M6 heuristic). This is new engineering, not reuse.
  //
  // PLACEMENT CONVENTION (a real decision this task must disclose, since the generic catalog meshes — measured
  // directly, see session report — carry no documented canonical port axis: FITTING_ELBOW_GENERIC's own local
  // mesh is close to symmetric about the anchor, likely a low-poly generic placeholder, not a faithfully-modeled
  // bend): the fitting's LOCAL reference direction is +X; final orientation rotates local +X onto the BISECTOR
  // of every adjoining outward run vector at the joint. For N=2 this is the standard angle-bisector formula
  // normalize(u1+u2); it generalizes cleanly to a 3-way TEE as the vector-sum mean direction (no single true
  // bisector exists for 3 non-coplanar vectors — the normalized sum is the well-defined, hand-checkable choice
  // used here, consistent with assemble()'s own existing "mean incident run vector" orientation convention a few
  // hundred lines up — same idea, extended here into a full rotation instead of a bare direction).
  //
  // Horizontal case (bisector.z ~ 0 — the common Manhattan-turn bend, and the ONLY case every OTHER rotation in
  // this codebase supports, see M6's own finding): plain yaw (placement.rot degrees), matching place()'s yaw-only
  // path. Non-horizontal (a REAL vertical run exists in Duplex's own SP network — the STACK riser drop) uses
  // place()'s already-existing 3-axis quaternion path (rotX/rotY/rotZRad) via a dependency-free "rotate a
  // reference vector onto a target vector" quaternion + XYZ-Euler decomposition — the SAME algorithm THREE.js's
  // own Quaternion.setFromUnitVectors + Euler.setFromRotationMatrix('XYZ') use (ported here, not re-derived, so
  // it runs identically in Node — this witness's hand-calculated proof, no window.THREE — and in the browser,
  // where place() reconstructs the identical Euler from rotX/rotY/rotZRad using THREE itself).
  var FIT_REF = [1, 0, 0];
  var FIT_HORIZ_TOL = 1e-4;                // |bisector.z| below this -> treat the bend as horizontal (yaw-only)
  function _quatFromTo(ref, target) {
    var d = _vDot(ref, target);
    if (d < -0.999999) {                   // ref and target opposite (180°) -> any axis perpendicular to ref works
      var alt = Math.abs(ref[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
      var axis = _vNorm(_vCross(ref, alt));
      return [axis[0], axis[1], axis[2], 0];
    }
    var c = _vCross(ref, target), w = d + 1;
    var l = Math.sqrt(c[0] * c[0] + c[1] * c[1] + c[2] * c[2] + w * w);
    return l > 1e-12 ? [c[0] / l, c[1] / l, c[2] / l, w / l] : [0, 0, 0, 1];
  }
  // Quaternion -> Euler 'XYZ' (three.js's own Euler.setFromRotationMatrix('XYZ') algorithm, ported verbatim —
  // MUST agree with it bit-for-bit, since place()'s 3-axis branch reconstructs a THREE.Euler from exactly these
  // three numbers; a hand-rolled DIFFERENT formula would silently misplace every non-horizontal fitting).
  function _quatToEulerXYZ(q) {
    var x = q[0], y = q[1], z = q[2], w = q[3];
    var m11 = 1 - 2 * (y * y + z * z), m12 = 2 * (x * y - w * z), m13 = 2 * (x * z + w * y);
    var m21 = 2 * (x * y + w * z), m22 = 1 - 2 * (x * x + z * z), m23 = 2 * (y * z - w * x);
    var m31 = 2 * (x * z - w * y), m32 = 2 * (y * z + w * x), m33 = 1 - 2 * (x * x + y * y);
    var ey = Math.asin(Math.max(-1, Math.min(1, m13)));
    var ex, ez;
    if (Math.abs(m13) < 0.9999999) { ex = Math.atan2(-m23, m33); ez = Math.atan2(-m12, m11); }
    else { ex = Math.atan2(m32, m22); ez = 0; }
    return [ex, ey, ez];
  }
  // vectors: the outward run direction unit vectors touching one joint (2 for an elbow, 3 for a tee). Returns
  // { bisector:[x,y,z], horizontal, rot (deg, yaw-only path), rotX, rotY, rotZRad (3-axis path, non-horizontal
  // only) } — shape matches `place()`'s placement fields exactly (bonsai_library.js place()/foldInsert).
  function fittingOrientation(vectors) {
    var sum = (vectors || []).reduce(function (a, v) { return _vAdd(a, v); }, [0, 0, 0]);
    if (_vLen(sum) < 1e-6) return { bisector: [0, 0, 0], degenerate: true, rot: 0 };  // exactly-opposing set — no well-defined bisector
    var bis = _vNorm(sum);
    if (Math.abs(bis[2]) < FIT_HORIZ_TOL) {
      return { bisector: bis, horizontal: true, rot: Math.atan2(bis[1], bis[0]) * 180 / Math.PI };
    }
    var q = _quatFromTo(FIT_REF, bis), e = _quatToEulerXYZ(q);
    return { bisector: bis, horizontal: false, rot: 0, rotX: e[0], rotZRad: e[1], rotY: -e[2] };
  }
  // ── M6: REAL mini-BOM RosettaStone lookup, checked BEFORE fittingOrientation's bisector (WalkerDoctrine.md
  // §7 / prompts/Modeller/DISC_Walker/DISC_ROSETTASTONE_MEP_MINISET.md Task 4) ─────────────────────────────
  // fittingOrientation's bisector trig (above) is PROVEN WRONG on real data: on a real tee it predicts ~-45°
  // vs the real ~135°-off π/2 axis-aligned turn; on a real reducer/transition (coaxial — path direction does
  // NOT change) it predicts ZERO rotation vs the real compound (−π/2, π/2, 0) turn that re-orients the
  // piece's own authored local mesh axes — something no path-vector bisector can see at all. Full numbers +
  // GUIDs: prompts/Modeller/DISC_Walker/mep_rosettastone_miniset.db (`mep_run_piece` id=3 tee, id=4
  // transition), extracted from a REAL SJTII_Terminal fire-suppression sprinkler branch. Per §4/§7's
  // LANDED/GENERATED distinction: when a real mini-BOM fragment matches the discovered joint's topology
  // shape, REPLAY its extracted rotation (LANDED) instead of computing one; only fall back to bisector
  // (flagged low-confidence, never presented as equally solid) when genuinely no real match exists.
  //
  // HONESTY (per spec, not oversold): this reference set is EXACTLY these 2 real pieces from ONE real run —
  // not a fitting library. `kind` here is a TOPOLOGY tag, not bendFinder's own `j.kind` ('ELBOW'/'TEE') —
  // 'TEE' matches bendFinder's 3-way TEE 1:1. 'COAXIAL' (the transition/reducer — 2-way, NO directional
  // turn) does NOT match bendFinder's 'ELBOW' (bendFinder's own doc above: N=2 antiparallel outward vectors
  // -> STRAIGHT, no fitting emitted at all — see BEND_STRAIGHT_DOT). This is a REAL, DISCLOSED gap: a
  // diameter-changing-but-direction-preserving fitting is invisible to bendFinder's direction-vector-only
  // detection (segs carry no diameter/bbox at all — rwRouteSegments()'s `{disc,rule,from_kind,to_kind,
  // from,to,storey,mode,axis}` shape has nothing to detect it from), so the COAXIAL entry is NOT reachable
  // through the live bendFittings()->bendFinder() path today — extending bendFinder's DETECTION to notice a
  // diameter-only change is a bigger, separate change (threading real diameter data from IFC extraction
  // through rwRouteSegments) and is OUT OF SCOPE here (this task wires the ROTATION lookup for bends already
  // discovered, not new detection). It is kept here, real and directly callable (`lookupRealFitting('COAXIAL',
  // 2, ...)`, proven in witness_mep_rosettastone_lookup.js), documented rather than silently dropped, so a
  // future bendFinder extension has a real value to replay instead of re-deriving one.
  //
  // Field mapping (replay, not invented trig): bonsai_library.js's OWN existing 3-axis placement contract
  // (place()/foldInsert, bonsai_library.js:78/110) reconstructs `new THREE.Euler(pl.rotX, pl.rotZRad,
  // -pl.rotY, 'XYZ')` for ANY placement carrying rotX/rotY — the SAME contract fittingOrientation's own
  // non-horizontal branch already targets (`rotX: e[0], rotZRad: e[1], rotY: -e[2]`, e = XYZ-Euler decomp).
  // The real extracted `rotation_x/rotation_y/rotation_z` (mep_run_piece, itself an XYZ-order Euler triple of
  // the real world rotation) is replayed into that SAME existing contract: rotX=rotation_x, rotZRad=
  // rotation_y, rotY=-rotation_z. No new trigonometry — only this existing field-order mapping. (The TEE case
  // is single-axis (rotation_y=rotation_z=0) so this mapping is UNAMBIGUOUSLY correct regardless of Euler
  // order; the transition's compound case relies on this file's own already-established XYZ convention.)
  var MEP_REAL_FITTINGS = [
    {
      key: 'TEE_THREADED_FP', kind: 'TEE', n: 3,
      diaMin: 0.0278, diaMax: 0.2855,                    // real 1,035-row family envelope (component_library.db)
      rotation_x: 1.5707963267949, rotation_y: 0, rotation_z: 0,
      source_guid: 'T0_Terminal_1c33yVIIL358EhW_$Ep9bA',
      source: 'mep_rosettastone_miniset.db mep_run_piece id=3 (SJTII_Terminal, real threaded tee)'
    },
    {
      key: 'TRANSITION_REDUCER_FP', kind: 'COAXIAL', n: 2,
      diaMin: 0.0056, diaMax: 0.1132,                    // real 911-row HORIZONTAL-family envelope
      rotation_x: -1.5707963267949, rotation_y: 1.5707963267949, rotation_z: 0,
      source_guid: 'T0_Terminal_1c33yVIIL358EhW_$Ep9bx',
      source: 'mep_rosettastone_miniset.db mep_run_piece id=4 (SJTII_Terminal, real coaxial transition/reducer)'
    }
  ];
  // lookupRealFitting(topoKind, n, diameterHint) -> the matching real reference row, or null (honest no-match).
  // Match = topoKind + n exact (never cross ELBOW<->COAXIAL, a real physical difference — see comment above).
  // diameterHint narrows only when >1 candidate ties on topoKind+n; today there is exactly one of each, so a
  // caller with no diameter data (production segs carry none) still gets a real, unambiguous match — this is
  // the "generous enough to be useful" match the spec calls for, not diameter-strict.
  function lookupRealFitting(topoKind, n, diameterHint) {
    var cands = MEP_REAL_FITTINGS.filter(function (f) { return f.kind === topoKind && f.n === n; });
    if (!cands.length) return null;
    if (cands.length === 1 || diameterHint == null) return cands[0];
    var narrowed = cands.filter(function (f) { return diameterHint >= f.diaMin && diameterHint <= f.diaMax; });
    return narrowed.length ? narrowed[0] : cands[0];
  }
  // Elbow (2-way) / Tee (3-way) -> the real catalog hashes (viewer/dagevu_catalog.json), verified present.
  // ASMONLY DECISION (M5 SPEC item 2, disclosed not silently bypassed): grepped every consumer of the catalog's
  // `asmOnly` field across modeller/*.js + modeller/*.html + viewer/*.js — it is set once (bonsai_library.js:38,
  // copied from the catalog JSON) and read NOWHERE else in this codebase; foldInsert/Library.get/search() apply
  // NO asmOnly check at all. So there is no live gate to bypass here — a direct GEOM_INSERT of these hashes is
  // already structurally reachable today exactly like any other catalog placement. Flagging (not silently
  // assuming) that `asmOnly:true` in the DATA still likely signals an INTENDED future restriction (e.g. hiding
  // these parts from the general catalog browse/insert picker so a user can't hand-place a bare "assembly part"
  // outside a real assembly) — if that gate gets wired later, it should stay scoped to the interactive catalog
  // PICKER, not to this programmatic disc-walker placement (a different call path, analogous to how RouteWalker's
  // own fixtures/pipes are placed via RW_IFC_MAP without going through that picker either).
  function _fittingHash(kind) {
    if (kind === 'ELBOW') return 'FITTING_ELBOW_GENERIC';
    if (kind === 'TEE') return 'FITTING_TEE_GENERIC';
    return null;
  }
  // Top-level: segs (rwRouteSegments()/routePattern().segs shape) -> fitting placements ready for a normal
  // GEOM_INSERT ({hash, placement:{x,y,z,rot[,rotX,rotY,rotZRad]}}) — no new placement path, per M5 SPEC item 2.
  function bendFittings(disc, segs, opts) {
    opts = opts || {};
    var joints = bendFinder(segs, opts), out = [], refused = 0, landedN = 0, computedN = 0;
    joints.forEach(function (j) {
      var hash = _fittingHash(j.kind);
      if (!hash) { refused++; return; }
      // M6: real mini-BOM RosettaStone lookup FIRST — replay an extracted rotation (LANDED) when a real
      // fragment matches this joint's topology shape; only compute a bisector (flagged low-confidence) when
      // genuinely no real match exists (docs/internal/WalkerDoctrine.md §7's LANDED/GENERATED distinction).
      var real = lookupRealFitting(j.kind, j.n, opts.diameterHint);
      var pl, landed, bisector, horizontal;
      if (real) {
        pl = { x: j.anchor[0], y: j.anchor[1], z: j.anchor[2], rot: 0,
          rotX: real.rotation_x, rotZRad: real.rotation_y, rotY: -real.rotation_z };
        landed = true; landedN++;
      } else {
        var orient = fittingOrientation(j.vectors);
        if (orient.degenerate) { refused++; return; }
        pl = { x: j.anchor[0], y: j.anchor[1], z: j.anchor[2], rot: orient.rot };
        if (!orient.horizontal) { pl.rotX = orient.rotX; pl.rotY = orient.rotY; pl.rotZRad = orient.rotZRad; }
        landed = false; computedN++; bisector = orient.bisector; horizontal = !!orient.horizontal;
      }
      out.push({ disc: disc, network: j.network, kind: j.kind, hash: hash, anchor: j.anchor,
        placement: pl, n: j.n, bisector: bisector, horizontal: horizontal,
        landed: landed, prov: landed ? 'landed:mep-rosettastone' : 'computed:bisector-lowconfidence',
        realMatch: landed ? real.key : null, realSourceGuid: landed ? real.source_guid : null });
    });
    console.log(TAG + ' §BEND disc=' + disc + ' joints=' + joints.length +
      ' elbow=' + out.filter(function (o) { return o.kind === 'ELBOW'; }).length +
      ' tee=' + out.filter(function (o) { return o.kind === 'TEE'; }).length +
      ' refused=' + refused + (joints.length ? ' (' + joints.map(function(j){return j.kind + ':' + j.n;}).join(' ') + ')' : ''));
    console.log(TAG + ' §MEP-RS disc=' + disc + ' landed=' + landedN + ' computed(bisector-lowconfidence)=' + computedN);
    return out;
  }


  // ── §D65 the BOM-template tree (bim-ootb DXF2BIM_FOUNDATION_LANE.md §D65; the Java compiler's FP_PIPE_ASSEMBLY + SPRINKLER_PENDANT_ASSEMBLY, SRS §6.12 tack model) ──
  // When the rules carry a rule_routing row pattern='bom-tree' for the disc and nothing else routed: over the walk's OWN placed heads, one DROP per head (the assembly height, head -> tee), one
  // BRANCH run per row of heads (tee to tee along the long axis), one MAIN across the row ends (through the end tees on params.main_side: half a spacing out lands in the gable wall band, measured), one RISER from the floor to the main's
  // middle. Roles / diameters / height come from the rule's params (baked from the library's BOM rows); every segment goes through the same envelope clash check as the pattern bridge.
  function _bomTree(disc, bdb, placements) {
    if (!_db || !placements || placements.length < 2) return null;
    var row = _rows(_db, "SELECT params_json FROM rule_routing WHERE disc='" + _esc(disc) + "' AND pattern='bom-tree'")[0]; if (!row) return null;
    var P; try { P = JSON.parse(row.params_json); } catch (e) { return null; }
    var H = +P.assembly_height_m, tol = 0.05; if (!(H > 0)) return null;
    // §D66 the joint mini-BOM (rule_joint_piece rows with an assembly_id, from the library's T_CONNECTOR_ASSEMBLY): the tee node sits at the TOP part of that stack (the face that hooks to the main), head + its dz.
    // The 177 mm of assembly_height_m is the library's WHOLE-assembly height (head bottom to tee top), which the parts reproduce; no rows -> the D65 height, unchanged.
    var jb = _loadJointBom(disc), jTop = jb.length ? jb.reduce(function (a, r) { return +r.dz_m > +a.dz_m ? r : a; }) : null, fill = null;
    if (jTop && +jTop.dz_m > 0) { H = +jTop.dz_m; fill = jTop.assembly_id; }
    var xs = placements.map(function (p) { return p.x; }), ys = placements.map(function (p) { return p.y; });
    var ax = (Math.max.apply(null, xs) - Math.min.apply(null, xs)) >= (Math.max.apply(null, ys) - Math.min.apply(null, ys)) ? 'x' : 'y', cr = ax === 'x' ? 'y' : 'x';
    var rows = []; placements.slice().sort(function (a, b) { return a[cr] - b[cr] || a[ax] - b[ax]; }).forEach(function (p) {
      var r = rows.length ? rows[rows.length - 1] : null; if (r && Math.abs(p[cr] - r.c) <= tol) r.heads.push(p); else rows.push({ c: p[cr], heads: [p] }); });
    rows.forEach(function (r) { r.heads.sort(function (a, b) { return a[ax] - b[ax]; }); });
    var sp = []; rows.forEach(function (r) { for (var i = 1; i < r.heads.length; i++) sp.push(r.heads[i][ax] - r.heads[i - 1][ax]); }); sp.sort(function (a, b) { return a - b; });
    var half = sp.length ? sp[Math.floor(sp.length / 2)] / 2 : 1, lo = Math.min.apply(null, placements.map(function (p) { return p[ax]; })), hi = Math.max.apply(null, placements.map(function (p) { return p[ax]; }));
    // the clash envelope from the TRUE world bounds when the db has them (element_world_bbox): the transform-derived boxes can sit off the element (the shed: a wall 8 cm high, a false clash); else the walker's usual boxes
    var wb = _rows(bdb, "SELECT name FROM sqlite_master WHERE type='table' AND name='element_world_bbox'").length ? _rows(bdb, "SELECT b.minX x0, b.maxX x1, b.minY y0, b.maxY y1, b.minZ z0, b.maxZ z1 FROM elements_meta m JOIN element_world_bbox b ON b.guid=m.guid " +
      "WHERE (m.discipline='ARC' AND m.ifc_class IN ('IfcWall','IfcWallStandardCase','IfcSlab','IfcRoof','IfcCovering')) OR (m.discipline='STR' AND m.ifc_class IN ('IfcColumn','IfcBeam','IfcMember'))") : [];
    var env = wb.length ? wb.map(function (b) { return { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, cz: (b.z0 + b.z1) / 2, w: b.x1 - b.x0, d: b.y1 - b.y0, h: b.z1 - b.z0 }; }).filter(function (b) { return b.w > 0 && b.d > 0 && b.h > 0; })
      : (typeof ROOT._rwLoadArcEnvelope === 'function' ? ROOT._rwLoadArcEnvelope(bdb) : []).concat(_strEnvelope(bdb));
    var pt = function (a, c, z) { var o = [0, 0, z]; o[ax === 'x' ? 0 : 1] = a; o[ax === 'x' ? 1 : 0] = c; return o; };
    var floor = (_rows(bdb, "SELECT MAX(t.center_z + t.bbox_z/2) z FROM elements_meta m JOIN element_transforms t ON t.guid=m.guid WHERE m.ifc_class='IfcSlab'")[0] || {}).z;
    // one tree for a head level zH and a main position mainA; returns its segments and the clashes by role
    function build(zH, mainA) {
      var segs = [], clashed = { DROP: 0, BRANCH: 0, MAIN: 0, RISER: 0 }, mainPts = [], seed = null;
      var add = function (role, from, to, fk, tk, fg, tg, dia) {
        if (_envelopeClash(from, to, env, dia / 2000)) { clashed[role]++; if (ROOT.__bomTreeDebug) { var hit = env.filter(function (e) { return _envelopeClash(from, to, [e], dia / 2000); }).slice(0, 2); (clashed.hits = clashed.hits || []).push(role + ' ' + JSON.stringify(from.map(function (v) { return +v.toFixed(2); })) + '->' + JSON.stringify(to.map(function (v) { return +v.toFixed(2); })) + ' hits ' + JSON.stringify(hit.map(function (e) { return [+e.cx.toFixed(2), +e.cy.toFixed(2), +e.cz.toFixed(2), +e.w.toFixed(2), +e.d.toFixed(2), +e.h.toFixed(2)]; }))); } return; }
        segs.push({ disc: disc, rule: 'bom-tree:' + P.bom, role: role, from: from, to: to, from_guid: fg, to_guid: tg, from_kind: fk, to_kind: tk, dia_mm: dia,
          gap: +Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]).toFixed(4), mode: 'bom-tree', prov: 'bom:' + P.bom + '/' + role }); };
      rows.forEach(function (r, ri) {
        var tees = r.heads.map(function (h, k) { var t = [h.x, h.y, +(zH + H).toFixed(4)]; add('DROP', [h.x, h.y, zH], t, h.ifc_class, 'IfcPipeFitting', 'FPH:' + ri + ':' + k, 'FPT:' + ri + ':' + k, P.branch_dia_mm); if (fill && segs.length && segs[segs.length - 1].role === 'DROP' && segs[segs.length - 1].to === t) segs[segs.length - 1].fill = fill; return t; });   // §D66 the T assembly's parts fill this edge
        for (var i = 1; i < tees.length; i++) add('BRANCH', tees[i - 1], tees[i], 'IfcPipeFitting', 'IfcPipeFitting', 'FPT:' + ri + ':' + (i - 1), 'FPT:' + ri + ':' + i, P.branch_dia_mm);
        var ei = P.main_side === 'max' ? tees.length - 1 : 0, end = tees[ei], m = pt(mainA, r.c, end[2]);
        if (Math.abs(end[ax === 'x' ? 0 : 1] - mainA) > 1e-3) add('BRANCH', end, m, 'IfcPipeFitting', 'IfcPipeFitting', 'FPT:' + ri + ':' + ei, 'FPM:' + ri, P.branch_dia_mm);
        mainPts.push(m); });
      for (var j = 1; j < mainPts.length; j++) add('MAIN', mainPts[j - 1], mainPts[j], 'IfcPipeFitting', 'IfcPipeFitting', 'FPM:' + (j - 1), 'FPM:' + j, P.main_dia_mm);
      if (P.riser === 'main-mid' && mainPts.length && typeof floor === 'number') { var mid = mainPts[Math.floor(mainPts.length / 2)], foot = [mid[0], mid[1], +(floor + P.main_dia_mm / 2000).toFixed(4)];   // the riser stands ON the floor (its radius above the slab top)
        add('RISER', foot, mid, 'IfcPipeFitting', 'IfcPipeFitting', 'FPR:0', 'FPM:' + Math.floor(mainPts.length / 2), P.main_dia_mm); seed = { x: foot[0], y: foot[1], z: foot[2] }; }
      return { segs: segs, clashed: clashed, seed: seed, n: clashed.DROP + clashed.BRANCH + clashed.MAIN + clashed.RISER };
    }
    // the head level: the shallowest deflector depth inside the heads' own cited band (0.5 in steps) at which every drop and branch clears; the main: the first position from the main side
    // inward (half a head spacing a step) at which the main, its stubs and the riser clear. Both searches stay inside what is stated (the band, the side); none found = the least-clashing, logged.
    var band = placements[0].band || [placements[0].z, placements[0].z], zs = [];
    for (var zc = band[1]; zc >= band[0] - 1e-9; zc -= 0.0127) zs.push(+zc.toFixed(4)); if (!zs.length) zs.push(placements[0].z);
    var end0 = P.main_side === 'max' ? hi : lo, step = P.main_side === 'max' ? -half : half, mains = [0, 1, 2, 3, 4, 5, 6].map(function (k) { return +(end0 + k * step).toFixed(4); });
    var best = null;
    for (var zi = 0; zi < zs.length && !(best && best.n === 0); zi++) {
      for (var mi = 0; mi < mains.length; mi++) { var t = build(zs[zi], mains[mi]); t.zH = zs[zi]; t.mainA = mains[mi]; if (!best || t.n < best.n) best = t; if (t.n === 0) break; }
    }
    var segs = best.segs, clashed = best.clashed, seed = best.seed, mainA = best.mainA;
    if (Math.abs(best.zH - placements[0].z) > 1e-6) placements.forEach(function (p) { p.z = best.zH; p.prov = (p.prov || '') + '+bom-tree:depth'; });   // the heads take the level the tree chose (inside their band)
    console.log(TAG + ' §BOM-TREE-FIT disc=' + disc + ' envelope=' + (wb.length ? 'world-bbox ' : 'transforms ') + env.length + ' head_z=' + best.zH.toFixed(4) + ' (band ' + band[0].toFixed(3) + '..' + band[1].toFixed(3) + ', ' + zs.length + ' levels tried) main=' + mainA.toFixed(2) + ' clashes=' + best.n);
    var byRole = {}; segs.forEach(function (x) { byRole[x.role] = (byRole[x.role] || 0) + 1; });
    console.log(TAG + ' §BOM-TREE disc=' + disc + ' bom=' + P.bom + ' heads=' + placements.length + ' rows=' + rows.length + ' axis=' + ax + ' segs=' + segs.length + ' ' + JSON.stringify(byRole) +
      ' clashed=' + JSON.stringify(clashed) + ' main=' + P.main_side + '@' + mainA.toFixed(2) + ' riser=' + (seed ? 'floor ' + floor.toFixed(3) : 'none') +
      ' tee_dz=' + H.toFixed(4) + (fill ? ' (' + fill + ' top part ' + jTop.product + '; drops filled=' + segs.filter(function (x) { return x.fill; }).length + ')' : ' (assembly_height_m)'));
    return { segs: segs, byRule: [{ from: 'bom-tree:' + P.bom, to: disc, mode: 'bom-tree', segs: segs.length, byRole: byRole, clashed: clashed }], seed: seed };
  }

  // ── ROUTE → ASSEMBLE bridge (docs/WalkerDoctrine.md roadmap #3) ──────────────────────────────────
  // routeChains gives the real nn-NETWORK (segments between real extracted element guids). assemble() turns that
  // network into instantiated catalog PARTS: at each routed NODE (a real element endpoint), instantiate the matching
  // catalog piece (disc_patterns._import_joint_piece_types, keyed by ifc_class) — POSE from the REAL node, TYPE+Ø
  // from the catalog (MEASURED, mined off the source building), ORIENTATION from the incident run direction.
  // NON-INVENT: nothing fabricated — pose is a real element's position, size is a measured catalog Ø, direction is
  // real segment geometry. A node whose class has no catalog part is honestly SKIPPED (no fabricated part).
  // opts.catalog = [{ifc_class, piece_type, diameter_mm, length_mm}] — caller-passed percept from the pattern store
  // (mirrors the host-bind shim's caller-passed start; a projected `rule_joint_piece` is the later first-class step).
  // opts.toFace forwards to routeChains. Returns {parts, joints, segs, nodes} or {refused, reason}.
  function assemble(disc, bdb, opts) {
    opts = opts || {};
    if (opts.network && opts.network.length && opts.network[0].mode === 'bom-tree') return _assembleJointBom(disc, opts.network);   // §D66
    var rc = routeChains(disc, bdb, opts);
    if (!rc.segs.length) return { disc: disc, refused: true, reason: 'no routed network', parts: [], joints: [] };
    // CATALOG source: caller-passed opts.catalog (raw _import_joint_piece_types rows) ELSE the first-class
    // PROJECTED `rule_joint_piece` table in the (borrowed-aware) rules DB — the §SHIM-SELECT/routing pattern, so
    // assemble needs no caller percept. Each projected row is ALREADY the per-(disc,ifc_class) measured median
    // (one row per class), so _part()'s _med over a single row returns that exact value (no re-aggregation drift).
    var cat = opts.catalog || _loadJointPieces(disc);
    if (!cat.length) return { disc: disc, refused: true, reason: 'no catalog (pass opts.catalog or project rule_joint_piece)', parts: [], joints: [] };
    var byCls = {};
    cat.forEach(function (c) { (byCls[c.ifc_class] = byCls[c.ifc_class] || []).push(c); });
    function _part(cls) {
      var g = byCls[cls]; if (!g) return null;
      return { piece_type: g[0].piece_type,                       // representative type (one per class in the catalog)
        diameter_mm: _med(g.map(function (c) { return c.diameter_mm; })),   // MEASURED median Ø for the class
        length_mm: _med(g.map(function (c) { return c.length_mm; })) };
    }
    // unique nodes from the network; accumulate incident run unit-vectors at each node for orientation.
    var nodes = {}, joints = [];
    function _touch(guid, kind, xyz, dir) {
      var n = nodes[guid] || (nodes[guid] = { guid: guid, ifc_class: kind, x: xyz[0], y: xyz[1], z: xyz[2], dirs: [] });
      if (dir) n.dirs.push(dir);
    }
    rc.segs.forEach(function (s) {
      var dx = s.to[0] - s.from[0], dy = s.to[1] - s.from[1], dz = s.to[2] - s.from[2];
      var L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, u = [dx / L, dy / L, dz / L];
      _touch(s.from_guid, s.from_kind, s.from, u);                // run leaves the from-end along +u
      _touch(s.to_guid, s.to_kind, s.to, [-u[0], -u[1], -u[2]]);  // and arrives at the to-end along -u
      var pf = _part(s.from_kind), pt = _part(s.to_kind);
      joints.push({ from_guid: s.from_guid, to_guid: s.to_guid, gap: s.gap,
        dia_from_mm: pf ? pf.diameter_mm : null, dia_to_mm: pt ? pt.diameter_mm : null });
    });
    var parts = [], skipped = 0;
    Object.keys(nodes).forEach(function (g) {
      var n = nodes[g], p = _part(n.ifc_class);
      if (!p) { skipped++; return; }                              // no catalog part for this class → honest skip
      var ax = 0, ay = 0, az = 0;                                 // orientation = mean incident run vector, renormalized
      n.dirs.forEach(function (d) { ax += d[0]; ay += d[1]; az += d[2]; });
      var aL = Math.sqrt(ax * ax + ay * ay + az * az);
      var dir = aL > 1e-9 ? [ax / aL, ay / aL, az / aL] : [0, 0, 1];
      parts.push({ disc: disc, guid: n.guid, ifc_class: n.ifc_class, piece_type: p.piece_type,
        diameter_mm: p.diameter_mm, length_mm: p.length_mm, pos: [n.x, n.y, n.z], dir: dir,
        prim: _primFor(n.ifc_class), prov: 'assembled:catalog+routed-node' });
    });
    return { disc: disc, refused: false, parts: parts, joints: joints, segs: rc.segs.length,
      nodes: Object.keys(nodes).length, skipped: skipped };
  }

  // ── CONNECTOR + CLEARANCE (roadmap #3b) ──────────────────────────────────────────────────────────
  // The FIXTURE→SERVICE hookup: a named assembly (disc_patterns.ad_assembly_connector) declares which FACE
  // connects to which SERVICE at what Ø (e.g. SPRINKLER TOP SUPPLY_IN Ø25 → FP_MAIN; TOILET BOTTOM WASTE_OUT
  // Ø100 → PLUMBING_STACK), and ad_assembly_manifest gives the standoff CLEARANCE per face. _faceDir maps the
  // measured FACE NAME to its local-frame axis — a frame CONVENTION (the face name is the datum), not invented data.
  function _faceDir(face) {
    switch (String(face).toUpperCase()) {
      case 'TOP': return [0, 0, 1];
      case 'BOTTOM': return [0, 0, -1];
      case 'BACK': return [0, -1, 0];
      case 'FRONT': return [0, 1, 0];
      case 'LEFT': return [-1, 0, 0];
      case 'RIGHT': return [1, 0, 0];
      default: return null;
    }
  }
  // Resolve the service connector + standoff for a named assembly. Picks the connector that names a SERVICE
  // (connects_to) — the hookup that orients the part — else the first connector. NON-INVENT: face/type/Ø/
  // connects_to/clearance are READ verbatim from the tables; only faceDir is the convention. null if no connector.
  function connectorFor(assemblyId, connectors, manifest) {
    var conns = (connectors || []).filter(function (c) { return c.assembly_id === assemblyId; });
    if (!conns.length) return null;
    var c = conns.filter(function (x) { return x.connects_to; })[0] || conns[0];
    var mf = (manifest || []).filter(function (m) { return m.assembly_id === assemblyId && m.face === c.face; });
    return { assembly_id: assemblyId, face: c.face, faceDir: _faceDir(c.face), connector_type: c.connector_type,
      dia_mm: c.diameter_mm, connects_to: c.connects_to || null, standoff_m: mf.length ? mf[0].clearance_m : 0,
      all: conns.map(function (x) { return { face: x.face, type: x.connector_type, dia_mm: x.diameter_mm, to: x.connects_to || null }; }) };
  }
  // Enrich placed parts/fixtures with their assembly connector + stand the pose OFF along the connector face by
  // the measured manifest clearance (toward the service). opts.assemblyKey = {ifc_class: assembly_id} OR a fn(part)
  // (caller-passed — a projected rule_connector is the later first-class step, mirroring rule_shim/rule_joint_piece).
  // NON-INVENT: a part with no mapped assembly or no connector is LEFT UNTOUCHED (no fabricated hookup); the pose
  // offset is exactly faceDir·standoff (0 standoff = flush hookup, the common measured case); count preserved.
  // Two source modes (additive — the caller path is byte-identical to before):
  //  • CALLER-PASSED (opts.connectors present): assemblyKey {ifc_class:id}|fn(part) + connectors + manifest, as before.
  //  • PROJECTED (no opts.connectors): read the first-class `rule_connector` table per (part.disc, part.ifc_class)
  //    via _loadConnectors — so the modeller enriches with NO caller percept. Each part needs .disc + .ifc_class.
  function connectorEnrich(parts, opts) {
    opts = opts || {};
    var key = opts.assemblyKey || {}, conns = opts.connectors, manifest = opts.manifest || [], n = 0;
    var projMap = null;
    if (!conns) {                                              // PROJECTED path: ifc_class→connector per disc
      projMap = {};
      var discs = {};
      (parts || []).forEach(function (p) { if (p.disc != null) discs[p.disc] = 1; });
      Object.keys(discs).forEach(function (d) {
        _loadConnectors(d).forEach(function (r) {
          projMap[d + '|' + r.ifc_class] = { assembly_id: r.assembly_id, face: r.face, faceDir: _faceDir(r.face),
            connector_type: r.connector_type, dia_mm: r.diameter_mm, connects_to: r.connects_to || null,
            standoff_m: r.standoff_m || 0 };
        });
      });
    }
    (parts || []).forEach(function (p) {
      var con;
      if (conns) {                                             // caller-passed (UNCHANGED)
        var aid = (typeof key === 'function') ? key(p) : key[p.ifc_class];
        if (!aid) return;
        con = connectorFor(aid, conns, manifest);
      } else {                                                 // projected
        con = projMap[p.disc + '|' + p.ifc_class] || null;
      }
      if (!con || !con.faceDir) return;
      p.connector = con; p.standoff_m = con.standoff_m;
      var pos = p.pos || [p.x, p.y, p.z];
      p.posStood = [pos[0] + con.faceDir[0] * con.standoff_m,
                    pos[1] + con.faceDir[1] * con.standoff_m,
                    pos[2] + con.faceDir[2] * con.standoff_m];
      n++;
    });
    return { enriched: n, total: (parts || []).length };
  }

  // ── GATE (place-order + avoidance) ─────────────────────────────────────────────────
  // Global per-disc order = the median order_index across the measured place_order rows.
  function order() {
    var po = _rows(_db, "SELECT disc, order_index FROM rule_place_order");
    var by = {};
    po.forEach(function (r) { (by[r.disc] = by[r.disc] || []).push(r.order_index); });
    var o = {}; Object.keys(by).forEach(function (d) { o[d] = _med(by[d]); });
    return o;
  }
  // Measured min clearance between a disc pair (median over storeys; symmetric).
  function clearance() {
    var av = _rows(_db, "SELECT disc_a, disc_b, min_clear_m, yields FROM rule_avoidance");
    var by = {};
    av.forEach(function (r) {
      var k = [r.disc_a, r.disc_b].sort().join('|');
      (by[k] = by[k] || []).push(r);
    });
    var out = {};
    Object.keys(by).forEach(function (k) {
      var g = by[k]; out[k] = { min_clear: _med(g.map(function (r) { return r.min_clear_m; })), yields: g[0].yields };
    });
    return out;
  }
  // Apply the gate to placements from ≥2 disciplines: the lower-priority disc YIELDS
  // (pushed down by min_clear) where it sits within min_clear of a higher-priority disc.
  // AvoidanceGate. A lower-priority discipline yields by dropping into the plenum
  // (measured min_clear, as in Terminal). TWO fixes over the naive one-shot drop:
  //  (1) ITERATE — a single drop+break leaves dense sets clashing (the dropped fixture
  //      can still be < min_clear of a DIFFERENT high-priority element); loop until stable.
  //  (2) STAY IN THE ENVELOPE + FLAG — never drop a fixture below the lowest MEASURED
  //      z-band (`floor`): below that is fabricated underground space (a Duplex has no
  //      Terminal-deep plenum to drop into). Anything that still clashes after we have
  //      dropped as far as the envelope allows is IRREDUCIBLE → mark `clash=true` so the
  //      UI renders it RED. NON-INVENT, no-handwave: clashes are RESOLVED or FLAGGED,
  //      never silently rendered clean and never buried underground to fake a clean count.
  function _gatePairs(byDisc, discs, ord, clr, cb) {
    for (var a = 0; a < discs.length; a++) for (var b = 0; b < discs.length; b++) {
      if (a === b) continue;
      var da = discs[a], dbb = discs[b];
      var oa = (ord[da] != null) ? ord[da] : 99, ob = (ord[dbb] != null) ? ord[dbb] : 99;
      if (!(oa < ob)) continue;                              // da is higher priority than dbb
      var k = [da, dbb].sort().join('|'); var c = clr[k]; if (!c) continue;
      cb(byDisc[da], byDisc[dbb], c.min_clear);              // hi, lo, min_clear
    }
  }
  function _d3(p, q) {
    return Math.sqrt((p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y) + (p.z - q.z) * (p.z - q.z));
  }
  // §GATE-STOREY-FLOOR (2026-09-25) — SPEC. The yield rule pushes a lower-priority fixture DOWN by min_clear, never
  // below `floor`. The floor was ONE global value: the lowest ORIGINAL z of ANY walked fixture of ANY discipline.
  // Measured on Duplex Walk ALL (2026-09-25): after ELEC+PLB, 20 fixtures were honestly flagged (residual 20, floor
  // 0.229). Then FP (borrowed from terminal_rules) added sprinklers at z0 = -1.257 (Duplex's T/FDN foundation storey),
  // the floor dropped to -1.257, and all 20 flagged fixtures were "resolved" by sinking them 1.0–3.5 m (e.g. an ELEC
  // at 2.46 m → -1.05 m), about 1 m below ground. Residual read 0, and the sunk fixtures were drawn and signed there.
  // FIX: when the caller passes opts.storeyFloors (sorted real storey floor z's, each = the lowest element bottom of that
  // storey in THIS building, derived from its own elements by storeyFloors(bdb) below), each fixture's floor is the
  // highest storey floor at or below its own ORIGINAL z. So a fixture can yield down within its own storey, never
  // into the one below. Whatever still clashes is FLAGGED (the honest residual pass below). Without opts.storeyFloors
  // the old global floor is kept (back-compat for callers without a building).
  function storeyFloors(bdb) {
    return _rows(bdb, "SELECT MIN(t.center_z - t.bbox_z / 2.0) f FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid " +
      "WHERE m.storey IS NOT NULL AND m.storey <> 'Unknown' AND t.bbox_z IS NOT NULL GROUP BY m.storey")
      .map(function (r) { return r.f; }).filter(function (f) { return f != null && isFinite(f); }).sort(function (a, b) { return a - b; });
  }
  function gate(placements, opts) {
    var ord = order(), clr = clearance(), yields = 0;
    var floors = opts && opts.storeyFloors && opts.storeyFloors.length ? opts.storeyFloors : null;
    // remember each placement's ORIGINAL z once (idempotent across repeated gate() calls
    // as the modeller re-gates the cumulative set after each new walk).
    placements.forEach(function (p) { if (p._z0 == null) p._z0 = p.z; });
    // floor = lowest measured band across the walked set — the bottom of real, measured space.
    var floor = Infinity; placements.forEach(function (p) { if (p._z0 < floor) floor = p._z0; });
    // §GATE-STOREY-FLOOR: per-fixture floor = highest real storey floor ≤ its original z (else the global floor).
    function _floorOf(p) {
      if (!floors) return floor;
      var f = floors[0];
      for (var i = 0; i < floors.length; i++) if (floors[i] <= p._z0 + 1e-6) f = floors[i];
      return f;
    }
    var byDisc = {}; placements.forEach(function (p) { (byDisc[p.disc] = byDisc[p.disc] || []).push(p); });
    var discs = Object.keys(byDisc);
    var MAXIT = 16, it = 0, changed = true;
    while (changed && it < MAXIT) {
      changed = false; it++;
      _gatePairs(byDisc, discs, ord, clr, function (hi, lo, mc) {
        lo.forEach(function (pl) {
          for (var i = 0; i < hi.length; i++) {
            if (_d3(pl, hi[i]) < mc) {
              var nz = pl.z - mc;
              if (nz >= _floorOf(pl) - 1e-6) { pl.z = nz; if (!pl.gated) yields++; pl.gated = true; changed = true; }
              break;                                          // re-checked next iteration
            }
          }
        });
      });
    }
    // honest residual pass: whatever STILL clashes can't be resolved inside the envelope → FLAG it.
    var residual = 0;
    placements.forEach(function (p) { p.clash = false; });
    _gatePairs(byDisc, discs, ord, clr, function (hi, lo, mc) {
      lo.forEach(function (pl) {
        for (var i = 0; i < hi.length; i++) {
          if (_d3(pl, hi[i]) < mc) { if (!pl.clash) { pl.clash = true; residual++; } break; }
        }
      });
    });
    return { yields: yields, residual: residual, iterations: it, floor: floor, order: ord };
  }

  // ── WALK (the disc-node onWalk entry point) ─────────────────────────────────────────
  // opts.shims (optional) = array of host-bind percepts from disc_patterns.db `_shim_attributes` (physically
  // library/ERP.db until the rename slice lands), or any {product_value, host_ifc_class, mount,
  // offset_mm|offset_m, height_mm|height_m, reach_m?, same_storey?}. This is the CALLER-PASSED interim; the
  // hardened spec (§NAMING DIRECTIVE §SHIM) supersedes it with a `rule_shim` table projected into the *_rules.db
  // that dwWalk reads directly — not yet wired (selection-key per disc/ifc_class is an open design point).
  // When supplied AND a percept's discipline (product_value prefix before '_') matches `disc`, the FLOATING
  // density placements are routed through hostBind so the host-bound class (ELEC outlets→wall, grilles→window)
  // ADHERES to a real host instead of scattering mid-room. Count is PRESERVED (bound ∪ refused), refusals kept
  // floating + counted (REFUSE beats fabricate). DEFAULT (no opts.shims) → live walk byte-identical.
  // §SHIM PROJECTION SOURCE: the FIRST-CLASS source is the `rule_shim` table projected into the *_rules.db (read
  // from `_db` via _loadRuleShims) — same flow as routing/placement. A caller-passed opts.shims OVERRIDES it
  // (witness/host override). Both row shapes are accepted: rule_shim carries `disc`+`offset_m`+`priority`; the raw
  // disc_patterns `_shim_attributes` row carries `product_value`(prefix=disc)+`offset_mm`. Returns [] if neither.
  function _loadRuleShims(disc) {
    // disc-aware: when a disc is given, read its shims from _dbFor(disc) (a borrowed discipline carries its own
    // per-fixture rule_shim rows in the borrowed DB). With no disc → primary _db (back-compat).
    try { return _rows(_dbFor(disc), "SELECT * FROM rule_shim"); } catch (e) { return []; }   // table absent → []
  }
  // The first-class PROJECTED catalog for assemble (roadmap #3a): per-(disc,ifc_class) measured piece + Ø + length,
  // projected from disc_patterns._import_joint_piece_types by build/project_rule_joint_piece.py. Borrow-aware
  // (_dbFor) and table-absent-safe → []. Shape matches a caller's opts.catalog row, so assemble's _part() is uniform.
  function _loadJointPieces(disc) {
    // §D66: a row carrying an assembly_id is a joint mini-BOM part (_loadJointBom), not a per-class measured piece: left out here (the rules without that column read exactly as before)
    try { return _rows(_dbFor(disc), "SELECT * FROM rule_joint_piece WHERE disc='" + _esc(disc) + "'").filter(function (r) { return !r.assembly_id; })
      .map(function (r) { return { ifc_class: r.ifc_class, piece_type: r.piece_type, diameter_mm: r.diameter_mm, length_mm: r.length_mm }; }); }
    catch (e) { return []; }
  }
  // §D66 the joint mini-BOM rows (rule_joint_piece with an assembly_id: the library's T_CONNECTOR_ASSEMBLY children, baked by bake_farm_rules.py), in sequence order. Read from the db that carries the
  // bom-tree routing row (_db, as _bomTree), so the tree and its joints come from one source. Table / column absent -> [].
  function _loadJointBom(disc) {
    try { return _rows(_db, "SELECT * FROM rule_joint_piece WHERE disc='" + _esc(disc) + "'").filter(function (r) { return r.assembly_id && r.geometry_hash; }).sort(function (a, b) { return a.sequence - b.sequence; }); }
    catch (e) { return []; }
  }
  // §D66 the T mini-BOM at each head of a bom-tree network (SRS §6.12 tack model, PlacementCollectorVisitor: child = parent tack + rotated(dx, dy, dz)). Parent tack = the DROP edge's head end; the
  // assembly frame's yaw = the incident run direction at the tee node (the branch; assemble()'s mean-run-vector convention, axis-aligned here), plus the child's numeric rotation_rule (degrees; '0' in the library).
  // Every part carries its product's geometry_hash and mesh extents from the row: nothing sized here. A non-numeric rotation_rule refuses that part (counted).
  function _assembleJointBom(disc, segs) {
    var rows = _loadJointBom(disc);
    if (!rows.length) return { disc: disc, refused: true, reason: 'no joint mini-BOM rows (rule_joint_piece with an assembly_id)', parts: [], joints: [] };
    var key = function (p) { return p.map(function (v) { return (+v).toFixed(4); }).join(','); }, runs = {}, runsB = {};
    segs.forEach(function (s) { if (s.role === 'DROP') return; [[s.from, s.to], [s.to, s.from]].forEach(function (e) {
      var d = [e[1][0] - e[0][0], e[1][1] - e[0][1], e[1][2] - e[0][2]]; if (Math.abs(d[2]) > 1e-6) return; (runs[key(e[0])] = runs[key(e[0])] || []).push(d);
      if (s.role === 'BRANCH') (runsB[key(e[0])] = runsB[key(e[0])] || []).push(d); }); });   // §D76 a tee's long arm follows its BRANCH run: a tee standing ON the main (the row's first head exactly at the main) has main runs through its node that must not outvote it
    var parts = [], joints = [], refused = 0;
    segs.forEach(function (s) {
      if (s.role !== 'DROP') return;
      var h = s.from, rd = (runsB[key(s.to)] && runsB[key(s.to)].length ? runsB[key(s.to)] : runs[key(s.to)]) || [], ax = 0, ay = 0;
      rd.forEach(function (d) { var L = Math.hypot(d[0], d[1]) || 1, ux = Math.abs(d[0] / L), uy = Math.abs(d[1] / L); ax += ux; ay += uy; });   // an axis, not a direction: a tee is symmetric along its run
      var yaw = (ay > ax) ? Math.PI / 2 : 0;
      joints.push({ head_guid: s.from_guid, tee_guid: s.to_guid, node: s.to.slice(), runs: rd.length, yaw: yaw });
      rows.forEach(function (r) {
        var rr = +r.rotation_rule; if (r.rotation_rule != null && r.rotation_rule !== '' && !isFinite(rr)) { refused++; return; }
        var y = yaw + (isFinite(rr) ? rr * Math.PI / 180 : 0), c = Math.cos(y), sn = Math.sin(y), dx = +r.dx_m || 0, dy = +r.dy_m || 0;
        parts.push({ disc: disc, guid: s.from_guid + '/' + r.role, ifc_class: r.ifc_class, piece_type: r.piece_type, role: r.role, product: r.product, assembly_id: r.assembly_id, sequence: r.sequence,
          geometry_hash: r.geometry_hash, diameter_mm: r.diameter_mm, length_mm: r.length_mm, bx: r.bbox_x_m, by: r.bbox_y_m, bz: r.bbox_z_m,
          pos: [+(h[0] + dx * c - dy * sn).toFixed(5), +(h[1] + dx * sn + dy * c).toFixed(5), +(h[2] + (+r.dz_m)).toFixed(5)], yaw: y, dir: [0, 0, 1], head_guid: s.from_guid, node: s.to.slice(),
          prov: 'assembled:joint-bom ' + r.assembly_id + '/' + r.role + ' tack head+' + (+r.dz_m).toFixed(3) + 'm (' + r.provenance + ')' });
      });
    });
    console.log(TAG + ' §JOINT-BOM disc=' + disc + ' assembly=' + rows[0].assembly_id + ' heads=' + joints.length + ' parts=' + parts.length + ' refused=' + refused +
      ' [' + rows.map(function (r) { return r.sequence + ':' + r.role + '@+' + (+r.dz_m).toFixed(3); }).join(' ') + '] yaw_x=' + joints.filter(function (j) { return j.yaw === 0; }).length + ' yaw_y=' + joints.filter(function (j) { return j.yaw !== 0; }).length);
    return { disc: disc, refused: !parts.length, reason: parts.length ? undefined : 'no DROP edge in the network', parts: parts, joints: joints, segs: segs.length, nodes: joints.length, skipped: refused, mode: 'joint-bom' };
  }
  // The first-class PROJECTED connector hookup (§3c): per-(disc,ifc_class) fixture→service connector
  // (face/Ø/connects_to + standoff), projected from disc_patterns.ad_assembly_connector/manifest by
  // build/project_rule_connector.py. Borrow-aware (_dbFor) + table-absent-safe → []. Lets connectorEnrich
  // read the hookup with NO caller percept (the modeller carries only *_rules.db, never disc_patterns.db).
  function _loadConnectors(disc) {
    try { return _rows(_dbFor(disc), "SELECT ifc_class, assembly_id, face, connector_type, diameter_mm, connects_to, standoff_m FROM rule_connector WHERE disc='" + _esc(disc) + "'"); }
    catch (e) { return []; }
  }
  function _discOf(s) { return s.disc != null ? s.disc : String(s.product_value || '').split('_')[0]; }
  function _shimForDisc(shims, disc) {
    if (!shims || !shims.length) return null;
    // disc-level fallback rows = no fixture_ifc_class (NULL/empty). Per-fixture rows are handled by _shimForFixture.
    var m = shims.filter(function (s) { return _discOf(s) === disc && !s.fixture_ifc_class; });
    if (!m.length) m = shims.filter(function (s) { return _discOf(s) === disc; });  // caller-passed raw rows have no col
    if (!m.length) return null;
    // SELECTION KEY (disc-level fallback): a disc may carry >1 shim (ELEC wall+ceiling). Deterministic pick = lowest
    // `priority` (rule_shim stamps SIDE/wall anti-float = 0). Per-fixture-ifc_class refinement = _shimForFixture (§SHIM-SELECT).
    m.sort(function (a, b) { return (a.priority != null ? a.priority : 9) - (b.priority != null ? b.priority : 9); });
    if (m.length > 1) console.log(TAG + ' §SHIM-AMBIG disc=' + disc + ' has ' + m.length + ' disc-level shims — picked ' +
      (m[0].host_ifc_class || '') + '/' + (m[0].mount || '') + ' by priority (no per-fixture row matched)');
    return _normShim(m[0]);
  }
  // Normalize a rule_shim / raw _shim_attributes row to the percept shape hostBind consumes.
  function _normShim(s) {
    return {
      host_ifc_class: s.host_ifc_class, mount: s.mount,
      offset_m: s.offset_m != null ? s.offset_m : (s.offset_mm != null ? s.offset_mm / 1000 : 0),
      height_m: s.height_m != null ? s.height_m : (s.height_mm ? s.height_mm / 1000 : null),
      reach_m: s.reach_m != null ? s.reach_m : 6, same_storey: !!s.same_storey,
      product_value: s.product_value || (_discOf(s) + ':' + s.host_ifc_class + '/' + s.mount)
    };
  }
  // §SHIM-SELECT — the SELECTION KEY: pick the shim by (disc, fixture ifc_class). A per-fixture row
  // (rule_shim.fixture_ifc_class == ifcClass, MEASURED nearest host) wins; else fall back to the disc-level
  // pick (_shimForDisc). This is what stops ELEC ceiling-lights mis-binding to walls: lights carry their own
  // IfcCovering row, wall-outlets their own IfcWall row. Caller-passed raw rows (no fixture_ifc_class column)
  // never match the exact branch → disc-level fallback = byte-identical to the interim path.
  function _shimForFixture(shims, disc, ifcClass) {
    if (!shims || !shims.length) return null;
    var m = shims.filter(function (s) { return _discOf(s) === disc && s.fixture_ifc_class && s.fixture_ifc_class === ifcClass; });
    if (m.length) {
      m.sort(function (a, b) { return (a.priority != null ? a.priority : 9) - (b.priority != null ? b.priority : 9); });
      return _normShim(m[0]);
    }
    return _shimForDisc(shims, disc);
  }
  // §WALK-BAND-NOHOST (bim-ootb prompts/DISC_WALK_BAND_NO_HOST.md §10, witness W-BAND-NO-HOST). The ONE pass both walk paths share, before routing. Only density placements (`placed:*`) are candidates;
  // everything else (schedule rows, `shim:host-*`) passes through untouched. Per class: input = bound + unhosted + not judged + refused.
  // unhosted = a ceiling row, no ceiling object at that spot: placed and labelled, counted apart from bound. not judged = the class has no host rule: output as before.
  // refused = any other host rule (wall, window, slab, roof) with no host: not placed, counted. opts.keepUnhosted restores refused devices' floating output, for witnesses only.
  function _noBandHostAcct() { return { total: 0, input: 0, bound: 0, unhosted: 0, notJudged: 0, refused: 0, noMain: 0, provisional: 0, byClass: {} }; }
  // §11 (prompts/DISC_WALK_BAND_NO_HOST.md): a band row's density is borrowed, so its count is not a claim about the building. Every band row in the output is provisional, whatever
  // its host state, and is left out of `placed`; `provisional` carries it. ROOT.__dwCountProvisional / opts.countProvisional count them as placed again: witnesses' red control only, no UI.
  function _countSplit(list, opts) {
    var pv = 0; (list || []).forEach(function (p) { if (p.provisional) pv++; });
    if ((opts && opts.countProvisional) || ROOT.__dwCountProvisional) return { placed: (list || []).length, provisional: 0 };
    return { placed: (list || []).length - pv, provisional: pv };
  }
  function _bandHostPass(disc, placed, bdb, shimSrc, geoDb, spaceBBox, opts, buildingName) {
    var band = [], out = [], byCls = {}, acct = _noBandHostAcct(), info = [], hosts = {}, percepts = {}, mounts = {};
    placed.forEach(function (p) { if (/^placed:/.test(p.prov || '')) { band.push(p); (byCls[p.ifc_class] = byCls[p.ifc_class] || []).push(p); } else out.push(p); });
    acct.input = band.length;
    var noMains = _mainsDrawnOnly(disc, opts);   // §WALK-MAINS §9.2: a band duct or pipe piece with no main is not placed
    function noHost(c, shim, list, why) {       // a device with a host rule and no host: the row says which
      var a = _AREA_HOST[shim.host_ifc_class], un = !!(a && a.noHost === 'unhosted');
      // §12 rule 5 (owner 2026-11-09 "Re-anchor + host"): a RE-ANCHORED borrowed device is placed only on a host of this building. With no host it is
      // refused, not 'unhosted' (amends §10 rule 2 for this case only); counted apart so input = bound + unhosted + notJudged + refused stays exact.
      var ra = list.filter(function (p) { return p.reanchor; });
      if (ra.length) { list = list.filter(function (p) { return !p.reanchor; }); c[why] += ra.length; c.refused += ra.length; c.reanchorNoHost = (c.reanchorNoHost || 0) + ra.length;
        acct.refused += ra.length; acct.total += ra.length; acct.reanchorNoHost = (acct.reanchorNoHost || 0) + ra.length; if (opts && opts.keepUnhosted) out = out.concat(ra); }
      if (!list.length) return;
      c[why] += list.length;
      if (un) { list.forEach(function (p) { p.hostState = 'unhosted'; p.provisional = true; }); out = out.concat(list); c.unhosted += list.length; acct.unhosted += list.length; }
      else { c.refused += list.length; acct.refused += list.length; acct.total += list.length; if (opts && opts.keepUnhosted) out = out.concat(list); }
    }
    Object.keys(byCls).forEach(function (cls) {
      var grp = byCls[cls], shim = _shimForFixture(shimSrc, disc, cls), c = acct.byClass[cls] = { input: grp.length, bound: 0, unhosted: 0, notJudged: 0, refused: 0, 'host-absent': 0, 'no-host-here': 0, 'no-main': 0 };
      if (noMains && _MAIN_PIECE_CLASSES.indexOf(cls) >= 0) { c['no-main'] = c.refused = grp.length; acct.noMain += grp.length; acct.refused += grp.length; acct.total += grp.length; if (opts && opts.keepUnhosted) out = out.concat(grp); return; }
      if (!shim) { grp.forEach(function (p) { p.hostState = 'not_judged'; p.provisional = true; }); out = out.concat(grp); c.notJudged = grp.length; acct.notJudged += grp.length; return; }
      var hb = hostBind(grp, bdb, shim, geoDb, spaceBBox);
      if (hb.noHost) { noHost(c, shim, grp, 'host-absent'); info.push({ ifc_class: cls, percept: shim.product_value, host: shim.host_ifc_class, mount: shim.mount, bound: 0, refused: c.refused, unhosted: c.unhosted, noHost: true }); return; }
      hb.bound.forEach(function (p) { p.hostState = 'bound'; p.provisional = true; });   // binding to a real host does not make a borrowed position known (§11)
      // §12: a re-anchored device's storey is its HOST's storey in this building (the host is this building's element); the level group's first name was only the map key
      var raB = hb.bound.filter(function (p) { return p.reanchor && p.host; });
      if (raB.length) { var hs = {}; _rows(bdb, "SELECT guid g, storey s FROM elements_meta WHERE guid IN ('" + raB.map(function (p) { return _esc(p.host); }).join("','") + "')").forEach(function (r) { hs[r.g] = r.s; });
        raB.forEach(function (p) { if (hs[p.host] != null) p.storey = hs[p.host]; }); }
      out = out.concat(hb.bound); c.bound = hb.bound.length; acct.bound += hb.bound.length;
      if (hb.refusedList && hb.refusedList.length) noHost(c, shim, hb.refusedList, 'no-host-here');
      if (hb.bound.length) { hosts[shim.host_ifc_class] = 1; percepts[shim.product_value] = 1; mounts[shim.mount] = 1; }
      info.push({ ifc_class: cls, percept: shim.product_value, host: shim.host_ifc_class, mount: shim.mount, bound: hb.bound.length, refused: c.refused, unhosted: c.unhosted });
    });
    var classes = Object.keys(acct.byClass).map(function (k) { var r = acct.byClass[k]; return k + ': input=' + r.input + ' bound=' + r.bound + ' unhosted=' + r.unhosted + ' notJudged=' + r.notJudged + ' refused=' + r.refused + (r.unhosted + r.refused ? ' (host-absent=' + r['host-absent'] + ' no-host-here=' + r['no-host-here'] + ' no-main=' + r['no-main'] + ')' : ''); });
    acct.provisional = acct.bound + acct.unhosted + acct.notJudged;
    console.log(TAG + ' §WALK-BAND-NOHOST disc=' + disc + ' bldg=' + (buildingName || '') + (band.length ? ' input=' + band.length + ' provisional=' + acct.provisional + ' bound=' + acct.bound + ' unhosted=' + acct.unhosted + ' notJudged=' + acct.notJudged + ' refused=' + acct.refused + ' noMain=' + acct.noMain + ' reanchorNoHost=' + (acct.reanchorNoHost || 0) : ' input=0 VACUOUS') + (opts && opts.keepUnhosted ? ' keepUnhosted(refused kept floating, witness only)' : '') + (classes.length ? ' [' + classes.join(' | ') + ']' : ''));
    return { placements: out, bound: acct.bound, refusedNoHost: acct, input: band.length, byClassInfo: info, hostsSeen: hosts, perceptsSeen: percepts, mountsSeen: mounts };
  }
  function _noHostReason(r) { return r.total + ' band device(s) refused, not placed (' + (r.noMain ? r.noMain + ' duct or pipe pieces with no main; ' : '') + Object.keys(r.byClass).filter(function (c) { return r.byClass[c].refused; }).join(', ') + ')'; }

  // §WALK-BRIDGE-ALL (2026-09-24, MODELLER_MASTER §STRATEGY L1) — SPEC. The §CAMPAIGN M1 routePattern bridge used
  // to run ONLY on the legacy walk (below). The live Walk calls dwWalk(…,{schedule:true}) first
  // (modeller.html _discWalkOne), and its schedule and measured-band branches returned early with routeChains alone.
  // So on an ARC-only building (routeChains = 0 by construction) 7 of 8 residents routed NOTHING (W-MEP-OPENPATH M2,
  // baseline 2026-09-24: Duplex 0, Terminal 0; only SampleCastle routed, via §SCHED-FALLBACK to legacy). This helper
  // is the ONE bridge call all three branches share. Two honest additions:
  //   - measured-band placements carry the RULE's storey (`storey_scope`, a source-building name), not this
  //     building's storey, and routePattern pairs per storey. So for the bridge's anchors only (placements are NOT
  //     mutated), a placement whose storey is not one of this building's substrate storeys is keyed to the storey
  //     whose substrate z (the MEDIAN element-centre z of that storey, i.e. roughly mid-storey, from this building's
  //     own elements, not invented) is NEAREST its z. The count re-keyed is logged.
  //   - an empty-but-not-refused bridge result is logged (§WALK-PATTERN EMPTY); it used to be silent.
  // §WALK-MAINS (prompts/DISC_WALK_DRAWN_MAINS.md §9, witness W-WALK-MAINS): these disciplines take a main from a drawing only. On a file with none of the service the pattern bridge's runs have no source
  // (measured: lone stubs, no network), so it makes none and the walker says why. Real runs (routeChains) are untouched. Only `no sheet held` can fire until the reader exists.
  var _MAINS_DRAWN_ONLY = { ACMV: 1, FP: 1, PLB: 1 };
  function _mainsDrawnOnly(disc, opts) { return !!_MAINS_DRAWN_ONLY[disc] && !(opts && opts.keepPatternStubs) && !ROOT.__dwKeepPatternStubs; }   // both switches: witnesses of the pattern engine only, no UI
  // §9.1: "no sheet held" must not be said of a file that holds the service. Pieces of this discipline, by the label the file gives them. A routing row is measured data, so a held service with no row stays unrouted and says so.
  var _MAIN_PIECE_CLASSES = ['IfcPipeSegment', 'IfcPipeFitting', 'IfcDuctSegment', 'IfcDuctFitting', 'IfcFlowSegment', 'IfcFlowFitting'];
  function _heldMainPieces(disc, bdb) {
    try { return +(_rows(bdb, "SELECT COUNT(*) n FROM elements_meta WHERE discipline='" + _esc(disc) + "' AND ifc_class IN ('" + _MAIN_PIECE_CLASSES.join("','") + "')")[0] || {}).n || 0; }
    catch (e) { return 0; }                                       // no discipline column on this DB: nothing held by label
  }
  function _bridgeIfEmpty(disc, bdb, buildingName, placements, rc, opts) {
    if (_mainsDrawnOnly(disc, opts)) {

      if (rc.segs.length) {
        console.log(TAG + ' §WALK-MAINS disc=' + disc + ' bldg=' + buildingName + ' real=' + rc.segs.length);
        return { rc: rc, patternInfo: null, mains: { real: rc.segs.length } };
      }
      var dst = _drawnState(disc, bdb);   // §DRAWN-WALK §1/§2: once a drawn record is held the walk says so itself (_drawnIntegrate), never 'no sheet held'
      if (dst.sheets) {
        if (dst.pieces) return { rc: rc, patternInfo: null, mains: { drawn: true } };
        console.log(TAG + ' §WALK-MAINS disc=' + disc + ' bldg=' + buildingName + ' none reason=sheet refused');
        return { rc: rc, patternInfo: null, mains: { none: 'sheet refused' } };
      }
      var held = _heldMainPieces(disc, bdb);
      if (placements && placements.length) console.log(TAG + ' §WALK-MAINS disc=' + disc + ' bldg=' + buildingName + (held ? ' held=' + held + ' real=0 reason=no routing rule pairs them' : ' none reason=no sheet held'));
      return { rc: rc, patternInfo: null, mains: held ? { held: held, real: 0 } : { none: 'no sheet held' } };
    }
    if (rc.segs.length || (opts && opts.noPattern) || !placements || !placements.length) return { rc: rc, patternInfo: null };
    var sub = substrate(bdb), names = {}, rekeyed = 0, pl = placements;
    sub.forEach(function (st) { names[st.name] = 1; });
    if (sub.length && placements.some(function (p) { return !names[p.storey]; })) {
      pl = placements.map(function (p) {
        if (names[p.storey]) return p;
        var st = sub[0];
        for (var i = 1; i < sub.length; i++) if (Math.abs(sub[i].z - p.z) < Math.abs(st.z - p.z)) st = sub[i];
        rekeyed++;
        return Object.assign({}, p, { storey: st.name });
      });
    }
    var pat = routePattern(disc, bdb, { placements: pl, buildingType: buildingName, storeys: sub });
    if (pat.refused) { console.log(TAG + ' §WALK-PATTERN disc=' + disc + ' bldg=' + buildingName + ' REFUSE ' + pat.reason); return { rc: rc, patternInfo: null }; }
    // Per-rule detail (§MEP-ROUTE-DISC): kept/survivors@anchors — "survivors" = pairs routewalker's OWN clash-skip let
    // through, "kept" = those that also pass this bridge's post-filter. A 0/2@501 is the engine refusing (recorded,
    // SampleCastle FP 2026-09-26), a 0/0@0 is no anchors at all — different causes, now told apart in the log.
    var _byRule = function () { return (pat.byRule && pat.byRule.length ? ' [' + pat.byRule.map(function (b) {
      return b.from + ':' + (b.skipped || (b.segs + '/' + (b.segs + (b.noNbr || 0)) + '@' + (b.anchors || 0))); }).join(' ') + ']' : ''); };
    if (!pat.segs.length) {
      console.log(TAG + ' §WALK-PATTERN disc=' + disc + ' bldg=' + buildingName + ' EMPTY placements=' + pl.length + ' storeyRekeyed=' + rekeyed + _byRule());
      return { rc: rc, patternInfo: null };
    }
    console.log(TAG + ' §WALK-PATTERN disc=' + disc + ' bldg=' + buildingName + ' ROUTED segs=' + pat.segs.length + ' placements=' + pl.length + ' storeyRekeyed=' + rekeyed + _byRule());
    return { rc: { segs: pat.segs, byRule: pat.byRule }, patternInfo: pat };
  }

  // ── §DRAWN-WALK (prompts/DISC_WALK_DRAWN_INTEGRATION.md §2-§5, witness W-DRAWN-WALK). Where the opened building holds a drawn-route record (drawn_route, written by modeller/tools/mains_to_db.js through DrawnMains.write),
  // the ACMV walk's runs ARE the drawn pieces. Position is drawn. Height (§7.1 of DISC_WALK_DRAWN_MAINS.md) is the middle of the void between the real ceiling that holds the piece's midpoint (the host search,
  // hostBind, IfcCovering rule of _AREA_HOST) and the lowest STRUCTURE-discipline IfcSlab/IfcBeam/IfcRoof lower face above it. No ceiling or no structure: plan only, counted, no z. A drawn length is real data and counts in totals,
  // so no piece carries the §11 Provisional flag; the height's strength is its own property (heightBasis).
  var _DRAWN_STRUCT_CLASSES = ['IfcSlab', 'IfcBeam', 'IfcRoof'], _DRAWN_STRUCT_DISC = 'STR', _DRAWN_MIN_VOID_M = 0.02, _DRAWN_TOL_M = 0.001, _DRAWN_SLOPED_M = 0.3;
  function _hasTable(bdb, t) { try { return _rows(bdb, "SELECT 1 x FROM sqlite_master WHERE type='table' AND name='" + _esc(t) + "'").length > 0; } catch (e) { return false; } }
  // sheets held (any row in drawn_route_sheet, refused or not) and pieces held (rows in drawn_route)
  function _drawnState(disc, bdb) {
    if (disc === 'FP' && bdb && _hasTable(bdb, 'drawn_equipment')) { var e = +(_rows(bdb, 'SELECT COUNT(*) n FROM drawn_equipment')[0] || {}).n || 0; return { sheets: e ? 1 : 0, pieces: e }; }   // §8: a held equipment record is a held sheet
    if (disc !== 'ACMV' || !bdb || !_hasTable(bdb, 'drawn_route_sheet')) return { sheets: 0, pieces: 0 };
    var s = +(_rows(bdb, 'SELECT COUNT(*) n FROM drawn_route_sheet')[0] || {}).n || 0, p = _hasTable(bdb, 'drawn_route') ? (+(_rows(bdb, 'SELECT COUNT(*) n FROM drawn_route')[0] || {}).n || 0) : 0;
    return { sheets: s, pieces: p };
  }
  function _storeyZ(bdb, name) {
    var r = _hasTable(bdb, 'storey_elevation') ? _rows(bdb, "SELECT placement_z_m z FROM storey_elevation WHERE name='" + _esc(name) + "'")[0] : null;
    if (r && r.z != null) return +r.z;
    var sub = substrate(bdb).filter(function (x) { return x.name === name; })[0]; return sub ? sub.z : 0;
  }
  // the structure candidates, once: STR-discipline slabs, beams and roofs only. An ARC finish slab is not structure (§4).
  function _drawnStructure(bdb, geoDb, anyDisc) {   // anyDisc: a witness's red control only (an ARC finish slab taken as structure), no UI
    var rows = _rows(bdb, "SELECT m.guid g, m.storey st, m.discipline d, m.ifc_class c, t.center_x x, t.center_y y, t.center_z z, t.bbox_x bx, t.bbox_y by_, t.bbox_z bz, t.rotation_x rx, t.rotation_y ry, t.rotation_z rot " +
      "FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid WHERE " + (anyDisc ? '1=1' : "m.discipline='" + _DRAWN_STRUCT_DISC + "'") + " AND m.ifc_class IN ('" + _DRAWN_STRUCT_CLASSES.join("','") + "')");
    rows.forEach(function (h) { var b = realBox(bdb, h, geoDb); h.tx = b.x; h.ty = b.y; h.tz = b.z; h.ex = b.ex; h.ey = b.ey; h.ez = b.ez; h.lower = b.z - b.ez / 2; });
    return rows;
  }
  // §10: every IfcSlab of any discipline and storey, once, with its real world box: the floors a no-ceiling item can stand on.
  function _drawnSlabs(bdb, geoDb, roofClasses) {   // roofClasses (§11): other classes that can be a surface under a run (IfcRoof), read the same way; they are only searched when no slab holds the point
    var rows = _rows(bdb, "SELECT m.guid g, m.storey st, m.discipline d, m.ifc_class c, m.element_name nm, t.center_x x, t.center_y y, t.center_z z, t.bbox_x bx, t.bbox_y by_, t.bbox_z bz, t.rotation_x rx, t.rotation_y ry, t.rotation_z rot " +
      "FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid WHERE " + (roofClasses ? "m.ifc_class IN ('" + roofClasses.filter(function (c) { return c !== 'IfcSlab'; }).concat(['-']).map(_esc).join("','") + "')" : "m.ifc_class='IfcSlab'"));
    rows.forEach(function (h) { var b = realBox(bdb, h, geoDb); h.tx = b.x; h.ty = b.y; h.tz = b.z; h.ex = b.ex; h.ey = b.ey; h.ez = b.ez; h.top = b.z + b.ez / 2; h.lower = b.z - b.ez / 2; });
    return rows;
  }
  // §12a (prompts/DISC_WALK_DRAWN_INTEGRATION.md): the pre-processor's verdict per sheet (tools/project_inputs.js). A review / not-stated sheet's rows are provisional with its own provenance.
  //   No table (a DB written by mains_to_db alone): {} and nothing changes.
  function _sheetStatus(bdb) {
    var m = {}; if (!bdb || !_hasTable(bdb, 'drawn_sheet_status')) return null;
    _rows(bdb, 'SELECT sheet_number sn, revision rv, status st, provenance pv FROM drawn_sheet_status').forEach(function (r) { if (r.st !== 'refused') m[r.sn] = { status: r.st, review: (r.st === 'review' || r.st === 'not-stated') ? (r.pv || 'drawn-unstated:' + r.sn + '/' + (r.rv || '')) : null }; else if (!m[r.sn]) m[r.sn] = { status: 'refused', review: null }; });
    return m;
  }
  function _sheetReview(st, sheet) { return st && st[sheet] && st[sheet].review ? st[sheet].review : null; }
  function _drawnLoad(bdb) {
    var sheets = _rows(bdb, "SELECT s.sheet_number sn, s.revision rv, s.refused rf, s.pieces np, s.length_m len FROM drawn_route_sheet s");
    var sets = {}; if (_hasTable(bdb, 'drawn_sheet_meta')) _rows(bdb, 'SELECT sheet_number sn, storey st FROM drawn_sheet_meta').forEach(function (r) { (sets[r.sn] = sets[r.sn] || []); if (r.st != null && sets[r.sn].indexOf(r.st) < 0) sets[r.sn].push(r.st); });   // §7.3 the storey SET of a sheet
    sheets.forEach(function (r) { r.set = sets[r.sn] || []; });
    var pcs = _rows(bdb, 'SELECT d.sheet sh, d.piece pc, d.x0, d.y0, d.x1, d.y1, d.component cmp, d.system sys, d.width_drawn_mm w FROM drawn_route d ORDER BY d.sheet, d.piece');
    pcs.forEach(function (p) { p.set = sets[p.sh] || []; });
    var terms = _hasTable(bdb, 'drawn_terminal') ? _rows(bdb, 'SELECT sheet_number sh, x, y, kind FROM drawn_terminal') : [];
    terms.forEach(function (t) { t.set = sets[t.sh] || []; });
    var sst = _sheetStatus(bdb); pcs.forEach(function (p) { p.review = _sheetReview(sst, p.sh); }); terms.forEach(function (t) { t.review = _sheetReview(sst, t.sh); });
    return { sheets: sheets, pieces: pcs, terminals: terms, status: sst };
  }
  // The ceiling for a list of points, by the existing host search (one hostBind call per storey). mount 'TOP' gives the ceiling's upper face (the void starts there), 'BOTTOM' its lower face (a terminal hangs there).
  // Returns an array parallel to pts: { z, host } or null.
  // §9 items 3-5: stated storey elevations (storey_elevation.placement_z_m, metres, the geometry frame) and the elevation match across files. A federated STR file names its storeys differently, so a storey SET filter by name never sees its floors or structure.
  var _ELEV_TOL_M = 0.05, _dctx = { boxOnly: false, elevLogged: {} };
  function _storeyElevStated(bdb, name) {
    if (!_hasTable(bdb, 'storey_elevation')) return null;
    var r = _rows(bdb, "SELECT placement_z_m z FROM storey_elevation WHERE name='" + _esc(name) + "'")[0]; return r && r.z != null ? +r.z : null;
  }
  function _elevAlias(bdb, sk) {
    var z = _storeyElevStated(bdb, sk), out = { z: z, names: {}, list: [] };
    if (z != null) _rows(bdb, 'SELECT name, placement_z_m z FROM storey_elevation WHERE name IS NOT NULL').forEach(function (r) {
      if (r.name === sk || r.z == null || Math.abs(r.z - z) > _ELEV_TOL_M) return;
      out.names[r.name] = 1;
      var d = _rows(bdb, "SELECT discipline d, COUNT(*) n FROM elements_meta WHERE storey='" + _esc(r.name) + "' GROUP BY 1").map(function (q) { return q.d + ':' + q.n; }).join(',');
      out.list.push(r.name + '@' + (+r.z).toFixed(3) + '[' + d + ']');
    });
    if (!_dctx.elevLogged[sk]) { _dctx.elevLogged[sk] = 1; console.log(TAG + ' §STOREY-ELEV-MATCH set=' + sk + ' stated=' + (z == null ? 'none' : z.toFixed(3) + ' m') + ' matched=' + JSON.stringify(out.list) + ' tol=' + _ELEV_TOL_M + ' m source=storey_elevation.placement_z_m'); }
    return out;
  }
  function _drawnVoidRule(bdb) {
    if (!_hasTable(bdb, 'drawn_height_rule')) return null;
    var r = _rows(bdb, "SELECT id, rule, label, source FROM drawn_height_rule WHERE role='no_void_height'")[0]; return r ? { id: r.id, rule: r.rule, label: r.label, source: r.source } : null;
  }
  // §11 on the roof surface: the named, editable row (drawn_height_rule role roof_surface_height); roof_words / roof_classes / roof_predefined travel as JSON lists. No row: the rule is off.
  function _drawnRoofRule(bdb) {
    if (!_hasTable(bdb, 'drawn_height_rule')) return null;
    var cols = _rows(bdb, 'PRAGMA table_info(drawn_height_rule)').map(function (c) { return c.name; });
    if (cols.indexOf('roof_words') < 0) return null;
    var r = _rows(bdb, "SELECT id, rule, label, source, roof_words w, roof_classes c, roof_predefined p FROM drawn_height_rule WHERE role='roof_surface_height'")[0]; if (!r) return null;
    var js = function (t) { try { return JSON.parse(t || '[]'); } catch (e) { return []; } };
    return { id: r.id, rule: r.rule, label: r.label, source: r.source, words: js(r.w).map(function (x) { return String(x).toLowerCase(); }), classes: js(r.c), predefined: js(r.p).map(function (x) { return String(x).toUpperCase(); }) };
  }
  // is this surface a roof? DATA only: the IFC class (elements_meta.ifc_class), the PredefinedType (element_pset_common name PredefinedType, when the DB carries it), the element name (elements_meta.element_name) or the type name (element_type.type_name) holding a roof word. Returns the field that said so, or null.
  function _roofBy(bdb, h, rr) {
    if (rr.classes.indexOf(h.c) >= 0) return 'class';
    if (_hasTable(bdb, 'element_pset_common')) { var pd = _rows(bdb, "SELECT value v FROM element_pset_common WHERE guid='" + _esc(h.g) + "' AND name='PredefinedType'")[0]; if (pd && pd.v != null && rr.predefined.indexOf(String(pd.v).replace(/\./g, '').toUpperCase()) >= 0) return 'predefined'; }
    var nm = String(h.nm || '').toLowerCase(), tn = _hasTable(bdb, 'element_type') ? String((_rows(bdb, "SELECT type_name t FROM element_type WHERE guid='" + _esc(h.g) + "'")[0] || {}).t || '').toLowerCase() : '', w = null;
    rr.words.forEach(function (x) { if (!w && x && (nm.indexOf(x) >= 0 || tn.indexOf(x) >= 0)) w = x; });
    return w ? 'name:' + w : null;
  }
  // §10 floor first (prompts/DISC_WALK_DRAWN_INTEGRATION.md): for an item no ceiling holds, find the FLOOR under it, then the lowest STR structure above THAT floor's top face.
  // 1. the floor of a set storey (matched by elevation; top face at most _FLOOR_ABOVE_ELEV_M above its storey's stated elevation) whose outline holds the point: the highest top if several;
  // 2. none: the highest slab top at or below the set's lowest elevation on ANY storey (source 'below');  3. structure: lower face at or above the floor's top, never the floor itself;
  // 4. no floor outline at all: state 'nofloor'. States: 'one' (height found), 'none' (a floor, no structure above), 'nofloor'.
  var _FLOOR_ABOVE_ELEV_M = 0.5;
  function _exposedFloorFirst(bdb, geoDb, str, slabs, set, x, y, boxOnly) {
    var fl = null, minE = null, lowSk = null;
    set.forEach(function (sk) {
      var e = _storeyElevStated(bdb, sk); if (e == null) return;
      if (minE === null || e < minE) { minE = e; lowSk = sk; }
      var al = _elevAlias(bdb, sk).names; al[sk] = 1;
      slabs.forEach(function (h) {
        if (!al[h.st] || h.top > e + _FLOOR_ABOVE_ELEV_M || (fl && h.top <= fl.top)) return;
        if (_hostHoldsPoint(bdb, h, geoDb, x, y, boxOnly)) fl = { h: h, top: h.top, storey: sk, source: 'set' };
      });
    });
    if (!fl && minE !== null) slabs.forEach(function (h) {
      if (h.top > minE + _DRAWN_TOL_M || (fl && h.top <= fl.top)) return;
      if (_hostHoldsPoint(bdb, h, geoDb, x, y, boxOnly)) fl = { h: h, top: h.top, storey: lowSk, source: 'below' };
    });
    if (!fl) return { state: 'nofloor', stated: minE !== null };
    var best = null;
    str.forEach(function (h) {
      if (h.g === fl.h.g || h.lower < fl.top - _DRAWN_TOL_M || (best && h.lower >= best.lower)) return;
      if (_hostHoldsPoint(bdb, h, geoDb, x, y, boxOnly)) best = h;
    });
    if (!best) return { state: 'none', floor: fl };
    return { state: 'one', floor: fl, g: best.g, c: best.c, d: best.d, lower: best.lower, storey: fl.storey };
  }
  // §11: order per no-ceiling item: exposed under structure (_exposedFloorFirst 'one') -> on the roof surface ('roof') -> plan only. X: { str, slabs, roofEls, roof (the row|null), boxOnly }.
  function _exposedItem(bdb, geoDb, X, set, x, y) {
    var ex = _exposedFloorFirst(bdb, geoDb, X.str || [], X.slabs || [], set, x, y, X.boxOnly), rr = X.roof;
    if (!rr) return ex;
    if (ex.state === 'nofloor' && X.roofEls && X.roofEls.length) { var e2 = _exposedFloorFirst(bdb, geoDb, X.str || [], X.roofEls, set, x, y, X.boxOnly); if (e2.state !== 'nofloor') ex = e2; }   // an IfcRoof element is a surface too, searched only where no slab holds the point
    if (ex.state === 'none') {
      // §11a: the roof SURFACE is the highest roof-classified element (any discipline, slab or IfcRoof) whose outline holds the point and whose top is at or above the found floor's top (0.02 m): the build-up sits on the structural deck.
      var best = null, bestBy = null, ft = ex.floor.top - 0.02;
      (X.slabs || []).concat(X.roofEls || []).forEach(function (h) {
        if (h.top < ft || (best && h.top <= best.top)) return;
        var by = _roofBy(bdb, h, rr); if (!by || !_hostHoldsPoint(bdb, h, geoDb, x, y, X.boxOnly)) return;
        best = h; bestBy = by;
      });
      if (best) { ex.state = 'roof'; ex.surf = { g: best.g, c: best.c, by: bestBy, top: best.top, storey: ex.floor.storey, deck: best.g !== ex.floor.h.g }; } else ex.notRoof = true;
    }
    return ex;
  }
  function _exposedItemLog(sh, id, ex, cnt) {   // one line per no-ceiling item; the counts the summary line carries
    var fl = ex.floor, roofLine = null;
    if (ex.state === 'roof') roofLine = ' structure=none surface=' + ex.surf.c + ':' + ex.surf.by.replace(/^name:/, '') + '@' + ex.surf.top.toFixed(3) + ' height=' + ex.surf.top.toFixed(3) + ' basis=on-roof-surface';
    if (ex.notRoof) cnt.notRoof = (cnt.notRoof || 0) + 1;
    if (ex.state === 'nofloor') cnt.noFloor++; else if (fl.source === 'below') cnt.below++;
    console.log(TAG + ' §WALK-EXPOSED-ITEM sheet=' + sh + '#' + id + ' floor=' + (fl ? (fl.source === 'below' ? fl.h.st : fl.storey) + '@' + fl.top.toFixed(3) : 'none') + ' floorSource=' + (fl ? fl.source : 'none') +
      (roofLine || (' structure=' + (ex.state === 'one' ? ex.c + '/' + ex.d + '@' + ex.lower.toFixed(3) : 'none') + ' height=' + (ex.state === 'one' ? ex.lower.toFixed(3) : 'none'))));
  }
  function _drawnCeilings(bdb, geoDb, pts, storey, mount, hostClass) {   // hostClass: IfcCovering (default) for ACMV, IfcSlab for the §8 floor under FP equipment
    var out = pts.map(function () { return null; });
    if (!pts.length || storey == null) return out;
    var plc = pts.map(function (p, i) { return { disc: 'ACMV', ifc_class: 'IfcDuctSegment', x: p[0], y: p[1], z: p[2], storey: storey, src: i }; });
    var hb = hostBind(plc, bdb, { host_ifc_class: hostClass || 'IfcCovering', mount: mount, same_storey: true, offset_m: 0, outline: true, boxOnly: _dctx.boxOnly, storeyAlias: _elevAlias(bdb, storey).names }, geoDb);
    (hb.bound || []).forEach(function (b) { out[b.src] = { z: b.z, host: b.host, storey: storey }; });
    return out;
  }
  // §7.3: per item, the storey of the sheet's set whose ceiling holds it. Returns { hit: [{z,host,storey}|null], none, ambiguous }: a plan states no z, so an item held by the ceilings of two storeys is ambiguous and is not picked.
  function _drawnPickStorey(bdb, geoDb, items, set, mount, hostClass) {
    var holds = items.map(function () { return []; });
    set.forEach(function (sk) { var ce = _drawnCeilings(bdb, geoDb, items.map(function (it) { return [it[0], it[1], _storeyZ(bdb, sk)]; }), sk, mount, hostClass); ce.forEach(function (c, i) { if (c) holds[i].push(c); }); });
    return holds.map(function (h) { return h.length === 1 ? { c: h[0], state: 'one' } : { c: null, state: h.length ? 'ambiguous' : 'none', n: h.length }; });
  }
  // §9 item 2: the author's answer on sprinklers is a per-building fact (project_metadata fp_sprinklered = unknown | yes | no). Unknown or no: the band's sprinkler heads are off everywhere in the building. Yes, or no row: today's behaviour.
  // Never inferred from drawn equipment being present.
  function _fpSprinklered(bdb, opts, w) {
    if (!_hasTable(bdb, 'project_metadata')) return w;
    var r = _rows(bdb, "SELECT value v FROM project_metadata WHERE key='fp_sprinklered'")[0]; if (!r || r.v == null) return w;
    var v = String(r.v), off = v !== 'yes', n = 0;
    if (off && w && !w.refused && w.placements) {
      var keep = w.placements.filter(function (p) { var head = /FireSuppressionTerminal|Sprinkler/i.test(p.ifc_class || '') && !/^drawn:/.test(p.prov || ''); if (head) n++; return !head; });
      if (n) { w.placements = keep; var sp = _countSplit(w.placements, opts); w.placed = sp.placed; w.provisional = sp.provisional; }
    }
    console.log(TAG + ' §FP-SPRINKLERED value=' + v + ' bandHeadsOff=' + n + (v === 'unknown' ? ' (pending the author)' : v === 'yes' ? ' (band behaviour)' : ''));
    return w;
  }
  function _drawnIntegrate(disc, bdb, name, opts, w) {
    if (disc === 'FP') return (opts && opts.noDrawn) || !bdb ? w : _equipIntegrate(bdb, name, opts, _fpSprinklered(bdb, opts, w));
    if (disc !== 'ACMV' || (opts && opts.noDrawn) || !bdb) return w;
    var st = _drawnState(disc, bdb); if (!st.pieces) return w;
    var geoDb = opts && opts.geoDb, D = _drawnLoad(bdb), heap0 = _heapMB(), vrule = _drawnVoidRule(bdb), boxOnly = !!(opts && opts.drawnBoxOnly), os0 = { box: _outlineStats.box, mesh: _outlineStats.mesh };
    _dctx.boxOnly = boxOnly; _dctx.elevLogged = {};
    // ── heights (§4)
    var pcs = D.pieces, bySheet = {}; pcs.forEach(function (p, i) { p.mx = (p.x0 + p.x1) / 2; p.my = (p.y0 + p.y1) / 2; p.len = Math.hypot(p.x1 - p.x0, p.y1 - p.y0); p.z = null; p.why = null; p.heightBasis = 'none'; (bySheet[p.sh] = bySheet[p.sh] || []).push(i); });
    var str = _drawnStructure(bdb, geoDb, !!(opts && opts.drawnStructAnyDisc)), noStorey = 0, noCeil = 0, noStr = 0, noVoid = 0, ambig = 0, ceilUsed = {}, byStoreyN = {}, exposedP = 0, roofP = 0, cnt = { below: 0, noFloor: 0, notRoof: 0 }, slabs = _drawnSlabs(bdb, geoDb), roof = _drawnRoofRule(bdb), roofEls = roof ? _drawnSlabs(bdb, geoDb, roof.classes) : [], XI = { str: str, slabs: slabs, roofEls: roofEls, roof: roof, boxOnly: boxOnly };
    var setExposed = function (p, ex) { p.z = ex.lower; p.heightBasis = vrule.id; p.exposed = true; p.heightLabel = vrule.label; p.structure = ex.g; p.structureClass = ex.c; p.structureLower = ex.lower; p.storey = ex.storey; exposedP++; byStoreyN[ex.storey] = (byStoreyN[ex.storey] || 0) + 1; };
    Object.keys(bySheet).forEach(function (sh) {
      var idx = bySheet[sh], set = pcs[idx[0]].set;
      if (!set.length) { noStorey += idx.length; idx.forEach(function (i) { pcs[i].why = 'no storey set for the sheet (neither a title word nor an argument names one)'; }); return; }
      var pk = _drawnPickStorey(bdb, geoDb, idx.map(function (i) { return [pcs[i].mx, pcs[i].my]; }), set, 'TOP');
      idx.forEach(function (i, k) {
        var p = pcs[i], r = pk[k];
        if (r.state === 'none' && vrule) {   // §9 item 1 / §10: no ceiling void here: floor first, then the underside of the lowest structure above that floor
          var ex = _exposedItem(bdb, geoDb, XI, set, p.mx, p.my); _exposedItemLog(sh, 'p' + p.pc, ex, cnt);
          if (ex.state === 'one') { setExposed(p, ex); return; }
          if (ex.state === 'roof') { p.z = ex.surf.top; p.heightBasis = roof.id; p.exposed = true; p.heightLabel = roof.label; p.surface = ex.surf.g; p.surfaceClass = ex.surf.c; p.storey = ex.surf.storey; roofP++; byStoreyN[ex.surf.storey] = (byStoreyN[ex.surf.storey] || 0) + 1; return; }
          if (ex.state === 'nofloor') { p.why = 'no floor slab (by outline) under the item on any storey: a plan states no z'; return; }
        }
        if (r.state === 'none') { noCeil++; p.why = 'no modelled ceiling of the sheet\'s storeys holds the midpoint' + (vrule ? ' and no structure above the storey floor here' : ''); return; }
        if (r.state === 'ambiguous') { ambig++; p.why = 'the ceilings of ' + r.n + ' storeys of the set hold the midpoint: a plan states no z'; return; }
        var c = r.c; ceilUsed[c.host] = 1; p.ceiling = c.host; p.storey = c.storey;
        var best = null; str.forEach(function (h) { if (h.lower < c.z - _DRAWN_TOL_M || (best && h.lower >= best.lower)) return; if (_hostHoldsPoint(bdb, h, geoDb, p.mx, p.my, boxOnly)) best = h; });   // §9 item 3: the structure's outline, not its box
        if (!best) { noStr++; p.why = str.length ? 'no structure above the ceiling here' : 'no STR slab, beam or roof in the file'; return; }
        if (best.lower - c.z < _DRAWN_MIN_VOID_M && vrule) { setExposed(p, { g: best.g, c: best.c, lower: best.lower, storey: c.storey }); return; }   // §9 item 1: no void: exposed under the structure
        if (best.lower - c.z < _DRAWN_MIN_VOID_M) { noVoid++; p.why = 'no void (structure within ' + (_DRAWN_MIN_VOID_M * 1000) + ' mm of the ceiling)'; return; }
        p.z = (c.z + best.lower) / 2; p.heightBasis = 'void-middle'; p.structure = best.g; p.structureClass = best.c; p.ceilingTop = c.z; p.structureLower = best.lower; byStoreyN[c.storey] = (byStoreyN[c.storey] || 0) + 1;
      });
    });
    var known = pcs.filter(function (p) { return p.z != null; }), planOnly = pcs.filter(function (p) { return p.z == null; });
    var totalLen = pcs.reduce(function (a, p) { return a + p.len; }, 0);
    // §7.1.4 a component's pieces at different heights (ceilings step): recorded and counted, never bridged
    var zs = {}; known.forEach(function (p) { var k = p.sh + '#' + p.cmp; (zs[k] = zs[k] || []).push(p.z); });
    var stepped = Object.keys(zs).filter(function (k) { return Math.max.apply(null, zs[k]) - Math.min.apply(null, zs[k]) > _DRAWN_TOL_M; }).length;
    // §7.1.5 / §7 rule 4: pieces on a deep ceiling (bbox_z > _DRAWN_SLOPED_M). A non-horizontal mesh is already refused as a host by hostBind's uprightHz rule, so it never holds a piece.
    var sloped = 0, slopedHosts = 0;
    Object.keys(ceilUsed).forEach(function (g) { var r = _rows(bdb, "SELECT bbox_z bz FROM element_transforms WHERE guid='" + _esc(g) + "'")[0]; if (r && r.bz > _DRAWN_SLOPED_M) { slopedHosts++; ceilUsed[g] = 2; } });
    pcs.forEach(function (p) { if (p.ceiling && ceilUsed[p.ceiling] === 2) sloped++; });
    console.log(TAG + ' §WALK-MAINS disc=ACMV drawn=' + pcs.length + '/' + totalLen.toFixed(3) + ' placed=' + known.length + ' planOnly=' + planOnly.length);
    console.log(TAG + ' §WALK-MAINS-HEIGHT sheets=' + D.sheets.filter(function (r) { return !r.rf; }).length + ' structure=' + str.length + ' ceilingsUsed=' + Object.keys(ceilUsed).length + ' byStorey=' + JSON.stringify(byStoreyN) + ' noStoreySet=' + noStorey + ' noCeiling=' + noCeil + ' ambiguous=' + ambig + ' noStructure=' + noStr + ' noVoid=' + noVoid +
      ' steppedComponents=' + stepped + ' sloped=' + sloped + ' slopedCeilings=' + slopedHosts + ' (sloped = ceiling bbox_z > ' + _DRAWN_SLOPED_M + ' m; a non-horizontal ceiling mesh is refused as a host by hostBind, so it holds none) rule=middle of the void between the ceiling top and the lowest STR lower face (provisional)');
    if (planOnly.length) console.log(TAG + ' §WALK-MAINS-PLANONLY n=' + planOnly.length + ' length=' + planOnly.reduce(function (a, p) { return a + p.len; }, 0).toFixed(3) + ' [' + planOnly.slice(0, 12).map(function (p) { return p.sh + '#' + p.pc + ': ' + p.why; }).join(' | ') + (planOnly.length > 12 ? ' | +' + (planOnly.length - 12) : '') + ']');
    // ── terminals (§5, §7.5): on the storeys a held sheet covers, the drawn terminals replace the borrowed band ones AND the schedule ones
    var tInfo = _drawnTerminals(w, D, bdb, geoDb, { rule: vrule, str: str, slabs: slabs, roofEls: roofEls, roof: roof, cnt: cnt, boxOnly: boxOnly });
    console.log(TAG + ' §WALK-MAINS-EXPOSED pieces=' + exposedP + ' terminals=' + tInfo.exposed + ' floorBelowSet=' + cnt.below + ' noFloorAnyStorey=' + cnt.noFloor + ' rule=' + (vrule ? vrule.id : 'none') + (vrule ? ' (' + vrule.rule + '; ' + vrule.label + ')' : ' (no row: pieces with no void stay plan only)') + ' outlineTests=' + (_outlineStats.mesh - os0.mesh) + ' boxFallback=' + (_outlineStats.box - os0.box));
    if (roof && vrule) console.log(TAG + ' §WALK-MAINS-ONROOF pieces=' + roofP + ' terminals=' + tInfo.onRoof + ' rule=' + roof.id + ' notRoofNoStructure=' + cnt.notRoof + ' (' + roof.rule + '; ' + roof.label + '; roof = class ' + JSON.stringify(roof.classes) + ' | PredefinedType ' + JSON.stringify(roof.predefined) + ' | name or type name word ' + JSON.stringify(roof.words) + ')');
    if (!w || w.refused || !w.placements) w = { disc: disc, refused: false, mode: 'drawn', placements: [], refusedNoHost: _noBandHostAcct(), chains: [], chainSegs: [], chainByRule: [], storeys: 0, patternBridge: null };
    w.verdict = false; w.refused = false;
    if (tInfo.placements.length || tInfo.dropIds.size) w.placements = w.placements.filter(function (p) { return !tInfo.dropIds.has(p); }).concat(tInfo.placements);
    var sp = _countSplit(w.placements, opts);
    var knownReview = known.filter(function (p) { return p.review; }).length;   // §12a: a piece of a review / not-stated sheet is provisional, out of the totals
    w.placed = sp.placed + known.length - knownReview; w.provisional = sp.provisional + knownReview;   // §7.2: only a piece committed with geometry is placed; a plan-only piece is a record
    if (D.status) { var _ss = Object.keys(D.status).map(function (k) { return D.status[k].status; }), _n = function (x) { return _ss.filter(function (v) { return v === x; }).length; };
      console.log(TAG + ' §WALK-INPUTS sheets=' + _ss.length + ' issued=' + _n('issued') + ' review=' + _n('review') + ' notStated=' + _n('not-stated') + ' refused=' + _n('refused') + ' piecesProvisional=' + knownReview + ' terminalsProvisional=' + tInfo.placements.filter(function (p) { return p.provisional; }).length); }
    if (!w.placed && !w.provisional) w.reason = pcs.length + ' drawn runs held, all plan only (' + planOnly[0].why + '); listed and counted, nothing to place';
    w.mains = { drawn: totalLen, pieces: pcs.length, placed: known.length, heightKnown: known.length, planOnly: planOnly.length, review: knownReview, real: w.mains && w.mains.real };
    w.drawn = { pieces: pcs, known: known, planOnly: planOnly, terminals: tInfo, length: totalLen, stepped: stepped, sheets: D.sheets };
    console.log(TAG + ' §WALK-DRAWN disc=ACMV bldg=' + name + ' placed=' + w.placed + ' provisional=' + w.provisional + ' drawnPieces=' + pcs.length + ' heapDeltaMB=' + (_heapMB() - heap0).toFixed(1));
    return w;
  }
  // which building storey a walked placement is on: its host's storey when it has one, else the storey whose median z is nearest (the same re-key the pattern bridge uses)
  function _placementStorey(bdb, p, sub, hostSt) {
    if (p.host) { if (hostSt[p.host] === undefined) { var r = _rows(bdb, "SELECT storey s FROM elements_meta WHERE guid='" + _esc(p.host) + "'")[0]; hostSt[p.host] = r ? r.s : null; } if (hostSt[p.host]) return hostSt[p.host]; }
    if (/^sched:/.test(p.prov || '') && sub.some(function (s) { return s.name === p.storey; })) return p.storey;   // a schedule row carries the building's own storey name
    var best = null; sub.forEach(function (s) { if (best === null || Math.abs(s.z - p.z) < Math.abs(best.z - p.z)) best = s; }); return best ? best.name : null;
  }
  function _drawnTerminals(w, D, bdb, geoDb, X) {
    X = X || {};
    var out = { placements: [], dropIds: new Set(), byStorey: {}, exposed: 0, onRoof: 0 }, covered = {}, assigned = {}, unplaced = { none: 0, ambiguous: 0 };
    D.sheets.forEach(function (r) { if (!r.rf) r.set.forEach(function (s) { covered[s] = 1; }); });
    // each drawn terminal goes to the storey of its sheet's set whose ceiling (lower face) holds it; none or two: not placed, counted
    var bySheet = {}; D.terminals.forEach(function (t) { (bySheet[t.sh] = bySheet[t.sh] || []).push(t); });
    Object.keys(bySheet).forEach(function (sh) {
      var ts = bySheet[sh], set = ts[0].set; if (!set.length) { ts.forEach(function (t) { t.state = 'none'; unplaced.none++; }); return; }
      var pk = _drawnPickStorey(bdb, geoDb, ts.map(function (t) { return [t.x, t.y]; }), set, 'BOTTOM');
      ts.forEach(function (t, i) {
        var r = pk[i];
        if (r.state === 'none' && X.rule) {   // §9 item 1: no ceiling holds it: it hangs from the underside of the lowest structure above the storey floor
          var ex = _exposedItem(bdb, geoDb, X, set, t.x, t.y); _exposedItemLog(sh, 't' + i, ex, X.cnt);
          if (ex.state === 'one') { r = { state: 'one', c: { z: ex.lower, host: ex.g, storey: ex.storey }, exposed: true }; out.exposed++; }
          if (ex.state === 'roof') { r = { state: 'one', c: { z: ex.surf.top, host: ex.surf.g, storey: ex.surf.storey }, exposed: true, roof: true }; out.onRoof++; }
        }
        t.exposed = !!r.exposed; t.roof = !!r.roof; t.state = r.state; t.c = r.c; if (r.state === 'one') (assigned[r.c.storey] = assigned[r.c.storey] || []).push(t); else unplaced[r.state]++; });
    });
    var sub = substrate(bdb), hostSt = {}, band = (w && w.placements) || [], notMain = function (p) { return _MAIN_PIECE_CLASSES.indexOf(p.ifc_class) < 0 && !/^drawn:/.test(p.prov || ''); };
    Object.keys(covered).forEach(function (sk) {
      var dt = assigned[sk] || [];
      var dropB = band.filter(function (p) { return p.provisional === true && notMain(p) && _placementStorey(bdb, p, sub, hostSt) === sk; });
      var dropS = band.filter(function (p) { return /^sched:/.test(p.prov || '') && notMain(p) && _placementStorey(bdb, p, sub, hostSt) === sk; });   // borrowed too: projected from room schedules, not measured
      dropB.concat(dropS).forEach(function (p) { out.dropIds.add(p); });
      var tmpl = dropB.concat(dropS).filter(function (p) { return p.geometry_hash; })[0] || null, placed = 0, noKind = 0, noMesh = 0;
      dt.forEach(function (t) {
        if (!t.kind) noKind++;
        if (!tmpl) { noMesh++; return; }   // no rule-mined device mesh to seat it on: listed, never boxed
        placed++;
        out.placements.push({ disc: 'ACMV', ifc_class: tmpl.ifc_class, x: t.x, y: t.y, z: t.c.z, yaw: 0, storey: sk, host: t.c.host, mount: 'BOTTOM', face: [0, 0, -1], prov: t.review || 'drawn:terminal', hostState: 'bound', provisional: !!t.review,
          bx: tmpl.bx, by: tmpl.by, bz: tmpl.bz, prim: tmpl.prim, geometry_hash: tmpl.geometry_hash, system: t.kind || null, positionBasis: 'drawn', heightBasis: t.roof ? X.roof.id : t.exposed ? X.rule.id : 'ceiling:' + t.c.host, exposed: !!t.exposed, heightLabel: t.roof ? X.roof.label : t.exposed ? X.rule.label : null });
      });
      out.byStorey[sk] = { drawn: dt.length, placed: placed, noKind: noKind, noMesh: noMesh, borrowedDropped: dropB.length, schedDropped: dropS.length };
      console.log(TAG + ' §WALK-TERMINALS storey=' + sk + ' drawn=' + dt.length + ' borrowedDropped=' + dropB.length + ' schedDropped=' + dropS.length);
      console.log(TAG + ' §WALK-TERMINALS-DETAIL storey=' + sk + ' placed=' + placed + ' noKind=' + noKind + ' noMesh=' + noMesh + ' (a terminal of no kind is placed and counted, and gives no system)');
    });
    out.unplaced = unplaced;
    var left = band.filter(function (p) { return p.provisional === true && notMain(p) && !out.dropIds.has(p); }).length, leftS = band.filter(function (p) { return /^sched:/.test(p.prov || '') && notMain(p) && !out.dropIds.has(p); }).length;
    console.log(TAG + ' §WALK-TERMINALS-ELSEWHERE borrowedKept=' + left + ' schedKept=' + leftS + ' drawnNoCeiling=' + unplaced.none + ' drawnAmbiguous=' + unplaced.ambiguous + ' (provisional or schedule terminals on storeys no held sheet covers stay; drawn terminals no single ceiling holds are listed, not placed)');
    return out;
  }
  // ── §8 FP equipment (prompts/DISC_WALK_DRAWN_INTEGRATION.md §8). Drawn items (drawn_equipment) are placed at the code-default mount height on the floor under each drawn spot; the band sprinkler heads on a covered storey are dropped.
  function _equipLoad(bdb) {
    var items = _rows(bdb, 'SELECT sheet sh, item it, kind, block, x, y, ifc_class cls, predefined pre, object_type ot FROM drawn_equipment ORDER BY sheet, item');
    var sets = {}; if (_hasTable(bdb, 'drawn_sheet_meta')) _rows(bdb, 'SELECT sheet_number sn, storey st FROM drawn_sheet_meta').forEach(function (r) { (sets[r.sn] = sets[r.sn] || []); if (r.st != null && sets[r.sn].indexOf(r.st) < 0) sets[r.sn].push(r.st); });
    var rule = null; if (_hasTable(bdb, 'drawn_equipment_rule')) { var r0 = null; try { r0 = _rows(bdb, 'SELECT id, mount_m mm, datum, basis, applies_to ap, borrowed_for bf, standard std, source src, note FROM drawn_equipment_rule')[0]; } catch (e) { r0 = null; }   // an older table (top/bottom columns) states no mount point: no rule, nothing placed
      if (r0 && r0.mm != null) { try { rule = { id: r0.id, mount: +r0.mm, datum: r0.datum, basis: r0.basis, applies: JSON.parse(r0.ap || '[]'), borrowed: JSON.parse(r0.bf || '[]'), standard: r0.std, source: r0.src, note: r0.note }; } catch (e) { rule = null; } } }
    var sst = _sheetStatus(bdb); items.forEach(function (q) { q.set = sets[q.sh] || []; q.review = _sheetReview(sst, q.sh); });
    return { items: items, rule: rule };
  }
  // A rule mesh seats an item only if the rule_mesh_binding row is keyed on its ObjectType. Measured: the table is keyed (disc, ifc_class) alone, and its one FP IfcFireSuppressionTerminal row is the mode of the sprinkler heads, so it is no mesh of a cabinet or an extinguisher.
  function _equipMeshKeyed() { try { return !!_db && _rows(_db, 'PRAGMA table_info(rule_mesh_binding)').some(function (c) { return c.name === 'object_type'; }); } catch (e) { return false; } }
  function _equipIntegrate(bdb, name, opts, w) {
    if (!_hasTable(bdb, 'drawn_equipment')) return w;
    var L = _equipLoad(bdb); if (!L.items.length) return w;
    var geoDb = opts && opts.geoDb, heap0 = _heapMB(), rule = L.rule, covered = {}, noRule = 0, noFloor = 0, ambiguous = 0, noMesh = 0, borrowedKinds = 0, floorFromElev = 0, byKind = {}, placed = [];
    var os0 = { box: _outlineStats.box, mesh: _outlineStats.mesh }; _dctx.boxOnly = !!(opts && opts.drawnBoxOnly); _dctx.elevLogged = {};
    L.items.forEach(function (q) { q.set.forEach(function (s) { covered[s] = 1; }); });
    var keyed = _equipMeshKeyed(), bySheet = {}; L.items.forEach(function (q) { (bySheet[q.sh] = bySheet[q.sh] || []).push(q); });
    Object.keys(bySheet).forEach(function (sh) {
      var qs = bySheet[sh], set = qs[0].set;
      var ruled = qs.filter(function (q) { var use = rule && (rule.applies.indexOf(q.kind) >= 0 ? 'rule' : rule.borrowed.indexOf(q.kind) >= 0 ? 'borrowed' : null); q.use = use || null; if (!q.use) { noRule++; return false; } return true; });
      if (!ruled.length) return;
      if (!set.length) { noFloor += ruled.length; return; }
      var pk = _drawnPickStorey(bdb, geoDb, ruled.map(function (q) { return [q.x, q.y]; }), set, 'TOP', 'IfcSlab');
      ruled.forEach(function (q, i) {
        var r = pk[i], fromElev = false;
        if (r.state === 'none' && set.length === 1) {   // §9 item 5: no slab outline under the item: the floor is the set storey's STATED elevation (not a guess)
          var se = _storeyElevStated(bdb, set[0]);
          if (se != null) { r = { state: 'one', c: { z: se, host: null, storey: set[0] } }; fromElev = true; floorFromElev++; }
        }
        if (r.state !== 'one') { noFloor++; if (r.state === 'ambiguous') ambiguous++; return; }
        var f = r.c.z, anchor = f + rule.mount;   // the owner-stated mount point above the floor under the item (§9 item 8); no size is used: the block states none
        if (q.use === 'borrowed') borrowedKinds++;
        noMesh++;   // no ObjectType-keyed rule mesh (see _equipMeshKeyed): an anchor-only op with its label, never a box
        byKind[q.kind] = (byKind[q.kind] || 0) + 1;
        placed.push({ review: q.review || null, sh: q.sh, it: q.it, kind: q.kind, block: q.block, x: q.x, y: q.y, storey: r.c.storey, floorHost: r.c.host, floorZ: f, anchor: anchor, floorBasis: fromElev ? 'storey-elevation' : 'slab', rule: rule, use: q.use, cls: q.cls, pre: q.pre, ot: q.ot, ruleId: rule.id, source: rule.source || rule.standard || null });
      });
    });
    // band sprinkler heads on a covered storey are not placed: dropped and counted. Elsewhere unchanged.
    var sub = substrate(bdb), hostSt = {}, band = (w && w.placements) || [], dropIds = new Set();
    band.forEach(function (p) { if (/FireSuppressionTerminal|Sprinkler/i.test(p.ifc_class || '') && !/^drawn:/.test(p.prov || '') && covered[_placementStorey(bdb, p, sub, hostSt)]) dropIds.add(p); });
    var bandKept = band.filter(function (p) { return /FireSuppressionTerminal|Sprinkler/i.test(p.ifc_class || '') && !dropIds.has(p); }).length;
    if (!w || w.refused || !w.placements) w = { disc: 'FP', refused: false, mode: 'drawn', placements: [], refusedNoHost: _noBandHostAcct(), chains: [], chainSegs: [], chainByRule: [], storeys: 0, patternBridge: null };
    w.verdict = false; w.refused = false;
    if (dropIds.size) w.placements = w.placements.filter(function (p) { return !dropIds.has(p); });
    var sp = _countSplit(w.placements, opts);
    var eqReview = placed.filter(function (e) { return e.review; }).length;   // §12a
    w.placed = sp.placed + placed.length - eqReview; w.provisional = sp.provisional + eqReview;
    if (!w.placed && !w.provisional) w.reason = L.items.length + ' drawn equipment items held, none placed (noRule=' + noRule + ' noFloor=' + noFloor + '); listed and counted';
    w.drawn = { known: [], planOnly: [], pieces: [], terminals: null, length: 0, stepped: 0, sheets: [], equip: { placed: placed, items: L.items.length, noFloor: noFloor, noRule: noRule, noMesh: noMesh, bandDropped: dropIds.size } };
    console.log(TAG + ' §FP-EQUIP placed=' + placed.length + ' heightRule=' + (rule ? rule.id : 'none') + (rule ? ' mount_m=' + rule.mount + ' basis=' + (rule.basis || 'none') + ' datum=' + (rule.datum || 'none') : '') + ' borrowedKinds=' + borrowedKinds + ' noFloor=' + noFloor + ' floorFromStoreyElev=' + floorFromElev + ' noMesh=' + noMesh + ' bandDropped=' + dropIds.size + ' outlineTests=' + (_outlineStats.mesh - os0.mesh));
    console.log(TAG + ' §FP-EQUIP-DETAIL bldg=' + name + ' items=' + L.items.length + ' noRule=' + noRule + ' ambiguousFloor=' + ambiguous + ' byKind=' + JSON.stringify(byKind) + ' bandKept=' + bandKept + ' coveredStoreys=' + JSON.stringify(Object.keys(covered)) + ' objectTypeKeyedMesh=' + (keyed ? 'yes' : 'no') + ' heapDeltaMB=' + (_heapMB() - heap0).toFixed(1) + (rule ? ' rule=' + (rule.source || rule.standard) : ''));
    return w;
  }
  // The anchor-only op of a placed equipment item: no mesh exists for its kind, so it is a labelled marker with its height span, never a box. Strength per attribute: position drawn; height provisional (code default).
  function equipOps(drawn) {
    return ((drawn && drawn.equip && drawn.equip.placed) || []).map(function (e) {
      var owner = e.rule && e.rule.basis === 'owner', hb = owner ? 'owner-stated' : 'code-default', hh = 0.01;   // the anchor is the owner's mount point: a tick of 1 cm up from it, never a solid
      return { op_type: 'GEOM_INSERT', params: { bbox: [-0.05, 0.05, -0.05, 0.05, 0, hh], anchorOnly: true, lod: '200', placement: { x: +e.x.toFixed(4), y: +e.y.toFixed(4), z: +e.anchor.toFixed(4), rot: 0 }, label: e.ot || e.kind,
        _dw: { disc: 'FP', kind: 'drawn-equipment', itemKind: e.kind, label: e.ot || e.kind, ifcClass: e.cls, predefined: e.pre, objectType: e.ot, sheet: e.sh, item: e.it, block: e.block, provisional: !!e.review, prov: e.review || 'drawn:equipment', hostState: null,
          positionBasis: 'drawn', heightBasis: hb, source: e.source, heightRule: e.ruleId, heightRuleUse: e.use, mountM: e.rule.mount, heightDatum: e.rule.datum || null, meshState: 'noMesh',
          strength: { position: 'drawn', height: owner ? 'owner-stated' : 'provisional' }, floor: e.floorHost, floorBasis: e.floorBasis, floorLabel: e.floorBasis === 'storey-elevation' ? 'floor = storey elevation, no slab under' : null, floorZ: +e.floorZ.toFixed(4), anchorZ: +e.anchor.toFixed(4), storey: e.storey } } };
    });
  }
  // The pure op builder the page commits (modeller.html _commitDrawnMains). A drawn run is an INVISIBLE anchor insert carrying its line: no solid and no ribbon (the page draws it as a line at height), not exported as a duct.
  // Strength per attribute: position drawn; width drawn when the reader found it, else none; height provisional (void-middle) or none.
  function drawnOps(drawn) {
    return equipOps(drawn).concat(((drawn && drawn.known) || []).map(function (p) {
      var L = p.len, yaw = Math.atan2(p.y1 - p.y0, p.x1 - p.x0) * 180 / Math.PI, h = 0.005;
      return { op_type: 'GEOM_INSERT', params: { bbox: [-L / 2, L / 2, -h, h, -h, h], anchorOnly: true, lod: '200', placement: { x: +p.mx.toFixed(4), y: +p.my.toFixed(4), z: +(p.z - h).toFixed(4), rot: +yaw.toFixed(4) },
        line: { from: [+p.x0.toFixed(4), +p.y0.toFixed(4), +p.z.toFixed(4)], to: [+p.x1.toFixed(4), +p.y1.toFixed(4), +p.z.toFixed(4)] },
        _dw: { disc: 'ACMV', kind: 'drawn-main', sheet: p.sh, piece: p.pc, component: p.cmp, system: p.sys, widthMm: p.w == null ? null : p.w, provisional: !!p.review, prov: p.review || 'drawn:route', hostState: null,
          positionBasis: 'drawn', widthBasis: p.w == null ? 'none' : 'drawn', heightBasis: p.heightBasis, strength: { position: 'drawn', width: p.w == null ? 'none' : 'drawn', height: (p.heightBasis === 'void-middle' || p.exposed) ? 'provisional' : 'none' },
          exposed: !!p.exposed, heightLabel: p.heightLabel || null, ceiling: p.ceiling || null, structure: p.structure || null, structureClass: p.structureClass || null } } };
    }));
  }

  // §9 item 7 (owner: "Hide them"): a VIEW-ONLY film filter. Hides the borrowed/provisional walk devices (every walked placement that no drawing states) and leaves what the drawings state: drawn runs, drawn terminals, drawn equipment.
  // Display only: it writes no data and changes no count; `setVis(disc, idx, vis)` is the page's per-placement visibility seam (Bonsai.setPlacementVisible). No UI button in this step.
  function setDrawnOnlyView(on, walks, drawnRecs, setVis) {
    var hidden = 0, shown = 0, flip = 0; on = !!on;
    Object.keys(walks || {}).forEach(function (d) {
      (walks[d] || []).forEach(function (p, i) {
        if (/^drawn:/.test((p && p.prov) || '')) { shown++; return; }
        if (on) hidden++;
        if (setVis && setVis(d, i, !on)) flip++;
      });
    });
    Object.keys(drawnRecs || {}).forEach(function (d) { var r = drawnRecs[d]; if (r) shown += ((r.known && r.known.length) || 0) + ((r.equip && r.equip.placed && r.equip.placed.length) || 0); });
    ROOT.__dwShowDrawnOnly = on;
    console.log(TAG + ' §VIEW-DRAWN-ONLY on=' + on + ' hidden=' + hidden + ' shown=' + shown + ' toggled=' + flip + ' (display only: no data change, no count change)');
    return { on: on, hidden: hidden, shown: shown, toggled: flip };
  }
  function dwWalk(disc, bdb, buildingName, opts) {
    if (disc === 'ELEC') elecCircuits(bdb);
    var w = _dwWalkBase(disc, bdb, buildingName, opts);
    return _drawnIntegrate(disc, bdb, buildingName, opts, w);
  }
  function _dwWalkBase(disc, bdb, buildingName, opts) {
    if (!_ready) { console.warn(TAG + ' not initialised'); return { disc: disc, refused: true, reason: 'engine not initialised', placed: 0 }; }
    // §SCHED-WALK (Step 2 PLACE, opt-in): schedule-driven per-space placement — the transcribed
    // Java semantics over the Step-1 mined rules. Fixture generation ONLY; routing (route/
    // routeChains) still runs below-shape via the same calls. Every non-schedule call path is
    // byte-identical (this returns before any legacy placement code is touched).
    if (opts && opts.schedule) {
      var ps = placeSchedule(disc, bdb, opts);
      // §NOSPACES (item 2): a building the schedule walk cannot serve (no schedule tables in its class
      // DB — Terminal by design, M6 — or no real IfcSpace rows) falls through to the measured-band walk
      // instead of a flat REFUSE. Residential schedule data is NEVER consumed here (placeMeasured reads
      // rule_placement/rule_mesh_binding only); a building with BOTH schedule tables AND real spaces is
      // byte-identical to before (this branch is unreachable there).
      // §SCHED-SOURCE §3.4/§3.5: a source that served nothing is today's measured walk; one that served part keeps the bands for the rest, never twice in a room.
      var srcNone = ps.fromSource && !ps.placements.length, srcPart = ps.fromSource && ps.placements.length > 0 && ps.spacesUsed < ps.spaces;
      // §ROOM-ONLY (prompts/DISC_WALK_SCHEDULE_SOURCE.md §7, owner 2026-12-19 "normal room only MEP walking"): when the source serves at least
      // ROOM_ONLY_SHARE of the building's spaces, the rooms are known: the schedule alone, no measured bands for the rest (they are another
      // building's per-storey density). The unserved spaces are listed, nothing is placed in them. Below the share: rule 5 as before.
      if (srcPart) {
        var roShare = (typeof globalThis !== 'undefined' && typeof globalThis.__dwRoomOnlyShare === 'number') ? globalThis.__dwRoomOnlyShare : ROOM_ONLY_SHARE;   // the witness's RED sets it above 1
        var roKnown = ps.spaces - ((ps.spaceTypes && ps.spaceTypes.none) || 0);   // spaces the walker typed (a room it knows), with or without a row for this discipline
        if (roKnown >= roShare * ps.spaces) {
          console.log(TAG + ' §DW-ROOM-ONLY disc=' + disc + ' known=' + roKnown + ' served=' + ps.spacesUsed + ' spaces=' + ps.spaces + ' share=' + (roKnown / ps.spaces).toFixed(2) +
            ' unserved=' + JSON.stringify((ps.skippedSpaces || []).slice(0, 12)) + ' (no measured bands: the rooms are known)');
          srcPart = false;
        }
      }
      var pm = (ps.noRules || !ps.spaces || srcNone || srcPart) ? placeMeasured(disc, bdb, opts) : null;
      if (srcPart && (pm.noRules || !pm.placements.length)) {
        console.log(TAG + ' §DW-SCHED-MIXED disc=' + disc + ' scheduled=' + ps.placements.length + ' measuredKept=0 measuredDropped=0 (' + (pm.noRules || 'no band placements') + ')');
        pm = null;
      }
      if (pm) {
        var pmDropped = 0;
        if (srcPart) {
          pm.placements = pm.placements.filter(function (p) {
            var inside = ps.served.some(function (sp) { return p.x >= sp.x0 && p.x <= sp.x1 && p.y >= sp.y0 && p.y <= sp.y1 && p.z >= sp.z0 && p.z <= sp.z1; });
            if (inside) pmDropped++; return !inside;
          });
        }
        if (!srcPart && !pm.noRules && !pm.placements.length && pm.verdicts && pm.verdicts.length) {
          // §ROOF-PATTERN: a deliberate verdict (the array is already present / not an array) — report it as the walk's
          // outcome with verdict:true so the Modeller does NOT fall back to the legacy fill (§SCHED-FALLBACK).
          console.log(TAG + ' §WALK-SCHED disc=' + disc + ' bldg=' + buildingName + ' VERDICT ' + pm.verdicts.join('; '));
          return { disc: disc, refused: true, verdict: true, reason: pm.verdicts.join('; '), placed: 0 };
        }
        if (pm.noRules) {
          var why = (ps.noRules || 'no real spaces for schedule walk') + '; measured-band: ' + pm.noRules;
          console.log(TAG + ' §WALK-SCHED disc=' + disc + ' bldg=' + buildingName + ' REFUSE ' + why);
          return { disc: disc, refused: true, reason: why, placed: 0 };
        }
        // same grouped host-bind flow as the legacy walk: measured-band floats snap to real hosts via
        // the projected rule_shim; one with no host is counted, labelled or refused (§WALK-BAND-NOHOST).
        var mPlaced = pm.placements, mBound = 0, mFloat = 0, mRefusedNoHost = _noBandHostAcct();
        if (!(opts.noHostBind || opts.hostBind === false)) {
          var mPass = _bandHostPass(disc, mPlaced, bdb, (opts && opts.shims) || _loadRuleShims(disc), opts && opts.geoDb, null, opts, buildingName);
          mPlaced = mPass.placements; mBound = mPass.bound; mRefusedNoHost = mPass.refusedNoHost; mFloat = mRefusedNoHost.unhosted + mRefusedNoHost.notJudged + (opts.keepUnhosted ? mRefusedNoHost.total : 0);
        } else mFloat = mPlaced.length;
        if (!mPlaced.length && mRefusedNoHost.total && !srcPart) {
          var mWhy = _noHostReason(mRefusedNoHost);
          console.log(TAG + ' §WALK-NOSPACES disc=' + disc + ' bldg=' + buildingName + ' REFUSE ' + mWhy);
          return { disc: disc, refused: true, verdict: true, reason: mWhy, placed: 0, placements: [], refusedNoHost: mRefusedNoHost };
        }
        var mChains = route(disc, bdb), mBr = _bridgeIfEmpty(disc, bdb, buildingName, mPlaced, routeChains(disc, bdb), opts), mSrc = mBr.rc;
        if (!mSrc.segs.length) { var mBt = _bomTree(disc, bdb, mPlaced); if (mBt && mBt.segs.length) { mSrc = { segs: mBt.segs, byRule: mBt.byRule }; mBr = { rc: mSrc, patternInfo: { seed: mBt.seed, riser: null } }; console.log(TAG + ' §WALK-MAINS disc=' + disc + ' bldg=' + buildingName + ' bom-tree=' + mSrc.segs.length); } }   // §D65
        var mRefN = Object.keys(pm.refused).reduce(function (a, k) { return a + pm.refused[k]; }, 0);
        if (srcPart) {
          console.log(TAG + ' §DW-SCHED-MIXED disc=' + disc + ' scheduled=' + ps.placements.length + ' measuredKept=' + mPlaced.length + ' measuredDropped=' + pmDropped);
          mPlaced = ps.placements.concat(mPlaced);
        }
        console.log(TAG + (srcPart ? ' §WALK-SCHED-MIXED' : ' §WALK-NOSPACES') + ' disc=' + disc + ' bldg=' + buildingName + ' placed=' + _countSplit(mPlaced, opts).placed + ' provisional=' + _countSplit(mPlaced, opts).provisional +
          ' zones=' + pm.zones + ' hostBound=' + mBound + ' floats=' + mFloat + ' lod400Refused=' + mRefN +
          (Object.keys(pm.refused).length ? ' [' + Object.keys(pm.refused).map(function (k) { return k + '×' + pm.refused[k]; }).join(' ') + ']' : ''));
        var mSplit = _countSplit(mPlaced, opts);
        return { disc: disc, refused: false, mode: srcPart ? 'schedule+measured' : 'measured-band', placed: mSplit.placed, provisional: mSplit.provisional, placements: mPlaced, refusedNoHost: mRefusedNoHost,
          schedule: srcPart ? { spaces: ps.spaces, spacesUsed: ps.spacesUsed, skippedSpaces: ps.skippedSpaces, lod400Refused: ps.refused } : undefined,
          measured: { zones: pm.zones, hostBound: mBound, floats: mFloat, lod400Refused: pm.refused },
          chains: mChains, chainSegs: mSrc.segs, chainByRule: mSrc.byRule, storeys: 0, patternBridge: mBr.patternInfo, mains: mBr.mains };
      }
      _bandHostPass(disc, [], bdb, [], null, null, opts, buildingName);   // a schedule walk has no band devices: says so (input=0 VACUOUS)
      var schains = route(disc, bdb), sBr = _bridgeIfEmpty(disc, bdb, buildingName, ps.placements, routeChains(disc, bdb), opts), src2 = sBr.rc;
      var refusedN = Object.keys(ps.refused).reduce(function (a, k) { return a + ps.refused[k]; }, 0);
      console.log(TAG + ' §WALK-SCHED disc=' + disc + ' bldg=' + buildingName + ' placed=' + ps.placements.length +
        ' spaces=' + ps.spacesUsed + '/' + ps.spaces + ' lod400Refused=' + refusedN +
        (Object.keys(ps.refused).length ? ' [' + Object.keys(ps.refused).map(function (k) { return k + '×' + ps.refused[k]; }).join(' ') + ']' : '') +
        ' skippedSpaces=' + ps.skippedSpaces.length);
      return { disc: disc, refused: false, placed: ps.placements.length, provisional: 0, placements: ps.placements, refusedNoHost: _noBandHostAcct(),
        schedule: { spaces: ps.spaces, spacesUsed: ps.spacesUsed, skippedSpaces: ps.skippedSpaces, lod400Refused: ps.refused },
        chains: schains, chainSegs: src2.segs, chainByRule: src2.byRule, storeys: 0, patternBridge: sBr.patternInfo, mains: sBr.mains };
    }
    var reps = repRules(disc);
    // §SPACE-SCOPED piece 2: opts.spaceGuid narrows the walk to ONE real IfcSpace's own boundary instead
    // of the whole building's storeys — same place()/occupancy() pipeline, just a 1-element "storeys" list
    // shaped by spaceAsStorey(). Honest REFUSE (not a crash, not a silent whole-building fallback) if the
    // guid doesn't resolve to a real space with a measured bbox.
    var sub;
    if (opts && opts.spaceGuid) {
      var spaceSt = spaceAsStorey(bdb, opts.spaceGuid);
      if (!spaceSt) {
        console.log(TAG + ' §WALK disc=' + disc + ' bldg=' + buildingName + ' REFUSE space-not-found guid=' + opts.spaceGuid);
        return { disc: disc, refused: true, reason: 'spaceGuid does not resolve to a real IfcSpace bbox', placed: 0 };
      }
      sub = [spaceSt];
      console.log(TAG + ' §WALK-SPACE disc=' + disc + ' bldg=' + buildingName + ' space=' + opts.spaceGuid +
        ' storey=' + spaceSt.name + ' bbox=' + (spaceSt.x1 - spaceSt.x0).toFixed(2) + 'x' + (spaceSt.y1 - spaceSt.y0).toFixed(2));
    } else {
      sub = substrate(bdb);
    }
    if (!reps.length && !_rows(_dbFor(disc), "SELECT 1 FROM rule_routing WHERE disc='" + _esc(disc) + "' LIMIT 1").length) {
      console.log(TAG + ' §WALK disc=' + disc + ' bldg=' + buildingName + ' REFUSE no-measured-rule');
      return { disc: disc, refused: true, reason: 'no measured rule for ' + disc, placed: 0 };
    }
    if (!sub.length) {
      console.log(TAG + ' §WALK disc=' + disc + ' bldg=' + buildingName + ' REFUSE no-substrate');
      return { disc: disc, refused: true, reason: 'no habitable storeys', placed: 0 };
    }
    var geoDb = opts && opts.geoDb;                                              // §GEO-SPLIT (Terminal_geo.db)
    var placements = place(disc, sub, bdb, geoDb);
    // ── HOST-BIND from the PROJECTION: bind density placements to a real host; one with no host is counted: a ceiling row places it labelled, any other row refuses it (§WALK-BAND-NOHOST). Source = caller opts.shims (override) ELSE the projected `rule_shim` table (the
    // first-class §SHIM flow — same as routing/placement). §SHIM-SELECT made this DEFAULT-ON (2026-06-30): the
    // per-fixture-ifc_class selection key removed the mis-bind risk (ELEC ceiling-lights → IfcCovering, wall-outlets
    // → IfcWall) so the live walk now anti-floats by default. CORRECTNESS-SAFE: a fixture binds only to its MEASURED
    // host when one exists, else it is labelled or refused (§WALK-BAND-NOHOST) — never fabricated, every device accounted for.
    // ESCAPE HATCHES: opts.noHostBind=true (or opts.hostBind===false) restores the raw floating generation walk
    // (used by the GENERATION-layer count checks in witness_disc_walk_generalize.js). opts.shims forces the caller
    // override. A discipline with NO matching shim row: not judged. The floating set is GROUPED BY
    // ifc_class and each group binds with its OWN shim; a class with no per-fixture row falls back to the disc-level
    // shim. Caller-passed raw rows (no fixture_ifc_class) → disc-level fallback.
    var hbInfo = null;
    var shimSrc = (opts && opts.shims) || _loadRuleShims(disc);
    var doBind = (opts && opts.shims) ? true : !(opts && (opts.noHostBind || opts.hostBind === false));
    // Only FLOATING density placements (prov 'placed:*') are anti-float candidates. Placements already tacked to a
    // real host by the ref_kind='host' path (prov 'shim:host-*') are LEFT UNTOUCHED — re-binding them would move a
    // correctly-hosted fixture. So host-bind rescues only what actually floats; already-hosted walks are invariant.
    var refusedNoHost = _noBandHostAcct(), nFloating = placements.filter(function (p) { return /^placed:/.test(p.prov || ''); }).length;
    if (doBind && nFloating) {
      var stZ = {}; sub.forEach(function (st) { stZ[st.name] = st.z; });
      placements.forEach(function (p) { if (/^placed:/.test(p.prov || '') && p.storeyZ == null) p.storeyZ = stZ[p.storey]; });
      var pass = _bandHostPass(disc, placements, bdb, shimSrc, geoDb, (opts && opts.spaceGuid) ? sub[0] : null, opts, buildingName);
      placements = pass.placements; refusedNoHost = pass.refusedNoHost;
      if (pass.byClassInfo.length) {
        function _agg(o) { var k = Object.keys(o); return k.length === 1 ? k[0] : (k.length ? 'MIXED' : null); }
        hbInfo = { bound: pass.bound, refused: refusedNoHost.refused, unhosted: refusedNoHost.unhosted, notJudged: refusedNoHost.notJudged, floating: nFloating, host: _agg(pass.hostsSeen), mount: _agg(pass.mountsSeen), percept: _agg(pass.perceptsSeen), byClass: pass.byClassInfo };
      }
      if (!placements.length) {
        var lWhy = _noHostReason(refusedNoHost);
        console.log(TAG + ' §WALK disc=' + disc + ' bldg=' + buildingName + ' REFUSE ' + lWhy);
        return { disc: disc, refused: true, reason: lWhy, placed: 0, placements: [], refusedNoHost: refusedNoHost };
      }
    }
    var chains = route(disc, bdb);
    var rc = routeChains(disc, bdb);                         // LIVE nn-chain geometry (real on MEP-rich bldgs, 0 on residents)
    // §CAMPAIGN M1 bridge: routeChains legitimately returns 0 on an ARC-only building (no real MEP elements
    // exist to nn-pair — that is the whole reason the discipline needs GENERATING). When it does, try the
    // ARC-derived-anchors → routewalker.js pattern-topology bridge (routePattern, PLB-only per its own measured
    // ad_mep_pattern coverage) before falling back to an honest 0. opts.noPattern=true restores the old
    // byte-identical behaviour (used by generalization/regression checks that want routeChains in isolation).
    var br = _bridgeIfEmpty(disc, bdb, buildingName, placements, rc, opts), patternInfo = br.patternInfo;
    rc = br.rc;
    console.log(TAG + ' §WALK disc=' + disc + ' bldg=' + buildingName + ' placed=' + _countSplit(placements, opts).placed + ' provisional=' + _countSplit(placements, opts).provisional +
      ' chains=' + chains.length + ' chainSegs=' + rc.segs.length + ' storeys=' + sub.length +
      (rc.byRule.length ? ' [' + rc.byRule.map(function (b) { return b.from.replace('Ifc', '') + '→' + b.to.replace('Ifc', '') + ':' + (b.skipped || (b.segs + '/' + (b.segs + b.noNbr))); }).join(' ') + ']' : ''));
    var lSplit = _countSplit(placements, opts);
    return { disc: disc, refused: false, placed: lSplit.placed, provisional: lSplit.provisional, placements: placements, hostBind: hbInfo, refusedNoHost: refusedNoHost,
      chains: chains, chainSegs: rc.segs, chainByRule: rc.byRule, storeys: sub.length, patternBridge: patternInfo, mains: br.mains };
  }

  // ── SEED PICKER (human-in-the-loop service entry; W-SEED-TRUNK / W-SEED-DEFAULT) ──────────────────
  // When the user walks a GENERATED discipline (Outliner.DISC.MEP) the modeller checks for an assigned SEED (the
  // service entry the trunk radiates from). If none, it shows this DEFAULT in a popup → the user OKs or picks another.
  // NON-INVENT: the default is a REAL element (IfcDoor, +IfcStair for vertical) picked DETERMINISTICALLY — the most
  // EXTERNAL entry (nearest the footprint boundary) on the LOWEST storey = the service-entry proxy. It is a HEURISTIC
  // the human confirms; we never claim it is correct, which is exactly why the popup exists. opts.seed (a guid) →
  // the user's explicit choice WINS (returned verbatim). No entry element → honest REFUSE (no fabricated seed).
  function defaultSeed(bdb, opts) {
    opts = opts || {};
    var classes = opts.classes || (opts.vertical ? ['IfcDoor', 'IfcStair'] : ['IfcDoor']);
    var like = classes.map(function (c) { return "m.ifc_class LIKE '%" + _esc(c) + "%'"; }).join(' OR ');
    var cand = _rows(bdb, "SELECT m.guid g, m.ifc_class c, m.storey st, t.center_x x, t.center_y y, t.center_z z " +
      "FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid WHERE " + like);
    if (opts.seed) {                                          // user's explicit choice wins — resolve to the real element
      var s = cand.filter(function (e) { return e.g === opts.seed; })[0] ||
        _rows(bdb, "SELECT m.guid g, m.ifc_class c, m.storey st, t.center_x x, t.center_y y, t.center_z z " +
          "FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid WHERE m.guid='" + _esc(opts.seed) + "'")[0];
      if (!s) return { refused: true, reason: 'assigned seed guid not found: ' + opts.seed };
      return { guid: s.g, ifc_class: s.c, storey: s.st, x: s.x, y: s.y, z: s.z, source: 'user-assigned',
        reason: 'user-assigned seed', candidates: cand.map(_seedLabel) };
    }
    if (!cand.length) return { refused: true, reason: 'no entry element (' + classes.join('/') + ') in model — ask the user to assign a seed' };
    // footprint bbox from ALL elements → externality = min distance to a footprint edge (small = near the perimeter)
    var bb = _rows(bdb, "SELECT MIN(center_x) x0, MAX(center_x) x1, MIN(center_y) y0, MAX(center_y) y1 FROM element_transforms")[0];
    cand.forEach(function (e) { e.ext = Math.min(e.x - bb.x0, bb.x1 - e.x, e.y - bb.y0, bb.y1 - e.y); });
    // deterministic: most external (smallest ext) → lowest storey (smallest z) → smallest guid
    cand.sort(function (a, b) { return (a.ext - b.ext) || (a.z - b.z) || (a.g < b.g ? -1 : a.g > b.g ? 1 : 0); });
    var d = cand[0];
    return { guid: d.g, ifc_class: d.c, storey: d.st, x: d.x, y: d.y, z: d.z, externality: +d.ext.toFixed(4),
      source: 'default-heuristic', reason: 'most external ' + d.c + ' on storey ' + d.st + ' (service-entry proxy; ' +
      d.ext.toFixed(2) + 'm from footprint edge) — confirm or choose another', candidates: cand.map(_seedLabel) };
  }
  function _seedLabel(e) { return { guid: e.g, ifc_class: e.c, storey: e.st, x: e.x, y: e.y, z: e.z }; }

  // The walkable disciplines the measured rules cover — drives the Outliner "Walk" roster so a
  // discipline ABSENT from the open building (e.g. FP on a house) is still walkable. Derived, not whitelisted.
  function disciplines() {
    if (!_ready) return [];
    // Only WALKABLE disciplines — those with a placement or routing rule. (rule_place_order alone, e.g. the
    // generic 'MEP' band, is not walkable: it would always refuse, so it stays off the roster.)
    var r = _db.exec("SELECT disc FROM rule_placement UNION SELECT disc FROM rule_routing");
    var ds = r.length ? r[0].values.map(function (v) { return v[0]; }) : [];
    // §BORROW: borrowed disciplines (e.g. FP from terminal_rules) are walkable too → add to the roster.
    Object.keys(_borrow).forEach(function (d) { if (ds.indexOf(d) < 0) ds.push(d); });
    return ds.filter(function (d) { return d && d !== 'ARC'; });
  }

  var API = { __test: { placeMeasured: placeMeasured, bandHostPass: _bandHostPass }, applyRulesPatch: applyRulesPatch, rulesDb: function () { return _db; }, mixAllocate: _mixAllocate, elecCircuits: elecCircuits, setNativeMaps: setNativeMaps, userRulesKey: userRulesKey, userRules: userRules, applyCells: applyCells, applyUserRules: applyUserRules, fileHasRules: fileHasRules, sideDbs: function () { return { schedule: _schedSource, borrow: Object.assign({}, _borrow) }; }, reloadRules: reloadRules, setDrawnOnlyView: setDrawnOnlyView, drawnOps: drawnOps, rulesMeta: function () { return _rulesMeta; }, hasRules: function (disc) { try { var r = _db && _db.exec("SELECT COUNT(*) FROM rule_placement WHERE disc='" + String(disc).replace(/'/g, "''") + "'"); return !!(r && r.length && r[0].values[0][0] > 0); } catch (e) { return false; } }, dwInit: dwInit, dwRulesKey: dwRulesKey, dwOpen: dwOpen, dwBorrow: dwBorrow, dwBorrowFile: dwBorrowFile, dwWalk: dwWalk, assemble: assemble, connectorFor: connectorFor, connectorEnrich: connectorEnrich, substrate: substrate, place: place, hostBind: hostBind, dwTraceZ: dwTraceZ,
    route: route, routeChains: routeChains, routePattern: routePattern,
    // §MEP-ROUTE-DISC: the disciplines the pattern bridge covers (modeller.html gates its mep_rw.db load on this)
    patternDiscs: function () { return Object.keys(_RW_PATTERN_DISC); },
    // §MEP-REROUTE: the walk's own bridge, callable on op-log placements (modeller.html _reRouteMovedWalks)
    bridgeRoute: function (disc, bdb, buildingName, placements) { var b = _bridgeIfEmpty(disc, bdb, buildingName, placements, { segs: [], byRule: [] }, {});
      if (!b.rc.segs.length) { var bt = _bomTree(disc, bdb, (placements || []).map(function (p) { return Object.assign({}, p); }));   // §D76 the walk's own fallback (as _bomTree in the measured-band walk): a disc whose rules carry a bom-tree row
        if (bt && bt.segs.length) return { segs: bt.segs, patternBridge: { seed: bt.seed, riser: null }, mode: 'bom-tree' }; }
      return { segs: b.rc.segs, patternBridge: b.patternInfo }; },
    gate: gate, storeyFloors: storeyFloors, repRules: repRules, order: order, clearance: clearance,
    hostWalls: hostWalls, countPer: countPer, occupancy: occupancy, defaultSeed: defaultSeed, spaceAsStorey: spaceAsStorey,
    spacesOf: spacesOf, placeSchedule: placeSchedule, dwSetRoomTypeConfig: dwSetRoomTypeConfig,
    _spaceTypeFor: _spaceTypeFor, ROOM_TYPE_MEASURED_DISCS: ROOM_TYPE_MEASURED_DISCS,
    dwScheduleSource: dwScheduleSource, dwScheduleSourceFile: dwScheduleSourceFile,
    _setSpaceTypeWordOff: function (v) { _spaceTypeWordOff = !!v; }, _setSpaceTypePluralOff: function (v) { _spaceTypePluralOff = !!v; }, _spaceTypeLastHow: function () { return _spaceTypeHow; },
    _shimForDisc: _shimForDisc, _shimForFixture: _shimForFixture, _loadRuleShims: _loadRuleShims,
    _trueMidpoint: _trueMidpoint,
    realBox: realBox,
    bendFinder: bendFinder, fittingOrientation: fittingOrientation, bendFittings: bendFittings,
    lookupRealFitting: lookupRealFitting, MEP_REAL_FITTINGS: MEP_REAL_FITTINGS,
    disciplines: disciplines, loadedFile: loadedFile, _ready: function () { return _ready; },
    rulesDb: function () { return _db; } };   // §D66 the rules db (it can carry the meshes of its library parts: component_geometries)
  ROOT.DiscWalker = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  console.log(TAG + ' module loaded');
})();
