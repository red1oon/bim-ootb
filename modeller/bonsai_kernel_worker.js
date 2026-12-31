// bonsai_kernel_worker.js — Bonsai authoring kernel hosted in a module Web Worker.
// prompts/BONSAI_KERNEL_RESEARCH.md §2 (kernel in a worker) + Item 2 leg 1 (in-viewer wiring).
// Receives a kernel_ops-shaped op-row, FOLDS it through occt-wasm -> mesh, posts back transferable
// typed arrays. The fold is the SAME code path proven by W-KERNEL-FOLD (build/kernel/spike.html).
// occt needs WASM tail-calls => Chrome 114+/Safari 17.2+, NO Firefox (gated host-side in bonsai_kernel.js).
import { OcctKernel } from './lib/kernel/index.js';
// §CUT-MOVE (prompts/SPEC_GEOM_CUT_MOVE.md): the ONE definition of GEOM_CUT_MOVE's meaning — a classic triple-export
// script evaluated here as a module (it binds `self.CutMove`; the main thread's <script> binds window.CutMove).
import './cut_move.js?v=ab53884c';
const CutMove = self.CutMove;

let kernelPromise = null;
let _wasmBytes = null;   // pre-fetched bytes handed in by the host (preload) → single download, no re-fetch

// INCREMENTAL REGEN CACHE (prompts/BONSAI_KERNEL_RESEARCH.md §4#1 "the real core"). The signed op_hash is the
// perfect, free invalidation key: in an append-only hash chain op_hash = SHA(prev_hash | op), so it encodes the
// ENTIRE prefix → a committed row's folded geometry is IMMUTABLE once computed. So we cache the resulting occt
// shape (and its tessellated mesh) per op_hash across folds; a re-fold rebuilds ONLY genuinely-new ops (the
// dirty feature + nothing else). Single-lineage, content-addressed — decades-old dependency-graph regen prior
// art (Pro/E, SolidWorks); the patent-sensitive surface is cloud branch&merge, NOT this (card §6 — build freely).
const shapeCache = new Map();   // op_hash -> occt shape (persists across folds; cache owns it → never released mid-fold)
const meshCache = new Map();    // op_hash -> tessellated mesh payload (skip re-tessellation of unchanged features)
// §SEED-CACHE (bim-ootb prompts/SPEC_INCREMENTAL_FOLD.md §3.5 F0c-a — Witness: W-FOLD-INCR-PARITY / §AF-REFOLD-FULL-WARM): a promoted
// insert's seed solid (box or per-layer sewn) keyed by its CONTENT (fid + the corners / the positions, indices and ranges actually sent),
// so an unchanged seed is built once, not re-sewn on every fold (Duplex: 18 layered hosts, ~1.4 s per warm fold). Before this, each
// fold built every seed again and never released it (not in shapeCache, dropped when a cached cut replaced it: a per-fold leak). The
// cache owns the seeds exactly like shapeCache owns shapes: never released mid-fold, released only by clearCache.
const seedCache = new Map();    // content key -> occt seed solid
const gtrsfKeep = [];           // §GTRSF-COPY: deep copies a cached GTrsf result aliases (released with the cache)
let _stats = { rebuilt: 0, hits: 0, tess: 0, tessHits: 0, seedBuilt: 0, seedHits: 0 };
function clearCache(kernel) {
  for (const s of shapeCache.values()) { try { kernel.release(s); } catch (e) { } }
  for (const s of seedCache.values()) { try { kernel.release(s); } catch (e) { } }
  for (const s of gtrsfKeep) { try { kernel.release(s); } catch (e) { } }
  shapeCache.clear(); meshCache.clear(); seedCache.clear(); gtrsfKeep.length = 0;
}
// content hash of a typed array (or plain number array) — two independent 32-bit mixes over its bytes + its length; deterministic, no I/O
function _contentHash(a) {
  if (!a) return '0';
  const v = ArrayBuffer.isView(a) ? a : Float64Array.from(a);
  const aligned = (v.byteOffset & 3) === 0 && (v.byteLength & 3) === 0;
  const u = aligned ? new Uint32Array(v.buffer, v.byteOffset, v.byteLength >> 2) : new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
  let h1 = 0x811c9dc5, h2 = 0x9747b28c;
  for (let i = 0; i < u.length; i++) {
    const x = u[i];
    h1 ^= x; h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ x, 0x5bd1e995) >>> 0; h2 ^= h2 >>> 15;
  }
  return u.length + '.' + h1.toString(36) + '.' + h2.toString(36);
}
function getKernel() {
  // With host-supplied bytes, init from them; else OcctKernel.init() auto-locates the co-located wasm.
  if (!kernelPromise) kernelPromise = OcctKernel.init(_wasmBytes ? { wasm: _wasmBytes } : undefined);
  return kernelPromise;
}

