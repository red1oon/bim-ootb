#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-INSERT-OPENING (pure node, REAL Duplex): §INSERT-WITH-OPENING (prompts/SPEC_DAGEVU_SLIDE.md §8) — a COPY of an
 * authored window is planned into another wall with its own authored opening box cut through that wall, as two ops for ONE gesture.
 * Read the log after every run — exit code alone is not evidence.
 *
 * ISSUE: the Modeller could cut a hole (bCut, a 40 % box at the wall's middle) and could insert a catalog part, but it could not put a
 * real door/window INTO a wall with ITS OWN opening — the main "assemble, don't draw" move of §STRATEGY-ASSEMBLE-HANDOFF (queue item d).
 * Substrate: modeller/Duplex_ARC.db + the SERVED Duplex_geo.db + modeller/patches/Duplex_ARC.db.sql (the slide patch gives every Duplex
 * door/window its authored opening as a GEOM_CUT tied to it — the box this feature copies). Planner: bonsai_itemdrag.planInsertWithOpening.
 *
 * CLAIMS (each names what it proves; N from the data):
 *   I1 PLAN       — the source window planned into every cuttable Duplex wall at the wall's middle: each result is ok or a named refusal
 *                   (counts logged); ≥1 ok (else INCONCLUSIVE — nothing to judge below).
 *   I2 OPS        — every ok plan = exactly [GEOM_INSERT, GEOM_CUT]; the insert's params == the source's except placement + provenance;
 *                   the cut's parent = the target, slide.fillingFid = nextId (the copy's own row id).
 *   I3 BOX        — every planned void lies inside the target along the wall and in height, spans the target's full thickness, keeps the
 *                   source opening's along-width and height and its sill above the host base (≤1e-9 m).
 *   I4 FOLD       — the copy, folded by the PRODUCTION foldInsert, lands its AABB centre on the planned centre (≤1e-5 m, float32 mesh) and
 *                   its thin plan axis on the target's thin axis (a cross wall gets the +90° copy).
 *   I5 REFUSE     — named refusals with 0 ops: a slab target (target-not-wall) · a pick at the source's own opening (overlaps-opening) ·
 *                   a pick at a wall end (off-wall) · a wall as the source (source-not-door-window) · the source on MAIN's substrate, i.e.
 *                   without the slide patch (source-no-opening) — the red control: no authored opening box, nothing is cut.
 */
'use strict';
var fs = require('fs'), path = require('path');
global.window = global.window || {};
var _nodeFetch = global.fetch; global.fetch = undefined;
global.location = { href: 'http://localhost/' };
if (typeof global.crypto === 'undefined') global.crypto = require('crypto').webcrypto;
var ROOT = path.join(__dirname, '..');
var ArcEditable = require(path.join(ROOT, 'arc_editable.js'));
var ItemDrag = require(path.join(ROOT, 'bonsai_itemdrag.js'));
var CutMove = require(path.join(ROOT, 'cut_move.js'));
var GK = require(path.join(ROOT, 'grid_carry.js'));   // the guards' owner (SPEC_MOVE_GRID.md §14.3)
var kernelLoaded = false;
try { require(path.join(ROOT, 'bonsai_kernel.js')); kernelLoaded = !!(global.window.Bonsai && global.window.Bonsai.canCut); } catch (e) { kernelLoaded = false; }
require(path.join(ROOT, 'kernel_ops.js'));
require(path.join(ROOT, 'bonsai_library.js'));
var KernelOps = global.window.KernelOps, Library = global.window.Bonsai.library, Bonsai = global.window.Bonsai;
var initSqlJs = require(path.join(ROOT, 'lib', 'sql-wasm.js'));
var BLDG = process.env.INS_BLDG || 'Duplex';
var _SWO = fs.readFileSync(path.join(ROOT, 'str_walker_outliner.js'), 'utf8'), _GEO_BASE = (_SWO.match(/var GEO_BASE = '([^']+)'/) || [])[1];
async function geoFileFor(key) {   // the SAME object the live page fetches (witness_slide_real_wall.js pattern)
  var m = _SWO.match(new RegExp("key: '" + key + "',[^\\n]*?geoDb: '([^']+)',\\s*geoV: (\\d+)"));
  if (!m || !_GEO_BASE) return null;
  var dir = path.join(process.env.HOME, '.cache', 'bim-modeller-geo'); fs.mkdirSync(dir, { recursive: true });
  var fp = path.join(dir, 'v' + m[2] + '_' + m[1]);
  if (!fs.existsSync(fp) || fs.statSync(fp).size < 1024) {
    var res = await _nodeFetch(_GEO_BASE + m[1] + '?v=' + m[2]), buf = Buffer.from(await res.arrayBuffer());
    if (!res.ok || buf.slice(0, 15).toString() !== 'SQLite format 3') return null;
    fs.writeFileSync(fp, buf);
  }
  return fp;
}
var pass = 0, fail = 0;
function chk(n, c, e) { if (c) { pass++; console.log('  ✅ ' + n + (e ? '  ' + e : '')); } else { fail++; console.log('  ❌ ' + n + (e ? '  ' + e : '')); } }
function j(x) { return JSON.stringify(x); }
function bboxOf(p) { var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (var i = 0; i < p.length; i += 3) for (var k = 0; k < 3; k++) { if (p[i + k] < mn[k]) mn[k] = p[i + k]; if (p[i + k] > mx[k]) mx[k] = p[i + k]; } return [mn[0], mx[0], mn[1], mx[1], mn[2], mx[2]]; }
function applyPatch(db, sql) {
  var st = [], buf = [];
  sql.split('\n').forEach(function (ln) { if (!ln.trim().length || /^\s*--/.test(ln)) return; buf.push(ln); if (/;\s*$/.test(ln)) { st.push(buf.join('\n')); buf = []; } });
  st.forEach(function (s) { try { db.run(s); } catch (e) { console.log('  §PATCH_STMT_FAIL ' + (e && e.message)); } });
}

