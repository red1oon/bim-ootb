// bonsai_kernel.js — Bonsai authoring FACE (host side): fold a kernel_ops op-row into a THREE
// mesh placed in A.scene. prompts/BONSAI_KERNEL_RESEARCH.md Item 2 leg 1 (in-viewer kernel worker).
// LAZY: the worker (and the ~22MB occt wasm) spawns only on first author() — a normal viewer
// session that never authors pays nothing. three.js BufferGeometry is built host-side from the
// raw arrays the worker returns; the worker never touches THREE (clean ESM/global separation).
(function () {
  'use strict';
  const TAG = '§BONSAI';
  const _self = (typeof document !== 'undefined' && document.currentScript) ? document.currentScript.src : (typeof location !== 'undefined' ? location.href : '');

  // §LOD400-STALL: yield to the browser between CHUNKS of a large fold so it actually gets a paint turn
  // (rAF ties the yield to the paint cycle; setTimeout(0) is the fallback for a non-browser host). Mirrors
  // kernel_ops.js's _yieldFrame — same pattern, separate module (no shared state needed).
  function _nextFrame() {
    return new Promise(resolve => {
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => resolve());
      else setTimeout(resolve, 0);
    });
  }
  function _reportProgress(msg) {
    if (typeof window !== 'undefined' && typeof window.setStat === 'function') { try { window.setStat(msg); } catch (e) { } }
  }

  const Bonsai = {
    _worker: null, _seq: 0, _pending: new Map(), _group: null,

    // occt-wasm needs WASM tail-calls (Chrome 114+/Safari 17.2+, NO Firefox) + Worker support.
    isSupported() {
      return typeof WebAssembly === 'object' && typeof Worker === 'function' && typeof WebAssembly.instantiate === 'function';
    },

    init() {
      if (this._worker) return this._worker;
      if (!this.isSupported()) { console.warn(TAG + ' unsupported host (needs WASM tail-calls + Worker)'); return null; }
      const url = new URL('bonsai_kernel_worker.js?v=5c9f8e9b', _self);   // v10: §CUT-THROUGH flush void faces pushed past the parent face · v9: §CUT-RESIZE GEOM_CUT_RESIZE fold override (cut_move.js netOverrides/applyOverrides) · v8: §CUT-MOVE GEOM_CUT_MOVE fold override (cut_move.js) · v2: GEOM_MOVE PATH A · v3: GEOM_ROTATE tolerant branch · v4: GEOM_ROTATE real occt solid spin · v5: GEOM_SCALE tolerant no-op (W-BONSAI-SCALE; solid scale deferred #3b) · v6: §CUT-ON-ARC seedBoxes (promote box-like insert to B-rep for GEOM_CUT/FILLET) · v7: Tier 1 shoulders GEOM_REVOLVE/SHELL/OFFSET/FILLET_VARIABLE/CHAMFER_DIST_ANGLE/DRAFT + listFaces
      this._worker = new Worker(url.href, { type: 'module' });
      this._worker.onmessage = (e) => {
        const d = e.data || {};
        if (d.ready) { console.log(TAG + ' worker ready'); return; }
        const p = this._pending.get(d.id); if (!p) return;
        this._pending.delete(d.id);
        if (d.ok) p.resolve(d); else p.reject(new Error(d.error));
      };
      // §L33 a worker that cannot load (no network, kernel not cached yet) must not leave its callers waiting for ever: everything pending fails with the reason; the next fold tries again
      this._worker.onerror = (e) => {
        const why = '3D kernel did not load' + (navigator.onLine === false ? ' (offline)' : '') + ': its offline download is not complete, connect once to finish it' + (e && e.message ? ' [' + e.message + ']' : '');
        console.warn(TAG + ' worker error ' + why + ' pending=' + this._pending.size);
        const P = [...this._pending.values()]; this._pending.clear(); this._worker = null; P.forEach(p => p.reject(new Error(why)));
      };
      console.log(TAG + ' init worker spawned');
      return this._worker;
    },

    // §WALL (prompts/SPEC_DESIGNER_PARITY.md §1 — Witness: W-WALL-DRAW): wall_geom.js (the ONE footprint owner) loads on first use — the first
    // fold, export or plan that meets a GEOM_WALL row, or the Wall tool. Loader copied from Bonsai.ifc.lib() (one promise, cleared on error).
    _wgP: null,
    wallGeom() {
      if (window.WallGeom && window.RoofGeom && window.LevelGeom && window.SectionGeom) return Promise.resolve(window.WallGeom);
      if (this._wgP) return this._wgP;
      // §SLAB/§ROOF (SPEC_DESIGNER_PARITY.md §2, §5 "WallGeom, RoofGeom … one lazy module"): roof_geom.js comes with wall_geom.js, one promise
      const one = (f, g) => window[g] ? Promise.resolve() : new Promise((res, rej) => { const s = document.createElement('script'); s.src = new URL(f, _self).href;
        s.onload = () => { console.log(TAG + ' §WALL ' + f.replace(/\?.*$/, '') + ' loaded on first use'); res(); };
        s.onerror = () => { console.warn(TAG + ' LOAD_FAIL ' + f.replace(/\?.*$/, '')); rej(new Error('load failed ' + f.replace(/\?.*$/, ''))); }; document.head.appendChild(s); });
      // §LEVEL (prompts/SPEC_LEVELS_JOINS.md §1 — Witness: W-LEVELS): level_geom.js (what the level rows mean over a log) comes in the same promise
      this._wgP = Promise.all([one('wall_geom.js?v=4fd71a49', 'WallGeom'), one('roof_geom.js?v=e370efe4', 'RoofGeom'), one('level_geom.js?v=37db3fde', 'LevelGeom'), one('section_geom.js?v=fcfadd8b', 'SectionGeom'), one('stair_geom.js?v=ad64d00f', 'StairGeom')]).then(() => window.WallGeom, (e) => { this._wgP = null; throw e; });
      return this._wgP;
    },
    _DRAWN: { GEOM_WALL: 1, GEOM_SLAB: 1, GEOM_ROOF: 1, GEOM_COLUMN: 1, GEOM_BEAM: 1, GEOM_STAIR: 1 },   // §WALL/§SLAB/§ROOF: rows whose worker copy is resolved by wall_geom.js / roof_geom.js
    _needsWallGeom(ops) { return !(window.WallGeom && window.RoofGeom && window.LevelGeom && window.SectionGeom && window.StairGeom) && (ops || []).some(o => o && (this._DRAWN[o.op_type] || o.op_type === 'GEOM_LEVEL' || o.op_type === 'GEOM_LEVEL_SET')); },
    // §PARAM (prompts/SPEC_DESIGNER_PARITY.md §3 GEOM_PARAM — Witness: W-PARAM-EDIT): designer_param.js (Bonsai.params.effective, the ONE owner of an
    // element's parameters now) loads on first use — the first fold / export that meets a GEOM_PARAM row, or the first edit. Loader copied from wallGeom().
    _dpP: null,
    paramLib() {
      if (window.DesignerParam) return Promise.resolve(window.DesignerParam);
      if (this._dpP) return this._dpP;
      // §FAMILY (SPEC_PARAMETRIC_FAMILY.md §0.1): family_flex.js (the stretch-plane rule) arrives with it — the same first use, never at page open
      // §2.0 (SPEC_PARAMETRIC_FAMILY.md §2.0): the shared BOM engine's strategies (viewer/bom_engine, not copied) come first: family_flex sizes through them
      const lib = (have, src, name) => have ? Promise.resolve() : new Promise((res, rej) => { const s = document.createElement('script'); s.src = new URL(src, _self).href;
        s.onload = () => res(); s.onerror = () => rej(new Error('load failed ' + name)); document.head.appendChild(s); });
      const ff = lib(window.BomStrategies, '../viewer/bom_engine/bom_strategies.js?v=b50e5862', 'bom_strategies.js').then(() => lib(window.FamilyFlex, 'family_flex.js?v=475a0c7b', 'family_flex.js'));
      this._dpP = ff.then(() => new Promise((res, rej) => { const s = document.createElement('script'); s.src = new URL('designer_param.js?v=0c65240d', _self).href;
        s.onload = () => res(window.DesignerParam);
        s.onerror = () => { this._dpP = null; console.warn(TAG + ' LOAD_FAIL designer_param.js'); rej(new Error('load failed designer_param.js')); }; document.head.appendChild(s); }))
        .catch(e => { this._dpP = null; throw e; });
      return this._dpP;
    },
    // §TYPE (SPEC_DESIGNER_PARITY.md §4 — Witness: W-TYPE-EDIT): type rows (GEOM_TYPE / _OVERRIDE / GEOM_RETYPE) resolve through the same owner
    // §LEVEL (SPEC_LEVELS_JOINS.md §1.3): a level edit can change a top-bound wall's height — an effective parameter, designer_param.js owns it
    _needsParams(ops) { return !window.DesignerParam && (ops || []).some(o => o && (o.op_type === 'GEOM_PARAM' || o.op_type === 'GEOM_TYPE' || o.op_type === 'GEOM_TYPE_OVERRIDE' || o.op_type === 'GEOM_RETYPE' || o.op_type === 'GEOM_LEVEL_SET' || this._isSplit(o))); },
    // §3b.2 SPLIT (prompts/SPEC_LEVELS_JOINS.md §3b.2 — Witness: W-SPLIT): a wall row that is the second piece of a split (its wall's end is an effective parameter)
    _isSplit(o) { if (!o || o.op_type !== 'GEOM_WALL') return false; const P = typeof o.parameters === 'string' ? JSON.parse(o.parameters) : (o.parameters || {}); return !!(P.split && P.split.of != null); },
    // §3b.2: the holes a split moved to its new piece are cut from that piece, right after its row (it does not exist before) — the ONE re-parenting
    // the worker batch and the IFC writer read. Returns ops unchanged when the log holds no split with cuts.
    splitReorder(ops) {
      const moved = new Map(), par = (o) => (typeof o.parameters === 'string' ? JSON.parse(o.parameters) : (o.parameters || {}));
      for (const o of ops) { if (!this._isSplit(o)) continue; for (const c of (par(o).split.cuts || [])) moved.set(String(c), o.id); }
      if (!moved.size) return ops;
      const cuts = new Map(), out = [];
      for (const o of ops) if (o.op_type === 'GEOM_CUT' && moved.has(String(o.id))) cuts.set(String(o.id), o);
      for (const o of ops) {
        if (o.op_type === 'GEOM_CUT' && moved.has(String(o.id))) continue;
        out.push(o);
        if (!this._isSplit(o)) continue;
        // the worker keys a cut by its op_hash (+ its host's suffix): the moved cut cuts a NEW solid, so its key names the piece's row too (never the
        // shape it left in the cache when it cut the wall before the split)
        for (const c of (par(o).split.cuts || [])) { const k = cuts.get(String(c)); if (!k) continue; const P = Object.assign({}, par(k), { parent: o.id }); out.push(Object.assign({}, k, { parent: o.id, parameters: P, splitOf: par(o).split.of, op_hash: (k.op_hash || ('nohash:' + k.id)) + '@split:' + (o.op_hash || o.id) })); }
      }
      return out;
    },
    // §STAIR-HOLE (prompts/SPEC_STAIRS.md §3a — Witness: W-STAIR-HOLE): a cut tied to a stair (P.stair) is the stair's own plan, read here on every fold (its effective
    // parameters + its own moves, from the SAME expansion the fold applies) and cut LAST, in world coordinates: a floor moved later keeps its hole over the stair.
    // The worker keys a late cut by the solid it cuts. A floor with a later row that picks its edges / faces by number keeps the cut at its place in the log.
    stairHoles(ex, ops) {
      const par = (o) => (typeof o.parameters === 'string' ? JSON.parse(o.parameters) : (o.parameters || {})), S = String;
      if (!ex.some(o => o.op_type === 'GEOM_CUT' && par(o).stair != null)) return ex;
      const SG = window.StairGeom, DP = window.DesignerParam, NUMBERED = { GEOM_FILLET: 1, GEOM_FILLET_VARIABLE: 1, GEOM_SHELL: 1, GEOM_DRAFT: 1, GEOM_CHAMFER_DIST_ANGLE: 1, GEOM_ARRAY: 1 }, plans = new Map(), out = [], late = [];
      const planOf = (k) => {
        if (plans.has(k)) return plans.get(k);
        const { st, moves, bad } = this._stairMoves(ex, k);
        const v = st && !bad ? SG.hole(par(DP ? DP.resolve(st, ops) : st), moves) : null, R = { st, v, why: !st ? 'no-stair' : bad || (v ? null : 'not-a-rectangle') };
        plans.set(k, R); return R;
      };
      ex.forEach((o, i) => {
        const P = o.op_type === 'GEOM_CUT' ? par(o) : null; if (!P || P.stair == null) { out.push(o); return; }
        const R = planOf(S(P.stair)); if (!R.st) { console.log(TAG + ' §STAIR-HOLE fold cut=' + o.id + ' stair=' + P.stair + ' is not in this fold: not cut'); return; }
        if (!R.v) { console.warn(TAG + ' §STAIR-HOLE fold cut=' + o.id + ' stair=' + P.stair + ' kept as placed: ' + R.why); out.push(o); return; }
        const stay = ex.slice(i + 1).some(q => NUMBERED[q.op_type] && S(par(q).parent) === S(P.parent)), v = { c1: [R.v.c1[0], R.v.c1[1], P.void.c1[2]], c2: [R.v.c2[0], R.v.c2[1], P.void.c2[2]], through: 'host', k: 2 };
        if (R.v.yaw != null) v.yaw = R.v.yaw; if (!stay) v.late = true;
        const row = Object.assign({}, o, { parameters: Object.assign({}, P, { void: v }), op_hash: (o.op_hash || ('nohash:' + o.id)) + '@stair:' + [v.c1[0], v.c1[1], v.c2[0], v.c2[1], v.yaw || 0].map(q => q.toFixed(9)).join(',') });
        (stay ? out : late).push(row);
      });
      return out.concat(late);
    },
    // a stair's own motions in an expanded log, in order: { st: its row, moves (stair_geom.js plan reads them), bad: why its plan is no longer known }
    _stairMoves(ex, k) {
      const par = (o) => (typeof o.parameters === 'string' ? JSON.parse(o.parameters) : (o.parameters || {})), S = String, moves = [], by = (P) => moves.push({ dx: +P.dx || 0, dy: +P.dy || 0, dz: +P.dz || 0 }); let st = null, bad = null;
      for (const o of ex) {
        if (o.op_type === 'GEOM_STAIR' && S(o.id) === k) { st = o; continue; }
        if (!st) continue; const P = par(o), mine = P.parent != null && S(P.parent) === k;
        if (o.op_type === 'GEOM_MOVE' && mine) by(P);
        else if (o.op_type === 'GEOM_ROTATE' && mine) moves.push({ turn: (P.drot != null ? P.drot : (P.deg || 0)) * Math.PI / 180 });
        else if (o.op_type === 'GEOM_SCALE' && mine) bad = 'scaled';
        else if (o.op_type === 'GEOM_ROOM_MOVE') (P.members || []).forEach(m => { if (m && S(m.featureId) === k) by(P); });
        else if (o.op_type === 'GEOM_MIRROR') { const M = this._mirrorOf(P); if (M && (P.members || []).some(f => S(f) === k)) moves.push({ mirror: M }); }
        else if (o.op_type === 'GEOM_GRID_MOVE') (P.commands || []).forEach(c => {
          if (!c || S(c.featureId) !== k || c.axis === 'z') return; const n = c.axis === 'n' ? c.n : c.axis === 'x' ? [1, 0] : [0, 1], d = +c.delta || 0;
          if (c.action === 'TRANSLATE') moves.push({ dx: d * n[0], dy: d * n[1] }); else if (c.yawRad || c.tiltXRad || c.tiltYRad) bad = 'stretched-turned'; else moves.push({ stretch: { n, f: c.newScale != null ? c.newScale : 1, t: +c.translateDelta || 0 } }); });
      }
      return { st, moves, bad };
    },
    /** A stair as it stands now, shifted (prompts/SPEC_REVIT_LENS.md §11.1 — Witness: W-COPY-DRAWN): { S (as stair_geom.js fit() reads it), hole } or null when its plan is not known. */
    stairStood(fid, shift, ops) {
      const SG = window.StairGeom, DP = window.DesignerParam, { st, moves, bad } = this._stairMoves(this._rideExpand(ops), String(fid)); if (!st || bad) return null;
      const r = DP ? DP.resolve(st, ops) : st, P = typeof r.parameters === 'string' ? JSON.parse(r.parameters) : r.parameters, M = moves.concat({ dx: shift[0], dy: shift[1], dz: shift[2] || 0 }), hole = SG.hole(P, M);
      return hole ? { S: SG.stood(P, M), hole } : null;
    },
    // the first-use loads a fold / query needs before it builds the worker batch (wall / slab / roof footprints, effective parameters)
    // §FLIP (prompts/SPEC_REVIT_LENS.md §10.4 — Witness: W-DOOR-FLIP): door_flip.js, before the first fold of a log with a door turned over, and at the first door selected
    _flP: null,
    flipLib() {
      if (!this._flP) this._flP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = new URL('door_flip.js?v=1401c027', _self).href; s.onload = () => res(window.DoorFlip); s.onerror = () => { this._flP = null; rej(new Error('load failed door_flip.js')); }; document.head.appendChild(s); });
      return this._flP;
    },
    _needsFlip(ops) { return !window.DoorFlip && (ops || []).some(o => { if (!o || o.op_type !== 'GEOM_PARAM') return false; const P = typeof o.parameters === 'string' ? JSON.parse(o.parameters) : (o.parameters || {}); return P.path === 'flipHand' || P.path === 'flipSide'; }); },
    async _needLibs(ops) { if (this._needsParams(ops)) await this.paramLib(); if (this._needsFlip(ops)) await this.flipLib(); if (this._needsWallGeom(ops)) await this.wallGeom(); await this._needCatalogMeshes(ops); },
    // §9 NO LOD-200 BOX (prompts/SPEC_PALETTE_LIBRARY.md §9 — Witness: W-INSERT-NO-BOX): a catalog insert draws its real mesh at once, so the catalog's mesh
    // store is loaded BEFORE a fold that holds one (it used to fold a box and refine later); a component with no mesh is refused per op by meshArrays
    async _needCatalogMeshes(ops) {
      const L = window.Bonsai && window.Bonsai.library; if (!L || !L.ensureMesh) return;
      const h = (ops || []).find(o => o && o.op_type === 'GEOM_INSERT' && o.parameters && o.parameters.hash != null && !o.parameters.realGeomHash && (L.get(o.parameters.hash) || {}).gh);
      if (h) { try { await L.ensureMesh(h.parameters.hash); } catch (e) { console.warn(TAG + ' §INSERT-MESH load fail ' + (e && e.message)); } }
      const no = (ops || []).filter(o => o && o.op_type === 'GEOM_INSERT' && o.parameters && o.parameters.hash != null && !o.parameters.realGeomHash && L.get(o.parameters.hash) && !L.hasMesh(o.parameters.hash));
      if (no.length) console.log('§INSERT-NO-MESH n=' + no.length + ' first=#' + no[0].id + ' hash=' + no[0].parameters.hash + ' — refused at fold, never a box');
    },
    // the worker copy of a GEOM_WALL row: its parameters + the footprint wall_geom.js resolves (P._fp). §SLAB/§ROOF: a GEOM_SLAB gets its ring and
    // z-range, a GEOM_ROOF its planar faces, from roof_geom.js (SPEC_DESIGNER_PARITY.md §2). Every other row passes as it is.
    _resolveWall(o) {
      if (!o || !this._DRAWN[o.op_type]) return o;
      if (!window.WallGeom || !window.RoofGeom) throw new Error(o.op_type + ' ' + o.id + ': wall_geom.js / roof_geom.js are not loaded (await Bonsai.wallGeom() first)');
      const P = typeof o.parameters === 'string' ? JSON.parse(o.parameters) : o.parameters;
      let fp;
      if (o.op_type === 'GEOM_SLAB') { const s = window.RoofGeom.slab(P); fp = { ring: s.ring, z0: s.z0, z1: s.z1 }; }
      else if (o.op_type === 'GEOM_ROOF') fp = { faces: window.RoofGeom.roof(P).faces };
      else if (o.op_type === 'GEOM_COLUMN') { const c = window.SectionGeom.column(P); fp = { rings: c.rings, z0: c.z0, z1: c.z1 }; }   // §2d: its section's rings where it stands
      else if (o.op_type === 'GEOM_BEAM') { const b = window.SectionGeom.beam(P); fp = { rings: b.rings, vec: b.vec, z0: b.z0 }; }
      else if (o.op_type === 'GEOM_STAIR') { const s = window.StairGeom.stair(P); fp = { rings: s.rings, vec: s.vec, z0: s.z0 }; }   // §STAIR (SPEC_STAIRS.md §2): its side outline swept across its width
      else fp = { segs: window.WallGeom.footprint(P).segs };
      return Object.assign({}, o, { parameters: Object.assign({}, P, { _fp: fp }) });
    },

    // §WALL-JOINS (prompts/SPEC_LEVELS_JOINS.md §2 — Witness: W-WALL-JOINS): the joins of the log's drawn walls, DERIVED on every fold from
    // their axes (wall_geom.js deriveJoins, the one owner): who joins whom "as drawn" (op order), the caps from where the walls stand now. Each wall's
    // moves and turns are read from the SAME expansion the fold applies (_rideExpand: its own rows, derived rides, level edits); a grid-stretched
    // wall takes no derived join (it keeps its stored one). Memoised per op array. null = no drawn wall / wall_geom.js not loaded.
    // J.pivots (§2c — Witness: W-JOINS-CURVED): turn row id → the point it turns its wall about (the centre of the wall's own footprint, never of a cap).
    _wjMemo: null,
    wallJoins(ops) {
      const WG = window.WallGeom; if (!WG || !WG.deriveJoins || !ops) return null;
      if (this._wjMemo && this._wjMemo.ops === ops) return this._wjMemo.J;
      if (!ops.some(o => o.op_type === 'GEOM_WALL')) { this._wjMemo = { ops, J: null }; return null; }
      const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0, par = (o) => (typeof o.parameters === 'string' ? JSON.parse(o.parameters) : (o.parameters || {}));
      const ex = this._rideExpand(ops), DP = window.DesignerParam, pi = DP ? DP.index(ops) : null, walls = new Map(), skip = new Set(), corners = [];
      ex.forEach((o, i) => {
        if (o.op_type === 'GEOM_JOIN') { const P = par(o); corners.push({ at: i, a: P.a, b: P.b, kind: P.kind }); return; }   // §3 Trim/Extend to corner, §3c to a T (SPEC_LEVELS_JOINS.md)
        if (o.op_type === 'GEOM_WALL') { walls.set(String(o.id), { id: o.id, at: i, P: pi && (pi.size || pi.typed || pi.topBound || pi.splits) ? DP.resolve(o, ops).parameters : par(o), moves: [] }); return; }
        const P = par(o);
        if (o.op_type === 'GEOM_MOVE') { const w = walls.get(String(P.parent)); if (w) w.moves.push({ at: i, dx: +P.dx || 0, dy: +P.dy || 0, dz: +P.dz || 0 }); }
        else if (o.op_type === 'GEOM_MIRROR') { const M = this._mirrorOf(P); if (M) (P.members || []).forEach(f => { const w = walls.get(String(f)); if (w) w.moves.push({ at: i, mirror: M }); }); }   // §3b.1 MIRROR: a reflection in op order (deriveJoins composes it)
        else if (o.op_type === 'GEOM_ROTATE') { const w = walls.get(String(P.parent)); if (w) w.moves.push({ at: i, rot: (P.drot != null ? P.drot : (P.deg || 0)) * Math.PI / 180, row: o.id }); }   // §2c: the worker's own angle
        else if (o.op_type === 'GEOM_SCALE') skip.add(String(P.parent));
        // §2b (SPEC_LEVELS_JOINS.md §2b): a grid move's TRANSLATE and a room move are translations — the same moves (a grid SCALE stretches: skipped)
        else if (o.op_type === 'GEOM_GRID_MOVE') (P.commands || []).forEach(c => { if (!c || c.featureId == null) return; const w = walls.get(String(c.featureId)); if (c.action === 'TRANSLATE' && w) { const dd = +c.delta || 0; w.moves.push({ at: i, dx: c.axis === 'n' ? dd * c.n[0] : c.axis === 'x' ? dd : 0, dy: c.axis === 'n' ? dd * c.n[1] : c.axis === 'y' ? dd : 0, dz: c.axis === 'z' ? dd : 0 }); } else skip.add(String(c.featureId)); });
        else if (o.op_type === 'GEOM_ROOM_MOVE') (P.members || []).forEach(m => { if (!m || m.featureId == null) return; const w = walls.get(String(m.featureId)); if (w) w.moves.push({ at: i, dx: +P.dx || 0, dy: +P.dy || 0, dz: +P.dz || 0 }); });
      });
      const list = [...walls.values()].map(w => Object.assign(w, { skip: skip.has(String(w.id)) }));
      const J = WG.deriveJoins(list, corners); J.pivots = {}; list.forEach(w => { if (!w.skip && J.byId[String(w.id)]) w.moves.forEach(m => { if (m.pv) J.pivots[String(m.row)] = m.pv; }); });
      const ms = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : 0) - t0;
      if (J.stats.joined || J.stats.derived || J.notes.length) console.log(TAG + ' §WALL-JOINS fold walls=' + J.stats.walls + ' joined=' + J.stats.joined + ' L=' + J.pairs.filter(p => p[2] === 'L').length + ' T=' + J.pairs.filter(p => p[2] === 'T').length + ' corners3=' + J.pairs.filter(p => p[2] === 'C').length +
        ' derived=' + J.stats.derived + ' keptStored=' + J.stats.keptStored + ' broken=' + J.stats.broken + ' skipped=' + list.filter(w => w.skip).length + ' ms=' + Math.round(ms) + (J.notes.length ? ' notes=' + JSON.stringify(J.notes.slice(0, 6)) : ''));
      this._wjMemo = { ops, J };
      return J;
    },
    // §3b.1 MIRROR (prompts/SPEC_LEVELS_JOINS.md §3b.1 — Witness: W-MIRROR): a GEOM_MIRROR row's line as {p, u} (a point on it, its direction); null = no line
    _mirrorOf(P) { const L = P && P.line; if (!L || !L[0] || !L[1]) return null; const ux = L[1][0] - L[0][0], uy = L[1][1] - L[0][1]; return Math.hypot(ux, uy) > 1e-9 ? { p: [+L[0][0], +L[0][1]], u: [ux, uy] } : null; },
    // a wall row with its derived join (P._jc) and a key part for it (the worker keys the leaf op_hash + ':p' + _pk: §PARAM's mechanism)
    _withJoin(o, jc) {
      const P = Object.assign({}, typeof o.parameters === 'string' ? JSON.parse(o.parameters) : o.parameters), s = JSON.stringify(jc, (k, v) => (typeof v === 'number' ? Math.round(v * 1e9) / 1e9 : v));
      let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
      P._jc = jc; P._pk = (P._pk || '') + 'j' + ('0000000' + h.toString(16)).slice(-8);
      return Object.assign({}, o, { parameters: P });
    },

    _fold(op) {
      const w = this.init();
      if (!w) return Promise.reject(new Error('bonsai unsupported'));
      const id = ++this._seq;
      return new Promise((resolve, reject) => {
        this._pending.set(id, { resolve, reject });
        w.postMessage({ id, op });
      });
    },

    // PRELOAD — background-fetch the heavy assets (occt wasm + any others, e.g. the iDempiere seed.db)
    // with per-asset streamed progress, and WARM the kernel worker from the fetched bytes (single download,
    // no re-fetch). Built to be called on the Morpheus red-pill pulse so the surface is hot on entry, with a
    // status shower driven by onProgress({asset, loaded, total, pct, done}). The occt asset is warm:true (the
    // bytes drive OcctKernel.init in the worker); others (the seed.db) are cache-warm fetches.
    async _fetchProgress(url, key, onProgress) {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(url + ' ' + resp.status);
      const total = +resp.headers.get('Content-Length') || 0;
      const reader = resp.body.getReader();
      const chunks = []; let loaded = 0, mark = 0;
      for (; ;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value); loaded += value.length;
        if (onProgress) onProgress({ asset: key, loaded, total, pct: total ? loaded / total : 0 });
        if (loaded - mark >= 4e6) { mark = loaded; console.log(TAG + ' load ' + key + ' ' + (loaded / 1e6).toFixed(1) + '/' + (total / 1e6).toFixed(1) + 'MB'); }
      }
      const buf = new Uint8Array(loaded); let off = 0;
      for (const c of chunks) { buf.set(c, off); off += c.length; }
      if (onProgress) onProgress({ asset: key, loaded, total: total || loaded, pct: 1, done: true });
      console.log(TAG + ' load ' + key + ' DONE ' + (loaded / 1e6).toFixed(1) + 'MB');
      return buf.buffer;
    },

    preload(opts, onProgress) {
      if (typeof opts === 'function') { onProgress = opts; opts = null; }
      if (this._preload) return this._preload;
      const occt = new URL('lib/kernel/occt-wasm.wasm', _self).href;
      const assets = (opts && opts.assets) || [{ key: 'occt-wasm', url: occt, warm: true }];
      this._preload = (async () => {
        for (const a of assets) {
          let bytes = null;
          try { bytes = await this._fetchProgress(a.url, a.key, onProgress); }
          catch (e) { console.warn(TAG + ' preload ' + a.key + ' failed ' + e); continue; }
          if (a.warm && bytes && this.isSupported()) {
            const w = this.init();
            const id = ++this._seq;
            const warmed = new Promise((res, rej) => this._pending.set(id, { resolve: res, reject: rej }));
            w.postMessage({ id, warm: true, wasm: bytes }, [bytes]);   // transfer bytes → worker inits from them
            await warmed;
            console.log(TAG + ' preload warmed worker from ' + a.key);
          }
        }
        return true;
      })();
      return this._preload;
    },

    // §LAYER-SOLID-SEED / §CHAIN-SURVIVES-LAYER-CUT: the SAME seed computation foldChainToScene runs
    // (below), factored out so queryEdges/queryFaces can seed too — PRE-EXISTING GAP found while building
    // this: neither ever passed seedBoxes, so edge/face-picking a §CUT-ON-ARC box-promoted wall for a
    // SECOND parent-mutating op (Fillet/Shell/Offset/Draft after a Cut) threw "parent not found" in the
    // worker exactly like an un-promoted insert did before §CUT-ON-ARC — box-seeded and layer-seeded alike.
    // Fixing it here closes that gap for BOTH (not layer-specific), which is what the spec's
    // §CHAIN-SURVIVES-LAYER-CUT claim actually needs (fillet must reach a layer-cut solid's real edges).
    /** An insert at the size its own rows or its type's give it (§FAMILY, §FAMILY-TYPE): the ONE reading, for a part the page folds and for a wall whose holes the worker cuts. */
    _sized(op, ops) { const DP = window.DesignerParam; if (!DP || !ops) return op; const I = DP.index(ops), k = String(op.id); return (I.size && I.by.has(k)) || (I.typed && I.of.has(k)) ? DP.resolve(op, ops) : op; },
    _computeSeeds(ops) {
      const PARENT_MUTATING = new Set(['GEOM_CUT', 'GEOM_FILLET', 'GEOM_SHELL', 'GEOM_OFFSET', 'GEOM_FILLET_VARIABLE', 'GEOM_CHAMFER_DIST_ANGLE', 'GEOM_DRAFT']);
      const cutFilletParents = new Set();
      for (const o of ops) { if (PARENT_MUTATING.has(o.op_type)) { const P = typeof o.parameters === 'string' ? JSON.parse(o.parameters) : o.parameters; if (P && P.parent != null) cutFilletParents.add(P.parent); } }
      const seedBoxes = {}; const seedLayers = {}; const promoted = new Set();
      for (const row of ops) {
        if (row.op_type !== 'GEOM_INSERT' || !cutFilletParents.has(row.id)) continue; const o = this._sized(row, ops), pk = o !== row && o.parameters._pk;   // pk: the digest of its size, for the keys of its cuts
        const box = this._insertCutBox(o);
        if (box) { seedBoxes[o.id] = pk ? Object.assign({ pk }, box) : box; promoted.add(o.id); continue; }
        const ls = this._insertCutLayerSeed(o);
        if (ls) { if (pk) ls.pk = pk; seedLayers[o.id] = ls; promoted.add(o.id); }
      }
      return { seedBoxes, seedLayers, hasSeed: promoted.size > 0, hasLayerSeed: Object.keys(seedLayers).length > 0, promoted };
    },

    // EDGE-PICK support: ask the worker for the edge midpoints of a parent feature's solid (in canonical
    // getSubShapes order). The host renders these as pickable markers; the picked indices ride a GEOM_FILLET op.
    //
    // §GEOM-INSERT-FILTER (found building §CHAIN-SURVIVES-LAYER-CUT): a SEPARATE pre-existing bug from the
    // seedBoxes gap above — the worker's ops loop (buildSolids) has no GEOM_INSERT case; it falls into the
    // LEAF branch, which calls applyFeature and THROWS "unknown op_type GEOM_INSERT". foldChainToScene has
    // always filtered GEOM_INSERT rows out before sending ops to the worker (`kernelOps`, GEOM_INSERT folds
    // host-side); queryEdges/queryFaces never did — they always sent the WHOLE raw op-log including every
    // GEOM_INSERT row, so edge/face-pick has THROWN on any scene with even one insert since day one. Never
    // surfaced before because the only fillet witness (witness_e2e_fillet.js) always `#b-clear`s first (an
    // insert-free scene). Filtering here mirrors foldChainToScene's own kernelOps filter exactly.
    async queryEdges(parentId) {
      const w = this.init();
      if (!w) return Promise.reject(new Error('bonsai unsupported'));
      const ops = (window.Bonsai.oplog && window.Bonsai.oplog._geomOps) ? window.Bonsai.oplog._geomOps() : [];
      await this._needLibs(ops);
      const s = this._computeSeeds(ops);
      const kernelOps = this._kernelOps(ops);
      const id = ++this._seq;
      return new Promise((resolve, reject) => {
        this._pending.set(id, { resolve, reject });
        w.postMessage({ id, listEdges: { ops: kernelOps, parentId, seedBoxes: s.hasSeed ? s.seedBoxes : undefined, seedLayers: s.hasLayerSeed ? s.seedLayers : undefined } });
      });
    },

    // §FACE-PICK (Tier 1 GEOM_SHELL/GEOM_DRAFT): ask the worker for the face midpoints of a parent feature's
    // solid (canonical getSubShapes('face') order). Mirrors queryEdges() exactly — the picked indices ride a
    // GEOM_SHELL (facesToRemove) or GEOM_DRAFT (the one pulled face) op. Same §GEOM-INSERT-FILTER fix.
    async queryFaces(parentId) {
      const w = this.init();
      if (!w) return Promise.reject(new Error('bonsai unsupported'));
      const ops = (window.Bonsai.oplog && window.Bonsai.oplog._geomOps) ? window.Bonsai.oplog._geomOps() : [];
      await this._needLibs(ops);
      const s = this._computeSeeds(ops);
      const kernelOps = this._kernelOps(ops);
      const id = ++this._seq;
      return new Promise((resolve, reject) => {
        this._pending.set(id, { resolve, reject });
        w.postMessage({ id, listFaces: { ops: kernelOps, parentId, seedBoxes: s.hasSeed ? s.seedBoxes : undefined, seedLayers: s.hasLayerSeed ? s.seedLayers : undefined } });
      });
    },

    // §WALL-Q (SPEC_DESIGNER_PARITY.md §1): exact facts of folded features, read off the SAME fold the scene shows (the worker's cache):
    // want = {volume, union, xf}. volume = BRepGProp volume per fid (W-WALL-DRAW W1–W3); union = the volume of their fuse (W2: no overlap,
    // no gap); xf = §WALL-XF, the rigid placement the fold applied to each feature + each cut's parent placement at the cut (the IFC writer).
    // ops (optional) = the active rows to fold; default the live op-log up to the history cursor.
    async queryFeatures(fids, want, ops) {
      const w = this.init();
      if (!w) throw new Error('bonsai unsupported');
      const O = window.Bonsai.oplog;
      ops = ops || (O && O._geomOps ? O._geomOps().slice(0, O.cursor) : []);
      await this._needLibs(ops);
      const s = this._computeSeeds(ops), kernelOps = this._kernelOps(ops);
      const id = ++this._seq;
      const d = await new Promise((resolve, reject) => {
        this._pending.set(id, { resolve, reject });
        w.postMessage({ id, query: Object.assign({ ops: kernelOps, fids: fids || [], seedBoxes: s.hasSeed ? s.seedBoxes : undefined, seedLayers: s.hasLayerSeed ? s.seedLayers : undefined }, want || {}) });
      });
      return d.query;
    },

    // Fold a whole op-log CHAIN -> array of mesh payloads (the feature tree, evaluated in one pass).
    // seedBoxes (optional): {featureId: {c1,c2}} pre-seeds B-rep boxes for box-like inserts that are cut/fillet
    // targets (§CUT-ON-ARC) so the worker can subtract a void from a baked ARC wall.
    // seedLayers (optional, §LAYER-SOLID-SEED): {featureId: {positions,indices,layers:[{start,count},…]}}
    // pre-seeds a REAL per-layer solid (fused from N buildTriFace+sewAndSolidify solids, one per authored
    // material layer) for inserts _insertCutBox refused but _insertCutLayerSeed resolved.
    _foldChain(ops, seedBoxes, seedLayers) {
      const w = this.init();
      if (!w) return Promise.reject(new Error('bonsai unsupported'));
      const id = ++this._seq;
      return new Promise((resolve, reject) => {
        this._pending.set(id, { resolve, reject });
        // cmKeyDrop: W-FOLD-INCR-PARITY RED control only (window.__cmKeyDrop = a feature id whose §CUT-MOVE-KEY suffix the worker ignores)
        const cmKeyDrop = (typeof window !== 'undefined' && window.__cmKeyDrop != null) ? window.__cmKeyDrop : undefined;
        // pKeyDrop: W-PARAM-EDIT P6 RED control only (window.__paramKeyDrop = true: the worker ignores the §PARAM ':p' key suffix)
        const pKeyDrop = (typeof window !== 'undefined' && window.__paramKeyDrop === true) ? true : undefined;
        w.postMessage({ id, ops, seedBoxes, seedLayers, cmKeyDrop, pKeyDrop });
      });
    },

    // §CUT-ON-ARC (W-E2E-CUT): the exact world-AABB corners of a box-like insert, or null if the placed geometry
    // is NOT an axis-aligned box (rotated wall / non-box component) → the caller refuses the cut (non-invent: we
    // never approximate a non-box shape). Built from foldInsert's UN-MOVED placement so the worker's in-order
    // GEOM_MOVE/ROTATE branches still apply transforms to the promoted box.
    _insertCutBox(op) {
      if (!window.Bonsai.library) return null;
      let fold; try { fold = window.Bonsai.library.foldInsert(op, null, null); } catch (e) { return null; }
      const p = fold && fold.positions; if (!p || p.length < 24) return null;   // need ≥ 8 verts
      let xmin = Infinity, ymin = Infinity, zmin = Infinity, xmax = -Infinity, ymax = -Infinity, zmax = -Infinity;
      for (let i = 0; i < p.length; i += 3) {
        if (p[i] < xmin) xmin = p[i]; if (p[i] > xmax) xmax = p[i];
        if (p[i + 1] < ymin) ymin = p[i + 1]; if (p[i + 1] > ymax) ymax = p[i + 1];
        if (p[i + 2] < zmin) zmin = p[i + 2]; if (p[i + 2] > zmax) zmax = p[i + 2];
      }
      const sx = xmax - xmin, sy = ymax - ymin, sz = zmax - zmin;
      if (!(sx > 1e-6 && sy > 1e-6 && sz > 1e-6)) return null;                  // degenerate
      const tol = 1e-4 * Math.max(sx, sy, sz);
      const near = (v, lo, hi) => Math.abs(v - lo) <= tol || Math.abs(v - hi) <= tol;
      for (let i = 0; i < p.length; i += 3) {                                   // every vert ON an AABB face plane → axis-aligned box
        if (!(near(p[i], xmin, xmax) && near(p[i + 1], ymin, ymax) && near(p[i + 2], zmin, zmax))) return null;
      }
      return { c1: [xmin, ymin, zmin], c2: [xmax, ymax, zmax] };
    },

    // §LAYER-SOLID-SEED — Implementing CUT_GATE_CSG_SPEC.md §THE CALL — Witness: W-LAYER-SOLID-SEED.
    // The refinement path for an insert _insertCutBox refused (not a plain box — a real authored
    // multi-layer wall, per §3c NOT idealizable as N boxes without inventing away real per-layer detail
    // like corner notches/reveals). Returns the WORLD-space positions+indices of the insert's REAL fold
    // (the SAME buffer bonsai_library.js already renders, unchanged) plus its per-layer triangle ranges
    // (component_geometry_layers, carried hash-keyed via arc_editable.js → registerRealGeometry →
    // Library.layersFor) — the worker slices these ranges into N real solids (buildTriFace+sewAndSolidify,
    // already-vendored, previously unused by the cut path) and fuses them into ONE seed solid, non-invent
    // (every vertex is the extractor's own, nothing idealized). null if there is no realGeomHash, or that
    // hash carries no layer index, or the fold itself fails — the caller then leaves the insert un-seeded
    // (the SAME honest refuse _insertCutBox already produces for a non-box, non-layered insert).
    _insertCutLayerSeed(op) {
      if (!window.Bonsai.library) return null;
      const P = typeof op.parameters === 'string' ? JSON.parse(op.parameters) : op.parameters;
      if (!P || !P.realGeomHash) return null;
      let layers = window.Bonsai.library.layersFor(P.realGeomHash);
      // §SLIDE-SEED (§SLIDE-REAL-WALLS Phase B): an UNCUT host body (slide_hosts patch — its authored openings are GEOM_CUT
      // rows) has no layer index but IS one closed real solid, so it seeds as a SINGLE range through the same
      // buildTriFace+sewAndSolidify path a layered wall takes — the "single-range seed opens it to plain walls" the
      // Phase M verdict named. Every vertex is the extractor's own (opening subtraction disabled), nothing idealized.
      const uncut = (!layers || !layers.length) && window.Bonsai.library.isUncutBody && window.Bonsai.library.isUncutBody(P.realGeomHash);
      if ((!layers || !layers.length) && !uncut) return null;
      let fold; try { fold = window.Bonsai.library.foldInsert(op, null, null); } catch (e) { return null; }
      if (!fold || !fold.positions || !fold.indices || !fold.positions.length || !fold.indices.length) return null;
      if (uncut) layers = [{ start: 0, count: fold.indices.length / 3 }];
      return { positions: fold.positions, indices: fold.indices, layers: layers.map(l => ({ start: l.start, count: l.count })) };
    },

    // §LAYER-SOLID-SEED: can a GEOM_CUT/FILLET/… target this insert AT ALL — the plain-box path
    // (_insertCutBox) or the real-per-layer-mesh path (_insertCutLayerSeed) above. Used both by the UI cut
    // gate (modeller.html bCut.onclick) and the E2E harness's `cuttable` candidate filter, so both ask the
    // SAME production gate rather than re-implementing the eligibility check twice.
    canCut(op) {
      if (!op) return false;
      if (op.op_type !== 'GEOM_INSERT') return true;   // a non-insert solid is already worker-native B-rep
      if (this._insertCutBox(op)) return true;
      return !!this._insertCutLayerSeed(op);
    },

    _buildMesh(d, opts) {
      opts = opts || {};
      const THREE = window.THREE;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(d.positions, 3));
      if (d.normals) geo.setAttribute('normal', new THREE.BufferAttribute(d.normals, 3));
      if (d.indices) geo.setIndex(new THREE.BufferAttribute(d.indices, 1));
      if (!d.normals) geo.computeVertexNormals();
      geo.computeBoundingBox();
      // §ANCHOR (W-E2E-VOID-ANCHOR): an anchorOnly fold becomes a REAL-but-INVISIBLE mesh — a real
      // m.isMesh in the group is REQUIRED (bonsai_gridmove.js _buildBoxByFid/elementData only see real
      // meshes; a bare map entry provably does not ride) but it must never render, never pick, never
      // count. .visible=false (skipped by the renderer AND by every §V1 o.visible pick filter),
      // userData.anchor=true (the unmistakable tag for every count/audit exclusion), minimal
      // MeshBasicMaterial (no lighting cost — it never rasterizes anyway).
      if (d.anchor) {
        const amat = new THREE.MeshBasicMaterial({ color: 0x000000 }); amat.userData.bonsaiOwned = true;   // §FOLD-DISPOSE: freed with its mesh
        const amesh = new THREE.Mesh(geo, amat);
        amesh.name = 'anchor:' + d.featureId;
        amesh.visible = false;
        amesh.userData.featureId = d.featureId;
        amesh.userData.anchor = true;
        return amesh;
      }
      const matOpts = { color: opts.color != null ? opts.color : 0x9fb4c8, metalness: 0.1, roughness: 0.85, side: THREE.DoubleSide };
      // §MAT-PARITY (MODELLER_RENDER_MATERIAL_PARITY.md Task 1): mirror viewer/streaming.js A._getMaterial's
      // own opacity gate exactly (`if (parts.length >= 4 && parts[3] < 1.0) { opts.transparent = true; opts.opacity = a; }`)
      // — glass/IfcWindow etc. now render see-through instead of solid, sourced from real material_rgba alpha
      // (arc_editable.js → bonsai_library.js foldInsert → here). opts.opacity absent/>=1 ⇒ unchanged opaque path.
      if (opts.opacity != null && opts.opacity < 1.0) { matOpts.transparent = true; matOpts.opacity = opts.opacity; }
      const mat = new THREE.MeshStandardMaterial(matOpts);
      mat.userData.bonsaiOwned = true;   // §FOLD-DISPOSE: this mesh's own material (an x-ray clone copies the flag); a borrowed shared one is never flagged
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = opts.name || ('bonsai:' + d.featureId);
      mesh.userData.featureId = d.featureId;
      return mesh;
    },

    // Rebuild A.scene's authored group from a CHAIN of op-rows (history replay = fold ops[0..k]).
    // GEOM_INSERT (a library component = a BAKED mesh, not a B-rep) folds HOST-side via Bonsai.library —
    // it is filtered OUT of the occt worker batch (the worker has no THREE / no component db) and rebuilt
    // here. Order among independent solids doesn't affect geometry, so determinism holds.
    async foldChainToScene(ops, opts) {
      opts = opts || {};
      const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0;
      await this._needLibs(ops);   // §WALL: a log with drawn walls needs their footprint owner before the worker batch
      const g = this.group();
      // §ROOM (SPEC_DESIGNER_PARITY.md §9b): a room (GEOM_SLAB kind room) is drawn as a light translucent volume, so it never hides its walls
      this._roomFids = new Set(); for (const o of ops) if (o.op_type === 'GEOM_SLAB') { const P = typeof o.parameters === 'string' ? JSON.parse(o.parameters) : (o.parameters || {}); if (P.kind === 'room') this._roomFids.add(o.id); }
      // W-BONSAI-MOVE 3-way split: GEOM_INSERT folds HOST-side (baked mesh); everything else (incl. GEOM_MOVE)
      // rides the occt worker so a move can TRANSLATE a wall's B-rep in place (PATH A). GEOM_MOVE rows are ALSO
      // summed here into a net per-parent delta — applied host-side to inserts via foldInsert (PATH B). A move
      // whose parent is an insert harmlessly reaches the worker too: PATH A no-ops (the insert isn't a worker solid).
      // §CUT-ON-ARC: a box-like insert that is the parent of a GEOM_CUT/GEOM_FILLET is PROMOTED to a worker B-rep
      // box (seedBoxes) and rendered by the worker (with the void subtracted) — NOT host-side (else the uncut baked
      // mesh would paint over the cut). Rotated/non-box inserts return null from _insertCutBox → stay host-side
      // (the cut handler refuses them up front, so no dead op reaches here).
      // Tier 1 (§GAP-TO-COMPETITIVE): GEOM_SHELL/OFFSET/FILLET_VARIABLE/CHAMFER_DIST_ANGLE/DRAFT are ALSO
      // parent-mutating ops on a worker B-rep solid (same class as GEOM_CUT/GEOM_FILLET) — an ARC-seeded
      // box-like insert must be promoted for these too, or shelling/drafting a seeded box would throw
      // "parent not found" exactly like an un-promoted cut did before §CUT-ON-ARC.
      // §LAYER-SOLID-SEED: a box-like insert seeds seedBoxes exactly as before (byte-identical path,
      // §NO-BOX-FALLBACK-REGRESSION). An insert _insertCutBox refuses (not a plain box) falls to
      // _insertCutLayerSeed — a real authored multi-layer wall seeds seedLayers instead, so the worker
      // fuses N real per-layer solids into the seed rather than refusing the cut outright. Neither path
      // fires for an insert that resolves NEITHER (stays un-promoted → un-seeded → the SAME "parent not
      // found" refuse a rotated/non-box/non-layered insert already produced before this change).
      // Computed via _computeSeeds (shared with queryEdges/queryFaces — see that method's comment).
      const { seedBoxes, seedLayers, hasSeed, hasLayerSeed, promoted } = this._computeSeeds(ops);
      // §FOLD-INCR (bim-ootb prompts/SPEC_INCREMENTAL_FOLD.md §3 — Witness: W-FOLD-INCR-PARITY): when only host-path inserts are touched,
      // re-derive just those and keep every other mesh. Returns null when the change is not provably host-only → the full replay below.
      if (!opts.full && !opts.load && !this._foldFullForced()) {
        const inc = await this._foldIncremental(ops, promoted, opts, { seedBoxes, seedLayers, hasSeed, hasLayerSeed });
        if (inc) return inc;
      }
      const insertOps = ops.filter(o => o.op_type === 'GEOM_INSERT' && !promoted.has(o.id));
      const kernelOps = this._kernelOps(ops);   // KEEPS GEOM_MOVE → PATH A translates moved walls (+ §LINK-RIDE derived rides)
      const { moveBy, gridBy } = this._netMaps(ops);
      let d, workerFail = null;
      try {
        d = (kernelOps.length || hasSeed) ? await this._foldChain(kernelOps, hasSeed ? seedBoxes : undefined, hasLayerSeed ? seedLayers : undefined) : { meshes: [] };
      } catch (e) {
        // §RELOAD-FOLD (bim-ootb prompts/SPEC_INCREMENTAL_FOLD.md §6.2 item 2 — Witness: W-RELOAD-FOLD): a LOAD fold (restore / reload / import /
        // model key) runs before the building's real meshes register, so a cut's layered / uncut wall cannot be seeded and the worker throws.
        // Draw the host path anyway (a missing mesh stays §LOD400-REFUSEd, never a box) and remember no projection: the next fold is full.
        // An edit's fold still throws — its caller refuses the edit.
        if (!opts.load) throw e;
        workerFail = String((e && e.message) || e);
        console.warn(TAG + ' §RELOAD-FOLD worker-fail reason=' + workerFail + ' kernelOps=' + kernelOps.length + ' (host-path inserts still drawn; the worker solids wait for a fold with their seeds)');
        d = { meshes: [] };
      }
      const r = await this._foldFullBuild(ops, opts, t0, g, promoted, insertOps, moveBy, gridBy, d);
      if (workerFail) { this._proj = null; r.workerFail = workerFail; }
      return r;
    },

    // §LINK-RIDE (bim-ootb prompts/SPEC_INCREMENTAL_FOLD.md §5.4 — Witness: W-LINK-RIDE): a host GEOM_MOVE committed with ride:'derived'
    // moves everything that rides that host (Bonsai.relations → SdgCascade.rideClosure: one hop, then down the chain) by the SAME
    // translation, at fold time. ONE expansion feeds both paths: each derived row is followed by one virtual GEOM_MOVE per rider — the
    // exact row main wrote as `induced:'hosted-by'` — so _netMaps sums it for host-side inserts and the worker batch translates a rider
    // that is a worker solid (its cache key = the host row's op_hash + the rider's id, unique per rider). A row WITHOUT the flag rides
    // nothing: every log written before this change already carries its rider rows and folds exactly as before (no double move).
    // window.__rideGateIgnore = W-LINK-RIDE's L2 RED control only (every non-induced GEOM_MOVE rides, flag or not).
    _rideGateOpen(P) { return !!P && (P.ride === 'derived' || (typeof window !== 'undefined' && window.__rideGateIgnore === true && !P.induced)); },
    // the EXTRACTED relation index (Bonsai.relations.ext); link rows (§5.3) are applied by the fold itself, in op order, below
    _rideIndex() { const R = (typeof window !== 'undefined' && window.Bonsai) ? window.Bonsai.relations : null; return R ? (R.ext ? R.ext() : (R.index ? R.index() : null)) : null; },
    // §LEVEL (prompts/SPEC_LEVELS_JOINS.md §1.3 — Witness: W-LEVELS): the SAME expansion carries a level height change. At an active
    // GEOM_LEVEL_SET z row, everything that stands on that level BEFORE the row (level_geom.js timeline().moveAt) + each one's ride closure (the
    // relation index with the link rows applied up to here, as a derived host move uses), de-duplicated, gets one virtual GEOM_MOVE by dz
    // (induced:'level', not ride:'derived': nothing is expanded twice). A wall's hole is part of its solid, so it follows; its door rides.
    _rideExpand(ops) {
      const idx = this._rideIndex(), M = this._rideMemo;
      if (M && M.ops === ops && M.idx === idx && M.ignore === !!window.__rideGateIgnore) return M.out;
      const SC = window.SdgCascade, par = (o) => (typeof o.parameters === 'string' ? JSON.parse(o.parameters) : o.parameters);
      const hasLevel = ops.some(o => o.op_type === 'GEOM_LEVEL_SET'), LG = window.LevelGeom;
      if (hasLevel && !LG) throw new Error('GEOM_LEVEL_SET rows reached the fold before level_geom.js loaded (await Bonsai.wallGeom() first)');
      let out = ops, rows = 0, kids = 0, lrows = 0, lmoved = 0;
      if (hasLevel || ops.some(o => o.op_type === 'GEOM_MOVE' && this._rideGateOpen(par(o)))) {
        out = [];
        const TL = hasLevel ? LG.timeline(ops) : null, nk = (f) => (f != null && !isNaN(+f) ? +f : f);
        // §LINK-ROWS (§5.3): GEOM_LINK / GEOM_UNLINK rows apply IN OP ORDER over the extracted index — a derived row moves the riders the
        // relations had at ITS place in the log (a door linked to a wall later does not take the wall's earlier moves)
        const links = new Map(); let here = idx, dirty = false;
        for (const o of ops) {
          out.push(o);
          const Ls = SC && SC.linkRows ? SC.linkRows(o) : (SC && SC.linkRow && SC.linkRow(o) ? [SC.linkRow(o)] : null);   // §3b.2: a split's re-hosted riders are links too
          if (Ls) { Ls.forEach(L => links.set(L.child, L)); dirty = true; if (o.op_type === 'GEOM_LINK' || o.op_type === 'GEOM_UNLINK') continue; }
          if (o.op_type === 'GEOM_LEVEL_SET') {
            const mv = TL.moveAt.get(String(o.id)); if (!mv) continue;
            lrows++;
            if (dirty && SC && SC.withLinks) { here = SC.withLinks(idx, new Map(links)); dirty = false; }
            const set = new Set();
            for (const f of mv.bound) { set.add(nk(f)); if (here && SC && SC.rideClosure) for (const r of SC.rideClosure(here, f)) set.add(nk(r)); }
            for (const k of set) { lmoved++; out.push({ id: o.id, op_type: 'GEOM_MOVE', op_hash: o.op_hash, parent: k, levelOf: mv.key, parameters: { parent: k, dx: 0, dy: 0, dz: mv.dz, induced: 'level' } }); }
            continue;
          }
          if (o.op_type !== 'GEOM_MOVE') continue;
          const P = par(o);
          if (!this._rideGateOpen(P)) continue;
          rows++;
          if (dirty) { here = SC.withLinks(idx, new Map(links)); dirty = false; }
          if (!here) { console.warn(TAG + ' §LINK-RIDE-NOINDEX row=' + o.id + ' host=' + P.parent + ' (no relation index on this page: its riders are NOT moved)'); continue; }
          for (const k of (SC && SC.rideClosure ? SC.rideClosure(here, P.parent) : [])) {
            kids++;
            out.push({ id: o.id, op_type: 'GEOM_MOVE', op_hash: o.op_hash, parent: k, rideOf: P.parent, parameters: { parent: k, dx: P.dx || 0, dy: P.dy || 0, dz: P.dz || 0, induced: 'derived-ride' } });
          }
        }
        if (rows) console.log(TAG + ' §LINK-RIDE fold derivedRows=' + rows + ' rides=' + kids + ' (riders moved on screen, no rider rows)');
        if (hasLevel) console.log(TAG + ' §LEVEL fold levelRows=' + lrows + ' moved=' + lmoved + ' (what stands on each edited level, its riders with it; no rider rows)');
      }
      this._rideMemo = { ops, idx, ignore: !!window.__rideGateIgnore, out };
      return out;
    },
    // the worker batch: every non-insert row, derived rides expanded (§LINK-RIDE). ONE filter for the fold, the incremental fold and the pickers.
    // §PARAM: a GEOM_PARAM row is folded INTO its leaf (designer_param.js resolve: the effective parameters + their digest _pk), never sent as a row
    // §TYPE: type rows are definitions (they draw nothing, like link rows); a TYPED leaf goes resolved too (its type's values + _pk)
    _kernelOps(ops) {
      const DP = window.DesignerParam, pi = DP ? DP.index(ops) : null;
      if (!pi && this._needsParams(ops)) throw new Error('GEOM_PARAM / type rows reached the fold before designer_param.js loaded (await Bonsai.paramLib() first)');
      // §LEVEL: level rows are definitions too (they draw nothing; their edits reached the batch as virtual moves above)
      const TY = { GEOM_PARAM: 1, GEOM_TYPE: 1, GEOM_TYPE_OVERRIDE: 1, GEOM_RETYPE: 1, GEOM_LEVEL: 1, GEOM_LEVEL_SET: 1, GEOM_JOIN: 1 };   // §3: a corner row is a relation (its walls go with their caps)
      const WJ = this.wallJoins(ops);   // §WALL-JOINS: a wall whose derived join differs from its stored one goes with it (P._jc, keyed)
      return this.stairHoles(this.splitReorder(this._rideExpand(ops)), ops).filter(o => o.op_type !== 'GEOM_INSERT' && o.op_type !== 'GEOM_LINK' && o.op_type !== 'GEOM_UNLINK' && !TY[o.op_type])
        .map(o => { let r = pi && (pi.size || pi.typed || pi.topBound || pi.splits) ? DP.resolve(o, ops) : o; if (WJ && o.op_type === 'GEOM_WALL' && o.rideOf == null && WJ.byId[String(o.id)]) r = this._withJoin(r, WJ.byId[String(o.id)]);
          if (WJ && o.op_type === 'GEOM_ROTATE' && WJ.pivots[String(o.id)]) r = Object.assign({}, r, { parameters: Object.assign({}, typeof r.parameters === 'string' ? JSON.parse(r.parameters) : r.parameters, { _pv: WJ.pivots[String(o.id)] }) });
          return this._resolveWall(r); });
    },

    // §FOLD-INCR: the net per-feature transforms of a chain — ONE definition shared by the full and the incremental fold.
    _netMaps(ops) {
      ops = this._rideExpand(ops);                                       // §LINK-RIDE: derived rides become per-rider moves here
      const moveBy = new Map();                                          // targetFeatureId -> {dx,dy,dz,drot} (net, summed)
      for (const op of ops) {
        if (op.op_type !== 'GEOM_MOVE' && op.op_type !== 'GEOM_ROTATE' && op.op_type !== 'GEOM_SCALE') continue;
        const P = typeof op.parameters === 'string' ? JSON.parse(op.parameters) : op.parameters;
        const a = moveBy.get(P.parent) || { dx: 0, dy: 0, dz: 0, drot: 0, fx: 1, fy: 1, fz: 1 };
        if (op.op_type === 'GEOM_MOVE') { a.dx += P.dx || 0; a.dy += P.dy || 0; a.dz += P.dz || 0; }
        else if (op.op_type === 'GEOM_ROTATE') { a.drot += P.drot || 0; }   // net yaw (about Z), host-side to inserts (W-BONSAI-ROTATE PATH B)
        else { a.fx *= P.fx != null ? P.fx : 1; a.fy *= P.fy != null ? P.fy : 1; a.fz *= P.fz != null ? P.fz : 1; }   // GEOM_SCALE: net multiplicative scale (W-BONSAI-SCALE PATH B)
        moveBy.set(P.parent, a);
      }
      // §ROOMMOVE — Implementing prompts/Modeller/ROOM_MOVE_AND_ITEM_DRAG_SPEC.md §2.4 — Witness: W-ROOM-MOVE.
      // ONE signed GEOM_ROOM_MOVE row carries the whole resolved member list plus ONE rigid (dx,dy,dz): the spec's
      // own words, "semantically N GEOM_MOVEs, folded from one row". It accumulates into the SAME net-per-feature
      // delta map the GEOM_MOVE loop above fills, so bonsai_library.js foldInsert applies it through its EXISTING
      // `mv` path — that file needs (and gets) ZERO change. The accumulation itself lives in bonsai_roommove.js so
      // the production fold and the pure-node witnesses share exactly ONE definition of what the op means; it is
      // resolved LAZILY at call time (this codebase's own "check window.X fresh at call time" pattern —
      // cross_edges.js:52 documents why a load-time capture would freeze a null). Module absent ⇒ REFUSE to
      // half-apply: warn loudly and fold nothing, never a partial room move.
      for (const op of ops) {
        if (op.op_type !== 'GEOM_ROOM_MOVE') continue;
        const RM = (typeof window !== 'undefined' && window.Bonsai) ? window.Bonsai.roommove : null;
        if (!RM || !RM.accumulate) { console.warn(TAG + ' §ROOMMOVE bonsai_roommove.js not loaded — GEOM_ROOM_MOVE rows NOT folded (refusing to half-apply)'); break; }
        RM.accumulate(typeof op.parameters === 'string' ? JSON.parse(op.parameters) : op.parameters, moveBy);
      }
      // §3b.1 MIRROR (SPEC_LEVELS_JOINS.md §3b.1): a mirror's riders (hosted doors / windows: meshes, never reflected) take the rigid motion the row
      // resolved at commit (into the mirrored hole, swing side kept) — the same net map, so foldInsert's own move / yaw-about-centre path applies it
      for (const op of ops) {
        if (op.op_type !== 'GEOM_MIRROR') continue;
        const P = typeof op.parameters === 'string' ? JSON.parse(op.parameters) : op.parameters;
        for (const r of (P.riders || [])) { if (!r || r.fid == null) continue; const a = moveBy.get(r.fid) || { dx: 0, dy: 0, dz: 0, drot: 0, fx: 1, fy: 1, fz: 1 }; a.dx += +r.dx || 0; a.dy += +r.dy || 0; a.drot += +r.drot || 0; moveBy.set(r.fid, a); }
      }
      // §STRETCH-1: GEOM_GRID_MOVE makes inserts grid-STRETCHABLE host-side. Collect each op's per-feature commands
      // IN OP ORDER (the worker folds B-rep solids; inserts are skipped there → host-side here, NO double-apply).
      const gridBy = new Map();                                          // featureId -> [command,…] (ordered)
      for (const op of ops) {
        if (op.op_type !== 'GEOM_GRID_MOVE') continue;
        const P = typeof op.parameters === 'string' ? JSON.parse(op.parameters) : op.parameters;
        for (const cmd of (P.commands || [])) { if (cmd.featureId == null) continue; const list = gridBy.get(cmd.featureId) || []; list.push(cmd); gridBy.set(cmd.featureId, list); }
      }
      return { moveBy, gridBy };
    },

    async _foldFullBuild(ops, opts, t0, g, promoted, insertOps, moveBy, gridBy, d) {
      const meshes = (d.meshes || []).slice();
      // replay = clear then re-fold. §FOLD-CLEAR (bim-ootb prompts/SPEC_INCREMENTAL_FOLD.md §3.5 F0b — Witness: W-FOLD-GPU): remove from the BACK
      // (front-first removal shifts the whole children array each time: Terminal 35,552 children 504 ms vs 37 ms). §FOLD-DISPOSE (F0a): free each
      // removed mesh's GPU buffers + its own material — before, a re-fold dropped the meshes but kept their GPU geometry (Duplex +784 after 3 re-folds).
      if (g) {
        const tc = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0; let disposed = 0;
        for (let i = g.children.length - 1; i >= 0; i--) { const o = g.children[i]; g.remove(o); disposed += this._disposeMesh(o); }
        const cms = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : 0) - tc;
        console.log(TAG + ' §FOLD-CLEAR removed=' + disposed + ' ms=' + Math.round(cms));
      }
      this._byFid = new Map();   // §B1-ROW6: the fid→mesh index is rebuilt with the group
      const refused = new Map();   // §RELOAD-FOLD: fid → realGeomHash of each insert refused for a missing real mesh (§6.2 item 3)
      let totalTris = 0, anchorN = 0;   // §ANCHOR: anchors are counted SEPARATELY, never in solids/tris
      // PER-MESH colour wins over the fold-level colour: a folded insert (RouteWalker fixture) carries md.color
      // (its discipline hex from parameters.color); B-rep solids have none → fall back to the fold-level opts.color.
      meshes.forEach(md => { const m = this._workerMesh(md, opts); totalTris += md.triangleCount; if (g) { g.add(m); this._fidNote(m); } });

      // §LOD400-STALL: GEOM_INSERT folds HOST-side (bonsai.library) — CHUNKED + YIELDED above CHUNK ops so a
      // Terminal-scale open (tens of thousands of raw-bbox ARC inserts) actually PAINTS PROGRESSIVELY between
      // batches instead of computing+building everything in one synchronous tick with zero feedback. Small/
      // medium buildings (Duplex 265, SampleCastle 3,583 ARC elements) stay UNDER CHUNK → the ORIGINAL
      // single-pass path, unchanged — same op-log, same final scene, byte-identical result either way; only
      // the add-order/paint cadence differs when a fold is large enough to chunk.
      const CHUNK = 5000;
      if (window.Bonsai.library) {
        const buildOne = (op) => {
          refused.delete(op.id);
          const md = this._foldInsertNoting(op, moveBy.get(op.id), gridBy.get(op.id), refused, ops);
          meshes.push(md);
          const m = this._hostMesh(md, opts);
          if (md.anchor) anchorN++; else totalTris += md.triangleCount;   // §ANCHOR: excluded from every count
          if (g) { g.add(m); this._fidNote(m); }
        };
        if (insertOps.length > CHUNK) {
          for (let i = 0; i < insertOps.length; i += CHUNK) {
            const end = Math.min(i + CHUNK, insertOps.length);
            for (let k = i; k < end; k++) { try { buildOne(insertOps[k]); } catch (e) { console.warn(TAG + ' insert fold fail ' + e); } }
            _reportProgress('loading ' + end + '/' + insertOps.length + ' elements…');
            if (window.A && typeof A.requestRender === 'function') A.requestRender();   // progressive reveal — paint what landed so far
            await _nextFrame();
          }
        } else {
          for (const op of insertOps) { try { buildOne(op); } catch (e) { console.warn(TAG + ' insert fold fail ' + e); } }
        }
      }
      this._lastRegenStats = d.stats || null;   // {rebuilt, hits, tess, tessHits} — incremental-regen cache witness hook
      const ms = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : 0) - t0;
      const st = this._regenStr(d.stats);
      // §ANCHOR: solids/tris count RENDERED geometry only; anchors get their own separate tally.
      const solidsN = meshes.length - anchorN;
      console.log(TAG + ' chain ops=' + ops.length + ' solids=' + solidsN + ' tris=' + totalTris + ' ms=' + Math.round(ms) + ' inScene=' + !!g + st +
        (anchorN ? ' §ANCHOR invisible-anchors=' + anchorN + ' (excluded from solids/tris)' : ''));
      if (window.A && typeof A.requestRender === 'function') A.requestRender();
      // §SEL-TINT-REFOLD (MODELLER_MASTER.md row 16 — Witness: W-E2E-SEL-TINT-REFOLD): every authoritative
      // re-fold lands HERE with its rebuilt meshes already in the group — announce it so selection paint
      // (modeller.html _paintSel) can re-apply the emissive tint to the NEW mesh objects (same featureIds).
      // Needed because bonsai_oplog.scrubTo (history slider undo/redo, x-ray restore, Connect timeline)
      // deliberately never _emit()s — the existing bonsai:oplog → _paintSel hook cannot fire on those paths.
      this._projRemember(ops, promoted, g, refused);
      if (refused.size) console.log(TAG + ' §RELOAD-FOLD refused-missing-mesh fids=' + refused.size + ' (re-derived when their mesh registers)');
      try { window.dispatchEvent(new CustomEvent('bonsai:refold', { detail: { solids: solidsN } })); } catch (e) { }
      return { solids: solidsN, triangleCount: totalTris, meshes };
    },

    // ── §FOLD-INCR (SPEC_INCREMENTAL_FOLD.md §3.1–§3.3) ─────────────────────────────────────────────────────────────────────────────────
    // The projection remembered after each fold: which rows it shows (by id → row), which inserts are worker-promoted, and the group size
    // it left (anything else adding/removing meshes, e.g. the optimistic leaf append, changes that count → the next fold is full).
    _proj: null,
    _foldFullForced() {
      try { return window.__foldFull === true || /[?&]fold=full\b/.test(String(window.location && window.location.search)); } catch (e) { return false; }
    },
    _projRemember(ops, promoted, g, refused) {
      this._proj = g ? { byId: new Map(ops.map(o => [o.id, o])), promoted: new Set(promoted), group: g, n: this._foldMadeCount(g), rel: this._rideIndex(), refused: refused || new Map() } : null;
    },
    // §RELOAD-FOLD (§6.2 item 3): foldInsert, noting an insert refused because the real mesh it names is not registered (yet) — that refusal is
    // a fact about the PAGE, not the log, so the projection must not keep it once the mesh arrives
    // §FAMILY (SPEC_PARAMETRIC_FAMILY.md §0.1 — W-FAMILY-FLEX F2): an insert with w / h rows folds RESOLVED (parameters.flex), the one owner's view
    //   (designer_param.js resolve) — measured before this: the hole followed (worker path) while the door mesh stayed its source size
    _foldInsertNoting(op, mv, grid, refused, ops) {
      const DP = window.DesignerParam;
      op = this._sized(op, ops);
      try { return window.Bonsai.library.foldInsert(op, mv, grid); }
      catch (e) {
        const P = typeof op.parameters === 'string' ? JSON.parse(op.parameters) : op.parameters;
        if (refused && P && P.realGeomHash && /§LOD400-REFUSE/.test(String(e && e.message))) refused.set(op.id, P.realGeomHash);
        throw e;
      }
    },
    // §FOLD-INCR-WORKER: every mesh the fold builds is marked with the path that made it — 'host' (an un-promoted insert, foldInsert)
    // or 'worker' (a leaf solid / promoted insert / array clone, the occt fold; wHash = the worker's cache key of its shape). Anything
    // in the group WITHOUT the mark was added outside the fold (the optimistic leaf append): the full replay clears it, so does the
    // incremental one.
    _foldMadeCount(g) { let n = 0; for (const o of g.children) if (o.userData && o.userData.foldMade) n++; return n; },
    _hostMesh(md, opts) {
      const m = this._buildMesh(md, { color: md.color != null ? md.color : opts.color, opacity: md.opacity });
      m.userData.tris = md.anchor ? 0 : md.triangleCount;   // §FOLD-INCR: the incremental path re-sums these
      m.userData.foldMade = 'host';
      return m;
    },
    _wColorOf(md, opts) { return this._roomFids && this._roomFids.has(md.featureId) ? 0x7fd1a0 : md.color != null ? md.color : opts.color; },
    _workerMesh(md, opts) {
      const room = this._roomFids && this._roomFids.has(md.featureId);   // §ROOM: translucent green, so the walls show through
      const color = this._wColorOf(md, opts);
      const m = this._buildMesh(md, { color, opacity: room ? 0.22 : md.opacity });
      if (room) { m.material.depthWrite = false; m.userData.room = true; }
      m.userData.tris = md.triangleCount; m.userData.foldMade = 'worker'; m.userData.wHash = md.hash; m.userData.wColor = color;
      return m;
    },
    _regenStr(st) {
      return st ? ' regen[rebuilt=' + st.rebuilt + ' hits=' + st.hits + ' tess=' + st.tess + ' tessHits=' + st.tessHits +
        (st.seedBuilt != null ? ' seedBuilt=' + st.seedBuilt + ' seedHits=' + st.seedHits : '') + ']' : '';
    },
    // touch set of ONE row (spec §3.1), host-path op types only; null = not a host-path row (the worker path below, or the full replay).
    _touchHost(o, ops) {
      const P = typeof o.parameters === 'string' ? JSON.parse(o.parameters) : (o.parameters || {});
      const drop = (typeof window !== 'undefined' && window.__foldIncrDrop) || null;   // W-FOLD-INCR-PARITY red control only
      if (drop && o.op_type === drop) return [];
      switch (o.op_type) {
        case 'GEOM_INSERT': return [o.id];
        case 'GEOM_MOVE':   // §LINK-RIDE (§5.4): a ride:'derived' host row also touches everything that rides the host
          if (P.parent == null) return null;
          if (this._rideGateOpen(P) && window.__linkTouchDrop !== true) { const R = window.Bonsai && window.Bonsai.relations, idx = R && R.index ? R.index() : this._rideIndex(); return [P.parent].concat(idx && window.SdgCascade ? window.SdgCascade.rideClosure(idx, P.parent) : []); }
          return [P.parent];
        case 'GEOM_ROTATE': case 'GEOM_SCALE': return P.parent != null ? [P.parent] : null;
        case 'GEOM_LINK': case 'GEOM_UNLINK': {   // §LINK-ROWS (§5.4): a link row touches its child (and what rides the child)
          if (P.child == null) return null;
          const R = window.Bonsai && window.Bonsai.relations, idx = R && R.index ? R.index() : null;
          return [P.child].concat(idx && window.SdgCascade ? window.SdgCascade.rideClosure(idx, P.child) : []);
        }
        case 'GEOM_ROOM_MOVE': return (P.members || []).map(m => m && m.featureId).filter(f => f != null);
        case 'GEOM_MIRROR': return (P.members || []).concat((P.riders || []).map(r => r && r.fid)).filter(f => f != null);   // §3b.1 MIRROR: its members (worker solids) + its riders (host meshes)
        case 'GEOM_PARAM': return P.parent == null ? null : P.path === 'loadBearing' ? [] : (window.DesignerParam && ops && (P.path === 'w' || P.path === 'h') ? window.DesignerParam.paramTouch(o, ops) : [P.parent]);   // §FAMILY: + the host of each opening tied to a flexed insert   // §PARAM (SPEC_DESIGNER_PARITY.md §3): the edited element (a worker leaf: its key gains ':p'+digest; its through-host cuts re-key with it)
        // §TYPE (SPEC_DESIGNER_PARITY.md §4): a type row touches every instance of its type (Bonsai.types — the types' own index, never a ride);
        // a retype touches its element. Read by designer_param.js touchOf; not loaded → null → the full replay (§3.1 fallback rule)
        case 'GEOM_TYPE': case 'GEOM_TYPE_OVERRIDE': case 'GEOM_RETYPE': return window.DesignerParam && ops ? window.DesignerParam.touchOf(o, ops) : null;
        // §LEVEL (SPEC_LEVELS_JOINS.md §1.3): a level row is a definition (touches nothing); a height edit touches what stands on the level, each
        // one's riders (the relation index, as a derived host move) and the walls whose top is up to it. level_geom.js not loaded → the full replay
        case 'GEOM_LEVEL': return [];
        case 'GEOM_JOIN': return [P.a, P.b].filter(f => f != null);   // §3 Trim/Extend to corner (SPEC_LEVELS_JOINS.md §3): its two walls (worker solids: their caps change)
        case 'GEOM_LEVEL_SET': {
          if (!window.LevelGeom || !ops) return null;
          const t = window.LevelGeom.touchOf(o, ops), R = window.Bonsai && window.Bonsai.relations, idx = R && R.index ? R.index() : this._rideIndex(), out = new Set();
          t.moved.forEach(f => { out.add(f); if (idx && window.SdgCascade) window.SdgCascade.rideClosure(idx, f).forEach(r => out.add(r)); });
          t.top.forEach(f => out.add(f));
          return [...out];
        }
        case 'GEOM_WALL': case 'GEOM_SLAB': case 'GEOM_ROOF': case 'GEOM_COLUMN': case 'GEOM_BEAM': case 'GEOM_STAIR': return [o.id];   // §WALL (SPEC_DESIGNER_PARITY.md §1) / §SLAB/§ROOF (§2): a drawn element touches itself; it is a worker solid, so the worker re-folds (op_hash-cached)
        case 'GEOM_GRID_MOVE': return (P.commands || []).map(c => c && c.featureId).filter(f => f != null);
        default: return null;
      }
    },
    // §FOLD-INCR-WORKER (SPEC_INCREMENTAL_FOLD.md §3.7 step 4): the row types the occt worker folds (bonsai_kernel_worker.js buildSolids
    // branches + applyFeature leaves). A changed row of one of these re-runs the worker fold (op_hash-cached: only what changed is rebuilt)
    // and replaces only the worker meshes whose shape key changed; host insert meshes stay. Any other type → the full replay.
    _WORKER_OPS: new Set(['GEOM_CUT', 'GEOM_CUT_MOVE', 'GEOM_CUT_RESIZE', 'GEOM_FILLET', 'GEOM_SHELL', 'GEOM_OFFSET', 'GEOM_FILLET_VARIABLE',
      'GEOM_CHAMFER_DIST_ANGLE', 'GEOM_DRAFT', 'GEOM_ARRAY', 'GEOM_EXTRUDE', 'GEOM_EXTRUDE_POLY', 'GEOM_SWEEP', 'GEOM_LOFT', 'GEOM_REVOLVE', 'GEOM_OPENING', 'GEOM_WALL', 'GEOM_SLAB', 'GEOM_ROOF', 'GEOM_COLUMN', 'GEOM_BEAM', 'GEOM_STAIR', 'GEOM_PARAM']),
    async _foldIncremental(ops, promoted, opts, seeds) {
      const now = () => ((typeof performance !== 'undefined' && performance.now) ? performance.now() : 0);
      const t0 = now();
      const P0 = this._proj, g = this.group();
      const fallback = (why) => { console.log(TAG + ' §FOLD-INCR-FALLBACK reason=' + why); return null; };
      if (!P0 || !g || P0.group !== g) return null;                                   // first fold of this group: full (not a fallback)
      const made = this._foldMadeCount(g);
      if (made !== P0.n) return fallback('scene-changed-outside-fold made=' + made + ' expected=' + P0.n);   // a fold-made mesh went missing
      // §LINK-RIDE: the riders of a derived row come from the relation index; if the index changed since the remembered fold (Open's edge
      // derive, a paste), an UNCHANGED derived row may now move different features → the full replay (rare: open / paste only)
      if (P0.rel !== this._rideIndex() && ops.some(o => o.op_type === 'GEOM_LEVEL_SET' || (o.op_type === 'GEOM_MOVE' && this._rideGateOpen(typeof o.parameters === 'string' ? JSON.parse(o.parameters) : o.parameters)))) return fallback('relations-changed');
      const byId = new Map(ops.map(o => [o.id, o]));
      const changed = [];
      for (const o of ops) if (!P0.byId.has(o.id)) changed.push(o);
      for (const [id, o] of P0.byId) if (!byId.has(id)) changed.push(o);
      if (changed.length > Math.max(256, ops.length >> 2)) return fallback('large-change n=' + changed.length);   // a new building / big scrub: the full replay is cheaper
      // §RELOAD-FOLD (§6.2 item 3): an insert refused for a missing real mesh whose mesh has registered since → the full replay (else a load fold
      // short of geometry, followed by the Open's seed fold with an unchanged log, would keep the empty scene)
      if (P0.refused && P0.refused.size) {
        const L = window.Bonsai.library; let arrived = 0;
        for (const h of P0.refused.values()) if (L && L.hasRealGeometry && L.hasRealGeometry(h)) arrived++;
        if (arrived) return fallback('geometry-arrived n=' + arrived + ' of ' + P0.refused.size);
      }
      const touched = new Set(); let worker = false, prevOps = null;
      for (const o of changed) {
        // §TYPE: an undone type row reads the instances it had (the remembered projection's rows, built once)
        const fs = this._touchHost(o, !byId.has(o.id) && /^GEOM_(TYPE|TYPE_OVERRIDE|RETYPE)$/.test(o.op_type) ? (prevOps = prevOps || [...P0.byId.values()]) : ops);
        if (fs != null) { fs.forEach(f => touched.add(f)); continue; }
        if (this._WORKER_OPS.has(o.op_type)) { worker = true; continue; }
        return fallback('op=' + o.op_type + ' id=' + o.id);
      }
      // a promotion flip (first cut on an insert / its undo) moves the feature between the paths: re-derive it on both sides
      const flips = [...promoted].filter(f => !P0.promoted.has(f)).concat([...P0.promoted].filter(f => !promoted.has(f)));
      if (flips.length) { worker = true; flips.forEach(f => touched.add(f)); }
      const hostFids = [];
      for (const f of touched) {
        const op = byId.get(f) || P0.byId.get(f);
        if (op && op.op_type === 'GEOM_INSERT') { hostFids.push(f); if (promoted.has(f) || P0.promoted.has(f)) worker = true; }
        else worker = true;                                                           // a leaf solid / array clone / unknown fid: the worker owns it
      }
      // everything async happens BEFORE the scene is touched; if another fold applied meanwhile, this diff is stale → full replay
      let d = null;
      if (worker) {
        const kernelOps = this._kernelOps(ops);
        d = (kernelOps.length || seeds.hasSeed) ? await this._foldChain(kernelOps, seeds.hasSeed ? seeds.seedBoxes : undefined, seeds.hasLayerSeed ? seeds.seedLayers : undefined) : { meshes: [] };
        if (this._proj !== P0 || this.group() !== g) return fallback('another-fold-applied-during-worker-fold');
      }
      // ── apply (synchronous from here) ──
      let removed = 0, foreign = 0;
      for (let i = g.children.length - 1; i >= 0; i--) {                              // outside-fold children (optimistic leaf append): the full replay clears them
        const o = g.children[i]; if (o.userData && o.userData.foldMade) continue;
        g.remove(o); this._disposeMesh(o); foreign++;
        const f = o.userData && o.userData.featureId; if (f != null && this._byFid && this._byFid.get(f) === o) this._byFid.delete(f);
      }
      const replaced = new Set();
      let wKept = 0, wNew = 0, wGone = 0;
      if (d) {
        const next = new Map(); for (const md of (d.meshes || [])) next.set(md.featureId, md);
        for (let i = g.children.length - 1; i >= 0; i--) {
          const o = g.children[i]; if (!o.userData || o.userData.foldMade !== 'worker') continue;
          const f = o.userData.featureId, md = next.get(f);
          if (md && md.hash != null && md.hash === o.userData.wHash && o.userData.wColor === this._wColorOf(md, opts)) { next.delete(f); wKept++; continue; }
          g.remove(o); removed += this._disposeMesh(o); replaced.add(f); if (!md) wGone++;
          if (this._byFid && this._byFid.get(f) === o) this._byFid.delete(f);
        }
        for (const md of next.values()) { const m = this._workerMesh(md, opts); g.add(m); this._fidNote(m); replaced.add(md.featureId); wNew++; }
      }
      let rebuilt = 0;
      const refused = new Map(P0.refused || []);   // §RELOAD-FOLD: still refused, minus what is re-derived below
      for (const f of refused.keys()) if (!byId.has(f)) refused.delete(f);
      const { moveBy, gridBy } = hostFids.length ? this._netMaps(ops) : { moveBy: null, gridBy: null };
      for (const f of hostFids) {
        const old = this.meshFor(f);
        if (old && old.userData.foldMade === 'host') { g.remove(old); removed += this._disposeMesh(old); if (this._byFid) this._byFid.delete(f); }
        const op = byId.get(f);
        if (!op || promoted.has(f) || !window.Bonsai.library) continue;                 // no longer active (undone / deleted), or now the worker's
        try {
          refused.delete(f);
          const md = this._foldInsertNoting(op, moveBy.get(f), gridBy.get(f), refused, ops);
          const m = this._hostMesh(md, opts);
          g.add(m); if (this._byFid) this._byFid.delete(f); this._fidNote(m); rebuilt++; replaced.add(f);
        } catch (e) { console.warn(TAG + ' insert fold fail ' + e); }
      }
      let solidsN = 0, totalTris = 0, anchorN = 0;
      for (const m of g.children) { if (!m.isMesh) continue; if (m.userData.anchor) { anchorN++; continue; } solidsN++; totalTris += m.userData.tris || 0; }
      this._proj = { byId, promoted: new Set(promoted), group: g, n: this._foldMadeCount(g), rel: this._rideIndex(), refused };
      if (d) this._lastRegenStats = d.stats || null;
      const ms = now() - t0;
      console.log(TAG + ' §FOLD-INCR changed=' + changed.length + ' touched=' + touched.size + ' rebuilt=' + rebuilt + ' removed=' + removed +
        ' kept=' + (solidsN + anchorN - rebuilt - wNew) + ' ms=' + Math.round(ms) +
        (d ? ' worker=1 wNew=' + wNew + ' wKept=' + wKept + ' wGone=' + wGone + (flips.length ? ' flips=' + flips.length : '') + (foreign ? ' outsideFold=' + foreign : '') + this._regenStr(d.stats) : ''));
      console.log(TAG + ' chain ops=' + ops.length + ' solids=' + solidsN + ' tris=' + totalTris + ' ms=' + Math.round(ms) + ' inScene=true incremental=1' +
        (anchorN ? ' §ANCHOR invisible-anchors=' + anchorN + ' (excluded from solids/tris)' : ''));
      if (window.A && typeof A.requestRender === 'function') A.requestRender();
      try { window.dispatchEvent(new CustomEvent('bonsai:refold', { detail: { solids: solidsN, fids: [...new Set([...touched, ...replaced])] } })); } catch (e) { }
      return { solids: solidsN, triangleCount: totalTris, meshes: [], incremental: true, touched: [...touched] };
    },

    // §FOLD-DISPOSE (SPEC_INCREMENTAL_FOLD.md §3.5 F0a): free a mesh the fold removed — its geometry (GPU buffers) and every material it owns
    // (flagged bonsaiOwned at build; a borrowed shared material, e.g. a temporary tint, is left alone). Returns 1 when a mesh was freed.
    _disposeMesh(o) {
      if (!o || !o.isMesh) return 0;
      if (o.geometry && o.geometry.dispose) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(m => { if (m && m.userData && m.userData.bonsaiOwned && m.dispose) m.dispose(); });
      return 1;
    },

    // INCREMENTAL REGEN CACHE control: drop the worker's op_hash-keyed shape/mesh cache (a new/cleared model).
    clearKernelCache() {
      this._proj = null;   // §FOLD-INCR: a new/cleared model — the next fold is a full one
      if (!this._worker) return Promise.resolve();   // no worker yet → nothing cached
      const id = ++this._seq;
      return new Promise((resolve) => { this._pending.set(id, { resolve, reject: resolve }); this._worker.postMessage({ id, clearCache: true }); });
    },

    // §B1-ROW6 (pattern review row 6): featureId → mesh, maintained where the kernel adds meshes to the authored
    // group, so a lookup is O(1) instead of a linear `g.children.find` over every mesh (16 call sites in
    // modeller.html). meshFor() returns EXACTLY what `g.children.find(o => o.isMesh && o.userData.featureId === fid)`
    // returns: an entry is trusted only while it is still a child of the group carrying that featureId; anything
    // else (a clear done outside the kernel, a fid never indexed) falls back to that same scan and repairs the entry.
    // First-wins on insert, like Array.find (children only ever get appended; removals are whole-group clears).
    _byFid: null,
    _meshForStats: { hit: 0, scan: 0 },
    _fidNote(m) {
      if (!m || !m.isMesh) return;
      const f = m.userData.featureId; if (f == null) return;
      if (!this._byFid) this._byFid = new Map();
      const cur = this._byFid.get(f);
      if (cur && cur.parent === this._group && cur.userData.featureId === f) return;
      this._byFid.set(f, m);
    },
    meshFor(fid) {
      const g = this.group(); if (!g) return undefined;
      if (fid != null && this._byFid) {
        const m = this._byFid.get(fid);
        if (m && m.parent === g && m.userData.featureId === fid) { this._meshForStats.hit++; return m; }
      }
      this._meshForStats.scan++;
      const s = g.children.find(o => o.isMesh && o.userData.featureId === fid);
      if (s && fid != null) { if (!this._byFid) this._byFid = new Map(); this._byFid.set(fid, s); }
      return s;
    },

    group() {
      if (!this._group && window.A && A.scene && window.THREE) {
        this._group = new THREE.Group(); this._group.name = 'BonsaiAuthored'; A.scene.add(this._group);
      }
      return this._group;
    },

    // Author ONE op-row -> THREE.Mesh in A.scene's BonsaiAuthored group. Returns {mesh, triangleCount, bbox}.
    async author(op, opts) {
      opts = opts || {};
      const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0;
      if (this._needsWallGeom([op])) await this.wallGeom();
      const d = await this._fold(this._resolveWall(op));
      const THREE = window.THREE;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(d.positions, 3));
      if (d.normals) geo.setAttribute('normal', new THREE.BufferAttribute(d.normals, 3));
      if (d.indices) geo.setIndex(new THREE.BufferAttribute(d.indices, 1));
      if (!d.normals) geo.computeVertexNormals();
      geo.computeBoundingBox();
      const bb = geo.boundingBox;
      const mat = new THREE.MeshStandardMaterial({ color: opts.color != null ? opts.color : 0x9fb4c8, metalness: 0.1, roughness: 0.85, side: THREE.DoubleSide });
      mat.userData.bonsaiOwned = true;   // §FOLD-DISPOSE
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = opts.name || ('bonsai:' + (opts.featureId != null ? opts.featureId : op.op_type));
      mesh.userData.bonsaiOp = op;
      if (opts.featureId != null) mesh.userData.featureId = opts.featureId;   // match chain-built meshes → pick-select + cut-target work on an optimistically-appended feature
      const g = this.group();
      if (g) { g.add(mesh); this._fidNote(mesh); }
      const ms = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : 0) - t0;
      const r = (n) => Math.round(n * 1e3) / 1e3;
      const bbox = [r(bb.min.x), r(bb.min.y), r(bb.min.z), r(bb.max.x), r(bb.max.y), r(bb.max.z)].join(',');
      console.log(TAG + ' author op=' + op.op_type + ' tris=' + d.triangleCount + ' bbox=[' + bbox + '] ms=' + Math.round(ms) + ' inScene=' + !!g);
      if (window.A && typeof A.requestRender === 'function') A.requestRender();
      return { mesh, triangleCount: d.triangleCount, bbox };
    }
  };

  window.Bonsai = Bonsai;
  console.log(TAG + ' module loaded supported=' + Bonsai.isSupported());
})();