// THE FOLD — pure (op-row) -> shape. Byte-identical to build/kernel/spike.html applyFeature.
function applyFeature(kernel, op) {
  const P = typeof op.parameters === 'string' ? JSON.parse(op.parameters) : op.parameters;
  if (op.op_type === 'GEOM_EXTRUDE') {            // IfcExtrudedAreaSolid: profile swept by direction
    const rect = kernel.makeRectangle(P.profile.w, P.profile.h);
    const solid = kernel.extrude(rect, P.dir[0], P.dir[1], P.dir[2]);
    kernel.release(rect);
    return solid;
  }
  if (op.op_type === 'GEOM_EXTRUDE_POLY') {       // sketch profile (planegcs-solved polygon) swept by depth
    // Circle profile (BONSAI_KERNEL_RESEARCH.md §Follow-up spec — circle/arc sketch primitive — Witness:
    // W-E2E-SKETCH-CIRCLE): profile.circle {cx,cy,r} is a SIBLING payload key to profile.points (the same
    // convention GEOM_LOFT/GEOM_REVOLVE document for profile extensions, never a repurposing). One
    // makeCircleEdge — the same edge-primitive class as makeLineEdge — then the SAME wire→face→extrude fold.
    if (P.profile.circle) {
      const c = P.profile.circle;
      const edges = [kernel.makeCircleEdge({ x: c.cx, y: c.cy, z: 0 }, { x: 0, y: 0, z: 1 }, c.r)];
      const wire = kernel.makeWire(edges);
      const face = kernel.makeFace(wire);
      const solid = kernel.extrude(face, 0, 0, P.depth);
      kernel.release(edges[0]); kernel.release(wire); kernel.release(face);
      return solid;
    }
    // Arc profile (W-E2E-SKETCH-ARC): profile.arc {cx,cy,r,startAngle,endAngle} — angles in RADIANS, CCW
    // (same kernel convention as GEOM_REVOLVE's angleRad). A lone arc is an OPEN curve, so it is closed as
    // the circular SECTOR (pie slice): center→start line + the arc + end→center line — the only closure
    // built from ONLY the 3 authored points (a chord closure would silently drop the center from the
    // boundary). Start/end points are RECOMPUTED from center+r+angles so the closing lines land EXACTLY on
    // the arc's true endpoints (raw click coords are noisy → OCCT wire-building gap).
    if (P.profile.arc) {
      const a = P.profile.arc;
      const startPt = { x: a.cx + a.r * Math.cos(a.startAngle), y: a.cy + a.r * Math.sin(a.startAngle), z: 0 };
      const endPt   = { x: a.cx + a.r * Math.cos(a.endAngle),   y: a.cy + a.r * Math.sin(a.endAngle),   z: 0 };
      const centerPt = { x: a.cx, y: a.cy, z: 0 };
      const edges = [
        kernel.makeLineEdge(centerPt, startPt),
        kernel.makeCircleArc(centerPt, { x: 0, y: 0, z: 1 }, a.r, a.startAngle, a.endAngle),
        kernel.makeLineEdge(endPt, centerPt),
      ];
      const wire = kernel.makeWire(edges);
      const face = kernel.makeFace(wire);
      const solid = kernel.extrude(face, 0, 0, P.depth);
      edges.forEach(e => kernel.release(e)); kernel.release(wire); kernel.release(face);
      return solid;
    }
    const pts = P.profile.points;                 // [[x,y],...] ring (auto-closed); same path as W-SKETCH-SOLVE
    const v = (x, y) => ({ x, y, z: 0 });
    const edges = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      edges.push(kernel.makeLineEdge(v(a[0], a[1]), v(b[0], b[1])));
    }
    const wire = kernel.makeWire(edges);
    const face = kernel.makeFace(wire);
    const solid = kernel.extrude(face, 0, 0, P.depth);
    edges.forEach(e => kernel.release(e)); kernel.release(wire); kernel.release(face);
    return solid;
  }
  if (op.op_type === 'GEOM_SWEEP') {              // BRepOffsetAPI_MakePipe: rectangle profile swept along a polyline spine (MEP run / route)
    const w = P.profile.w, h = P.profile.h;
    const v = (x, y, z) => ({ x, y, z });
    const path = P.path;                          // [[x,y,z],...] ≥2 points
    // Place the profile PERPENDICULAR to the spine's initial tangent, CENTRED on path[0], so the sweep is
    // well-conditioned for ANY route direction (a horizontal ground route as well as the demo's +Z riser).
    // Frame: T = start tangent; pick up=+Y unless T is ~parallel to +Y (then +Z); U,V span the profile plane.
    // For T=+Z this yields U=+X,V=+Y → byte-identical to the original XY profile centred at the origin.
    const S = path[0];
    let tx = path[1][0] - S[0], ty = path[1][1] - S[1], tz = path[1][2] - S[2];
    const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    const up = Math.abs(ty) < 0.9 ? [0, 1, 0] : [0, 0, 1];
    let ux = up[1] * tz - up[2] * ty, uy = up[2] * tx - up[0] * tz, uz = up[0] * ty - up[1] * tx;   // U = up × T
    const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;                   // V = T × U
    const corner = (su, sv) => v(S[0] + su * (w / 2) * ux + sv * (h / 2) * vx,
                                 S[1] + su * (w / 2) * uy + sv * (h / 2) * vy,
                                 S[2] + su * (w / 2) * uz + sv * (h / 2) * vz);
    const cpts = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
    const pedges = [];
    for (let i = 0; i < cpts.length; i++) {
      pedges.push(kernel.makeLineEdge(cpts[i], cpts[(i + 1) % cpts.length]));
    }
    const pwire = kernel.makeWire(pedges);
    const face = kernel.makeFace(pwire);
    const sedges = [];
    for (let i = 0; i < path.length - 1; i++) {
      sedges.push(kernel.makeLineEdge(v(path[i][0], path[i][1], path[i][2]), v(path[i + 1][0], path[i + 1][1], path[i + 1][2])));
    }
    const spine = kernel.makeWire(sedges);
    const solid = kernel.pipe(face, spine);
    pedges.forEach(e => kernel.release(e)); kernel.release(pwire); kernel.release(face);
    sedges.forEach(e => kernel.release(e)); kernel.release(spine);
    return solid;
  }
  if (op.op_type === 'GEOM_LOFT') {                // BRepOffsetAPI_ThruSections: solid/shell lofted through N sketched profile wires
    // Payload mirrors GEOM_EXTRUDE_POLY's `profile.points` ring EXACTLY (the real planegcs-solved-polygon
    // representation the sketch tool already emits — see bonsai_sketch.js), generalized to N stacked
    // profiles instead of one: each wire is { points: [[x,y],...], z } — the same 2D ring format, placed
    // at its own z-height. NON-INVENT: no cross-section is synthesized here — occt's loft() interpolates
    // the surface BETWEEN the wires the caller actually supplied; this branch only builds the wire handles.
    const wires = P.wires;
    if (!wires || wires.length < 2) throw new Error('GEOM_LOFT needs >=2 wire profiles');
    const wireHandles = [];
    const localEdges = [];
    for (const w of wires) {
      const pts = w.points;
      const z = w.z || 0;
      const edges = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        edges.push(kernel.makeLineEdge({ x: a[0], y: a[1], z }, { x: b[0], y: b[1], z }));
      }
      const wire = kernel.makeWire(edges);
      wireHandles.push(wire);
      localEdges.push(...edges);
    }
    const isSolid = P.isSolid !== false;   // default true (a closed loft between closed rings is a solid, not a shell)
    const ruled = !!P.ruled;               // default false (smooth B-spline through sections) — see kernel.loft() doc comment
    const solid = kernel.loft(wireHandles, isSolid, ruled);
    localEdges.forEach(e => kernel.release(e));
    wireHandles.forEach(w => kernel.release(w));
    return solid;
  }
  if (op.op_type === 'GEOM_REVOLVE') {            // BRepPrimAPI_MakeRevol via kernel.revolve — Tier 1 §GAP-TO-COMPETITIVE,
    // highest-value shoulder: axisymmetric solids (round columns, tanks/vessels, turned parts) have NO authoring
    // path today. Reuses GEOM_EXTRUDE_POLY's profile.points ring format EXACTLY (planegcs-solved polygon), just
    // revolved about a caller-supplied axis instead of extruded along a direction. LEAF: builds a fresh
    // self-contained solid from its OWN parameters (profile+axis+angle), no `parent` reference — same class as
    // GEOM_SWEEP/GEOM_LOFT (checked against buildSolids()'s branching below: falls into the terminal `else`
    // applyFeature() branch, not a parent-lookup branch), so bonsai_oplog.js's LEAF whitelist includes it.
    const pts = P.profile.points;
    const z = P.profile.z || 0;
    const edges = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      edges.push(kernel.makeLineEdge({ x: a[0], y: a[1], z }, { x: b[0], y: b[1], z }));
    }
    const wire = kernel.makeWire(edges);
    const face = kernel.makeFace(wire);
    const axis = P.axis;   // { point:{x,y,z}, direction:{x,y,z} } — SAME shape as GEOM_ROTATE's axis object below
    const angleRad = P.angleRad != null ? P.angleRad : 2 * Math.PI;   // default: full revolution
    const solid = kernel.revolve(face, axis, angleRad);
    edges.forEach(e => kernel.release(e)); kernel.release(wire); kernel.release(face);
    return solid;
  }
  if (op.op_type === 'GEOM_WALL') {               // §WALL (prompts/SPEC_DESIGNER_PARITY.md §1 — Witness: W-WALL-DRAW): a drawn wall
    // The footprint is NOT derived here: the host resolves it with wall_geom.js (the ONE owner, also read by the IFC writer and the
    // copy-into-wall planner) and sends it as P._fp.segs in ring order — l = a line [x0,y0,x1,y1], a = an arc [cx,cy,r,a0,a1] (a1 > a0,
    // CCW; rev = traversed backwards in the ring). The edges are the primitives the sketch arc already uses (makeLineEdge / makeCircleArc),
    // then the same wire → face → extrude as GEOM_EXTRUDE_POLY, by the wall's height, lifted to base.z.
    const fp = P._fp;
    if (!fp || !fp.segs || !fp.segs.length) throw new Error('GEOM_WALL ' + op.id + ' reached the worker without its resolved footprint (wall_geom.js not loaded on the host)');
    const v = (x, y) => ({ x, y, z: 0 });
    const edges = fp.segs.map(sg => sg.l ? kernel.makeLineEdge(v(sg.l[0], sg.l[1]), v(sg.l[2], sg.l[3]))
      : kernel.makeCircleArc(v(sg.a[0], sg.a[1]), { x: 0, y: 0, z: 1 }, sg.a[2], sg.a[3], sg.a[4]));
    const wire = kernel.makeWire(edges);
    const face = kernel.makeFace(wire);
    const body = kernel.extrude(face, 0, 0, +P.height);
    edges.forEach(e => kernel.release(e)); kernel.release(wire); kernel.release(face);
    const z = (P.base && +P.base.z) || 0;
    if (!z) return body;
    const out = kernel.translate(body, 0, 0, z); kernel.release(body);
    return out;
  }
  if (op.op_type === 'GEOM_SLAB') {               // §SLAB (prompts/SPEC_DESIGNER_PARITY.md §2 — Witness: W-CLASSED-OPS): floor / ceiling / flat roof
    // The host resolves the row with roof_geom.js (the ONE owner, also read by the IFC writer) and sends P._fp = {ring (CCW), z0, z1}: the
    // same wire → face → extrude as GEOM_EXTRUDE_POLY, by z1 − z0, lifted to z0. The worker derives nothing.
    const fp = P._fp;
    if (!fp || !fp.ring || fp.ring.length < 3) throw new Error('GEOM_SLAB ' + op.id + ' reached the worker without its resolved ring (roof_geom.js not loaded on the host)');
    const v = (x, y) => ({ x, y, z: 0 });
    const edges = fp.ring.map((a, i) => { const b = fp.ring[(i + 1) % fp.ring.length]; return kernel.makeLineEdge(v(a[0], a[1]), v(b[0], b[1])); });
    const wire = kernel.makeWire(edges), face = kernel.makeFace(wire);
    const body = kernel.extrude(face, 0, 0, fp.z1 - fp.z0);
    edges.forEach(e => kernel.release(e)); kernel.release(wire); kernel.release(face);
    if (!fp.z0) return body;
    const out = kernel.translate(body, 0, 0, fp.z0); kernel.release(body);
    return out;
  }
  if (op.op_type === 'GEOM_COLUMN' || op.op_type === 'GEOM_BEAM' || op.op_type === 'GEOM_STAIR') {   // §COLUMN / §BEAM (prompts/SPEC_DESIGNER_PARITY.md §2d — Witness: W-COLUMN-BEAM): the section's rings (section_geom.js column() / beam()) extruded up, or along the beam; its holes cut out
    const fp = P._fp; if (!fp || !fp.rings || !fp.rings.length) throw new Error(op.op_type + ' ' + op.id + ' reached the worker without its resolved section (section_geom.js not loaded on the host)');
    const V = fp.vec || [0, 0, fp.z1 - fp.z0], prism = (ring) => { const v = (p) => ({ x: p[0], y: p[1], z: p[2] || 0 }), edges = ring.map((a, i) => kernel.makeLineEdge(v(a), v(ring[(i + 1) % ring.length]))), wire = kernel.makeWire(edges), face = kernel.makeFace(wire), b = kernel.extrude(face, V[0], V[1], V[2]);
      edges.forEach(e => kernel.release(e)); kernel.release(wire); kernel.release(face); return b; };
    let body = prism(fp.rings[0]);
    for (const r of fp.rings.slice(1)) { const h = prism(r.slice().reverse()), c = kernel.cut(body, h); kernel.release(body); kernel.release(h); body = c; }
    if (!fp.z0) return body;
    const out = kernel.translate(body, 0, 0, fp.z0); kernel.release(body); return out;
  }
  if (op.op_type === 'GEOM_ROOF') {               // §ROOF (prompts/SPEC_DESIGNER_PARITY.md §2 — Witness: W-CLASSED-OPS): a pitched roof
    // P._fp.faces = the roof's planar faces in 3D (roof_geom.js roof(): one top + one bottom per slope edge's region, one vertical face per
    // outline edge; corners from one vertex pool), each made planar (makeFace), then sewn into ONE closed solid — the same sewing the
    // layered seeds use (§SEED-CACHE). A roof that does not sew into a solid throws: no fallback body.
    const fp = P._fp;
    if (!fp || !fp.faces || fp.faces.length < 4) throw new Error('GEOM_ROOF ' + op.id + ' reached the worker without its resolved faces (roof_geom.js not loaded on the host)');
    const v = (p) => ({ x: p[0], y: p[1], z: p[2] });
    const faces = [];
    for (const poly of fp.faces) {
      const edges = poly.map((a, i) => kernel.makeLineEdge(v(a), v(poly[(i + 1) % poly.length])));
      const wire = kernel.makeWire(edges); faces.push(kernel.makeFace(wire));
      edges.forEach(e => kernel.release(e)); kernel.release(wire);
    }
    let solid = null;
    try { solid = kernel.sewAndSolidify(faces, 1e-6); } finally { faces.forEach(f => kernel.release(f)); }
    if (!solid || !kernel.isSolid(solid)) throw new Error('GEOM_ROOF ' + op.id + ' faces did not sew into a closed solid');
    return solid;
  }
  if (op.op_type === 'GEOM_OPENING') {            // IfcRelVoidsElement: base solid CUT by a void box
    const baseRect = kernel.makeRectangle(P.profile.w, P.profile.h);
    const wall = kernel.extrude(baseRect, P.dir[0], P.dir[1], P.dir[2]); kernel.release(baseRect);
    const v = (a) => ({ x: a[0], y: a[1], z: a[2] });   // kernel Vec3 = {x,y,z}, NOT array
    const void_ = kernel.makeBoxFromCorners(v(P.void.c1), v(P.void.c2));
    const cut = kernel.cut(wall, void_);
    kernel.release(wall); kernel.release(void_);
    return cut;
  }
  throw new Error('unknown op_type ' + op.op_type);
}

// ── GEOM_ARRAY (prompts/BONSAI_ARRAY_PATTERN_SPEC.md) ───────────────────────────────────────────────
// "N instances of a referenced feature, placed along a line/curve, each instance's parameters
// optionally varying by a deterministic formula." NON-INVENT: positions are COMPUTED transform math
// (no Math.random/Date.now); the formula evaluator below is a whitelisted recursive-descent parser,
// never eval()/Function() — see W-BONSAI-ARRAY witness for the hand-calculated per-instance proof.

