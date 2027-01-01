// bonsai_ifc.js — Bonsai IFC export: the authored signed op-log -> a standards IFC4 file via web-ifc.
// prompts/BONSAI_KERNEL_RESEARCH.md Item 3(c). Completes author -> sign -> EXPORT: each GEOM feature in
// the op-log becomes a real IFC product. GEOM_EXTRUDE_POLY -> IfcWall + IfcArbitraryClosedProfileDef
// (the solved sketch polygon) extruded; GEOM_CUT -> IfcOpeningElement (the void prism) + IfcRelVoidsElement
// linking it to the parent wall. The W-KERNEL-WEBIFC round-trip (proven headless) is now driven from the
// in-viewer model. HONEST SCOPE: geometry envelope + wall/opening shell + voids relation; Psets, materials,
// owner history, full spatial containment and styling are dropped by design (web-ifc CAN write them).
(function () {
  'use strict';
  const TAG = '§IFC';
  const _base = (typeof document !== 'undefined' && document.currentScript) ? document.currentScript.src : location.href;
  const GUID_AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_$';
  function _guid0(n) {                        // deterministic 22-char IfcGloballyUniqueId (no Math.random), UNIQUE per n
    // Bug fixed 2026-10-18: the old LCG took x % 64 (its LOW bits have period 64), so at most 64 distinct ids existed: a 457-product export
    // had 64 duplicated GlobalIds and the extractor collapsed products. Now: the last 6 chars ARE n (base-64, unique for n < 2^36), the first
    // char is 0-3 (IFC compressed-GUID rule), the middle 15 chars are mixed from n (high bits, murmur finalizer).
    let h = (n + 1) >>> 0; h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    let s = GUID_AB[52 + ((h >>> 30) & 3)];
    for (let i = 1; i < 16; i++) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; s += GUID_AB[h >>> 26]; }
    let m = n; const t = []; for (let i = 0; i < 6; i++) { t.unshift(GUID_AB[m % 64]); m = Math.floor(m / 64); }
    return s + t.join('');
  }

  // §M3B-CARRY: GlobalIds of the opened building's carried non-ARC rows (kept verbatim on their products). The writer's counter ids (n = 0,1,2 ...) were also what the earlier export used, so a counter id can equal a carried
  // one; guid(n) then moves to n + 2^30*j (still deterministic, still unique), never onto a carried id. Null outside build() with carried rows = byte-identical to before.
  let _reserved = null;
  function guid(n) { let g = _guid0(n); if (_reserved && _reserved.has(g)) { let k = n; do { k += 1073741824; g = _guid0(k); } while (_reserved.has(g)); } return g; }

  // ── GEOM_ARRAY export mapping (prompts/BONSAI_ARRAY_PATTERN_SPEC.md Task 5) ────────────────────────
  // NON-INVENT, corrected 2026-07-07 per the spec's own "2026-07-07 Research finding": IfcElementAssembly
  // (+ IfcRelAggregates) is COMPOSITIONAL only (trusses/frames/slab-fields — a designed sub-system), NOT
  // how real IFC exporters represent repetition — confirmed via a cited OSArch/IfcOpenShell community
  // discussion: "IFC doesn't support 'arrays' ... the number of IfcBeam elements in the file IS the
  // number of beams." So an array's N instances export as N INDEPENDENT IfcMember occurrences (no fake
  // "IfcArray" grouping entity — IFC has none), all sharing ONE IfcMemberType via IfcRelDefinesByType
  // (the real IFC typing relationship — cheap, correct, and expresses "these N came from the same
  // template" without misusing an aggregation relationship). Where instances are geometrically IDENTICAL
  // (no formula), their geometry is further shared via ONE IfcRepresentationMap + per-instance
  // IfcMappedItem (the standard IFC "block insert" reuse pattern) instead of N duplicated B-reps; a
  // formula-varied array can't share geometry (the shapes differ), so each instance keeps its own
  // full ExtrudedAreaSolid representation — still typed by the same shared IfcMemberType.
  const _arrayDeltas = (P, count) => {
    const out = [];
    if (P.mode === 'along_curve') {
      const pts = P.curve; const seglen = []; let total = 0;
      for (let k = 0; k < pts.length - 1; k++) { const d = Math.hypot(pts[k+1][0]-pts[k][0], pts[k+1][1]-pts[k][1], pts[k+1][2]-pts[k][2]); seglen.push(d); total += d; }
      const at = (s) => { let acc = 0; for (let k = 0; k < seglen.length; k++) { if (s <= acc + seglen[k] || k === seglen.length - 1) { const t = seglen[k] > 0 ? (s - acc) / seglen[k] : 0; const a = pts[k], b = pts[k+1]; return [a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1]), a[2]+t*(b[2]-a[2])]; } acc += seglen[k]; } return pts[pts.length-1]; };
      const p0 = pts[0];
      for (let i = 0; i < count; i++) { const s = count > 1 ? (i/(count-1))*total : 0; const p = at(s); out.push({ dx: p[0]-p0[0], dy: p[1]-p0[1], dz: p[2]-p0[2] }); }
    } else {
      const axis = P.axis || [1,0,0]; const al = Math.hypot(axis[0],axis[1],axis[2]) || 1;
      const ux = axis[0]/al, uy = axis[1]/al, uz = axis[2]/al, sp = P.spacing != null ? P.spacing : 1;
      for (let i = 0; i < count; i++) out.push({ dx: ux*sp*i, dy: uy*sp*i, dz: uz*sp*i });
    }
    return out;
  };
  const _getPath = (obj, path) => path.split('.').reduce((o, k) => (o && typeof o === 'object') ? o[k] : undefined, obj);
  // Same whitelisted grammar as bonsai_kernel_worker.js's evalFormula — never eval()/Function(). Kept as
  // an independent copy (host context vs. worker context share no module scope in this codebase's pattern).
  const _evalFormula = (expr, vars) => {
    const s = String(expr == null ? '' : expr);
    if (!/^[0-9.+\-*/()\s a-zA-Z_]*$/.test(s)) throw new Error('GEOM_ARRAY formula: illegal character');
    let pos = 0; const peek = () => s[pos]; const skip = () => { while (pos < s.length && /\s/.test(s[pos])) pos++; };
    function pExpr() { skip(); let v = pTerm(); for (;;) { skip(); const c = peek(); if (c === '+') { pos++; v += pTerm(); } else if (c === '-') { pos++; v -= pTerm(); } else break; } return v; }
    function pTerm() { skip(); let v = pFactor(); for (;;) { skip(); const c = peek(); if (c === '*') { pos++; v *= pFactor(); } else if (c === '/') { pos++; v /= pFactor(); } else break; } return v; }
    function pFactor() { skip(); if (peek() === '-') { pos++; return -pFactor(); } if (peek() === '+') { pos++; return pFactor(); }
      if (peek() === '(') { pos++; const v = pExpr(); skip(); if (peek() !== ')') throw new Error('GEOM_ARRAY formula: expected )'); pos++; return v; }
      const nm = /^[0-9]*\.?[0-9]+/.exec(s.slice(pos)); if (nm) { pos += nm[0].length; return parseFloat(nm[0]); }
      const im = /^[a-zA-Z_][a-zA-Z0-9_]*/.exec(s.slice(pos)); if (im) { pos += im[0].length; if (!(im[0] in vars)) throw new Error('GEOM_ARRAY formula: unknown identifier ' + im[0]); return vars[im[0]]; }
      throw new Error('GEOM_ARRAY formula: unexpected token'); }
    const r = pExpr(); skip(); if (pos !== s.length) throw new Error('GEOM_ARRAY formula: trailing input'); return r;
  };

  // §BOOT-WEIGHT (bim-compiler prompts/BROWSER_BOOT_WEIGHT.md move 1, W-BOOT-WEIGHT): the IFC parser (web-ifc-api-iife.js, 5.9 MB) is not a page tag;
  // it loads here on the first action that needs it (export, the reports, DXF export, Viewer-database export: each awaits Bonsai.ifc.lib()). Offline: still in sw.js LOCAL_LIBS.
  // Loader copied from viewer_db_export.js loadCore (one promise, cleared on error so a retry can load again).
  let _libP = null;
  function lib() {
    if (window.WebIFC) return Promise.resolve(window.WebIFC);
    if (_libP) return _libP;
    _libP = new Promise(function (res, rej) { const s = document.createElement('script'); s.src = new URL('../common/lib/web-ifc-api-iife.js?v=68415521', _base).href;
      s.onload = function () { console.log(TAG + ' web-ifc-api-iife.js loaded on first use'); res(window.WebIFC); };
      s.onerror = function () { _libP = null; console.warn(TAG + ' LOAD_FAIL web-ifc-api-iife.js'); rej(new Error('load failed web-ifc-api-iife.js')); }; document.head.appendChild(s); });
    return _libP;
  }

  const Ifc = {
    _api: null,
    lib,

    async _init() {
      if (this._api) return this._api;
      const WebIFC = await lib();
      const api = new WebIFC.IfcAPI();
      await api.Init((p) => new URL((p === 'web-ifc.wasm' ? '../common/lib/' : 'lib/') + p, _base).href);   // locate web-ifc.wasm next to the api
      this._api = api;
      console.log(TAG + ' web-ifc ready');
      return api;
    },

    // Build an IFC4 model from the op-log GEOM features; returns { bytes, walls, openings, rels }.
    // opts.carried (§M3B-CARRY, viewer_db_export.js): { ops: [{id,op_type,parameters,outputGuid,carried:{guid,name}}], skipDerivedClasses: Set } — the opened building's authored non-ARC bodies, folded for this export only.
    async build(opts) {
      const carried = (opts && opts.carried) || null;
      _reserved = carried && carried.ops.length ? new Set(carried.ops.map(o => o.carried.guid)) : null;
      try { return await this._build(carried); } finally { _reserved = null; }
    },
    async _build(carried) {
      const api = await this._init();
      const T = window.WebIFC;
      let ops = window.Bonsai.oplog._geomOps();            // [{id, op_type, parameters, parent}]
      // §PARAM (prompts/SPEC_DESIGNER_PARITY.md §3 — Witness: W-PARAM-EDIT P4): the file carries what the screen shows — each edited element is written
      // from its EFFECTIVE parameters (Bonsai.params, the one owner; a wall changed 3 → 3.2 m leaves as Depth 3.2), GEOM_PARAM rows are not products
      // §TYPE (SPEC_DESIGNER_PARITY.md §4 — Witness: W-TYPE-EDIT T4): a typed element is written from the same effective parameters (its type's values),
      // and its type leaves as one IfcWallType (+ layer set) per USED type, related to its instances by one IfcRelDefinesByType (written after the products)
      const _mk = window.Bonsai.markLib ? await window.Bonsai.markLib() : null, _mkOps = ops;   // §MARK (SPEC_REVIT_LENS.md §10.2): read from the log as it is, before its GEOM_PARAM rows are folded in
      let _types = null;
      if (ops.some(o => o.op_type === 'GEOM_PARAM' || o.op_type === 'GEOM_TYPE' || o.op_type === 'GEOM_TYPE_OVERRIDE' || o.op_type === 'GEOM_RETYPE' || o.op_type === 'GEOM_LEVEL_SET' || window.Bonsai._isSplit(o))) {   // §LEVEL: a wall up to a level is written at its effective height · §3b.2: a split wall at its effective end
        const DP = await window.Bonsai.paramLib(), n0 = ops.length, all = ops, I = DP.index(all);
        if (I.typed) _types = { DP, ops: all, I };
        ops = DP.resolveAll(ops); console.log(TAG + ' §PARAM export rows=' + (n0 - ops.length) + ' (written from the effective parameters; type rows ' + I.typeRows + ', typed elements ' + I.typed + ')');
      }
      ops = window.Bonsai.splitReorder(ops);   // §3b.2 SPLIT (SPEC_LEVELS_JOINS.md §3b.2): a hole a split moved is written on its new piece, after it (the worker's own order)
      // §WALL-XF (prompts/SPEC_DESIGNER_PARITY.md §1 IFC export, X0): the placement the fold applied to each worker solid (moves / rotations after
      // its row) and each cut's host placement at the cut, read from the worker's own fold (Bonsai.queryFeatures) — never re-derived here.
      // A solid with no entry was never moved: it is written exactly as before. A query that fails is logged and the rows are written raw (as before).
      // §SLAB/§ROOF (SPEC_DESIGNER_PARITY.md §2): a drawn floor / ceiling / roof is placed the same way (its ring / faces from roof_geom.js)
      const _drawn = (t) => t === 'GEOM_WALL' || t === 'GEOM_SLAB' || t === 'GEOM_ROOF' || t === 'GEOM_COLUMN' || t === 'GEOM_BEAM' || t === 'GEOM_STAIR';
      const _ownOps = ops, _xfFids = _ownOps.filter(o => _drawn(o.op_type) || o.op_type === 'GEOM_EXTRUDE_POLY' || o.op_type === 'GEOM_INSERT').map(o => o.id);
      let _XF = {}, _CUTAT = {}, _xfWhy = null;
      if (window.__dwBuf || _ownOps.some(o => _drawn(o.op_type))) await window.Bonsai.wallGeom();   // level_geom.js too: an opened building's storeys (§RT-STOREYS)
      if (_ownOps.some(o => _drawn(o.op_type) || o.op_type === 'GEOM_EXTRUDE_POLY' || o.op_type === 'GEOM_CUT') && window.Bonsai.queryFeatures) {
        try { const q = await window.Bonsai.queryFeatures(_xfFids.filter(f => _ownOps.some(o => o.id === f && o.op_type !== 'GEOM_INSERT')), { xf: true }, _ownOps); _XF = q.xf || {}; _CUTAT = q.cutAt || {}; }
        catch (e) { _xfWhy = String((e && e.message) || e); console.warn(TAG + ' §WALL-XF query failed (' + _xfWhy + ') — solids and openings are written at their rows\' raw coordinates'); }
      }
      if (carried && carried.ops.length) ops = ops.concat(carried.ops);   // after every ARC/walked insert, so a carried cut finds its host + filling products
      const _cutMoves = window.CutMove ? window.CutMove.netOverrides(ops) : null;   // §CUT-MOVE/§CUT-RESIZE: net void overrides (cut_move.js, one definition)
      if (!ops.length) throw new Error('nothing authored to export');
      const mID = api.CreateModel({ schema: 'IFC4', name: 'bonsai_model.ifc' });
      const len = v => api.CreateIfcType(mID, T.IFCLENGTHMEASURE, v);
      const real = v => api.CreateIfcType(mID, T.IFCREAL, v);
      const plm = v => api.CreateIfcType(mID, T.IFCPOSITIVELENGTHMEASURE, v);
      const label = v => api.CreateIfcType(mID, T.IFCLABEL, v);
      const pos1 = v => api.CreateIfcType(mID, T.IFCPOSITIVEINTEGER, v);   // §IFC-EXPORT-SEED: 1-based tessellation index
      const z3 = () => api.CreateIfcEntity(mID, T.IFCDIRECTION, [real(0), real(0), real(1)]);
      const x3 = () => api.CreateIfcEntity(mID, T.IFCDIRECTION, [real(1), real(0), real(0)]);
      const place3 = (o, x) => api.CreateIfcEntity(mID, T.IFCAXIS2PLACEMENT3D,
        api.CreateIfcEntity(mID, T.IFCCARTESIANPOINT, [len(o[0]), len(o[1]), len(o[2])]), z3(), x ? api.CreateIfcEntity(mID, T.IFCDIRECTION, [real(x[0]), real(x[1]), real(0)]) : x3());

      // §IFC-SPATIAL (prompts/DXF2BIM_MODELLER_LANE.md L3): IfcProject > IfcSite > IfcBuilding > IfcBuildingStorey, every
      // product contained. Until 2026-10-16 the file had NO spatial structure at all (no IfcProject), so it was not a valid IFC4
      // model. A product goes to a storey ONLY when its op carries parameters.storey (+ storey_elev); otherwise it is contained
      // in the building itself, never a guessed storey. Units: SI metre / square metre / cubic metre / radian.
      const enumOf = (E, v) => (T.IFC4 && T.IFC4[E] && T.IFC4[E][v]) || { type: 3, value: v };
      const siUnit = (ut, nm) => api.CreateIfcEntity(mID, T.IFCSIUNIT, enumOf('IfcUnitEnum', ut), null, enumOf('IfcSIUnitName', nm));
      // ── §EXPORT-SHAPE (prompts/MODELLER_EXPORT_ROUNDTRIP.md "C10 BUILD SPEC"; owner source_shape.js): an UNEDITED opened element leaves with the Body its source file stated
      // (kept at open by the P-X route), at its own placement; its openings go with it (the source Body is the unvoided shape). Everything else keeps the triangles below.
      // A building opened from a .db / a resident holds no source shapes: _src is null and this export is what it was.
      const _SS = typeof window !== 'undefined' ? window.SourceShape : null, _srcT0 = Date.now();
      const _src = (() => { if (!_SS || !window.__dwBuf || !window.SQL) return null; let d = null;
        try { d = new window.SQL.Database(new Uint8Array(window.__dwBuf)); return _SS.load(d); } catch (e) { console.log(TAG + ' §IFC-SRC-SHAPE load failed ' + e.message); return null; } finally { try { if (d) d.close(); } catch (e) { /* closed */ } } })();
      const _srcW = _src ? _SS.writer(api, mID, T, () => ctx, _src) : null, srcStat = { shaped: 0, edited: 0, bboxMoved: 0, forced: 0, noRow: 0, failed: 0, openings: 0, openingNoRow: 0, fills: 0 };
      // the source's angle unit (copied verbatim) replaces RADIAN when this export carries source shapes: the export writes no angle of its own, the copied arcs/revolves are in it
      let _srcAngle = null; if (_srcW && _src.angleUnit != null) { try { _srcAngle = _srcW.unit(_src.angleUnit); } catch (e) { _srcAngle = null; console.log(TAG + ' §IFC-SRC-SHAPE angle unit not copied: ' + e.message + ' (RADIAN stated; arcs trimmed by angle may be wrong)'); } }
      const units = api.CreateIfcEntity(mID, T.IFCUNITASSIGNMENT, [siUnit('LENGTHUNIT', 'METRE'), siUnit('AREAUNIT', 'SQUARE_METRE'), siUnit('VOLUMEUNIT', 'CUBIC_METRE'), _srcAngle || siUnit('PLANEANGLEUNIT', 'RADIAN')]);
      const ctx = api.CreateIfcEntity(mID, T.IFCGEOMETRICREPRESENTATIONCONTEXT, null, label('Model'), api.CreateIfcType(mID, T.IFCDIMENSIONCOUNT, 3), real(1e-5), place3([0, 0, 0]), null);
      const spatialGid = (k) => api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, guid(1000000 + k));
      const localPl = (rel, z) => api.CreateIfcEntity(mID, T.IFCLOCALPLACEMENT, rel, place3([0, 0, z || 0]));
      const project = api.CreateIfcEntity(mID, T.IFCPROJECT, spatialGid(0), null, label('Bonsai model'), null, null, null, null, [ctx], units);
      const sitePl = localPl(null, 0), bldPl = localPl(sitePl, 0);
      const site = api.CreateIfcEntity(mID, T.IFCSITE, spatialGid(1), null, label('Site'), null, null, sitePl, null, null, enumOf('IfcElementCompositionEnum', 'ELEMENT'), null, null, null, null, null);
      const building = api.CreateIfcEntity(mID, T.IFCBUILDING, spatialGid(2), null, label('Building'), null, null, bldPl, null, null, enumOf('IfcElementCompositionEnum', 'ELEMENT'), null, null, null);
      [project, site, building].forEach(e => api.WriteLine(mID, e));
      const _bt = window.DxfImportUI && window.DxfImportUI.statedBuildingType && window.DxfImportUI.statedBuildingType();   // T13.5: the stated type only
      if (window.Dxf2Ifc && _bt) window.Dxf2Ifc.buildingType({ api, T, mID, label, gid: spatialGid }, building, _bt);
      const storeys = new Map();                      // storey name -> { e, elev, products: [] }
      const buildingProducts = [];
      let _curOp = null;
      // §LEVEL (prompts/SPEC_LEVELS_JOINS.md §1.6 — Witness: W-LEVELS L8): one IfcBuildingStorey per GEOM_LEVEL row (a level the user or the model
      // declared; an unused model storey is not one): Name = its effective name, placement z = its effective z, Elevation = the stated elevation
      // moved by the user's edits (level_geom.js, the one owner). A row that records a level is contained in that storey; others as before.
      const LGm = window.LevelGeom, _lvT = LGm && ops.some(o => o.op_type === 'GEOM_LEVEL') ? LGm.timeline(ops) : null, _lvStat = { contained: 0, by: {} };
      if (_lvT) LGm.levels(ops).forEach(L => {
        const e = api.CreateIfcEntity(mID, T.IFCBUILDINGSTOREY, L.source && L.source.guid ? api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, L.source.guid) : spatialGid(10 + storeys.size), null, label(L.name), null, null,   // §1.9: a storey of the opened model stays that storey
          localPl(bldPl, +L.z), null, null, enumOf('IfcElementCompositionEnum', 'ELEMENT'), len(+L.elevation));
        api.WriteLine(mID, e); storeys.set('§L:' + L.key, { e, elev: +L.z, products: [], level: L });
      });
      // §RT-STOREYS (prompts/SPEC_SHEETS.md §ROUND-TRIP-CLOSING gap 7 — Witness: W-E2E-SHEET-REGEN M0): the OPENED building's own storeys. Its
      // seed rows carry no storey, so until 2026-12-14 the file of an opened building had none (Duplex: 0 IfcBuildingStorey) and could not be drawn
      // storey by storey. Each storey the open model DECLARES (storey_elevation: the local-IFC open writes it, a resident gets it from its
      // §LEVELS patch section, SPEC_LEVELS_JOINS §1.5) leaves as one IfcBuildingStorey with the model's own GlobalId, Name, ObjectPlacement z
      // and Elevation; a seed element is contained in the storey its source row names (elements_meta.storey). A name the model gives two
      // different heights, a storey with no height, an element whose storey is not declared ('Unknown'): the building, as before — never guessed.
      // A GEOM_LEVEL row made from a model storey (source.guid) IS that storey: one entity, not two.
      let _msBasis = null;   // §1.10: measured | stated, or why the stated heights were not used (the status line says it)
      const _ms = (() => { const buf = typeof window !== 'undefined' ? window.__dwBuf : null; if (!buf || !window.SQL || !LGm) return null; let d = null;
        try { d = new window.SQL.Database(new Uint8Array(buf));
          const M = LGm.modelStoreys(d); _msBasis = { basis: M.basis, reason: M.reason }; return M.list.length ? Object.assign(M, { list: M.list.filter(m => M.byName[m.name] === m) }) : null;   // level_geom.js, the one reader
        } catch (e) { console.log(TAG + ' §RT-STOREYS model storeys not read: ' + e.message); return null; } finally { try { if (d) d.close(); } catch (e) { /* closed */ } } })();
      const _msStat = { written: 0, contained: 0, notDeclared: 0, viaLevel: 0 };
      // the open model's storeys are written only when its own elements are in this export (a stale __dwBuf after New / a DXF convert writes none)
      const _seedGuidOf = (op) => { if (!op || op.op_type !== 'GEOM_INSERT') return null; if (op.carried) return op.carried.guid;
        const gbf = (typeof window !== 'undefined' && window.__arcGuidByFid) || {}, fbg = (typeof window !== 'undefined' && window.__arcFidByGuid) || {};
        const fid = op.outputGuid != null && fbg[op.outputGuid] != null ? fbg[op.outputGuid] : op.id; return gbf[op.id] != null ? gbf[op.id] : (gbf[fid] != null ? gbf[fid] : null); };
      const _msUsed = !!_ms && ops.some(o => { const g = _seedGuidOf(o); return g != null && _ms.of[g] != null; });
      if (_msBasis && _msBasis.reason) console.log(TAG + ' §RT-STOREYS written=0 stated heights not used reason=' + _msBasis.reason);
      if (_ms && !_msUsed) console.log(TAG + ' §RT-STOREYS declared=' + _ms.list.length + ' written=0 (none of the open model\'s elements is in this export)');
      if (_msUsed) _ms.list.forEach(m => {
        const lv = _lvT ? [...storeys.values()].find(s => s.level && s.level.source && s.level.source.guid === m.guid) : null;
        if (lv) { storeys.set('§M:' + m.name, lv); _msStat.viaLevel++; return; }
        const e = api.CreateIfcEntity(mID, T.IFCBUILDINGSTOREY, api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, m.guid), null, label(m.name), null, null,
          localPl(bldPl, m.z), null, null, enumOf('IfcElementCompositionEnum', 'ELEMENT'), len(m.elevation));
        api.WriteLine(mID, e); storeys.set('§M:' + m.name, { e, elev: m.z, products: [] }); _msStat.written++;
      });
      const storeyFor = (op) => {
        const P = op && op.parameters;
        if (_lvT && P && P.level != null && storeys.has('§L:' + P.level)) { const st = storeys.get('§L:' + P.level); _lvStat.contained++; _lvStat.by[st.level.name] = (_lvStat.by[st.level.name] || 0) + 1; return st; }
        if (_msUsed && (!P || P.storey == null)) { const g = _seedGuidOf(op); if (g != null) { const n = _ms.of[g]; if (n != null && storeys.has('§M:' + n)) { _msStat.contained++; return storeys.get('§M:' + n); } _msStat.notDeclared++; } }
        if (!P || P.storey == null || P.storey_elev == null || !isFinite(+P.storey_elev)) return null;
        if (!storeys.has(P.storey)) {
          const e = api.CreateIfcEntity(mID, T.IFCBUILDINGSTOREY, spatialGid(10 + storeys.size), null, label(String(P.storey)), null, null,
            localPl(bldPl, +P.storey_elev), null, null, enumOf('IfcElementCompositionEnum', 'ELEMENT'), len(+P.storey_elev));
          api.WriteLine(mID, e); storeys.set(P.storey, { e, elev: +P.storey_elev, products: [] });
        }
        return storeys.get(P.storey);
      };
      const contain = (e, type) => { if (type === T.IFCOPENINGELEMENT) return; const st = storeyFor(_curOp); (st ? st.products : buildingProducts).push(e); };

      const worldPl = api.CreateIfcEntity(mID, T.IFCLOCALPLACEMENT, null, place3([0, 0, 0]));
      const productFromRep = (rep, type, name, gn, extra, objType, pl) => {   // an already-built IfcShapeRepresentation -> a product (pl: its own IfcLocalPlacement, §EXPORT-SHAPE; else the shared world placement)
        const pds = api.CreateIfcEntity(mID, T.IFCPRODUCTDEFINITIONSHAPE, null, null, [rep]);
        const g = api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, typeof gn === 'string' ? gn : guid(gn));   // a string gn = the carried row's own GlobalId
        const args = [g, null, label(name), null, objType ? label(objType) : null, pl || worldPl, pds, null];   // §F1: IfcProduct.WR1: a product with a Representation needs an ObjectPlacement (geometry is in world coordinates: shared identity)
        if (extra) args.push(...extra);                       // IfcOpeningElement adds Tag + PredefinedType
        const e = api.CreateIfcEntity(mID, type, ...args);
        api.WriteLine(mID, e);
        contain(e, type);
        return e;
      };
      const product = (solid, type, name, gn, extra) => {     // shape shell -> IfcWall / IfcOpeningElement
        const rep = api.CreateIfcEntity(mID, T.IFCSHAPEREPRESENTATION, ctx, label('Body'), label('SweptSolid'), [solid]);
        return productFromRep(rep, type, name, gn, extra);
      };

      // §WALL-XF: a rigid plan placement {c, s, tx, ty, tz} as an IfcLocalPlacement (z0 = the row's own base height, added to tz)
      const _isMoved = (x) => !!x && (x.m === -1 || Math.abs(x.c - 1) > 1e-12 || Math.abs(x.s) > 1e-12 || Math.abs(x.tx) > 1e-12 || Math.abs(x.ty) > 1e-12 || Math.abs(x.tz) > 1e-12);
      // §3b.1 MIRROR (SPEC_LEVELS_JOINS.md §3b.1 — Witness: W-MIRROR): a mirrored placement (m = −1: world = Rot·diag(1, −1)·row + t) is written as its
      // right-handed part (Rot, t) with the row-frame geometry pre-flipped (y → −y); a ring is reversed so it keeps its turn
      const _flip = (x) => !!x && x.m === -1, flipPt = (x, p) => (_flip(x) ? [p[0], -p[1]] : p), flipRing = (x, r) => (_flip(x) ? r.map(p => [p[0], -p[1]]).reverse() : r);
      const xfPlacement = (x, z0) => api.CreateIfcEntity(mID, T.IFCLOCALPLACEMENT, null, api.CreateIfcEntity(mID, T.IFCAXIS2PLACEMENT3D,
        api.CreateIfcEntity(mID, T.IFCCARTESIANPOINT, [len(x ? x.tx : 0), len(x ? x.ty : 0), len((x ? x.tz : 0) + (z0 || 0))]), z3(),
        api.CreateIfcEntity(mID, T.IFCDIRECTION, [real(x ? x.c : 1), real(x ? x.s : 0), real(0)])));
      const xfCompose = (F, A) => {   // F ∘ A⁻¹: where a void cut at the host placement A stands once the host is at F
        const mF = F.m === -1 ? -1 : 1, mA = A.m === -1 ? -1 : 1;
        if (mF * mA === 1) { const c = F.c * A.c + F.s * A.s, s = F.s * A.c - F.c * A.s, m = 1;
          // §3b.1: both mirrored (the cut came after the mirror) → Rot(θF)·Rot(−θA) as before; the translation through the same linear part
          return { c, s, m, tx: F.tx - (c * A.tx - s * A.ty), ty: F.ty - (s * A.tx + c * A.ty), tz: F.tz - A.tz }; }
        // §3b.1: one of them mirrored → Rot(θF)·diag(1, −1)·Rot(−θA) = Rot(θF + θA)·diag(1, −1)
        const c = F.c * A.c - F.s * A.s, s = F.s * A.c + F.c * A.s, lin = (p) => [c * p[0] + s * p[1], s * p[0] - c * p[1]], q = lin([A.tx, A.ty]);
        return { c, s, m: -1, tx: F.tx - q[0], ty: F.ty - q[1], tz: F.tz - A.tz };
      };
      // §3b.1: a box void under a mirrored placement = the same box under the right-handed placement M∘Flip (Flip about the box's own centre line y = cy)
      const xfBoxProper = (M, cy) => (M.m === -1 ? { c: M.c, s: M.s, m: 1, tx: M.tx + 2 * cy * M.s, ty: M.ty - 2 * cy * M.c, tz: M.tz } : M);
      const pt2 = (p) => api.CreateIfcEntity(mID, T.IFCCARTESIANPOINT, [len(p[0]), len(p[1])]);
      const polyPatch = [];   // §WALL-ARC: IfcIndexedPolyCurve segments web-ifc cannot serialise (IfcArcIndex / IfcLineIndex), written into the file text after SaveModel
      const _WJ = window.Bonsai.wallJoins ? window.Bonsai.wallJoins(ops) : null;
      let wallStat = { line: 0, arc: 0, moved: 0, tess: 0, typed: 0, joined: 0 }, xfStat = { polyMoved: 0, polyTess: 0, openingsMoved: 0, openingsNonRigid: 0 };
      const wallProduct = (op) => {   // §WALL (SPEC_DESIGNER_PARITY.md §1): IfcWall with Axis (Curve2D) + Body (SweptSolid), the footprint from wall_geom.js
        // §WALL-JOINS (SPEC_LEVELS_JOINS.md §2): the Body is the footprint WITH the wall's derived join (Bonsai.wallJoins, the fold's own); the Axis stays the row's
        const jc = _WJ && _WJ.byId[String(op.id)], P = jc ? Object.assign({}, op.parameters, { _jc: jc }) : op.parameters, WG = window.WallGeom, fp = WG.footprint(P), x = _XF[String(op.id)], z0 = (P.base && +P.base.z) || 0;
        if (jc) wallStat.joined++;
        const PDT = enumOf('IfcWallTypeEnum', P.predefined_type || 'NOTDEFINED');
        if (x && x.nonRigid) {   // a GRID SCALE stretched it: not a placement — its folded triangles, said
          const mesh = _meshByFid.get(op.id), fs = mesh ? triFaceSet(mesh) : null; if (!fs) return null;
          wallStat.tess++; console.log(TAG + ' §WALL-EXPORT fid=' + op.id + ' tessellated reason=non-rigid-edit (a grid scale stretched it: written as its folded triangles, no Axis)');
          const rep = api.CreateIfcEntity(mID, T.IFCSHAPEREPRESENTATION, ctx, label('Body'), label('Tessellation'), [fs]);
          return productFromRep(rep, T.IFCWALL, 'Wall ' + op.id, gn++, [PDT]);
        }
        let axisCurve, profCurve;
        if (_flip(x)) wallStat.mirrored = (wallStat.mirrored || 0) + 1;
        if (fp.kind === 'line') {
          axisCurve = api.CreateIfcEntity(mID, T.IFCPOLYLINE, [pt2(flipPt(x, fp.frame.A)), pt2(flipPt(x, fp.frame.B))]);
          wallStat.line++;
        } else {
          const f = fp.frame, at = (r, a) => flipPt(x, [f.c[0] + r * Math.cos(a), f.c[1] + r * Math.sin(a)]);
          const circ = api.CreateIfcEntity(mID, T.IFCCIRCLE, api.CreateIfcEntity(mID, T.IFCAXIS2PLACEMENT2D, pt2(flipPt(x, f.c)), null), plm(f.r));
          // §3b.1: a mirrored arc runs clockwise from the same (flipped) trims — SenseAgreement false
          axisCurve = api.CreateIfcEntity(mID, T.IFCTRIMMEDCURVE, circ, [pt2(at(f.r, f.a0))], [pt2(at(f.r, f.a1))], api.CreateIfcType(mID, T.IFCBOOLEAN, !_flip(x)), enumOf('IfcTrimmingPreference', 'CARTESIAN'));
          wallStat.arc++;
        }
        // the band's boundary = the segments the fold builds its solid from (§2c: capped ends, arc or straight walls alike): straight all round → a
        // polyline, else a real curve (IfcArcIndex takes 3 points ON the arc: start, mid, end)
        const bp = [], bi = [];
        fp.segs.forEach(g => { if (g.l) { bp.push([g.l[0], g.l[1]]); bi.push(1); return; } const A = g.a, pa = a => [A[0] + A[2] * Math.cos(a), A[1] + A[2] * Math.sin(a)]; bp.push(pa(g.rev ? A[4] : A[3]), pa((A[3] + A[4]) / 2)); bi.push(2); });
        if (bi.every(k => k === 1)) { const cp = flipRing(x, bp).map(pt2); cp.push(cp[0]); profCurve = api.CreateIfcEntity(mID, T.IFCPOLYLINE, cp); }
        else {
          const pl = api.CreateIfcEntity(mID, T.IFCCARTESIANPOINTLIST2D, bp.map(p => flipPt(x, p)).map(p => [len(p[0]), len(p[1])]), null);
          profCurve = api.CreateIfcEntity(mID, T.IFCINDEXEDPOLYCURVE, pl, null, api.CreateIfcType(mID, T.IFCBOOLEAN, false));
          let at = 1; const nx = k => (k > bp.length ? 1 : k);
          polyPatch.push({ curve: profCurve, segs: '(' + bi.map(k => { const q = k === 2 ? 'IFCARCINDEX((' + at + ',' + (at + 1) + ',' + nx(at + 2) + '))' : 'IFCLINEINDEX((' + at + ',' + nx(at + 1) + '))'; at += k; return q; }).join(',') + ')' });
        }
        const axisRep = api.CreateIfcEntity(mID, T.IFCSHAPEREPRESENTATION, ctx, label('Axis'), label('Curve2D'), [axisCurve]);
        const prof = api.CreateIfcEntity(mID, T.IFCARBITRARYCLOSEDPROFILEDEF, T.IFC4.IfcProfileTypeEnum.AREA, label('Wall'), profCurve);
        const solid = api.CreateIfcEntity(mID, T.IFCEXTRUDEDAREASOLID, prof, place3([0, 0, 0]), z3(), plm(+P.height));
        const bodyRep = api.CreateIfcEntity(mID, T.IFCSHAPEREPRESENTATION, ctx, label('Body'), label('SweptSolid'), [solid]);
        const pds = api.CreateIfcEntity(mID, T.IFCPRODUCTDEFINITIONSHAPE, null, null, [axisRep, bodyRep]);
        if (_isMoved(x)) wallStat.moved++;
        const e = api.CreateIfcEntity(mID, T.IFCWALL, api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, guid(gn++)), null, label('Wall ' + op.id), null, null, xfPlacement(x, z0), pds, null, PDT);
        api.WriteLine(mID, e); contain(e, T.IFCWALL);
        return e;
      };

      // §SLAB (SPEC_DESIGNER_PARITY.md §2 — Witness: W-CLASSED-OPS): GEOM_SLAB → IfcSlab FLOOR / ROOF or IfcCovering CEILING, its ring (roof_geom.js slab(), the
      // fold's own) as an IfcArbitraryClosedProfileDef extruded by the thickness, placed at its z0 (+ the §WALL-XF placement the fold applied).
      // §ROOF: GEOM_ROOF → IfcRoof with its own Body: roof_geom.js roof()'s planar faces, triangulated (exact: they are planar), written by the one
      // tessellation writer (triFaceSet), PredefinedType from the edge marks. No IfcSlab-ROOF decomposition under it (spec §2, decided).
      const slabStat = { floor: 0, ceiling: 0, flatroof: 0, room: 0, roof: 0, moved: 0, tess: 0 }, slabCls = {};
      const _PDT = { IFCSLAB: 'IfcSlabTypeEnum', IFCCOVERING: 'IfcCoveringTypeEnum', IFCROOF: 'IfcRoofTypeEnum', IFCCOLUMN: 'IfcColumnTypeEnum', IFCBEAM: 'IfcBeamTypeEnum', IFCSTAIR: 'IfcStairTypeEnum' };
      const drawnProduct = (op) => {
        const P = op.parameters, RG = window.RoofGeom, x = _XF[String(op.id)], roofOp = op.op_type === 'GEOM_ROOF', colOp = op.op_type === 'GEOM_COLUMN', beamOp = op.op_type === 'GEOM_BEAM', stairOp = op.op_type === 'GEOM_STAIR';
        const cls = stairOp ? 'IfcStair' : beamOp ? 'IfcBeam' : colOp ? 'IfcColumn' : roofOp ? 'IfcRoof' : (P.ifc_class || (RG.KINDS[P.kind] || {}).ifc_class || 'IfcSlab'), ent = String(cls).toUpperCase();
        const pdt = stairOp ? 'STRAIGHT_RUN_STAIR' : beamOp ? 'BEAM' : colOp ? 'COLUMN' : roofOp ? RG.predefinedType(P.footprint.points.length, P.gable) : (P.predefined_type || (RG.KINDS[P.kind] || {}).predefined_type || 'NOTDEFINED');
        const PDT = ent === 'IFCSPACE' ? null : enumOf(_PDT[ent], pdt), name = (stairOp ? 'Stair ' : beamOp ? 'Beam ' : colOp ? 'Column ' : roofOp ? 'Roof ' : ({ floor: 'Floor ', ceiling: 'Ceiling ', flatroof: 'Roof ', room: 'Room ' })[P.kind] || 'Slab ') + op.id;
        let rep, pl;
        if (x && x.nonRigid) {   // a GRID SCALE stretched it: its folded triangles, said (as §WALL-EXPORT)
          const mesh = _meshByFid.get(op.id), fs = mesh ? triFaceSet(mesh) : null; if (!fs) return null;
          slabStat.tess++; console.log(TAG + ' §SLAB-EXPORT fid=' + op.id + ' tessellated reason=non-rigid-edit');
          rep = api.CreateIfcEntity(mID, T.IFCSHAPEREPRESENTATION, ctx, label('Body'), label('Tessellation'), [fs]); pl = worldPl;
        } else if (roofOp) {
          const r = RG.roof(P);
          let rp = r.tris.positions, ri = r.tris.indices;
          if (_flip(x)) { rp = Array.from(rp); for (let i = 1; i < rp.length; i += 3) rp[i] = -rp[i]; ri = Array.from(ri); for (let i = 0; i + 2 < ri.length; i += 3) { const k = ri[i + 1]; ri[i + 1] = ri[i + 2]; ri[i + 2] = k; } }   // §3b.1: flipped, each triangle's turn kept
          const fs = triFaceSet(_arrMesh(rp, ri)); if (!fs) return null;
          rep = api.CreateIfcEntity(mID, T.IFCSHAPEREPRESENTATION, ctx, label('Body'), label('Tessellation'), [fs]); pl = xfPlacement(x, 0);
        } else if (stairOp) {   // §STAIR (prompts/SPEC_STAIRS.md §2 — Witness: W-STAIR): the side outline the fold sweeps, as a profile standing along the flight (x = along, y = up), swept across the width
          const f = _flip(x) ? -1 : 1, s = window.StairGeom.stair(P), foot = s.rings[0][0], from = f < 0 ? [foot[0] + s.vec[0], foot[1] + s.vec[1]] : foot, dir = (a) => api.CreateIfcEntity(mID, T.IFCDIRECTION, [real(a[0]), real(a[1]), real(0)]), q = s.profile.map(pt2); q.push(q[0]);
          const prof = api.CreateIfcEntity(mID, T.IFCARBITRARYCLOSEDPROFILEDEF, T.IFC4.IfcProfileTypeEnum.AREA, label('Stair flight'), api.CreateIfcEntity(mID, T.IFCPOLYLINE, q));
          const pos = api.CreateIfcEntity(mID, T.IFCAXIS2PLACEMENT3D, api.CreateIfcEntity(mID, T.IFCCARTESIANPOINT, [len(from[0]), len(f * from[1]), len(0)]), dir([-f * s.across[0], -s.across[1]]), dir([s.along[0], f * s.along[1]]));   // mirrored: swept from its other side, so the outline keeps its turn
          const solid = api.CreateIfcEntity(mID, T.IFCEXTRUDEDAREASOLID, prof, pos, z3(), plm(s.width));
          rep = api.CreateIfcEntity(mID, T.IFCSHAPEREPRESENTATION, ctx, label('Body'), label('SweptSolid'), [solid]); pl = xfPlacement(x, s.z0);
        } else if (colOp || beamOp) {   // §2d: the same rings the fold extrudes, its holes as voids of the profile. A beam's profile stands across it (x = its left, y = up) and is swept along it; mirrored: the line is flipped, its left with it
          const f = _flip(x) ? -1 : 1, c = beamOp ? window.SectionGeom.beam(P) : window.SectionGeom.column(P), dir = (a) => api.CreateIfcEntity(mID, T.IFCDIRECTION, [real(a[0]), real(a[1]), real(0)]);
          const line = (r) => { const q = (beamOp ? (f < 0 ? r.map(p => [-p[0], p[1]]).reverse() : r) : flipRing(x, r)).map(pt2); q.push(q[0]); return api.CreateIfcEntity(mID, T.IFCPOLYLINE, q); }, area = T.IFC4.IfcProfileTypeEnum.AREA, nm = label(String((P.section && P.section.name) || cls.slice(3))), R = beamOp ? P.section.rings : c.rings;
          const prof = R.length > 1 ? api.CreateIfcEntity(mID, T.IFCARBITRARYPROFILEDEFWITHVOIDS, area, nm, line(R[0]), R.slice(1).map(line)) : api.CreateIfcEntity(mID, T.IFCARBITRARYCLOSEDPROFILEDEF, area, nm, line(R[0]));
          const pos = beamOp ? api.CreateIfcEntity(mID, T.IFCAXIS2PLACEMENT3D, api.CreateIfcEntity(mID, T.IFCCARTESIANPOINT, [len(c.at[0]), len(f * c.at[1]), len(0)]), dir([c.along[0], f * c.along[1]]), dir([f * c.across[0], c.across[1]])) : place3([0, 0, 0]);
          const solid = api.CreateIfcEntity(mID, T.IFCEXTRUDEDAREASOLID, prof, pos, z3(), plm(beamOp ? c.len : c.z1 - c.z0));
          rep = api.CreateIfcEntity(mID, T.IFCSHAPEREPRESENTATION, ctx, label('Body'), label('SweptSolid'), [solid]); pl = xfPlacement(x, c.z0);
        } else {
          const sb = RG.slab(P), cp = flipRing(x, sb.ring).map(pt2); cp.push(cp[0]);
          const prof = api.CreateIfcEntity(mID, T.IFCARBITRARYCLOSEDPROFILEDEF, T.IFC4.IfcProfileTypeEnum.AREA, label(name.split(' ')[0]), api.CreateIfcEntity(mID, T.IFCPOLYLINE, cp));
          const solid = api.CreateIfcEntity(mID, T.IFCEXTRUDEDAREASOLID, prof, place3([0, 0, 0]), z3(), plm(sb.z1 - sb.z0));
          rep = api.CreateIfcEntity(mID, T.IFCSHAPEREPRESENTATION, ctx, label('Body'), label('SweptSolid'), [solid]); pl = xfPlacement(x, sb.z0);
        }
        if (_isMoved(x)) slabStat.moved++;
        { const sk = stairOp ? 'stair' : beamOp ? 'beam' : colOp ? 'column' : roofOp ? 'roof' : P.kind; slabStat[sk] = (slabStat[sk] || 0) + 1; } slabCls[cls + ' ' + pdt] = (slabCls[cls + ' ' + pdt] || 0) + 1;
        const pds = api.CreateIfcEntity(mID, T.IFCPRODUCTDEFINITIONSHAPE, null, null, [rep]);
        if (ent === 'IFCSPACE') {   // §ROOM (SPEC_DESIGNER_PARITY.md §9b — Witness: W-ROOM-AREA): a space is a SPATIAL element: aggregated (never contained), its area stated
          const sb = RG.slab(P), area = Math.abs(sb.area), height = sb.z1 - sb.z0;
          const e = api.CreateIfcEntity(mID, T.IFCSPACE, api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, guid(gn++)), null, label(name), null, null, pl, pds, null,
            enumOf('IfcElementCompositionEnum', 'ELEMENT'), enumOf('IfcSpaceTypeEnum', pdt), null);
          api.WriteLine(mID, e); spaces.push(e);
          const q = [api.CreateIfcEntity(mID, T.IFCQUANTITYAREA, label('NetFloorArea'), null, null, api.CreateIfcType(mID, T.IFCAREAMEASURE, area), null),
            api.CreateIfcEntity(mID, T.IFCQUANTITYLENGTH, label('Height'), null, null, len(height), null)];
          const eq = api.CreateIfcEntity(mID, T.IFCELEMENTQUANTITY, api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, guid(gn++)), null, label('Qto_SpaceBaseQuantities'), null, null, q); api.WriteLine(mID, eq);
          api.WriteLine(mID, api.CreateIfcEntity(mID, T.IFCRELDEFINESBYPROPERTIES, api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, guid(gn++)), null, null, null, [e], eq));
          console.log(TAG + ' §ROOM-EXPORT fid=' + op.id + ' "' + name + '" NetFloorArea=' + area.toFixed(6) + ' Height=' + height.toFixed(6) + ' corners=' + sb.ring.length);
          return e;
        }
        if (stairOp) {   // one IfcStair (no body of its own, contained in its storey) holding one IfcStairFlight (the solid): the two rows an opened stair has
          const s = window.StairGeom.stair(P), int = (v) => api.CreateIfcType(mID, T.IFCINTEGER, v);
          const fl = api.CreateIfcEntity(mID, T.IFCSTAIRFLIGHT, api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, guid(gn++)), null, label('Stair flight ' + op.id), null, null, pl, pds, null, int(s.n), int(s.n - 1), plm(s.riser), plm(s.going), enumOf('IfcStairFlightTypeEnum', 'STRAIGHT'));
          const st = api.CreateIfcEntity(mID, T.IFCSTAIR, api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, guid(gn++)), null, label(name), null, null, xfPlacement(x, s.z0), null, null, PDT);
          api.WriteLine(mID, fl); api.WriteLine(mID, st); contain(st, T.IFCSTAIR);
          api.WriteLine(mID, api.CreateIfcEntity(mID, T.IFCRELAGGREGATES, api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, guid(gn++)), null, null, null, st, [fl]));
          console.log(TAG + ' §STAIR-EXPORT fid=' + op.id + ' IfcStair holding 1 IfcStairFlight risers=' + s.n + ' treads=' + (s.n - 1) + ' riser=' + s.riser.toFixed(6) + ' tread=' + s.going + ' width=' + s.width + ' volume=' + s.volume.toFixed(6));
          return st;
        }
        const e = api.CreateIfcEntity(mID, T[ent], api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, guid(gn++)), null, label(name), null, null, pl, pds, null, PDT);
        api.WriteLine(mID, e); contain(e, T[ent]);
        return e;
      };
      const spaces = [];   // §ROOM: aggregated under the building after the loop

      const wallByFeature = new Map(), productByFeature = new Map(), pendingFills = [];   // §D59 (d) an inserted body is a product a cut can void and fill
      let walls = 0, openings = 0, rels = 0, gn = 0, arrays = 0, arrayMembers = 0, fillsRels = 0, voidsOfInserts = 0, runs = 0, walkerRuns = 0, runsNoMesh = 0;
      let firstWall = null, firstArray = null;

      // ── §IFC-EXPORT-SEED (MODELLER_MASTER.md row 36 / §IFC-EXPORT-SEED) ───────────────────────────
      // Until 2026-09-18 this loop handled GEOM_EXTRUDE_POLY / GEOM_CUT / GEOM_ARRAY only. EVERY
      // ARC-seeded element is a GEOM_INSERT (arc_editable.js), so exporting an opened resident matched
      // ZERO ops and produced an empty file — measured on Duplex: 196 meshes on screen, build() returned
      // {walls:0, openings:0, arrays:0, bytes:592}. That is a header and nothing else.
      //
      // GEOMETRY SOURCE — the renderer's OWN vertices, deliberately NOT a re-derived transform.
      // This is the direct lesson of §XEDGE-GEOWIRE (bim-ootb #1744), same day: cross_edges.js
      // re-implemented "world = centre + R·vert", its header called that "the same final numbers, fewer
      // steps", and it was wrong for 798 of 934 elements because center_xyz is the placement ANCHOR, not
      // the volumetric centre. The folded meshes already hold WORLD-space positions baked into their
      // geometry — measured: matrixWorld is identity on all 3,290 SampleCastle meshes and
      // geometry.boundingBox equals Box3.setFromObject to 0.000e+0. So read those coordinates verbatim
      // and parity with what the user sees is structural, not something a witness has to chase.
      const _scene = (typeof window !== 'undefined' && window.Bonsai && window.Bonsai.group) ? window.Bonsai.group() : null;
      const _meshByFid = new Map();
      if (_scene) for (const m of _scene.children) if (m.isMesh && m.userData && m.userData.featureId != null) _meshByFid.set(m.userData.featureId, m);
      const _fidByGuid = (typeof window !== 'undefined' && window.__arcFidByGuid) || {};
      const _edited = new Set(), _srcHosts = [], productByGuid = new Map();
      if (_src) {   // what the person edited: the ledger's owner (EditDelta.netEdits: MOVE / SCALE / ROTATE / GRID_MOVE) + any other op's parent + room-move members; the bbox check below is the net
        if (window.EditDelta && window.EditDelta.netEdits) window.EditDelta.netEdits(ops).forEach((n, f) => { if (n.ops) _edited.add(String(f)); });
        ops.forEach(o => { if (o.op_type === 'GEOM_INSERT') return; const P = o.parameters || {}; [o.parent, P.parent].forEach(x => { if (x != null) _edited.add(String(x)); });
          if (o.op_type === 'GEOM_ROOM_MOVE') (P.members || []).forEach(m => { if (m && m.featureId != null) _edited.add(String(m.featureId)); });
          if (o.op_type === 'GEOM_GRID_MOVE') (P.commands || []).forEach(c => { if (c && c.featureId != null) _edited.add(String(c.featureId)); }); });
      }
      const _guidByFid = (typeof window !== 'undefined' && window.__arcGuidByFid) || {};
      const _own = { used: new Set(), name: {} };
      if (Object.keys(_guidByFid).length && window.__dwBuf && window.SQL) { let d = null; try { d = new window.SQL.Database(new Uint8Array(window.__dwBuf)); const q = d.exec("SELECT guid, element_name FROM elements_meta WHERE element_name IS NOT NULL AND element_name <> ''"); if (q.length) q[0].values.forEach(v => { _own.name[v[0]] = String(v[1]); }); } catch (e) { console.log(TAG + ' §OWN-ID names not read: ' + e.message); } finally { if (d) d.close(); } }
      const _isEd = (id, g) => _edited.has(String(id)) || (g != null && _fidByGuid[g] != null && _edited.has(String(_fidByGuid[g])));
      const _meshBox = (mesh) => { const p = mesh.geometry.attributes.position, b = [1e300, 1e300, 1e300, -1e300, -1e300, -1e300];
        for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)]; for (let k = 0; k < 3; k++) { if (v[k] < b[k]) b[k] = v[k]; if (v[k] > b[k + 3]) b[k + 3] = v[k]; } } return b; };
      // why an opened element with a source row still leaves as triangles (null = it takes the source shape)
      const _srcWhy = (op, fid, g, mesh) => {
        if (window.__ifcForceTri != null && (String(window.__ifcForceTri) === String(op.id) || String(window.__ifcForceTri) === String(fid))) return 'forced';   // the C10 red control's switch, no UI
        if ((op.parameters && op.parameters.flip) || _isEd(op.id, g) || _isEd(fid, null) || _src.openingsOf(g).some(o => o.filling && _isEd(null, o.filling))) return 'edited';
        if (!_SS.unchangedBox(_meshBox(mesh), _src.bbox[g])) return 'bboxMoved';
        return null; };
      // ifc_class -> IFC4 entity. EXTRACTED from the residents, never invented; an unmapped real class
      // becomes IfcBuildingElementProxy, which is IFC's own honest answer for "a real product whose
      // specific type this exporter does not model" — counted and logged, never silently dropped.
      // EXTRACTED, not invented: this is the complete `ifc_class` census of all EIGHT shipped residents
      // (SampleHouse/Duplex/SampleCastle/HHS/Clinic/Hospital/Garage/Terminal) — 23 distinct classes,
      // every one of which web-ifc's vendored build can create. Counts across the fleet, for scale:
      //   IfcPlate 36,427 · IfcMember 9,534 · IfcWallStandardCase 3,105 · IfcBuildingElementProxy 2,404
      //   IfcCovering 2,256 · IfcDoor 1,193 · IfcWall 1,163 · IfcSlab 1,121 · IfcWindow 740 · IfcColumn 489
      //   IfcFurniture 391 · IfcBuildingElementPart 277 · IfcCurtainWall 263 · IfcRailing 244 · IfcBeam 203
      //   IfcFurnishingElement 179 · IfcFlowTerminal 102 · IfcStair 74 · IfcStairFlight 40 · IfcRoof 28
      //   IfcFooting 24 · IfcController 6 · IfcRampFlight 1
      // Mapping the class the SOURCE declares is the PRIME RULE (extract, never invent) — proxying a real
      // IfcStair would be throwing away information the DB already holds. Anything genuinely absent from
      // this list still falls to IfcBuildingElementProxy, counted in §IFC-SEED's proxyTyped so a new class
      // arriving in a future building is visible rather than silent.
      const _CLASS_MAP = {
        IfcWall: 'IFCWALL', IfcWallStandardCase: 'IFCWALL', IfcSlab: 'IFCSLAB', IfcDoor: 'IFCDOOR',
        IfcWindow: 'IFCWINDOW', IfcColumn: 'IFCCOLUMN', IfcBeam: 'IFCBEAM', IfcCovering: 'IFCCOVERING',
        IfcRailing: 'IFCRAILING', IfcFurnishingElement: 'IFCFURNISHINGELEMENT', IfcFurniture: 'IFCFURNISHINGELEMENT',
        IfcStairFlight: 'IFCSTAIRFLIGHT', IfcRampFlight: 'IFCRAMPFLIGHT', IfcRoof: 'IFCROOF',
        IfcPlate: 'IFCPLATE', IfcMember: 'IFCMEMBER', IfcBuildingElementProxy: 'IFCBUILDINGELEMENTPROXY',
        IfcBuildingElementPart: 'IFCBUILDINGELEMENTPART', IfcCurtainWall: 'IFCCURTAINWALL',
        IfcFlowTerminal: 'IFCFLOWTERMINAL', IfcStair: 'IFCSTAIR', IfcFooting: 'IFCFOOTING',
        IfcController: 'IFCCONTROLLER', IfcFan: 'IFCFAN'
      };
      let seedTyped = 0, seeded = 0, seedAnchors = 0, seedNoMesh = 0, seedProxy = 0, seedTris = 0;
      const seedByClass = {};

      // One IfcTriangulatedFaceSet from a mesh's WORLD-space position/index buffers (IFC4 native
      // triangle form — no tessellation, no approximation, no box standing in for authored geometry).
      const _arrMesh = (p, ix) => ({ geometry: { attributes: { position: { count: p.length / 3, getX: i => p[3 * i], getY: i => p[3 * i + 1], getZ: i => p[3 * i + 2] } }, index: ix ? { count: ix.length, getX: i => ix[i] } : null } });
      const triFaceSet = (mesh, F) => {   // F = {o, x, y}: written in that upright frame (a door with its own placement), else in world metres
        const pos = mesh.geometry && mesh.geometry.attributes && mesh.geometry.attributes.position;
        if (!pos || !pos.count) return null;
        const coords = [];
        for (let i = 0; i < pos.count; i++) { let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); if (F) { const a = x - F.o[0], b = y - F.o[1]; x = a * F.x[0] + b * F.x[1]; y = a * F.y[0] + b * F.y[1]; z -= F.o[2]; } coords.push([len(x), len(y), len(z)]); }
        const ptList = api.CreateIfcEntity(mID, T.IFCCARTESIANPOINTLIST3D, coords, null);
        const idx = mesh.geometry.index;
        const tris = [];
        if (idx) { for (let i = 0; i + 2 < idx.count; i += 3) tris.push([pos1(idx.getX(i) + 1), pos1(idx.getX(i + 1) + 1), pos1(idx.getX(i + 2) + 1)]); }
        else { for (let i = 0; i + 2 < pos.count; i += 3) tris.push([pos1(i + 1), pos1(i + 2), pos1(i + 3)]); }
        if (!tris.length) return null;
        seedTris += tris.length;
        return api.CreateIfcEntity(mID, T.IFCTRIANGULATEDFACESET, ptList, null, null, tris, null);
      };

      const matProducts = {};
      // §11 (prompts/DISC_WALK_BAND_NO_HOST.md, rule 5): a walked fixture carries its walk label into the file, so a provisional device stays provisional in another tool. A custom set
      // (the Pset_ prefix is buildingSMART's), one per distinct value combination, related to all its fixtures by one IfcRelDefinesByProperties: a few entities, not one per device.
      // window.__ifcNoWalkSet turns it off: a witness's red control only, no UI.
      const walkSets = new Map(), WALK_SET = 'BIMOOTB_Walk';
      const AP = window.Dxf2Ifc ? window.Dxf2Ifc.appearance({ api, T, mID, enumOf, label, gid: spatialGid }) : null;   // §L26 colours + the evidence set Dxf2Bim_Evidence from the body's typing
      let seedColoured = 0, seedPsets = 0, seedGlass = 0;
      // what is stated about how a door opens, by its own row (§12, a door of the library or a copy) or by the opened file, as it stands now (door_flip.js, the one owner)
      let _swings = null; const _swingOf = new Map(); if (window.Bonsai.flipLib) { const OB = window.OpenBuildingDb, db0 = window.__dwBuf && OB ? await OB.get() : null, db = db0 && OB.has(db0, 'door_operation') ? db0 : null;
        if (db || ops.some(o => o.op_type === 'GEOM_INSERT' && o.parameters && o.parameters.swing)) { const DF = await window.Bonsai.flipLib(), net = window.Bonsai._netMaps(ops).moveBy;
          _swings = (op, g) => { const P = op.parameters, r = P.swing || (db && g ? OB.doorOf(db, g) : null), m = net.get(op.id), s = r ? DF.standing(P, r, P.flip, m && m.drot) : null; if (s) _swingOf.set(op.id, s.op); return s && Object.assign(s, { width: P.flex && P.flex.w ? null : +r.overall_width || null }); }; } }
      const mark = _mk ? await _mk.writer(_mkOps, { api, T, mID, label, gid: n => spatialGid(5500000 + n) }) : { add() {}, write() {} };
      let derivedSkipped = 0, carriedIns = 0, carriedCuts = 0, carriedCutNoHost = 0;
      for (const op of ops) {
        _curOp = op;
        // §M3B-NO-DOUBLE: the STR skeleton (swbRenderOps: provenance derived:grid / derived:str-walk) is a regenerated approximation of the building's own columns/beams. When the opened building's authored
        // bodies of that class are carried, the skeleton's copy is NOT exported (IfcBeam 35 + 11 girders would be 46); a building with no authored STR carries nothing, so its skeleton still exports.
        if (carried && carried.skipDerivedClasses && op.parameters && typeof op.parameters.provenance === 'string' && /^derived:(grid|str-walk)$/.test(op.parameters.provenance) && carried.skipDerivedClasses.has(op.parameters.ifc_class)) { derivedSkipped++; continue; }
        if (op.op_type === 'GEOM_INSERT') {
          const P = op.parameters;
          // §ANCHOR — void-consumed hosts are invisible ride anchors. The user's binding condition is
          // that they stay out of EVERY count, pick and audit; an export IS an audit. Duplex has 0 of
          // these, SampleCastle has 65, so this is load-bearing, not theoretical.
          if (P.anchorOnly) { seedAnchors++; continue; }
          const fid = op.outputGuid != null && _fidByGuid[op.outputGuid] != null ? _fidByGuid[op.outputGuid] : op.id;
          let mesh = op.carried ? null : _meshByFid.get(fid);
          if (op.carried) {   // §M3B-CARRY: the opened building's own body, folded by the renderer's own foldInsert (world positions) and never added to the scene
            let fo = null; try { fo = window.Bonsai.library.foldInsert(op, null, null); } catch (e) { fo = null; }
            if (fo && fo.positions && fo.positions.length) mesh = _arrMesh(fo.positions, fo.indices);
            carriedIns++;
          }
          if (!mesh) { seedNoMesh++; continue; }   // NO SILENT BOX — counted and named in §IFC-SEED below
          const _sg = _src ? (op.carried ? op.carried.guid : (_guidByFid[op.id] != null ? _guidByFid[op.id] : _guidByFid[fid])) || null : null, _srow = _sg ? _src.byGuid[_sg] : null;   // the seed's GlobalId: the Modeller's own fid -> guid bridge (§ARC-1), never the op's hash
          let srcRep = null, srcPl = null;
          if (_srow) { const why = _srcWhy(op, fid, _sg, mesh);
            if (why) srcStat[why]++;
            else { try { srcRep = _srcW.rep(_srow); srcPl = _srcW.placement(_srow); srcStat.shaped++; } catch (e) { srcRep = null; srcPl = null; if (++srcStat.failed <= 3) console.log(TAG + ' §IFC-SRC-SHAPE write failed ' + _sg + ': ' + (e.stack || e.message).split('\n').slice(0, 4).join(' <- ')); } } }
          else if (_src && !P._dw) srcStat.noRow++;
          // §FLIP (SPEC_REVIT_LENS.md §10.4 — Witness: W-DOOR-FLIP): what the opened file states about how this door opens, as it stands now (moved round, turned over): its operation needs its own axes, so it takes a placement of its own
          const _sw = _swings && P.ifc_class === 'IfcDoor' ? _swings(op, op.carried ? op.carried.guid : _guidByFid[op.id]) : null; let _swF = null;
          if (_sw && !srcRep) { const b = _meshBox(mesh); _swF = { o: [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, b[2]], x: _sw.x, y: _sw.y }; srcPl = api.CreateIfcEntity(mID, T.IFCLOCALPLACEMENT, null, place3(_swF.o, _sw.x)); }
          const fs = srcRep ? null : triFaceSet(mesh, _swF);
          if (!srcRep && !fs) { seedNoMesh++; continue; }
          // §M3-WALKED-CLASS: an ARC-seed row carries params.ifc_class; a WALKED fixture (modeller.html _commitDiscWalk) carries its class in params._dw.ifc
          // (+ _dw.disc) and no params.ifc_class. Read what the op already carries; the discipline is the extractor's own class->discipline rule (ifc_extract_core DISC_MAP).
          // A bend fitting (_dwFitOp) or a catalog drop carries only its catalog hash: the class is the catalog entry's own (the same library.get(hash).ifc_class read the Outliner/select path uses, modeller.html ~L818).
          const _lib = window.Bonsai && window.Bonsai.library, _cat = P.hash && _lib && _lib.get ? _lib.get(P.hash) : null;
          const cls = P.ifc_class || (P._dw && P._dw.ifc) || (_cat && _cat.ifc_class) || 'IfcBuildingElementProxy';
          // a class web-ifc can create is written as itself (IfcLightFixture, IfcFireSuppressionTerminal …) — no second class table; only a genuinely uncreatable class falls to the Proxy
          const ent = _CLASS_MAP[cls] || (T[String(cls).toUpperCase()] != null ? String(cls).toUpperCase() : 'IFCBUILDINGELEMENTPROXY');
          if (ent === 'IFCBUILDINGELEMENTPROXY' && cls !== 'IfcBuildingElementProxy') seedProxy++;
          seedByClass[cls] = (seedByClass[cls] || 0) + 1;
          const rep = srcRep ? srcRep.handle : api.CreateIfcEntity(mID, T.IFCSHAPEREPRESENTATION, ctx, label('Body'), label('Tessellation'), [fs]);
          // §L7.4 typing for 4D/5D: the importer's per-body IFC typing (provenance.ifc) travels into the file: Name + ObjectType = the drawing's type label, PredefinedType from the IFC4 enum
          const tp = P.provenance && P.provenance.ifc && P.provenance.ifc.ifc_class === cls ? P.provenance.ifc : null, PDE = { IFCCOLUMN: 'IfcColumnTypeEnum', IFCBEAM: 'IfcBeamTypeEnum', IFCFOOTING: 'IfcFootingTypeEnum', IFCMEMBER: 'IfcMemberTypeEnum', IFCPLATE: 'IfcPlateTypeEnum', IFCROOF: 'IfcRoofTypeEnum', IFCWALL: 'IfcWallTypeEnum', IFCSLAB: 'IfcSlabTypeEnum', IFCFAN: 'IfcFanTypeEnum', IFCCOVERING: 'IfcCoveringTypeEnum', IFCSANITARYTERMINAL: 'IfcSanitaryTerminalTypeEnum' };   // §L66 a drawn fixture states its kind
          let pdx = tp && tp.PredefinedType && PDE[ent] ? [enumOf(PDE[ent], tp.PredefinedType)] : null;
          if ((ent === 'IFCDOOR' || ent === 'IFCWINDOW') && window.Dxf2Ifc) {   // §F1: five attributes after Tag, from the body's own bounding box (see dxf2ifc.js openingAttrs)
            const gp = mesh.geometry.attributes.position, vv = []; for (let i = 0; i < gp.count; i++) vv.push([gp.getX(i), gp.getY(i), gp.getZ(i)]);
            pdx = window.Dxf2Ifc.openingAttrs(ent, window.Dxf2Ifc.bboxOf(vv), { api, T, mID, enumOf }, tp && tp.PredefinedType);
            if (_sw) { pdx[3] = enumOf('IfcDoorTypeOperationEnum', _sw.op); if (_sw.width) pdx[1] = api.CreateIfcType(mID, T.IFCPOSITIVELENGTHMEASURE, _sw.width); }
          }
          // §OWN-ID (prompts/SPEC_MOVE_GRID.md §5): an element of the opened file leaves as itself: its own GlobalId and Name, edited or not (each once)
          const _og = op.carried ? null : _guidByFid[op.id], _ownId = _og && /^[0-9A-Za-z_$]{22}$/.test(_og) && !_own.used.has(_og) ? _og : null; if (_ownId) _own.used.add(_ownId);
          const prodE = productFromRep(rep, T[ent], (tp && tp.type_name) || (op.carried ? (op.carried.name || cls) : ((P._dw && P._dw.name) ? String(P._dw.name) : (_own.name[_ownId] || (P.ifc_class || (P._dw && P._dw.ifc) || (_cat && _cat.ifc_class) || 'Element') + ' ' + op.id))), op.carried ? op.carried.guid : (_ownId || gn++), pdx, (tp && tp.type_name) || (P._dw && P._dw.device) || undefined, srcPl);   // §WALKED-NAME (DISC_WALK_SCHEDULE_SOURCE §8): a walked fixture keeps its family name (Name) and device word (ObjectType)
          if (_sg) productByGuid.set(_sg, prodE);
          if (srcRep && _src.openingsOf(_sg).length) _srcHosts.push([prodE, _sg]);
          if (tp) seedTyped++;
          if (P._dw && P._dw.ifc && !window.__ifcNoWalkSet) { const wk = [!!P._dw.provisional, String(P._dw.prov || ''), String(P._dw.hostState || ''), String(P._dw.heightBasis || '')].join('|'); (walkSets.get(wk) || walkSets.set(wk, []).get(wk)).push(prodE); }
          productByFeature.set(op.id, prodE); if (fid !== op.id) productByFeature.set(fid, prodE);
          mark.add(op, cls, prodE, op.carried ? op.carried.guid : _og);
          if (tp && tp.material) (matProducts[tp.material] = matProducts[tp.material] || []).push(prodE);   // §L13.3 material dress
          if (AP && fs && P.glass && P.color != null && P.opacity > 0 && P.opacity < 1) {   // §L45 a glazed body of the DXF import: its glass colour + Transparency (synthetic_ref.json glass)
            if (AP.style(fs, [((P.color >> 16) & 255) / 255, ((P.color >> 8) & 255) / 255, (P.color & 255) / 255], Math.round((1 - P.opacity) * 1e6) / 1e6)) { seedColoured++; seedGlass++; }
            if (tp && AP.pset(prodE, tp.props)) seedPsets++;
          } else if (AP && fs && tp) { if (AP.style(fs, tp.colour)) seedColoured++; if (AP.pset(prodE, tp.props)) seedPsets++; }
          seeded++;
          continue;
        }
        if (op.op_type === 'GEOM_SLAB' || op.op_type === 'GEOM_ROOF' || op.op_type === 'GEOM_COLUMN' || op.op_type === 'GEOM_BEAM' || op.op_type === 'GEOM_STAIR') {   // §SLAB/§ROOF: a product a cut can void (productByFeature), not a wall
          const pe = drawnProduct(op);
          if (pe) { productByFeature.set(op.id, pe); mark.add(op, op.parameters.ifc_class, pe); }
          else console.log(TAG + ' §SLAB-EXPORT fid=' + op.id + ' skipped reason=no-folded-mesh (non-rigid edit and nothing on screen to write)');
        } else if (op.op_type === 'GEOM_WALL') {
          const wall = wallProduct(op);
          if (wall) { wallByFeature.set(op.id, wall); walls++; mark.add(op, 'IfcWall', wall); }
          else console.log(TAG + ' §WALL-EXPORT fid=' + op.id + ' skipped reason=no-folded-mesh (non-rigid edit and nothing on screen to write)');
        } else if (op.op_type === 'GEOM_SWEEP') {   // §ROUTE-EXPORT (prompts/MODELLER_EXPORT_ROUNDTRIP.md — Witness: W-ROUTE-IFC-EXPORT): a run a person drew with the Route tool is written as one IfcFlowSegment
          if (op.parameters._dw || op.parameters._rw) { walkerRuns++; continue; }   // a walker's or a building drop's run: not written here, counted in §IFC-SWEEP
          const mesh = _meshByFid.get(op.id), fs = mesh ? triFaceSet(mesh) : null;
          if (!fs) { runsNoMesh++; continue; }
          productByFeature.set(op.id, productFromRep(api.CreateIfcEntity(mID, T.IFCSHAPEREPRESENTATION, ctx, label('Body'), label('Tessellation'), [fs]), T.IFCFLOWSEGMENT, 'Route ' + op.id, gn++));
          runs++;
        } else if (op.op_type === 'GEOM_EXTRUDE_POLY') {
          const pts = op.parameters.profile.points, depth = op.parameters.depth;
          if (!pts) continue;   // HONEST SCOPE: circle profile (profile.circle) → IfcCircleProfileDef export is a scoped follow-up; arc/sector profile (profile.arc) IFC export likewise a follow-up (compound arc+line profile); skip, don't crash the export
          const x = _XF[String(op.id)];
          if (x && x.nonRigid) {   // §WALL-XF (X0): a grid scale stretched it — its folded triangles, never the raw row at the origin
            const mesh = _meshByFid.get(op.id), fs = mesh ? triFaceSet(mesh) : null;
            if (!fs) continue;
            const wall = productFromRep(api.CreateIfcEntity(mID, T.IFCSHAPEREPRESENTATION, ctx, label('Body'), label('Tessellation'), [fs]), T.IFCWALL, 'Wall ' + op.id, gn++);
            wallByFeature.set(op.id, wall); walls++; xfStat.polyTess++;
            if (!firstWall) firstWall = { points: pts, depth };
            continue;
          }
          const cpts = pts.map(pt => api.CreateIfcEntity(mID, T.IFCCARTESIANPOINT, [len(pt[0]), len(pt[1])]));
          cpts.push(cpts[0]);                                 // close the ring
          const poly = api.CreateIfcEntity(mID, T.IFCPOLYLINE, cpts);
          const prof = api.CreateIfcEntity(mID, T.IFCARBITRARYCLOSEDPROFILEDEF, T.IFC4.IfcProfileTypeEnum.AREA, label('Wall'), poly);
          const solid = api.CreateIfcEntity(mID, T.IFCEXTRUDEDAREASOLID, prof, place3([0, 0, 0]), z3(), plm(depth));
          // §WALL-XF (X0): a moved / rotated sketch solid stands where the fold put it (its own placement); an unmoved one is written as before
          const wall = _isMoved(x) ? productFromRep(api.CreateIfcEntity(mID, T.IFCSHAPEREPRESENTATION, ctx, label('Body'), label('SweptSolid'), [solid]), T.IFCWALL, 'Wall ' + op.id, gn++, null, null, xfPlacement(x, 0))
            : product(solid, T.IFCWALL, 'Wall ' + op.id, gn++);
          if (_isMoved(x)) xfStat.polyMoved++;
          wallByFeature.set(op.id, wall); walls++;
          if (!firstWall) firstWall = { points: pts, depth };
        } else if (op.op_type === 'GEOM_CUT') {
          // §CUT-MOVE/§CUT-RESIZE: the IfcOpeningElement is the SAME net-overridden void the worker subtracts — an
          // active GEOM_CUT_MOVE/GEOM_CUT_RESIZE on this cut moves/resizes the exported void too; the signed
          // GEOM_CUT row is never rewritten.
          const _cmOv = _cutMoves ? _cutMoves.byCut[String(op.id)] : null;
          // §PARAM-THROUGH: a through-host hole in an edited wall is the void the fold subtracted (its extent = the wall's current thickness)
          const _tv = op.carried ? null : (_CUTAT[String(op.id)] || {}).void;
          const { c1, c2, yaw } = _tv || (_cmOv ? window.CutMove.applyOverrides(op.parameters.void, _cmOv) : op.parameters.void);
          const dx = Math.abs(c2[0] - c1[0]), dy = Math.abs(c2[1] - c1[1]), dz = Math.abs(c2[2] - c1[2]);
          const cx = (c1[0] + c2[0]) / 2, cy = (c1[1] + c2[1]) / 2, z0 = Math.min(c1[2], c2[2]);
          const rectPlace = api.CreateIfcEntity(mID, T.IFCAXIS2PLACEMENT2D, api.CreateIfcEntity(mID, T.IFCCARTESIANPOINT, [len(0), len(0)]), null);
          const rect = api.CreateIfcEntity(mID, T.IFCRECTANGLEPROFILEDEF, T.IFC4.IfcProfileTypeEnum.AREA, label('Void'), rectPlace, plm(dx || 1e-3), plm(dy || 1e-3));
          const voidSolid = api.CreateIfcEntity(mID, T.IFCEXTRUDEDAREASOLID, rect, place3([cx, cy, z0]), z3(), plm(dz || 1e-3));
          // §WALL-XF: a host moved / rotated AFTER its cut carries the hole with it in the fold; the opening's placement is that same motion
          const _at = op.carried ? null : _CUTAT[String(op.id)], _hx = _at ? _XF[String(_at.parent)] : null;
          let _opl = null;
          // §8b (SPEC_DAGEVU_SLIDE.md): a turned void = its straight box placed by the turn about its own centre (composed as F ∘ A⁻¹ with A the turn back)
          const _trn = yaw ? { c: Math.cos(yaw), s: -Math.sin(yaw), tx: cx - Math.cos(yaw) * cx - Math.sin(yaw) * cy, ty: cy + Math.sin(yaw) * cx - Math.cos(yaw) * cy, tz: 0 } : null, _id = { c: 1, s: 0, tx: 0, ty: 0, tz: 0 };
          if ((_at && _hx) || _trn) { if (_hx && (_hx.nonRigid || _at.nonRigid)) xfStat.openingsNonRigid++; else { let M = _at && _hx ? xfCompose(_hx, _at) : _id; if (_trn) M = xfCompose(M, _trn); M = xfBoxProper(M, cy); if (_isMoved(M)) { _opl = xfPlacement(M, 0); xfStat.openingsMoved++; } } }
          const opening = _opl ? productFromRep(api.CreateIfcEntity(mID, T.IFCSHAPEREPRESENTATION, ctx, label('Body'), label('SweptSolid'), [voidSolid]), T.IFCOPENINGELEMENT, 'Opening ' + op.id, gn++, [null, null], null, _opl)
            : product(voidSolid, T.IFCOPENINGELEMENT, op.carried ? (op.carried.name || 'Opening') : 'Opening ' + op.id, op.carried ? op.carried.guid : gn++, [null, null]);
          if (op.carried) { carriedCuts++; if (!(wallByFeature.get(op.parent) || productByFeature.get(op.parent))) carriedCutNoHost++; }
          openings++;
          const wall = wallByFeature.get(op.parent) || productByFeature.get(op.parent);
          if (wall) {
            const rel = api.CreateIfcEntity(mID, T.IFCRELVOIDSELEMENT, api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, guid(gn++)),
              null, null, null, new T.Handle(wall.expressID), new T.Handle(opening.expressID));
            api.WriteLine(mID, rel); rels++; if (!wallByFeature.get(op.parent)) voidsOfInserts++;
          }
          const ffid = op.parameters.slide && op.parameters.slide.fillingFid;   // §D59 (d) the opening's filling (door / window), written once every product exists
          if (ffid != null) pendingFills.push([opening, ffid]);
        } else if (op.op_type === 'GEOM_ARRAY') {
          const parentOp = ops.find(o => o.id === op.parent);
          if (!parentOp || parentOp.op_type !== 'GEOM_EXTRUDE_POLY') continue;   // HONEST SCOPE: only the demoed leaf types export
          const P = op.parameters, pp = parentOp.parameters;
          const count = Math.max(1, P.count | 0);
          const deltas = _arrayDeltas(P, count);
          const v0 = P.formula ? _getPath(pp, P.paramPath) : null;
          const pts = pp.profile.points;
          if (!pts) continue;   // HONEST SCOPE: array of a circle- or arc/sector-profile parent — same skip as the parent above
          const memberHandles = [];
          // No formula → every instance is geometrically IDENTICAL to the template → build the B-rep
          // representation ONCE and reuse it via an IfcRepresentationMap + per-instance IfcMappedItem
          // (the standard IFC "block insert" pattern) instead of duplicating N identical solids.
          let repMap = null;
          if (!P.formula) {
            const cpts = pts.map(pt => api.CreateIfcEntity(mID, T.IFCCARTESIANPOINT, [len(pt[0]), len(pt[1])]));
            cpts.push(cpts[0]);
            const poly = api.CreateIfcEntity(mID, T.IFCPOLYLINE, cpts);
            const prof = api.CreateIfcEntity(mID, T.IFCARBITRARYCLOSEDPROFILEDEF, T.IFC4.IfcProfileTypeEnum.AREA, label('Member'), poly);
            const solid = api.CreateIfcEntity(mID, T.IFCEXTRUDEDAREASOLID, prof, place3([0, 0, 0]), z3(), plm(pp.depth));
            const baseRep = api.CreateIfcEntity(mID, T.IFCSHAPEREPRESENTATION, ctx, label('Body'), label('SweptSolid'), [solid]);
            repMap = api.CreateIfcEntity(mID, T.IFCREPRESENTATIONMAP, place3([0, 0, 0]), baseRep);
          }
          for (let i = 0; i < count; i++) {
            const d = deltas[i];
            let rep;
            if (repMap) {
              // pure translation: Axis1/Axis2/Axis3=null (identity rotation), Scale=null (1.0)
              const xform = api.CreateIfcEntity(mID, T.IFCCARTESIANTRANSFORMATIONOPERATOR3D, null, null,
                api.CreateIfcEntity(mID, T.IFCCARTESIANPOINT, [len(d.dx), len(d.dy), len(d.dz)]), null, null);
              const mapped = api.CreateIfcEntity(mID, T.IFCMAPPEDITEM, repMap, xform);
              rep = api.CreateIfcEntity(mID, T.IFCSHAPEREPRESENTATION, ctx, label('Body'), label('MappedRepresentation'), [mapped]);
            } else {
              const depth = _evalFormula(P.formula, { i, n: count, v0 });
              const cpts = pts.map(pt => api.CreateIfcEntity(mID, T.IFCCARTESIANPOINT, [len(pt[0]), len(pt[1])]));
              cpts.push(cpts[0]);
              const poly = api.CreateIfcEntity(mID, T.IFCPOLYLINE, cpts);
              const prof = api.CreateIfcEntity(mID, T.IFCARBITRARYCLOSEDPROFILEDEF, T.IFC4.IfcProfileTypeEnum.AREA, label('Member'), poly);
              const solid = api.CreateIfcEntity(mID, T.IFCEXTRUDEDAREASOLID, prof, place3([d.dx, d.dy, d.dz]), z3(), plm(depth));
              rep = api.CreateIfcEntity(mID, T.IFCSHAPEREPRESENTATION, ctx, label('Body'), label('SweptSolid'), [solid]);
            }
            // IfcMember: base8 (GlobalId..Tag) + PredefinedType = 9 args
            const member = productFromRep(rep, T.IFCMEMBER, 'Array ' + op.id + ' #' + i, gn++, [T.IFC4.IfcMemberTypeEnum.MULLION]);
            memberHandles.push(member); arrayMembers++;
          }
          // ONE shared IfcMemberType + IfcRelDefinesByType — the real IFC TYPING relationship (not
          // aggregation) expressing "these N instances came from the same array template" (see file header).
          const typeGuid = api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, guid(gn++));
          const memberType = api.CreateIfcEntity(mID, T.IFCMEMBERTYPE, typeGuid, null, label('Array ' + op.id + ' Type'), null, null, null, null, null,
            T.IFC4.IfcMemberTypeEnum.MULLION);
          api.WriteLine(mID, memberType);
          const relGuid = api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, guid(gn++));
          const relType = api.CreateIfcEntity(mID, T.IFCRELDEFINESBYTYPE, relGuid, null, null, null,
            memberHandles.map(m => new T.Handle(m.expressID)), new T.Handle(memberType.expressID));
          api.WriteLine(mID, relType);
          arrays++;
          if (!firstArray) firstArray = { count, memberCount: memberHandles.length, sharedGeometry: !!repMap };
        }
      }

      // §TYPE T4: one IfcWallType per USED type (Name = its name), its IfcMaterialLayerSet when it has layers (associated to the type, and to each
      // instance through an IfcMaterialLayerSetUsage at that wall's own offset), and ONE IfcRelDefinesByType over its instances — the same relation
      // the array writer makes above (IfcMemberType), one pattern. A typed GlobalId would come from an extracted type (§5); a typed-by-hand type gets a new one.
      if (_types) {
        const TENT = { IfcWallType: 'IFCWALLTYPE', IfcSlabType: 'IFCSLABTYPE', IfcCoveringType: 'IFCCOVERINGTYPE', IfcRoofType: 'IFCROOFTYPE', IfcColumnType: 'IFCCOLUMNTYPE', IfcBeamType: 'IFCBEAMTYPE', IfcStairType: 'IFCSTAIRTYPE', IfcDoorType: 'IFCDOORTYPE', IfcWindowType: 'IFCWINDOWTYPE', IfcFurnitureType: 'IFCFURNITURETYPE', IfcSystemFurnitureElementType: 'IFCSYSTEMFURNITUREELEMENTTYPE', IfcSanitaryTerminalType: 'IFCSANITARYTERMINALTYPE', IfcElectricApplianceType: 'IFCELECTRICAPPLIANCETYPE' }, TENUM = { IfcWallType: 'IfcWallTypeEnum', IfcSlabType: 'IfcSlabTypeEnum', IfcCoveringType: 'IfcCoveringTypeEnum', IfcRoofType: 'IfcRoofTypeEnum', IfcDoorType: 'IfcDoorTypeEnum', IfcWindowType: 'IfcWindowTypeEnum' };
        // §PALETTE (SPEC_DESIGNER_PARITY.md §5): a door / window type (a palette component type) adds its operation / partitioning enum (IFC4: NOTDEFINED, the
        // file states nothing more here); an EXTRACTED type keeps its source GlobalId when no element of this file already carries it (the §M3B-CARRY reserve rule)
        const TEXTRA = { IfcDoorType: (op) => [enumOf('IfcDoorTypeOperationEnum', op || 'NOTDEFINED'), null, null], IfcWindowType: () => [enumOf('IfcWindowTypePartitioningEnum', 'NOTDEFINED'), null, null] }, usedTypeGuid = new Set();
        const typeGuid = (TE) => { const g = TE.source && TE.source.type_guid; if (g && /^[0-9A-Za-z_$]{22}$/.test(g) && !(_reserved && _reserved.has(g)) && !usedTypeGuid.has(g)) { usedTypeGuid.add(g); tst.sourceGuids++; return g; } return guid(gn++); };
        const tst = { types: 0, instances: 0, layerSets: 0, layers: 0, usages: 0, skipped: 0, sourceGuids: 0, components: 0 }, matByName = new Map();
        const material = (nm) => { if (!matByName.has(nm)) { const m = api.CreateIfcEntity(mID, T.IFCMATERIAL, label(nm), null, null); api.WriteLine(mID, m); matByName.set(nm, m); } return matByName.get(nm); };
        const WG = window.WallGeom, opById = new Map(ops.map(r => [r.id, r]));
        _types.I.inst.forEach((fids, key) => {
          const TE = _types.DP.typeEffective(key, _types.ops); if (!TE || !TENT[TE.cls] || T[TENT[TE.cls]] == null) { tst.skipped++; return; }
          const prods = fids.map(f => ({ f, p: wallByFeature.get(+f) || wallByFeature.get(f) || productByFeature.get(+f) })).filter(x => x.p);
          if (!prods.length) return;
          // §12.2 (SPEC_REVIT_LENS.md — Witness: W-DOOR-SWING): a typed door's operation is read from its type, so its doors that open another way get a type of their own, with the same name
          const byOp = new Map(); prods.forEach(x => { const k = _swingOf.get(+x.f) || ''; (byOp.get(k) || byOp.set(k, []).get(k)).push(x); });
          let ty = null; byOp.forEach((some, op) => {
            const one = api.CreateIfcEntity(mID, T[TENT[TE.cls]], api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, typeGuid(TE)), null, label(String(TE.name)), null, null, null, null, null, null, ...(TE.cls === 'IfcFurnitureType' ? [enumOf('IfcAssemblyPlaceEnum', 'NOTDEFINED')] : []), enumOf(TENUM[TE.cls] || TE.cls + 'Enum', 'NOTDEFINED'), ...(TEXTRA[TE.cls] ? TEXTRA[TE.cls](op) : []));
            api.WriteLine(mID, one); ty = ty || one; tst.types++; tst.instances += some.length; if (TEXTRA[TE.cls]) tst.components++;
            api.WriteLine(mID, api.CreateIfcEntity(mID, T.IFCRELDEFINESBYTYPE, api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, guid(gn++)), null, null, null, some.map(x => new T.Handle(x.p.expressID)), new T.Handle(one.expressID)));
          });
          const L = Array.isArray(TE.params.layers) && TE.params.layers.length ? TE.params.layers : null;
          if (!L) return;
          const ml = L.map(l => api.CreateIfcEntity(mID, T.IFCMATERIALLAYER, material(String(l.material || 'Layer')), api.CreateIfcType(mID, T.IFCNONNEGATIVELENGTHMEASURE, +l.thickness), null, label(String(l.material || 'Layer')), null, null, null));
          ml.forEach(e => api.WriteLine(mID, e));
          const set = api.CreateIfcEntity(mID, T.IFCMATERIALLAYERSET, ml, label(String(TE.name)), null); api.WriteLine(mID, set); tst.layerSets++; tst.layers += ml.length;
          api.WriteLine(mID, api.CreateIfcEntity(mID, T.IFCRELASSOCIATESMATERIAL, api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, guid(gn++)), null, null, null, [new T.Handle(ty.expressID)], new T.Handle(set.expressID)));
          // one usage per distinct offset (a wall's justification places its layers): the offset of the band's first face from the axis (wall_geom.js offsets)
          const byOff = new Map();
          prods.forEach(x => { const o = opById.get(+x.f), P = o ? o.parameters : {}; const off = WG ? WG.offsets(+TE.params.thickness, P.justify)[0] : -TE.params.thickness / 2;
            const k = off.toFixed(9); (byOff.get(k) || byOff.set(k, { off, list: [] }).get(k)).list.push(x.p); });
          byOff.forEach(({ off, list }) => {
            const use = api.CreateIfcEntity(mID, T.IFCMATERIALLAYERSETUSAGE, set, enumOf('IfcLayerSetDirectionEnum', 'AXIS2'), enumOf('IfcDirectionSenseEnum', 'POSITIVE'), len(off), null);
            api.WriteLine(mID, use); tst.usages++;
            api.WriteLine(mID, api.CreateIfcEntity(mID, T.IFCRELASSOCIATESMATERIAL, api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, guid(gn++)), null, null, null, list.map(p => new T.Handle(p.expressID)), new T.Handle(use.expressID)));
          });
        });
        console.log(TAG + ' §TYPE-IFC types=' + tst.types + ' instances=' + tst.instances + ' layerSets=' + tst.layerSets + ' layers=' + tst.layers + ' usages=' + tst.usages + ' materials=' + matByName.size + ' skipped=' + tst.skipped + ' doorWindowTypes=' + tst.components + ' sourceGuids=' + tst.sourceGuids + ' (IfcRelDefinesByType one per type)');
      }

      mark.write();
      // §11 the walk sets, written once each.
      const _ws0 = Date.now(), _wsHeap0 = (typeof performance !== 'undefined' && performance.memory) ? performance.memory.usedJSHeapSize : 0;
      let walkFixtures = 0, walkProvisional = 0, wsN = 0;
      walkSets.forEach((prods, wk) => {
        const parts = wk.split('|'), prov = parts[0] === 'true';
        const hp = [api.CreateIfcEntity(mID, T.IFCPROPERTYSINGLEVALUE, label('Provisional'), null, api.CreateIfcType(mID, T.IFCBOOLEAN, prov), null),
          api.CreateIfcEntity(mID, T.IFCPROPERTYSINGLEVALUE, label('Provenance'), null, api.CreateIfcType(mID, T.IFCTEXT, parts[1]), null),
          api.CreateIfcEntity(mID, T.IFCPROPERTYSINGLEVALUE, label('HostState'), null, api.CreateIfcType(mID, T.IFCTEXT, parts[2]), null)];
        if (parts[3]) hp.push(api.CreateIfcEntity(mID, T.IFCPROPERTYSINGLEVALUE, label('HeightBasis'), null, api.CreateIfcType(mID, T.IFCTEXT, parts[3]), null));   // §DRAWN-WALK: only a drawn piece states one
        const ps = api.CreateIfcEntity(mID, T.IFCPROPERTYSET, spatialGid(5000000 + 2 * wsN), null, label(WALK_SET), null, hp); api.WriteLine(mID, ps);
        api.WriteLine(mID, api.CreateIfcEntity(mID, T.IFCRELDEFINESBYPROPERTIES, spatialGid(5000000 + 2 * wsN + 1), null, null, null, prods, ps));
        wsN++; walkFixtures += prods.length; if (prov) walkProvisional += prods.length;
      });
      console.log(TAG + ' §IFC-WALKSET sets=' + wsN + ' fixtures=' + walkFixtures + ' provisional=' + walkProvisional + (window.__ifcNoWalkSet ? ' OFF(witness switch)' : '') + ' ms=' + (Date.now() - _ws0) +
        ' heapDeltaMB=' + (_wsHeap0 ? ((performance.memory.usedJSHeapSize - _wsHeap0) / 1048576).toFixed(1) : 'n/a'));
      // §GRID-EXPORT (prompts/SPEC_MOVE_GRID.md §5 — Witness: W-GRID-EXPORT): the opened file's own grid, each line where it stands now: one IfcGrid per grid of the file, its axes as straight lines in world
      // metres, in the storey it was in. Written only with the opened building's own elements (as its storeys are).
      const _gx = _fidByGuid && Object.keys(_fidByGuid).length && window.Bonsai && window.Bonsai.grid && window.Bonsai.grid.exportRows ? window.Bonsai.grid.exportRows() : null;
      if (_gx) {
        const G = new Map(); _gx.rows.forEach(r => { (G.get(r.grid_guid) || G.set(r.grid_guid, []).get(r.grid_guid)).push(r); }); let n = 0, ax = 0, short = 0;
        G.forEach((L, gg) => {
          const set = (k) => L.filter(r => (r.axis_set || 'U') === k).map(r => { ax++; return api.CreateIfcEntity(mID, T.IFCGRIDAXIS, r.tag == null ? null : label(String(r.tag)), api.CreateIfcEntity(mID, T.IFCPOLYLINE, [pt2([r.x0, r.y0]), pt2([r.x1, r.y1])]), api.CreateIfcType(mID, T.IFCBOOLEAN, true)); });
          let U = set('U'), V = set('V'); const W = set('W');
          if (!V.length && U.length > 1) { const of = L.filter(r => (r.axis_set || 'U') === 'U'), dir = r => Math.atan2(r.y1 - r.y0, r.x1 - r.x0), par = r => Math.abs(Math.sin(dir(r) - dir(of[0]))) < 0.02, all = U; U = all.filter((_, i) => par(of[i])); V = all.filter((_, i) => !par(of[i])); }   // a file that names one family only: split by direction
          if (!U.length || !V.length) { short++; return; }   // IFC wants both families
          const id = /^[0-9A-Za-z_$]{22}$/.test(String(gg)) ? gg : guid(gn++), e = api.CreateIfcEntity(mID, T.IFCGRID, api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, id), null, L[0].grid_name == null ? null : label(String(L[0].grid_name)), null, null, worldPl, null, U, V, W.length ? W : null, null);
          api.WriteLine(mID, e); const st = L[0].storey != null && storeys.get('§M:' + L[0].storey); (st ? st.products : buildingProducts).push(e); n++;
        });
        console.log(TAG + ' §GRID-EXPORT grids=' + n + ' axes=' + ax + ' moved=' + _gx.moved + ' ' + JSON.stringify(_gx.lines.map(l => [l.label, +l.d.toFixed(4)])) + (short ? ' notWritten=' + short + ' (one family of lines only)' : ''));
      }
      // §IFC-SPATIAL: aggregation + containment, then one log line with the counts (read it).
      const rel = (type, a, b) => api.WriteLine(mID, api.CreateIfcEntity(mID, type, spatialGid(500000 + (gn++)), null, null, null, a, b));
      rel(T.IFCRELAGGREGATES, project, [site]);
      if (_src) {   // §EXPORT-SHAPE: the openings of a source-shaped host, from the source (skipped where a GEOM_CUT already exports that opening)
        const cutOpen = new Set(ops.filter(o => o.op_type === 'GEOM_CUT' && o.parameters && o.parameters.slide && o.parameters.slide.opening).map(o => o.parameters.slide.opening));
        _srcHosts.forEach(([host, hg]) => _src.openingsOf(hg).forEach(oo => {
          if (cutOpen.has(oo.opening)) return; const orow = _src.byGuid[oo.opening]; if (!orow) { srcStat.openingNoRow++; return; }
          let o2 = null; try { o2 = productFromRep(_srcW.rep(orow).handle, T.IFCOPENINGELEMENT, 'Opening', oo.opening, [null, null], null, _srcW.placement(orow)); } catch (e) { if (++srcStat.failed <= 3) console.log(TAG + ' §IFC-SRC-SHAPE opening failed ' + oo.opening + ': ' + e.message); return; }
          api.WriteLine(mID, api.CreateIfcEntity(mID, T.IFCRELVOIDSELEMENT, api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, guid(gn++)), null, null, null, new T.Handle(host.expressID), new T.Handle(o2.expressID)));
          srcStat.openings++; openings++; rels++;
          const f = oo.filling ? productByGuid.get(oo.filling) : null;
          if (f) { api.WriteLine(mID, api.CreateIfcEntity(mID, T.IFCRELFILLSELEMENT, api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, guid(gn++)), null, null, null, new T.Handle(o2.expressID), new T.Handle(f.expressID))); srcStat.fills++; fillsRels++; }
        }));
        console.log(TAG + ' §IFC-SRC-SHAPE sourceShaped=' + srcStat.shaped + ' edited=' + srcStat.edited + ' bboxMoved=' + srcStat.bboxMoved + ' forced=' + srcStat.forced + ' noRow=' + srcStat.noRow + ' failed=' + srcStat.failed +
          ' openings=' + srcStat.openings + ' openingNoRow=' + srcStat.openingNoRow + ' fills=' + srcStat.fills + ' linesCopied=' + _srcW.lines() + ' styleDropped=' + _srcW.styleFailed() + ' storedRows=' + Object.keys(_src.byGuid).length + ' heapMB=' + (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 'n/a') + ' angleUnit=' + (_srcAngle ? 'source#' + _src.angleUnit : 'RADIAN') + ' ms=' + (Date.now() - _srcT0));
      }
      pendingFills.forEach(([opening, ffid]) => { const f = productByFeature.get(ffid); if (!f) return;
        api.WriteLine(mID, api.CreateIfcEntity(mID, T.IFCRELFILLSELEMENT, api.CreateIfcType(mID, T.IFCGLOBALLYUNIQUEID, guid(gn++)), null, null, null, new T.Handle(opening.expressID), new T.Handle(f.expressID))); fillsRels++; });
      if (pendingFills.length) console.log(TAG + ' §IFC-FILLS cuts_naming_a_fill=' + pendingFills.length + ' fills_written=' + fillsRels + ' voids_of_inserted_bodies=' + voidsOfInserts);
      rel(T.IFCRELAGGREGATES, site, [building]);
      const stList = [...new Set(storeys.values())].sort((a, b) => a.elev - b.elev);
      if (stList.length || spaces.length) rel(T.IFCRELAGGREGATES, building, stList.map(s => s.e).concat(spaces));   // §ROOM: rooms decompose the building with its storeys (one relation)
      for (const st of stList) if (st.products.length) rel(T.IFCRELCONTAINEDINSPATIALSTRUCTURE, st.products, st.e);
      if (buildingProducts.length) rel(T.IFCRELCONTAINEDINSPATIALSTRUCTURE, buildingProducts, building);
      Object.keys(matProducts).sort().forEach(name => { const mat = api.CreateIfcEntity(mID, T.IFCMATERIAL, label(name), null, null); api.WriteLine(mID, mat); rel(T.IFCRELASSOCIATESMATERIAL, matProducts[name], mat); });
      if (Object.keys(matProducts).length) console.log(TAG + ' §IFC-MATERIAL ' + JSON.stringify(Object.keys(matProducts).sort().map(n => [n, matProducts[n].length])));
      if (_lvT) console.log(TAG + ' §LEVEL-IFC storeys=' + LGm.levels(ops).length + ' contained=' + _lvStat.contained + ' byLevel=' + JSON.stringify(_lvStat.by) + ' ' + JSON.stringify(LGm.levels(ops).map(L => [L.name, L.z, L.elevation])));
      if (_msUsed) console.log(TAG + ' §RT-STOREYS declared=' + _ms.list.length + ' written=' + _msStat.written + ' viaLevel=' + _msStat.viaLevel + ' contained=' + _msStat.contained + ' notDeclared=' + _msStat.notDeclared + ' basis=' + _ms.basis + ' ambiguousNames=' + JSON.stringify(_ms.ambiguous) + ' ' + JSON.stringify(_ms.list.map(m => [m.name, m.z, m.elevation])));
      console.log(TAG + ' §IFC-SPATIAL storeys=' + stList.length + ' ' + JSON.stringify(stList.map(s => [s.e.Name && s.e.Name.value, s.elev, s.products.length])) +
        ' inBuilding=' + buildingProducts.length + ' contexts=1');
      let bytes = window.Dxf2Ifc ? window.Dxf2Ifc.fixHeader(api.SaveModel(mID)) : api.SaveModel(mID);
      api.CloseModel(mID);
      // §WALL-ARC: web-ifc 0.0.77 writes an IfcIndexedPolyCurve's IfcArcIndex / IfcLineIndex segments as "((1.2.3.),…)" (measured 2026-12-12, page + node
      // builds), which no reader accepts. The curve is written with Segments = $ and its own segment list is put in the text here, one line per curve.
      if (polyPatch.length) {
        let txt = ''; for (let i = 0; i < bytes.length; i += 0x8000) txt += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        let patched = 0;
        polyPatch.forEach(pp => { const re = new RegExp('(#' + pp.curve.expressID + '=IFCINDEXEDPOLYCURVE\\(#\\d+,)\\$(,)'); if (re.test(txt)) { txt = txt.replace(re, '$1' + pp.segs + '$2'); patched++; } });
        bytes = Uint8Array.from(txt, ch => ch.charCodeAt(0));
        console.log(TAG + ' §WALL-ARC indexed-poly-curves=' + polyPatch.length + ' segments-written=' + patched);
      }
      if (wallStat.line || wallStat.arc || wallStat.tess) console.log(TAG + ' §WALL-EXPORT walls line=' + wallStat.line + ' arc=' + wallStat.arc + ' moved=' + wallStat.moved + ' tessellated=' + wallStat.tess + ' joined=' + wallStat.joined + (wallStat.mirrored ? ' mirrored=' + wallStat.mirrored : '') + ' (Axis + SweptSolid Body each)');
      if (slabStat.floor || slabStat.ceiling || slabStat.flatroof || slabStat.room || slabStat.roof || slabStat.tess) console.log(TAG + ' §SLAB-EXPORT floor=' + slabStat.floor + ' ceiling=' + slabStat.ceiling +
        ' flatroof=' + slabStat.flatroof + ' room=' + slabStat.room + ' roof=' + slabStat.roof + ' moved=' + slabStat.moved + ' tessellated=' + slabStat.tess + ' classes=' + JSON.stringify(slabCls));
      console.log(TAG + ' §WALL-XF placed sketchSolidsMoved=' + xfStat.polyMoved + ' sketchSolidsTessellated=' + xfStat.polyTess + ' openingsMoved=' + xfStat.openingsMoved + ' openingsNonRigid=' + xfStat.openingsNonRigid + (_xfWhy ? ' QUERY-FAILED=' + _xfWhy : ''));
      if (runs || walkerRuns || runsNoMesh) console.log(TAG + ' §IFC-SWEEP drawn=' + runs + ' walkerRunsNotWritten=' + walkerRuns + ' noMesh=' + runsNoMesh);
      console.log(TAG + ' build walls=' + walls + ' openings=' + openings + ' rels=' + rels + ' arrays=' + arrays + ' arrayMembers=' + arrayMembers + ' bytes=' + bytes.length);
      // §IFC-SEED — the seeded half, with its refusals NAMED. seedNoMesh > 0 means real elements were
      // left out rather than exported as a fake box; that is deliberate (§PRIME LESSON) and must stay loud.
      if (carried) console.log(TAG + ' §M3B-BUILD carriedInserts=' + carriedIns + ' carriedCuts=' + carriedCuts + ' (no host product: ' + carriedCutNoHost + ') derivedSkeletonSkipped=' + derivedSkipped + ' skipDerivedClasses=' + JSON.stringify([...(carried.skipDerivedClasses || [])]));
      console.log(TAG + ' §IFC-SEED seeded=' + seeded + ' tris=' + seedTris + ' anchorsExcluded=' + seedAnchors +
        ' noMeshSkipped=' + seedNoMesh + ' proxyTyped=' + seedProxy + ' typed=' + seedTyped + ' coloured=' + seedColoured + ' glass=' + seedGlass + ' psets=' + seedPsets + ' byClass=' + JSON.stringify(seedByClass));
      return { bytes, walls, openings, rels, arrays, arrayMembers, firstWall, firstArray, slabs: slabCls,
               seeded, seedTris, seedAnchors, seedNoMesh, seedProxy, seedTyped, seedColoured, seedPsets, seedByClass, walkSets: wsN, walkFixtures, walkProvisional, srcShape: _src ? srcStat : null,
               storeySay: LGm && LGm.storeySay ? LGm.storeySay(_msUsed || (_msBasis && _msBasis.reason) ? _msBasis : null) : '' };
    },

    // Build + trigger a browser download of the .ifc file.
    async exportModel(opts) {
      const r = await this.build();
      if (!opts || opts.download !== false) {
        try {
          const blob = new Blob([r.bytes], { type: 'application/x-step' });
          const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
          a.download = (opts && opts.name) || 'bonsai_model.ifc'; document.body.appendChild(a); a.click();
          setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        } catch (e) { console.warn(TAG + ' download failed ' + e); }
      }
      return r;
    },

    // Re-import exported bytes and read geometry back (used by the witness to prove the round-trip).
    async reimport(bytes) {
      const api = await this._init();
      const T = window.WebIFC;
      const id = api.OpenModel(bytes);
      const wallIds = api.GetLineIDsWithType(id, T.IFCWALL);
      const openIds = api.GetLineIDsWithType(id, T.IFCOPENINGELEMENT);
      const relIds = api.GetLineIDsWithType(id, T.IFCRELVOIDSELEMENT);
      const solidIds = api.GetLineIDsWithType(id, T.IFCEXTRUDEDAREASOLID);
      const memberIds = api.GetLineIDsWithType(id, T.IFCMEMBER);
      const memberTypeIds = api.GetLineIDsWithType(id, T.IFCMEMBERTYPE);
      const relTypeIds = api.GetLineIDsWithType(id, T.IFCRELDEFINESBYTYPE);
      const mappedItemIds = api.GetLineIDsWithType(id, T.IFCMAPPEDITEM);
      const repMapIds = api.GetLineIDsWithType(id, T.IFCREPRESENTATIONMAP);
      // read back the FIRST member's extruded depth (proves a formula-varied instance round-trips exact)
      let memberDepths = [];
      for (let i = 0; i < memberIds.size(); i++) {
        const m = api.GetLine(id, memberIds.get(i), true);
        const rep = m.Representation && m.Representation.Representations && m.Representation.Representations[0];
        const solid = rep && rep.Items && rep.Items[0];
        if (solid && solid.Depth != null) memberDepths.push(Number(solid.Depth.value));
      }
      // read the WALL solid's profile polygon + extrude depth back — find the extruded solid whose
      // SweptArea is an arbitrary-closed profile (the wall), NOT the rectangle void prism.
      let firstProfile = null, firstDepth = null;
      for (let i = 0; i < solidIds.size(); i++) {
        const s = api.GetLine(id, solidIds.get(i), true);
        const sa = s.SweptArea;
        if (sa && sa.OuterCurve) {
          firstProfile = (sa.OuterCurve.Points || []).map(pt => pt.Coordinates.map(c => Number(c.value !== undefined ? c.value : c)));
          firstDepth = Number(s.Depth.value);
          break;
        }
      }
      // §IFC-SPATIAL read-back: the spatial tree and how many products are contained
      const nOf = t => api.GetLineIDsWithType(id, t).size();
      const cIds = api.GetLineIDsWithType(id, T.IFCRELCONTAINEDINSPATIALSTRUCTURE);
      let contained = 0; for (let i = 0; i < cIds.size(); i++) { const r = api.GetLine(id, cIds.get(i)); contained += (r.RelatedElements || []).length; }
      const spatial = { projects: nOf(T.IFCPROJECT), sites: nOf(T.IFCSITE), buildings: nOf(T.IFCBUILDING), storeys: nOf(T.IFCBUILDINGSTOREY),
        aggregates: nOf(T.IFCRELAGGREGATES), containRels: cIds.size(), contained };
      console.log(TAG + ' §IFC-SPATIAL reimport ' + JSON.stringify(spatial));
      // §DXF-CONVERT C2 (DXF2BIM lane L3): products read back BY CLASS, so a converted model's walls/slabs/roof/doors/windows
      // can be compared with what was committed (additive read-back; nothing written changes).
      const byClass = { IfcWall: nOf(T.IFCWALL), IfcSlab: nOf(T.IFCSLAB), IfcRoof: nOf(T.IFCROOF), IfcDoor: nOf(T.IFCDOOR), IfcWindow: nOf(T.IFCWINDOW),
        IfcOpeningElement: nOf(T.IFCOPENINGELEMENT), IfcBuildingElementProxy: nOf(T.IFCBUILDINGELEMENTPROXY) };
      console.log(TAG + ' reimport byClass ' + JSON.stringify(byClass));
      const out = { walls: wallIds.size(), openings: openIds.size(), rels: relIds.size(), solids: solidIds.size(), firstProfile, firstDepth,
        members: memberIds.size(), memberTypes: memberTypeIds.size(), relTypes: relTypeIds.size(), memberDepths,
        mappedItems: mappedItemIds.size(), repMaps: repMapIds.size(), spatial, byClass };
      api.CloseModel(id);
      console.log(TAG + ' reimport walls=' + out.walls + ' openings=' + out.openings + ' rels=' + out.rels + ' solids=' + out.solids +
        ' members=' + out.members + ' memberTypes=' + out.memberTypes + ' relTypes=' + out.relTypes + ' mappedItems=' + out.mappedItems + ' repMaps=' + out.repMaps);
      return out;
    }
  };

  window.Bonsai = window.Bonsai || {};
  window.Bonsai.ifc = Ifc;
  console.log(TAG + ' module loaded');
})();
