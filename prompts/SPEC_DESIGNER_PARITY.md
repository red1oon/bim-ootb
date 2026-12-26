# ⚠ DO NOT REMOVE — SPEC_DESIGNER_PARITY: film gate (c), the Designer's headline gestures on OUR terms

```
SCOPE: the Modeller (modeller/*) from-scratch authoring gestures That Open Platform's Designer headlines — wall by
line / polyline / arc, classed floor / ceiling / roof, change a dimension after placing, "edit the type, every instance
follows" as ONE row, and a palette of types taken from the user's own IFC — so a film can declare parity honestly.
SPEC ONLY: nothing here is built yet. Every section: behaviour, op design, IFC export, undo shape, named refusals,
witnesses (RED-first where a control exists; numbers off app state, never pixels), size, order.
Read the log after every run (Log Mandate). Re-read §0 before each build step.
Parent: BIMCompiler prompts/MODELLER_MASTER.md ▶ HANDOFF 2026-12-12b, film gate item 5 (c).
Op model this builds on: prompts/SPEC_INCREMENTAL_FOLD.md (touch sets §3.1, worker path §3.7-4, links §5, reload §6,
delete-host §7). Clean room: TOP behaviour only from the public sources MODELLER_MASTER §TOP-STUDY RESULT already cites
(no account, no app JS, no SDK code; AGPL Chili3D never).
```

## §0 Decision basis and what is fixed