// Whitelisted dot-path get/set into a plain op-parameters object (used to read/override the ONE
// numeric field a formula drives, e.g. 'depth' or 'profile.w'). Illegal characters are rejected
// outright — this is the ONLY way GEOM_ARRAY ever touches a parameter, no dynamic eval.
function getPath(obj, path) {
  if (!/^[a-zA-Z0-9_.]+$/.test(path || '')) throw new Error('GEOM_ARRAY paramPath: illegal characters');
  return path.split('.').reduce((o, k) => (o && typeof o === 'object') ? o[k] : undefined, obj);
}
function setPath(obj, path, val) {
  const parts = path.split('.'); let o = obj;
  for (let k = 0; k < parts.length - 1; k++) { o = o[parts[k]]; if (o == null) throw new Error('GEOM_ARRAY paramPath: missing segment ' + parts[k]); }
  o[parts[parts.length - 1]] = val;
}

// Deterministic, whitelisted formula evaluator: `+ - * /`, parens, unary minus, the instance index `i`,
// the count `n`, and the parent's base value at paramPath `v0`. NEVER eval()/Function() — a small
// recursive-descent parser only. Any character outside the whitelist is rejected before parsing starts.
function evalFormula(expr, vars) {
  const s = String(expr == null ? '' : expr);
  if (!/^[0-9.+\-*/()\s a-zA-Z_]*$/.test(s)) throw new Error('GEOM_ARRAY formula: illegal character in expression');
  let pos = 0;
  const peek = () => s[pos];
  const skip = () => { while (pos < s.length && /\s/.test(s[pos])) pos++; };
  function parseExpr() {
    skip(); let v = parseTerm();
    for (; ;) {
      skip(); const c = peek();
      if (c === '+') { pos++; v += parseTerm(); }
      else if (c === '-') { pos++; v -= parseTerm(); }
      else break;
    }
    return v;
  }
  function parseTerm() {
    skip(); let v = parseFactor();
    for (; ;) {
      skip(); const c = peek();
      if (c === '*') { pos++; v *= parseFactor(); }
      else if (c === '/') { pos++; v /= parseFactor(); }
      else break;
    }
    return v;
  }
  function parseFactor() {
    skip();
    if (peek() === '-') { pos++; return -parseFactor(); }
    if (peek() === '+') { pos++; return parseFactor(); }
    if (peek() === '(') { pos++; const v = parseExpr(); skip(); if (peek() !== ')') throw new Error('GEOM_ARRAY formula: expected )'); pos++; return v; }
    const numMatch = /^[0-9]*\.?[0-9]+/.exec(s.slice(pos));
    if (numMatch) { pos += numMatch[0].length; return parseFloat(numMatch[0]); }
    const idMatch = /^[a-zA-Z_][a-zA-Z0-9_]*/.exec(s.slice(pos));
    if (idMatch) {
      pos += idMatch[0].length;
      if (!(idMatch[0] in vars)) throw new Error('GEOM_ARRAY formula: unknown identifier ' + idMatch[0]);
      return vars[idMatch[0]];
    }
    throw new Error('GEOM_ARRAY formula: unexpected token at ' + pos);
  }
  const result = parseExpr();
  skip();
  if (pos !== s.length) throw new Error('GEOM_ARRAY formula: trailing input');
  return result;
}

// Per-instance translate DELTA from the reference instance (i=0, always zero delta — the reference
// stays exactly where the parent feature was authored). 'linear': along a (normalized) axis vector,
// `spacing` apart. 'along_curve': evenly spaced by ARC LENGTH along a polyline (>=2 points) — reuses
// plain linear interpolation per segment (the same "walk the polyline" idea GEOM_SWEEP's spine uses,
// no new curve-sampling primitive invented).
function arrayDeltas(P, count) {
  const out = [];
  if (P.mode === 'along_curve') {
    const pts = P.curve;
    if (!pts || pts.length < 2) throw new Error('GEOM_ARRAY along_curve needs >=2 curve points');
    const seglen = []; let total = 0;
    for (let k = 0; k < pts.length - 1; k++) {
      const d = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1], pts[k + 1][2] - pts[k][2]);
      seglen.push(d); total += d;
    }
    const at = (s) => {
      let acc = 0;
      for (let k = 0; k < seglen.length; k++) {
        if (s <= acc + seglen[k] || k === seglen.length - 1) {
          const t = seglen[k] > 0 ? (s - acc) / seglen[k] : 0;
          const a = pts[k], b = pts[k + 1];
          return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])];
        }
        acc += seglen[k];
      }
      return pts[pts.length - 1];
    };
    const p0 = pts[0];
    for (let i = 0; i < count; i++) {
      const s = count > 1 ? (i / (count - 1)) * total : 0;
      const p = at(s);
      out.push({ dx: p[0] - p0[0], dy: p[1] - p0[1], dz: p[2] - p0[2] });
    }
  } else {   // 'linear' (default)
    const axis = P.axis || [1, 0, 0];
    const al = Math.hypot(axis[0], axis[1], axis[2]) || 1;
    const ux = axis[0] / al, uy = axis[1] / al, uz = axis[2] / al;
    const sp = P.spacing != null ? P.spacing : 1;
    for (let i = 0; i < count; i++) out.push({ dx: ux * sp * i, dy: uy * sp * i, dz: uz * sp * i });
  }
  return out;
}

// §OUTWARD-NORMALS (prompts/SPEC_STAIRS.md §3d — Witness: W-STAIR S13). The kernel's triangles wind outward (the volume they enclose by winding is the solid's own), but its normals
// point inward on most faces of a swept solid (a wall, column, beam or slab: 10 of 12 triangles; a stair: 91 of 120), so a face lit from its own side was drawn dark: a stair's treads,
// seen from above. Each vertex's normal is turned to the side its triangles face (the sum of their area vectors). Positions and triangles are not touched. Returns how many were turned.
function outwardNormals(positions, normals, indices) {
  const nv = positions.length / 3, sum = new Float64Array(nv * 3), N = indices ? indices.length : nv;
  for (let k = 0; k + 2 < N; k += 3) {
    const a = indices ? indices[k] : k, b = indices ? indices[k + 1] : k + 1, c = indices ? indices[k + 2] : k + 2;
    const ux = positions[3 * b] - positions[3 * a], uy = positions[3 * b + 1] - positions[3 * a + 1], uz = positions[3 * b + 2] - positions[3 * a + 2];
    const vx = positions[3 * c] - positions[3 * a], vy = positions[3 * c + 1] - positions[3 * a + 1], vz = positions[3 * c + 2] - positions[3 * a + 2];
    const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx;
    for (const i of [a, b, c]) { sum[3 * i] += gx; sum[3 * i + 1] += gy; sum[3 * i + 2] += gz; }
  }
  let turned = 0;
  for (let i = 0; i < nv; i++) if (sum[3 * i] * normals[3 * i] + sum[3 * i + 1] * normals[3 * i + 1] + sum[3 * i + 2] * normals[3 * i + 2] < 0) { normals[3 * i] = -normals[3 * i]; normals[3 * i + 1] = -normals[3 * i + 1]; normals[3 * i + 2] = -normals[3 * i + 2]; turned++; }
  return turned;
}
function meshOf(kernel, shape, featureId) {
  const m = kernel.tessellate(shape);
  const positions = Float32Array.from(m.positions);
  const normals = (m.normals && m.normals.length) ? Float32Array.from(m.normals) : null;
  const indices = (m.indices && m.indices.length) ? Uint32Array.from(m.indices) : null;
  if (normals && normals.length === positions.length) _stats.normTurned = (_stats.normTurned || 0) + outwardNormals(positions, normals, indices);
  return { featureId, triangleCount: m.triangleCount, positions, normals, indices };
}

// Edge midpoints of a solid in CANONICAL getSubShapes('edge') order — the SAME order the fold uses to
// resolve GEOM_FILLET edge indices, so an edge picked by index is stable across deterministic re-folds.
// Midpoint = bbox centre (exact for the straight edges of our box/extrude solids); len = bbox diagonal.
function edgeMidpoints(kernel, solid) {
  const edges = kernel.getSubShapes(solid, 'edge');
  const out = edges.map((e, i) => {
    const b = kernel.getBoundingBox(e, false);
    return { i, mid: [(b.xmin + b.xmax) / 2, (b.ymin + b.ymax) / 2, (b.zmin + b.zmax) / 2],
             len: +Math.hypot(b.xmax - b.xmin, b.ymax - b.ymin, b.zmax - b.zmin).toFixed(4) };
  });
  edges.forEach(e => kernel.release(e));
  return out;
}

// Face midpoints of a solid in CANONICAL getSubShapes('face') order — the §FACE-PICK input device for
// GEOM_SHELL (facesToRemove) and GEOM_DRAFT (the one pulled face), mirroring edgeMidpoints() above exactly.
// Midpoint = bbox centre (exact for the planar faces of our box/extrude solids); index is stable across a
// deterministic re-fold, so a face picked by index resolves to the same face on replay.
function faceMidpoints(kernel, solid) {
  const faces = kernel.getSubShapes(solid, 'face');
  const out = faces.map((f, i) => {
    const b = kernel.getBoundingBox(f, false);
    return { i, mid: [(b.xmin + b.xmax) / 2, (b.ymin + b.ymax) / 2, (b.zmin + b.zmax) / 2] };
  });
  faces.forEach(f => kernel.release(f));
  return out;
}

