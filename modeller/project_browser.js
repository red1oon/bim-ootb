// SPDX-License-Identifier: MIT
// project_browser.js — §PROJECT_BROWSER the Outliner as Revit's Project Browser (prompts/SPEC_REVIT_LENS.md §4e — Witness: W-PROJECT-BROWSER). Read the log after every run.
// While the ribbon is on, the Outliner carries four more branches around the building's own tree: Views, Schedules, Sheets, Families. Loaded with the ribbon, never before.
// Every row opens something the Modeller already has (its section cut, its Iso / Top, its schedule, its drawings panel, its selection): no second way of doing any of them, no row in the log.
// A branch with nothing in it is not shown.
(function () {
  'use strict';
  var TAG = '§PROJECT_BROWSER', on = false, say = function () {}, storeys = null, fams = null, last = '';
  var B = function () { return window.Bonsai; }, O = function () { return window.Bonsai.outliner; };
  var near = function (a, b) { return a != null && b != null && Math.abs(a - b) < 1e-6; };

  // ── what there is to open ──
  /** The building's levels that have a height, lowest first: the levels written here, then the file's storeys not yet written as one. [{ id, name, z }] */
  function levels() {
    var LG = window.LevelGeom, DP = window.DesignerParam, buf = window.__dwBuf || null; if (!LG || !DP) return [];
    if (!storeys || storeys.buf !== buf) {
      var list = [], db = null;
      if (buf) try { db = new window.SQL.Database(new Uint8Array(buf)); list = LG.modelStoreys(db).list; } catch (e) { console.warn(TAG + ' storeys not read: ' + e.message); } finally { if (db) db.close(); }
      storeys = { buf: buf, list: list };
    }
    var rows = LG.levels(DP.liveOps()), written = {}; rows.forEach(function (L) { if (L.source && L.source.guid) written[L.source.guid] = 1; });
    return rows.map(function (L) { return { id: L.key, name: L.name, z: L.z }; })
      .concat(storeys.list.filter(function (s) { return !written[s.guid]; }).map(function (s) { return { id: s.guid, name: s.name, z: s.z }; })).sort(function (a, b) { return a.z - b.z; });
  }
  /** Every view the project has: { id, group, name, mode, z, from }. mode and z are the section cut's own, from is Bonsai.lookFrom's word. */
  function views() {
    var drawn = B().group().children.length > 0, V = [];
    var L = drawn ? levels() : []; L.forEach(function (l) { V.push({ id: 'v|plan|' + l.id, group: 'Floor Plans', name: l.name, mode: 'plan', z: l.z, from: 'Top' }); });
    if (drawn && !L.length) V.push({ id: 'v|plan', group: 'Floor Plans', name: 'Plan', mode: 'plan', z: null, from: 'Top' });   // no height stated: the cut's own floor, where most parts stand
    V.push({ id: 'v|3d', group: '3D Views', name: '3D', mode: 'off', from: 'Iso' }, { id: 'v|top', group: '3D Views', name: 'Top', mode: 'off', from: 'Top' });
    if (drawn) V.push({ id: 'v|x', group: 'Sections', name: 'Section X', mode: 'x', from: 'X' }, { id: 'v|y', group: 'Sections', name: 'Section Y', mode: 'y', from: 'Y' });
    return V;
  }
  /** Is this view the one on the screen? Read from the section cut and the direction, not remembered. */
  function isOpen(v) { var S = window.SectionPlane, mode = S ? S.mode : 'off'; return B().looking === v.from && mode === v.mode && (v.mode !== 'plan' || v.z == null || near(S.value, S.planAt(v.z))); }
  /** Families as the parts' names state them, and the types written in this project: class → family → type → { guids, fids }. */
  function families() {
    var T = window.BOMTree, DP = window.DesignerParam, parts = window.BOMTreeOutliner.parts(), I = DP ? DP.index(DP.liveOps()) : null;
    if (fams && fams.parts === parts && fams.index === I) return fams;
    var root = {}, byId = {}, named = 0;
    var type = function (cls, p) {
      var c = String(cls).replace(/^Ifc/, '').replace(/(StandardCase|Type|Style)$/, ''), id = 'f|' + JSON.stringify([c, p.family, p.type]), C = root[c] || (root[c] = {}), F = C[p.family] || (C[p.family] = {});
      return byId[id] || (byId[id] = F[p.type] = { id: id, name: p.type || p.family, guids: [], fids: [] });
    };
    parts.forEach(function (e) { var p = T.partName(e.name); if (!p.family) return; named++; type(e.cls, p).guids.push(e.guid); });
    if (I) I.defs.forEach(function (row, key) { var d = DP.typeEffective(key, DP.liveOps()), p = d && T.partName(d.name); if (p && p.family) (I.inst.get(key) || []).forEach(function (f) { type(d.cls, p).fids.push(+f); }); });
    var up = function (o) { return Object.keys(o).sort(); }, size = function (t) { return t.guids.length + t.fids.length; };
    var row = function (t) { return { id: t.id, kind: 'nav', label: t.name, sub: '(' + size(t) + ')' }; };
    var nodes = up(root).map(function (c) { return { id: 'f|' + c, kind: 'nav', label: c, sub: '', children: up(root[c]).map(function (f) {
      var F = root[c][f], k = up(F); return k.length === 1 && !k[0] ? row(F['']) : { id: 'f|' + c + '|' + f, kind: 'nav', label: f, sub: '', children: k.map(function (t) { return row(F[t]); }) }; }) }; });
    console.log(TAG + ' families types=' + Object.keys(byId).length + ' named=' + named + ' of ' + parts.length + ' parts');
    return fams = { parts: parts, index: I, nodes: nodes, byId: byId, named: named };
  }
  function sheets() { var U = window.DxfImportUI, b = document.getElementById('b-2d'); return U && U.state.sheets && b && b.style.display !== 'none' ? U.state.sheets : []; }

  // ── opening one ──
  async function look(id) {
    var v = views().find(function (x) { return x.id === id; }); if (!v) return;
    if (v.mode !== 'off' || window.SectionPlane) { var S = await B().sectionLib(), r = S.set(v.mode, v.mode === 'plan' && v.z != null ? S.planAt(v.z) : null); if (!r.ok) return console.warn(TAG + ' FAIL view=' + v.name + ' reason=' + r.reason); }
    B().lookFrom(v.from); say(v.group + ': ' + v.name); seen(); console.log(TAG + ' view=' + v.name + ' cut=' + v.mode + (v.mode === 'plan' ? ' z=' + window.SectionPlane.value : '') + ' from=' + v.from);
  }
  function pick(id) {
    var t = families().byId[id]; if (!t) return; var by = window.__arcFidByGuid || {}, held = window.__arcAnchorGuids;
    var ids = t.fids.concat(t.guids.filter(function (g) { return by[g] != null && !(held && held.has(g)); }).map(function (g) { return +by[g]; })), n = t.fids.length + t.guids.length;
    B().selectMany(ids); say(t.name + ': ' + ids.length + ' selected' + (ids.length < n ? ', ' + (n - ids.length) + ' cannot be selected here' : '')); console.log(TAG + ' type=' + t.name + ' selected=' + ids.length + ' of ' + n);
  }
  /** 's|all' = the whole building's list; 's|c|Doors' = one category (SPEC_REVIT_LENS.md §14). */
  async function schedule(id) { var S = await B().scheduleLib(), c = id.indexOf('s|c|') === 0 ? id.slice(4) : null; if (!S.open || S.category !== c) await S.show(c); console.log(TAG + ' schedule open=' + S.open + ' category=' + (c || 'all')); }
  function schedules() {
    var SC = window.ScheduleCategory, L = [{ id: 's|all', kind: 'nav', label: 'Doors, windows and walls', sub: '' }]; if (!SC) return L;
    if (!SC.ready) { SC.load().then(function () { if (on) O().refresh(); }, function (e) { console.warn(TAG + ' categories not read: ' + e.message); }); return L; }   // another building was opened
    return L.concat(SC.categories().map(function (c) { return { id: 's|c|' + c.name, kind: 'nav', label: c.name, sub: '(' + c.n + ')' }; }));
  }
  function drawings() { var U = window.DxfImportUI; if (U.state.closed) U.togglePanel(); console.log(TAG + ' drawings shown=' + !U.state.closed); }

  var byGroup = function (V) { var G = []; V.forEach(function (v) { var g = G.find(function (x) { return x.label === v.group; }); if (!g) G.push(g = { id: 'v|' + v.group, kind: 'nav', label: v.group, sub: '', children: [] }); g.children.push({ id: v.id, kind: 'nav', label: v.name, sub: isOpen(v) ? 'open' : '' }); }); return G; };
  var open = function (f) { return function (id) { Promise.resolve(f(id)).catch(function (e) { say('Did not open: ' + e.message); console.warn(TAG + ' FAIL id=' + id + ' ' + e.message); }); }; };
  var VIEWS = { key: 'views', label: 'Views', nav: true, tree: function () { return byGroup(views()); }, onOpen: open(look) };
  var AFTER = [
    { key: 'schedules', label: 'Schedules', nav: true, tree: schedules, onOpen: open(schedule) },
    { key: 'sheets', label: 'Sheets', nav: true, hideWhenEmpty: true, tree: function () { return sheets().map(function (s, i) { return { id: 'd|' + i, kind: 'nav', label: s.name, sub: s.role || '' }; }); }, onOpen: open(drawings) },
    { key: 'families', label: 'Families', nav: true, hideWhenEmpty: true, tree: function () { return families().nodes; }, onOpen: open(pick) }];

  /** Another button may have changed the view, or drawings were opened: mark the right row, show the branch. */
  function seen() { if (!on) return; var v = views().find(isOpen), now = (v ? v.id : '') + ' ' + sheets().length; if (now !== last) { last = now; O().refresh(); } }
  /** Put the branches in, or take them out: the Outliner's own list, in its own order. */
  async function show(v, stat) {
    if (stat) say = stat; if (v === on) return; on = v;
    if (v) await Promise.all([B().wallGeom(), B().paramLib(), B().scheduleLib()]).catch(function (e) { console.warn(TAG + ' levels or categories not read: ' + e.message); });   // who reads a level's height, who counts a category
    if (on !== v) return;
    var cats = O()._categories.filter(function (c) { return !c.nav; }), tree = cats.find(function (c) { return c.key === 'bomtree'; });
    if (tree) { tree.ownLabel = tree.ownLabel || tree.label; tree.label = v ? 'Levels' : tree.ownLabel; }
    O()._categories = v ? [VIEWS].concat(tree || [], AFTER, cats.filter(function (c) { return c !== tree; })) : cats;
    if (v && O()._collapsed['tcat|families'] == null) O()._collapsed['tcat|families'] = true;   // long: folded until it is asked for
    var t = document.getElementById('bo-title'); if (t) t.textContent = v ? 'PROJECT BROWSER' : 'OUTLINER';
    last = ''; O().refresh(); console.log(TAG + ' ' + (v ? 'on views=' + views().length + ' levels=' + levels().length + ' sheets=' + sheets().length : 'off'));
  }
  window.ProjectBrowser = { show: show, seen: seen, views: views, families: families, get on() { return on; } };
})();