**Owner, 2026-12-12:** *"Main excitement is towards a film to declare we have great parity."* Read as the go-ahead for
film gate (c). The earlier §AUTHOR-FEASIBILITY exploration (owner 2026-12-11: *"We are exploring the possibility and see
if our PWA can bear"*) asked whether our PWA can bear from-scratch authoring. The incremental-fold work answers that it
can on the measured buildings: one GEOM_MOVE commit takes 17 ms on Duplex, 125 ms on SampleCastle and 0.55–0.59 s on
Terminal (MODELLER_MASTER ▶ START HERE 2026-12-12). A drawn wall on SampleCastle went from 3.3 s to 125 ms.

**"On OUR terms" means three things, each kept by every section below:**
1. **The truth is the signed op-log.** Rows are immutable (`kernel_ops.js`: only `undone` and the re-seal fields are ever
   UPDATEd, L202/L244/L531/L548). A later change is a NEW row that overrides. One gesture is one undo.
2. **The true parametry is ours** (§STRATEGY-ASSEMBLE-HANDOFF, red1 2026-09-27). The types in the palette are EXTRACTED from
   the user's own authored models: their layers, sizes and real meshes. A drawn wall is new, but its type grammar is not.
   We do not invent a wall type. When there is no source, the user types the value.
3. **LOD400 or refuse, never a clamp.** A gesture that cannot be done honestly is refused with a named reason, and nothing
   is written.

**Their side, quoted from MODELLER_MASTER §TOP-STUDY RESULT (DOCS = docs.thatopen.com/platform/apps/designer/; "nav" = a
navigation title only):**
| row | their words |
|---|---|
| A1 | "Draws a wall as a line, a rectangle or an arc" (DOCS designer) |
| A2 | "Places a door of the chosen type into a wall, at the point picked" (DOCS designer) — ours since #3929 |
| A3 | "Sketch floors, ceilings, roofs" (DOCS designer, nav) |
| A5 | "Place a component; edit a component TYPE" (DOCS designer, nav) |
| A6 | "Equivalent of Revit parametric families" (AEC, a CEO claim only, not in their docs) |
| A8 | "Every save a version, every change in the history" (DOCS designer) |
"Change a dimension after placing" is not a TOP quote. It is the Revit authoring row of §AUTHOR-FEASIBILITY (a), included
because "edit the type" cannot exist without it.

**Measured / read on bim-ootb main `b638446e` (2026-12-12), cited where used:**
| fact | where |
|---|---|
| The sketch writes every solid as `GEOM_EXTRUDE_POLY` {profile.points / .circle / .arc, depth}, extruded +Z from z=0, with no class and no level | `bonsai_sketch.js:301-357` |
| `profile.arc` is closed as a pie SECTOR (centre→start, arc, end→centre), not a wall band | `bonsai_kernel_worker.js:79-96` |
| Every `GEOM_EXTRUDE_POLY` exports as `IfcWall` (label 'Wall'); a circle or arc profile is skipped (`if (!pts) continue`) | `bonsai_ifc.js:334-342`, `:336` |
| The export writes the row's raw profile at the world origin: no `GEOM_MOVE` / `GEOM_ROTATE` on that leaf is applied (read, not run: X0 below measures it) | `bonsai_ifc.js:334-342` (only cuts read `CutMove.netOverrides`, `:113`) |
| `GEOM_SCALE` on a worker solid is a no-op; nothing can change a leaf's parameters after placing | `bonsai_kernel_worker.js:759-768` |
| `GEOM_ARRAY` + `formula` already rebuilds a leaf from a modified copy of its parameters (`setPath(modP, paramPath, val)` → `applyFeature`) | `bonsai_kernel_worker.js:704-740` |
| A leaf's worker cache key is its `op_hash`, plus the §CUT-MOVE-KEY suffix for rows that write a feature | `bonsai_kernel_worker.js:471-476` |
| Copy-into-wall reads target classes from `GEOM_INSERT` rows only, so a drawn wall is refused `target-not-wall` | `bonsai_itemdrag.js:604-611`, `:530` |
| The planner takes the target's thin axis from its AABB and refuses an oblique / tilted target | `bonsai_itemdrag.js:531-549` |
| Clipboard copies `GEOM_INSERT` features only; `PER_PARENT` = MOVE/ROTATE/SCALE/CUT/CUT_MOVE/CUT_RESIZE/FILLET | `clipboard.js:13`, `:26` |
| Worker-path row types for the incremental fold | `bonsai_kernel.js:562-563` (`_WORKER_OPS`) |
| LEAF optimistic-append set = EXTRUDE / EXTRUDE_POLY / SWEEP / LOFT / REVOLVE | `bonsai_oplog.js:496` |
| The one IFC type writer that exists: `GEOM_ARRAY` → one `IfcMemberType` + `IfcRelDefinesByType` | `bonsai_ifc.js:412-421` |
| A class the writer can create is written as itself; `IfcRoof` / `IfcSlab` / `IfcCovering` are in `_CLASS_MAP`; tessellated bodies use the one writer `triFaceSet` | `bonsai_ifc.js:237-253` |
| Storeys are written only when an op carries `parameters.storey` + `storey_elev`; otherwise products sit in the building, never in a guessed storey | `bonsai_ifc.js:126-165` |
| The browser extractor's `element_type (guid, type_name, source)` covers IfcDoor / IfcWindow ONLY, with no type GUID | `dxf2bim/ifc_extract_core.js:841-861`, `:1134` |
| Type Psets are merged into `element_pset_common` (occurrence over type, `source='type'`) | `ifc_extract_core.js:981-995` |
| The browser extractor reads layer sets for COLOUR only and writes no layer table | `ifc_extract_core.js:91-104` |
| Resident layer data comes from the ARC patches (`material_layers`, `rel_material_layer_set`, `slide_host_layers`), read by `lod/lod_reader.js:19-34` | `modeller/patches/Duplex_ARC.db.sql` |
| Duplex: 14 doors on 6 mesh hashes; 24 windows on 6; the Revit `Family:Type:Id` sits in `elements_meta.element_name`; 15 layer sets / 41 layer rows | `modeller/Duplex_extracted.db` (sqlite3, read 2026-12-12) |
| Instancing exists for walked fixtures only (InstancedMesh buckets, §TYPESET) | `modeller.html:1767-1790` |

## §1 Wall by line / polyline / arc — `GEOM_WALL` · size M · order 1

**User-visible (A1).** The user picks the Wall tool, a type (§5) or types a thickness, then clicks points on the work plane.
- **Line:** two clicks give one wall.
- **Polyline:** each further click adds a wall; Enter ends the chain, and a click on the first point closes it.
- **Rectangle:** two opposite corners give 4 walls.
- **Arc:** "centre, start, end" (the same click order as today's sketch arc, `bonsai_sketch.js:31-40`) gives one curved wall.
- Snapping and floating dimensions are the shipped ones (A7: `bonsai_grid.js:118`, float dim). Typed length and angle use the
  `#dim-row` inputs (`modeller.html:184-188`).

**Op design.**
- A new LEAF row: `GEOM_WALL {axis, thickness?, height?, justify, base:{z, storey?, storey_elev?}, ifc_class:'IfcWall', typeRef?, join?}`.
  - `axis` is EITHER `{line:[[x0,y0],[x1,y1]]}` OR `{arc:{cx,cy,r,a0,a1}}` (radians, CCW, the worker's convention).
  - `justify` ∈ centre | left | right. The default is centre (A1 says "centre line").
  - `thickness` / `height` are present only when the user typed them. When absent they come from the type (§4: precedence).
- **One row per segment**, not one per polyline. A door goes into ONE straight wall (the copy-into-wall planner needs a
  single wall axis), and IFC writes one IfcWall per segment, as other authoring tools export them.
- A polyline / rectangle gesture writes its N rows through `commitGesture` (`bonsai_oplog.js:517`): one gid, one Ctrl+Z.
- **Footprint, ONE function:** `WallGeom.footprint(P)` → a closed ring (line: offset rectangle; arc: an annular sector, i.e.
  outer arc + end line + inner arc + end line). It is pure (Node + worker + host), and the worker fold, the IFC writer and
  the copy-into-wall planner all call it. No second derivation.
- **Worker:** `applyFeature` gains `GEOM_WALL`. It builds edges from the footprint (`makeLineEdge` / `makeCircleArc`, the
  primitives the arc sector already uses at `bonsai_kernel_worker.js:85-89`), then `makeWire` → `makeFace` → `extrude(0,0,height)`,
  translated to `base.z`.
- **Fold wiring:** add `GEOM_WALL` to `_WORKER_OPS` (`bonsai_kernel.js:562`), to the LEAF set (`bonsai_oplog.js:496`), to the
  history's significant types (the trap §5.6 step 3 found for GEOM_LINK: a type left out is dropped as not-significant), and
  to `_touchHost` (itself, §3.1).
- **Level:** `base.z` = the work plane's elevation. When the model states storeys (IFC storeys / DXF `@LEVEL`, W-LEVEL), the
  active storey is written as `storey` + `storey_elev`. Otherwise no storey is written, by the existing "never a guessed
  storey" rule (`bonsai_ifc.js:128`).

**Corner join — the minimal rule.**
- In scope: consecutive STRAIGHT walls of ONE gesture (polyline / rectangle) are mitred at their shared vertex. Each row stores
  `join:{start?:{dir:[dx,dy]}, end?:{dir:[dx,dy]}}`, the unit axis direction of the neighbour at that vertex at draw time.
  The footprint intersects the two offset lines along the corner bisector. The corner closes exactly when both walls have
  the same thickness, which is always the case inside one gesture of one type. If a later type or parameter change makes
  them differ, the gap is logged `§WALL-JOIN notch fid=… dt=…`, never hidden.
- **Out of scope, said:**
  - joins between walls drawn in different gestures (they butt and may overlap);
  - a join that survives moving one of its walls (the corner opens);
  - T-joins;
  - arc ↔ line joins (an arc wall has butt ends);
  - the clean-up of layered cores.
- The follow-up shape for all of these is a link row kind `joins` over §5 of SPEC_INCREMENTAL_FOLD, specified when needed.
- **Measure first (J0):** do two walls of different gestures that overlap at a corner make the Save gate RED (`sdg_gate.js`)?
  If yes, the film draws its walls as one closed chain. That is a gate rule, not a join rule.

**IFC export.**
- `IfcWall` (PredefinedType from the type, else `NOTDEFINED`) with TWO representations:
  - `Axis` / `Curve2D`: `IfcPolyline` for a line, `IfcTrimmedCurve` on `IfcCircle` for an arc;
  - `Body` / `SweptSolid`: `IfcExtrudedAreaSolid` of `IfcArbitraryClosedProfileDef`. The profile curve is `IfcPolyline` for a
    straight wall, and `IfcIndexedPolyCurve` with `IfcLineIndex` + `IfcArcIndex` for an arc wall, so the arc band leaves as
    a real curve, not triangles.
- Placement: an `IfcLocalPlacement` at `base.z`, so the profile is in plan coordinates.
- Every active `GEOM_MOVE` / `GEOM_ROTATE` on the wall is applied to its placement. It is read from the same net-transform
  owner the fold uses, never re-derived. This fixes X0 for `GEOM_WALL`; whether old `GEOM_EXTRUDE_POLY` rows get the same fix
  is decided by X0's measurement and stays in this PR's scope only if it is RED.
- A wall with a type gets an `IfcRelDefinesByType` to its `IfcWallType` (§4).
- Its openings use the existing GEOM_CUT → `IfcOpeningElement` + `IfcRelVoidsElement` path (`bonsai_ifc.js:343-366`).

**Door into a drawn wall (A2 on a drawn wall).**
- `_buildInsertMaps` (`bonsai_itemdrag.js:604`) also reads `GEOM_WALL` rows: their `ifc_class`, and a placement yaw computed
  from the axis.
- The planner takes a straight `GEOM_WALL` target's thin axis from `WallGeom` (its own axis), not from the AABB. This also lifts
  the AABB limit for oblique DRAWN walls, because a drawn wall knows its frame exactly.
- Opening cuts written into a `GEOM_WALL` carry `void.through:'host'`: the fold sets the void's thickness extent to the wall's
  CURRENT footprint, so the hole stays open after a thickness change (§3, §4). An old cut without the flag keeps its box.

**Undo shape.**
- One click-chain is one gesture, one Ctrl+Z.
- A wall drawn with a palette type used for the first time in this model writes `GEOM_TYPE` + its walls in the SAME gesture.
  Undo removes both; no orphan type row remains.

**Refusals** (logged `§WALL-REFUSE reason=…`, nothing committed, a status line):
| reason | when |
|---|---|
| `zero-length` | the segment is shorter than the snap tolerance |
| `no-thickness` / `no-height` | no type and no typed value |
| `arc-thickness-exceeds-radius` | t/2 ≥ r |
| `arc-sweep-full` | \|a1−a0\| ≥ 2π: a full ring is not one wall; draw two arcs |
| `self-overlap` | a later segment of the same chain crosses an earlier one other than at its shared vertex |
Copy-into-wall on a drawn wall adds:
| reason | when |
|---|---|
| `target-curved` | an arc wall: the planner's opening box is straight |
| `off-wall` | the opening extends past the wall ends (existing rule) |

**Witnesses — W-WALL-DRAW** (`modeller/tests/witness_wall_draw.js`; issue: *"we cannot draw a wall by its centre line, and an
arc wall leaves the file as nothing"*). Real Open of an empty model and of Duplex, and the real tool with real clicks:
- **X0 (measure on main, RED expected):** a sketched rectangle solid is moved by the Move tool and exported. Re-read through our
  own extractor (`ifc_extract_core.js`), its world bbox equals the on-screen bbox (≤1e-6 m)? Record the result as found.
- **W1 line:** a 2-click wall of length L with typed t / h. Assert: 1 row; the mesh AABB = the footprint ⊕ height (≤1e-6);
  the solid's volume (worker `getVolume` or a mesh signed volume) = L·t·h (≤1e-6 relative).
- **W2 rectangle:** 4 rows in ONE gid. The union volume = the perimeter-band volume (mitred corners: no overlap, no gap). One
  Ctrl+Z removes all 4; Ctrl+Y restores them, per-fid hash identical.
- **W3 arc:** volume = ½·(r_o² − r_i²)·Δa·h. RED control: today's sketch arc at the same centre/radius gives the PIE volume,
  which must FAIL W3's formula (proves the witness can tell a band from a sector).
- **W4 export:** draw a line wall, an arc wall and a rectangle, export, re-open the file in a FRESH page via the real Open-local-IFC
  path. Assert: 6 `IfcWall`; each has an `Axis` + `SweptSolid` Body; the arc wall's profile is an `IfcIndexedPolyCurve` with an
  `IfcArcIndex`; re-extracted volumes match W1–W3 (≤1e-4 relative: the extractor tessellates). RED on main: the sketch arc →
  0 products for it (`bonsai_ifc.js:336`).
- **W5 door into a drawn wall:** copy-into-wall onto W1's wall. Assert: 3 rows (INSERT + CUT + LINK); the hole goes through
  (ray test, as W-E2E-SLIDE-REAL E5); the exported file has +1 IfcOpeningElement / RelVoids / RelFills. RED on main: refused
  `target-not-wall` (`bonsai_itemdrag.js:530`).
- **W6 refusals:** each reason in the tables above is produced by a real gesture, with 0 rows written.
- **W7 parity:** W-FOLD-INCR-PARITY gains draw-wall / undo / redo / move-wall-with-door steps, each per-fid identical to a
  cold-cache full replay. A step with `touched=0` prints INCONCLUSIVE.
- **J0** (measurement, above): log `§WALL-JOIN gate=<GREEN|RED>`.
- Cost line per gesture: `§WALL commit rows=n ms=t` (the §AF probe wrappers).

### §1 RESULT 2026-12-12 — GEOM_WALL BUILT (line, polyline, rectangle, arc; door into a drawn wall; X0 fixed) — bim-ootb PR #3968 (feat/designer-wall)
**What was built** (bim-ootb `feat/designer-wall`):
- `modeller/wall_geom.js` (new, pure, triple-export): the ONE footprint owner — `footprint(P)` (line: offset band, mitred ends from
  `join.start/end.dir`; arc: annular sector), `validate(P)` (the §1 refusals), `chain(points, o)` (one row per segment, mitre joins inside
  one gesture, `self-overlap`), `arcRow(centre, start, end, o)`, `joinNotch`, `bbox`. Lazy: `Bonsai.wallGeom()` (loader copied from
  `Bonsai.ifc.lib()`), fetched by the first fold / export / plan that meets a `GEOM_WALL` row, or the Wall tool.
- Worker `applyFeature` `GEOM_WALL`: edges from the host-resolved footprint (`P._fp.segs`, `Bonsai._resolveWall` in `_kernelOps`/`author`),
  `makeLineEdge`/`makeCircleArc` → wire → face → extrude(height), lifted to `base.z`. The worker derives nothing (no new worker import, so the
  manifest's order-forcing list is unchanged: `review_sha=same`, verdict PASS).
- Fold wiring: `_WORKER_OPS` + `_touchHost` (itself; SPEC_INCREMENTAL_FOLD §3.1 row added), the LEAF set (`bonsai_oplog.js:496`), the
  history's significant types + label + Walls thread (`modeller_history.js`), the Outliner's Walls category, `featLabel`, `SOLID_OPS`.
- `modeller/designer_wall.js` (new, lazy on the first `#b-wall` click, loader copied from `bay_add.js`'s): Line / Polyline (Enter ends, a click
  on the first point closes) / Rectangle (2 corners → 4 walls, CCW, mitred) / Arc (centre, start, end). Typed thickness and height
  (`#dim-wall-t/h`; no wall type exists before §5, so none typed = refused, never a guessed number), typed length + angle
  (`#dim-wall-len/ang`, Enter), grid snap (`Bonsai.grid.snap`), the shipped floating dimension (`dimLabelShow`). One gesture =
  ONE `commitGesture` gid. Work plane z = 0: the Modeller has no active-storey control, so no storey is written (said, not guessed).
- IFC: `IfcWall` with `Axis`/`Curve2D` (IfcPolyline; arc = IfcTrimmedCurve on IfcCircle, CARTESIAN trims) + `Body`/`SweptSolid`
  (IfcArbitraryClosedProfileDef: IfcPolyline, or for an arc IfcIndexedPolyCurve with IfcArcIndex/IfcLineIndex). **Found:** web-ifc 0.0.77
  (page and node builds) serialises IfcArcIndex segments as `((1.2.3.),…)`, which no reader accepts; the curve is written with Segments `$`
  and its segment list is put into the file text after `SaveModel` (`§WALL-ARC indexed-poly-curves=n segments-written=n`).
- **X0 measured RED on main and fixed here** (`§WALL-XF`): the export now reads, from the worker's own fold (`Bonsai.queryFeatures(fids,
  {xf:true})` → `buildSolids(…, track)`), the rigid placement the fold applied to each worker solid (MOVE / ROOM_MOVE / GRID TRANSLATE /
  ROTATE about the current bbox centre, in op order) and each cut's host placement at the cut. A moved `GEOM_EXTRUDE_POLY` / `GEOM_WALL` gets
  its own IfcLocalPlacement; an opening whose host moved AFTER the cut gets that same motion; a GRID SCALE (not rigid) is written as its
  folded triangles, logged. An unmoved solid is written byte-for-byte as before.
- Copy-into-wall on a drawn wall: `_buildInsertMaps` reads `GEOM_WALL` classes; the planner takes a straight drawn wall's thin axis from its
  own axis and its usable length from where BOTH long faces run (a mitred end is not wall); `canCut` accepts `GEOM_WALL`; the cut carries
  `void.through:'host'` (honoured by GEOM_PARAM, §3). New refusals `target-curved` (arc wall) and, for a drawn wall at an oblique yaw,
  `target-oblique` (the GEOM_CUT void is axis-aligned: a rotated void is needed first — so the spec's "lifts the AABB limit for oblique
  DRAWN walls" is NOT done, said).
- `queryFeatures(fids, {volume, union, xf})` (worker `query` message): exact B-rep volumes (BRepGProp), the volume of their fuse, §WALL-XF.

**Witness W-WALL-DRAW** (`modeller/tests/witness_wall_draw.js`, real toolbar + real clicks; logs `~/.cache/author_feas/designer/`):
**main `6b01af50`: 1 PASS / 7 FAIL** (W1–W6 INCONCLUSIVE: no Wall tool; X0 RED) → **this branch: 23 PASS / 0 FAIL**.
| claim | main `6b01af50` | this branch |
|---|---|---|
| X0 moved sketch solid exports where the screen shows it (≤1e-6 m) | **RED** dmax = 1.000 m (the 1 m move ignored) | GREEN dmax = 1.19e-7 |
| W1 line: 1 row, AABB = footprint ⊕ h, volume = L·t·h | INCONCLUSIVE (no tool) | ✅ dmax 1.56e-7, rel 2.5e-16 |
| W1-DIM floating dimension = hovered length; Escape writes nothing | INCONCLUSIVE | ✅ "3.50 m", 0 rows |
| W2 rectangle: 4 rows one gid; union = Σ = 2t(a+b)h; one Ctrl+Z / Ctrl+Y, hashes equal | INCONCLUSIVE | ✅ union 10.7999995 (band 10.8, clicks off by 2e-7) |
| W3 arc volume = ½(ro²−ri²)Δa·h | INCONCLUSIVE | ✅ rel 2.5e-15 |
| W3-RED the sketch arc is the PIE and fails the band formula | pie (mesh vol 14.60 vs ½r²Δa·h 14.73) | ✅ B-rep 14.7262 = pie, band 2.356 |
| W4 6 IfcWall, Axis + SweptSolid each, arc = IfcIndexedPolyCurve + IfcArcIndex | sketch arc → 0 products | ✅ 6 / 6 / 1 |
| W4 re-open in a fresh page (Open ▸ local file): 6 IfcWall; straight volumes ≤1e-4 | — | ✅ 6; rel ≤ 4.5e-8 |
| W4 arc: the file holds the exact band; re-extracted volume = the extractor's own N-gon band | — | ✅ points on ro/ri 4.4e-16; N = 16; rel 1.7e-8 |
| W5 door into a drawn wall: INSERT + CUT(through host) + LINK one gid; ray through; export +1 opening/voids/fills/door | refused `target-not-wall` (main's planner, node, a drawn wall has no class) | ✅ |
| W6 zero-length, no-thickness, no-height, arc-thickness-exceeds-radius, arc-sweep-full, self-overlap, target-curved, off-wall | INCONCLUSIVE | ✅ each from a real gesture, 0 rows (FINAL) |
**Measured, not met as written (said):** the spec's W4 "re-extracted arc volume ≤1e-4 of W3" — our extractor (web-ifc, `CIRCLE_SEGMENTS`)
tessellates a quarter arc into 16 chords: rel 1.6e-3 from the exact band. The file is exact (IfcOpenShell reads the same arc wall at
2.355967 vs exact 2.356194, rel 9.6e-5); the witness asserts the exact file and the extractor's own N-gon instead. Raising the extractor's
segment count would add vertices to every opened IFC (PERF BUDGET) — not done here.
**IfcOpenShell** (`ifc_validate.py`, EXPRESS WHERE rules ON) on the W4 file: IFC4, 0 statements; geometry: 6 walls with `Axis` + `Body`.
**J0:** two walls of DIFFERENT gestures overlapping at a corner (Duplex, clear ground) → Save: `§SAVE_GATE red=1 orange=0 redKinds=clash`,
`§SAVE_BLOCKED reason=RED_CLASH detail=clash(238,239)` → **`§WALL-JOIN gate=RED`**. So the film draws its walls as ONE closed chain (the gate rule the spec named), and cross-gesture joins stay a follow-up (`joins` link kind).
**Cost per gesture** (`§WALL commit rows= ms=`, commitGesture → signed rows → incremental fold, headless swiftshader, two runs): empty model —
line 313–709 ms (the first commit of the page starts the occt worker), rectangle (4 rows) 18–20 ms, arc 26–84 ms; Duplex (196 elements) —
line 105–139 ms, arc 78–106 ms.
**W7 (W-FOLD-INCR-PARITY, cold-cache oracle):** draw a 3-wall chain / undo / redo / a door copied into the drawn wall / move the drawn
wall with its door (ride:'derived') / undo the move — every step 0 fids differ and incremental (worker=1, touched ≥ 1): Duplex 71/0,
SampleCastle 71/0.
**Re-runs** (logs `~/.cache/author_feas/designer/fleet/`):
| witness | this branch | note |
|---|---|---|
| W-FOLD-INCR-PARITY Duplex / SampleCastle | 71/0 · 71/0 | + the 6 W7 wall steps |
| W-DELETE-HOST | 8/0 | |
| W-RELOAD-FOLD | 6/0 | |
| W-LINK-RIDE (BASELINE = a log recorded on main `6b01af50`) | 7/1 | L2 fails identically ON MAIN (7/1): today's main already writes derived rows, so a main-recorded log has `riderRows=0` and L2 cannot judge; 0 of 196 fids differ. Not this change |
| W-LINK-ROWS | 13/0 | |
| W-E2E-INSERT-OPENING | 7/0 | |
| W-E2E-SKETCH / -ARC / -CIRCLE | 7/0 · 10/0 · 9/0 | -ARC was 5/3 once in the fleet (the sector's mesh not yet drawn 800 ms after Extrude, a fixed sleep in that witness); re-run 10/0, main 10/0 |
| W-EXPORT-ROUNDTRIP (measurement) | PASS 18 GAP 49 INCONCLUSIVE 13 | identical on main, every claim line and the export bytes (Duplex 9,711,788; SampleHouse 3,605,425) |
| W-IFC-VALID | all §PASS (V0–V5, EXPRESS rules on) | |
| W-BOOT-WEIGHT | 15/0 | + the `designer` group: absent at open and after Duplex, each file fetched once on the Wall click |
| W-VERIFY-INCR (Terminal) | 17/0 | |
**Open:** oblique drawn walls take no door (rotated void needed); arc ↔ line joins, T-joins, cross-gesture joins (spec §1 out of scope);
`through:'host'` is written, honoured from §3; the extractor's arc tessellation (above).

## §1b WALL-SNAP — the Wall / Slab / Roof clicks snap to the building's own walls (owner 2026-12-12: "Yes", to building it for the film's Part I teaser)
**Issue (measured on main 1e35d87d):** the drawing tools snap to the GRID only (`designer_wall.js` `_ground` → `Bonsai.grid.snap`). The teaser
(`FILM_REVIT_LONG_MARCH.md` §Opening 5) draws "a wall line that SNAPS along the building's own outline" on Hospital. Move already snaps to other
elements (`modeller.html` §H2 SNAP-TO-GEOMETRY, `geomSnapCandidates`), but from each element's axis-aligned BOUNDING BOX: Hospital's
outline walls are diagonal (`Hospital_ARC.db`: 750 of 1,440 IfcWall are not axis-thin; an exterior limestone wall's AABB is 41.6 × 9.6 m),
so a box corner is empty space, not a wall corner. Reusing it would snap the teaser line off the building.
**Rule:**
1. **The outline of a wall in plan = the convex hull of its mesh's vertices (x, y)** — exact for a straight wall (its 4 corners, 4 faces) at
   any angle; read from the scene's own meshes (world coordinates), never from a box. Walls = `Bonsai.itemdrag.HOST_CLASSES.WALL` by the
   class map `Bonsai.itemdrag._buildInsertMaps()` (inserts + drawn GEOM_WALL rows) — no third class lookup.
2. **Snap order, plan distance:** a hull CORNER within tol → that corner; else the nearest point on a hull EDGE within tol → that point; else
   the grid (today's behaviour, unchanged). tol = 0.3 m, the value Move's snap uses (`GEOM_SNAP_TOL`).
3. **One owner of the numbers:** `wall_geom.js` gains `planHull(points)` and `snapPlan(index, x, y, tol)` (pure, node-testable). No new
   file and no new load: it already loads on the first Wall / Slab / Roof click. `designer_wall.js` builds the index from the scene and
   rebuilds it when the op-log changed; the hover shows Move's marker (`showSnapMarker`, passed in the tool's ctx).
4. **Logs:** `§WALL-SNAP index walls= verts= corners= ms=` (cost, §PERF BUDGET: no geometry added, the hulls only) and, per click,
   `§WALL-SNAP kind=corner|edge|grid fid= at=x,y d=`.
**Known limit (said, not hidden):** a curved wall's hull closes with a chord, so a face snap there can land on the chord.
**Witness — W-WALL-SNAP** (`modeller/tests/witness_wall_snap.js`, Hospital, real Open and real clicks; issue: *"the drawing tools cannot
start a wall on the building's own corner or face — the teaser's snap is not built"*):
- **S1 corner:** a click 0.15 m off a true corner of a DIAGONAL exterior wall (a mesh vertex) → the drawn wall's start = that vertex
  (distance to the nearest vertex of that mesh ≤ 1e-6). RED on main: the start is the clicked (grid) point, 0.15 m off.
- **S2 face:** a click 0.15 m outside the middle of that wall's long face → the start lies ON the outline, checked independently of the
  hull: a vertical ray 1 mm inside the point (toward the wall) hits the wall mesh, 1 mm outside misses (RED on main: both miss).
- **S3 grid unchanged:** a click > 1 m from every wall → the same start as main (grid / raw).
- **S4 marker:** hovering within tol shows the marker (`__snapMarkerShown`), outside hides it.
- cost: the `§WALL-SNAP index` line (recorded, not asserted).
**RESULT 2026-12-12 (branch feat/wall-snap-geometry), Hospital, same target on both runs (fid 2855, an 80 m straight diagonal wall):**
RED on main 1e35d87d: **2/3** — S1 start 0.100 m from any wall vertex, S2 both rays miss, S4 no marker; S3 passes (unchanged).
With the snap: **W-WALL-SNAP 5/0** — S1 `kind=corner` d 0 (a wall-mesh vertex), S2 `kind=edge` 1 mm inside hits / outside misses,
S3 identical to main (≤1e-13), S4 marker near=true far=false. Index: `walls=1442 verts=126739 corners=5982 ms=66`. The witness picks its
target with its OWN hull (selection only) and finds the face with a horizontal ray, so no check reads the code under test. Two target
picks withdrawn on the way: Hospital's longest "diagonal" walls are bent / curved facades (vertex band 0.75 m), whose face is not one line.
Regression on the branch: W-WALL-DRAW 23/0 (one corner snap fired), W-CLASSED-OPS 21/0, W-PARAM-EDIT 38/0, W-TYPE-EDIT 60/0,
W-BOOT-WEIGHT 20/0. Modeller cache v392.

## §2 Floor / ceiling / roof as CLASSED ops — `GEOM_SLAB`, `GEOM_ROOF` · size M (slab S, roof M) · order 3 (parallel with §3)

**User-visible (A3).** Floor / Ceiling / Roof tools: click a boundary (polygon, or a rectangle by 2 corners), or
"pick walls": click a closed chain of drawn walls and the boundary is that chain's inner or outer face line.
- **Floor:** its top face is at the work level.
- **Ceiling:** its underside is at a typed height above the level.
- **Roof:** a footprint plus one pitch (degrees). Each edge is marked "slope" (the default) or "gable" by a click on the edge.
  An overhang can be typed.

**Op design — the class is a FIELD; the op type follows the PARAMETER SHAPE.** One op type per shape keeps `GEOM_PARAM`
paths meaningful (§3). A floor, a ceiling and a flat roof are the same shape (a boundary + thickness at a height):
- `GEOM_SLAB {boundary:{points} | {points, arcs?}, thickness, base:{z, storey?, storey_elev?}, kind, ifc_class, predefined_type, typeRef?}`.
  - `kind` is `floor` → `IfcSlab FLOOR` (top at z), `ceiling` → `IfcCovering CEILING` (underside at z + `offset`), or
    `flatroof` → `IfcSlab ROOF`.
  - A LEAF, built by the same extrude path as `GEOM_EXTRUDE_POLY`.
- `GEOM_ROOF {footprint:{points}, pitchDeg, gable:[edgeIndex…], overhang, thickness, base:{z, …}, ifc_class:'IfcRoof', predefined_type, typeRef?}`.
- **Pitched roof = footprint + slope, NOT `GEOM_LOFT`. Decided, because:**
  1. Footprint + pitch are what a user states and later edits. A `GEOM_PARAM` on `pitchDeg` re-derives the roof; a loft has no
     pitch parameter.
  2. `GEOM_LOFT` interpolates between wires the CALLER supplies (`bonsai_kernel_worker.js:150-178`). A hip roof would make the
     user author a ridge wire, and a ridge is a line, not the closed ring each loft section needs.
  3. A loft gives a solid volume, not a roof of constant thickness, so 5D quantities would be wrong.
- **The roof rule (pure, `RoofGeom`):**
  - Top surface: z(p) = base.z + tan(pitch) · min over slope edges e of dist(p, line(e)), over the footprint offset outward
    by `overhang`. Eaves sit at base.z − tan(pitch) · overhang.
  - A gable edge adds no constraint: its end is a vertical face.
  - For a CONVEX footprint this is exactly the hip roof (all edges slope), the gable roof (two opposite edges gable) or the
    shed roof (one slope edge).
  - The roof body is the region between the top surface and that surface lowered by thickness / cos(pitch).
  - It is built as planar faces sewn into a solid, the same sewing the layered seeds use (`§SEED-CACHE`). `predefined_type` is
    derived from the edge marks: HIP_ROOF / GABLE_ROOF / SHED_ROOF.
- **Fold wiring:** as `GEOM_WALL`: `_WORKER_OPS`, the LEAF set, history significant types, `_touchHost`.

**IFC export.**
- `GEOM_SLAB` → `IfcSlab` (FLOOR / ROOF) or `IfcCovering` (CEILING), with an `IfcArbitraryClosedProfileDef` extruded (+ arcs
  as `IfcIndexedPolyCurve`), the PredefinedType through the existing `PDE` table (`bonsai_ifc.js:314`), and type relations (§4).
- `GEOM_ROOF` → `IfcRoof` with its own Body. The faces are planar, so the existing `triFaceSet` writer (`bonsai_ifc.js:253`)
  is exact: one writer, no new B-rep writer. PredefinedType comes from the edge marks.
- Decided: no IfcSlab-ROOF decomposition under the IfcRoof (IFC4 allows a roof with its own representation). Splitting into
  one slab per plane is a follow-up if an IDS asks for it.

**Undo:** one boundary = one row = one Ctrl+Z. "Pick walls" reads the walls and writes nothing to them.

**Refusals** (`§SLAB-REFUSE` / `§ROOF-REFUSE reason=…`):
| reason | when |
|---|---|
| `boundary-open` | the boundary does not close |
| `boundary-self-intersecting` | the boundary crosses itself |
| `no-thickness` | no type and no typed value |
| `roof-footprint-not-convex` | (until 2026-12-25; now drawn, §2c) named, not clamped. The straight-skeleton roof for L / U footprints is a follow-up; the user splits the footprint into convex parts |
| `roof-pitch-out-of-range` | pitch is not in (0°, 75°] |
| `roof-all-gable` | no edge slopes: that is a flat roof, use `kind:flatroof` |
| `pick-walls-not-closed` | the picked walls do not form a closed chain |

**Witnesses — W-CLASSED-OPS** (`witness_classed_ops.js`; issue: *"every drawn solid leaves the file as IfcWall"*):
- **C1 classes:** draw one floor, one ceiling, one flat roof, one hip roof and one gable roof; export; re-open fresh. Count by
  class + PredefinedType: IfcSlab FLOOR 1, IfcCovering CEILING 1, IfcSlab ROOF 1, IfcRoof HIP_ROOF 1 + GABLE_ROOF 1.
  RED on main: the same five outlines drawn with the sketch export as 5 × IfcWall.
- **C2 levels:** floor top z = level z; ceiling underside = level z + offset (≤1e-6).
- **C3 hip maths:** on a rectangle a × b at pitch θ: ridge length = a − b (a ≥ b); ridge z = base.z + tan θ · b/2; volume = the
  closed form for a constant-thickness hip roof, computed IN the witness from a, b, θ, t (≤1e-6 relative). Gable: ridge = a.
- **C4 refusals:** an L-shaped footprint is refused `roof-footprint-not-convex` with 0 rows. (Until 2026-12-25: §2c draws it.)
- **C5 parity:** the W-FOLD-INCR-PARITY steps draw-slab / draw-roof / undo.

### §2 RESULT 2026-12-12 — GEOM_SLAB + GEOM_ROOF BUILT (floor, ceiling, flat roof; hip / gable / shed roof; pick walls) — bim-ootb PR #3971 (feat/designer-slab) (feat/designer-slab)
**What was built** (bim-ootb `feat/designer-slab`):
- `modeller/roof_geom.js` (new, pure, triple-export; `RoofGeom`): the ONE owner of both shapes. `slab(P)` → CCW ring + z-range (floor
  `[z − t, z]`; ceiling and flat roof `[z + offset, z + offset + t]`, decided: a flat roof bears on the typed height like a ceiling);
  `roof(P)` → the spec's rule exactly (top `z(p) = base.z + tanθ · min over slope edges of d_e(p)` over the outline offset by the overhang,
  body = that surface lowered by `t / cosθ`): per slope edge its region (the offset outline clipped by one half-plane per other slope edge),
  one top + one bottom face per region, one vertical face per outline edge, corners from ONE vertex pool (shared corners are bit-identical);
  plus the triangles of those planar faces (fans / quads). `predefinedType(n, gable)`: all slope = HIP_ROOF, one slope = SHED_ROOF, a quad with
  its two opposite edges sloping = GABLE_ROOF, any other mix NOTDEFINED (said, not guessed). `checkSlab` / `checkRoof` / `checkRing` = the
  refusals. `wallChainRing(walls, id, side, WallGeom)` = "pick walls": follows straight drawn walls end → start (placed by their §WALL-XF
  placement) back to the picked one; the face line is each wall's start corner on that side; a corner that does not close (walls of
  different gestures butt) is refused, never patched. Loaded WITH `wall_geom.js` by `Bonsai.wallGeom()` (one promise; spec §5 "one lazy
  module").
- Worker `applyFeature`: `GEOM_SLAB` = the `GEOM_EXTRUDE_POLY` wire → face → extrude of the host-resolved ring, lifted to z0; `GEOM_ROOF` =
  each host-resolved planar face (`makeFace`) sewn by `sewAndSolidify` (the layered seeds' sewing) into one solid — a roof that does not
  sew throws, no fallback body. The worker derives nothing (`Bonsai._resolveWall` resolves all three drawn types).
- Fold wiring: `_WORKER_OPS`, `_touchHost` (itself), the LEAF set, the history's significant types + labels (Floor / Ceiling / Flat roof /
  Roof (hip)) + thread by class, an Outliner category "Floors, ceilings & roofs" (kind, plan area, t or pitch), `featLabel`, `SOLID_OPS`.
- Tools = the §1 drawing module (`designer_wall.js`, no second drawing tool): toolbar **Slab** (kind button Floor / Ceiling / Flat roof —
  decided: one button per op type, the class is a field, as the op design says) and **Roof**; shapes Outline (a click on the first corner
  closes; Enter on an open outline = `boundary-open`), Rectangle (2 corners), Pick walls (floor / ceiling: inner face line; flat roof /
  roof: outer). Roof: once the outline closes and checks, each edge is a slope; a click on an edge flips it to gable (blue) and back; Enter
  places. Typed fields: slab `t`, `h↑` (ceiling / flat-roof underside above the level); roof `t`, pitch°, overhang (empty = none), eaves
  height (empty = the level). Work level z = 0 and no storey written (the §1 rule: no active-storey control). One outline = one
  `commitGesture` row = one Ctrl+Z; pick walls writes nothing to the walls.
- IFC (`bonsai_ifc.js drawnProduct`): `GEOM_SLAB` → `IfcSlab` FLOOR / ROOF or `IfcCovering` CEILING, Body `SweptSolid` (the ring as
  `IfcArbitraryClosedProfileDef` / `IfcPolyline`, extruded by t, placed at z0 + the §WALL-XF placement); `GEOM_ROOF` → `IfcRoof` with its own
  Body: the roof_geom triangles through the one tessellation writer (`triFaceSet`, exact: the faces are planar), PredefinedType from the
  edge marks; no IfcSlab decomposition (spec, decided). A cut on a slab / roof voids it (`productByFeature`). `§SLAB-EXPORT` line.
- Not built (said): arc segments in a slab boundary (`boundary.arcs`); a non-convex roof (built 2026-12-25, §2c; until then refused `roof-footprint-not-convex`); types (§4).
- **Refusals added to the spec table:** `zero-area` (< 1e-6 m², or 3 corners on one line / a repeated corner), `no-offset` (a ceiling / flat
  roof with no typed height), `roof-overhang-out-of-range` (< 0), `roof-gable-edge` (a gable index not an edge; the tool cannot produce it).

**Witness W-CLASSED-OPS** (`modeller/tests/witness_classed_ops.js`, real toolbar + real clicks; logs `~/.cache/author_feas/designer/slab/`):
**main `ca5edfe4`: 1 PASS / 6 FAIL** (C1 RED: the five outlines drawn with the sketch export as `{IfcWall:5, IfcSlab:0, IfcCovering:0, IfcRoof:0}`;
C2–C6 INCONCLUSIVE: no Slab / Roof tool) → **this branch: 20 PASS / 0 FAIL**.
| claim | main `ca5edfe4` | this branch |
|---|---|---|
| C1 rows: 5 gestures → 1 row each (GEOM_SLAB × 3, GEOM_ROOF × 2), one gesture gid each | INCONCLUSIVE | ✅ |
| C1 export: IfcSlab FLOOR 1, IfcCovering CEILING 1, IfcSlab ROOF 1, IfcRoof HIP_ROOF 1 + GABLE_ROOF 1, no IfcWall; slabs SweptSolid, roofs own Body | **RED** 5 × IfcWall | ✅ |
| C1 re-open in a fresh page (Open ▸ local file): the same 5 by class + PredefinedType (`element_predefined_type`) | — | ✅ |
| C1 re-extracted volumes = B-rep volumes (≤1e-4 rel) | — | ✅ rel ≤ 4.7e-8 |
| C2 floor top z = 0; ceiling underside = 0 + 2.7; flat-roof underside = 0 + 3.0 (mesh ≤1e-6 m) | INCONCLUSIVE | ✅ dmax 4.8e-8 |
| C2 slab B-rep volume = area · t (≤1e-6 rel) | INCONCLUSIVE | ✅ rel ≤ 3.5e-15 |
| C3 hip 8 × 4, 30°, t 0.2: ridge = a − b, ridge z = base + tanθ·b/2 (mesh ≤1e-5), volume = a·b·t/cosθ (≤1e-6 rel) | INCONCLUSIVE | ✅ ridge 4.0000002, z 4.1547003, rel 1.3e-15 |
| C3 gable 6 × 4, 35°, o 0.3: ridge = a + 2o, z = base + tanθ·b/2, volume = (a+2o)(b+2o)·t/cosθ | INCONCLUSIVE | ✅ ridge 6.6000023, rel 1.3e-15 |
| C4 refusals from real gestures, 0 rows: roof-footprint-not-convex (L outline), roof-pitch-out-of-range (80°), roof-all-gable, zero-area, boundary-self-intersecting, boundary-open, no-thickness, no-offset, pick-walls-not-closed | INCONCLUSIVE | ✅ 9 / 9 |
| C5 one Ctrl+Z removes the roof (1 row, mesh gone); Ctrl+Y restores it, per-fid hash identical | INCONCLUSIVE | ✅ |
| C6 pick walls (one closed 6 × 4 chain, t 0.2): floor = inner face (a−t)(b−t), hip roof = outer face (a+t)(b+t) (≤1e-9); walls' rows + meshes unchanged | INCONCLUSIVE | ✅ |
a, b in C3 / C6 are the drawn rows' own sides (a click lands within ~1e-7 m of the grid point; the formulas follow the row, the typed θ / t / o / base
are asserted equal to the row's). Ridge numbers are off the drawn Float32 mesh (hence ≤1e-5 m); volumes off the B-rep (BRepGProp).
**IfcOpenShell 0.9.0** (`ifc_validate.py`, EXPRESS WHERE rules ON, `~/.venvs/dxf2bim-dev`) on the C1 file: IFC4, 0 statements; its own geometry
reads all 5 products with volumes = the B-rep to ≤1e-8 rel (ceiling 1.200000034 z 2.7–2.75, floor −0.2–0, hip ridge 4.1547005).
**Cost per gesture** (`§SLAB` / `§ROOF commit rows=1 ms=`, commitGesture → signed row → incremental fold, headless swiftshader, empty model, two
runs): floor 207–212 ms (the first commit of the page starts the occt worker), ceiling 17–20, flat roof 15–30, hip roof 33–34, gable 16–37;
pick-walls floor 8–12, pick-walls hip roof 29–36. Not measured on a resident building (the film's chain runs on an empty model).
**C5 parity (W-FOLD-INCR-PARITY, cold-cache oracle, kind 'slab'):** draw a floor / draw a hip roof / undo the roof / redo it / delete the floor /
undo that delete — every step 0 fids differ, incremental (worker=1, touched=1, rebuilt ≤ 1, fold 1–10 ms): Duplex 83/0, SampleCastle 83/0.
**Re-runs** (logs `~/.cache/author_feas/designer/slab/fleet/`):
| witness | this branch | note |
|---|---|---|
| W-FOLD-INCR-PARITY Duplex / SampleCastle | 83/0 · 83/0 | + the 6 slab/roof steps (was 71/0) |
| W-WALL-DRAW | 23/0 | the Wall tool on the shared module unchanged |
| W-DELETE-HOST | 8/0 | |
| W-RELOAD-FOLD | 6/0 | |
| W-LINK-ROWS | 13/0 | |
| W-E2E-INSERT-OPENING | 7/0 | |
| W-EXPORT-ROUNDTRIP (measurement) | PASS 18 GAP 49 INCONCLUSIVE 13 | every `§RT [...]` claim line identical to main `ca5edfe4` (timings stripped); export bytes Duplex 9,711,788, SampleHouse 3,605,425 = main |
| W-IFC-VALID | all §PASS (V0–V5, EXPRESS rules on) | |
| W-BOOT-WEIGHT | 17/0 | the designer group gains `roof_geom.js`: absent at open and after Duplex; Wall click + a wall + a Slab-tool floor fetch each of the 3 files once, one first-use line each |
| W-VERIFY-INCR (Terminal) | 17/0 | |
| W-COMMIT-TAIL (Duplex) | 25/0 | |
`gen_manifest --check` verdict=PASS; `npx eslint viewer modeller` 0 errors / 1 warning = main; help index: `pill/b-slab`, `pill/b-roof` in all 18 locales.
**§3 coordination:** `feat/designer-param` (#3970) already lists GEOM_SLAB `thickness / base.z / offset` and GEOM_ROOF `pitchDeg / overhang /
thickness / gable` in its whitelist and `_PARAM_LEAF`, and resolves the rows before `_resolveWall` and the IFC writer, so the effective values
reach the fold and the file once both are on main. **Open for the follow-up (whichever lands second):** its `check()` validates the edited
value with `WallGeom.validate` for walls only — add `RoofGeom.checkSlab` / `checkRoof` on the edited row (pitch range, all-gable, overhang)
and a W-CLASSED-OPS C7 (a typed `pitch=40` on the hip roof: 1 row, ridge z = base + tan40°·b/2, the export's IfcRoof follows).
**Open:** non-convex roofs (straight skeleton), arc segments in a slab boundary, types (§4), a storey / work level other than z = 0.

### §2c OFFSET OF SLABS AND ROOFS, NON-CONVEX ROOFS (spec 2026-12-22, BUILT 2026-12-25; MODELLER_MASTER sweep row 14)
**Issue:** `o=0.5` moves a wall but does nothing for a floor, ceiling or roof; an L or U outline is refused `roof-footprint-not-convex`, so the user must split it.
**A. Offset (`o=` with ONE drawn slab or roof selected).** Every edge of its outline moves out by d (d < 0: in), its corners are the crossings of the moved neighbours: the
construction `roof_geom.js roof()` uses for the overhang, taken out as one function `offsetRing(ring, d)`.
- Row: `GEOM_PARAM {parent, path: 'outline', value: d}`, d = the total distance from the DRAWN outline (latest row wins, as every §3 path), so `o=0.5` typed twice is `value-unchanged`.
  The drawn boundary row is never rewritten. One Ctrl+Z. Touch set: the element.
- Read by `slab()` / `roof()` from the effective parameters, so the fold, the schedule's area and the IFC writer agree. A roof's `overhang` is added after it.
- Refusals: `outline-collapses` (an edge turns round or the ring crosses itself), `opening-outside` (a hole would leave the slab), `value-out-of-range`, `value-unchanged`.
**B. Non-convex pitched roof.** The top surface is the roof of a straight skeleton: each slope edge's plane rises at the one pitch, edges move in at one speed, a gable edge stands still.
For a convex outline that is today's `min` formula, and its faces must come out identical.
- One pure function `skeleton(ring, still) → [{edge, poly}]` (edge and split events, vertices from one pool) replaces the half-plane clipping: one owner, not a second path.
- First step: gables only on edges whose two corners are convex; a gable beside a reflex corner is refused `roof-gable-at-reflex`. Holes in the outline: refused.
**Witness W-ROOF-SKELETON (node):** C1 100 random convex outlines: faces = today's (≤ 1e-9) · C2 L, U, T and a random 12-corner rectilinear outline: the regions tile the outline (Σ areas,
no overlap), every region's plane contains its edge, neighbours agree on their common line, no local minimum inside (a roof drains) · C3 volume = area · D · C4 the solid sews closed (occt) and the
IFC file reads back at that volume · C5 the refusals. **W-OUTLINE-OFFSET:** areas by the formula A + P·d + d²·Σ tan(turn / 2); undo, reopen, export; the refusals.
**RED:** main: `o=` answers `not-a-straight-wall`; an L outline `roof-footprint-not-convex`. **Out of scope:** two pitches in one roof, dormers, an offset of one edge alone.
**RESULT 2026-12-25: BUILT.** `modeller/tests/witness_roof_skeleton.js` holds both witnesses (PART=skeleton | offset, 27 s): `pass=28 fail=0 inconclusive=0 verdict=PASS`; red on main `fail=24`. Convex roofs
equal main's in 1,000 of 1,000; L, U, T, plus and 1,200 random outlines (400 of them with gables) are whole, at the pitch and drain; the solids sew closed and the IFC file reads back at area x D.
As built, beyond the text above: a corner on a straight line is refused `roof-corner-on-line`; an overhang that closes a notch is refused `outline-collapses`; a gable click beside an inward corner is
refused at the click and the drawing goes on; `offset=2.8` on a ceiling now reaches its height (the wall's `o=` handler used to catch it and refuse); the Outliner shows the area as edited.

### §2d COLUMNS AND BEAMS BY SECTION (spec 2026-12-25, before any code; MODELLER_MASTER row 28, SPEC_PALETTE_LIBRARY P5)
**Issue:** a frame cannot be drawn: there is no column or beam tool, and the Palette does not list the sections a model holds.
**Measured 2026-12-25** (served geometry files, smallest box round each mesh's section): every column and beam has its real mesh (Hospital 349 columns, Garage 140 columns + 195 beams, Duplex 8 beams). The files write one TYPE per
piece (Hospital: 349 types for 349 columns), so a type list is useless; by family and size name there are 14, 9 + 10 and 2. The section is in the mesh: `475 x 475mm` = 0.475 x 0.475, `24 x 24` = 0.610 x 0.610, `HSS8X8X1/4` = 0.203
square, `W410X60` = 0.178 x 0.407. Pieces cut by a floor or a wall read smaller (`475 x 475mm`: 0.288 x 0.475 on 18 of 167), so one piece is not evidence of the size: the commonest section of a name is.
**A. The section entry (Palette).** Per family and size name: every piece's mesh is cut square to its length at mid-length; the outline(s) of the cut, holes included, is that piece's section. The entry takes the section most pieces of the
name share (1 mm); `n of N` is shown. Under half of the pieces: YELLOW (the user can type a section instead). No closed cut: greyed `section-not-closed`. Never read from the name's text.
**B. The tool.** Column: pick a section (or type `b x d` or a diameter), click a point; it stands on the active level and its top follows the level above, as a wall's; no level above: the typed height. Beam: two clicks, its top at the
level's height plus a typed offset. R turns a column 90 degrees. Snaps: the grid and wall ends, the ones the Wall tool has.
**C. Rows.** `GEOM_COLUMN {section, at, rot, height, base, top?}` and `GEOM_BEAM {section, line, base, offset}`, `section = {rings: [outer, ...holes], name}`; the type row as for a wall (§4). One owner of the shape: `section_geom.js` (the fold
extrudes its rings, the writer writes the same rings). `GEOM_PARAM` paths: height, rot, base.z. Export: IfcColumn / IfcBeam, an IfcArbitraryProfileDefWithVoids (or closed) extrusion, IfcColumnType / IfcBeamType.
**Refused:** `no-section`, `zero-length`, `no-height`, `section-self-intersecting`.
**Witness W-COLUMN-BEAM (node):** K1 the sections above, read off the meshes, against the sizes measured by an independent smallest box · K2 volume = section area x length, holes counted · K3 a level move changes the column's height ·
K4 two beams of one section: one type row · K5 undo, save, reopen · K6 the IFC file reads back at the same volumes and classes · K7 refusals; and one real-page run by clicks. **Red on main:** no such tool.
**K1 RESULT 2026-12-26: the section is readable; the maths is BUILT, nothing is wired yet.** `modeller/section_geom.js` (`sectionOf`, `pick`), W-SECTION-GEOM `pass=13 fail=0 verdict=PASS`: Garage `24 x 24` 0.6096 square on 120 of 120,
precast `15 x 28` 0.381 x 0.711 on 63 of 64 (the box round the whole piece had read 0.922 x 0.943: the mid-length cut is the right measure), the steel tubes with their hole, the I-beams to the millimetre. Hospital is YELLOW: walls cut its
columns, 31 of 167 of `475 x 475mm` and 5 of 56 of `500 x 500mm` are whole; they still win over every cut shape. Pieces refused: Hospital 155 of 349 (132 in separate parts, 23 open), Garage 31 of 335 (open, 30 of them the `8" x 8"w` beam: cause not looked at).
**COLUMN RESULT 2026-12-26: BUILT (A and the column; the beam is next).** `modeller/tests/witness_column.js` `pass=24 fail=0 verdict=PASS` (Hospital, Garage), `witness_column_page.js` 6 / 0 by clicks in the real page. As built: the Column button
beside Roof; a section from the Palette ("Column sections", one line per family and size, `31 of 167 agree` in yellow where walls cut most of them) or typed (`0.3x0.5`, `0.4`, `d0.4` = 64 sides); R turns the next one; its top = the chosen level,
else the typed height, else the next level above the chosen one. With NO level chosen the height must be typed: an opened model's first storey can stand 160 m above z 0. A round section is a 64-sided outline, not a true circle.
**D. THE BEAM (refined 2026-12-26, before its code).** Measured on the Garage's 195 and Duplex's 8 beams:
- **A beam's section keeps its own up.** The column's rule (short side = width) is wrong for a beam that lies flat: `24 x 12` is 0.610 wide and 0.305 deep, `8" x 15"w` 0.381 wide and 0.203 deep. So the cut stands upright: x = across the beam, y = up. The
  piece is first turned in plan to its own length (the smallest box round its plan outline), so a beam at any angle is cut square.
- **Why 30 of the 51 `8" x 8"w` pieces gave nothing:** each is two stubs, one at each end, with a gap at mid-length: the cut meets no material. When a cut meets nothing it is made again at 1/4, then 1/10 of the length. Only then; a cut that meets material is kept.
- **Row:** `GEOM_BEAM {section, line: [[x, y], [x, y]], base: {z}, offset}`: its TOP is at `base.z + offset` (the level's height plus a typed offset, empty = 0); it runs level from point to point. `section_geom.js` `beam(P)` owns the shape.
- **Tool:** two clicks, or one and a typed length and angle. A click on or beside a column takes the column's CENTRE (drawn or the opened model's), before a wall corner; else the snaps the other tools have. Nothing is joined: the beam ends on the point.
- **Paths:** `offset`, `base.z`. **Refused:** `no-section`, `zero-length` (under 10 mm).
- **The clipboard carries columns and beams** (it refused them): each is shifted as a wall is.
- **Witness W-COLUMN-BEAM, the beam half** (`witness_beam.js`, node): B1 entries of both classes, the flat beam's width and depth, the stubs read · B2 volume = section x length, top at the level + offset, at 0 / 90 / 30 degrees, hollow and I · B3 a level move carries it ·
  B4 one type row for two · B5 undo, redo, reopen, a copy · B6 the IFC file: IfcBeam, same volumes and same world boxes, IfcBeamType, also after a mirror · B7 refusals · B8 the column snap. Clicks: `witness_beam_page.js`.
**BEAM RESULT 2026-12-26: BUILT.** `witness_beam.js` `pass=54 fail=0 verdict=PASS` (Garage, Duplex; red on main: `pass=0`, no beam entries), `witness_beam_page.js` by clicks: a typed beam in an empty model; in the Garage a Palette section and a click beside each of
two of its columns = one beam, centre to centre, top at the storey, one Ctrl+Z. The Garage's 10 beam sections are all readable now, none yellow (`8" x 8"w` 50 of 51, it was 20 of 51 with 30 unread). The file: every beam an IfcBeam at the same place and volume, a mirrored one too.
**Found and fixed with it, on main for walls too:** an element whose level was moved after it was drawn was copied to the level's OLD height (a wall at 4.60 m, its copy at 4.00 m). `clipboard.js` now lifts the copy, its fillings and its cuts by the level edits that came after each.
**Not here:** a drawn slab or roof is still not copied; the beam's own turn about its length; a beam trimmed at a column's face (it ends at the centre, the two solids overlap).
**Order:** A, then the column, then the beam, one pull request each. **Out of scope:** sloped beams, connections, reinforcement, joining a beam's end to its column.

## §3 Change a dimension after placing — `GEOM_PARAM` · size S–M · order 2

**User-visible.** Select a drawn wall, slab or roof. The Properties panel shows each editable value with its SOURCE: row,
type, or override. Type `h=3.2` (or `t=0.25`, `pitch=30`) in a `#dim-param` input in the `#dim-row` (`modeller.html:184`),
press Enter, and the element regenerates. Its doors stay in their holes.

**Op design.**
- `GEOM_PARAM {parent: fid, path, value}`.
  - `parent` is the target, so `deleteFeature` (§7) and the clipboard carry it like any per-parent row.
  - `path` is one of a FIXED list per op type, the whitelist below.
  - The latest active row per (fid, path) wins.
- Whitelist per op type:
  | op type | paths |
  |---|---|
  | GEOM_WALL | `height`, `thickness`, `base.z`, `justify` |
  | GEOM_SLAB | `thickness`, `base.z`, `offset` |
  | GEOM_ROOF | `pitchDeg`, `overhang`, `thickness`, `gable` |
  | GEOM_EXTRUDE_POLY | `depth` (gives today's sketched solids a height edit for free) |
- **ONE owner of effective parameters:** `Bonsai.params.effective(fid)` = the creating row ⊕ its type (§4: type row ⊕
  `GEOM_TYPE_OVERRIDE` rows) ⊕ its active `GEOM_PARAM` rows, in that precedence (instance override > instance row > type).
  It is memoised per (op array, cursor), as `relations.index()` is.
- The host sends the worker the RESOLVED row (`parameters` = the effective params), so `applyFeature` stays pure. This is the
  mechanism `GEOM_ARRAY formula` already uses (`setPath` on a copy, `bonsai_kernel_worker.js:727-729`).
- **Cache key:** a leaf's key = `op_hash` + `':p' + digest(effective − row)` when they differ. This is the §CUT-MOVE-KEY
  pattern (`:471-476`), so an unchanged leaf keeps its cache hit and a changed one rebuilds alone.
- The IFC writer reads the same `effective(fid)`. The film's export therefore carries h = 3.2, not 3.
- **Touch set:** `GEOM_PARAM` touches `parent`, plus the fillings whose cuts are `through:'host'` on it, because their void
  extent changes. Add it to `_WORKER_OPS` and to `_touchHost`. Fallback, as §3.1 states, if a touch set cannot be read.
- **Not `GEOM_SCALE`:** scale stretches a mesh (§VISION-REVIEW C3: a crafted object is never stretched). A parameter changes
  what the solid IS. Inserted crafted components (`GEOM_INSERT`) take no `GEOM_PARAM` (refused, below). Their "type edit" is
  a mesh swap (§4).

**Undo:** one Enter = one row = one Ctrl+Z. Clipboard: add `GEOM_PARAM` to `PER_PARENT` (`clipboard.js:13`); without it a copy
of an edited wall is refused. Copying drawn leaves at all (the clipboard copies inserts only, `:26`) is NOT in this spec; it
is said in §6.

**Refusals** (`§PARAM-REFUSE reason=…`):
| reason | when |
|---|---|
| `path-not-editable` | not on the whitelist |
| `target-crafted` | a `GEOM_INSERT`: use the type swap |
| `value-out-of-range` | height / thickness ≤ 0; pitch outside the §2 range |
| `opening-above-top` | the new height is below the top of an active cut or filling in the wall |
| `thickness-fixed-cut` | a thickness change on a wall that has a cut WITHOUT `through:'host'` (a seeded or older box cut would stop going through). The user re-cuts, or the change is refused |
| `layered-thickness` | the wall's type has layers: thickness = Σ layers, so edit a layer on the TYPE (§4) |

**Witnesses — W-PARAM-EDIT** (`witness_param_edit.js`; issue: *"a placed wall's height cannot change: op rows are immutable
and GEOM_SCALE on a solid is a no-op"*):
- **P1:** wall h 3 → 3.2. Assert: 1 row; the mesh zmax − zmin = 3.2 (≤1e-6); its door's per-fid hash is unchanged; the hole
  ray still passes. RED on main: the typed `z1.0667` `GEOM_SCALE` on the same wall leaves zmax unchanged
  (`bonsai_kernel_worker.js:759`).
- **P2:** thickness 0.2 → 0.3 on a wall with a W5 door. The hole still goes through (ray at the new faces).
- **P3:** Ctrl+Z gives 3.0 per-fid identical to before; Ctrl+Y gives 3.2.
- **P4:** export carries 3.2: the `IfcExtrudedAreaSolid.Depth` read back = 3.2.
- **P5:** each refusal from a real gesture, 0 rows.
- **P6 parity:** a param step + undo in W-FOLD-INCR-PARITY, against a cold-cache replay. RED control `PARAM_KEY_RED=1` (the
  worker ignores the `:p` suffix) must FAIL (proves the oracle sees a stale cache key).
- Cost: `§PARAM commit ms=t touched=n`.

### §3 RESULT 2026-12-12 — GEOM_PARAM BUILT (height / thickness / base / justify of a drawn wall, depth of a sketched solid; doors stay in their holes) — bim-ootb PR #3970 (feat/designer-param)
**What was built** (bim-ootb `feat/designer-param`):
- `modeller/designer_param.js` (new, lazy, triple-export): the ONE owner of an element's parameters now — `Bonsai.params.effective(fid)` = the creating
  row ⊕ its active `GEOM_PARAM` rows (latest per path wins), memoised per op array / (op array, cursor). The whitelist is the spec's table (GEOM_SLAB /
  GEOM_ROOF paths listed for §2). `resolve(o, ops)` gives the fold's view of a row: an edited leaf → its effective parameters + `_pk` (the digest of
  what differs from its row); a `void.through:'host'` cut whose wall carries a GEOM_PARAM row → the wall's thin axis `k` at the cut (its axis + Σ
  GEOM_ROTATE before the cut, quantised to 90°, the planner's rule). `check()` holds the refusals, `commit()` writes ONE `GEOM_PARAM {parent, path, value}`
  through `oplog.commit` (one Ctrl+Z; a non-leaf row → the incremental fold). Loaded on first use: the first fold / export / query that meets a GEOM_PARAM
  row (`Bonsai.paramLib()`, a copy of `wallGeom()`, awaited by `_needLibs`), the first selection of a drawn wall / sketched solid, or Enter in `#dim-param`.
- Fold: `_kernelOps` drops GEOM_PARAM rows (folded INTO their leaf) and sends resolved rows; `_touchHost` GEOM_PARAM → its parent; `_WORKER_OPS` +GEOM_PARAM.
  Worker (`buildSolids`): `_pk` → a per-feature `':p'+_pk` suffix, merged into the §CUT-MOVE-KEY `sufOf` (the leaf's key and every later row writing that
  feature re-key: its cuts, moves, rotations, array clones); no `_pk` anywhere → keys byte-identical to before. `§PARAM-THROUGH`: a through-host cut with
  `k` takes its thin-axis extent from the parent solid AT the cut (then the shipped §CUT-THROUGH push, 1 cm past both faces). `pKeyDrop` = the RED control.
  **Touch set, stated:** the parent only. The spec text adds "the fillings whose cuts are through:'host'"; a filling's mesh does not depend on the void
  (the hole is part of the WALL's solid), so re-deriving it changes nothing — W-PARAM-EDIT asserts the door's per-fid hash unchanged after P1/P2 and the
  cold-replay parity holds on every step.
- IFC (`bonsai_ifc.js`): a log with GEOM_PARAM rows is written from `resolveAll` (effective parameters; GEOM_PARAM is not a product); a through-host
  opening is the void the worker's own fold subtracted (`queryFeatures` xf → `cutAt[id].void`, before the 1 cm push), so the IfcOpeningElement spans
  the new thickness.
- UI: `#dim-param` in `#dim-row` (shown for ONE selected element; `h=3.2`, `t=0.25`, `z=…`, `j=left|centre|right`, or the path; a sketched solid's `h` = its
  depth). The Properties panel (`props_panel.js`, the existing panel) gains a "Dimensions" group: each editable value with its source (`row` /
  `override #id`). History: GEOM_PARAM is significant ("Edit #fid path = value", the element's thread). Copy-into-wall reads a drawn wall's EFFECTIVE
  footprint. Outliner wall label shows the effective thickness. `clipboard.js` PER_PARENT +GEOM_PARAM. `modeller_history.js` label/thread.
- Help index: rebuilt, unchanged (the index lists pills; `#dim-param` is an input, like the other `#dim-*` fields).

**Refusals** (`§PARAM-REFUSE reason=… (nothing committed)`): the spec's `path-not-editable`, `target-crafted`, `value-out-of-range` (+ `WallGeom.validate` on
the new row, e.g. an arc wall's thickness vs radius), `opening-above-top` (new top = the mesh's zmin + h vs each cut's void top moved by the worker's
own xf since the cut, and each filling's mesh top), `thickness-fixed-cut` (thickness OR justify, any cut without through:'host'), `layered-thickness`
(in `check()`, unreachable until §4 types). **Added, each named:** `base-z-with-openings` (a base change would leave the holes and doors behind: use
Move, which carries them), `filling-outside-host` (thickness / justify: a filling may not stick out of its wall further than it did — its protrusion
past the new band along the thin axis vs the old band; a thinner wall than its door is refused), `value-unchanged`, `no-target`, `malformed`.

**Witness W-PARAM-EDIT** (`modeller/tests/witness_param_edit.js`, Duplex, real Wall tool + real Copy into wall + real clicks and keys; logs
`~/.cache/author_feas/designer/param/`): **main `4ed2b450`: 3 PASS / 6 FAIL** (P1–DEL INCONCLUSIVE: no `#dim-param`; P1-RED control passes on both)
→ **this branch: 37 PASS / 0 FAIL** (`pe_run3.log`; again 37 / 0 after merging main #3969 COMMIT-TAIL, `fleet/param_edit.log`).
| claim | main `4ed2b450` | this branch |
|---|---|---|
| P1-RED the existing GEOM_SCALE z×1.0667 on a drawn wall leaves it 3 high | ✅ h 3 → 3 (and `#dim-scale` is not offered for a drawn wall) | ✅ same |
| P1 `h=3.2`: ONE GEOM_PARAM row; wall zmax−zmin = 3.2 (≤1e-6); door hash unchanged; hole ray open | INCONCLUSIVE (no field) | ✅ 3.200000048 (float32 mesh); 1 row; door `166:1857784081` both |
| P1 panel: Height `3 · row` → `3.2 · override #239` | INCONCLUSIVE | ✅ |
| P2 `t=0.3` on the wall WITH the door: 0.3 thick; ray through the hole at the new faces; door hash unchanged, protrusion 0 → 0 | INCONCLUSIVE | ✅ thin 0.29999924; `§PARAM-THROUGH cut=236 k=y extent=[-21.15,-20.85]` |
| P3 Ctrl+Z ×2, Ctrl+Y ×2: per-fid hash = after-P1 / base (h 3) / after-P1 / after-P2 | INCONCLUSIVE | ✅ |
| P4 file: IfcWall Depth 3.2, profile 0.3; opening spans 0.3 | INCONCLUSIVE | ✅ Depth=3.2, profile 0.3000000000, opening 0.3000000000 |
| P4 re-open in a FRESH page (Open ▸ local file): wall 3.2 high, 0.3 thick (≤1e-4) | INCONCLUSIVE | ✅ 3.20000005 / 0.30000001 |
| P5 refusals from real gestures, 0 rows: path-not-editable, target-crafted (the door, clicked through its hole), value-out-of-range ×2, opening-above-top, base-z-with-openings, filling-outside-host, value-unchanged, thickness-fixed-cut (wall B cut with the Cut tool) | INCONCLUSIVE | ✅ 9 / 9; layered-thickness printed INCONCLUSIVE, not counted (no type before §4) |
| PAR after every step (P1, P2, 4 × P3, delete, its undo): incremental = COLD full replay per fid, and incremental on the worker path | INCONCLUSIVE | ✅ 8 × 0 of 197–199 fids differ, all `§FOLD-INCR … worker=1` |
| DEL Delete on the edited wall: wall + door + hole + its GEOM_PARAM rows, one step (`§DELETE-HOST … rows=6`); Ctrl+Z restores 3.2 / 0.3, door in its hole | INCONCLUSIVE | ✅ |
**RED control `PARAM_KEY_RED=1`** (the worker ignores the `:p` suffix): W-PARAM-EDIT **27 / 10** — P1 reads h = 3 (the stale cached solid) and every
PAR from P1 on FAILS (1 of 199 fids, the wall). The cold-replay oracle sees a wrong cache key.
**P6 — W-FOLD-INCR-PARITY** (+6 kind-`param` steps after W7: height 3 → 3.2 on the drawn wall with its door, undo, redo, thickness 0.3, delete-host of the
edited wall, its undo): Duplex **83 / 0** (steps 25–30 each 0 of 198–200 fids differ, incremental, worker=1, rebuilt=2 = the wall leaf + its one cut);
**RED `PARAM_KEY_RED=1` Duplex 79 / 4: P25–P28 FAIL** (1 of 200 fids). SampleCastle **83 / 0** (steps 25–30 incremental, 0 of 3,292–3,294 fids differ). Both after merging main.
**Cost** (`§PARAM commit ms=`, check + commit + signed row + incremental fold, headless swiftshader, Duplex 196 elements): h=3.2 **96 ms**, t=0.3 **95 ms**
(other runs 75–95 ms; after merging main 86 / 88 ms); the fold itself 20–21 ms (`touched=1`, worker rebuilt=2). Undo / redo folds 14–193 ms.
**Re-runs** (logs `~/.cache/author_feas/designer/param/fleet/`):
| witness | this branch (after merging main `ca5edfe4`) | note |
|---|---|---|
| W-PARAM-EDIT | 37 / 0 | main 3 / 6 (no field) |
| W-FOLD-INCR-PARITY Duplex / SampleCastle | 83 / 0 · 83 / 0 | + the 6 P6 param steps; RED `PARAM_KEY_RED=1` Duplex 79 / 4 |
| W-WALL-DRAW | 23 / 0 | |
| W-DELETE-HOST | 8 / 0 | |
| W-RELOAD-FOLD | 6 / 0 | |
| W-LINK-ROWS | 13 / 0 | |
| W-E2E-INSERT-OPENING | 7 / 0 | |
| W-EXPORT-ROUNDTRIP (measurement) | PASS 18 GAP 49 INCONCLUSIVE 13 | identical to §1's run; export bytes Duplex 9,711,788, SampleHouse 3,605,425 (byte counts unchanged: no GEOM_PARAM row, nothing re-keyed) |
| W-IFC-VALID | all §PASS (V0–V5, EXPRESS rules on), 0 §FAIL | |
| W-BOOT-WEIGHT | 18 / 0 | the `designer` group gains `designer_param.js`: absent at open and after Duplex; fetched once by the first dimension edit (`before=[0,0,0] fetched=[1,1,1] paramEdits=2`) |
| W-VERIFY-INCR (Terminal) | 17 / 0 | |
`npx eslint viewer modeller`: 0 errors (1 warning, the same one as on main). `gen_manifest.js --check` verdict=PASS; sw `v388` (main and this
branch were both `v387` at the merge: re-bumped above both).
**Open:** `layered-thickness` waits for §4 types; a base.z change on a wall with openings is refused (Move carries them) rather than moving the holes with
it; GEOM_SLAB / GEOM_ROOF paths are in the whitelist for §2 (no such rows exist yet); the incremental folds in W-PARAM-EDIT show `outsideFold=1`: the
selection outline (a LineSegments child of the authored group, `modeller.html` `_selOutlines`, ~L1170) is cleared by each fold exactly as the full replay
clears it and repainted on `bonsai:refold` — the edit keeps the wall selected, so every step has one (the DEL undo, with nothing selected, has none).

## §4 Types: "edit the type, every instance follows" as ONE row — `GEOM_TYPE`, `GEOM_TYPE_OVERRIDE`, `GEOM_RETYPE` · size M · order 4

**User-visible (A5).** The palette (§5) lists types. Select an element: the panel names its type and the number of instances.
- **"Edit type…"** changes a type value: a wall type's layer thickness or default height, a slab's thickness, a roof's pitch
  default, and for a component type its mesh, chosen from another extracted type of the same class. Every instance without
  its own override follows at once.
- **"Change type"** on a selection moves those instances to another type.

**What a type is (two kinds, one row type).**
- `GEOM_TYPE {key, cls, kind, name, params, source}` is a DEFINITION row. It draws nothing: the fold skips it, as it skips
  link rows (`bonsai_kernel.js:390`). `key` = the row id. `cls` = the IFC type class (IfcWallType / IfcSlabType / IfcRoofType /
  IfcCoveringType / IfcDoorType / IfcWindowType).
- **Drawn-element types** (`kind:'drawn'`): `params = {thickness?, layers?:[{material, thickness}], height?, pitchDeg?, …}`.
  - When `layers` is present, thickness = Σ layers and cannot be set directly.
  - `height` is a DEFAULT: in IFC and in Revit a wall's height belongs to the instance, so the type only proposes it.
- **Component types** (`kind:'component'`): `params = {realGeomHash, bbox, openingBox?, ifc_class, psets?}`. Here the type IS
  the realGeomHash family. An instance is a `GEOM_INSERT` whose `typeRef` names the type. Its mesh comes from the type unless
  the instance row names its own `realGeomHash`, which is what the extracted seed rows do today.
- `source` = where the type came from: `{model, type_guid, type_name}` for an extracted type (§5), or `{typed:true}` when the
  user typed the values. A typed type is the user's own value, so it is not an invention.

**Instance ↔ type link.**
- The creating row carries `typeRef` (written once, immutable). `GEOM_RETYPE {parent: fid, typeRef}` changes it later; the
  latest active row wins.
- **Why not a `GEOM_LINK` kind:** links are RIDE relations (`relations.index()` feeds `rideClosure`, derived rides, delete-host).
  A type does not move its instances, and adding a non-ride kind would make every ride reader filter by kind. Types get their
  own index, `Bonsai.types.index()`: key → instances, fid → key. It is built from `typeRef` + `GEOM_RETYPE` rows and memoised
  per (op array, cursor).
- One source per question remains true: rides ask `relations`, types ask `types`.

**The edit row.**
- `GEOM_TYPE_OVERRIDE {parent: typeKey, path, value}` (`parent` = the type row, so deleting the type, refused below, would carry it).
- Paths are the same whitelist as §3 for drawn types, plus `layers[i].thickness`. Component types allow `realGeomHash` (the
  REPLACE verb at type level, §STRATEGY) and `name`.
- `Bonsai.params.effective` (§3) folds type + overrides, so one owner serves both.
- **Touch set = every instance of the type** (`types.index().instancesOf(key)`), each re-derived from its own rows. Drawn
  instances take the worker path; their keys change through the `:p` digest. Component instances take the host path through
  the same `foldInsert` with the new `realGeomHash`.
- Fallback as §3.1 when the index cannot be read.

**Memory.** Instances still hold their own vertex buffers today (§AUTHOR-FEASIBILITY (c): Terminal K=1000 copies = +844K
vertices, ≈ +0.15 GB estimated at 0.17 GB / M vertices).
- **Instancing is NOT required for the film.** Drawn walls are each a different solid (different length), so instancing
  cannot share them, and a film model holds tens of component instances, not thousands.
- A type swap re-folds K host-path inserts. The insert fold is measured at 0.1–0.25 s for ALL of Terminal's 35k, so K = 1,000
  is inside budget [E].
- Instancing / BatchedMesh for component instances is the perf lane's (`BROWSER_SCALE_GROWTH.md` §MODELLER-MEM;
  SPEC_INCREMENTAL_FOLD §4 option C), with this spec's types index as its natural key. The walked fixtures' InstancedMesh
  buckets (`modeller.html:1767`) are the in-house precedent.

**IFC export.**
- One `IfcWallType` / `IfcSlabType` / `IfcCoveringType` / `IfcRoofType` / `IfcDoorType` / `IfcWindowType` per USED type, with
  Name = `name`.
- An `IfcMaterialLayerSet` (+ `IfcMaterialLayerSetUsage` on each wall instance) when `layers` is present.
- One `IfcRelDefinesByType` per type over its instances. This is the same relation the array writer already makes
  (`bonsai_ifc.js:412-421`): one pattern, not a second.
- An extracted type keeps its source `type_guid` as GlobalId when that GUID is not already in the file (the §M3B-CARRY reserve
  rule, `bonsai_ifc.js:23-26`).

**Undo:** one "Edit type" Enter = one `GEOM_TYPE_OVERRIDE` row = one Ctrl+Z, whatever K. "Change type" on N selected = N
`GEOM_RETYPE` rows in ONE gesture.

**Refusals** (`§TYPE-REFUSE reason=…`):
| reason | when |
|---|---|
| `type-param-not-editable` | e.g. width / height of a crafted component type: its mesh is authored; swap the mesh instead |
| `retype-class-mismatch` | a wall → a door type |
| `swap-class-mismatch` | a component type's new realGeomHash is not an extracted mesh of the same IFC class |
| `swap-no-real-mesh` | LOD400 or refuse |
| `swap-opening-mismatch` | a door/window swap whose new opening box differs from the hole its instances' cuts carry. Refused, not silently re-cut. A re-cut-on-swap rule is a follow-up |
| `type-in-use` | deleting a type that has instances |
| plus every §3 refusal | on any affected instance; ONE refusing instance refuses the whole edit, named by fid |

**Witnesses — W-TYPE-EDIT** (`witness_type_edit.js`; issue: *"there is no type entity: editing K instances writes K rows
(1,000 at K=1,000), and nothing ties an instance to its type"*):
- **T1 rows:** a type with K drawn walls (K = 4 / 40). One layer-thickness edit writes exactly 1 row. Every instance's
  thickness = the new Σ layers (≤1e-6), from each mesh's thin extent along its own axis. Instances with their own `GEOM_PARAM`
  on that path keep their value (precedence). RED/baseline on main: the nearest existing gesture (K inserts + one K-row move
  gesture, §AUTHOR-FEASIBILITY (c)) writes K rows, recorded as the comparison.
- **T2 component swap:** K doors of type D. Swap D's mesh to type D′ (same opening box). Assert: 1 row; every instance's
  realGeomHash fold = D′ (vertex count + position hash = a fresh insert of D′ at that placement); no other fid changed.
- **T3 undo:** one Ctrl+Z restores all K, per fid identical.
- **T4 export:** the file has one IfcWallType with layer set, `IfcRelDefinesByType` relating exactly the K walls, and their
  `IfcMaterialLayerSetUsage`; re-extracted thicknesses match.
- **T5 parity:** type-edit + undo steps in W-FOLD-INCR-PARITY. RED control `TYPE_TOUCH_RED=1` (the touch set drops all
  instances but the first) must FAIL.
- **T6 cost:** `§TYPE-EDIT key=… instances=K touched=K ms=t`, for K = 4 / 40 / 400 on SampleCastle. This is a measurement:
  recorded, not asserted.

### §4 RESULT 2026-12-12 — drawn-element TYPES BUILT (GEOM_TYPE, GEOM_TYPE_OVERRIDE, GEOM_RETYPE; "edit the type once, every wall follows" = ONE row, one undo) — bim-ootb PR #3972 (feat/designer-type)
**What was built** (bim-ootb `feat/designer-type`):
- **One owner, extended, no second resolver.** `designer_param.js` (lazy, §3's file) now also holds the types' own index and resolves them:
  `Bonsai.params.effective(fid)` = type row ⊕ type overrides ⊕ instance row ⊕ instance GEOM_PARAM. **Stated precedence (lowest first): type row <
  GEOM_TYPE_OVERRIDE < instance row < instance GEOM_PARAM**, with ONE exception: a type with `layers` owns `thickness` (= Σ layers), so an instance's own
  thickness is not used while it is typed to a layered type (a GEOM_PARAM `t=` on it is refused `layered-thickness`). Inherited paths: GEOM_WALL thickness,
  height (a DEFAULT), layers (GEOM_SLAB / GEOM_ROOF listed for §2). The digest (`_pk`, the worker key's `:p` suffix) covers inherited + overridden values,
  so a type edit re-keys exactly its instances; the worker is unchanged (no new worker code).
- **`Bonsai.types`** (`index`, `instancesOf`, `typeOf`, `effective`, `list`): key → instances, fid → key, built from the creating row's `typeRef` + the
  latest `GEOM_RETYPE`; memoised per op array like `relations.index()`. Not a GEOM_LINK kind (spec: types move nothing).
- **Rows.** `GEOM_TYPE {key, cls, kind:'drawn', name, params:{thickness | layers:[{material, thickness}], height?}, source:{typed:true}}` (key = its row id,
  predicted before the write by the copy-into-wall planner's MAX(id)+1 rule and checked after it); `GEOM_TYPE_OVERRIDE {parent: key, path, value}` (paths
  thickness, height, `layers[i].thickness`, name); `GEOM_RETYPE {parent: fid, typeRef}`. Type rows never reach the worker (`_kernelOps` drops them, as link rows)
  and are not products. **Decided:** `base.z` and `justify` are instance placement — on a type they are refused `type-param-not-editable` (set them per element).
- **Touch sets** (`_touchHost` → `designer_param.js touchOf`): GEOM_TYPE / GEOM_TYPE_OVERRIDE → every instance of the key; GEOM_RETYPE → its parent; an undone
  type row reads the instances the remembered projection had. Row added to SPEC_INCREMENTAL_FOLD §3.1.
- **UI.** The Wall tool's `#dim-wall-type` list: no type (typed t / h, as before) · each wall type of the model · "+ new type…" (`#dim-wall-tname` +
  `#dim-wall-layers` "brick:0.1, insulation:0.05, block:0.1" or one t, + h = its default height). A new type is written LAST in the same gesture as its first
  walls (the first wall labels the history node; one Ctrl+Z removes both). A typed wall's row carries `typeRef` and no thickness (and no height when the
  type has one). `#dim-type` (shown when ONE typed element is selected): `layer1=0.15`, `t=`, `h=`, `name=` → ONE `GEOM_TYPE_OVERRIDE` (logged
  `§TYPE-EDIT key= n= follow= ms= checkMs=`). `#dim-retype` (shown when the selection is one kind and the model has types of it): N selected → N GEOM_RETYPE
  rows in ONE gesture (`§TYPE-RETYPE`). The Properties panel names the type ("Ext 250 · 5 elements"), its layers, and each value's source (`type Ext 250` /
  `type override #253` / `row` / `override #id`). History labels + threads; clipboard PER_PARENT +GEOM_RETYPE. Help index rebuilt: unchanged (the index lists
  pills; the new controls are dim-row fields, like #dim-param). Lazy: no new file — the Wall tool now loads `designer_param.js` with itself.
- **IFC** (`bonsai_ifc.js`, after the products): one `IfcWallType` per USED type (Name = its name, PredefinedType NOTDEFINED), ONE `IfcRelDefinesByType`
  over its instances (the array writer's pattern), and for a layered type an `IfcMaterialLayerSet` (+ `IfcMaterial` per material) associated to the type and an
  `IfcMaterialLayerSetUsage` (AXIS2, POSITIVE, offset = the band's first face from the axis, `wall_geom.js offsets`) associated to its walls, one usage per
  distinct offset. `§TYPE-IFC types= instances= layerSets= layers= usages= materials=`. Instances are written from their effective parameters (§3's path).
- **Refusals** (`§TYPE-REFUSE reason=… (nothing committed)`, ONE refusing instance refuses the whole edit, named `fid=`): `type-param-not-editable`,
  `layered-thickness` (t= on a layered type), `value-out-of-range`, `value-unchanged`, `no-target`, `retype-class-mismatch` (the API; the list only offers types of
  the selection's class), and every §3 refusal through the type, per instance (`opening-above-top`, `filling-outside-host`, `thickness-fixed-cut`, the arc
  wall's `WallGeom.validate`). The Wall tool adds `no-type-name`, `no-thickness` for a new type.

**Witness W-TYPE-EDIT** (`modeller/tests/witness_type_edit.js` + `ifc_types.py` (IfcOpenShell), Duplex, real Wall tool / type list / type field / Change type
list / Copy into wall / clicks and keys; logs `~/.cache/author_feas/designer/type/`): **main `67e1d74a`: 2 PASS / 12 FAIL** (BASE + no-error pass; T0…T6
INCONCLUSIVE: no type list) → **this branch: 60 PASS / 0 FAIL** (`fleet/type_edit.log`; also 60 / 0 in the first fleet).
| claim | main `67e1d74a` | this branch |
|---|---|---|
| BASE (the comparison) thickness of K = 4 walls changed one by one = K rows, K gestures | ✅ 4 rows / 4 gestures | ✅ same |
| T0 new layered type + rectangle = ONE gesture: 4 GEOM_WALL (typeRef, no t / h) + 1 GEOM_TYPE; each wall 0.25 (Σ layers) × 3 | INCONCLUSIVE (no type list) | ✅ |
| T0-UNDO new type + its first wall, one Ctrl+Z → no orphan type row | INCONCLUSIVE | ✅ active types 1→2→1 |
| T0b a further wall with the type: 1 row, no type row | INCONCLUSIVE | ✅ |
| LAYER `t=0.3` on a wall of the layered type → `layered-thickness`, 0 rows | INCONCLUSIVE | ✅ |
| T1 `layer1=0.15` → ONE GEOM_TYPE_OVERRIDE; all 5 instances 0.30 (each mesh's thin extent, ≤ 2 float32 ulps); door hash unchanged, hole ray open; panel `type override #row` | INCONCLUSIVE | ✅ 99 ms (`follow=5`, fold 28 ms, touched=5) |
| T1b `h=3.4` → ONE row; the 4 rectangle walls 3.4, wall E keeps its own 2.6 (instance GEOM_PARAM > type) | INCONCLUSIVE | ✅ |
| T3 Ctrl+Z ×2 / Ctrl+Y ×2: every instance per fid = before / after (one undo = all K) | INCONCLUSIVE | ✅ |
| RT Change type of C to Int 120 (list) → ONE GEOM_RETYPE; C 0.12 × 2.8; no other wall changed; Ctrl+Z / Ctrl+Y per fid | INCONCLUSIVE | ✅ |
| REF type-param-not-editable (j=left), layered-thickness (t=0.3), value-out-of-range (layer2=0), value-unchanged, opening-above-top (h=1.0, names fid A), filling-outside-host (layer1=0.001: the door sticks out 0.023 m, names fid A), retype-class-mismatch (the door; the list is not offered for it) | INCONCLUSIVE | ✅ each, 0 rows |
| T4 file: 2 IfcWallType, each IfcRelDefinesByType relating exactly its walls; Ext 250's layer set brick 0.15 / insulation 0.05 / block 0.1 + a usage at −0.15 on each of its walls — read by IfcOpenShell (`get_types`, `get_material`) | INCONCLUSIVE | ✅ |
| T4 IfcOpenShell (EXPRESS rules on): 0 statements on what §4 writes | INCONCLUSIVE | ✅ 0 (the file's 105 others are the opened Duplex's seeded products, PredefinedType `*` — W-PARAM-EDIT P4's export (§3, no types) has the same 105) |
| T4 a fresh page re-opens the file (Open ▸ local file): Ext walls 0.30 × 3.4, E 0.30 × 2.6, Int 0.12 × 2.8 (≤1e-4) | INCONCLUSIVE | ✅ |
| PAR after every committing step: incremental = COLD full replay per fid, incremental on the worker path | INCONCLUSIVE | ✅ every step 0 differ, worker=1 |
| T6 one type edit at N = 10 / 100 / 1000: 1 row, all N instances move | INCONCLUSIVE | ✅ 10/10, 100/100, 1000/1000 |
**T6 cost** (`§TYPE-EDIT … ms=` = check of every instance + the signed row + the incremental fold, headless swiftshader, Duplex + the walls of the run;
N = 10 drawn with the real tool, N = 100 / 1000 committed as the tool's own rows in one gesture, stated): **N=10: 43–50 ms (fold 28–35) · N=100: 132–139 ms
(fold 101–115) · N=1000: 1,079–1,105 ms (fold 980–1,015; the per-instance §3 check 36–55 ms)**. The fold at N=1000 is the occt worker rebuilding 1,000
B-rep solids (each instance is a different solid: `regen[rebuilt=1000]`); the check is not the cost. A measurement (spec: recorded, not asserted).
**T5 — W-FOLD-INCR-PARITY** (+7 kind-`type` steps: draw 3 walls of a new layered type + a 2nd type in one gesture, edit a layer, its undo / redo, edit the
default height, retype one wall, its undo): Duplex **97 / 0** (every type step 0 of 203 fids differ, worker=1, touched = the instances); SampleCastle **97 / 0** (type steps incremental, 0 of the scene's fids differ).
RED controls (Duplex): **TYPE_KEY_RED=1** (the type's part left out of the worker key digest) **91 / 6** — P32–P37 FAIL (3 / 1 of 203 fids: stale cached
solids); **TYPE_TOUCH_RED=all** (the type edit touches nothing) **89 / 8** — P32–P35 FAIL + I32–I35 INCONCLUSIVE (touched=0). **TYPE_TOUCH_RED=first** (the spec's
"all instances but the first dropped") **97 / 0 — the witness is BLIND to it, measured, and why:** one touched drawn wall is enough to run the worker fold,
and the worker re-keys EVERY leaf from its own digest, so the dropped instances are rebuilt anyway. For drawn types the load-bearing parts are the digest
(TYPE_KEY_RED) and a non-empty touch set (TYPE_TOUCH_RED=all); a per-instance touch set becomes load-bearing for host-path COMPONENT instances (not built).
**Re-runs** (logs `~/.cache/author_feas/designer/type/fleet/`):
| witness | this branch (main `67e1d74a`) | note |
|---|---|---|
| W-TYPE-EDIT | 60 / 0 (twice) | main 2 / 12 (T0…T6 INCONCLUSIVE: no type list) |
| W-PARAM-EDIT | 38 / 0 | +1: `layered-thickness` now JUDGES (a wall drawn with a new layered type, `t=0.3` → refused, 0 rows); was printed INCONCLUSIVE |
| W-FOLD-INCR-PARITY Duplex / SampleCastle | 97 / 0 · 97 / 0 | + the 7 T5 type steps; RED TYPE_KEY_RED 91 / 6, TYPE_TOUCH_RED=all 89 / 8, =first 97 / 0 (blind, above) |
| W-WALL-DRAW | 23 / 0 | |
| W-DELETE-HOST | 8 / 0 | |
| W-RELOAD-FOLD | 6 / 0 | |
| W-LINK-ROWS | 13 / 0 | |
| W-E2E-INSERT-OPENING | 7 / 0 | |
| W-EXPORT-ROUNDTRIP (measurement) | PASS 18 GAP 49 INCONCLUSIVE 13 | identical to §1 / §3; export bytes Duplex 9,711,788, SampleHouse 3,605,425 (unchanged: no type rows, nothing re-keyed) |
| W-IFC-VALID | all §PASS (V0–V5, EXPRESS rules on), 0 §FAIL | |
| W-BOOT-WEIGHT | 18 / 0 | the designer group unchanged: designer_param.js now arrives with the Wall click (still fetched once, `before=[0,0,0] after=[1,1,1]`) |
| W-VERIFY-INCR (Terminal) | 17 / 0 | |
| W-COMMIT-TAIL (Duplex) | 25 / 0 | |
`npx eslint viewer modeller`: 0 errors (1 warning, the same one as on main). `gen_manifest.js --check` verdict=PASS; sw `v389`.
**Open (not built, said):** component types (`kind:'component'`: GEOM_INSERT `typeRef`, the type-level mesh swap — spec T2, `swap-class-mismatch`,
`swap-no-real-mesh`, `swap-opening-mismatch`); `type-in-use` (no gesture deletes a type today); a type's GlobalId from an extracted type (§5); slab / roof
types — the owner already lists their classes and inherited paths, their tools' type list arrives with §2's UI (PR #3971, not merged at this writing);
instancing (not needed: drawn instances are different solids).

### §2/§4 SEAM — Pick walls on TYPED walls (defect found 2026-12-12 after #3971 + #3972 merged; spec before the fix)
**Issue (measured on main 16a8e20e, the guide shots run, real UI):** draw a closed rectangle with a NEW layered type, then Slab ▸ Floor ▸ Pick walls
→ `§SLAB-REFUSE reason=zero-area … encloses NaN m²`; the Roof tool's Pick walls the same. Cause: `designer_wall.js` `pickAt` hands
`roof_geom.js` `wallChainRing` each wall's RAW row (`o.parameters`). A typed wall's row states no thickness (§4: the type gives it), so
`WallGeom.footprint` gets `thickness: undefined`. Neither witness saw it: W-CLASSED-OPS C6 draws untyped walls, W-TYPE-EDIT never picks.
**Rule:** Pick walls reads each wall's EFFECTIVE parameters from the one owner (`designer_param.js` `resolve`, the same call the fold makes in
`bonsai_kernel.js` `_kernelOps`), loading it first when the log holds param/type rows (`Bonsai._needLibs`). No second reading of a wall's
thickness anywhere.
**Witness — W-CLASSED-OPS C7:** one Wall gesture = a closed rectangle a × b drawn with a new type (layers 0.1, 0.05, 0.1 → t 0.25), then an
Edit type `layer1=0.15` (t 0.30), then Pick walls: floor area = (a − 0.30)(b − 0.30), hip roof footprint = (a + 0.30)(b + 0.30) (≤1e-9),
1 row each. RED on main: both refused (NaN). Proves the EFFECTIVE value is read (type ⊕ its override), not only the type row.
**RESULT 2026-12-12 (branch fix/pick-walls-typed):** RED on main 16a8e20e: C7 refused both (`zero-area … NaN m²`), 18/2 (the 2nd red was the
arm's own leak — the Wall tool kept the new type selected, hiding `t` for the next arm; the arm now resets the picker). Fixed: `pickAt` resolves
each wall through `DesignerParam.resolve` after `Bonsai._needLibs`. W-CLASSED-OPS **21/0** (C7: floor (a−0.30)(b−0.30), roof (a+0.30)(b+0.30));
W-TYPE-EDIT 60/0 unchanged. Modeller cache v391.

## §5 Palette filled from the user's own models · size M · order 5 (its extractor half runs in parallel from the start)

> **Continued in `prompts/SPEC_PALETTE_LIBRARY.md` (2026-12-13):** the shipped library, imports from free libraries, fitness badges, more part kinds.

**User-visible.** Open any IFC (the real Open path; residents too) → **"Add this model's types to my palette"**. The palette
(a lazy panel) lists, by class: wall types (name, total thickness, layers), slab / roof / covering types, and door / window
types (name, size, real mesh, instance count in the source).
- Pick a wall / slab / roof type, then draw with it (§1, §2).
- Pick a door / window type, then click a wall: insert-with-opening (#3929) with the type as the source.
- The palette persists across models, offline.

**Where the extracted type data lives today (read 2026-12-12) and what is missing:**
| needed | today | missing |
|---|---|---|
| type name per occurrence | browser extractor `element_type (guid, type_name, source)`, **IfcDoor / IfcWindow only** (`ifc_extract_core.js:841-861`); Revit's `Family:Type:Id` in `elements_meta.element_name` (Duplex) | walls, slabs, roofs, coverings; the TYPE's own GlobalId and class |
| type properties | `element_pset_common` / `element_pset_native`, type rows merged under the occurrence with `source='type'` (`:981-995`) | nothing: read per type through a representative occurrence |
| layers + thickness | residents: `material_layers (layer_set_name, sequence, material_name, thickness_m)` + `rel_material_layer_set` in the ARC patches (`patches/*_ARC.db.sql`, read by `lod/lod_reader.js:19-34`) | **the browser extractor writes no layer table** (it reads layer sets for colour only, `:91-104`): a user's own IFC opened in the browser has no layers |
| real meshes | `element_instances.geometry_hash` → `component_geometries` (browser) / `base_geometries` (residents) | nothing |
| opening box for a door / window type | `rel_fills_host (opening_guid, host_guid, filling_guid, …)` + `element_world_bbox` of the opening (browser extractor `:1112-1113`) | nothing new: the type's `openingBox` = its first occurrence's opening box relative to the filling centre (extracted; occurrences whose boxes differ are counted and named in the palette entry) |
| a wall type's default height | IFC types state none | the default = the source walls' common height when all occurrences of that type share one (bbox z, ≤1e-3 m), labelled "from N walls"; otherwise no default, and the tool asks for a typed height (never a guessed number) |

**Extractor additions (additive tables; browser `ifc_extract_core.js` + residents via the patch + self-heal loader, per the
DB-CHANGES rule):**
1. `element_type_def (type_guid PK, type_class, occurrence_class, name, predefined_type, layer_set_name, source)` and
   `element_type.type_guid` (a new column; old DBs: NULL), for EVERY occurrence class with an `IfcRelDefinesByType`.
2. `material_layers` + `rel_material_layer_set` in the browser extractor, the same schema the residents' patches use, so
   `lod_reader` and the palette read ONE shape.
- Residents' `element_type_def` rows ship as `modeller/patches/<db>.sql`, generated by a script, applied by the existing
  `_applyPendingPatch` loader. No binary DB commits.

**Palette store and model rows.**
- The palette is IndexedDB store `palette`, keyed by a content hash of the type (class + name + layers / realGeomHash).
- An entry carries what a `GEOM_TYPE` row needs, plus the mesh bytes for component types (the `realGeometryEntry` shape,
  `bonsai_library.js`, §6.2 item 4), so it works with the source model closed and offline.
- The FIRST use of an entry in a model writes one `GEOM_TYPE` row (`source.model`, `type_guid`) and registers the mesh. The
  model's log is then self-contained: a Native .db export carries the mesh as `geom_assets` (§6.2 item 4 of
  SPEC_INCREMENTAL_FOLD, already built).

**Door from a type (one planner, not two).** `planInsertWithOpening` takes a SOURCE record
`{params, fillingBox, openingBox, cls}` instead of reading a source fid itself. Its existing caller builds that record from a
scene instance and its tied cut (today's checks: `source-no-opening`, `source-no-real-mesh`, …). The palette builds it from
the type entry. Every target rule (`target-not-wall`, `off-wall`, `overlaps-opening`, …) stays in the one function. The gesture
writes `GEOM_TYPE` (first use) + `GEOM_INSERT {typeRef}` + `GEOM_CUT {through:'host'}` + `GEOM_LINK` in one gid.

**Lazy (BROWSER_BOOT_WEIGHT rule 4).** The palette panel, `WallGeom`, `RoofGeom` and the Wall / Floor / Roof tool UI are one lazy
module. It loads on the first click of the Wall / Floor / Ceiling / Roof / Palette button, through a copy of an existing loader
(`dxf_import_ui.js`), stays in `sw.js` `PRECACHE_ASSETS` with `CACHE_VERSION` bumped, and logs `§DESIGNER loaded on first use`.
- The worker's `applyFeature` branches for GEOM_WALL / SLAB / ROOF live in the worker, which already loads on first geometry use.
- W-BOOT-WEIGHT gains the module as "absent until first use", with its falsifier (a restored tag must fail).

**Refusals** (`§PALETTE-REFUSE reason=…`):
| reason | when |
|---|---|
| `no-types-in-model` | none of the 3 sources states a type: says so, adds nothing |
| `entry-no-real-mesh` | a door / window type whose mesh is not extracted |
| `entry-no-opening` | a door / window type with no `rel_fills_host` occurrence: it can be placed free, not into a wall |
| `layers-absent` | a wall type with no layer set and no single stated thickness: listed but greyed; drawing with it asks for a typed thickness |

**Witnesses — W-PALETTE** (`witness_palette.js`; issue: *"a user's own IFC gives us its elements but not its types, so nothing
can be drawn or placed BY TYPE"*):
- **Q1 extract:** the browser extractor on `IFC/Duplex_ARC.ifc` and `IFC/SampleHouse_ARC.ifc` (in the repo). Assert:
  `element_type_def` rows = the file's `IfcRelDefinesByType` relating types, counted by web-ifc in the witness;
  `material_layers` rows = the file's `IfcMaterialLayer` count. RED on main: 0 wall-type rows, no layer table.
- **Q2 entries:** after "Add types", the palette entry count per class equals the Q1 counts; each door / window entry has a
  registered mesh (vertex count > 0) and an opening box.
- **Q3 offline:** close the model, cut the network (W-DXF-AIRGAP pattern), open an empty model, draw a wall with a palette type:
  the wall's thickness = Σ layers of the source type (≤1e-6).
- **Q4 door from type:** place a palette door into a §1 wall. Assert: 4 rows in one gid (TYPE + INSERT + CUT + LINK); the hole goes
  through; the realGeomHash fold = the source mesh (position hash).
- **Q5 lazy:** the module is absent after page open and present after the first Wall click (W-BOOT-WEIGHT row).

### §5a REFINED 2026-12-13 — the extractor half, as built (read before 5b)
**One reader, three callers.** `IfcExtractCore.readTypes(ifcApi, modelID, WebIFC, scale, log)` (pure, in `ifc_extract_core.js`) reads, from the
file only: every `IfcRelDefinesByType` → one type per distinct RelatingType (`type_guid`, `type_class` = the schema's entity name, e.g.
`IfcWallType`, `IfcDoorStyle` in IFC2X3; `occurrence_class` = the class(es) of the objects it relates, sorted, comma-joined when mixed; `name`;
`predefined_type` as stated, else NULL); each related object → its type; and every `IfcMaterialLayerSet` → `material_layers` rows (sequence
from 0 in file order, `material_name`, `thickness_m` = LayerThickness × the file's length unit (NULL when the unit is unresolved, never
assumed), `is_ventilated`). A type's `layer_set_name` = the set its OWN `IfcRelAssociatesMaterial` names (layer set or layer-set usage →
ForLayerSet), else the ONE set every occurrence's usage names (`source` records which: `type` / `occurrences`), else NULL. A set with no
name is keyed `#<expressID>` (an identifier, logged), so it is never merged into a namesake. Callers: `extractToDb` (the browser open, the
Node tool, the Viewer export), and `modeller/tools/gen_type_patch.js` (residents).
**Tables (additive, written after every existing table; absent when the file states none, as `element_dxf2bim` / `ifc_grid_axis`):**
`element_type_def (type_guid TEXT PRIMARY KEY, type_class, occurrence_class, name, predefined_type, layer_set_name, source)` with
`source = 'ifc:IfcRelDefinesByType'`; `element_type` gains `type_guid` + `layer_set_name` and a row for EVERY occurrence that has a type or
names a layer set (doors / windows keep their type-name-else-ObjectType rule; another class gets a row when typed, `source='type'`, or when
only its own material association names a layer set, `source='layer_set'`, type_name NULL — **measured: Duplex_ARC.ifc (Revit IFC2X3)
states NO IfcWallType** (its 37 types are 6 window styles, 6 door styles, 25 furniture types); its walls are typed only by the layer set
their usage names ("Basic Wall:Exterior - …", 91 occurrences), so without this column the palette could not tell a wall type there); `material_layers` in the residents' patch
schema `(layer_set_name, sequence, material_name, thickness_m, is_ventilated, PK(layer_set_name, sequence))`. `§TYPE-DEF types= byClass=
typed= layerSets= layers= layerSetOf={type:n,occurrences:n,none:n} unnamedSets= dupSetNames=`.
**NOT written, decided (measured reason, not a preference):** `rel_material_layer_set` (the per-OCCURRENCE usage). Its presence ARMS
`arc_editable.js` `_layerGate` (§LAYER-GATE, the owner's NO-FALLBACK rule): every element it names with `layer_count > 1` and no
`component_geometry_layers` rows is REFUSED, never drawn. An opened user IFC has no per-layer meshes, so writing it would make every
layered wall of a user's file vanish on Open. The palette needs only the TYPE's layer set (above). `⛔ Should an opened IFC carry
rel_material_layer_set (and so arm §LAYER-GATE, refusing its layered walls until per-layer meshes are cut in the browser), or stay as
built (type layers only, occurrences drawn as today)?` — built the second way; `lod_reader.layerApi` therefore stays null on an opened
IFC, as today.
**Residents (DB-CHANGES rule):** `node modeller/tools/gen_type_patch.js <resident>` reads the resident's source IFC (the W-IFC-OPEN-ONE map)
through the same `readTypes` and writes ONE generated section `-- §PALETTE-TYPES BEGIN … END` into `modeller/patches/<db>.sql`
(regenerated in place; every statement idempotent: `CREATE TABLE IF NOT EXISTS`, `ALTER TABLE element_type ADD COLUMN type_guid / layer_set_name`
(the loader tolerates the duplicate), multi-row `INSERT OR IGNORE`, 200 rows a statement). `element_type` rows only for guids the resident holds. `material_layers` rows ride along;
the section is NOT written when the source states no type and no layer set (Terminal: `TerminalMerged.ifc` has 0 IfcRelDefinesByType, 0
IfcMaterialLayerSet — nothing to carry); `rel_material_layer_set` is not added (same gate: Duplex already ships its own, the others must not arm it). No binary DB moves.

### §5a RESULT 2026-12-13 — the extractor half BUILT (feat/palette-extract)
**Built:** `ifc_extract_core.js` `readTypes` + `fileLengthScale` (the unit rule moved verbatim out of `extractToDb`, one owner) → `element_type_def`,
`element_type.type_guid` / `layer_set_name`, `material_layers`; `mergeElements` carries the merged elements' types and sets;
`modeller/tools/gen_type_patch.js` → a generated `§PALETTE-TYPES` section in 7 resident patches (Terminal: none, its source states no type).
**W-PALETTE PART=extract** (`modeller/tests/witness_palette.js`, node, web-ifc counted IN the witness): **main `f20f2c23`: 2 PASS / 10 FAIL / 1
INCONCLUSIVE** (element_type_def / material_layers absent; Q1e PASS on main too: it carries no rel_material_layer_set) → **branch: 21 PASS / 0 FAIL /
1 INCONCLUSIVE** (Q1c Duplex: the file states no IfcWallType — nothing to judge, said).
| claim | Duplex_ARC.ifc | SampleHouse_ARC.ifc |
|---|---|---|
| Q1a element_type_def = distinct RelatingType, per entity | 37 = 37 (6 IfcWindowStyle, 6 IfcDoorStyle, 25 IfcFurnitureType) | 20 = 20 (2 IfcWallType, 4 Plate, 1 CurtainWall, 3 Door, 1 Window, 9 Furniture) |
| Q1b material_layers = IfcMaterialLayer | 41 = 41; all 41 = IfcOpenShell's rows (the resident's §LOD400-LAYERS-REAL), max Δt 0 | 19 = 19 |
| Q1c IfcWallType layer set + Σ (unit read in the witness) | INCONCLUSIVE (none stated) | 2/2 (one states a set: 0.095 m; one states none) |
| Q1d element_type.type_guid = the file's relation, no dangling | 99/99 | 34/34 |
| Q1d-LS untyped occurrences' layer set | 91/91 | 7/7 |
| Q1e no rel_material_layer_set (§LAYER-GATE disarmed) | absent | absent |
| Q1f resident + patch = the open's rows, twice-applied stable | 37 defs, 99 typed, 91 set, 41 layers | 20 / 34 / 7 / 19 |
**Q1g every resident patch** (applied as the loader does, twice; 0 failed statements; no stray element / type / layer set): Clinic 481 types / 2,556
occurrences / 23 layers (apply 55 ms) · Duplex 37 / 190 / 41 (16 ms) · Garage 203 / 635 / 42 (27 ms) · HHS 480 / 2,384 / 20 (94 ms) · Hospital
1,129 / 6,949 / 58 (371 ms, the patch grows 1.31 → 2.12 MB of SQL text; resident patches are fetched on open, not precached) · SampleCastle
187 / 3,056 / 34 · SampleHouse 20 / 39 / 19. In the page, the Duplex patch's rows reach the palette (§5b Q2a: 27 entries from the resident).
**Re-run set** (logs `~/.cache/…` not kept; scratch fleet, this branch): W-IFC-OPEN-ONE 30/0 (O1 same DB as the patched resident, O5 the raw Duplex
.ifc in the page) · W-FOLD-INCR-PARITY Duplex 109/0, SampleCastle 109/0 · W-LINK-RIDE 8/0 (BASELINE the old-shape log) · W-LINK-ROWS 13/0 ·
W-DELETE-HOST 8/0 · W-RELOAD-FOLD 6/0 · W-E2E-INSERT-OPENING 7/0 · W-CLIPBOARD 6/0 · W-BOOT-WEIGHT 20/0. `gen_manifest --check` PASS (cache v393),
`npx eslint` 0 errors on the changed files.

### §5b REFINED 2026-12-13 — the palette store, panel and door-from-type, as built (bim-ootb `feat/palette-store`)
**Entries (what "a type of your model" is, decided from the data — §5a measured that Revit IFC2X3 writes NO IfcWallType):**
- **Drawn types** (IfcWallType / IfcSlabType / IfcCoveringType / IfcRoofType): (a) every `element_type_def` row of those classes with ≥ 1
  occurrence in the model; (b) every NAMED layer set (`element_type.layer_set_name`) that the model's UNTYPED walls / slabs / coverings /
  roofs use, when all its users map to one class (Duplex: its 15 layer sets are named "Basic Wall:Exterior - …" — the authoring tool's type
  name). A set used by several classes, or unnamed (`#<id>`), is skipped and counted. Layers + Σ from `material_layers`. A wall type's
  default height = its walls' common z-extent (≤ 1e-3 m, `element_world_bbox`, else `element_transforms.bbox_z`), "from N walls"; else none.
  No layer rows → listed greyed `layers-absent` (drawing with it asks for a typed thickness).
- **Component types** (door / window, IFC2X3 styles included → IfcDoorType / IfcWindowType): the type's first occurrence in the SCENE that
  Copy into wall accepts (`bonsai_itemdrag.sourceRecord`, today's checks) → the planner's SOURCE record `{params, fillingBox, hostBox,
  openingBox, cls}` + the registered real mesh (`Library.realGeometryEntry`, copied: never a view of the geometry store). Greyed
  `entry-no-real-mesh` (no occurrence has one) or `entry-no-opening` (no occurrence has its own tied cut: e.g. an opening baked into its
  wall). `openingSame / openingOther` count the occurrences whose opening box differs (≤ 1e-3 m).
- Key = a content hash of `[class, name, layers | realGeomHash]` (so the same type added twice, or from two pages, is ONE entry).
**Store:** IndexedDB `bimootb-modeller-palette` / `palette` (keyPath `key`). Entries carry what a `GEOM_TYPE` row needs + the mesh, so a
door places with the source model closed and offline. `§PALETTE-ADD model= entries= new= byClass= greyed= skipped= meshVerts= store= ms=`.
**First use = one type row in the same gesture.** A wall drawn with a palette type writes `GEOM_TYPE {cls, kind:'drawn', name, params:{layers,
height?}, source:{model, type_guid?, type_class?, type_name, layer_set?, palette: key}}` LAST in its gesture (§4's rule); a palette door =
`GEOM_INSERT {typeRef} + GEOM_CUT {through host} + GEOM_LINK + GEOM_TYPE {kind:'component', params:{realGeomHash, ifc_class, bbox, opening}}`,
ONE gid. Later uses reference the model's row (`modelTypeOf(key)`: the active GEOM_TYPE whose `source.palette` is the key). The door's mesh
is registered from the entry when the page lacks it and always stored in the op-log's `geom_assets` (§L35), so the model's log is
self-contained. `§PALETTE-USE` (walls), `§PALETTE-DOOR commit gid= ids= rows= type=new#k|#k entry= from= target= … mesh=… (registered from
the palette | already registered) ms=`.
**One planner:** `planInsertWithOpening` takes `ctx.source` (a record) or builds it with `sourceRecord(ctx)` from a scene instance — every
target rule stays in the one function; the copy's provenance is `palette:<key>` / `palette-opening:<key>`.
**UI:** toolbar **Palette** (`#b-palette`) → panel `#palette-panel`: "Add this model's types" (`#pal-add`), entries by class. A wall entry →
the Wall tool with that type chosen; the Wall tool's type list (`#dim-wall-type`) also lists the palette's wall types not yet used in the
model (`pal:<key>`, "◆ … · palette"). A door / window entry → "click a wall" (Esc cancels). Slab / roof / covering entries are listed; drawing
WITH them is not built (the Slab / Roof tools have no type list yet — §4 Open), the panel says so.
**IFC:** the type writer (§4) also writes `IfcDoorType` / `IfcWindowType` (operation / partitioning NOTDEFINED) over their instances; an
EXTRACTED type keeps its source GlobalId when no element of the file already carries it (`§TYPE-IFC … doorWindowTypes= sourceGuids=`).
**Lazy:** `designer_palette.js` loads on the Palette click or with the Wall tool (its type list) — the designer group of W-BOOT-WEIGHT.
**Refusals added:** `no-model` (no opened building), `no-entry`, and every planner refusal of Copy into wall (`target-not-wall`, `off-wall`,
`overlaps-opening`, …) named as `§PALETTE-REFUSE reason=<kind>`.
**W-PALETTE PART=page** (`modeller/tests/witness_palette.js`): Q2 (entries per class = the DB's own count by SQL; Σ layers; door meshes =
the source's vertex count + an opening box), Q4 (Clear → a palette-typed rectangle: 4 walls + 1 type, Σ layers thick, source named; the
palette door: 4 rows one gid, hole open, mesh = the source's (verts, tris, area, sorted dims), in geom_assets; a 2nd door writes no type row;
export IfcWallType + IfcDoorType named), Q3 (offline, same profile, the cut checked: the wall type offered and drawn, the door placed with
its mesh registered from the store, the hole open, 0 failed app requests). Q5 = W-BOOT-WEIGHT designer group + `designer_palette.js`.

## §6 Film claim list — what the film may say, and what it must NOT

**The chain witness — W-DESIGNER-CHAIN** (`witness_designer_chain.js`). One real-user run, the film's own script, with no
step faked. Every claim below is one of its `§DP-*` lines. Numbers are filled at build time from the log; none are quoted
before they exist.
1. Open the user's IFC, then "Add types".
2. New empty model; draw 4 walls (closed chain) with a palette wall type.
3. Place a palette door into one wall.
4. Floor by "pick walls"; hip roof on the same chain.
5. Change one wall's height.
6. Edit the wall type's layer thickness.
7. Undo the type edit, then redo it.
8. Export IFC; re-open it in a fresh page; count classes and types.
9. Run steps 2–8 again with the network cut.

**Claims the film may say (each tied to its proof):**
| # | sentence | proved by |
|---|---|---|
| F1 | "Draw walls by line, by rectangle or by arc." | W-WALL-DRAW W1–W3 |
| F2 | "Put a door of a chosen type into a wall at the point you click; the hole is cut with it." | W-PALETTE Q4, W-WALL-DRAW W5 |
| F3 | "Floors, ceilings and roofs leave the file as what they are: IfcSlab, IfcCovering, IfcRoof." | W-CLASSED-OPS C1 |
| F4 | "A pitched roof from its outline and one pitch." | W-CLASSED-OPS C3 |
| F5 | "Change a wall's height after placing it; its doors stay in their holes." | W-PARAM-EDIT P1–P2 |
| F6 | "Edit the type once and every wall of that type follows: one change in the history, one undo." | W-TYPE-EDIT T1, T3 |
| F7 | "The types come from your own models: their layers, sizes and real door meshes." | W-PALETTE Q1–Q2 |
| F8 | "In a browser tab, offline." | W-DESIGNER-CHAIN step 9, W-PALETTE Q3 |
| F9 | "Each step lands in N ms." N = the chain's own `§DP-*` wall times on the named machine and building, stated with the building size. For Terminal-size models only after gate (a) is met (MODELLER_MASTER item 5) | W-DESIGNER-CHAIN, W-FOLD-INCR-COST |
| F10 | "Every change is a signed row in a replayable history." | A8 parity; W-BONSAI-SIGNED, W-GESTURE-UNDO |
| F11 | "The file it writes opens elsewhere as walls, slabs, roofs and types." Say "opens": the export re-opened by OUR extractor plus `ifctester` / IfcOpenShell at dev time, as W-IDS does. Never claim "editable as native walls in Revit" | W-DESIGNER-CHAIN step 8 |
| F12 | (Part III) "Type a new width or height on a door or window taken from your model: its frame keeps its size, its leaf and its hole follow." | W-DESIGNER-CHAIN PART=3 §FAM-FLEX / §FAM-WINDOW; W-FAMILY-FLEX F1–F3, page F0–F3 |
| F13 | (Part III) "An impossible size is refused, with the reason." | §FAM-REFUSE; W-FAMILY-FLEX F5 (7 refusals, 0 rows) |
| F14 | (Part III) "The rule is read off the part itself; the same door at your model's other size lands on that size exactly." Name it a rule read off the mesh, never "Revit families" | §FAM-SIBLING; W-FAMILY-FLEX F6 |
| F15 | (Part III) "Save a size as a type; edit the type and every door of it follows — one change, one undo." | §FAM-TYPE; W-FAMILY-TYPE T1–T6 |
| F16 | (Part III) "Not only doors: a piece of furniture from your model takes a new width by the same rule." Never "everything", never structure (not proved: the opened Duplex holds no structural part with its own mesh) | §FAM-OTHER (SPEC_PARAMETRIC_FAMILY §0.4) |
| F17 | (Part IV) "Make a railing longer: it gets more balusters at the same spacing — copies of its own baluster, never a stretched gap." Say a LEVEL railing of the opened model (Clinic's); never a stair railing (refused) | §P4-COUNT; W-FAMILY-COUNT C1–C4, C6–C8, page P1–P3 (SPEC_PARAMETRIC_FAMILY §1) |
| F18 | (Part IV) "Copy the railing: the copy grows by the same rule." | §P4-COPYRAIL; W-FAMILY-COUNT page P4 |
| F19 | (Part IV) "Cut the model with a plan or a section: what is beyond is not drawn, and a click never picks it." A view, never "a drawing sheet"; shown on Duplex (the chain's Clinic step is red, see §6c RESULT) | W-SECTION-CUT S1–S4 (§9a) |
| F20 | (Part IV) "Pick a closed chain of walls and get the room with its area; it leaves the file as an IfcSpace with that area." Only rooms from a closed DRAWN wall chain (or a typed outline) | §P4-ROOM, §P4-EXPORT; W-ROOM-AREA R1–R4 (§9b) |
| F21 | (Part IV) "Copy and paste drawn walls: they keep their type, and the doors in them come along with their holes." | §P4-WALLCOPY (type); W-WALL-COPY W1–W5 on Duplex (doors, holes, riding, one undo) (§9c) |
| F22 | (Part IV) "A schedule of the doors, windows and walls you can edit: a cell is the very same change as typing it on the element." | §P4-SCHEDULE; W-SCHEDULE-EDIT E1–E6 (§9d) |
| V1 | (Part V) "Draw on a level: the work plane is the level's height — your model's own storeys, or a level you type — and what you draw records its level." | W-LEVELS L1–L3, L9 (SPEC_LEVELS_JOINS §1) |
| V2 | (Part V) "Change a level's height once and everything on it follows, its doors and their holes too: one change in the history, one undo." Say it for the levels the user made; a storey of the opened model is refused (⛔ SPEC_LEVELS_JOINS §5 Q1) | W-LEVELS L5–L6 |
| V3 | (Part V) "A wall's top can be up to a level; it follows that level." | W-LEVELS L4–L5 |
| V4 | (Part V) "The file carries your levels as storeys, each element in its storey." | W-LEVELS L8 |
| V5 | (Part V) "Walls you draw against each other join: corners close, a wall drawn across another's end stops at its face, and they stay joined when you move one." | W-WALL-JOINS J1–J4 (SPEC_LEVELS_JOINS §2) |
| V6 | (Part V) "Trim or extend two walls to a corner with one key; offset a wall by a typed distance — its doors ride, its corners follow." | W-EDIT-TOOLS E1–E3 (SPEC_LEVELS_JOINS §3) |

**The film must NOT claim:**
- curtain walls, stairs, stair railings (a railing that grows along a stair is refused, SPEC_PARAMETRIC_FAMILY §1); railings only as F17–F18 say it (amended 2026-12-13, Part IV);
- families with constraints, or a family EDITOR; "parametric families" only as F12–F16 say it (sizes that stretch by a rule read off a real
  part, amended 2026-12-13 when SPEC_PARAMETRIC_FAMILY §0.1–§0.3 went green). Still NOT: parts whose piece count changes with size (more glazing
  bars, treads; balusters only as F17 says it: a level run at one pitch, amended 2026-12-13), depth / any third parameter, round or sloped parts (refused by the rule), a door whose
  opening is baked into a raw IFC wall, changing a door's design by retype (the REPLACE verb);
- ~~wall joins beyond one drawn chain, T-joins, or joins that survive moving a wall~~ (Part V, V5); still NOT: joins of rotated or arc walls, three-way
  corners, joins made by moving walls together (joins are made by drawing), Pick walls over walls joined from separate gestures;
- non-convex roofs;
- doors into curved walls;
- sheets / drawing sets as a Designer feature (D1 is out of scope);
- Revit / Rhino plug-ins or live two-way sync (A9);
- 100k+ element models, or any speed on a model larger than the one measured;
- AI generating components (A11: no AI inside);
- (Part V) that a level edit moves the OPENED model's own elements (it is refused for a model storey, ⛔ SPEC_LEVELS_JOINS §5 Q1), plan views per
  level, or that the top binding survives in the IFC file (IFC4 has no relation for it: the wall leaves at its height);
- copy / paste of drawn slabs, roofs or rooms (walls are copied since §9c, F21);
- a section box or several planes at once, cut faces filled (poché), or a section as a drawing (§9a is one plane, a view);
- rooms bounded by anything but one closed drawn wall chain or a typed outline (no rooms from the opened model's walls, no bounding columns), room names / numbers / finishes;
- a schedule of other classes, of quantities, or one that exports to a sheet (§9d lists doors, windows and drawn walls);
- "the same as Revit / Designer" for anything not in F1–F22 or the Part V rows V1–V6.
These are listed so the narration script (FILM_NARRATION.md PLAYBOOK) is checked against them line by line.

## §6a W-DESIGNER-CHAIN PART I — the film's Part I claims in one real-user run (owner 2026-12-12: "Ok", after the film was split in two)
**Issue:** *"every sentence of Part I must be tied to a witness that proves it, in ONE run the film itself follows"* — today each claim has its
own witness, on its own fixture; nothing shows the gestures work TOGETHER (the §2/§4 seam #3973 was exactly such a gap) or offline.
**What Part I may say (FILM_REVIT_LONG_MARCH §Parts):** F1, F3, F4, F5, F6, F8, F9, F10, F11 + "copy a door into a wall at the point you
click, its hole cut with it" + "delete a wall and its doors go with it, one undo". NOT F7 / F2-as-typed (Part II, palette). "A moved wall
carries its doors" and "snaps to the building's own walls" stay tied to W-LINK-RIDE and W-WALL-SNAP (their own buildings), not re-run here.
**The run — `modeller/tests/witness_designer_chain.js` (PART=1 is the default; the palette steps of §6 join as PART=2 later):**
Phase A, online, `BLDG` (default Duplex; Hospital for the film's numbers), real Open + toolbar + canvas clicks + typed fields:
- `§DP-WALLS` the Wall tool, a NEW type "Ext 250" (layers 0.1, 0.05, 0.1; h 3), a closed rectangle → 4 GEOM_WALL + 1 GEOM_TYPE, ONE gid. (F1, F6)
- `§DP-DOOR` a door of the model selected, Copy into wall, a click on the south wall → INSERT + CUT + LINK, one gid; a horizontal ray
  through the hole centre across the wall misses the wall mesh (the hole is open).
- `§DP-FLOOR` Slab ▸ Floor ▸ Pick walls → 1 GEOM_SLAB, area = (a − t)(b − t), t = 0.25 (the type's). (F3)
- `§DP-ROOF` Roof ▸ Pick walls (pitch 30, eaves 3) ▸ Enter → 1 GEOM_ROOF HIP_ROOF. (F4)
- `§DP-PARAM` the door's wall selected, `h=3.2` → 1 GEOM_PARAM; its mesh top = 3.2; the hole still open. (F5)
- `§DP-TYPE` a wall of the type selected, `layer1=0.15` → 1 GEOM_TYPE_OVERRIDE; every one of the 4 walls is 0.30 thick (mesh, plan); the
  hole still open. (F6)
- `§DP-UNDO` Ctrl+Z → the 4 walls 0.25; Ctrl+Y → 0.30; one row each way. (F6 "one undo")
- `§DP-DELETE` the door's wall selected, Delete → the wall and its door gone, the note names "1 door", ONE history entry; Ctrl+Z → both back.
- `§DP-SIGNED` the whole op-log verifies (`oplog.verify()` ok, length = rows). (F10)
- `§DP-EXPORT` IFC export: IfcWallType "Ext 250" with its 4 walls and layers [0.15, 0.05, 0.1] (IfcOpenShell, `ifc_types.py`, 0 schema
  statements on what we wrote); IfcSlab FLOOR "Floor <id>" and IfcRoof HIP_ROOF "Roof <id>" in the file. A FRESH page re-opens it (real
  Open ▸ local file): the drawn walls, floor and roof come back with their classes. (F3, F11)
Phase B, offline (the W-DXF-AIRGAP cut: one online visit installs the service worker; the browser restarts with the server gone and every
request behind a dead proxy; the cut itself is checked — the origin, an outside host and OCI all blocked), a NEW EMPTY model:
- `§DP-OFFLINE` walls (new type) + floor + hip roof + `h=3.2` + an Edit type + Ctrl+Z / Ctrl+Y + IFC export, each committing, with no failed
  request for an app file. (F8) No door here: an empty model has none to copy (said, not hidden).
- `§DP-COST step= ms=` each commit's own wall time, read from the app's commit lines, with the building and its element count. (F9 —
  recorded, never asserted; the film quotes these numbers only with that building named.)
A check that judged nothing prints INCONCLUSIVE (= not passed). RED: run on main 1e35d87d^ (before #3973), §DP-FLOOR on typed walls refuses
(the seam) — the chain catches what single-feature witnesses missed.
**RESULT 2026-12-13 (branch feat/designer-chain-part1; headless software GL, local):**
- **Duplex, phases A + B: 21/0.** A 12/0 (walls 4+type one gid · door INSERT+CUT+LINK, hole open · floor (a−0.25)(b−0.25) ≤1e-9 · hip roof ·
  h=3.2 top 3.2, hole open · layer1=0.15 → 4 × 0.30 · undo 0.25 / redo 0.30 · delete "1 door" + undo back · verify ok 244 rows · export: IfcWallType
  "Ext 250" 4 walls [0.15, 0.05, 0.1], IfcOpenShell 0 statements on ours, Floor/Roof classed · fresh-page re-open 4 IfcWall + IfcSlab + IfcRoof).
  B 9/0 offline: the cut checked (origin, outside host, OCI blocked); every step committed; IFC export 12 KB with IfcWallType / FLOOR / HIP_ROOF;
  0 failed app requests, 0 page errors.
- **RED:** phase A on main 16a8e20e (before #3973): floor and roof refused `NaN m²` — the seam the single-feature witnesses missed. 2/3.
- **Hospital (7,362 elements), phase A, EXPORT=0: 8 PASS + 1 INCONCLUSIVE** — its doors carry no authored opening (`source-no-opening`, door 55),
  so Copy into wall / delete-host are not judged there (proven on Duplex). Two findings for the film: **Hospital's IFC export is 752 MB**
  (11.75 M vertices as triangles — not an on-camera step), and **a zoom-to-selection fly on Hospital outlasts `__flyLive`**: a click during it
  cancels the fly and lands from mid-flight (the witness now waits for a still camera).
- **§DP-COST (ms, per commit, this rig):** Duplex walls 39 · floor 19 · roof 47 · h=3.2 85 · type edit 92. Hospital walls 380 · floor 55 ·
  roof 204 · h=3.2 112 · type edit 115. F9 quotes these only with the building and the rig named; the film's own numbers come from its
  recording machine (re-run there: `BLDG=Hospital PHASES=A EXPORT=0`).

### §6c PART IV — W-DESIGNER-CHAIN PART=4: the count rule and the four fruits in one run (spec 2026-12-13, before the run)
**Issue:** *"Part IV's sentences must be proven in ONE real-user run the film follows, not only feature by feature"* (the §2/§4 seam #3973 was a gap
no single-feature witness saw). **The run (`PART=4`, default `BLDG=Clinic`: the public resident that holds a level railing, SPEC_PARAMETRIC_FAMILY §1;
phase A only):** real Open, then on the opened building:
- `§P4-COUNT` the railing by rule (the first IfcRailing insert whose mesh holds a measured run and whose w + 0.5 the app accepts): `w=` + 0.5 typed →
  ONE row; the run holds ⌊(span + 0.5)/P⌋ + 1 balusters at the source pitch; Ctrl+Z byte-identical, Ctrl+Y back. (F17)
- `§P4-COPYRAIL` Ctrl+C / Ctrl+V the counted railing + a click beside it; `w=` ext + 0.24 on the COPY → its own count; the source untouched. (F18)
- `§P4-ROOM` a typed rectangle ("Ext 250", Σ 0.25) beside the building; Slab ▸ Room ▸ Pick walls → ONE IfcSpace row, area (a − 0.25)(b − 0.25). (F20)
- `§P4-SCHEDULE` the north wall's `h` cell = 3.3 → the same GEOM_PARAM parameters as typing `h=3.3` on it (typed first, Ctrl+Z, then the cell);
  its top = 3.3. (F22)
- `§P4-WALLCOPY` the 4 typed walls selected, Ctrl+C / Ctrl+V + a click → ONE gesture of 4 walls of the SAME type. (F21; doors and holes riding the
  copy are W-WALL-COPY's on Duplex — Clinic's doors are not claimed here)
- `§P4-SECTION` Section ▸ Plan: one plane (0, 0, −1); a click from above at the first point of a 9 × 9 plan grid with elements on both sides of the cut selects the first element at or below the
  cut, never the first hit above it; Off. (F19)
- `§P4-EXPORT` the room leaves as IfcSpace "Room <id>" with NetFloorArea = §P4-ROOM's area. (F20) · `§P4-SIGNED` the op-log verifies. (F10)
- `§DP-COST step=` count / room / schedule cell / wall copy (recorded, never asserted; quoted only with the building and the rig).
RED: on main before §1 the count step reads the run split at one widened gap (W-FAMILY-COUNT page P1), and there is no Room kind / Section /
Schedule — so the chain cannot pass there.

**§6c RESULT 2026-12-13 (bim-ootb `feat/p4-chain`; Clinic, phase A, headless software GL, local): 8 PASS / 1 FAIL.** §P4-COUNT railing #1922
13 → 17 balusters at 0.1200, one row, Ctrl+Z byte-identical, Ctrl+Y back · §P4-COPYRAIL the pasted copy at 1.864 holds 15, the source untouched ·
§P4-ROOM 44.562497 = (a − 0.25)(b − 0.25) to 1e-9, height 3 from the walls · §P4-SCHEDULE the h cell's row = the typed row `{parent, path:'height',
value:3.3}`, top 3.3 · §P4-WALLCOPY 4 walls of the same type, one gesture · §P4-EXPORT IfcSpace "Room 1960" NetFloorArea 44.562497 · §P4-SIGNED
verify ok (1,967 rows). **Red, not chased: §P4-SECTION** — the plan cut is set (one plane (0, 0, −1) at 1.0) and the chosen pixel's oracle ray meets
#157 above the cut and #48 at z 0.049 below it, but the page selected #1956 (a wall of the drawn rectangle beside the building); the camera was where
it was placed at the click (logged before / after). The same check is green on Duplex (W-SECTION-CUT S3, 7 / 0), so F19 cites W-SECTION-CUT only. Next:
log the page's own `pickAt` hit list at that pixel beside the oracle's. **Found by this run and fixed (#3991, #3993):** the schedule panel lay over
the toolbar's right rail (13 buttons, Schedule and Section among them); W-SCHEDULE-EDIT E7. §DP-COST (ms, this rig): count 37 · room 39 ·
schedule cell 99. Logs: `~/.cache/author_feas/designer/family/logs/chain4_final*.log`.

### §5b RESULT 2026-12-13 — the palette BUILT (feat/palette-store)
**W-PALETTE PART=page** (Duplex resident; real Open / Palette / Wall / panel / canvas clicks): **main `fa2b37dc`: 0 PASS / 1 FAIL / 1 INCONCLUSIVE**
(no Palette button; Q3 judged nothing) → **branch: 11 PASS / 0 FAIL**.
| claim | branch |
|---|---|
| Q2a entries per class = the DB's own count (SQL in the witness) | 8 wall types (Duplex's 8 named wall layer sets: Revit IFC2X3 writes no IfcWallType), 5 slab, 1 covering, 1 roof, 6 door, 6 window = the DB |
| Q2b every layered wall entry's Σ = its material_layers rows | 8 / 8 (e.g. Interior - Plumbing (152mm Stud) 0.184 m, 3 layers, default height 2.9 from 2 walls) |
| Q2c every placeable door / window entry: the source's vertex count + an opening box | 11 / 11; 1 window greyed `entry-no-opening` (none of its occurrences carries its own opening) |
| Q4a Clear → a palette-typed rectangle: 4 GEOM_WALL + 1 GEOM_TYPE one gid, each 0.184 m thick, the type names Duplex + the entry | ✅ (§WALL commit 82–93 ms) |
| Q4b the palette door into a drawn wall: INSERT {typeRef} + CUT + LINK + TYPE, one gid; the hole open | ✅ rot 90 |
| Q4c the placed door's mesh = the source's (166 verts, 68 tris, area 5.40047 vs 5.400462, dims 0.174 × 0.914 × 2.108), in geom_assets | ✅ |
| Q4d a 2nd door of that type: INSERT + CUT + LINK, no 2nd type row, same typeRef | ✅ |
| Q4e export: IfcWallType + IfcDoorType named as the palette types, 2 IfcRelDefinesByType, 2 IfcDoor | ✅ |
| Q3a–c OFFLINE (same profile, cut checked: origin / outside host / OCI blocked): the type offered and drawn 0.184 thick; the door placed with its mesh "registered from the palette"; 0 failed app requests, 0 page errors | ✅ ✅ ✅ |
**Defect found and fixed on the way (measured, not guessed):** the first panel position (`right:12px`) lay over the toolbar's right-edge pill column
(`layoutRail`: 18 pills up the right edge at 1280 × 860), so a click meant for the Wall tool's mode pill landed on a palette row (it picked
"Foundation - Concrete (417mm)" and turned the Wall tool on) and chain phase B threw "Node is not clickable" on `#b-wallmode`. The panel now sits
at `right:70px` (the Open / Export menus' rule); the same witness with REAL clicks: 11 / 0. A second fix in the same pass: arming a palette door
turns the Wall tool off (one mode at a time: its capture-phase pointerdown took the wall click).
**W-FOLD-INCR-PARITY** + 3 `palette` steps (a palette door type into the typed wall: TYPE + INSERT + CUT + LINK one gesture, its undo, its redo):
Duplex **115 / 0** (was 109), SampleCastle **115 / 0** — each step 0 fids differ from the cold replay, incremental on the worker path (touched=1).
**Cost** (`§DP-COST`, headless swiftshader): a palette door 23 ms on Duplex (196 elements), 37 ms offline in an empty model; a palette-typed wall
rectangle 107 ms / 238 ms (the first commit of an offline page starts the occt worker). `§PALETTE-ADD` on Duplex: 27 entries, 2,534 mesh vertices
stored, 169–175 ms.
**Re-run set (this branch, scratch fleet):** W-BOOT-WEIGHT **22 / 0** (the designer group + `designer_palette.js`: absent at open and after Duplex,
each of the 5 files fetched once on the Wall click, one "loaded on first use" line each) · W-FOLD-INCR-PARITY 115 / 0 · 115 / 0 · W-LINK-RIDE 8 / 0 ·
W-LINK-ROWS 13 / 0 · W-DELETE-HOST 8 / 0 · W-RELOAD-FOLD 6 / 0 · W-E2E-INSERT-OPENING 7 / 0 · W-CLIPBOARD 6 / 0 · W-INSERT-OPENING (node, the
planner refactor) 5 / 0 · W-WALL-DRAW 23 / 0 · W-TYPE-EDIT 60 / 0 · W-CLASSED-OPS 21 / 0. `gen_manifest --check` PASS (cache v396); `npx eslint viewer
modeller` 0 errors; help index rebuilt (`pill/b-palette`, 18 locales).
**Not built (said):** drawing a slab / roof / covering WITH a palette type (the Slab / Roof tools have no type list, §4 Open — the panel says so);
placing a door / window type FREE (not into a wall); a door from a raw-IFC-opened model whose openings are baked into its walls (`entry-no-opening`).

### §6a PART II — W-DESIGNER-CHAIN PART=2: the palette joins the chain (spec 2026-12-13, before the run)
**Issue:** *"Part II's sentences — F7 'the types come from your own models' and F2 'a door of a chosen type' — must be proven in the same ONE run
as the rest, on a model the palette was filled from, and offline"*. W-PALETTE proves each gesture alone; the chain proves them together.
**The run (`PART=2`, the same file as Part I, `designerSteps(…, pal)`):** Phase A, online, Duplex: `§DP-PALETTE` Palette ▸ Add types → the wall type
W (rule: a non-greyed layered wall type, one with a common height first, then most layers, then by name) and the door type D (the first placeable
door type by name) — chosen by rule, never by name; `§DP-NEW` Clear (a new empty model); then §6 steps 2–8: `§DP-WALLS` a rectangle WITH W
(4 GEOM_WALL + 1 GEOM_TYPE naming the source model, each wall Σ layers thick; F1, F7), `§DP-DOOR` D into the south wall (TYPE + INSERT + CUT +
LINK one gid, the hole open; F2), `§DP-FLOOR` (a − t)(b − t) with t = W's Σ, `§DP-ROOF`, `§DP-PARAM` h = 3.2, `§DP-TYPE` layer1 + 0.05 (all 4 walls
t + 0.05), `§DP-UNDO`, `§DP-DELETE` (the wall and its palette door, one undo), `§DP-SIGNED`, `§DP-EXPORT` (IfcWallType W with its 4 walls and
layers, IfcDoorType D with its 1 door — IfcOpenShell `ifc_types.py`, 0 statements on ours; a fresh page re-opens the file: walls, floor, roof,
the door and its IfcDoorType back). Phase B: the online visit opens Duplex and adds its types; OFFLINE (the W-DXF-AIRGAP cut, checked) the
palette is still there and the same steps run in an empty model, door included (F8). RED: main has no Palette button → §DP-PALETTE fails.
**RESULT 2026-12-13 (branch feat/palette-store; headless software GL, local): Duplex, phases A + B: 27 PASS / 0 FAIL** (A 15 / 0, B 12 / 0).
W = "Basic Wall:Interior - Plumbing (152mm Stud)" (3 layers, Σ 0.184 m, default height 2.9 m from 2 walls), D = "0762 x 2032mm" (IfcDoorStyle in the
source, 166-vertex mesh). A: Add types 27 entries · walls 4 + type one gid, 0.184 thick, source Duplex · palette door TYPE + INSERT + CUT + LINK, hole
open · floor (a − 0.184)(b − 0.184) ≤1e-9 · hip roof · h = 3.2 top 3.2, hole open · layer1 = 0.066 → 4 × 0.234 · undo 0.184 / redo 0.234 · delete
"wall + 1 door" + undo · verify ok · export: IfcWallType W with 4 walls, layers [0.066, 0.152, 0.016], IfcDoorType D over its 1 door with the
SOURCE type's GlobalId (IfcOpenShell, 0 statements on ours) · a fresh page re-opens it: 4 walls, floor, roof, 1 door of IfcDoorType D (our own
extractor's element_type_def). B offline: the palette still in IndexedDB; every step again, door included; IFC export with IfcDoorType; 0 failed
app requests, 0 page errors. **RED on main `fa2b37dc`: 0 / 1** (no `#b-palette`). §DP-COST (ms): Duplex walls 107 · palette door 23 · floor 12 ·
roof 29 · h=3.2 80 · type edit 74; offline empty model 238 · 37 · 15 · 40 · 78 · 71.
**F7 / F2 now provable as typed:** F7 = W-PALETTE Q1–Q2 + this run's §DP-PALETTE / WALLS / EXPORT; F2 = W-PALETTE Q4 + this run's §DP-DOOR.

### §6b PART II FILM DEFECTS (owner 2026-12-13: "Fix if they will show in Part II") — spec before the fixes
**D1 — the op-log has no database right after Clear** (found by W-PALETTE / W-DESIGNER-CHAIN PART=2, 2026-12-13). Part II's script opens a NEW
EMPTY model (Clear) after "Add types", on camera. Measured cause, read: `bonsai_oplog.js` `clear()` closes the DB and sets `this.db = null`; the
next DB comes only from `_ensureDb()` at the next commit. Every synchronous reader in between — `_allGeom()`, `_geomOps()` (through `_rowsGet()`
→ `_tc(db)` / `_rowsRead(db)`), `verify()` (`verifyChain(null)`), any `oplog.db.exec` — throws `Cannot read properties of null (reading 'exec')`.
**Rule (the one owner):** `clear()` leaves an EMPTY signed op-log behind, not none: the same fresh-DB step `_ensureDb()` runs (kernel_ops table,
edge signer, group counter 0) is factored into ONE function `_freshDb(SQL)`, called by both; `clear()` calls it when the SQL runtime is already
loaded (it always is once a model was opened or drawn; before that `db` was never set and nothing changes). Nothing is persisted by the empty DB
(clear() already removed both saved copies; the next commit saves as before). `§OPLOG clear → empty signed DB rows=0`.
**Witness W-OPLOG-CLEAR** (`modeller/tests/witness_oplog_clear.js`; issue: *"after Clear the history cannot be read: every reader throws until
the next commit"*): open Duplex (real Open), press Clear (real button), then in the page: `_allGeom()`, `_geomOps()`, `length`, `cursor`,
`otherRev()`, `verify()`, `Bonsai.outliner.refresh()`, the history sync, `Bonsai.relations.index()`, `Bonsai.types.index()` (after paramLib) —
each returns empty (0 rows / ok) without throwing; then one commit (a drawn wall) lands as row 1 with a valid chain, and Ctrl+Z / Ctrl+Y work.
RED on main: the readers throw. The two witnesses' `O.db ?` guards (witness_palette.js, witness_designer_chain.js) become dead and are REMOVED, so
those witnesses also prove the fix (decided).
**D1 RESULT 2026-12-13 (fix/oplog-clear-empty):** W-OPLOG-CLEAR **main `9d8f21c8`: 2 PASS / 2 FAIL** (C1: `_allGeom`, `_geomOps` throw `Cannot read
properties of null (reading 'exec')`, `verify` throws on `__kernelOpsTableCreated`; C2: the readers still throw after Ctrl+Z / Ctrl+Y) → **branch 4 / 0**
(10 readers answer empty, keys clean, the next wall lands as row 1 with a verifying chain). Built: `_freshDb(SQL, db)` (the one fresh-DB step) in
`bonsai_oplog.js`, called by `_ensureDb` and by `clear()` (`§OPLOG clear → empty signed DB rows=0`). The two witnesses' `O.db ?` guards are removed
and both pass without them: W-PALETTE PART=page 11 / 0, W-DESIGNER-CHAIN PART=2 27 / 0. Re-run set: W-FOLD-INCR-PARITY 115 / 0 · 115 / 0,
W-LINK-RIDE 8 / 0, W-LINK-ROWS 13 / 0, W-DELETE-HOST 8 / 0, W-RELOAD-FOLD 6 / 0, W-E2E-INSERT-OPENING 7 / 0, W-CLIPBOARD 6 / 0, W-BOOT-WEIGHT 22 / 0.

**D2 — part-drawn paints on Duplex (the film builder: 1,206 of 3,874 paints of take D, 31 %; re-opened IFC page 87 / 442, Hospital 3 / 663, the empty
offline model 0 / 832).** Cause found by measurement BEFORE any change (film rig: RTX 4060 Laptop, headless Chrome, ANGLE `gl-egl`; one scripted Duplex
session of ~1,100 paints: 3 s idle, cursor moves, the Wall tool + cursor moves, a committed wall; part-drawn = the film's `flash.py` rule on the CDP
screencast; three.js instrumented on every `render`):
| variant (one change each, same session) | part-drawn paints | triangles per scene render |
|---|---|---|
| main as shipped (`antialias: true`, shadow map every frame) | **314 / 1,103 (28 %)** | constant (23,332; 23,340 after the wall) — no dip |
| shadows off (`Bonsai.setShadows(false)`) | 14 / 1,098 | constant |
| shadow map rendered once (`shadowMap.autoUpdate = false`) | 13 / 1,107 | constant |
| camera near 0.05 → 0.5 | 275 / 1,099 | constant |
| `gl.finish()` after every render | 169 / 1,105 | constant |
| `antialias: false` | **0 / 1,109** | constant |
| `antialias: false` + MSAA in an explicit render target (the fix) | **0 / 1,100 · 0 / 1,106** | constant |
SwiftShader (the witnesses' GL): 144 renders, 0 triangle dips (the defect does not show there). Every flash paint is ONE ordinary render (one render
per screencast frame, 17 ms apart) in which three.js issued the same draws as its neighbours, yet most of the model (walls, roof) is missing while
the grid, the glass and a stair remain. **Cause: the multisampled DEFAULT framebuffer** (`new WebGLRenderer({antialias: true})`) on this GPU path
presents incomplete renders; the per-frame shadow-map pass (a framebuffer switch every frame, before the main pass) multiplies the rate (28 % vs ~1.3 %
without it); depth range, glFinish and material layout are not it. Not a scene-state defect: no pass clears or rebuilds the group, no visibility / LOD
/ reveal toggle runs (triangles constant every render). Duplex shows it most because its camera is close and its shadow casters fill the frame.
**Rule (one owner, the page's render loop):** no multisampled default framebuffer. The canvas renderer is created with `antialias: false`; the frame is
rendered into ONE explicit multisampled render target (WebGL2, `samples = min(4, maxSamples)`, HalfFloat, resolved by three with a blit), then drawn
to the canvas by one full-screen triangle whose shader un-premultiplies, applies the renderer's own tone mapping + output colour space chunks, and
lays it over the background colour in output space (where a direct render writes it). Anti-aliasing kept; the picture equals the direct render (mean
abs diff 0.53 / 255 on the measured frame, vs 1.40 for `antialias: false`). Fallback when no samples or no float colour buffer: a direct render
(logged `§PAINT mode=direct …`). One-off probes that render the scene themselves (`__arcPixelProbe`, BCF snapshot) keep rendering directly.
`§PAINT mode=msaa-target samples= gl=` once, `§PAINT target WxH samples=` on (re)size. Memory: the target replaces the default framebuffer's MSAA
buffers (1920 × 1080 × 4 samples, HalfFloat colour + depth ≈ 100 MB GPU vs ≈ 66 MB before) — stated.
**Witness W-PAINT-COHERENCE** (`modeller/tests/witness_paint_coherence.js`, GL=gpu by default, the film rig; GL=sw allowed): the session above + Ctrl+Z /
Ctrl+Y. W1 part-drawn paints = 0 (flash.py's rule recomputed in the witness), W2 every scene render draws the same triangles but at the commits, W3
anti-aliasing kept (`A.paint.ok`, samples > 0). Fewer than 300 paints = INCONCLUSIVE. RED on main ≈ 28 % (W1) and W3 FAIL (no target).
**D2 RESULT 2026-12-13 (fix/paint-coherence), film rig GPU:** W-PAINT-COHERENCE **main `bedb06d4`: 2 PASS / 2 FAIL — part-drawn 384 / 1,242 (30.9 %),
244 / 1,242 (19.6 %), 347 / 1,222 (28.4 %) in three runs** (idle, hover, Wall tool and commit phases alike — the film builder's 31 %), W3 FAIL (no
target) → **branch: 4 / 0, part-drawn 0 / 1,239 and 0 / 1,235** (`§PAINT mode=msaa-target samples=4`); W2 PASS on both (triangles constant, no
1-render dip: the cause is below the scene graph, as measured). A first GREEN run flagged 3 paints: the witness's own cursor crossing the roof before
Ctrl+Z (the hover tint, a real 3-paint change) — the cursor now leaves the canvas before the keys; the paints were kept and looked at once for that.
GL=sw (SwiftShader): the target works there too (W3 PASS); ~195 paints only, so W1 / W2 INCONCLUSIVE by the population rule (and SwiftShader never
showed the defect: 0 dips). Re-run set (SwiftShader): W-DESIGNER-CHAIN PART=2 27 / 0, W-PALETTE PART=page 11 / 0, W-FOLD-INCR-PARITY 115 / 0 · 115 / 0,
W-LINK-RIDE 8 / 0, W-LINK-ROWS 13 / 0, W-DELETE-HOST 8 / 0, W-RELOAD-FOLD 6 / 0, W-E2E-INSERT-OPENING 7 / 0, W-CLIPBOARD 6 / 0, W-BOOT-WEIGHT 22 / 0,
W-WALL-DRAW 23 / 0; render-path pixel witnesses W-E2E-SHADOWS 5 / 0, W-E2E-SELOUTLINE 5 / 0, W-E2E-CUT 6 / 0. W-DW-PIXELPROBE 4 / 2 = main (P1 / P2,
the same two, pre-existing). **W-E2E-SEL-TINT-REFOLD 6 / 3 on the branch vs 9 / 0 on main — a witness defect, not this change (measured):** on main
the harness's `t.open` returned before the Open's fit had moved the camera (camera still at the page default 10.33, −6.83, 10.83; target fid 112);
on the branch the fit had landed (camera 30.78, −35.28, 36.99; target fid 110), and the re-select click `__e2e.clickPointFor(110)` = (61, 767) lies
under the Outliner panel (x < 252), so the click selected the Outliner's row #112. `clickPointFor` has no on-canvas / UI-cover test (its sibling
`framePickable` has one). Left as found (test harness, outside D2), said in the report.

## §7 Order, sizes, parallel lanes
| step | section | size | depends on | can run in parallel with |
|---|---|---|---|---|
| 1 | §1 GEOM_WALL + `WallGeom` + export with Axis / arc profile + copy-into-wall on drawn walls (+ X0 / J0 measurements) | M | — | §5 extractor half |
| 2 | §3 GEOM_PARAM + `Bonsai.params.effective` + `:p` key + `through:'host'` cuts | S–M | 1 | §2 |
| 3 | §2 GEOM_SLAB + GEOM_ROOF + `RoofGeom` + classed export | M | 1 (shares the leaf export writer) | §3 |
| 4 | §4 types: GEOM_TYPE / _OVERRIDE / RETYPE + `Bonsai.types` + IFC types / layer sets | M | 2 | §5 palette store / UI |
| 5a | §5 extractor half: `element_type_def`, `type_guid`, layer tables in the browser extractor, resident patches | S–M | — | 1–4 (touches only `ifc_extract_core.js` + patches) |
| 5b | §5 palette store + panel + door-from-type planner input | M | 4, 5a | — |
| 6 | §6 W-DESIGNER-CHAIN + claim check | S–M | 1–5 | — |
- **Shared conflict files:** `modeller.html`, `bonsai_kernel.js`, `bonsai_oplog.js`, `bonsai_kernel_worker.js`, `bonsai_ifc.js`,
  `sw.js` (`CACHE_VERSION`). Two builders at once at most: one on 1→2→4, one on 5a then 3. Every PR merges `origin/main`
  before its witnesses run. Browser witnesses run under the one browser lock.
- **Every step lands with:** its witness, RED-first where §1–§5 name a control; W-FOLD-INCR-PARITY extended and green; and
  re-runs of W-LINK-RIDE, W-LINK-ROWS, W-DELETE-HOST, W-RELOAD-FOLD, W-E2E-INSERT-OPENING, W-CLIPBOARD and W-BOOT-WEIGHT.
- **Out of this spec (the film's other gates):** (a) Terminal edit ≤ ~0.2 s and (b) lazy-load moves 2–3, in MODELLER_MASTER
  item 5.

## §8 Owner questions (only what the code and conventions cannot answer)
1. **Does gate (c) amend §STRATEGY-ASSEMBLE-HANDOFF?** Its out-of-scope line names "from-scratch wall drawing, type/family
   editing", and it calls the Sketch tool a lifebelt whose objects are declared placeholders. This spec makes drawn walls,
   slabs and roofs first-class elements (a real IFC class, not `placeholder:true`), with types extracted from the user's
   models. Proposed amendment: "Drawing is in scope when it draws WITH a type taken from an authored model, or with values
   the user typed. The lifebelt sketch (GEOM_EXTRUDE_POLY) stays a placeholder." Yes, or film-only?

## §9 Part IV fruits — four cheap Revit layers on mechanisms already proven (owner 2026-12-13, BIMCompiler MODELLER_MASTER §ROADMAP-LAYERS)
Each subsection: behaviour, op design, refusals, witness (RED on untouched main, numbers off app state, never pixels), its own PR. Spec written
2026-12-13 before any of the four is built. Every one reuses a mechanism that already exists; where a second implementation would be needed, the
section says why not.

### §9a Section cut inside the Modeller — a VIEW, not an edit (no row)
**User-visible.** A toolbar button **Section** (`#b-section`) cycles Off → **Plan** (a horizontal cut) → **Section X** (a vertical cut across x)
→ **Section Y** → Off. A field `#dim-section` (m) shows and takes the plane's position; Enter moves it. Plan starts at the scene's lowest
the floor + 1.0 m (the Viewer's own offset, `viewer/section_cut.js` DEFAULT_CUT_OFFSET); the floor = the level most elements stand on (the
commonest element base z in 1 cm bins, a tie → the lower), read off the drawn meshes — the lowest z would cut through the footings and the
Modeller has no active level yet (Part V); a vertical cut starts at the scene's centre on its axis. Everything beyond the plane is not drawn; a click never selects what is not drawn (the ray goes through to what is). Turning it off
restores the view exactly. The status line names the plane: `section: plan at z = 1.000 m (beyond: z > 1.000 hidden)`.
**Mechanism — the Viewer's, not a second one.** `viewer/grid_views.js` `applyFloorClip` (:196) cuts with ONE `THREE.Plane` and THREE's own
clipping (`renderer.localClippingEnabled` + `material.clippingPlanes`), kept side = below. The Modeller uses the same THREE clipping with ONE
plane, set renderer-wide (`renderer.clippingPlanes = [plane]`) instead of per material: the Viewer re-applies per material because it fades and
hides some classes; the Modeller clips everything, and a renderer-wide plane also covers every mesh an edit, an undo or a paste builds after
the cut (no re-apply hook to forget). Kept side = `plane.distanceToPoint(p) ≥ 0` (THREE's convention): plan normal (0, 0, −1) constant z;
Section X normal (−1, 0, 0) constant x; Section Y normal (0, −1, 0) constant y. Picking: `pickAt` (every hover / click / shift-click path)
and the Wall / Slab tool's own `_pickFid` skip a hit whose point is beyond the plane (one predicate, `Bonsai.section.kept(point)`); the
marquee skips an element whose box lies wholly beyond. One owner: `modeller/section_plane.js` (new, lazy on the first click of `#b-section`,
precached: one visit = whole Modeller offline). No op-log row (a view), so no undo entry; Save / export are untouched.
**Refusals:** `section-no-scene` (nothing on screen to cut: the button says so, nothing set); a typed position that is not a number.
**Witness W-SECTION-CUT** (`modeller/tests/witness_section_cut.js`; issue: *"the Modeller has no clipping plane: a user cannot see inside a
building, and a click lands on whatever is in front"*), Duplex opened:
- **S1** Section ▸ Plan: `renderer.clippingPlanes` = one plane, normal (0, 0, −1), constant = the floor (by the rule, recomputed in the witness) + 1.0 (≤ 1e-6); every Bonsai mesh is
  drawn through that renderer (the plane is renderer-wide: no material opts out — `material.clipping !== false` on every one). RED on main:
  no `#b-section`.
- **S2 clipped, numerically:** the triangles of the scene's meshes are split by the plane: kept = triangles with a vertex on the kept side;
  the count of elements WHOLLY beyond (every vertex beyond) > 0 and is exactly the set the plane removes (logged per class); an element wholly
  below is untouched.
- **S3 picking respects it:** a real click at a pixel where, with the cut off, the first ray hit is an element above the cut (a roof / upper
  slab, picked by rule: the first hit at the building's plan centre) → with the cut on, the same click selects an element BELOW the cut (the
  ray's first kept hit), never the one above; Section X likewise on a wall beyond x.
- **S4** typed position (`#dim-section` 2.5 + Enter) moves the plane (constant 2.5); a drawn wall made WHILE the cut is on is clipped too
  (it is drawn by the same renderer; its triangles beyond counted); Off → `renderer.clippingPlanes` empty and the same click selects the
  element above again. 0 op-log rows across the whole run.
- **S5** no regression of selection paint: the selection tint and outline still show on a kept element (W-E2E-SELOUTLINE re-run).

**§9a RESULT 2026-12-13 (bim-ootb `feat/p4-section-cut`):** `modeller/section_plane.js` (lazy, precached) + `#b-section` / `#dim-section`; `pickAt`, the
drawing tools' `_pickFid` and the marquee skip what the plane hides. **W-SECTION-CUT main: 0 / 1** (no `#b-section`) → **branch 7 / 0** (Duplex): plan
plane (0, 0, −1) at the floor rule's z 0 + 1.0; 115 elements wholly beyond, 44 wholly below, 37 split, 0 of the beyond marquee-selectable; plan-centre
click selects #87 (below) not #175 (above); Section X (−1, 0, 0) at the x centre 4.4 selects #87 not #110; typed 2.5 moves it; a wall drawn while cut
(h 3) has 12 of 24 vertices beyond; Off → no plane, the click selects #175 again; 0 rows from the section gestures. Re-run: W-E2E-SELOUTLINE 5 / 0,
W-BOOT-WEIGHT 22 / 0. Logs: `~/.cache/author_feas/designer/family/logs/section_*.log`.

### §9b Rooms from a closed drawn wall chain — `GEOM_SLAB kind:'room'` → IfcSpace with its area
**User-visible.** The Slab tool's kind button gains **Room** (Floor → Ceiling → Flat roof → Room). Room ▸ Pick walls ▸ click a wall of a
closed drawn chain: the room's outline is the chain's INNER face line — the same outline "floor by pick walls" uses (§2,
`RoofGeom.wallChainRing(…, 'inner')`). Its height: the typed `t` field (titled "room height" for a room), else the LOWEST height of the picked
walls (read from them, logged `height from walls`); an Outline / Rectangle room with no typed height is refused `no-thickness`. The room is
drawn as a light translucent volume (it does not hide the walls), named "Room <id>", and its area shows in the status line.
**Op design — no new op type (§2's rule: the op type follows the parameter shape; a room is a boundary + a height at a level).**
`GEOM_SLAB {boundary, thickness: height, base:{z:0}, kind:'room', ifc_class:'IfcSpace', predefined_type:'INTERNAL', boundaryFrom?}`.
`RoofGeom.KINDS.room = {ifc_class:'IfcSpace', predefined_type:'INTERNAL'}`; `RoofGeom.slab()` extrudes it UP from the level (z0 = base.z,
z1 = base.z + height: the room stands on the floor's top). One row, one Ctrl+Z. GEOM_PARAM `t=` (height) applies as on any slab.
**IFC export.** An `IfcSpace` (GlobalId, Name "Room <id>", ObjectPlacement, Body = the extruded outline, LongName null, CompositionType
ELEMENT, PredefinedType INTERNAL), AGGREGATED into the building by `IfcRelAggregates` (a space is a spatial element: never in an
IfcRelContainedInSpatialStructure), plus `IfcElementQuantity` "Qto_SpaceBaseQuantities" with `IfcQuantityArea` **NetFloorArea** = the outline's
area (and `IfcQuantityLength` Height) through `IfcRelDefinesByProperties`. Rooms are written in the same pass as slabs (`drawnProduct`).
**Refusals:** §2's (`pick-walls-not-closed`, `boundary-open`, `boundary-self-intersecting`, `no-thickness`).
**Witness W-ROOM-AREA** (`modeller/tests/witness_room_area.js`; issue: *"a closed drawn wall chain makes no room: nothing in the Modeller
writes an IfcSpace, so the export has no rooms and no areas"*), an empty model:
- **R1** walls: a 6 × 4 rectangle, t = 0.2 (Wall tool, rect) → Slab ▸ Room ▸ Pick walls, a click on one wall → ONE GEOM_SLAB {kind:'room',
  ifc_class:'IfcSpace'}; its area (RoofGeom.area of the row's boundary) = (6 − 0.2)(4 − 0.2) = 22.04 (≤ 1e-9) — the polygon inside the wall
  faces, computed in the witness from the rectangle and t; its height = the walls' (3.0, from the walls) — RED on main: there is no Room kind.
- **R2** an L-shaped closed chain (polyline, 6 walls) → its room's area = the L's inner polygon area computed in the witness (shoelace on
  the inner offset corners) ≤ 1e-9.
- **R3** export → the file holds 2 IfcSpace, each aggregated (IfcRelAggregates) under the building, each with Qto_SpaceBaseQuantities
  NetFloorArea = R1 / R2's area (≤ 1e-6), PredefinedType INTERNAL; IfcOpenShell (`ifc_types.py` pattern) reads it with 0 schema statements on
  ours. **Re-opened**: the shared extractor (`ifc_open_db.js` `open`, the Modeller's own Open path, in node) → `ifc_spaces` holds the 2 rooms
  by name, their world box = the outline's box (≤ 1e-4).
- **R4** Ctrl+Z → the room gone (1 row undone); Ctrl+Y back. A non-closed chain → `pick-walls-not-closed`, 0 rows.
- **PAR** incremental = cold replay after each step.

**§9b RESULT 2026-12-13 (bim-ootb `feat/p4-rooms`):** `RoofGeom.KINDS.room` (IfcSpace INTERNAL, stands on the level), the Slab tool's 4th kind
**Room** (height typed, or the lowest picked wall's, logged `§SLAB room height from walls`), a translucent green volume (`bonsai_kernel` `_wColorOf`),
the IFC writer's IfcSpace + Qto_SpaceBaseQuantities NetFloorArea / Height aggregated into the building (`§ROOM-EXPORT`). **W-ROOM-AREA main: 1 / 2**
(no Room kind) → **branch 10 / 0**: 6 × 4 chain → 22.040004 = (a − t)(b − t) to 1e-9, height 3 from the walls; the L chain → 18.840003 = its inner
face polygon; export: 2 IfcSpace decomposing the IfcBuilding, none contained, NetFloorArea to 1e-6, IfcOpenShell 0 statements (express rules on);
re-opened by `ifc_open_db.js`: `ifc_spaces` holds both rooms by name with their outline boxes; Ctrl+Z / Ctrl+Y one row; an open chain refused
`pick-walls-not-closed`; PAR 0 differ. Re-run: W-CLASSED-OPS 21 / 0, W-FOLD-INCR-PARITY 115 / 0. Logs: `~/.cache/author_feas/designer/family/logs/room_*.log`.

### §9c Copy / paste of drawn walls — a pasted wall keeps its type, its doors and their holes
**User-visible.** Select drawn walls (one, or a whole chain by shift-click / marquee), Ctrl+C, Ctrl+V, click where they go (the existing paste
placement, a ghost following the pointer, snapped). The copies are walls of the SAME type (or the same typed t / h), with copies of the doors
and windows they host and those doors' holes; ONE gesture, one Ctrl+Z.
**Op design — the ONE copy path (`clipboard.js` `build`), extended, no second copier.** Today `build` copies creating rows of type
`GEOM_INSERT` only (`clipboard.js:26`). It gains `GEOM_WALL` as a copyable creating row: the copy = the row with its axis shifted (`axis.line`
points + shift; `axis.arc` centre + shift), `base.z` + shift z, `join` kept (a mitre is a direction, shift-invariant), `typeRef` kept (the
same type: an Edit type later moves the copies too), `provenance:'derived:user-edit'`, `copyOf`. Its per-parent rows travel as for inserts
(PER_PARENT: GEOM_PARAM, GEOM_RETYPE, GEOM_MOVE, GEOM_CUT …), re-pointed. **Riders:** a drawn wall's doors are related by signed GEOM_LINK
rows (§5.3), not the extracted fills set; so the page's cascade gives `build` the relation index (`Bonsai.relations`) even when no building
was opened (today `_copyCascade` returns null without `swXEdges`, so an empty model's paste could never find a hosted door). Each copied
(wall, door) pair gets ONE new GEOM_LINK (the existing `opts.links` path) and the door's hole (`GEOM_CUT` on the wall, `slide.fillingFid`)
is copied re-pointed and shifted (the existing cut path). `GEOM_SLAB / GEOM_ROOF` are not in this step (their boundaryFrom names walls).
**Refusals:** `build`'s own (an op on a copied element it does not know how to carry; a cut naming an uncopied cut).
**Witness W-WALL-COPY** (`modeller/tests/witness_wall_copy.js`; issue: *"drawn walls cannot be copied: the clipboard copies inserts only, so a
wall, its type and its doors must be drawn again"*), an empty model + Duplex's palette-free path (a typed new type):
- **W1** Duplex opened (it holds the doors; an empty model has none to copy). Beside the building: a rectangle of 4 walls with a NEW type
  "Ext 250" (layers 0.1, 0.05, 0.1; h 3); a Duplex door Copied into the south wall (INSERT + CUT + LINK). Select the 4 walls (shift-click),
  Ctrl+C, Ctrl+V, a click 12 m east → ONE gesture: 4 GEOM_WALL (each `typeRef` = the source's), 1 GEOM_INSERT (the door), 1 GEOM_CUT (its
  hole, parent = the copied south wall, `slide.fillingFid` = the copied door), 1 GEOM_LINK (door → copied wall); one gid. RED on main:
  `build` refuses "nothing to copy" (walls are not inserts).
- **W2** geometry: every copied wall's mesh box = its source's + (12, 0, 0) (≤ 1e-6); the copied door's box likewise; the copied hole is open
  (a horizontal ray through its centre across the copied wall misses the wall mesh).
- **W3** type follows: `layer1=0.15` on ONE source wall (an Edit type) → all 8 walls (4 + 4 copies) 0.30 thick; Ctrl+Z → 0.25.
- **W4** the copy rides: moving the copied south wall 1 m north (a real drag or the move gizmo) carries the copied door (the LINK row), the
  source door stays.
- **W5** one undo: Ctrl+Z after the paste removes the 7 rows (walls, door, hole, link) at once; Ctrl+Y brings them back.
- **PAR** incremental = cold replay after each step.

**§9c RESULT 2026-12-13 (bim-ootb `feat/p4-wall-copy`):** `clipboard.js` copies `GEOM_WALL` creating rows (axis + base shifted, type, height and
mitres kept); the page's cascade reads the ONE relation index (`Bonsai.relations`: extracted fills AND GEOM_LINK rows), so a drawn wall's copied-in
door comes along, and an empty model's link rows count too. **Found by W3, fixed:** a copied cut lost its void's own fields (`through:'host'`), so the
copied hole became a fixed box and a later type thickness edit was refused `thickness-fixed-cut` on the copy — `build` now keeps the void's fields.
**W-WALL-COPY main: 2 / 2** (paste refused "nothing to copy") → **branch 10 / 0** (Duplex): one paste gesture = 4 GEOM_WALL (the source's typeRef) +
the door + its hole (parent = the copied south wall, fillingFid = the copied door) + 1 GEOM_LINK; every box = source + shift (max error 1.9e-6:
Float32 meshes at ~30 m, judged to 1e-5); the copied hole open; one Edit type → 8 walls 0.30, Ctrl+Z 0.25; the copied wall nudged 1 m carries the
copied door (`§LINK-RIDE derived`), the source door stays; one Ctrl+Z removes the 7 rows, Ctrl+Y restores; PAR 0 differ. Re-run: W-CLIPBOARD (node)
6 / 0; W-LINK-ROWS 13 / 0; W-CLIPBOARD-KEYS 1 / 1 with K1 ("no empty ground point in view") the same red as on main (MODELLER_MASTER's carried list). Logs:
`~/.cache/author_feas/designer/family/logs/copy_*.log`.

### §9d Editable schedule — a table of doors, windows and walls whose cells ARE the one edit path
**User-visible.** A toolbar button **Schedule** (`#b-schedule`) opens a panel: one row per door, window (a placed component with its own
mesh, i.e. a family) and drawn wall of the model, sorted by class then id. Columns: id, class, type (name), w, h (doors / windows: the family
sizes; walls: t and h). A cell is edited in place: Enter writes; Esc cancels. The type cell is a dropdown of the types of the same kind
(`DesignerParam.typesFor`, as `#dim-retype`). The table refreshes after every committed change (an edit, an undo) and selects the row's
element on a click (the model selection follows the table, and back).
**No second edit path — decided.** A size cell's Enter calls `DesignerParam.commitTyped(fid, '<path>=<value>', ui)` — the very call the
`#dim-param` field makes on Enter (`modeller.html` dimParam keydown); the type cell calls `DesignerParam.retype([fid], key, ui)` — the
`#dim-retype` change handler's call. So a schedule edit is the SAME row: GEOM_PARAM (or GEOM_RETYPE), checked by the same refusals.
One owner: `modeller/schedule_panel.js` (new, lazy on the first click of `#b-schedule`, precached); it reads values only through
`DesignerParam.rows(fid)` / `familyOf` / `typeOf` (the Properties panel's own source), never from the mesh.
**Witness W-SCHEDULE-EDIT** (`modeller/tests/witness_schedule_edit.js`; issue: *"there is no schedule: sizes can only be read and changed one
selected element at a time"*), Duplex opened, a rectangle of typed walls drawn and two Duplex doors copied into it:
- **E1** the panel lists every door / window (component with its own mesh) and drawn wall of the model: the row count = the model's count of
  those (from the op-log, by rule) — RED on main: no `#b-schedule`.
- **E2 byte-identical row:** on door D, type `w=<w+0.1>` in `#dim-param` → row R1; Ctrl+Z; then the SAME edit in the schedule's w cell →
  row R2: `JSON(R1.parameters) === JSON(R2.parameters)` and the same op_type; the door's mesh after R2 = after R1 (position hash).
- **E3** the model changed: the cell value read back from the table after the edit = the door's measured overall width (≤ 1e-4); a wall's h
  cell edit → its mesh top = typed.
- **E4** undo: Ctrl+Z after the cell edit → the mesh byte-identical to before and the table shows the old value.
- **E5** a refused value in a cell (w = 0.1 on the door) → the same `§PARAM-REFUSE reason=family-too-small` line the field gives, 0 rows,
  the cell shows the old value.
- **E6** the type cell: choose another wall type → ONE GEOM_RETYPE row, identical in parameters to `#dim-retype`'s (same comparison as E2).
**§9d RESULT 2026-12-13 (bim-ootb `feat/p4-schedule`):** `modeller/schedule_panel.js` (lazy, precached) + `#b-schedule`; a size cell's Enter =
`DesignerParam.commitTyped`, the type cell = `DesignerParam.retype` (the field's and the list's own calls); values read through `DesignerParam.rows /
typeOf / typesFor`; the table refreshes on every refold. **W-SCHEDULE-EDIT main: 1 / 1** (no `#b-schedule`) → **branch 7 / 0** (Duplex): 44 rows = the
op-log's 15 doors + 24 windows + 5 drawn walls; door w 1.402 → 1.502 by the field then by the cell: GEOM_PARAM parameters byte-identical
(`{parent, path:'w', value:1.502, mesh}`), the door's mesh hash equal; the cell reads the measured 1.502; a wall's h cell 3.4 → top 3.4; Ctrl+Z
byte-identical, the cell back to 3; w = 0.1 → the field's own `family-too-small` refusal, 0 rows, the cell unchanged; the type cell = `#dim-retype`'s
row `{parent, typeRef}` byte-identical. Logs: `~/.cache/author_feas/designer/family/logs/sched_*.log`.
**§9d FIX 2026-12-13 (bim-ootb `fix/p4-schedule-panel`; W-SCHEDULE-EDIT main 7 / 2 → 9 / 0) — found by W-DESIGNER-CHAIN PART=4:** the panel (fixed at top 64 px, right 14 px, above the
toolbar) covered the toolbar's right rail — 13 buttons on Duplex at 1280 px, the Schedule and Section buttons among them — so the click meant to close
it selected a table row and Section could not be reached. The panel now sits below the top row of buttons and to the left of the right rail
(`_place`, also on resize, `§SCHEDULE placed top= right=`) and carries its own × close. Claim **E7** added to W-SCHEDULE-EDIT: at 1280 and 960 px,
with the panel open, every visible toolbar button is the element at its own centre (the count judged is printed and must be > 0), and × closes it.
(The first E7 skipped every button through `offsetParent` and passed on main: a vacuous check, caught by a probe that listed the 13 covered buttons.)
(#3991 merged the FIRST version of this fix: its placement skipped every button through `offsetParent`, the same way its first E7 did, so the panel
stayed at top 64 px over the rail — no worse than before, not fixed. This PR is the corrected placement; the numbers above are this version's.)

## §9e Found by the Part IV film take (2026-12-14; BIMCompiler FILM_REVIT_LONG_MARCH "PART IV BUILD RESULT" APP FINDINGS 1–3) — three fixes, each its own PR
Fix order (MODELLER_MASTER): (a) then (b) then (c). Each: this spec first, its witness RED on untouched main, then the fix.

### §9e.a A room is not a clash partner — the Save gate judged a door in a room's bounding wall against the room
**Measured (take D):** `§SAVE_GATE red=1 clash(238, 241)` = a Duplex door copied into a drawn wall vs the room (`GEOM_SLAB kind:'room'`, IfcSpace)
picked from that wall's chain. The door's frame stands proud of the wall face, so its box enters the room's volume box: 0.02 m deep is enough.
**Cause (code):** `modeller.html` `_gateBoxes()` gives the gate EVERY mesh with a featureId (only ride anchors are left out, `userData.anchor`),
so the room's translucent volume (`bonsai_kernel.js` `_workerMesh`: `userData.room = true`) is judged like a wall. `SdgGate.evaluate` (sdg_gate.js
(1) CLASH) has no notion of a spatial element.
**Rule:** a room is a SPATIAL element, not a physical one — §9b already writes it that way (aggregated into the building by IfcRelAggregates,
"never in an IfcRelContainedInSpatialStructure"); its volume is bounded BY the walls, doors and windows around it and holds the furniture in it.
So it is never a clash or clearance partner: `_gateBoxes()` leaves out meshes with `userData.room`, exactly as it leaves out anchors (the one
place both the edit gate and the Save gate read boxes). Logged once per change of the count: `§GATE-SPACE rooms=N left out of the clash boxes`.
Nothing else changes: walls, doors and every other element are judged as before.
**Witness W-ROOM-SAVE** (`modeller/tests/witness_room_save.js`; issue: *"a room blocks Save: the gate reads a door in the room's own bounding wall
as a clash with the room"*), take D's case by real gestures: Duplex opened; Wall ▸ Rectangle 8 × 6 (t 0.25, h 3) beside it; a Duplex door Copied
into the south wall (`#b-insopen` + a click); Slab ▸ Room ▸ Pick walls on that chain.
- **S1 not vacuous:** the room's box and the door's box interpenetrate deeper than the gate's 0.02 m (measured off the meshes), and
  `SdgGate.evaluate` on the boxes WITH the room's box (in the page) names `clash(door, room)`: the pair the fix is about is a real overlap.
- **S2** Save (`window.__runSave`, the Save button's function): no red pair holds the room. RED on main (take D's `clash(door, room)`).
- **S3 scope:** the gate's box set = every featureId mesh minus anchors minus rooms (the door and the 4 walls are in it), and the same Save
  still names a real clash: a wall drawn THROUGH the middle of the room's south wall (no end near it: no join, W-WALL-JOINS J5's control)
  → Save names `clash(that wall, south wall)` (both builds).
**§9e.a RESULT 2026-12-14 (bim-ootb `fix/yl-room-clash`):** `_gateBoxes()` leaves out `userData.room` meshes (also on the lattice-box path),
`§GATE-SPACE rooms=N`. **W-ROOM-SAVE main: 2 / 3** (S2 `§SAVE_GATE red=1 clash(237, 240)` = the door copied into the room's wall vs the room,
take D's case; S3a gate boxes 202 = all; S3b the room also in a pair with the crossing wall) → **branch 5 / 0**: the door enters the room's box
0.1085 m (> 0.02) and the gate over boxes WITH the room names clash(237, 240) (S1, not vacuous); Save `red=0`; gate boxes 201 = 202 − 0 anchors
− 1 room, the door and the 4 walls in it; a wall drawn through the south wall still blocks Save with clash(241, 233), no room in any pair.
Re-run: W-ROOM-AREA 10 / 0 · W-WALL-JOINS 19 / 0. Logs: `~/.cache/author_feas/designer/yellow/logs/room_save_*.log`, `rerun_a_*.log`.

### §9e.b The cost ledger covers the typed dimension row — one owner of the bottom-left stack
**Measured (take D, 1920 × 1080):** `#s10-ledger` (proj_order_ui.js, fixed `left:252px; bottom:92px`) lies over `#dim-param`, `#dim-wall-t`,
`#dim-wall-h` once an edit the ledger counts exists (a click on the field opens the ledger). **Cause (code):** `#dim-row` is not fixed where its
inline style says: `modeller.html` `_dimAboveHist` raises it above the history dot line as the line grows (§D87) — measured 97 px from the bottom
after one drawn rectangle — while the ledger stays at 92 px and the Δ pin (`edit_delta_ui.js` `#s8-delta-pin`) at 122 px. Three boxes, three owners,
no stacking rule. The witnesses ran at 1280 px; the probe below shows it at 1280 × 860 too.
**Rule (one owner):** `modeller.html` `_stackBottom()` places the bottom-left stack bottom up: history dot line → `#dim-row` (as before) → the
ledger, if shown → the Δ pin, if shown; each 6 px above the top of the one below, never lower than its old fixed place (ledger 92, pin 122). The
row counts one field's height (26 px) while it is empty, so the ledger does not jump when a field shows. It runs when the dot line or the row
resizes, on window resize, and when the ledger or the pin shows (they call `window.__stackBottom()`). `§STACK-BOTTOM <id> bottom=` when a place changes.
**Witness W-LEDGER-CLEAR** (`modeller/tests/witness_ledger_clear.js`; issue: *"at 1920 px the cost ledger covers #dim-param, #dim-wall-t and #dim-wall-h
once edits exist on an opened building; the witnesses ran at 1280 px only"*), Duplex opened, a typed rectangle drawn and one of its walls nudged
(M, →: the ledger counts moves), each arm at **1920 × 1080 and 1280 × 860**:
- **L0** not vacuous: the ledger is shown. **L1** Wall tool on: `#dim-wall-t`, `#dim-wall-h` and every other shown field of `#dim-row` (counted) are
  each the element at their own centre (`elementFromPoint`), and so is the ledger. **L2** a drawn wall selected: `#dim-param` and the ledger likewise.
- **L3** (1920) an OPENED element nudged and selected: the Δ pin shows as well; pin, ledger and the shown fields overlap nowhere, each clear at its centre.
**§9e.b RESULT 2026-12-14 (bim-ootb `fix/yl-ledger-stack`):** `modeller.html` `_stackBottom` (+ `window.__stackBottom`, called by `proj_order_ui.js`
`refreshLedger` and `edit_delta_ui.js` `showPin`; a ResizeObserver on `#dim-row`); cache v414. **W-LEDGER-CLEAR main: 3 / 5** (L1 / L2 at BOTH sizes:
`#dim-wall-t`, `#dim-wall-h`, `#dim-param` → `DIV#s10-ledger`; the ledger at bottom 92 = rect top 963 at 1080 px over the row's fields at 957; L3 the
ledger over `#dim-type` and `#dim-param`) → **branch 8 / 0**: the ledger at bottom 129 (row bottom 97 + 26 + 6), the pin at 160 above it; every shown field
(2 + 5 others in the Wall tool) clear at 1920 × 1080 and 1280 × 860; pin, ledger and fields overlap nowhere. Re-run: W-S8-EDIT-DELTA 10 / 0 ·
W-E2E-SKETCH-DIMS 20 / 0 · W-S10-LEDGER 0 / 1 on BOTH builds (its harness stops after K0 on a puppeteer click, "detached" / "not clickable": pre-existing,
not this change). Logs: `~/.cache/author_feas/designer/yellow/logs/ledger_*.log`, `rerun_b_*.log`.

### §9e.c Scale on a drawn element has a user gesture — the S key gives the refusal and its reason
**Measured (take D, beat 21 cut):** S on a selected drawn wall answers "scale: cubes only on a single catalog component" (`§RSARM refuse=scale`):
the `drawn-element` refusal (SPEC_LEVELS_JOINS §3, `commitScale`) is reachable only through `window.__commitScale` (the gizmo's commit hook).
**Cause (code):** `modeller.html` `armSubMode('scale')` asks only whether the gizmo built scale cubes (it builds none for a drawn element) and
says so; it never asks why. **Rule (one refusal, two gestures):** `_drawnIds(ids)` + `_refuseScaleDrawn(drawn, via)` own the refusal; `commitScale`
calls them (`via=gizmo`) as before, and `armSubMode('scale')` calls them FIRST when the selection holds a drawn wall / slab / roof (`via=S`):
`§SCALE-REFUSE reason=drawn-element ids=… via=S`, the same status line and toast, nothing armed, nothing written. A catalog component arms as before.
**Witness W-SCALE-DRAWN-KEY** (`modeller/tests/witness_scale_drawn_key.js`; issue: *"scale on a drawn wall has no user gesture: S answers 'cubes only on a
single catalog component', so the drawn-element refusal is reachable only through window.__commitScale"*), Duplex opened:
- **K2** control: the largest catalog component picked by a real click, S → `§RSARM armed=scale` (both builds).
- **K1** a drawn wall (Wall tool, 2 clicks) selected by a real click (`§PROPS fid=` names it), S → `§SCALE-REFUSE reason=drawn-element` naming it, the
  status line gives the reason ("dimensions"), 0 rows, scale not armed. RED on main: `§RSARM refuse=scale`, "cubes only on a single catalog component".
**§9e.c RESULT 2026-12-14 (bim-ootb `fix/yl-scale-key`):** `_drawnIds` + `_refuseScaleDrawn` (modeller.html) own the refusal; `commitScale` (`via=gizmo`)
and `armSubMode('scale')` (`via=S`) call them. **W-SCALE-DRAWN-KEY main: 2 / 1** (K1: `§RSARM refuse=scale`, "scale: cubes only on a single catalog
component") → **branch 3 / 0**: the wall #233 clicked (`§PROPS fid=233`), S → `§SCALE-REFUSE reason=drawn-element ids=233 via=S`, the status line "scale
refused: a drawn element changes by its dimensions", 0 rows, nothing armed; K2 a catalog component still arms. Re-run: W-EDIT-TOOLS 14 / 0 (its E4 hook
path, now `via=gizmo`) · W-E2E-RSARM 7 / 1 on BOTH builds (A5 DRAG-ROT reads a GEOM_SCALE where it expects a rotate: pre-existing on main 6ace1e54a).
Logs: `~/.cache/author_feas/designer/yellow/logs/scale_key_*.log`, `rerun_c_*.log`.