// THE FEATURE-TREE FOLD (solids map): an ordered op-log -> a set of live solids. GEOM_CUT and GEOM_FILLET
// modify their referenced parent solid IN PLACE (the child references a prior feature by id), so the op-log
// IS the feature tree and the rendered geometry is a pure fold of the chain — replaying ops[0..k] = history.
// Fold the chain into live solids, REUSING cached shapes by op_hash. solids: featureId -> {shape, hash}; the
// `hash` (op_hash that produced the current shape) keys the mesh cache. Cached shapes/inputs are NEVER released
// here — the cache owns them (released only by clearCache). Only LOCAL intermediates (void box, edge subshapes)
// are released. A cache MISS rebuilds via occt (and counts); a HIT skips occt entirely.
// §CUT-MOVE-KEY: feature → key suffix, from the ACTIVE cut-move/resize overrides of THIS fold. The per-feature signature is
// cut_move.js netOverrides over that feature's own cuts (+ every override row), so the ONE definition of an override and of
// its signature format is reused verbatim. `drop` (RED control only, W-FOLD-INCR-PARITY): a feature id whose suffix is
// ignored, making its moved cuts hit stale keys — the witness must then FAIL parity.
function _cutMoveSuffixes(ops, drop) {
  const net = CutMove.netOverrides(ops), out = new Map(); out.net = net;
  if (!net.sig) return out;                                     // no override in play → no suffix anywhere (keys as before)
  const parentOfCut = new Map(), overrides = [];
  for (const o of ops) {
    if (o.op_type === 'GEOM_CUT') { const P = typeof o.parameters === 'string' ? JSON.parse(o.parameters) : (o.parameters || {}); parentOfCut.set(String(o.id), o.parent != null ? o.parent : P.parent); }
    else if (o.op_type === 'GEOM_CUT_MOVE' || o.op_type === 'GEOM_CUT_RESIZE') overrides.push(o);
  }
  const parents = new Set();
  for (const cid of Object.keys(net.byCut)) { const p = parentOfCut.get(cid); if (p != null) parents.add(String(p)); }
  for (const p of parents) {
    const mine = ops.filter(o => o.op_type === 'GEOM_CUT' && String(parentOfCut.get(String(o.id))) === p).concat(overrides);
    const sig = CutMove.netOverrides(mine).sig;
    if (sig && !(drop != null && String(drop) === p)) out.set(p, CutMove.keySuffix(sig));
  }
  return out;
}
// §WALL-XF (SPEC_DESIGNER_PARITY.md §1 IFC export, X0): `track` (query path only) records, per feature, the rigid plan placement the fold
// applied to its built solid — {c, s, tx, ty, tz} composed IN OP ORDER from the same rows and the same rotation centre this function uses
// (GEOM_MOVE / GEOM_ROOM_MOVE / GRID TRANSLATE translate; GEOM_ROTATE spins about the current shape's bbox centre) — and, per GEOM_CUT, the
// placement its parent had when the cut was made. A GRID SCALE is not rigid: the feature is marked nonRigid. The IFC writer reads this,
// so an exported solid stands where the fold put it, never at its row's raw coordinates.
function _xfOf(track, fid) { let x = track.xf.get(String(fid)); if (!x) { x = { c: 1, s: 0, tx: 0, ty: 0, tz: 0 }; track.xf.set(String(fid), x); } return x; }
// §3b.1 MIRROR (prompts/SPEC_LEVELS_JOINS.md §3b.1): a reflection about the vertical plane through the plan line (p, unit u) — the placement becomes
// world = Rot(c, s)·diag(1, m)·row + t with m = −1 (absent m = +1: every placement before this reads as it did). Reflection L = Rot(2θ)·diag(1, −1):
// L·Rot(θ0)·diag(1, m) = Rot(2θ − θ0)·diag(1, −m); t' = p + L(t − p).
function _xfMirror(track, fid, p, u) {
  const x = _xfOf(track, fid), th = Math.atan2(u[1], u[0]), c2 = Math.cos(2 * th), s2 = Math.sin(2 * th), qx = x.tx - p[0], qy = x.ty - p[1];
  const c = c2 * x.c + s2 * x.s, s = s2 * x.c - c2 * x.s;   // cos / sin of (2θ − θ0)
  x.tx = p[0] + c2 * qx + s2 * qy; x.ty = p[1] + s2 * qx - c2 * qy; x.c = c; x.s = s; x.m = -(x.m || 1);
}
function _xfMove(track, fid, dx, dy, dz) { const x = _xfOf(track, fid); x.tx += dx || 0; x.ty += dy || 0; x.tz += dz || 0; }
function _xfRot(track, fid, cx, cy, rad) {
  const x = _xfOf(track, fid), C = Math.cos(rad), S = Math.sin(rad);
  const c = C * x.c - S * x.s, s = S * x.c + C * x.s, px = x.tx - cx, py = x.ty - cy;
  x.c = c; x.s = s; x.tx = C * px - S * py + cx; x.ty = S * px + C * py + cy;
}
// §PARAM-THROUGH (prompts/SPEC_DESIGNER_PARITY.md §1/§3 — Witness: W-PARAM-EDIT P2): a door's hole cut into a drawn wall goes through the wall's
// CURRENT thickness: its extent along the wall's thin axis k (0 = x, 1 = y; sent by the host, designer_param.js resolve — only for a wall that
// carries a GEOM_PARAM row, so every other log folds as before) is the parent solid's own extent at the cut's place in the fold. The §CUT-THROUGH
// push in the GEOM_CUT branch then takes it 1 cm past both faces, as for any flush void.
function _planCentre(kernel, shape) { const b = kernel.getBoundingBox(shape, false); return [(b.xmin + b.xmax) / 2, (b.ymin + b.ymax) / 2]; }
function _throughVoid(kernel, shape, vd, k) {
  const hb = kernel.getBoundingBox(shape, false), lo = [hb.xmin, hb.ymin, hb.zmin][k], hi = [hb.xmax, hb.ymax, hb.zmax][k];
  const a = vd.c1.slice(), b = vd.c2.slice(); if (a[k] <= b[k]) { a[k] = lo; b[k] = hi; } else { a[k] = hi; b[k] = lo; }
  return vd.yaw != null ? { c1: a, c2: b, yaw: vd.yaw } : { c1: a, c2: b };
}
function buildSolids(kernel, ops, seedBoxes, seedLayers, cmKeyDrop, track, pKeyDrop) {
  const solids = new Map();
  // §CUT-ON-ARC (W-E2E-CUT): a seeded ARC wall is a baked GEOM_INSERT mesh, not a worker B-rep — so a GEOM_CUT/
  // GEOM_FILLET on it had no parent solid to subtract from (threw "parent not found"). The host PROMOTES a box-like
  // insert that is a cut/fillet target to a B-rep box built from its EXACT measured world-AABB corners (non-invent:
  // the box == the baked mesh vertex-for-vertex; only axis-aligned boxes are promoted, rotated/non-box refused
  // host-side). Seed those boxes BEFORE the loop so the in-order GEOM_MOVE/ROTATE/CUT/FILLET branches find them
  // (order among independent solids is geometry-irrelevant). The seed box is always cut/filleted away, so its own
  // mesh-cache key need only be deterministic.
  if (seedBoxes) {
    for (const fid in seedBoxes) {
      const b = seedBoxes[fid]; const v = (a) => ({ x: a[0], y: a[1], z: a[2] });
      const skey = 'seedbox:' + fid + ':' + b.c1.join(',') + ':' + b.c2.join(',');   // §SEED-CACHE: the corners ARE the content
      let box = seedCache.get(skey);
      if (box) _stats.seedHits++;
      else { box = kernel.makeBoxFromCorners(v(b.c1), v(b.c2)); seedCache.set(skey, box); _stats.seedBuilt++; }
      solids.set(+fid, { shape: box, hash: skey });
    }
  }
  // §LAYER-SOLID-SEED — Implementing CUT_GATE_CSG_SPEC.md §THE CALL — Witness: W-LAYER-SOLID-SEED /
  // W-LAYER-CUT-EXACT. An insert whose real fold isn't an idealized box (a multi-layer authored wall) is
  // seeded here from its REAL per-layer triangle ranges instead — one real OCCT solid per authored layer
  // (buildTriFace, one call per triangle, then sewAndSolidify), fused (fuseAll) into ONE seed solid so the
  // rest of this function (GEOM_CUT/FILLET/SHELL/…) treats it identically to a box seed, same Map key
  // shape, same downstream real-B-rep chain — non-invent: every vertex is the extractor's own, nothing
  // idealized/flattened. A layer that fails to sew into a closed solid REFUSES loudly (console.error) and
  // leaves that featureId un-seeded — the existing GEOM_CUT/FILLET "parent … not found" throw is the same
  // honest refuse a non-box, non-layered insert already produced before this change (never a silent box
  // fallback for a real per-layer wall that partially fails).
  if (seedLayers) {
    for (const fid in seedLayers) {
      const sl = seedLayers[fid];
      const pos = sl.positions, idx = sl.indices, ranges = sl.layers || [];
      // §SEED-CACHE: keyed by what was actually sent — fid, range count, and a content hash of positions / indices / ranges
      const skey = 'seedlayers:' + fid + ':' + ranges.length + ':' + _contentHash(pos) + ':' + _contentHash(idx) + ':' +
        _contentHash(Float64Array.from(ranges.flatMap(r => [r.start, r.count])));
      const hit = seedCache.get(skey);
      if (hit) { _stats.seedHits++; solids.set(+fid, { shape: hit, hash: skey }); continue; }
      const layerSolids = [];
      let ok = true;
      for (const lr of ranges) {
        const faces = [];
        const t0 = lr.start, t1 = lr.start + lr.count;
        for (let t = t0; t < t1; t++) {
          const i0 = idx[t * 3], i1 = idx[t * 3 + 1], i2 = idx[t * 3 + 2];
          const a = { x: pos[i0 * 3], y: pos[i0 * 3 + 1], z: pos[i0 * 3 + 2] };
          const b = { x: pos[i1 * 3], y: pos[i1 * 3 + 1], z: pos[i1 * 3 + 2] };
          const c = { x: pos[i2 * 3], y: pos[i2 * 3 + 1], z: pos[i2 * 3 + 2] };
          try { faces.push(kernel.buildTriFace(a, b, c)); } catch (e) { /* one degenerate tri — skip, sew tolerates a gap */ }
        }
        let solid = null;
        if (faces.length) { try { solid = kernel.sewAndSolidify(faces, 1e-4); } catch (e) { solid = null; } }
        faces.forEach(f => { try { kernel.release(f); } catch (e) { /* local intermediate */ } });
        if (!solid) { ok = false; break; }
        layerSolids.push(solid);
      }
      if (!ok || !layerSolids.length) {
        layerSolids.forEach(s => { try { kernel.release(s); } catch (e) { } });
        console.error('§LAYER-SOLID-SEED-REFUSE fid=' + fid + ' layers=' + ranges.length +
          ' — a layer failed to sew into a closed solid, refusing to seed (no invented fallback)');
        continue;
      }
      let combined = layerSolids[0];
      if (layerSolids.length > 1) {
        combined = kernel.fuseAll(layerSolids);
        layerSolids.forEach(s => { try { kernel.release(s); } catch (e) { } });
      }
      seedCache.set(skey, combined); _stats.seedBuilt++;   // §SEED-CACHE: the cache owns it from here (released only by clearCache)
      solids.set(+fid, { shape: combined, hash: skey });
    }
  }
  // §CUT-MOVE (prompts/SPEC_GEOM_CUT_MOVE.md §2 — Witness: W-CUT-MOVE): a GEOM_CUT_MOVE {cutId, dx,dy,dz} is a pure
  // FOLD OVERRIDE of an EARLIER GEOM_CUT's void (the signed row is never rewritten). Pre-scan THIS fold's rows → net
  // shift per cutId (cut_move.js netShifts — rows naming a cut that is not active here are ignored, tolerant like
  // GEOM_MOVE on a missing parent); the GEOM_CUT branch below subtracts `void + shift` at the cut's own position.
  // CACHE: op_hash keys assume output = f(prefix); a cut-move is retroactive, so a key whose output contains a moved cut
  // carries that cut's override signature — one rebuild per distinct shift set, and a scrub/undo back to a prefix without
  // the move hits the original (unsuffixed) keys. Zero cut-moves ⇒ keys byte-identical to before.
  // §CUT-MOVE-KEY (bim-ootb prompts/SPEC_INCREMENTAL_FOLD.md §3.5 F0c-b — Witness: W-FOLD-INCR-PARITY RED control): the suffix is
  // per FEATURE, not per fold. A moved void changes only the solid of its cut's parent (and what is derived from that solid:
  // later ops on the same feature, GEOM_ARRAY clones of it), so only keys writing THAT feature carry the overrides of the
  // cuts on it. Before, one cut-move anywhere re-keyed every cut in the building (Duplex slide ~5.5 s, every wall re-cut).
  const cmSuf = _cutMoveSuffixes(ops, cmKeyDrop);
  // §PARAM (prompts/SPEC_DESIGNER_PARITY.md §3 — Witness: W-PARAM-EDIT P6): a leaf whose parameters a later GEOM_PARAM row changed arrives RESOLVED
  // (the host sends the effective parameters + _pk, the digest of what differs from its row). Like a cut-move, that change is retroactive, so the
  // leaf's key gains ':p' + _pk and so does every later row that writes the same feature (its cuts, moves, rotations: they read the edited solid).
  // No GEOM_PARAM in play → no '_pk' anywhere → keys byte-identical to before. pKeyDrop = the RED control (the suffix ignored → stale cache).
  const pSuf = new Map();
  // §FAMILY (SPEC_PARAMETRIC_FAMILY.md §0.1): a CUT resolved with _pk (its opening follows a flexed filling) re-keys the feature it writes (its host)
  if (!pKeyDrop) for (const op of ops) { const P = typeof op.parameters === 'string' ? null : op.parameters; if (!P || !P._pk) continue;
    const tgt = op.op_type === 'GEOM_CUT' && op.parent != null ? String(op.parent) : String(op.id); pSuf.set(tgt, (pSuf.get(tgt) || '') + ':p' + P._pk); }
  // a wall of an opened file with a size of its own arrives as its sized seed: the cuts made in it are other solids (W-MODIFY-TAB M4: they came back from the cache at the old length)
  if (!pKeyDrop) for (const S of [seedBoxes, seedLayers]) for (const fid in S || {}) if (S[fid].pk) pSuf.set(fid, (pSuf.get(fid) || '') + ':p' + S[fid].pk);
  const sufOf = (fid) => (cmSuf.get(String(fid)) || '') + (pSuf.get(String(fid)) || '');
  const cutMoves = cmSuf.net;
  for (const op of ops) {
    const P = typeof op.parameters === 'string' ? JSON.parse(op.parameters) : op.parameters;
    const key0 = op.op_hash || ('nohash:' + op.id);              // op_hash = unique per immutable prefix → the cache key
    const key = key0 + sufOf(op.parent);                          // (+ §CUT-MOVE-KEY suffix of the feature this row writes)
    if (op.op_type === 'GEOM_CUT') {
      const pe = solids.get(op.parent); if (!pe) throw new Error('GEOM_CUT parent ' + op.parent + ' not found');
      const ov = cutMoves.byCut[String(op.id)], thru = !!(P.void && P.void.through === 'host' && (P.void.k === 0 || P.void.k === 1 || P.void.k === 2)), ck = P.void && P.void.late ? key + '@' + pe.hash : key;   // §STAIR-HOLE (SPEC_STAIRS.md §3a): a late cut is keyed by the solid it cuts
      if (track) {   // §WALL-XF: the host's placement when it was cut (+ §PARAM-THROUGH: the void this fold subtracts, for the IFC opening)
        const rec = Object.assign({ parent: op.parent }, _xfOf(track, op.parent));
        if (thru) rec.void = _throughVoid(kernel, pe.shape, ov ? CutMove.applyOverrides(P.void, ov) : P.void, P.void.k);
        track.at.set(String(op.id), rec);
      }
      if (shapeCache.has(ck)) { _stats.hits++; solids.set(op.parent, { shape: shapeCache.get(ck), hash: ck }); continue; }
      _stats.rebuilt++;
      const v = (a) => ({ x: a[0], y: a[1], z: a[2] });
      let vd = ov ? CutMove.applyOverrides(P.void, ov) : P.void;   // §CUT-MOVE/§CUT-RESIZE: the void at its net-overridden place
      if (thru) { vd = _throughVoid(kernel, pe.shape, vd, P.void.k); console.log('§PARAM-THROUGH cut=' + op.id + ' parent=' + op.parent + ' k=' + 'xyz'[P.void.k] + ' extent=[' + vd.c1[P.void.k].toFixed(6) + ',' + vd.c2[P.void.k].toFixed(6) + ']'); }
      // §CUT-THROUGH (MODELLER_MASTER §SESSION 2026-09-30b — Witness: W-E2E-SLIDE-REAL E3): a void face FLUSH with the parent's
      // bounding face (|Δ| < 0.1 mm — an authored IFC opening is exactly as deep as its wall; a door starts at the wall base)
      // is pushed 1 cm OUTWARD before the boolean. The removed region INSIDE the parent is identical (the push is outside
      // the parent's AABB); what it removes is the float32-vs-float64 skin a coplanar boolean leaves behind — measured on
      // SampleHouse host #23: void y1 = −1.101418 vs host face −1.1014177 → a 0.3 µm skin closed every hole on that wall.
      const pb = kernel.getBoundingBox(pe.shape, false), pmin = [pb.xmin, pb.ymin, pb.zmin], pmax = [pb.xmax, pb.ymax, pb.zmax];
      const c1t = vd.c1.slice(), c2t = vd.c2.slice(); let pushed = 0;
      for (let k = P.void.yaw != null ? 2 : 0; k < 3; k++) {   // §8b: a turned void already runs past both faces of its curved wall; only its z can be flush
        const lo = Math.min(c1t[k], c2t[k]), hi = Math.max(c1t[k], c2t[k]), i1 = c1t[k] <= c2t[k] ? c1t : c2t, i2 = c1t[k] <= c2t[k] ? c2t : c1t;
        if (Math.abs(lo - pmin[k]) < 1e-4) { i1[k] = Math.min(lo, pmin[k]) - 0.01; pushed++; }
        if (Math.abs(hi - pmax[k]) < 1e-4) { i2[k] = Math.max(hi, pmax[k]) + 0.01; pushed++; }
      }
      if (pushed) { console.log('§CUT-THROUGH cut=' + op.id + ' parent=' + op.parent + ' flushFaces=' + pushed + ' (void pushed 1 cm past the parent face — no coplanar skin)'); vd = { c1: c1t, c2: c2t }; }
      let void_ = kernel.makeBoxFromCorners(v(vd.c1), v(vd.c2));
      if (P.void.yaw) {   // §8b (prompts/SPEC_DAGEVU_SLIDE.md §8b — Witness: W-INSERT-CURVED): the box turned about its own plan centre
        const box = void_; void_ = kernel.rotate(box, { point: { x: (vd.c1[0] + vd.c2[0]) / 2, y: (vd.c1[1] + vd.c2[1]) / 2, z: 0 }, direction: { x: 0, y: 0, z: 1 } }, P.void.yaw); kernel.release(box);
      }
      const cut = kernel.cut(pe.shape, void_);
      kernel.release(void_);                          // local intermediate (parent is cached → NOT released)
      shapeCache.set(ck, cut); solids.set(op.parent, { shape: cut, hash: ck });
    } else if (op.op_type === 'GEOM_CUT_MOVE') {       // §CUT-MOVE: folded at ITS CUT's position via the pre-scan above
      continue;                                        // (a no-op here; never a leaf, never a parent lookup)
    } else if (op.op_type === 'GEOM_CUT_RESIZE') {     // §CUT-RESIZE: folded at ITS CUT's position via the pre-scan above
      continue;                                        // (a no-op here; never a leaf, never a parent lookup)
    } else if (op.op_type === 'GEOM_FILLET') {
      const pe = solids.get(op.parent); if (!pe) throw new Error('GEOM_FILLET parent ' + op.parent + ' not found');
      if (shapeCache.has(key)) { _stats.hits++; solids.set(op.parent, { shape: shapeCache.get(key), hash: key }); continue; }
      _stats.rebuilt++;
      const all = kernel.getSubShapes(pe.shape, 'edge');           // canonical order — must match edgeMidpoints()
      const sel = (P.edges || []).map(i => all[i]).filter(s => s != null);
      const r = P.radius != null ? P.radius : 0.1;
      const result = (P.kind === 'chamfer') ? kernel.chamfer(pe.shape, sel, r) : kernel.fillet(pe.shape, sel, r);
      all.forEach(e => kernel.release(e));            // local edge subshapes (parent cached → NOT released)
      shapeCache.set(key, result); solids.set(op.parent, { shape: result, hash: key });
    } else if (op.op_type === 'GEOM_SHELL') {          // BRepOffsetAPI_MakeThickSolid via kernel.shell — hollow a
      // solid to a wall thickness (cast-then-hollow modeling). PARENT-MUTATING like GEOM_FILLET (mutates the
      // referenced solid in place, same solids-map key), NOT a leaf — checked against kernel.shell's real signature
      // `shell(solid, facesToRemove, thickness, tolerance)` :286 of lib/kernel/index.js, which takes an existing
      // solid. facesToRemove = face HANDLES (kernel.#withU32 marshals them), so P.faces are INDICES into the
      // canonical getSubShapes('face') order (mirrors GEOM_FILLET's P.edges indices) — resolved via `listFaces`
      // §FACE-PICK below, stable across deterministic re-folds.
      const pe = solids.get(op.parent); if (!pe) throw new Error('GEOM_SHELL parent ' + op.parent + ' not found');
      if (shapeCache.has(key)) { _stats.hits++; solids.set(op.parent, { shape: shapeCache.get(key), hash: key }); continue; }
      _stats.rebuilt++;
      const allFaces = kernel.getSubShapes(pe.shape, 'face');           // canonical order — must match faceMidpoints()
      const remove = (P.faces || []).map(i => allFaces[i]).filter(s => s != null);
      const thickness = P.thickness != null ? P.thickness : 0.1;
      const tolerance = P.tolerance != null ? P.tolerance : 1e-3;       // coarser legacy tolerance (kernel doc: survives more inputs)
      const result = kernel.shell(pe.shape, remove, thickness, tolerance);
      allFaces.forEach(f => kernel.release(f));            // local face subshapes (parent cached → NOT released)
      shapeCache.set(key, result); solids.set(op.parent, { shape: result, hash: key });
    } else if (op.op_type === 'GEOM_OFFSET') {         // BRepOffsetAPI_MakeOffsetShape via kernel.offset — grows/
      // shrinks ALL faces of a solid by `distance` uniformly. PARENT-MUTATING (kernel.offset(solid,...) takes an
      // existing solid — real signature `offset(solid, distance, tolerance)` :298, NO face-list arg at all, simpler
      // than assumed in the task brief: it is a whole-solid operation, not a per-face pick).
      const pe = solids.get(op.parent); if (!pe) throw new Error('GEOM_OFFSET parent ' + op.parent + ' not found');
      if (shapeCache.has(key)) { _stats.hits++; solids.set(op.parent, { shape: shapeCache.get(key), hash: key }); continue; }
      _stats.rebuilt++;
      const distance = P.distance != null ? P.distance : 0.1;
      const tolerance = P.tolerance != null ? P.tolerance : 1e-3;
      const result = kernel.offset(pe.shape, distance, tolerance);
      shapeCache.set(key, result); solids.set(op.parent, { shape: result, hash: key });
    } else if (op.op_type === 'GEOM_FILLET_VARIABLE') {   // BRepFilletAPI_MakeFillet(law) via kernel.filletVariable —
      // a fillet whose radius VARIES start→end along ONE edge. PARENT-MUTATING like GEOM_FILLET. Real signature
      // `filletVariable(solid, edge, startRadius, endRadius)` :1096 takes a SINGLE edge HANDLE (not an array like
      // plain fillet/chamfer) — verified directly against lib/kernel/index.js, not assumed by analogy. P.edges[0]
      // (an index into the SAME canonical getSubShapes('edge') order GEOM_FILLET's edge-pick already resolves) is
      // used as the one edge; extra indices are ignored (documented, not silently dropped — see witness).
      const pe = solids.get(op.parent); if (!pe) throw new Error('GEOM_FILLET_VARIABLE parent ' + op.parent + ' not found');
      if (shapeCache.has(key)) { _stats.hits++; solids.set(op.parent, { shape: shapeCache.get(key), hash: key }); continue; }
      _stats.rebuilt++;
      const all = kernel.getSubShapes(pe.shape, 'edge');               // canonical order — same as GEOM_FILLET
      const edgeIdx = (P.edges && P.edges.length) ? P.edges[0] : 0;
      const edge = all[edgeIdx];
      const r0 = P.startRadius != null ? P.startRadius : 0.05, r1 = P.endRadius != null ? P.endRadius : 0.2;
      const result = kernel.filletVariable(pe.shape, edge, r0, r1);
      all.forEach(e => kernel.release(e));
      shapeCache.set(key, result); solids.set(op.parent, { shape: result, hash: key });
    } else if (op.op_type === 'GEOM_CHAMFER_DIST_ANGLE') {   // BRepFilletAPI_MakeChamfer(dist,angle) via
      // kernel.chamferDistAngle — a chamfer variant taking distance+angle instead of one distance. PARENT-MUTATING
      // like GEOM_FILLET's `kind:'chamfer'`; kept as its OWN op_type (not folded into GEOM_FILLET's kind switch)
      // per the task's per-op witness requirement. Real signature `chamferDistAngle(solid, edges, distance,
      // angleDeg)` :272 — `edges` IS an array (unlike filletVariable's single edge) and `angleDeg` is DEGREES
      // (verified against the param name, not radians like most of this kernel's other angle args).
      const pe = solids.get(op.parent); if (!pe) throw new Error('GEOM_CHAMFER_DIST_ANGLE parent ' + op.parent + ' not found');
      if (shapeCache.has(key)) { _stats.hits++; solids.set(op.parent, { shape: shapeCache.get(key), hash: key }); continue; }
      _stats.rebuilt++;
      const all = kernel.getSubShapes(pe.shape, 'edge');
      const sel = (P.edges || []).map(i => all[i]).filter(s => s != null);
      const distance = P.distance != null ? P.distance : 0.1;
      const angleDeg = P.angleDeg != null ? P.angleDeg : 45;
      const result = kernel.chamferDistAngle(pe.shape, sel, distance, angleDeg);
      all.forEach(e => kernel.release(e));
      shapeCache.set(key, result); solids.set(op.parent, { shape: result, hash: key });
    } else if (op.op_type === 'GEOM_DRAFT') {          // BRepOffsetAPI_DraftAngle via kernel.draft — a draft/pull
      // angle applied to ONE face (precast/formwork use). PARENT-MUTATING. Real signature `draft(shape, face,
      // angleRad, direction)` :301 takes a SINGLE face HANDLE (not an array) — mirrors filletVariable's
      // single-edge shape. P.faces[0] (an index into the SAME canonical getSubShapes('face') order GEOM_SHELL
      // resolves via `listFaces`) is the one face.
      // ⚠ VERIFIED CONVENTION (probed directly against this vendored wasm build, NOT assumed from generic
      // OCCT docs — see the Tier 1 session's `direction` investigation): `direction` must be the PICKED
      // FACE'S OWN OUTWARD NORMAL for a genuine taper on a SIDE (vertical) face — any angleRad then produces
      // a real shift. A direction that does NOT match the face's own normal (e.g. a generic vertical "pull"
      // vector on a side face) is accepted WITHOUT throwing but is a silent geometric no-op. Drafting a
      // horizontal (top/bottom) face with its own normal as direction THROWS a WebAssembly exception (a
      // degenerate neutral-plane case for a cap face). So GEOM_DRAFT is scoped here to SIDE faces only,
      // `direction` == that face's own outward normal — the caller (UI/witness) is responsible for supplying
      // a correct normal, same discipline as GEOM_FILLET/SHELL expecting real edge/face indices.
      const pe = solids.get(op.parent); if (!pe) throw new Error('GEOM_DRAFT parent ' + op.parent + ' not found');
      if (shapeCache.has(key)) { _stats.hits++; solids.set(op.parent, { shape: shapeCache.get(key), hash: key }); continue; }
      _stats.rebuilt++;
      const allFaces = kernel.getSubShapes(pe.shape, 'face');
      const faceIdx = (P.faces && P.faces.length) ? P.faces[0] : 0;
      const face = allFaces[faceIdx];
      const angleRad = P.angleRad != null ? P.angleRad : 0.1;
      const dir = P.direction || { x: 0, y: 0, z: 1 };
      const result = kernel.draft(pe.shape, face, angleRad, dir);
      allFaces.forEach(f => kernel.release(f));
      shapeCache.set(key, result); solids.set(op.parent, { shape: result, hash: key });
    } else if (op.op_type === 'GEOM_MOVE') {          // free translate of one referenced solid (W-BONSAI-MOVE PATH A)
      // A signed GEOM_MOVE references a prior feature by `parent` and TRANSLATES its solid IN PLACE, so a later
      // GEOM_CUT on the moved wall (solids.get(op.parent), above) reads the TRANSLATED shape — move-then-cut is
      // geometrically honest. Successive moves compose (each writes solids.set(op.parent) forward; the op_hash
      // encodes the whole prefix → distinct cache key per move). TOLERANT like GRID_MOVE (NOT CUT's throw): a move
      // whose parent is a HOST-folded GEOM_INSERT (not in this worker's solids map) is a silent NO-OP — the host
      // re-places inserts via library.foldInsert (PATH B), and every GEOM_MOVE rides the kernel batch regardless.
      const pe = solids.get(op.parent);
      if (pe && track) _xfMove(track, op.parent, P.dx, P.dy, P.dz);
      if (pe) {
        const ckey = key + ':' + op.parent;            // op_hash = immutable prefix → content-addressed per move
        if (shapeCache.has(ckey)) { _stats.hits++; solids.set(op.parent, { shape: shapeCache.get(ckey), hash: ckey }); }
        else {
          _stats.rebuilt++;
          const out = kernel.translate(pe.shape, P.dx || 0, P.dy || 0, P.dz || 0);   // SAME primitive as GRID_MOVE TRANSLATE
          shapeCache.set(ckey, out); solids.set(op.parent, { shape: out, hash: ckey });   // parent cached → NOT released
        }
      }
    } else if (op.op_type === 'GEOM_GRID_MOVE') {     // one op recomposes N features → cache per (op_hash, featureId)
      for (const c of (P.commands || [])) {
        const pe = solids.get(c.featureId); if (!pe) continue;
        const nd = c.axis === 'n' ? c.n : null;   // §12 SPEC_MOVE_GRID.md (W-GRID-TURNED): along the line's own direction
        if (track) { if (c.action === 'TRANSLATE') { const d = c.delta || 0; _xfMove(track, c.featureId, nd ? d * nd[0] : c.axis === 'x' ? d : 0, nd ? d * nd[1] : c.axis === 'y' ? d : 0, c.axis === 'z' ? d : 0); } else _xfOf(track, c.featureId).nonRigid = true; }
        const ckey = key0 + sufOf(c.featureId) + ':' + c.featureId;   // §CUT-MOVE-KEY: the suffix of the feature this command writes
        if (shapeCache.has(ckey)) { _stats.hits++; solids.set(c.featureId, { shape: shapeCache.get(ckey), hash: ckey }); continue; }
        _stats.rebuilt++;
        let out;
        if (c.action === 'TRANSLATE') {
          const d = c.delta || 0;
          out = kernel.translate(pe.shape, nd ? d * nd[0] : c.axis === 'x' ? d : 0, nd ? d * nd[1] : c.axis === 'y' ? d : 0, c.axis === 'z' ? d : 0);
        } else {                                       // SCALE: non-uniform axis-stretch about the stationary (min) edge
          // §SCALE-YAW-GUARD — Implementing GRID_ROTATED_SCALE_HARDENING.md §1 — Witness: W-GRID-SCALE-YAW-HARDENING.
          // A world-axis stretch of a yawed solid is a SHEAR, not a stretch (no world axis is a local axis of the
          // solid off 90°-multiples). If the command carries an OPTIONAL yawRad (radians) whose distance to the
          // nearest multiple of π/2 exceeds 0.01 rad (~0.57°, same tolerance as GRID_ROTATION_GUARD.md §1), and the
          // scale axis is IN-PLAN ('x'/'y' — yaw is about Z in this worker's frame, see GEOM_ROTATE below, so an
          // axis-'z' stretch is yaw-safe as-is), compose rotate→scale→rotate-back as ONE matrix and call
          // generalTransform exactly ONCE — never 3 chained calls (GEOM_SCALE's Copy=false aliasing hazard, below).
          // Anchor: the shape's world-bbox CENTRE (the file's own rotated-op convention — GEOM_ROTATE spins about
          // bbox centre; the naive branch's min-EDGE anchor is a world-AABB construct with no local analog readable
          // from a world AABB). translateDelta stays a WORLD-axis shift (same semantics as TRANSLATE's world delta,
          // which is yaw-correct). yawRad undefined (every caller today) ⇒ the naive branch below, byte-identical.
          const f = c.newScale != null ? c.newScale : 1;
          const b = kernel.getBoundingBox(pe.shape, false);
          const HALF_PI = Math.PI / 2;
          const oblique = typeof c.yawRad === 'number' && isFinite(c.yawRad) &&
            Math.abs(c.yawRad - Math.round(c.yawRad / HALF_PI) * HALF_PI) > 0.01;
          // §ROTATION-GUARD-3AXIS (GRID_ROTATED_SCALE_HARDENING.md §5): a non-negligible rotX/rotY tilt has
          // no safe correction here — composing a correct rotate→scale→rotate-back for an arbitrary 3-axis
          // tilt is real design work (this file's own §3 "genuinely open question", explicitly out of scope).
          // REFUSE instead: leave the solid UNCHANGED rather than shear it. Tolerance is distance from ZERO
          // (not the nearest 90°-multiple like yaw above) — see grid_carry.js's _hasTilt for why a pure
          // roll/pitch has no "safe at 90°" exemption the way in-plane yaw does. Found live-reachable:
          // SampleCastle_ARC.db fids 933/1291/2514/3055 (GRID_ROTATION_GUARD.md §5) — this is defense in
          // depth for those exact fids should a future caller ever route them into a SCALE command.
          const tiltX = typeof c.tiltXRad === 'number' && isFinite(c.tiltXRad) ? Math.abs(c.tiltXRad) : 0;
          const tiltY = typeof c.tiltYRad === 'number' && isFinite(c.tiltYRad) ? Math.abs(c.tiltYRad) : 0;
          const tilted = tiltX > 0.01 || tiltY > 0.01;
          let M;
          if (tilted) {
            out = pe.shape;   // REFUSE: no-op, shape stays as-is (skips shapeCache/generalTransform below)
          } else if (nd) {   // I + (f−1)·n·nᵀ, anchored at the low edge along n (read on a copy turned so that n lies on x)
            const q = kernel.rotate(pe.shape, { point: { x: 0, y: 0, z: 0 }, direction: { x: 0, y: 0, z: 1 } }, -Math.atan2(nd[1], nd[0])), mn = kernel.getBoundingBox(q, false).xmin; kernel.release(q);
            const t = mn * (1 - f) + (c.translateDelta || 0), g = f - 1;
            M = [1 + g * nd[0] * nd[0], g * nd[0] * nd[1], 0, t * nd[0], g * nd[0] * nd[1], 1 + g * nd[1] * nd[1], 0, t * nd[1], 0, 0, 1, 0];
          } else if (oblique && (c.axis === 'x' || c.axis === 'y')) {
            // L = R(yaw)·S·R(−yaw) in-plan (2D about Z): L = [[sx·c²+sy·s², (sx−sy)·c·s], [(sx−sy)·c·s, sx·s²+sy·c²]]
            const cs = Math.cos(c.yawRad), sn = Math.sin(c.yawRad);
            const sx = c.axis === 'x' ? f : 1, sy = c.axis === 'y' ? f : 1;
            const l00 = sx * cs * cs + sy * sn * sn, l01 = (sx - sy) * cs * sn, l11 = sx * sn * sn + sy * cs * cs;
            const px = (b.xmin + b.xmax) / 2, py = (b.ymin + b.ymax) / 2;   // bbox-centre anchor (fixed point)
            const td = c.translateDelta || 0;
            const t0 = px - (l00 * px + l01 * py) + (c.axis === 'x' ? td : 0);
            const t1 = py - (l01 * px + l11 * py) + (c.axis === 'y' ? td : 0);
            M = [l00, l01, 0, t0, l01, l11, 0, t1, 0, 0, 1, 0];
          } else {
            const a = c.axis === 'x' ? b.xmin : c.axis === 'y' ? b.ymin : b.zmin;
            const tx = a * (1 - f) + (c.translateDelta || 0);
            M = c.axis === 'x' ? [f, 0, 0, tx, 0, 1, 0, 0, 0, 0, 1, 0]
              : c.axis === 'y' ? [1, 0, 0, 0, 0, f, 0, tx, 0, 0, 1, 0]
              :                  [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, f, tx];
          }
          // §GTRSF-COPY (found by W-E2E-CUT-MOVE M5 on this change, reproduced in node): generalTransform is Copy=false, so a non-uniform
          // GTrsf of a shape whose faces already carry a triangulation (any cached shape that was tessellated in an earlier fold, or that
          // shares faces with one — a cut shares its parent's untouched faces) tessellates to the STALE pre-scale triangulation (a 4 m
          // wall cut at x∈[1.2,2.8], scaled ×1.25: hole read x∈[0,5] instead of [1.5,3.5]). A deep copy first (BRepBuilderAPI_Copy: fresh
          // geometry, no triangulation) gives the right result. On main this was masked whenever a cut-move re-keyed (rebuilt) the whole
          // fold; a scale of a previously-tessellated solid without one was already exposed. The copy is kept alive (the GTrsf result
          // aliases it) and released with the cache.
          if (!tilted) { const cp = kernel.copy(pe.shape); gtrsfKeep.push(cp); out = kernel.generalTransform(cp, M); }   // gp_GTrsf supports non-uniform scale (input cached → NOT released)
        }
        shapeCache.set(ckey, out); solids.set(c.featureId, { shape: out, hash: ckey });
      }
    } else if (op.op_type === 'GEOM_ROOM_MOVE') {     // §ROOMMOVE — one op rigidly translates N members (W-ROOM-MOVE)
      // Implementing prompts/Modeller/ROOM_MOVE_AND_ITEM_DRAG_SPEC.md §2.4. Structurally the GEOM_GRID_MOVE branch
      // above, minus everything that cannot occur here: a room move is a PURE RIGID TRANSLATION by ONE (dx,dy,dz)
      // shared by every member — no SCALE ever happens, so none of the anchored-min / §SCALE-YAW-GUARD /
      // §ROTATION-GUARD-3AXIS machinery applies (a translation is yaw- and tilt-safe by construction). Same
      // cache-per-(op_hash, featureId) discipline. TOLERANT like GEOM_MOVE/GRID_MOVE (NOT CUT's throw): a member
      // that is a HOST-folded GEOM_INSERT is not in this worker's solids map and is a silent no-op here — it is
      // re-placed host-side via library.foldInsert's `mv` path (PATH B, see bonsai_kernel.js §ROOMMOVE).
      const dx = P.dx || 0, dy = P.dy || 0, dz = P.dz || 0;
      for (const m of (P.members || [])) {
        if (!m || m.featureId == null) continue;
        const pe = solids.get(m.featureId); if (!pe) continue;
        if (track) _xfMove(track, m.featureId, dx, dy, dz);
        const ckey = key0 + sufOf(m.featureId) + ':' + m.featureId;   // §CUT-MOVE-KEY: per member
        if (shapeCache.has(ckey)) { _stats.hits++; solids.set(m.featureId, { shape: shapeCache.get(ckey), hash: ckey }); continue; }
        _stats.rebuilt++;
        const out = kernel.translate(pe.shape, dx, dy, dz);   // SAME primitive as GEOM_MOVE / GRID_MOVE TRANSLATE
        shapeCache.set(ckey, out); solids.set(m.featureId, { shape: out, hash: ckey });
      }
    } else if (op.op_type === 'GEOM_MIRROR') {         // §3b.1 MIRROR (prompts/SPEC_LEVELS_JOINS.md §3b.1 — Witness: W-MIRROR): one row reflects N drawn solids
      // about the vertical plane through its plan line, IN OP ORDER (the GEOM_ROOM_MOVE shape: cache per (row, member)); a hole cut before is part
      // of the solid, so it is reflected with it. TOLERANT like GEOM_MOVE: a member not in this worker's solids map is a no-op here (its riders —
      // hosted doors, meshes — are moved host-side by the rigid motion the row carries, bonsai_kernel.js _netMaps).
      const L = P.line, ux = L[1][0] - L[0][0], uy = L[1][1] - L[0][1], ul = Math.hypot(ux, uy);
      for (const f of (P.members || [])) {
        const pe = solids.get(f); if (!pe || !(ul > 1e-9)) continue;
        if (track) _xfMirror(track, f, L[0], [ux / ul, uy / ul]);
        const ckey = key0 + sufOf(f) + ':' + f;
        if (shapeCache.has(ckey)) { _stats.hits++; solids.set(f, { shape: shapeCache.get(ckey), hash: ckey }); continue; }
        _stats.rebuilt++;
        const out = kernel.mirror(pe.shape, { x: L[0][0], y: L[0][1], z: 0 }, { x: -uy / ul, y: ux / ul, z: 0 });
        shapeCache.set(ckey, out); solids.set(f, { shape: out, hash: ckey });   // parent cached → NOT released
      }
    } else if (op.op_type === 'GEOM_ARRAY') {          // N real independent solids from ONE signed op (W-BONSAI-ARRAY).
      // Unlike GEOM_CUT/FILLET/MOVE/ROTATE (which mutate the parent's SINGLE solid in place), an array REPLACES
      // the one referenced template with N clones — so the template's own map entry is deleted and N fresh
      // entries (synthetic featureIds 'arr:<op.id>:<i>') take its place. Each instance is a REAL, independent
      // B-rep solid (fresh occt handle via translate, never a shared/aliased reference — see cache note below),
      // not an instanced-render trick: this project's own instanced-by-n vs real-solids doctrine (Spatial
      // Dependency Graph work) is decided explicitly HERE because array elements are frequently cut/filleted
      // individually downstream, which an instanced mesh cannot support.
      const pe = solids.get(op.parent); if (!pe) throw new Error('GEOM_ARRAY parent ' + op.parent + ' not found');
      const parentOp = ops.find(o => o.id === op.parent);
      if (!parentOp) throw new Error('GEOM_ARRAY parent op-row ' + op.parent + ' not found in chain');
      const count = Math.max(1, P.count | 0);
      const deltas = arrayDeltas(P, count);
      const parentP = typeof parentOp.parameters === 'string' ? JSON.parse(parentOp.parameters) : parentOp.parameters;
      const v0 = P.formula ? getPath(parentP, P.paramPath) : null;
      if (P.formula && typeof v0 !== 'number') throw new Error('GEOM_ARRAY paramPath ' + P.paramPath + ' is not a numeric field');
      solids.delete(op.parent);
      for (let i = 0; i < count; i++) {
        const ikey = key + ':a' + i;              // op_hash-derived → same free incremental-regen-cache discipline
        const fid = 'arr:' + op.id + ':' + i;
        if (sufOf(op.parent)) cmSuf.set(fid, sufOf(op.parent) + sufOf(fid));   // §CUT-MOVE-KEY: a clone carries its template's moved cuts
        if (shapeCache.has(ikey)) { _stats.hits++; solids.set(fid, { shape: shapeCache.get(ikey), hash: ikey }); continue; }
        _stats.rebuilt++;
        let base;
        if (P.formula) {
          const val = evalFormula(P.formula, { i, n: count, v0 });
          if (typeof val !== 'number' || !isFinite(val)) throw new Error('GEOM_ARRAY formula produced a non-finite value at i=' + i);
          const modP = JSON.parse(JSON.stringify(parentP)); setPath(modP, P.paramPath, val);
          base = applyFeature(kernel, { op_type: parentOp.op_type, parameters: modP });   // fresh, independently-parameterized solid
        } else {
          base = pe.shape;                          // no per-instance variation → clone the template as-is
        }
        const d = deltas[i];
        const out = kernel.translate(base, d.dx, d.dy, d.dz);   // ALWAYS a fresh occt handle (translate never mutates input)
        if (P.formula) kernel.release(base);         // base was a one-off regen, not the cached template → free it
        shapeCache.set(ikey, out); solids.set(fid, { shape: out, hash: ikey });
      }
    } else if (op.op_type === 'GEOM_ROTATE') {         // yaw a referenced solid about its bbox-centre Z (W-BONSAI-ROTATE-SOLID).
      // Mirror of GEOM_MOVE: rotate the parent's B-rep IN PLACE so a later GEOM_CUT on the rotated wall reads the
      // SPUN shape (move-then-rotate-then-cut is honest), successive rotations COMPOSE (each writes solids forward;
      // op_hash = immutable prefix → distinct cache key), and it stays TOLERANT — an INSERT parent isn't in this
      // worker's solids map (the host folds insert yaw via PATH B/library.foldInsert) → silent NO-OP.
      const pe = solids.get(op.parent);
      if (pe && track) { const deg = (P.drot != null ? P.drot : (P.deg || 0)), pv = P._pv || _planCentre(kernel, pe.shape); _xfRot(track, op.parent, pv[0], pv[1], deg * Math.PI / 180); }
      if (pe) {
        const ckey = key + ':' + op.parent;
        if (shapeCache.has(ckey)) { _stats.hits++; solids.set(op.parent, { shape: shapeCache.get(ckey), hash: ckey }); }
        else {
          _stats.rebuilt++;
          const deg = (P.drot != null ? P.drot : (P.deg || 0));
          const pv = P._pv || _planCentre(kernel, pe.shape);   // spin about the shape's centre, not the origin (a joined wall: its own footprint's centre, SPEC_LEVELS_JOINS.md §2c)
          const out = kernel.rotate(pe.shape, { point: { x: pv[0], y: pv[1], z: 0 }, direction: { x: 0, y: 0, z: 1 } }, deg * Math.PI / 180);
          shapeCache.set(ckey, out); solids.set(op.parent, { shape: out, hash: ckey });   // parent cached → NOT released
        }
      }
    } else if (op.op_type === 'GEOM_SCALE') {          // non-uniform EDGE-ANCHORED scale (W-BONSAI-SCALE) — INSERTS only.
      // The gizmo only offers scale handles on INSERTS (catalog components), which fold host-side in pure JS
      // (library.foldInsert PATH B: scale base geometry edge-anchored, net factor accumulated in bonsai_kernel) —
      // deterministic + composes exactly, no occt. A B-rep SOLID scale is DEFERRED: occt-wasm generalTransform uses
      // BRepBuilderAPI_GTransform with Copy=false, so the derived shape ALIASES the shared base TShape and an
      // intervening scrub/release corrupts it → a 2nd scale (or scale-X-then-Y, both real gizmo flows) leaks the prior
      // factor onto the untouched axes (witnessed: x×2 then x×1.5 → z×2). The fix is a kernel-level Copy=true
      // GTransform / bake primitive in lib/kernel — a separate effort, not a polish leg. So GEOM_SCALE on a worker
      // solid is a TOLERANT NO-OP here until that lands (the gizmo never emits it for solids). RESUME_MODELLER_POLISH.md #3b.
    } else {                                           // LEAF feature (extrude/poly/sweep/opening)
      // §CUT-MOVE-KEY: a leaf is built from its own row alone (no parent, no cut can precede it) → no cut-move suffix; §PARAM: its own ':p' suffix
      const keyL = key0 + (pSuf.get(String(op.id)) || '');
      if (shapeCache.has(keyL)) { _stats.hits++; solids.set(op.id, { shape: shapeCache.get(keyL), hash: keyL }); continue; }
      _stats.rebuilt++;
      const shape = applyFeature(kernel, op);
      shapeCache.set(keyL, shape); solids.set(op.id, { shape, hash: keyL });
    }
  }
  return solids;
}
function foldChain(kernel, ops, seedBoxes, seedLayers, cmKeyDrop, pKeyDrop) {
  const solids = buildSolids(kernel, ops, seedBoxes, seedLayers, cmKeyDrop, undefined, pKeyDrop);
  const meshes = [];
  for (const [fid, ent] of solids) {
    let m = meshCache.get(ent.hash);
    if (!m) { m = meshOf(kernel, ent.shape, fid); meshCache.set(ent.hash, m); _stats.tess++; } else { _stats.tessHits++; }
    // Return CLONES — the host transfers (detaches) buffers; the cached copy must stay intact for the next fold.
    // hash = the cache key of the shape this mesh shows (§FOLD-INCR-WORKER: the host keeps its mesh object when the hash is unchanged)
    meshes.push({ featureId: fid, hash: ent.hash, triangleCount: m.triangleCount,
      positions: m.positions.slice(), normals: m.normals ? m.normals.slice() : null, indices: m.indices ? m.indices.slice() : null });
  }
  return meshes;
}