initSqlJs({ wasmBinary: fs.readFileSync(path.join(ROOT, 'lib', 'sql-wasm.wasm')) }).then(async function (SQL) {
  console.log('═══ W-INSERT-OPENING — a copy of a real window into a real wall, with its own opening (node, ' + BLDG + ', §8) ═══');
  if (typeof ItemDrag.planInsertWithOpening !== 'function') { console.log('W-INSERT-OPENING: INCONCLUSIVE — bonsai_itemdrag.planInsertWithOpening does not exist (main before §8); nothing judged'); process.exit(2); }
  var geoPath = await geoFileFor(BLDG);
  if (!geoPath) { console.log('W-INSERT-OPENING: INCONCLUSIVE — served geo db not fetched'); process.exit(2); }
  var geoDb = new SQL.Database(fs.readFileSync(geoPath)), bytes = fs.readFileSync(path.join(ROOT, BLDG + '_ARC.db'));
  var patchSql = fs.readFileSync(path.join(ROOT, 'patches', BLDG + '_ARC.db.sql'), 'utf8');
  var mark = patchSql.indexOf('-- ' + BLDG + '_ARC.db §SLIDE-REAL-WALLS Phase B');

  async function world(sql, tag) {   // the REAL seedArc on a fresh op-log → the planner's ctx, read exactly as the browser lifecycle reads it
    var db = new SQL.Database(new Uint8Array(bytes)); applyPatch(db, sql);
    var oplog = new SQL.Database();
    var commitGroup = function (opsArray, gid) { return KernelOps.commitGroup(oplog, opsArray, { gid: gid, baseTs: 1700000000000 }); };
    var seed = await ArcEditable.seedArc(db, { geoDb: geoDb, registerGeometry: function (a) { Library.registerRealGeometry(a); }, commitGroup: commitGroup, building: BLDG });
    var fbg = seed.bridge.fidByGuid, ins = {}, cls = {}, box = {}, pl = {};
    seed.ops.forEach(function (o) { var f = fbg[o.outputGuid]; if (f == null) return; ins[f] = o.params; cls[f] = o.params.ifc_class; pl[f] = o.params.placement;
      try { box[f] = bboxOf(Library.foldInsert({ id: +f, op_type: 'GEOM_INSERT', parameters: o.params }, null).positions); } catch (e) { } });
    var cuts = (seed.slideCutOps || []).map(function (c, i) { return { id: seed.slideCutIds[i], op_type: 'GEOM_CUT', parent: c.params.parent, parameters: c.params }; });
    var maxId = oplog.exec('SELECT COALESCE(MAX(id),0) FROM kernel_ops')[0].values[0][0];
    console.log('  §INSOPEN world=' + tag + ' inserts=' + Object.keys(ins).length + ' cuts=' + cuts.length + ' maxId=' + maxId);
    return { ins: ins, cls: cls, box: box, pl: pl, cuts: cuts, nextId: maxId + 1,
      ctx: function (src, tgt, pick) { return { sourceFid: src, insertOps: ins, classByFid: cls, boxByFid: box, cutOps: cuts, geomOps: cuts, targetFid: tgt, pick: pick,
        placementByFid: pl, canCut: function (f) { return kernelLoaded && ins[f] ? !!Bonsai.canCut({ id: +f, op_type: 'GEOM_INSERT', parameters: ins[f] }) : false; },
        nextId: maxId + 1, cutMove: CutMove, kinematics: GK }; } };
  }
  var W = await world(patchSql, 'patched');
  var thin = function (b) { return (b[1] - b[0]) < (b[3] - b[2]) ? 0 : 1; };
  // the source: the first IfcWindow (by fid) whose authored opening is a tied GEOM_CUT — read from the data, not chosen by hand
  var tied = {}; W.cuts.forEach(function (c) { tied[c.parameters.slide.fillingFid] = c; });
  // the source: the IfcDoor/IfcWindow with the NARROWEST tied authored opening (most walls can take it; ties → lowest fid) — read from the data
  var vw = function (c) { var hb = W.box[c.parameters.parent], k = thin(hb), a = 1 - k, v = c.parameters.void; return Math.abs(v.c2[a] - v.c1[a]); };
  var src = Object.keys(W.ins).map(Number).filter(function (f) { return ['IfcDoor', 'IfcWindow'].indexOf(W.cls[f]) >= 0 && tied[f]; })
    .sort(function (a, b) { return (vw(tied[a]) - vw(tied[b])) || (a - b); })[0];
  if (src == null) { console.log('W-INSERT-OPENING: INCONCLUSIVE — no window with a tied opening'); process.exit(2); }
  var sc = tied[src], sh = sc.parameters.parent, sv = sc.parameters.void, sb = W.box[sh];
  console.log('  §INSOPEN source ' + W.cls[src] + ' fid=' + src + ' host=' + sh + ' cut=' + sc.id + ' void=' + j(sv) + ' hostBox=' + j(sb.map(function (v) { return +v.toFixed(3); })));

  // ── I1 PLAN over every cuttable wall, picked at its middle ──
  var walls = Object.keys(W.ins).map(Number).filter(function (f) { return ItemDrag.HOST_CLASSES.WALL.indexOf(W.cls[f]) >= 0 && W.box[f] && W.ins[f] && kernelLoaded && Bonsai.canCut({ id: f, op_type: 'GEOM_INSERT', parameters: W.ins[f] }); });
  var plans = walls.map(function (f) { var b = W.box[f]; return { f: f, r: ItemDrag.planInsertWithOpening(W.ctx(src, f, [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2])) }; });
  var ok = plans.filter(function (p) { return p.r.ok; }), kinds = {};
  plans.forEach(function (p) { var k = p.r.ok ? 'ok' : p.r.refusal.kind; kinds[k] = (kinds[k] || 0) + 1; });
  console.log('  §INSOPEN plans walls=' + walls.length + ' ' + j(kinds));
  plans.filter(function (p) { return !p.r.ok; }).slice(0, 4).forEach(function (p) { console.log('    refused #' + p.f + ' ' + p.r.refusal.kind + ': ' + p.r.refusal.why); });
  chk('I1 PLAN: the source window planned into each of the ' + walls.length + ' cuttable walls at its middle — ok or a named refusal; ' + ok.length + ' ok',
    walls.length > 0 && ok.length > 0 && plans.every(function (p) { return p.r.ok || (p.r.refusal && p.r.refusal.kind && p.r.refusal.why); }), j(kinds));
  if (!ok.length) { console.log('W-INSERT-OPENING: INCONCLUSIVE past I1 — no wall took the copy'); process.exit(2); }

  // ── I2 OPS ──
  var i2 = ok.filter(function (p) {
    var o = p.r.ops; if (o.length !== 2 || o[0].op_type !== 'GEOM_INSERT' || o[1].op_type !== 'GEOM_CUT') return false;
    var a = JSON.parse(JSON.stringify(o[0].parameters)), b = JSON.parse(JSON.stringify(W.ins[src]));
    delete a.placement; delete a.provenance; delete b.placement; delete b.provenance; delete b.slideHost;
    return j(a) === j(b) && o[0].parameters.provenance === 'copy-of:' + src && String(o[1].parameters.parent) === String(p.f) && o[1].parameters.slide.fillingFid === W.nextId;
  });
  chk('I2 OPS: ' + i2.length + ' of ' + ok.length + ' plans = [GEOM_INSERT (the source\'s params, new placement), GEOM_CUT (parent = target, fillingFid = nextId ' + W.nextId + ')]', i2.length === ok.length);

  // ── I3 BOX ──
  var sk = thin(sb), sa = 1 - sk, sw = Math.abs(sv.c2[sa] - sv.c1[sa]), shz = Math.abs(sv.c2[2] - sv.c1[2]), sill = Math.min(sv.c1[2], sv.c2[2]) - sb[4];
  var i3 = ok.filter(function (p) {
    var t = W.box[p.f], k = thin(t), a = 1 - k, v = p.r.void, lo = [Math.min(v.c1[0], v.c2[0]), Math.min(v.c1[1], v.c2[1]), Math.min(v.c1[2], v.c2[2])], hi = [Math.max(v.c1[0], v.c2[0]), Math.max(v.c1[1], v.c2[1]), Math.max(v.c1[2], v.c2[2])];
    return lo[a] >= t[2 * a] - 1e-9 && hi[a] <= t[2 * a + 1] + 1e-9 && lo[2] >= t[4] - 1e-9 && hi[2] <= t[5] + 1e-3 &&
      Math.abs(lo[k] - t[2 * k]) < 1e-9 && Math.abs(hi[k] - t[2 * k + 1]) < 1e-9 && Math.abs((hi[a] - lo[a]) - sw) < 1e-9 && Math.abs((hi[2] - lo[2]) - shz) < 1e-9 && Math.abs((lo[2] - t[4]) - sill) < 1e-9;
  });
  chk('I3 BOX: ' + i3.length + ' of ' + ok.length + ' voids inside the target (along + height), through its full thickness, width ' + sw.toFixed(3) + ' / height ' + shz.toFixed(3) + ' / sill ' + sill.toFixed(3) + ' m kept', i3.length === ok.length);

  // ── I4 FOLD ──
  var rot90 = 0, i4 = ok.filter(function (p) {
    var P = p.r.ops[0].parameters, fb = bboxOf(Library.foldInsert({ id: W.nextId, op_type: 'GEOM_INSERT', parameters: P }, null).positions), c = [(fb[0] + fb[1]) / 2, (fb[2] + fb[3]) / 2, (fb[4] + fb[5]) / 2];
    if (p.r.rotDeg) rot90++;
    var d = Math.max(Math.abs(c[0] - p.r.centre[0]), Math.abs(c[1] - p.r.centre[1]), Math.abs(c[2] - p.r.centre[2]));
    p.dFold = d; return d <= 1e-5 && thin(fb) === thin(W.box[p.f]);
  });
  chk('I4 FOLD: ' + i4.length + ' of ' + ok.length + ' copies fold with their AABB centre on the planned centre (≤1e-5 m) and their thin axis on the target\'s (' + rot90 + ' of them turned +90°)',
    i4.length === ok.length, 'maxΔ=' + Math.max.apply(null, ok.map(function (p) { return p.dFold; })).toExponential(2));

  // ── I5 REFUSE ──
  var slab = Object.keys(W.ins).map(Number).filter(function (f) { return W.cls[f] === 'IfcSlab' && W.box[f]; })[0];
  var sc0 = [(sv.c1[0] + sv.c2[0]) / 2, (sv.c1[1] + sv.c2[1]) / 2, (sv.c1[2] + sv.c2[2]) / 2];
  var wEnd = ok[0].f, wb = W.box[wEnd], wa = 1 - thin(wb), endPick = [(wb[0] + wb[1]) / 2, (wb[2] + wb[3]) / 2, 0]; endPick[wa] = wb[2 * wa + 1];
  var M = await world(patchSql.slice(0, mark), 'main-substrate');
  var cases = [
    { name: 'slab target', want: 'target-not-wall', r: ItemDrag.planInsertWithOpening(W.ctx(src, slab, [0, 0, 0])) },
    { name: 'pick at the source\'s own opening', want: 'overlaps-opening', r: ItemDrag.planInsertWithOpening(W.ctx(src, sh, sc0)) },
    { name: 'pick at a wall end', want: 'off-wall', r: ItemDrag.planInsertWithOpening(W.ctx(src, wEnd, endPick)) },
    { name: 'a wall as the source', want: 'source-not-door-window', r: ItemDrag.planInsertWithOpening(W.ctx(sh, wEnd, endPick)) },
    { name: 'source on main\'s substrate (no slide patch)', want: 'source-no-opening', r: ItemDrag.planInsertWithOpening(M.ctx(src, wEnd, [(wb[0] + wb[1]) / 2, (wb[2] + wb[3]) / 2, 0])) }
  ];
  cases.forEach(function (c) { console.log('    I5 ' + c.name + ' → ' + (c.r.ok ? 'OK (ops=' + c.r.ops.length + ')' : c.r.refusal.kind + ': ' + c.r.refusal.why)); });
  chk('I5 REFUSE: ' + cases.filter(function (c) { return !c.r.ok && c.r.refusal.kind === c.want && !c.r.ops; }).length + ' of ' + cases.length + ' bad gestures refused with their named kind, 0 ops (incl. the red control: main\'s substrate has no opening box to copy)',
    cases.every(function (c) { return !c.r.ok && c.r.refusal.kind === c.want && !c.r.ops; }));

  console.log('W-INSERT-OPENING (' + BLDG + '): ' + pass + ' PASS / ' + fail + ' FAIL');
  process.exit(fail ? 1 : 0);
}).catch(function (e) { console.error('WITNESS ERROR', e && e.stack || e); process.exit(1); });
