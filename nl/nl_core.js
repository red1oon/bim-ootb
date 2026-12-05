// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — nl_core.js: the NL tab's core (prompts/NLP_GUIDED_CATEGORIES.md §G16 (2) "the NL tab"). READ nl/tests/witness_nl_tab.log (W-NL-TAB) after every change.
//   Scope: ONE state for the two views (Talk + Map): the building, the conversation, the follow-up carry, the trail, list 2 / list 1, the bands, model health.
//   The data comes through the app port (BroadcastChannel('bim-nl'), the FIXED G16 message set) or, with no app, from a file the USER gives — never a built-in building.
// PURE: no DOM, no fetch, no sql.js. Dependencies are injected: D = BimDecoder (viewer/decoder.js), MV = BimMeshVolume, HG = HelpGrammar, HGuid = HelpGuid,
//   PT = ProvTotals (optional), channel = a BroadcastChannel-shaped object, storage = a localStorage-shaped object. UMD: browser global NLCore + require().
// G17 (5) THE ERP (prompts/NLP_GUIDED_CATEGORIES.md): an app that says app:'erp' is a second KIND of tree over the SAME mechanisms — `S.kind`. Only the tree builder differs (loadErp: the app's `menu` reply + dictionary rows via `query`, built by nl_erp.js);
//   keys, list 2, unfold, layout, offshoots, thickness and glow read the tree, not the app. Optional dependency: ERP = NLErp (nl/nl_erp.js).
// G17 (B) PANEL CONTROLS (prompts/NLP_GUIDED_CATEGORIES.md; witness nl/tests/witness_controls.js): the viewer's declared controls (`controls` → `controls-result`) become TWIGS under their feature's action node, key ctl:<feature>:<id>,
//   list-2 term "<label> · <feature>" (group Controls). `setControl` posts `set`; the viewer answers `controls-state` (also on every canvas-side change), which updates the twig. Non-blocking: the tree never waits for the controls.
// THE EXEC DESIGN (decoder.js's exec is synchronous; the port is a round trip): settle(fn) runs fn with a RECORDING exec that answers from a per-building cache
//   keyed by sql + JSON(params) and records each miss (returning [] for it); the misses go out as `query` messages in parallel, the results are cached, and fn runs
//   again — until a pass has no miss. The last pass is the decoder's own synchronous code over exactly the rows the app returned. A `result` with `error` is cached
//   as an error and THROWN by the exec, so an answer that needs it becomes a refusal, never an answer.
(function (root) {
  'use strict';
  var CLOSE_MS = 20000;   // G18 (7): the two 'shutdown's must be this close
  var HELLO_MS = 1500, QUERY_MS = 20000, MAX_ROUNDS = 6, HL_CAP = 2000, TOP = 8, CTL_MS = 8000;
  var KEY_DBURL = 'bim_nl_dburl_v1', USE_KEY = 'bim_nlp_use_v1', DUR_KEY = 'bim_nl_dur_v1', DUR_KEEP = 5;
  var ESC = ['start over', 'what can I say', 'help me', 'type it', 'Menu', 'reset', 'shutdown', 'close all'];   // G18 (7) (owner 2026-12-05): Menu · reset (= start over) · shutdown / close all said twice   // 'help me' (owner 2026-12-05): the linked app opens its own help
  var CONSEQ = ['safe', 'changes', 'final'];   // G17 (1b-d): look only · changes things (undoable) · final (posts / cannot be plainly undone)
  function lenClass(sec) { return sec == null ? null : sec < 1 ? 'instant' : sec < 60 ? 'seconds' : 'minute'; }
  function keyOf(sql, params) { return sql + '\u0000' + JSON.stringify(params || []); }   // §G16(2): the cache key is the SQL AND its parameters
  function plural(c) { var w = String(c).replace(/^Ifc/, '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase(); return /s$/.test(w) ? w : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's'; }
  // G17 (1): a node's identity = the element SET the decoder selects, never its words; the verb is not in the key. The set = the plan's carry
  //   (nouns · storey · discipline · material/name) when it has one, else its WHERE + parameters. No WHERE = 'all:<GROUP BY column>' (a branch's building-wide question). A plan whose SELECT carries parameters, or a UNION (compare), keeps an opaque key.
  function setKey(d) {
    if (!d || d.refuse || d.kind === 'none') return null;
    var c = d.carry;   // the decoder's own description of the set (class words · storey · discipline · material / name filter): the identity when present
    if (c && (c.nouns || c.storey || c.disc || c.mat)) {
      var pk = function (x) { return !x ? null : x.sql != null ? [x.sql, x.params || [], !!x.negate] : (x.code || x); };
      return 'set:' + JSON.stringify([pk(c.nouns), pk(c.storey), pk(c.disc), pk(c.mat)]);
    }
    var src = d.countSql ? [d.countSql, d.countParams] : d.guidSql ? [d.guidSql, d.guidParams] : [d.sql, d.params];
    var sql = String(src[0] || ''), ps = src[1] || [];
    if (!sql) return null;
    if (/\bUNION\b/i.test(sql)) return 'q:' + keyOf(sql, ps);
    var m = /\bWHERE\b([\s\S]*?)(?=\bGROUP BY\b|\bORDER BY\b|\bLIMIT\b|$)/i.exec(sql);
    if ((m ? sql.slice(0, m.index) : sql).indexOf('?') >= 0) return 'q:' + keyOf(sql, ps);
    if (!m) { var g = /\bGROUP BY\s+([a-z_]+)/i.exec(sql); return 'all:' + (g ? g[1].toLowerCase() : ''); }
    var w = m[1].replace(/\s+/g, ' ').trim(), n = (w.match(/\?/g) || []).length;
    return 'set:' + w + '\u0000' + JSON.stringify(ps.slice(0, n));
  }
  function human(c) { return String(c).replace(/^Ifc/, '').replace(/([a-z])([A-Z])/g, '$1 $2'); }
  function fmtN(n) { return Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 }); }
  function near1(a, b) {
    if (a === b) return true; if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 4) return false;
    var i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
    if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i);
  }
  var NUM = { one: '1', two: '2', three: '3', tree: '3', four: '4', for: '4', five: '5', to: '2', too: '2' };
  function words(s) { return String(s).toLowerCase().replace(/[?.!,;:'"()]/g, ' ').trim().split(/\s+/).filter(Boolean).map(function (w) { return NUM[w] || w; }); }
  function parseTrail(hash) { var m = /#trail=([^&]*)/.exec(String(hash || '')); try { var v = m ? JSON.parse(decodeURIComponent(m[1])) : []; return Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string'; }) : []; } catch (e) { return []; } }
  function trailHash(keys) { return 'trail=' + encodeURIComponent(JSON.stringify(keys)); }

  function create(o) {
    o = o || {};
    var D = o.D, MV = o.MV || null, HG = o.HG || null, HGuid = o.HGuid || null, PT = o.PT || null, ERP = o.ERP || null, ch = o.channel || null;
    var sentN = 0;   // G18 (6): port queries sent (the tree build's cost)
    var store = o.storage || null, log = o.log || function () {}, now = o.now || function () { return Date.now(); }, wall = o.wall || function () { return Date.now(); };
    var helloMs = o.helloMs != null ? o.helloMs : HELLO_MS, queryMs = o.queryMs != null ? o.queryMs : QUERY_MS;
    var S = { status: 'idle', source: null, app: null, building: null, dbUrl: null, elements: null, base: null, countExpr: 'COUNT(*)', N: 0,
      none: [], last: null, turn: 1, log: [], trail: [], gen: 0, offer: null, legacy: {}, kind: 'bim', stamp: null, bandMax: null, erpBy: null, erpOffBy: null, ctl: null, ctlBy: null };
    var cache = new Map(), bandCache = new Map(), pending = new Map(), subs = [];
    var idp = 'nl' + Math.random().toString(36).slice(2, 8) + '-', qn = 0, localExec = null, helloTimer = null, startRes = null;
    var FEAT = [], FEAT_BY = new Map(), keyMemo = new Map(), FEAT_ALIAS = [];
    var noun = (D && D.noun) || plural;   // G17 (1): the decoder's class wording is the ONE wording (suggest's own)
    function emit(ev) { subs.forEach(function (f) { try { f(ev); } catch (e) { log('§NL_TAB listener_err ' + e.message); } }); }
    function post(m) { if (!ch) return false; m.from = 'nl'; if (m.type !== 'hello' && S.app && S.source === 'port' && !m.to) m.to = S.app; ch.postMessage(m); return true; }   // addressed to the linked app, so a second open app never answers
    function sget(k) { try { return store ? store.getItem(k) : null; } catch (e) { return null; } }
    function sset(k, v) { try { if (store) store.setItem(k, v); } catch (e) { /* private mode: nothing kept */ } }
    function useRead() { try { return JSON.parse(sget(USE_KEY) || '{}') || {}; } catch (e) { return {}; } }
    function useBump(q) { var u = useRead(); u[q] = (u[q] || 0) + 1; sset(USE_KEY, JSON.stringify(u)); }
    var baseFeat = o.features || [];   // the host app's own feature list (the viewer's); an ERP replaces FEAT with its menu actions, a building change puts this back
    function setFeatures(list, own) { if (!own) baseFeat = list || []; if (!own && S.kind === 'erp') return; FEAT = (list || []).filter(function (f) { return f && f.name; }); FEAT_BY = new Map(FEAT.map(function (f) { return [f.name.toLowerCase(), f]; }));
      // owner 2026-12-05 (the film begins with the user saying "Menu", "Find"): each part of a slashed feature name ("Find / Navigate") is a term of its own when no other name or part uses it
      FEAT_ALIAS = []; var partN = {}; FEAT.forEach(function (f) { if (/\s\/\s/.test(f.name)) f.name.split(/\s*\/\s*/).forEach(function (p) { var l = p.toLowerCase(); partN[l] = (partN[l] || 0) + 1; }); });
      FEAT.forEach(function (f) { if (!/\s\/\s/.test(f.name)) return; f.name.split(/\s*\/\s*/).forEach(function (p) { var l = p.toLowerCase(); if (p && partN[l] === 1 && !FEAT_BY.has(l) && ESC.every(function (e) { return e.toLowerCase() !== l; })) { FEAT_BY.set(l, f); FEAT_ALIAS.push(p); } }); });
      var gap = FEAT.filter(function (f) { return CONSEQ.indexOf(f.consequence) < 0; }).length;   // G17 (1b-d): a class only when DECLARED on the feature record
      if (FEAT.length) log('§NL_TAB consequence_gap n=' + gap + ' of ' + FEAT.length); }
    function featOf(name) { var l = String(name).toLowerCase(); return FEAT_BY.get(l) || (S.erpOffBy && S.erpOffBy.get(l)) || null; }   // a menu action, or (ERP) a process bound to a window's button
    function consequenceOf(name) { var f = featOf(name); return f && CONSEQ.indexOf(f.consequence) >= 0 ? f.consequence : null; }
    // G17 (1b-e): how long a feature takes = measured on THIS device (run → the app's asked reply), median of the last DUR_KEEP runs; never a default
    var durPending = {}, footTip = {}, FOOT = {};   // G17 (1d): FOOT[name] = { guids, dataOps, viewOps } of the last measured run (this session); counts kept per device
    var FOOT_KEY = 'bim_nl_foot_v1', VIEW_OP = /^(VIEW_|ELEMENT_PICK$)/;
    function fresh(sql, params) { return (S.source === 'local' ? localQuery : portQuery)(sql, params); }   // NOT cached: the op log changes between reads
    function guidsOf(txt) { if (!txt) return []; try { var v = JSON.parse(txt); return Array.isArray(v) ? v.map(String) : [String(v)]; } catch (e) { return String(txt).split(/[\s,;]+/).filter(Boolean); } }
    function footRead() { try { return JSON.parse(sget(FOOT_KEY) || '{}') || {}; } catch (e) { return {}; } }
    var footTipLast = {};   // the stamp of each action's last click: an ERP process confirms in its own dialog AFTER the click, so its footprint is read again when it is pointed at
    // G17 (5): an ERP op's records = parameters.table (+ id). parameters is the JSON of the op object (crud_core.js buildOp / kernelParamsFor): { table, id, … }; a row that is not JSON or names no table touches nothing.
    function recsOf(txt) { try { var v = JSON.parse(txt); return v && typeof v.table === 'string' && v.table ? { table: v.table.toLowerCase(), id: v.id == null ? null : String(v.id) } : null; } catch (e) { return null; } }
    function footCaptureErp(name, again) {
      var t0 = footTip[name]; delete footTip[name]; if (t0 != null) footTipLast[name] = t0; else if (again) t0 = footTipLast[name]; if (t0 == null) return Promise.resolve(null);
      return fresh('SELECT op_type, parameters FROM kernel_ops WHERE timestamp >= ? AND undone = 0 ORDER BY id', [t0]).then(function (m) {
        if (m && m.error && /no such table/i.test(String(m.error))) m = { rows: [] };   // the op log is not hydrated yet: nothing written
        if (!m || m.error) { log('§NL_TAB footprint ' + JSON.stringify(name) + ' read_error ' + (m && m.error)); return null; }
        var recs = {}, flat = new Set(), dataOps = 0, viewOps = 0;
        (m.rows || []).forEach(function (r) { if (VIEW_OP.test(String(r[0]))) { viewOps++; return; } dataOps++; var x = recsOf(r[1]); if (!x) return; (recs[x.table] = recs[x.table] || new Set()).add(x.id == null ? '*' : x.id); flat.add(x.table + ':' + (x.id == null ? '*' : x.id)); });
        var f = { guids: Array.from(flat), recs: recs, dataOps: dataOps, viewOps: viewOps }; FOOT[name] = f;
        var all = footRead(); all[name] = { n: f.guids.length, dataOps: dataOps, at: now() }; sset(FOOT_KEY, JSON.stringify(all));
        log('§NL_TAB footprint ' + JSON.stringify(name) + ' records=' + f.guids.length + ' tables=' + Object.keys(recs).length + ' data_ops=' + dataOps + ' view_ops=' + viewOps); emit({ type: 'footprint', name: name }); return f;
      });
    }
    function footCapture(name) {
      if (S.kind === 'erp') return footCaptureErp(name);
      var t0 = footTip[name]; delete footTip[name]; if (t0 == null) return Promise.resolve(null);
      return fresh('SELECT op_type, input_guids FROM kernel_ops WHERE timestamp >= ? AND undone = 0 ORDER BY id', [t0]).then(function (m) {
        if (m && m.error && /no such table/i.test(String(m.error))) m = { rows: [] };   // still no op log: the run wrote nothing
        if (!m || m.error) { log('§NL_TAB footprint ' + JSON.stringify(name) + ' read_error ' + (m && m.error)); return null; }
        var g = new Set(), dataOps = 0, viewOps = 0;
        (m.rows || []).forEach(function (r) { if (VIEW_OP.test(String(r[0]))) { viewOps++; return; } dataOps++; guidsOf(r[1]).forEach(function (x) { g.add(x); }); });
        var f = { guids: Array.from(g), dataOps: dataOps, viewOps: viewOps }; FOOT[name] = f;
        var all = footRead(); all[name] = { n: f.guids.length, dataOps: dataOps, at: now() }; sset(FOOT_KEY, JSON.stringify(all));
        log('§NL_TAB footprint ' + JSON.stringify(name) + ' elements=' + f.guids.length + ' data_ops=' + dataOps + ' view_ops=' + viewOps); emit({ type: 'footprint', name: name }); return f;
      });
    }
    function footprintOf(name) { return FOOT[name] || null; }
    function durRead() { try { return JSON.parse(sget(DUR_KEY) || '{}') || {}; } catch (e) { return {}; } }
    function durAdd(name, sec) { var d = durRead(), a = (d[name] || []).concat([Math.round(sec * 1000) / 1000]).slice(-DUR_KEEP); d[name] = a; sset(DUR_KEY, JSON.stringify(d)); }
    function durOf(name) { var a = (durRead()[name] || []).slice().sort(function (x, y) { return x - y; }); if (!a.length) return null; var m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }
    setFeatures(o.features);

    // ── the two sources: the app port (query/result) or a local DB the user gave ──
    function portQuery(sql, params) {
      return new Promise(function (res, rej) {
        var id = idp + (++qn);
        var t = setTimeout(function () { pending.delete(id); rej(new Error('no answer from the ' + (S.app || 'app') + ' in ' + Math.round(queryMs / 1000) + ' s')); }, queryMs);
        pending.set(id, { res: res, t: t });
        sentN++; post({ type: 'query', id: id, sql: sql, params: params || [] });   // G18 (6): counted for §NL_TAB tree queries=
      });
    }
    function portMenu() {   // G17 (5): the ERP's CURRENT ROLE's scoped menu tree, exactly as its page built it
      return new Promise(function (res, rej) {
        var id = idp + 'm' + (++qn);
        var t = setTimeout(function () { pending.delete(id); rej(new Error('no menu from the ' + (S.app || 'app') + ' in ' + Math.round(queryMs / 1000) + ' s')); }, queryMs);
        pending.set(id, { res: res, t: t });
        post({ type: 'menu', id: id });
      });
    }
    function portControls() {   // G17 (B): the viewer's declared panel controls; an app that does not answer (an older viewer, the ERP) = no controls, never an error
      return new Promise(function (res) {
        var id = idp + 'c' + (++qn), t = setTimeout(function () { pending.delete(id); res(null); }, o.ctlMs != null ? o.ctlMs : CTL_MS);
        pending.set(id, { res: res, t: t });
        post({ type: 'controls', id: id });
      });
    }
    function localQuery(sql, params) {
      try { var r = localExec(sql, params || []), x = r && r[0]; return Promise.resolve({ columns: x ? x.columns : [], rows: x ? x.values : [] }); }
      catch (e) { return Promise.resolve({ error: e.message }); }
    }
    function fetchInto(k, sql, params) {
      var g = S.gen;
      return (S.source === 'local' ? localQuery : portQuery)(sql, params).then(function (m) {
        if (g !== S.gen) return;
        if (m.error != null) { cache.set(k, { error: String(m.error) }); return; }
        var rows = Array.isArray(m.rows) ? m.rows : [];
        cache.set(k, { res: rows.length ? [{ columns: m.columns || [], values: rows }] : [], capped: !!m.capped, total: m.total });   // sql.js gives [] for no rows
      });
    }
    function stale() { var e = new Error('the building changed'); e.stale = true; return e; }
    async function settle(fn) {
      var g = S.gen;
      for (var round = 0; round < MAX_ROUNDS; round++) {
        var miss = new Map(), cap = false;
        var exec = function (sql, params) {
          var k = keyOf(sql, params), c = cache.get(k);
          if (c) { if (c.error != null) { var e = new Error(c.error); e.port = true; throw e; } if (c.capped) cap = true; return c.res; }
          if (!miss.has(k)) miss.set(k, { sql: sql, params: params || [] });
          return [];
        };
        var out, err = null;
        try { out = fn(exec); } catch (e) { err = e; }
        if (!miss.size) { if (err) throw err; return { v: out, capped: cap, rounds: round + 1 }; }
        var jobs = []; miss.forEach(function (x, k) { jobs.push(fetchInto(k, x.sql, x.params)); });
        await Promise.all(jobs);
        if (g !== S.gen) throw stale();
      }
      throw new Error('the question needed more than ' + MAX_ROUNDS + ' rounds of queries');
    }

    // ── the building: context, count expression, the "none here" words — rebuilt on every change ──
    function note(text) { var t = { kind: 'note', text: text }; S.log.push(t); emit({ type: 'turn', turn: t }); return t; }
    async function loadBuilding(info, how) {
      if (info.app === 'erp' && ERP) return loadErp(info, how);
      S.kind = 'bim'; S.stamp = null; S.bandMax = null; S.erpBy = null; S.erpOffBy = null; setFeatures(baseFeat, true);
      var g = ++S.gen, prev = S.building;
      cache.clear(); bandCache.clear(); keyMemo.clear(); S.last = null; S.base = null; S.none = []; S.tree = null; S.treeIdx = null; S.treeQs = []; S.treeReady = null; S.treeBranches = []; S.branchBy = null; S.saved = null; S.ctl = null; S.ctlBy = null; ctlPend = {};
      S.building = info.building || '(unnamed building)'; S.dbUrl = info.dbUrl || null; S.app = info.app || S.app; S.elements = info.elements != null ? info.elements : null;
      S.status = 'loading'; emit({ type: 'status' });
      var ctx, cx = 'COUNT(*)';
      try {
        ctx = (await settle(function (exec) { return D.ctxFrom(function (s) { return exec(s); }); })).v;
        if (PT) cx = (await settle(function (exec) { return PT.count({ exec: exec }, 'guid', 'nl-tab'); })).v;   // the viewer's own count rule (provisional walked devices left out)
      } catch (e) { if (e.stale) return; S.status = 'error'; note('Could not read ' + S.building + ': ' + e.message); emit({ type: 'status' }); return; }
      if (g !== S.gen) return;
      S.base = ctx; S.countExpr = cx;
      S.N = Object.keys(ctx.classCounts).reduce(function (a, k) { return a + ctx.classCounts[k]; }, 0);
      try { S.none = await noneWords(); } catch (e) { if (e.stale) return; S.none = []; }
      if (g !== S.gen) return;
      S.status = S.source === 'local' ? 'local' : 'linked';
      S.treeReady = indexTree(g).catch(function (e) { if (!e.stale) log('§NL_TAB tree_err ' + e.message); });
      S.ctlReady = S.source === 'port' ? loadControls(g) : null;
      var who = S.app || 'app';
      note(how === 'change' ? 'The ' + who + ' now has ' + S.building + ' open (' + fmtN(S.N) + ' elements; was ' + prev + '). The lists, the map and the follow-up now follow it.'
        : how === 'local' ? 'Loaded ' + S.building + ' yourself (' + fmtN(S.N) + ' elements). No app is linked: features cannot run from here.'
        : 'Linked to the ' + who + ': ' + S.building + ' (' + fmtN(S.N) + ' elements). Every answer here is read from its open file.');
      log('§NL_TAB building=' + JSON.stringify(S.building) + ' how=' + how + ' N=' + S.N + ' source=' + S.source);
      emit({ type: 'building', how: how, prev: prev }); emit({ type: 'status' });
      if (startRes) { var r = startRes; startRes = null; r(S.status); }
    }
    // ── G17 (5): the ERP's tree. The same state, the same exec (settle over the port's `query`); only the builder differs. ──
    async function loadErp(info, how) {
      var g = ++S.gen, prev = S.building;
      cache.clear(); bandCache.clear(); keyMemo.clear(); S.last = null; S.base = null; S.none = []; S.tree = null; S.treeIdx = null; S.treeQs = []; S.treeReady = null; S.treeBranches = []; S.branchBy = null; S.saved = null; S.erpBy = null; S.erpOffBy = null; S.ctl = null; S.ctlBy = null;
      S.kind = 'erp'; S.stamp = info.stamp || null; S.building = info.building || '(unnamed ERP)'; S.dbUrl = null; S.app = 'erp'; S.elements = info.elements != null ? info.elements : null;
      S.status = 'loading'; emit({ type: 'status' });
      var menu, dict, counts = {}, built, nBatch = 0, nCounted = 0;
      try {
        menu = await portMenu(); if (g !== S.gen) return;
        if (!menu || menu.error || !Array.isArray(menu.tree)) throw new Error(menu && menu.error ? menu.error : 'the ERP sent no menu');
        dict = (await settle(function (exec) { return ERP.readDict(exec); })).v;
        var withCol = new Set(dict.tables), want = [], wins = ERP.windowsOf(dict.tabs);
        wins.forEach(function (w) { if (w.first && withCol.has(w.first) && want.indexOf(w.first) < 0) want.push(w.first); });
        var cid = menu.clientId != null ? menu.clientId : 0, batches = ERP.countBatches(want, cid); nBatch = batches.length;
        var rs = (await settle(function (exec) { return batches.map(function (sql) { try { return vals1(exec(sql, [])); } catch (e) { if (e.port) return null; throw e; } }); })).v;
        rs.forEach(function (r) { if (r) r.forEach(function (x) { counts[String(x[0]).toLowerCase()] = Number(x[1]); nCounted++; }); });
        built = ERP.build({ menu: menu, dict: dict, counts: counts, building: S.building });
      } catch (e) { if (e.stale) return; S.status = 'error'; note('Could not read the ' + S.building + ' menu: ' + e.message); emit({ type: 'status' }); return; }
      if (g !== S.gen) return;
      S.base = { erp: true }; S.N = built.N; S.countExpr = 'COUNT(*)'; S.bandMax = built.bandMax; S.tree = built.root; S.erpBy = built.winBy; S.erpOffBy = new Map(); S.erpBuilt = built; S.erpClient = menu.clientId != null ? menu.clientId : 0;
      built.offBy.forEach(function (d) { if (!d.viaMenu) S.erpOffBy.set(d.name.toLowerCase(), d); });
      setFeatures(built.feats, true);
      S.status = 'linked';
      S.treeReady = indexTree(g).catch(function (e) { if (!e.stale) log('§NL_TAB tree_err ' + e.message); });
      note(how === 'change' ? 'The erp now has ' + S.building + ' open (' + fmtN(S.N) + ' menu entries; was ' + prev + '). The lists and the map now follow it.' : 'Linked to the erp: ' + S.building + ' (' + fmtN(S.N) + ' menu entries). Every answer here is read from its open dictionary and data.');
      log('§NL_TAB building=' + JSON.stringify(S.building) + ' how=' + how + ' N=' + S.N + ' source=' + S.source + ' kind=erp');
      log('§NL_TAB erp_menu entries=' + built.N + ' windows=' + built.stats.W + ' processes=' + built.stats.P + ' reports=' + built.stats.R + ' forms=' + built.stats.X + ' other=' + (built.stats.F + built.stats.I + built.stats.T) + ' folders=' + built.stats.folders + ' counted=' + nCounted + ' batches=' + nBatch);
      emit({ type: 'building', how: how, prev: prev }); emit({ type: 'status' });
      if (startRes) { var r = startRes; startRes = null; r(S.status); }
    }
    function vals1(r) { return r && r[0] ? r[0].values : []; }
    function ctxNow() { return Object.assign({}, S.base, { countExpr: S.countExpr, last: S.last, usage: useRead() }); }
    function ctxMap() { return Object.assign({}, S.base, { countExpr: S.countExpr }); }   // the map is building-wide: no follow-up carry
    function answers(q, ctx) {   // acceptable = decoded AND answerable; a storey this building does not have is not acceptable (a dead end on a building change)
      var d = D.decode(q, ctx || ctxNow());
      return !!(d && !d.refuse && d.kind !== 'none' && !/\(no such storey\)/.test(d.desc || ''));
    }
    function noneCandidates() { return Object.keys(D.SYNONYMS).filter(function (k) { return !/[a-z]+(fitting|segment)$/.test(k); }).map(function (k) { return 'how many ' + plural(k); }); }
    async function noneWords() {   // the decoder's element words with NO rows here: still acceptable (they answer "none") — a red row, never silence
      var base = ctxMap();
      return (await settle(function (exec) {
        return noneCandidates().filter(function (q) {
          var d = D.decode(q, base); if (!d || d.refuse || d.kind === 'none') return false;
          try { return /^No results/.test(D.formatResult(d, exec, {}).summary); } catch (e) { return false; }
        });
      })).v;
    }

    // ── the port ──
    function onMessage(e) {
      var m = (e && e.data) || {};
      if (!m || typeof m !== 'object' || m.from === 'nl') return;   // another NL tab
      if (m.type === 'result' || m.type === 'menu-result' || m.type === 'controls-result') { var p = pending.get(m.id); if (!p) return; clearTimeout(p.t); pending.delete(m.id); p.res(m); return; }
      if (m.type === 'hello-back' || m.type === 'state') {
        if (m.app && S.source === 'port' && S.app && m.app !== S.app) { if (!S.peers) S.peers = {}; if (!S.peers[m.app]) { S.peers[m.app] = true; log('§NL_TAB peer ' + m.app + ' also open — this tab stays linked to the ' + S.app + ' (both at once = G17 (6))'); } return; }
        if (m.app && (m.building || m.dbUrl)) { follow(m); return; }
        if (m.from && !S.legacy[m.from]) { S.legacy[m.from] = true; log('§NL_TAB peer ' + m.from + ' has no data port'); }
        return;
      }
      if (m.type === 'controls-state') { ctlState(m); return; }
      if (m.type === 'hello') { post({ type: 'hello' }); return; }   // an app (re)opened: ask it for its building
      if (m.type === 'bye' && m.app && m.app === S.app && S.source === 'port') {   // the linked app closed: unlink, and follow whichever app answers next (G17)
        log('§NL_TAB bye ' + m.app + ' - relinking'); S.source = null; S.app = null; S.peers = {}; S.status = 'waiting'; emit({ type: 'status' }); post({ type: 'hello' }); return; }
      if (m.type === 'asked' && typeof m.q === 'string' && m.error) {   // the app could NOT run it (no such feature / it failed): say so, never "done", and do not count it as a measured run
        delete durPending[m.q]; delete footTip[m.q];
        var tr = { kind: 'refusal', q: m.q, via: 'in the ' + (m.from || 'app'), text: 'The ' + (m.from || 'app') + ' could not run ' + m.q + ': ' + m.error };
        S.log.push(tr); emit({ type: 'turn', turn: tr }); log('§NL_TAB run_failed ' + JSON.stringify(m.q) + ' ' + m.error); return;
      }
      if (m.type === 'asked' && typeof m.q === 'string') {
        if (durPending[m.q] != null) { var dt = (now() - durPending[m.q]) / 1000; delete durPending[m.q]; durAdd(m.q, dt); log('§NL_TAB dur ' + JSON.stringify(m.q) + ' s=' + dt.toFixed(3) + ' median=' + durOf(m.q)); footCapture(m.q); }
        var t = { kind: 'heard', q: m.q, via: 'in the ' + (m.from || 'app'), text: m.summary || 'done' };
        S.log.push(t); emit({ type: 'turn', turn: t }); emit({ type: 'asked', q: m.q, summary: m.summary || '', from: m.from || '' });
      }
    }
    function follow(m) {
      if (helloTimer) { clearTimeout(helloTimer); helloTimer = null; }
      if (m.dbUrl) sset(KEY_DBURL, JSON.stringify({ dbUrl: m.dbUrl, building: m.building || '' }));
      var same = S.source === 'port' && S.building === (m.building || '(unnamed building)') && S.dbUrl === (m.dbUrl || null) && S.stamp === (m.stamp || null) && S.status !== 'error';   // stamp: an ERP role switch keeps the client's name but not its menu
      if (same) { S.elements = m.elements != null ? m.elements : S.elements; return; }
      var how = S.source === 'port' && S.base ? 'change' : 'linked';
      S.source = 'port'; localExec = null;
      loadBuilding({ building: m.building, dbUrl: m.dbUrl, elements: m.elements, app: m.app, stamp: m.stamp || null }, how);
    }
    if (ch) ch.onmessage = onMessage;
    function start() {
      return new Promise(function (res) {
        startRes = res; S.status = 'waiting'; emit({ type: 'status' });
        if (!post({ type: 'hello' })) helloMs = 0;
        helloTimer = setTimeout(function () {
          helloTimer = null; if (S.source) return;
          var r = null; try { r = JSON.parse(sget(KEY_DBURL) || 'null'); } catch (e) { r = null; }
          S.status = 'needs-file'; S.offer = { remembered: r && r.dbUrl ? r : null };
          note('No app answered. Open the viewer with a building (this tab follows it), or load a building file here.');
          log('§NL_TAB needs-file remembered=' + (S.offer.remembered ? JSON.stringify(S.offer.remembered.dbUrl) : 'none'));
          emit({ type: 'status' });
          if (startRes) { startRes = null; res(S.status); }
        }, helloMs);
      });
    }
    function useLocal(exec, info) { S.source = 'local'; localExec = exec; if (helloTimer) { clearTimeout(helloTimer); helloTimer = null; } return loadBuilding(info || {}, 'local'); }

    // ── G17 (B): panel controls as twigs ──
    var ctlPend = {};   // node key → true while a `set` of ours is unanswered (its controls-state becomes a turn)
    function ctlText(c) {   // the value as the twig shows it: a toggle ON / OFF, a range its number, a choice its option's own label
      if (!c || c.value == null) return '\u2014';
      var t = c.type === 'toggle' ? (c.value ? 'ON' : 'OFF') : c.type === 'choice' ? ((c.options || []).filter(function (x) { return x.value === c.value; })[0] || { label: String(c.value) }).label
        : Number(c.value).toFixed(Math.max(0, Math.min(4, Math.ceil(-Math.log10(c.step || 1)))));   // a range: its number to the step's own decimals
      return c.available === false ? t + ' (not available now)' : t;
    }
    function loadControls(g) {
      return portControls().then(function (m) {
        if (g !== S.gen) return;
        if (!m || m.error || !m.features || typeof m.features !== 'object') { log('§NL_TAB controls none (the ' + (S.app || 'app') + ' declared nothing / did not answer)'); return; }
        S.ctl = m.features; return Promise.resolve(S.treeReady).then(function () { if (g === S.gen) graftControls(); });
      });
    }
    function graftControls() {   // one twig per declared control, under its feature's action node (a feature this tab does not list gets none); idempotent
      if (!S.ctl || !S.treeIdx) return;
      var by = new Map(), nf = 0, nc = 0;
      Object.keys(S.ctl).forEach(function (fn) {
        var f = featOf(fn), list = S.ctl[fn]; if (!f || !Array.isArray(list) || !list.length) return;
        var an = S.treeIdx.get(f.nodeKey || 'act:' + f.name); if (!an) return;
        var tw = []; list.forEach(function (c) {
          var term = c.label + ' \u00b7 ' + f.name, k = term.toLowerCase(); if (by.has(k)) return;
          var nd = { label: c.label, sub: ctlText(c), ctl: c, feature: f.name, term: term, key: 'ctl:' + f.name + ':' + c.id, parent: an };
          by.set(k, nd); S.treeIdx.set(nd.key, nd); tw.push(nd); nc++; });
        if (!tw.length) return; nf++; an.kids = function () { return Promise.resolve(tw); }; an._kids = tw; an._gp = Promise.resolve(tw);
      });
      S.ctlBy = by; log('§NL_TAB controls features=' + nf + ' controls=' + nc + ' of ' + Object.keys(S.ctl).length + ' declared features'); emit({ type: 'tree' });
    }
    function ctlState(m) {   // the viewer's `controls-state`: our own set's answer, or a change on the canvas
      var nd = S.treeIdx && S.treeIdx.get('ctl:' + m.feature + ':' + m.control); if (!nd) { log('§NL_TAB controls-state no twig ' + m.feature + ' > ' + m.control); return; }
      if (m.value !== undefined) nd.ctl.value = m.value; if (m.ctl && typeof m.ctl === 'object') ['available', 'min', 'max', 'step'].forEach(function (k) { if (m.ctl[k] !== undefined) nd.ctl[k] = m.ctl[k]; });   // a range's bounds / availability move with the app
      nd.sub = ctlText(nd.ctl); var mine = ctlPend[nd.key]; delete ctlPend[nd.key];
      log('§NL_TAB control ' + JSON.stringify(nd.term) + ' value=' + JSON.stringify(nd.ctl.value) + (m.error ? ' REFUSED ' + m.error : '') + (mine ? ' (answer to our set)' : ' (canvas)'));
      if (mine) addTurn(m.error ? { kind: 'refusal', q: nd.term, via: 'in the ' + (S.app || 'app'), text: 'The ' + (S.app || 'app') + ' did not set ' + nd.term + ': ' + m.error }
        : { kind: 'heard', q: nd.term, via: 'in the ' + (S.app || 'app'), text: nd.term + ' = ' + ctlText(nd.ctl) });
      emit({ type: 'control', node: nd, error: m.error || null });
    }
    function setControl(node, value) {   // `set` through the port; the answer comes back as controls-state
      if (!node || !node.ctl || S.source !== 'port') return false;
      ctlPend[node.key] = true; post({ type: 'set', feature: node.feature, control: node.ctl.id, value: value });
      log('§NL_TAB set ' + JSON.stringify(node.term) + ' = ' + JSON.stringify(value)); return true;
    }
    function isCtl(t) { return !!(S.ctlBy && S.ctlBy.has(String(t).toLowerCase())); }
    function controlTurn(q, via) {   // a control's term, picked or typed in full: its twig is shown and the page opens its editor
      var nd = S.ctlBy.get(q.toLowerCase()); trailPush(nd.term, nd.key);
      var t = addTurn({ kind: 'info', q: nd.term, key: nd.key, via: (via || 'picked') + ' \u00b7 a control', text: nd.term + ': ' + ctlText(nd.ctl) + (nd.ctl.available === false ? '' : '. Change it in the editor under the box.'), control: nd });
      emit({ type: 'control-open', node: nd }); return t;
    }

    // ── a turn ──
    function addTurn(t) { S.log.push(t); emit({ type: 'turn', turn: t }); return t; }
    function trailPush(label, key) { var l = S.trail[S.trail.length - 1]; if (!l || l.key !== key) S.trail.push({ label: label, key: key }); emit({ type: 'trail' }); }
    function select(guids, why) {
      if (S.source !== 'port' || !guids || !guids.length) return false;
      post({ type: 'select', guids: guids.slice(0, HL_CAP) }); log('§NL_TAB select n=' + guids.length + ' ' + (why || '')); return true;
    }
    function pickFeature(name, via) {
      var f = featOf(name); if (!f) return null;
      trailPush(f.name, f.name); useBump(f.name);
      var msg = { type: 'run', name: f.name };
      if (f.erp) { if (f.menuId != null && !f.offshoot) msg.menuId = f.menuId; if (f.processId != null) msg.processId = f.processId; }   // G17 (5): an ERP entry runs by its menu id (names can repeat), a button's process by its id
      var sent = S.source === 'port' && post(msg);   // runs at once; never waits for a read
      if (sent) { durPending[f.name] = now(); footTip[f.name] = wall(); }   // G17 (1d): the run's ops = the op log's rows stamped from this moment (both tabs share the machine clock)
      log('§NL_TAB run ' + JSON.stringify(f.name) + (sent ? '' : ' NOT_SENT no-app'));
      return addTurn({ kind: 'action', q: f.name, key: f.nodeKey || 'act:' + f.name, via: (via || 'picked') + ' · action', name: f.name,
        text: sent ? 'Asked the ' + S.app + ' to run ' + f.name + (f.key ? ' (key ' + f.key + ')' : '') + '. Its effect shows there.'
          : 'No app is linked, so ' + f.name + ' cannot run from here. Open the viewer; this tab follows it.' });
    }
    function askInApp(q) { if (S.source !== 'port') return false; post({ type: 'ask', q: String(q) }); return true; }
    async function hashGuid(q, typed, via) {
      var p = HGuid.plan(typed);
      if (p.kind === 'usage') return addTurn({ kind: 'info', q: q, via: via, text: 'Type # then at least ' + p.min + ' characters of an element GlobalId.' });
      var r;
      try { r = await settle(function (exec) { var a = exec(p.sql, p.params), c = exec(p.countSql, p.params); return HGuid.answer(a.length ? a[0].values : [], c.length ? c[0].values[0][0] : 0); }); }
      catch (e) { if (e.stale) return null; return addTurn({ kind: 'refusal', q: q, via: via, text: 'The ' + (S.app || 'app') + ' could not run this question: ' + e.message, port: true }); }
      var a = r.v, guids = a.hits.map(function (h) { return h.guid; });
      trailPush(q, q);
      if (!a.hits.length) return addTurn({ kind: 'refusal', q: q, via: via, text: 'No element whose id starts with ' + typed });
      var text = a.hits.length === 1 && !a.more ? a.hits[0].cls + ' · ' + (a.hits[0].name || '-') + ' · ' + a.hits[0].guid
        : a.total + ' elements whose id starts with ' + typed + (a.more ? ' — first ' + a.hits.length + ' shown' : '');
      var t = addTurn({ kind: 'answer', q: q, via: via, text: text, summary: text, guids: guids, table: { cols: ['ifc_class', 'element_name', 'guid'], vals: a.hits.map(function (h) { return [h.cls, h.name, h.guid]; }) } });
      select(guids, 'hashguid'); return t;
    }
    async function branchTurn(node, q, via) {   // G17 (3): a branch name → that branch opens, the answer lists its children with their counts
      var ks; try { ks = await grow(node); } catch (e) { if (e.stale) return null; return addTurn({ kind: 'refusal', q: q, via: via, text: 'The ' + (S.app || 'app') + ' could not open ' + node.label + ': ' + e.message, port: true }); }
      trailPush(q, q);
      var text = node.label + ': ' + ks.slice(0, 8).map(function (k) { return k.label + (k.n != null ? ' (' + fmtN(k.n) + ')' : ''); }).join(' · ') + (ks.length > 8 ? ' … ' + ks.length + ' in all' : '') + (ks.length ? '' : 'nothing here');
      return addTurn({ kind: 'branch', q: q, key: node.key, via: via + ' · a branch', text: text, kids: ks.length });
    }
    async function askErp(q, via) {   // a window by its term: opened in the ERP (the page's own menu branch); anything else is refused with up to 3 real menu terms
      var w = S.erpBy && S.erpBy.get(q.toLowerCase());
      if (!w) { var alts = narrow(q).filter(function (t) { return t !== q; }).slice(0, 3); log('§NL_TAB refuse erp ' + JSON.stringify(q));
        return addTurn({ kind: 'refusal', q: q, via: via, text: 'Not an entry of this role\u2019s menu: ' + q, alts: alts, needs: 'menu' }); }
      trailPush(q, w.key); useBump(w.q);
      var sent = S.source === 'port' && post({ type: 'run', name: w.label, menuId: w.menuId });
      log('§NL_TAB run ' + JSON.stringify(w.label) + ' window=' + w.wid + (sent ? '' : ' NOT_SENT no-app'));
      var cnt = w.n != null ? w.label + ': ' + fmtN(w.n) + ' record' + (w.n === 1 ? '' : 's') + ' for this client.' : w.label + ': no data of its own here.';
      return addTurn({ kind: 'answer', q: q, key: w.key, via: via, dkind: 'window', summary: cnt, guids: [], text: cnt + (sent ? ' Asked the erp to open it.' : ' No app is linked, so it cannot open from here.') });
    }
    async function ask(q, via) {
      q = String(q == null ? '' : q).trim(); via = via || 'typed'; if (!q) return null;
      // G18 (7): shutdown / close all said TWICE in a row (either word, within CLOSE_MS) closes everything; any other ask between disarms
      var tapNode = via === 'from the menu';   // a tap on a NAMED node of the menu tree runs that node — an app entry that happens to be called "Menu" (the ERP's AD window) stays reachable; typed / spoken / chips get the keyword
      var closeWord = !tapNode && /^(shutdown|shut down|close all)$/i.test(q), mut1 = o.mut === 'closeOnFirst';
      if (!closeWord && S.closeArmed) { S.closeArmed = 0; log('§NL_TAB close disarmed by ' + JSON.stringify(q)); }
      if (closeWord) {
        if (!mut1 && !(S.closeArmed && now() - S.closeArmed <= CLOSE_MS)) { S.closeArmed = now(); log('§NL_TAB close armed'); return addTurn({ kind: 'info', q: q, via: via, text: 'Say shutdown again to close everything.' }); }
        S.closeArmed = 0; var sentC = post({ type: 'close' }); log('§NL_TAB close go posted=' + !!sentC);
        return addTurn({ kind: 'close', q: q, via: via, text: 'Closing.' });
      }
      if (!tapNode && /^menu$/i.test(q)) return addTurn({ kind: 'info', q: q, via: via, view: 'map', text: 'Here is the menu.' });
      if (!tapNode && /^(start over|reset)$/i.test(q)) { S.last = null; S.turn = 1; S.log = []; emit({ type: 'reset' }); return { kind: 'reset' }; }   // G18 (7): "reset" = start over
      if (!S.base) return addTurn({ kind: 'refusal', q: q, via: via, text: S.status === 'needs-file' ? 'No building yet: open the viewer with a building, or load a building file here.' : 'Still reading the building…' });
      if (/^what can i say$/i.test(q)) { var all = flat(); return addTurn({ kind: 'info', q: q, via: via, choices: all.filter(function (x) { return ESC.indexOf(x) < 0; }), text: 'You can say: ' + all.slice(0, 12).join(' · ') + ' … (' + all.length + ' in all)' }); }
      if (/^type it$/i.test(q)) return { kind: 'focus' };
      if (/^help me$/i.test(q)) { var sentH = S.source === 'port' && post({ type: 'help' }); return addTurn({ kind: 'info', q: q, via: via, text: (sentH ? 'Asked the ' + S.app + ' to open its help. ' : 'No app is linked. ') + 'Here you can say: ' + flat().filter(function (t) { return ESC.indexOf(t) < 0; }).slice(0, 8).join(' · ') + ' …' }); }
      if (FEAT_BY.has(q.toLowerCase())) return pickFeature(q, via);
      if (isCtl(q)) return controlTurn(q, via);   // G17 (B)
      if (S.branchBy && S.branchBy.has(q.toLowerCase())) return branchTurn(S.branchBy.get(q.toLowerCase()), q, via);   // G17 (3)
      if (S.kind === 'erp') return askErp(q, via);   // G17 (5): the ERP's terms are its menu's; no decoder
      if (HG && HGuid) { var g = HG.parse(q); if (g.kind === 'doc') return hashGuid(q, g.number, via); }
      var d = D.decode(q, ctxNow()), inL2 = flat().indexOf(q) >= 0, key = setKey(d);
      var v = via + (via === 'typed' ? (inL2 ? ' · on the list' : ' · typed freely') : '');
      if (!d || d.refuse || d.kind === 'none') {
        log('§NL_TAB refuse needs=' + (d && d.needs) + ' ' + JSON.stringify(q));
        return addTurn({ kind: 'refusal', q: q, via: v, text: d ? d.desc : 'not understood', alts: (d && d.alts) || [], needs: d && d.needs });
      }
      S.last = d.carry || null;   // G5: the viewer keeps the carry of every decoded (not refused) plan — the same rule here
      trailPush(q, q);
      if (d.kind === 'cost') return addTurn({ kind: 'info', q: q, key: key, via: v, text: 'A cost is priced in the viewer (one cost basis), not here.', askInApp: S.source === 'port' });
      var r;
      try {
        if (d.kind === 'derived') {
          if (!MV) return addTurn({ kind: 'refusal', q: q, via: v, text: 'Volume from the meshes needs mesh_volume.js — not loaded' });
          r = await settle(function (exec) { return D.formatDerived(d, MV.derive(exec, d.guidSql, d.guidParams)); });
        } else r = await settle(function (exec) { return D.formatResult(d, exec, {}); });
      } catch (e) {
        if (e.stale) return null;
        log('§NL_TAB port_error ' + e.message);
        return addTurn({ kind: 'refusal', q: q, via: v, text: 'The ' + (S.app || 'app') + ' could not run this question: ' + e.message, port: true });
      }
      var f = r.v;
      if (f.refuse) return addTurn({ kind: 'refusal', q: q, via: v, text: f.summary, needs: f.needs });
      S.turn++; useBump(q);
      var guids = f.guids || [];
      var t = addTurn({ kind: 'answer', q: q, key: key, via: v, dkind: d.kind, summary: f.summary, sentence: sentenceOf(d, f), guids: guids, table: f.table, capped: r.capped,
        text: f.summary + (r.capped ? ' (the app capped the rows: not every row came back)' : '') + (guids.length > HL_CAP ? ' (too many to show in 3D — count only)' : '') });
      if (guids.length && guids.length <= HL_CAP) select(guids, 'answer');
      log('§NL_TAB answer kind=' + d.kind + ' rounds=' + r.rounds + ' guids=' + guids.length + ' ' + JSON.stringify(f.summary.slice(0, 70)));
      return t;
    }

    // ── list 2 (everything acceptable now) · list 1 (the narrowing) · the band ──
    function l2erp() {   // G17 (5): list 2 = the ERP tree and the conversation's view of it — Recent · On the map (windows) · Branches (folders) · Do (processes, reports, forms) · Always
      var g = [], u = useRead(), has = function (q) { var l = String(q).toLowerCase(); return FEAT_BY.has(l) || (S.erpBy && S.erpBy.has(l)) || (S.branchBy && S.branchBy.has(l)); };
      var recent = Object.keys(u).sort(function (a, b) { return u[b] - u[a]; }).filter(has).slice(0, 5);
      if (recent.length) g.push({ name: 'Recent', terms: recent });
      var ws = []; if (S.erpBy) S.erpBy.forEach(function (n) { if (recent.indexOf(n.q) < 0) ws.push(n.q); });
      if (ws.length) g.push({ name: 'On the menu', terms: ws });   // owner 2026-12-05: the map is called the menu on screen
      var bt = (S.treeBranches || []).map(function (n) { return n.label; }).filter(function (t) { return recent.indexOf(t) < 0; });
      if (bt.length) g.push({ name: 'Branches', terms: bt, branch: true });
      g.push({ name: 'Do', terms: FEAT.map(function (f) { return f.name; }).filter(function (n) { return recent.indexOf(n) < 0; }), act: true });
      g.push({ name: 'Always', terms: ESC.slice(), esc: true });
      return g;
    }
    function l2() {
      if (!S.base) return [];
      if (S.kind === 'erp') return l2erp();
      var g = [], ctx = ctxNow(), base = S.base, u = useRead();
      var recent = Object.keys(u).sort(function (a, b) { return u[b] - u[a]; }).filter(function (q) { return FEAT_BY.has(q.toLowerCase()) || answers(q, ctx); }).slice(0, 5);
      if (recent.length) g.push({ name: 'Recent', terms: recent });
      if (S.last) {
        var fu = [];
        Object.keys(base.storeyCounts).filter(function (s) { return !/unknown/i.test(s); }).forEach(function (s) { fu.push('and on ' + s.toLowerCase()); });
        Object.keys(base.classCounts).sort(function (a, b) { return base.classCounts[b] - base.classCounts[a]; }).slice(0, 8).forEach(function (c) { fu.push('what about the ' + noun(c)); });
        // G17 (2): a follow-up is a step in the tree — offered only when it lands on a node (a class on a storey it is not on is a dead end, the decoder's suggest rule)
        g.push({ name: 'Follow up', terms: fu.filter(function (q) { return answers(q, ctx) && (!S.treeIdx || S.treeIdx.has(keyFor(q, ctx))); }) });
      }
      g.push({ name: 'Ask about this building', terms: D.suggest('', ctx, { max: 40 }).map(function (x) { return x.q; }).filter(function (q) { return answers(q, ctx) && recent.indexOf(q) < 0; }) });
      var askAt = g.length;
      g.push({ name: 'Do', terms: FEAT.map(function (f) { return f.name; }).concat(FEAT_ALIAS).filter(function (n) { return recent.indexOf(n) < 0; }), act: true });   // + the slashed names' own parts ("Find")
      if (S.ctlBy && S.ctlBy.size) g.push({ name: 'Controls', terms: Array.from(S.ctlBy.values()).map(function (n) { return n.term; }), ctl: true });   // G17 (B): "<label> · <feature>"
      g.push({ name: 'None in this building', terms: S.none.slice(), none: true });
      g.push({ name: 'Always', terms: ESC.slice(), esc: true });
      if (S.treeIdx) {   // G17 (1): every tree question whose element set no OTHER group covers (all groups counted) — the map's questions are typeable; shown after Ask
        var covered = new Set(); g.forEach(function (x) { if (x.name === 'Recent' || x.name === 'Follow up') return; x.terms.forEach(function (t) { var k = keyFor(t, ctx); if (k) covered.add(k); }); });   // the conversation's own phrases never hide a typeable one ("and on level 1" is not found by typing "sla")
        var listed = new Set(flat(g));   // and never a phrase already listed word for word (Recent): a duplicate would tie snap()
        var om = []; S.treeQs.forEach(function (n) { if (n.key && !covered.has(n.key) && !listed.has(n.q)) { covered.add(n.key); om.push(n.q); } });
        if (om.length) g.splice(askAt, 0, { name: 'On the menu', terms: om });
        var bt = (S.treeBranches || []).map(function (n) { return n.label; });
        if (bt.length) g.splice(askAt + (om.length ? 1 : 0), 0, { name: 'Branches', terms: bt, branch: true });   // G17 (3)
      }
      return g;
    }
    // ── G18 (2) / NL_VOICE Part C: the answer said back as a sentence, built from the DECODED PLAN (d.carry) + the result's own number — never by pasting the
    //   raw question. So it is also an implicit confirmation: the storey is the building's own name the decoder resolved. Pure; null when the plan has no carry.
    var UNIT_WORD = { 'm²': 'square metres', 'm2': 'square metres', 'm³': 'cubic metres', 'm3': 'cubic metres', 'm': 'metres' };
    function sentenceOf(d, f) {
      if (!d || !f || !d.carry || !d.carry.nouns) return null;
      var c = d.carry, lab = String(c.nouns.label || ''), parts = lab.split(/\s*\+\s*/).filter(Boolean); if (!parts.length) return null;
      var head = String(f.summary || '').split(' — ')[0].trim(), none = /^No results/i.test(head), num = (/^([\d][\d,.]*)/.exec(head) || [])[1] || null;
      if (!none && !num) return null;
      var n = none ? 0 : Number(String(num).replace(/,/g, '')), one = n === 1;
      var pl = function (w) { return /s$/.test(w) ? w : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's'; };
      var nouns = parts.map(function (w) { return one && parts.length === 1 ? w : pl(w); }).join(' and ');
      if (c.disc && c.disc.word) nouns = c.disc.word + ' ' + nouns;
      if (c.mat && c.mat.label) nouns += ' of ' + c.mat.label;
      var st = c.storey, where = '';
      if (st && st.matched && st.matched.length) { var m = st.matched; where = (st.negate ? ' not on ' : ' on ') + (m.length <= 3 ? m.join(' and ') : m.length + ' storeys'); }
      else if (!st) where = none ? ' in this building' : '';
      if (d.kind === 'count') return none ? 'There are no ' + nouns + where + '.' : (one ? 'There is ' : 'There are ') + num + ' ' + nouns + where + '.';
      if (d.kind === 'list') return none ? 'There are no ' + nouns + where + '.' : 'Showing ' + num + ' ' + nouns + where + '.';
      if (d.kind === 'qto') { if (none) return 'No take-off rows for ' + pl(parts[0]) + where + '.'; var u = (/^[\d][\d,.]*\s*(\S+)/.exec(head) || [])[1] || ''; return 'The ' + nouns + where + ' total ' + num + (UNIT_WORD[u] ? ' ' + UNIT_WORD[u] : u ? ' ' + u : '') + '.'; }
      return null;
    }
    var SAY_MAX = 20, SAY_LIST = 3;
    function firstClause(t) { if (!String(t || '').trim()) return null; return String(t || '').split(/\s+—\s+|\.\s/)[0].replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim().replace(/\.?$/, '.'); }
        function capWords(t) { var w = String(t).split(/\s+/); return w.length <= SAY_MAX ? t : w.slice(0, SAY_MAX).join(' ').replace(/[,;:]$/, '') + '.'; }
    function sayOf(t) {   // ONE short sentence for a reply turn, from the turn's own fields (no new fact, no new number); null = nothing to say
      if (!t) return null; var s = null; if (t.kind === 'reset') return 'Starting over.';
      if (t.kind === 'answer') s = t.sentence || firstClause(t.text);
      else if (t.kind === 'refusal') s = "I can't answer that." + (t.alts && t.alts.length ? ' Try ' + t.alts.slice(0, 2).join(', or ') + '.' : '');
      else if (t.kind === 'action' || t.kind === 'branch' || t.kind === 'close') s = firstClause(t.text);
      else if (t.kind === 'info' && t.choices) {   // as many choices as fit in SAY_MAX words (at most SAY_LIST), and the ending always says how many more are on the screen
        var k = Math.min(SAY_LIST, t.choices.length), mk = function (j) { var more = t.choices.length - j; return 'Say ' + t.choices.slice(0, j).join(' or ') + (more > 0 ? ', or another one on the screen' : '') + '.'; };   // no derived count: a spoken number must be one the turn shows (W-NL-SAY Y3)
        while (k > 1 && mk(k).split(/\s+/).length > SAY_MAX) k--; return mk(k);
      }
      else if (t.kind === 'info') s = firstClause(t.text);
      return s ? capWords(s) : null;
    }
    function choicesNow(n) {   // the per-turn short list the voice walks (G18 (5) rule 5): the last refusal's alternatives, else Follow up, else Ask about this building, else Do — never the escapes
      var last = S.log[S.log.length - 1];
      if (last && last.kind === 'refusal' && last.alts && last.alts.length) return last.alts.slice(0, n || 12);
      var g = l2(), pick = ['Follow up', 'Ask about this building', 'On the menu', 'Do'];
      var ctx = ctxNow(), lastAsked = null; for (var j = S.log.length - 1; j >= 0 && !lastAsked; j--) if (S.log[j].kind === 'answer' && S.log[j].q) lastAsked = S.log[j];
      var lastKey = lastAsked ? (lastAsked.key || keyFor(lastAsked.q, ctx)) : null, lastQ = lastAsked ? String(lastAsked.q).toLowerCase() : null;
      var fresh = function (t) { if (lastQ && String(t).toLowerCase() === lastQ) return false; var k = lastKey && keyFor(t, ctx); return !(k && k === lastKey); };   // never offer what was just answered (same words or same element set) — film take 2026-12-05
      for (var i = 0; i < pick.length; i++) { var x = g.find(function (y) { return y.name === pick[i]; }); var ts = x ? x.terms.filter(fresh) : []; if (ts.length) return ts.slice(0, n || 12); }
      return [];
    }
    function flat(groups) { return (groups || l2()).reduce(function (a, x) { return a.concat(x.terms); }, []); }
    function narrow(text, groups) {
      var p = String(text).toLowerCase().replace(/[?.!,;:'"]/g, ' ').trim().split(/\s+/).filter(Boolean);
      if (!p.length) return null;
      return flat(groups).filter(function (t) {
        var ws = t.toLowerCase().split(/\s+/), lw = p[p.length - 1];
        return p.slice(0, -1).every(function (w) { return ws.some(function (x) { return x === w || x.indexOf(w) === 0; }); }) && ws.some(function (x) { return x.indexOf(lw) === 0; });
      }).slice(0, 9);
    }
    function subsetOk(shown, groups) { var all = flat(groups); return shown.every(function (t) { return all.indexOf(t) >= 0; }); }   // list 1 ⊆ list 2
    function isAct(t) { return FEAT_BY.has(String(t).toLowerCase()) || ESC.indexOf(t) >= 0; }
    function contentOf(q, exec, ctx) {   // how much an answer holds = the elements it covers
      if (S.kind === 'erp') { var wn = S.erpBy && S.erpBy.get(String(q).toLowerCase()); return wn && wn.n != null ? { n: wn.n, summary: wn.label + ': ' + fmtN(wn.n) + ' record' + (wn.n === 1 ? '' : 's') } : null; }   // G17 (5): a window's count was read once at load
      var d = D.decode(q, ctx); if (!d || d.refuse || d.kind === 'none' || d.kind === 'cost' || d.kind === 'derived') return null;
      var f = D.formatResult(d, exec, {}), v = f.table.vals || [], c = f.table.cols || [], n;
      if (d.kind === 'qto') n = v.length ? +String(v[0][1]).replace(/,/g, '') : 0;
      else if (d.kind === 'list') n = f.guids.length;
      else { var ci = c.indexOf('count'); n = ci >= 0 ? v.reduce(function (s, x) { return s + (+x[ci] || 0); }, 0) : +((/^([\d,]+)/.exec(f.summary) || [0, '0'])[1].replace(/,/g, '')); }
      if (d.kind === 'rank') { var m = /\(([\d,]+)\)\s*$/.exec(f.summary); n = m ? +m[1].replace(/,/g, '') : n; }
      return { n: n, summary: f.summary };
    }
    async function countsOf(qs, forMap) {   // one settle for the whole batch: one round of queries for all of them
      var ctx = forMap ? ctxMap() : ctxNow(), tag = forMap ? '' : JSON.stringify(S.last || null), out = new Array(qs.length), todo = [];
      qs.forEach(function (q, i) { var k = q + '\u0001' + tag; if (bandCache.has(k)) out[i] = bandCache.get(k); else todo.push(i); });
      if (todo.length) {
        var r = await settle(function (exec) { return todo.map(function (i) { try { return contentOf(qs[i], exec, ctx); } catch (e) { return null; } }); });
        todo.forEach(function (i, j) { out[i] = r.v[j]; bandCache.set(qs[i] + '\u0001' + tag, r.v[j]); });
      }
      return out;
    }
    function bandHue(n) { return n == null ? null : n > 0 ? Math.round(30 + Math.min(1, Math.log(1 + n) / Math.log(1 + Math.max(1, S.bandMax || S.N))) * 245) : 0; }   // 0 red = nothing … 275 violet = every element

    // ── the heads-up and model health: computed from the file, never assumed ──
    function headsUp() {
      var out = [], b = S.base; if (!b || S.kind === 'erp') return out; var u = b.qtoUoms || [];
      if (!u.length) out.push('No quantity take-off in this file: areas, lengths and volumes cannot be asked' + (b.canDeriveVolume ? ' (a volume can be derived from the meshes).' : '.'));
      else { var miss = [['M2', 'areas'], ['M', 'lengths'], ['M3', 'volumes']].filter(function (x) { return u.indexOf(x[0]) < 0; }).map(function (x) { return x[1]; });
        if (miss.length) out.push('No ' + miss.join(' or ') + ' in this file’s take-off' + (miss.indexOf('volumes') >= 0 && b.canDeriveVolume ? ' (volumes can be derived from the meshes).' : '.')); }
      var named = Object.keys(b.storeyCounts).filter(function (s) { return !/^unknown$/i.test(s); }), noZ = named.filter(function (s) { return typeof b.storeyElev[s] !== 'number'; });
      if (noZ.length) out.push('Top / bottom floor cannot be known: ' + noZ.length + ' storey' + (noZ.length > 1 ? 's have' : ' has') + ' no elevation (e.g. “' + noZ[0] + '”).');
      if (!b.materials.length) out.push('No materials recorded in this file.');
      return out;
    }
    async function rows(sql, params) { var r = await settle(function (exec) { try { var x = exec(sql, params || []); return x[0] ? x[0].values : []; } catch (e) { if (e.port) return []; throw e; } }); return r.v; }
    var H_STOREY = "(storey IS NULL OR storey = '' OR LOWER(storey) = 'unknown')", H_MAT = "(material_name IS NULL OR material_name = '')", H_GEO = 'guid NOT IN (SELECT guid FROM element_instances)';
    function byClass(where, params) { return function () { return rows('SELECT ifc_class, COUNT(*) FROM elements_meta WHERE ' + where + ' GROUP BY 1 ORDER BY 2 DESC', params).then(function (rs) { return rs.map(function (x) { return { label: human(x[0]), n: x[1], info: true }; }); }); }; }
    async function health() {
      var N = S.N, b = S.base;
      var r = (await settle(function (exec) {
        var one = function (s) { try { var x = exec(s); return x[0] ? x[0].values[0][0] : 0; } catch (e) { return 0; } };
        var hasInst = (function () { try { return exec("SELECT 1 FROM sqlite_master WHERE name = 'element_instances'").length > 0; } catch (e) { return false; } })();
        return { s: one('SELECT COUNT(*) FROM elements_meta WHERE ' + H_STOREY), m: one('SELECT COUNT(*) FROM elements_meta WHERE ' + H_MAT), hasInst: hasInst, g: hasInst ? one('SELECT COUNT(*) FROM elements_meta WHERE ' + H_GEO) : 0 };
      })).v;
      var out = [], pc = function (n) { return fmtN(n) + ' of ' + fmtN(N) + ' (' + Math.round(100 * n / Math.max(1, N)) + '%)'; };
      if (r.s) out.push({ label: 'No storey', n: r.s, warn: true, sub: pc(r.s), kids: byClass(H_STOREY) });
      if (r.m) out.push({ label: 'No material', n: r.m, warn: true, sub: pc(r.m), kids: byClass(H_MAT) });
      if (r.g) out.push({ label: 'No geometry', n: r.g, warn: true, sub: fmtN(r.g) + ' elements', kids: byClass(H_GEO) });
      var storeys = Object.keys(b.storeyCounts).filter(function (s) { return !/^unknown$/i.test(s); }).sort(), noZ = storeys.filter(function (s) { return typeof b.storeyElev[s] !== 'number'; });
      if (noZ.length) out.push({ label: 'Storeys without elevation', warn: true, sub: noZ.length + ' (top floor unknown)', kids: function () { return Promise.resolve(noZ.map(function (s) { return { label: s, n: b.storeyCounts[s], info: true }; })); } });
      var u = b.qtoUoms || [], miss = [['M2', 'areas'], ['M', 'lengths'], ['M3', 'volumes']].filter(function (x) { return u.indexOf(x[0]) < 0; }).map(function (x) { return x[1]; });
      if (miss.length) out.push({ label: 'Take-off lacks ' + miss.join(' / '), warn: true, red: true, sub: u.length ? 'units present: ' + u.join(', ') : 'no take-off in the file' });
      return out;
    }

    // ── the menu map: a lazy hydra over the same state (one level per open; nodes are data, the page draws them) ──
    async function qNodes(list) {   // a question node only if the decoder ANSWERS it (never a dead branch), with its count for the band
      var ctx = ctxMap(), keep = list.filter(function (x) { return answers(x[0], ctx); }), ns = await countsOf(keep.map(function (x) { return x[0]; }), true);
      return keep.map(function (x, i) { return { label: x[1] || x[0], q: x[0], n: ns[i] ? ns[i].n : null }; });
    }
    function mapRoot() { if (!S.tree && S.base && S.kind !== 'erp') S.tree = buildRoot(); return S.tree; }   // G17 (1): ONE tree object per building; the map draws it, list 2 and locate read it
    function buildRoot() {
      var b = S.base; if (!b) return null;
      var DISC_WORD = {}; Object.keys(D.DISC_MAP).forEach(function (w) { var c = D.DISC_MAP[w]; if (!DISC_WORD[c]) DISC_WORD[c] = w; });
      var storeys = Object.keys(b.storeyCounts).filter(function (s) { return !/^unknown$/i.test(s); }).sort();
      var byCount = function (ob) { return Object.keys(ob).sort(function (x, y) { return ob[y] - ob[x]; }); };
      var cells = function (pred) { return Object.keys(b.cellCounts).filter(function (k) { return pred(k.split('\u0001')); }).map(function (k) { var p = k.split('\u0001'); return { c: p[0], s: p[1], n: b.cellCounts[k] }; }).sort(function (x, y) { return y.n - x.n; }); };
      return { label: S.building, sub: fmtN(S.N) + ' elements', n: S.N, open: true, root: true, kids: function () { return Promise.resolve([
        { label: 'Storeys', key: 'all:storey', sub: storeys.length + '', kids: function () { return Promise.resolve(storeys.map(function (s) { return { label: s, n: b.storeyCounts[s], sub: fmtN(b.storeyCounts[s]),
            kids: function () { return qNodes(cells(function (p) { return p[1] === s; }).map(function (x) { return [noun(x.c) + ' on ' + s, human(x.c)]; })); } }; })); } },
        { label: 'Element types', key: 'all:ifc_class', sub: Object.keys(b.classCounts).length + '', kids: function () {
            return qNodes(byCount(b.classCounts).map(function (c) { return ['how many ' + noun(c), human(c)]; })).then(function (ns) {
              var cls = byCount(b.classCounts); ns.forEach(function (nd) { var c = cls.find(function (x) { return 'how many ' + noun(x) === nd.q; });
                nd.kids = function () { return qNodes(cells(function (p) { return p[0] === c && !/^unknown$/i.test(p[1]); }).map(function (x) { return [noun(c) + ' on ' + x.s, 'on ' + x.s]; })); }; });
              return ns; }); } },
        { label: 'Disciplines', key: 'all:discipline', sub: '', kids: function () { return rows('SELECT discipline, COUNT(*) FROM elements_meta WHERE discipline IS NOT NULL GROUP BY 1 ORDER BY 2 DESC').then(function (rs) { return rs.map(function (x) { var dc = x[0];
            return { label: dc + (DISC_WORD[dc] ? ' · ' + DISC_WORD[dc] : ''), n: x[1], kids: function () { return rows('SELECT ifc_class, COUNT(*) FROM elements_meta WHERE discipline = ? GROUP BY 1 ORDER BY 2 DESC', [dc]).then(function (cs) {
              return DISC_WORD[dc] ? qNodes(cs.map(function (y) { return ['how many ' + DISC_WORD[dc] + ' ' + noun(y[0]), human(y[0])]; })) : []; }); } }; }); }); } },
        { label: 'Materials', sub: b.materials.length + '', kids: function () { return rows("SELECT COALESCE(NULLIF(material_name, ''), '(no material)'), COUNT(*) FROM elements_meta GROUP BY 1 ORDER BY 2 DESC").then(function (rs) {
            return rs.map(function (x) { return { label: x[0], n: x[1], warn: x[0] === '(no material)', kids: x[0] === '(no material)' ? byClass(H_MAT) : byClass('material_name = ?', [x[0]]) }; }); }); } },
        { label: 'Model health', sub: 'what to fix', warn: true, kids: health },
        { label: 'Do', actions: true, sub: FEAT.length + ' features', kids: function () { return Promise.resolve(FEAT.map(function (f) { return { label: f.name, sub: f.key ? 'key ' + f.key : '', act: f.name }; })); } },
        { label: 'Not here', sub: 'none in this file', red: true, kids: function () { return Promise.resolve(S.none.map(function (q) { return { label: q.replace(/^how many /, ''), q: q, n: 0 }; })); } },
      ]); } };
    }
    function grow(node) {   // idempotent: a branch is grown ONCE (the map and the tree index share the nodes)
      if (node._kids) return Promise.resolve(node._kids); if (!node.kids) return Promise.resolve([]);
      if (!node._gp) node._gp = Promise.resolve(node.kids()).then(function (ks) { node._kids = ks; ks.forEach(function (k) { k.parent = node; }); return ks; }, function (e) { node._gp = null; throw e; });
      return node._gp;
    }
    function keyFor(text, ctx) {   // the node key of a list term: a feature → act:<name>; a question → its element set (decoded in ctx, memoised per follow-up carry)
      var t = String(text || ''); if (FEAT_BY.has(t.toLowerCase())) { var ft = FEAT_BY.get(t.toLowerCase()); return ft.nodeKey || 'act:' + ft.name; }
      var cn = S.ctlBy && S.ctlBy.get(t.toLowerCase()); if (cn) return cn.key;   // G17 (B)
      if (S.kind === 'erp') { var wn = S.erpBy && S.erpBy.get(t.toLowerCase()); if (wn) return wn.key; var bn = S.branchBy && S.branchBy.get(t.toLowerCase()); return bn ? bn.key : null; }
      if (S.branchBy && S.branchBy.has(t.toLowerCase())) return S.branchBy.get(t.toLowerCase()).key;   // G17 (3)
      var c = ctx || ctxNow(), mk = t + '\u0001' + JSON.stringify(c.last || null);
      if (keyMemo.has(mk)) return keyMemo.get(mk);
      var k = setKey(D.decode(t, c)); keyMemo.set(mk, k); return k;
    }
    async function indexTree(g) {   // grow the ONE tree to depth 3 (as the map reaches it) and index key → node, in the tree's own order
      var t0 = now(), q0 = sentN, root = mapRoot(), idx = new Map(), qs = [], ctx = ctxMap(), n0 = 0, brs = [], brBy = new Map(), erp = S.kind === 'erp';
      async function walk(node, depth, path) {
        var ks = depth < 3 || erp ? await grow(node) : (node._kids || []);   // the ERP's tree is whole in memory: every depth is indexed
        if (g !== S.gen) throw stale();
        for (var i = 0; i < ks.length; i++) { var k = ks[i]; n0++;
          var kp = path.concat([k.label]);
          if (erp) {   // G17 (5): the keys are set by the ERP builder (erp:w / erp:p / erp:x / erp:m / erp:d + the dictionary id); every folder is a branch term
            if (k.win) qs.push(k); else if (k.kids && k.branch) { var ek = String(k.label).toLowerCase(); if (!brBy.has(ek) && !FEAT_BY.has(ek)) { brBy.set(ek, k); brs.push(k); } }
          } else if (k.q) { k.key = setKey(D.decode(k.q, ctx)); if (k.key) qs.push(k); } else if (k.act) { k.key = 'act:' + k.act; k.conseq = consequenceOf(k.act); }
          else if (k.kids && !k.fromTalk && depth < 2) { k.key = k.key || 'node:' + kp.join('\u203a'); k.branch = true; var lk = String(k.label).toLowerCase();   // G17 (3): a branch name is a term
            if (!brBy.has(lk) && !FEAT_BY.has(lk)) { brBy.set(lk, k); brs.push(k); } }
          if (k.key && !idx.has(k.key)) idx.set(k.key, k);
          await walk(k, depth + 1, kp); }
      }
      if (root.key) idx.set(root.key, root);
      await walk(root, 0, []);
      if (g !== S.gen) throw stale();
      S.treeIdx = idx; S.treeQs = qs; S.treeBranches = brs; S.branchBy = brBy;
      log('§NL_TAB tree nodes=' + n0 + ' keys=' + idx.size + ' questions=' + qs.length + ' branches=' + brs.length + ' ms=' + Math.round(now() - t0) + ' queries=' + (sentN - q0));   // G18 (6): timed, with the port queries it cost
      emit({ type: 'tree' }); return idx;
    }
    async function locate(rootNode, x) {   // G17 (1): locate = identity (the turn's key, else the text's key); a key with no node → From the conversation, logged
      var q = typeof x === 'string' ? x : (x && (x.kind === 'action' ? x.name : x.q)) || '';
      var k = x && typeof x === 'object' && x.key ? x.key : keyFor(q);
      if (S.treeReady) { try { await S.treeReady; } catch (e) { /* logged by indexTree */ } }
      var hit = k && S.treeIdx ? S.treeIdx.get(k) : null;
      if (hit) { if (hit.branch || (hit.kids && !hit.q && !hit.act)) hit.open = true; for (var p = hit.parent; p; p = p.parent) p.open = true;
        S.focus = new Set([hit]); for (var fp = hit.parent; fp; fp = fp.parent) S.focus.add(fp);   // G17 (1c): after an answer the tree FOLDS to its path (it fits around the box); typing or opening a branch clears it
        for (var c = hit; c.parent; c = c.parent) { var par = c.parent; if (par._kids) { var i = par._kids.indexOf(c); if (i >= (par.shown || TOP)) par.shown = i + 1; } }   // every level shows its child on the way (a twig sits under a feature that sits under Do: both must be on screen)
        return hit; }
      log('§NL_TAB locate_miss ' + JSON.stringify(q) + ' key=' + JSON.stringify(k));
      var top = await grow(rootNode), fb = top.find(function (n) { return n.fromTalk; });
      if (!fb) { fb = { label: 'From the conversation', sub: '', fromTalk: true, open: true, list: [], parent: rootNode }; fb.kids = function () { return Promise.resolve(fb.list); }; fb._kids = fb.list; rootNode._kids.unshift(fb); }
      var made = FEAT_BY.has(String(q).toLowerCase()) ? [{ label: q, act: FEAT_BY.get(q.toLowerCase()).name }] : S.kind === 'erp' ? [] : await qNodes([[q, q]]);
      var nn = made[0] || { label: q, q: q, n: null }; nn.parent = fb; nn.key = k; fb.list.unshift(nn); fb._kids = fb.list; fb.sub = fb.list.length + ''; return nn;
    }
    function walkGrown(n, f) { f(n); (n._kids || []).forEach(function (k) { walkGrown(k, f); }); }
    function openSet() { var s = new Set(); if (S.tree) walkGrown(S.tree, function (n) { if (n.open) s.add(n); }); return s; }
    function unfold(text) {   // G17 (1b-a): typing unfolds the tree — open = the ancestors of list 1's nodes; an empty box restores the user's own open branches
      var root = S.tree; if (!root || !S.treeIdx) return null;
      var l1 = narrow(text);
      if (l1 === null) { if (S.saved) { var sv = S.saved; walkGrown(root, function (n) { n.open = sv.has(n) || !!n.root; n.cand = false; n.candPath = false; }); S.saved = null; } return { open: openSet(), cands: [] }; }
      if (!S.saved) { var keep = new Set(); walkGrown(root, function (n) { if (n.open) keep.add(n); }); S.saved = keep; }
      S.focus = null;   // typing replaces the answer's fold
      var nodes = []; l1.forEach(function (t) { var n = S.treeIdx.get(keyFor(t)); if (n && nodes.indexOf(n) < 0) nodes.push(n); });
      var anc = new Set([root]); nodes.forEach(function (n) { for (var p = n.parent; p; p = p.parent) anc.add(p); });
      walkGrown(root, function (n) { n.open = anc.has(n); n.cand = nodes.indexOf(n) >= 0; n.candPath = anc.has(n) || n.cand; });
      nodes.forEach(function (n) { var par = n.parent; if (par && par._kids) { var i = par._kids.indexOf(n); if (i >= (par.shown || TOP)) par.shown = i + 1; } });
      return { open: openSet(), cands: nodes };
    }
    function offshoots(node, q) {   // G17 (1b-c): the other list-2 terms on the SAME element set (other verbs); a `show` (list) acts on the viewer
      if (S.kind === 'erp') return node && node.win && S.erpBuilt ? S.erpBuilt.offshootsOf(node) : [];   // G17 (5): a window's offshoots = the processes bound to its header table's buttons
      if (!node || !node.key || node.key.indexOf('set:') !== 0) return [];
      var ctx = ctxNow(), seen = new Set([q]), out = [];
      flat().forEach(function (t) { if (seen.has(t) || ESC.indexOf(t) >= 0 || FEAT_BY.has(t.toLowerCase())) return; if (keyFor(t, ctx) !== node.key) return; seen.add(t);
        var d = D.decode(t, ctx); out.push({ label: t, q: t, off: true, offAct: !!(d && d.kind === 'list'), parent: node, key: node.key }); });
      return out;
    }
    // ── G17 (1c): the visible tree and its RADIAL layout around the box (pure, witnessed T10). Answers on the left half, actions (Do) on the right. ──
    function visibleOf(root, here) {
      var out = [];
      // G17 (1c) focus + context: after a DEEP answer the top of its path collapses into a breadcrumb on the nearest shown ancestor, so the drawing keeps at most
      //   3 rings (it fits around the box at a readable zoom). The anchor = the answer's parent; the skipped ancestors are its crumb.
      var anchor = null, crumb = [];
      if (!S.saved && S.focus && here && S.focus.has(here)) { var chain = []; for (var a = here; a && !a.root; a = a.parent) chain.unshift(a);
        if (chain.length >= 3) { anchor = chain[chain.length - 2]; crumb = chain.slice(0, chain.length - 2).map(function (x) { return x.label; }); } }
      out.anchor = anchor;
      (function walk(n, depth) {
        n.depth = depth; n._vp = null; n._crumb = null; out.push(n); var ch = [];
        if (n.root && anchor && depth === 0) { var rest = (n._kids || []).length - 1;
          if (rest > 0) { if (!n._more) n._more = { more: n }; n._more.parent = n; n._more.label = '+ ' + rest + ' more'; }
          n._ch = [anchor].concat(rest > 0 ? [n._more] : []); n._ch.forEach(function (c) { walk(c, depth + 1); });
          anchor._vp = n; anchor._crumb = crumb.length ? crumb.join(' \u203a ') : null; return; }   // set AFTER the walk (the walk clears them on entry)
        if (n.open && n._kids) {
          var typing = !!S.saved, focus = !typing && S.focus && S.focus.has(n) && n._kids.some(function (k) { return S.focus.has(k); }) ? S.focus : null;
          var pool = typing ? n._kids.filter(function (k) { return k.candPath; }) : focus ? n._kids.filter(function (k) { return focus.has(k); }) : n._kids;   // G17 (1c): while typing only the matches and their paths; the rest fold into "+ N more"
          var show = typing || focus ? pool : n._kids.slice(0, n.shown || TOP); ch = show.slice();
          if (n._kids.length > show.length) { if (!n._more) n._more = { more: n }; n._more.parent = n; n._more.label = '+ ' + (n._kids.length - show.length) + ' more'; ch.push(n._more); }
        }
        if (n === here && n._off && n._off.length) { n._off.forEach(function (c) { c.parent = n; }); ch = ch.concat(n._off); }
        n._ch = ch; ch.forEach(function (c) { walk(c, depth + 1); });
      })(root, 0);
      return out;
    }
    function boxesOverlap(a, b, gx, gy) { return a.x < b.x + b.w + gx && b.x < a.x + a.w + gx && a.y < b.y + b.h + gy && b.y < a.y + a.h + gy; }
    // G18 (5) (prompts/NLP_GUIDED_CATEGORIES.md): the phone convention for a tree = an indented outline. The same visible nodes and sides as the ring layout
    //   (answers / actions); answers stack upward from the box, actions downward, depth = indent. Width = the pane's (o.narrow), so nothing is cut by the frame's edge;
    //   the pane scrolls vertically. Same return shape as layout(); `mode:'outline'`.
    function outline(root, vis, o) {
      var FW = o.narrow, IND = 14, H = o.H || 36, GY = o.gapY != null ? o.gapY : 6, BW = Math.max(160, FW - 24), BH = o.boxH || 44, inV = new Set(vis);
      var isAct = function (k) { for (var t = k; t && !t.root; t = t.parent) if (t.actions) return true; return false; };
      var order = []; (function dfs(n) { (n._ch || []).forEach(function (c) { if (inV.has(c)) { order.push(c); dfs(c); } }); })(root);
      var ans = order.filter(function (n) { return !isAct(n); }), act = order.filter(function (n) { return isAct(n); });
      function put(n, i, sd, y) { var d = Math.max(0, n.depth - 1); n.side = sd; n.w = BW - d * IND; n.h = H; n.x = -BW / 2 + d * IND; n.y = y; n.r = 0; }
      var hA = ans.length * (H + GY); ans.forEach(function (n, i) { put(n, i, 'ans', -BH / 2 - GY - hA + i * (H + GY)); });
      act.forEach(function (n, i) { put(n, i, 'act', BH / 2 + GY + i * (H + GY)); });
      var placed = ans.concat(act), bb = { x0: -BW / 2, y0: -BH / 2, x1: BW / 2, y1: BH / 2 };
      placed.forEach(function (n) { bb.y0 = Math.min(bb.y0, n.y); bb.y1 = Math.max(bb.y1, n.y + n.h); });
      var cands = placed.filter(function (n) { return n.cand; }).sort(function (a, b) { return a.y - b.y; });
      log('§NL_TAB layout mode=outline width=' + FW + ' nodes=' + placed.length + ' above=' + ans.length + ' below=' + act.length + ' cands=' + cands.length);
      return { nodes: placed, R: [], overlaps: 0, steps: 0, bbox: bb, cands: cands, box: { w: BW, h: BH }, mode: 'outline' };
    }
    function layout(root, o) {
      o = o || {}; var W = o.W || 176, H = o.H || 36, GX = o.gapX != null ? o.gapX : 34, GY = o.gapY != null ? o.gapY : 6, SPAN = (o.span || 66) * Math.PI / 180, R0 = o.r0 || 172, BW = o.boxW || 300, BH = o.boxH || 44;
      if (!root) return null;
      var vis = visibleOf(root, o.here), top = root._ch || [], maxD = 0;
      vis.forEach(function (n) { if (n.depth > maxD) maxD = n.depth; });
      if (o.narrow) return outline(root, vis, o);   // G18 (5): a phone-width pane draws the SAME visible tree as an outline (answers above the box, actions below), never wider than the pane
      function leaves(n) { return n._ch && n._ch.length ? n._ch.reduce(function (s, c) { return s + leaves(c); }, 0) : 1; }
      function side(n, sd) { n.side = sd; (n._ch || []).forEach(function (c) { side(c, sd); }); }
      var isAct = function (k) { for (var t = k; t && !t.root; t = t.parent) if (t.actions) return true; return false; };   // a collapsed path keeps its top branch's side
      var ans = top.filter(function (k) { return !isAct(k); }), act = top.filter(function (k) { return isAct(k); });
      ans.forEach(function (k) { side(k, 'ans'); }); act.forEach(function (k) { side(k, 'act'); });
      function assign(list, a0, a1) { var tot = list.reduce(function (s, n) { return s + leaves(n); }, 0) || 1, a = a0;
        list.forEach(function (n) { var w = (a1 - a0) * leaves(n) / tot; n.ang = a + w / 2; if (n._ch && n._ch.length) assign(n._ch, a, a + w); a += w; }); }
      assign(ans, Math.PI - SPAN, Math.PI + SPAN); assign(act, -SPAN, SPAN);
      var R = [0], placed = vis.filter(function (n) { return n.depth >= 1; }), it = 0, bad = 0;
      for (var d = 1; d <= maxD; d++) {   // each ring gets the radius IT needs: neighbours on one side must be H + GY apart vertically
        var base = d === 1 ? R0 : R[d - 1] + W + GX, need = 0;
        ['ans', 'act'].forEach(function (sd) { var ring = vis.filter(function (n) { return n.depth === d && n.side === sd; }).map(function (n) { return Math.sin(n.ang); }).sort(function (a, b) { return a - b; });
          for (var i = 1; i < ring.length; i++) { var gap = ring[i] - ring[i - 1]; if (gap > 1e-9) need = Math.max(need, (H + GY) / gap); } });
        R[d] = Math.max(base, need);
      }
      function place() { placed.forEach(function (n) { var r = R[n.depth], cx = r * Math.cos(n.ang), cy = r * Math.sin(n.ang); n.w = W; n.h = H; n.x = cx >= 0 ? cx : cx - W; n.y = cy - H / 2; n.r = r; }); }
      function overlaps() { var c = 0; for (var i = 0; i < placed.length; i++) for (var j = i + 1; j < placed.length; j++) if (boxesOverlap(placed[i], placed[j], 0, 0)) c++;
        var box = { x: -BW / 2, y: -BH / 2, w: BW, h: BH }; placed.forEach(function (n) { if (boxesOverlap(n, box, 0, 0)) c++; }); return c; }
      place(); bad = overlaps();
      while (bad && it < 60) { it++; for (var d2 = 1; d2 <= maxD; d2++) R[d2] = R[d2] * 1.05; for (var d3 = 2; d3 <= maxD; d3++) R[d3] = Math.max(R[d3], R[d3 - 1] + W + GX); place(); bad = overlaps(); }   // fallback only
      var bb = { x0: -BW / 2, y0: -BH / 2, x1: BW / 2, y1: BH / 2 }; placed.forEach(function (n) { bb.x0 = Math.min(bb.x0, n.x); bb.y0 = Math.min(bb.y0, n.y); bb.x1 = Math.max(bb.x1, n.x + n.w); bb.y1 = Math.max(bb.y1, n.y + n.h); });
      var cands = placed.filter(function (n) { return n.cand; }).sort(function (a, b) { return (a.side === b.side ? 0 : a.side === 'ans' ? -1 : 1) || a.y - b.y; });
      log('§NL_TAB layout nodes=' + placed.length + ' rings=' + maxD + ' radii=' + R.slice(1).map(function (x) { return Math.round(x); }).join('/') + ' grow_steps=' + it + ' overlaps=' + bad + ' cands=' + cands.length);
      return { nodes: placed, R: R, overlaps: bad, steps: it, bbox: bb, cands: cands, box: { w: BW, h: BH } };
    }
    // ── G17 (1d): weight as GLOW — the open nodes whose element set holds a touched element; share = touched / the node's own count ──
    function whereOf(d) {
      if (!d) return null; var sql = String(d.guidSql || d.countSql || d.sql || ''), ps = d.guidSql ? (d.guidParams || []) : d.countSql ? (d.countParams || []) : (d.params || []);
      if (!/\bFROM elements_meta\b/i.test(sql) || /\bUNION\b/i.test(sql)) return null;
      var m = /\bWHERE\b([\s\S]*?)(?=\bGROUP BY\b|\bORDER BY\b|\bLIMIT\b|$)/i.exec(sql); if (!m) return { sql: '1=1', params: [] };
      if (sql.slice(0, m.index).indexOf('?') >= 0) return null;
      var w = m[1].trim(), n = (w.match(/\?/g) || []).length; return { sql: w, params: ps.slice(0, n) };
    }
    async function setGuidsOf(nodes) {   // one settle for every node's element list (cached on the node)
      var todo = nodes.filter(function (n) { return n.q && !n._guids; }); if (!todo.length) return;
      var ctx = ctxMap(), plans = todo.map(function (n) { return whereOf(D.decode(n.q, ctx)); });
      var r = await settle(function (exec) { return plans.map(function (w) { if (!w) return null; var x = exec('SELECT guid FROM elements_meta WHERE ' + w.sql, w.params); return x[0] ? x[0].values.map(function (v) { return String(v[0]); }) : []; }); });
      todo.forEach(function (n, i) { n._guids = r.v[i] ? new Set(r.v[i]) : null; });
    }
    async function glow(touched, here) {   // touched: guids (array/Set) → [{node, hit, of, share}] for every visible node; ancestors of a lit node get path=true
      var T = touched instanceof Set ? touched : new Set((touched || []).map(String)); if (!S.tree || !T.size) return [];
      var vis = visibleOf(S.tree, here).filter(function (n) { return n.q && !n.off; }); await setGuidsOf(vis);
      var out = [], lit = new Set();
      vis.forEach(function (n) { if (!n._guids) return; var hit = 0; T.forEach(function (g) { if (n._guids.has(g)) hit++; }); if (!hit) return;
        out.push({ node: n, hit: hit, of: n._guids.size, share: hit / Math.max(1, n._guids.size) }); lit.add(n); });
      var paths = new Set(); lit.forEach(function (n) { for (var p = n.parent; p && !p.root; p = p.parent) if (!lit.has(p)) paths.add(p); });
      paths.forEach(function (p) { out.push({ node: p, path: true }); });
      log('§NL_TAB glow touched=' + T.size + ' lit=' + lit.size + ' paths=' + paths.size);
      return out;
    }
    // G17 (5): the ERP glow — a window lights when a table behind one of its tabs was touched by the run (kernel_ops parameters.table); share = the touched records / the window's own count.
    //   hit = the distinct touched records of its first-tab table when that table was touched, else of the touched tabs' tables; share is clamped to 1 (a new record is not in the count yet).
    async function glowErp(f, here) {
      if (!S.tree || !f || !f.recs) return [];
      var vis = visibleOf(S.tree, here).filter(function (n) { return n.win; }), out = [], lit = new Set();
      vis.forEach(function (n) {
        var first = n.first && f.recs[n.first] ? f.recs[n.first].size : 0, hit = first;
        if (!hit) n.tabs.forEach(function (t) { if (f.recs[t]) hit += f.recs[t].size; });
        if (!hit) return; var of = n.n != null ? n.n : 0;
        out.push({ node: n, hit: hit, of: Math.max(of, hit), share: Math.min(1, hit / Math.max(1, of)) }); lit.add(n);
      });
      var paths = new Set(); lit.forEach(function (n) { for (var p = n.parent; p && !p.root; p = p.parent) if (!lit.has(p)) paths.add(p); });
      paths.forEach(function (p) { out.push({ node: p, path: true }); });
      log('§NL_TAB glow erp tables=' + Object.keys(f.recs).length + ' lit=' + lit.size + ' paths=' + paths.size);
      return out;
    }
    async function glowFor(node, here) {   // an action node → what it touches: an offshoot acts on its answer's set (known before it runs); a feature → its measured footprint
      if (!node) return [];
      if (S.kind === 'erp') { if (!node.act) return []; var fe = await footCaptureErp(node.act, true) || footprintOf(node.act); return fe && fe.recs ? glowErp(fe, here) : []; }   // read again from the click: a process confirms in its own dialog after it
      if (node.off && node.parent && node.parent.q) { await setGuidsOf([node.parent]); return node.parent._guids ? glow(node.parent._guids, here) : []; }
      if (node.act) { var f = footprintOf(node.act); return f && f.guids.length ? glow(f.guids, here) : []; }
      return [];
    }
    function snap(heard) {   // voice prototype: the heard line → the nearest list-2 item; nothing outside the list is accepted
      var h = words(heard); if (!h.length) return null;
      var sc = flat().map(function (t) { var w = words(t), hit = 0; w.forEach(function (x) { if (h.some(function (y) { return y === x || near1(x, y); })) hit++; }); return { t: t, s: hit / Math.max(w.length, h.length) }; }).sort(function (a, b) { return b.s - a.s; });
      return sc[0] && sc[0].s >= 0.6 && sc[0].s > (sc[1] ? sc[1].s : 0) ? sc[0].t : null;
    }
    function close() { if (helloTimer) clearTimeout(helloTimer); pending.forEach(function (p) { clearTimeout(p.t); }); pending.clear(); if (ch && ch.close) ch.close(); }

    return { S: S, on: function (f) { subs.push(f); }, start: start, useLocal: useLocal, setFeatures: setFeatures, features: function () { return FEAT; },
      ask: ask, pickFeature: pickFeature, select: select, askInApp: askInApp, settle: settle, rows: rows,
      l2: l2, flat: flat, narrow: narrow, subsetOk: subsetOk, isAct: isAct, countsOf: countsOf, bandHue: bandHue, headsUp: headsUp, health: health,
      mapRoot: mapRoot, grow: grow, locate: locate, clearFocus: function () { S.focus = null; }, keyFor: keyFor, unfold: unfold, offshoots: offshoots, openSet: openSet, durOf: durOf, consequenceOf: consequenceOf,
      sentenceOf: sentenceOf, sayOf: sayOf, choicesNow: choicesNow,   // G18 (2)(5) / NL_VOICE Part C
      visibleOf: visibleOf, layout: layout, glow: glow, glowFor: glowFor, glowErp: glowErp, footprintOf: footprintOf, footCounts: footRead, treeReady: function () { return S.treeReady; }, treeIndex: function () { return S.treeIdx; }, trailPush: trailPush, trailKeys: function () { return S.trail.map(function (t) { return t.key; }).filter(Boolean); },
      snap: snap, ctxNow: ctxNow, close: close, setControl: setControl, isCtl: isCtl, ctlText: ctlText, controlNodes: function () { return S.ctlBy ? Array.from(S.ctlBy.values()) : []; }, controlsReady: function () { return S.ctlReady; }, _cacheSize: function () { return cache.size; } };
  }
  var api = { create: create, keyOf: keyOf, setKey: setKey, lenClass: lenClass, CONSEQ: CONSEQ, plural: plural, human: human, parseTrail: parseTrail, trailHash: trailHash, ESC: ESC, HL_CAP: HL_CAP, TOP: TOP, KEY_DBURL: KEY_DBURL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.NLCore = api;
})(typeof window !== 'undefined' ? window : null);