self.onmessage = async (e) => {
  const { id, op, ops, warm, wasm } = e.data || {};
  try {
    if (warm) {                                    // preload: warm the kernel (optionally from host bytes)
      if (wasm) _wasmBytes = wasm;
      await getKernel();
      self.postMessage({ id, ok: true, warmed: true });
      return;
    }
    if (e.data.clearCache) {                          // host signalled a new/cleared model → drop the regen cache
      if (kernelPromise) { const k = await getKernel(); clearCache(k); } else { shapeCache.clear(); meshCache.clear(); seedCache.clear(); gtrsfKeep.length = 0; }
      self.postMessage({ id, ok: true, cleared: true });
      return;
    }
    const kernel = await getKernel();
    if (e.data.listEdges) {                          // EDGE-PICK: fold to the parent solid, report its edge midpoints
      // §CHAIN-SURVIVES-LAYER-CUT: seedBoxes/seedLayers now threaded through (see bonsai_kernel.js
      // _computeSeeds) — a §CUT-ON-ARC box- or layer-promoted wall's edges resolve for a SECOND
      // parent-mutating op (e.g. Fillet after Cut), same as the main foldChainToScene fold already did.
      const { ops: cops, parentId, seedBoxes, seedLayers } = e.data.listEdges;
      const solids = buildSolids(kernel, cops, seedBoxes, seedLayers);
      const pe = solids.get(parentId);
      const edges = pe ? edgeMidpoints(kernel, pe.shape) : [];   // solids are cached shapes — do NOT release
      self.postMessage({ id, ok: true, edges });
      return;
    }
    if (e.data.listFaces) {                          // §FACE-PICK (GEOM_SHELL/GEOM_DRAFT): fold to the parent
      // solid, report its face midpoints in canonical order — the SAME device shape as listEdges above.
      const { ops: cops, parentId, seedBoxes, seedLayers } = e.data.listFaces;
      const solids = buildSolids(kernel, cops, seedBoxes, seedLayers);
      const pe = solids.get(parentId);
      const faces = pe ? faceMidpoints(kernel, pe.shape) : [];   // solids are cached shapes — do NOT release
      self.postMessage({ id, ok: true, faces });
      return;
    }
    if (e.data.query) {                              // §WALL-Q (SPEC_DESIGNER_PARITY.md §1): exact B-rep facts of folded features, read off the
      // same fold the scene shows (cache hits): volume (BRepGProp, not the tessellated mesh), the volume of their union (fuseAll — the
      // W-WALL-DRAW W2 "no overlap, no gap" oracle), and the §WALL-XF placements the fold applied (the IFC writer's input).
      const q = e.data.query, track = q.xf ? { xf: new Map(), at: new Map() } : null;
      const solids = buildSolids(kernel, q.ops, q.seedBoxes, q.seedLayers, undefined, track);
      const out = { volumes: {}, missing: [] };
      const shapes = [];
      for (const f of (q.fids || [])) { const pe = solids.get(f); if (!pe) { out.missing.push(f); continue; } shapes.push(pe.shape); if (q.volume) out.volumes[f] = kernel.getVolume(pe.shape); }
      if (q.union && shapes.length) { const u = shapes.length > 1 ? kernel.fuseAll(shapes) : null; out.union = kernel.getVolume(u || shapes[0]); if (u) kernel.release(u); }
      if (track) { out.xf = Object.fromEntries(track.xf); out.cutAt = Object.fromEntries(track.at); }
      self.postMessage({ id, ok: true, query: out });
      return;
    }
    if (ops) {                                       // CHAIN fold (feature tree) -> array of meshes
      _stats = { rebuilt: 0, hits: 0, tess: 0, tessHits: 0, seedBuilt: 0, seedHits: 0 };
      const meshes = foldChain(kernel, ops, e.data.seedBoxes, e.data.seedLayers, e.data.cmKeyDrop, e.data.pKeyDrop);
      const transfer = [];
      meshes.forEach(m => { transfer.push(m.positions.buffer); if (m.normals) transfer.push(m.normals.buffer); if (m.indices) transfer.push(m.indices.buffer); });
      self.postMessage({ id, ok: true, meshes, stats: _stats }, transfer);
      return;
    }
    if (op == null) return;
    const shape = applyFeature(kernel, op);          // single-op path (leg 1/2 back-compat)
    const m = meshOf(kernel, shape, op.id);
    kernel.release(shape);
    const transfer = [m.positions.buffer];
    if (m.normals) transfer.push(m.normals.buffer);
    if (m.indices) transfer.push(m.indices.buffer);
    self.postMessage({ id, ok: true, triangleCount: m.triangleCount, positions: m.positions, normals: m.normals, indices: m.indices }, transfer);
  } catch (err) {
    self.postMessage({ id, ok: false, error: String((err && err.message) || err) });
  }
};

self.postMessage({ ready: true });
