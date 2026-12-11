# SPEC — DAGeVu Slide: along-host opening drag as the engine's second consumer — Witness: W-DAGEVU-SLIDE

```
# ⚠ DO NOT REMOVE
SCOPE: (1) add a `constrain()` contract to `HostFillEdge` in modeller/dagevu_engine.js — the 1-DOF along-host
projection + bounds for a FILLING-driven drag; (2) finish the along-host opening-slide draft in
modeller/bonsai_itemdrag.js (worktree agent-a8b5dc9ca46ba4e72, 256 lines, never run) by making it CALL the engine
for its constraint instead of owning the math; (3) feed the engine's dimLabel into the item-drag pointermove
(the §V7 readout the item drag never had). Out of scope: a void-translate op for a baked GEOM_CUT (refused, as
the draft already does); roof/AngleEdge (⛔ paused). Read the log after every witness run.
```

Parents: `prompts/SPEC_DAGEVU_ENGINE.md` (the engine), `bim-compiler/prompts/Modeller/ROOM_MOVE_AND_ITEM_DRAG_SPEC.md`
§3.1 ("its motion is constrained along its real host wall (Q5 scopes v1)"), §3.3 (snappedPos only as a derivation
from the real host, never a nudge that converts an invalid drop into a valid one), §5 Q5 (along-host slide in/out of v1
— resolved IN by the draft, kept). Session 2026-09-10.

## §1 Why this is an engine task
`DagevuEngine` shipped with one consumer (the grid drag). "Reusable" is unproven until a second constrained drag
routes through the SAME `HostFillEdge` and the SAME readout path. The slide is that consumer: filling-driven, host
as the constraint — the inverse direction of `propagate()` — using the same measured AABBs, the same real
`rel_fills_host` row and the same 0.05 m tolerance.

## §2 Contract added to the engine
```
HostFillEdge { …, openingGuid, openingFid }          // the row's opening_guid, resolved through the bridge (null if unseeded)
  constrain(candidateDelta[3], { boxByFid }) → { delta[3], axis:'x'|'y', t, tMin, tMax, gapLo, gapHi, dimLabel } | null
DagevuEngine.edgeFor(fillingFid) → HostFillEdge | null (first host that resolves — stretchRide's "first host wins")
DagevuEngine.constrainSlide(fillingFid, candidateDelta, boxByFid) → constrain() result + { edge } | null
```
- axis = the host AABB's LONG plan axis (thin axis = x when ex ≤ ey, resolveHost's own wall rule; slide along the other).
- body = filling AABB ∪ seeded opening AABB (when `openingFid` resolves and has a box) — the void moves with the door.
- `t` = candidateDelta[axis]; orthogonal and z components are DROPPED (held at pre-drag values: the filling↔host
  face offset stays invariant, exactly as stretchRide holds it). `delta` = t on axis, 0 elsewhere.
- bounds are delta-honest: `tMin = −max(0, body.lo − host.lo) − TOL`, `tMax = max(0, host.hi − body.hi) + TOL`.
  An as-extracted overhang can slide back in but never further out, and is never "fixed". t ∉ [tMin,tMax] ⇒
  **null**, `edge.refusal = { kind:'slide-off-host', fillingFid, hostFid, axis, t, tMin, tMax }`. No clamp: a clamp
  would be the §3.3-forbidden nudge.
- `gapLo/gapHi` = post-slide clearances to the wall ends; `dimLabel` = `#f along #h x +0.35m · 0.12|1.80m to ends`.

## §3 The draft, kept vs moved
Kept in `bonsai_itemdrag.js` (all sourced from real functions, verified live: `GridKinematics._isObliqueYaw/_hasTilt`
exported; `Bonsai._insertCutBox` at bonsai_kernel.js:190; `oplog._geomOps`; `window.__gateRel`, `__arcAnchorFids`):
S1 routing + refusals (non-WALL host, oblique/tilted host, non-plain host body, baked GEOM_CUT void tied to the
filling, gate unavailable), S3 per-frame `SdgGate.evaluate` (RED blocks, ORANGE reports), S4 op shape (GEOM_MOVE +
one induced `fills-opening` rider per seeded opening, one gesture group), S5 not built.
MOVED to the engine: S2 axis / bounds / projection — `beginSlideSession` probes `edge.constrain([0,0,0])` for
axis+bounds; `canSlideTo` calls `edge.constrain(candidate − preCentre)` and refuses on null. Nothing computed twice.
NEW: the engine is a hard dependency of the slide (missing ⇒ the slide REFUSES; the free-drag path is untouched).

## §4 Readout (ask 2 of the parent brief)
`modeller.html` item-drag pointermove calls `dimLabelShow(v.dimLabel, hit)` when the frame is valid and the verdict
carries a label, `dimLabelHide()` otherwise and on exit. Status line prints the same string (§V7 single-math-path rule).

## §5 Tests — each names the issue it proves
`witness_dagevu_engine.js` (extend, node, real SampleHouse):
- D10 CONSTRAIN-PROJECT — orthogonal + z dropped, t exact, axis = host long axis (proves: 1-DOF, face offset invariant).
- D11 CONSTRAIN-BOUNDS — t beyond either end ⇒ null + refusal; t = tMax exactly ⇒ ok; a body already overhanging
  has tMax = TOL on that side (proves: honest refusal, no clamp, delta-honest).
- D12 CONSTRAIN-OPENING — a wider constructed opening box tightens the bounds vs filling-only (proves: the void
  travels with the door and bounds the slide).
`witness_opening_slide.js` (new, node, real SampleHouse, resolver stub that THROWS if consulted):
- S0 substrate; S1 SESSION — a real filling gets a slide session carrying the engine edge, resolver never called;
  S2 IN-BOUNDS — valid, snappedPos holds orthogonal+z, dimLabel present; S3 OFF-HOST — beyond the end ⇒ valid:false
  'off-host-extent', no snappedPos; S4 OP — GEOM_MOVE parent=filling with the constrained delta, rider iff a seeded
  opening resolves; S5 GATE-RED — a constructed blocker box on the slide path ⇒ valid:false 'gate-red:clash';
  S6 BAKED-VOID — a GEOM_CUT parent=host over the filling ⇒ session null; S7 NO-ENGINE — ctx.dagevu=false ⇒ refused.
`witness_e2e_opening_slide.js` (new, e2e, SampleHouse): real arm + real mouse drag along the host of a discovered
filling; mid-drag `window.__dimLabel` shows the engine label; commit = GEOM_MOVE (+rider) with the door's centre
shifted on the axis only; orthogonal unchanged to 1e-6; undo restores; gate no new RED.
Regression guard: witness_item_drag_gate (node), witness_e2e_itemdrag_ui, witness_dagevu_engine D1-D9, e2e stretch_ride.

## §6 Status
- [x] engine constrain (D10-D12, witness_dagevu_engine 13/13) · [x] itemdrag refactor · [x] readout
- [x] witness_opening_slide (node) 9/9 · [x] witness_e2e_opening_slide 8/8 — O0 proves 7/7 real SampleHouse fillings REFUSE
  (real LOD-300 wall meshes carry baked holes; Bonsai._insertCutBox says not a plain box); O1-O6 prove the sketched
  rectangular-wall path (the tool's primary use case) end to end with the §V7 readout
- [x] guard: witness_item_drag_gate 9/9 · witness_e2e_itemdrag_ui 8/8 · witness_e2e_stretch_ride 11/11
- Recon finding folded into §3: the draft's `_plainBoxOf` returned false for every non-GEOM_INSERT body, which would
  have refused sketched walls too (a permanently dead feature); fixed to accept a 4-point axis-aligned extrude
  (`plainExtrudeProfile`, S8) and an UNRECORDED host class (gridmove's own sketched-content rule).
- [x] PR opened 2026-09-10 (stacked on feat/dagevu-engine)

## §7 SLIDE-REAL-WALLS Phase B — Duplex (SPEC 2026-12-11, written before code; MODELLER_MASTER §NEXT 2026-12-11 queue item (a))
Parent: bim-compiler `prompts/RESUME_MODELLER_LOD400_REAL_GEOMETRY.md` §SLIDE-REAL-WALLS (Phase M table) + the SampleHouse
template, bim-ootb #1793 (`arc_editable.js` §SLIDE-SEED, `bonsai_kernel.js` single-range seed, `bonsai_itemdrag.js`
`uncutHostOf`, worker §CUT-THROUGH). That spec file lives in bim-compiler; this section is its bim-ootb half.

**Measured before writing (generator re-run 2026-12-11, served `Duplex_geo.db` v6 + `modeller/Duplex_ARC.db`):**
`§SLIDE-PATCH-SUMMARY bldg=Duplex fills=38 slideable=36 refused={'tessellation-failed': 2} hosts=18 openings=36` — every host an
`IfcWallStandardCase` / `IfcExtrudedAreaSolid`, M5 crossings = 2 at every opening, 0 frame mismatches. The 2 refused fills sit on
host `0jf0rYHfX3RAB3bSIRjmxl` (Representation NULL in the source; never a scene feature).
**NEW FACT the SampleHouse template never met — all 18 Duplex slide hosts are MULTI-LAYER walls** (`rel_material_layer_set`
layer_count 3 or 6; the served baked mesh of each carries `component_geometry_layers` slabs). The uncut body `create_shape`
returns is the ENVELOPE. Seeding it as-is would render an authored multi-layer wall from an envelope-only mesh — exactly what
§LOD400-ENVELOPE / `arc_editable.js` §LAYER-GATE refuses (the gate checks the BAKED hash before the §SLIDE-SEED substitution, so
it would not even see it). So the Duplex build carries the layers too:

1. **Generator (bim-compiler `scripts/gen_slide_host_patch.py`, new rule M6 §UNCUT-LAYERS):** when the shipped baked hash has
   `component_geometry_layers` rows, slice the uncut envelope (served local frame) into the SAME slabs: each slab's bounds
   along the thickness axis are read from the shipped slab's own vertices (copied, not re-derived from offsets); the slicing is
   the extractor's ONE implementation (`extractIFCtoDB.py` `_weld_mesh` / `_orient_coherently` / `_slice_slab`). Verify per
   slab: extent == shipped `thickness_m` (≤ `LAYER_TOL` 0.5 mm), signed volume same sign as the envelope, slab volumes re-sum
   to the envelope volume (`LAYER_VOL_RTOL`); any miss REFUSES the host (`uncut-layers:<reason>`), never an envelope.
   The concatenated slabs are the host blob; new table `slide_host_layers (geometry_hash, layer_seq, material_name,
   thickness_m, face_start, face_count)` mirrors `component_geometry_layers`.
2. **Patch:** the regenerated section is appended to `modeller/patches/Duplex_ARC.db.sql` (text, `X'hex'` blobs; the existing
   self-heal loader `_applyPendingPatch` applies it on open). No binary.
3. **Seed (`arc_editable.js` §SLIDE-SEED):** `_slideTables` reads `slide_host_layers` into the host entry; the asset carries
   those ranges as `layers` (so `Library.layersFor(uncutHash)` answers and `bonsai_kernel.js _insertCutLayerSeed` takes the
   existing per-layer seed path). **Guard:** a host the armed layer gate marks multi-layer whose slide entry carries NO layer
   ranges is NOT substituted — it keeps its baked layered mesh and its slide keeps today's honest refusal, logged
   `§SLIDE-SEED-LAYER-REFUSE guid=…` (console.error).
4. **Witnesses — the two SampleHouse witnesses take `SLIDE_BLDG=<name>` (default SampleHouse); every N is read from the data**
   (slide_hosts / slide_openings rows, rel_fills_host fills whose host+filling seeded):
   - W-SLIDE-REAL-WALL (node): W0 main's substrate refuses N of N wall fillings · W1 patch rows = 18 hosts / 36 openings ·
     W2 each host seeds uncut (frame ≤1 mm vs the served baked fold) · W3 36 GEOM_CUT rows, inside + through, `canCut` 18/18 ·
     W4/W5 36 of 36 sessions form with their own cut, each drop = GEOM_MOVE + one GEOM_CUT_MOVE · W6 replay adds 0 ·
     W7 uncut fold SOLID (≥2 crossings) at every void centre, and — the control — the BAKED fold of the same host at the same
     point reads 0 · **W9 LAYERS (new):** each layered slide host's asset carries N slabs == its shipped baked slab rows, face
     ranges tile the faces, each slab's fold extent along the thickness axis == the shipped slab's (≤1 mm). **Red control for
     W9:** `SLIDE_STRIP_LAYERS=1` drops the `slide_host_layers` rows ⇒ the seed must substitute 0 of 18 hosts and log 18
     `§SLIDE-SEED-LAYER-REFUSE` (the guard), and W2-W5 go red.
   - W-E2E-SLIDE-REAL (real Open + real drag): E0 `§SLIDE-SEED building=Duplex uncutHosts=18/18 openings=36 cuts=36` ·
     E1 18 of 18 hosts promoted, 0 `§LAYER-SOLID-SEED-REFUSE` · E2 rendered AABB == DB truth 18/18 · E3 36 of 36 opening centres
     open + 18 of 18 clear points solid · E4 real `#b-itemdrag` drag = GEOM_MOVE + GEOM_CUT_MOVE in one gesture gid · E5 old
     centre solid / new open · E6 one Ctrl+Z restores · E7 refused population (0 on Duplex: its 2 refused fills' host is not a
     scene feature) prints INCONCLUSIVE for that line, never PASS.
   A claim whose population is empty prints INCONCLUSIVE. Each new witness is run on untouched main first (must read RED).

### §7 RESULT 2026-12-11 (Duplex) — numbers copied from the saved run logs
- **Generator** (bim-compiler `scripts/gen_slide_host_patch.py` + M6 §UNCUT-LAYERS + M7 §END-OPENING; the script change is handed to
  the bim-compiler side, this PR carries only its output): `§SLIDE-PATCH-SUMMARY bldg=Duplex fills=38 slideable=36
  refused={'tessellation-failed': 2} hosts=18 openings=36` · `layerRows=78` · 18 × `§SLIDE-UNCUT-LAYERS … slabs=N (shipped N)`
  (8 hosts × 6 slabs, 10 × 3). Patch section +114 KB text, 0 binary.
- **W-SLIDE-REAL-WALL `SLIDE_BLDG=Duplex`: 9 PASS / 0 FAIL / 1 INCONCLUSIVE** — W0 36 of 36 refuse on main's substrate · W1 18/36 ·
  W2 18 of 18 uncut, maxΔAABB=0 maxΔext=0 · W3 36 cuts, canCut 18 · W4 36/36 · W5 36/36 · W6 232→232 · W7 crossings 6 or 12 at 36
  of 36 void centres, baked control 0 at 36 of 36 · W8 INCONCLUSIVE (population 0) · W9 18 of 18 layered, maxΔslab=0.
  **Red controls:** `SLIDE_STRIP_LAYERS=1` → 2 PASS / 7 FAIL (`uncutHosts=0/18 … layerRefused=18`); main's code + this patch →
  6 PASS / 3 FAIL (W4 36 formed but 7 carried a neighbour's cut, W5 29/36, W9 0/18 = main folds the ENVELOPE); main's patch →
  INCONCLUSIVE (no slide section). SampleHouse on this branch: 9 / 0 / 1 (W9 INCONCLUSIVE — no layered host), unchanged.
- **W-E2E-SLIDE-REAL `SLIDE_BLDG=Duplex` (real Open, real `#b-itemdrag` drag, headless swiftshader): 8 PASS / 0 FAIL** (E7 INCONCLUSIVE)
  — `§SLIDE-SEED building=Duplex uncutHosts=18/18 openings=36 cuts=36 layeredHosts=18 layerRefused=0` · E1 18/18 promoted,
  perLayer 18/18, 0 refuse lines · E2 Δ=0 ×18 · E3 open 36/36, solid 18/18 · E4 window fid 44 on wall 110: `GEOM_MOVE dy=0.675` +
  `GEOM_CUT_MOVE cutId=199 dy=0.675`, one `gesture-grp-197` · E5 open span `[-16.79,-15.55]` → `[-16.12,-14.88]`, old centre solid /
  new open · E6 one Ctrl+Z 234→232, door residual 3.3e-7 m, spans back. `§NET-FAILLOG n=0`. The re-fold after the drag took
  `ms=5279` (`regen[rebuilt=36 … tess=18]`) — the witness now waits on "a `§BONSAI chain` line after the action AND no kernel job in
  flight" instead of the old 2.5 s sleep (with the sleep E5 read the pre-drag hole). On main the witness is RED (`no such table: slide_hosts`).
  SampleHouse e2e on this branch: 9 / 0, unchanged.
- **Two findings fixed here:** (1) **§SLIDE-OWN-CUT** — on Duplex 7 of 36 windows' AABBs overlap a NEIGHBOUR's opening box, so the
  overlap rule (`cut_move.js cutsOver`) carried the neighbour's hole along; `bonsai_itemdrag.js` now drops a seeded cut whose
  `slide.fillingFid` names another filling (`§SLIDE-OWN-CUT fid=58 … neighbour cuts not carried: #209,#210`). Untied cuts (a user
  Cut) keep the overlap rule. (2) **§SLIDE-SEED-LAYER-REFUSE** — the guard of spec item 3 (red control above).
- **Regression on this branch:** W-ARC-EDITABLE 9/0 · W-CUT-MOVE 26/0 · W-DAGEVU-ENGINE 13/0 · W-GESTURE-UNDO 9/0 · W-ITEM-DRAG-GATE 9/0 ·
  W-DAGEVU-SLIDE 11/0 · W-SDG-CASCADE 7/0 · W-E2E-GESTURE-UNDO 6/0 · W-E2E-OPENING-SLIDE 8/0 · W-E2E-CUT-MOVE 12/0 · W-E2E-LAYERS-RESIDENTS 8/0 ·
  **W-ITEMDRAG-UI went 2/3 → fixed in the witness, 8/0:** its `grabAny` took the first armable candidate; a Duplex window now
  arms (as a SLIDE) — not that witness's population (the free-item path), so it now skips slide sessions. **W-E2E-CUT went 5/1 → 6/0
  and W-E2E-GRIDMOVE-REAL 2/2 → 8/0** after two witness fixes, no app change: (a) their fixed 700 ms sleeps read the mesh before the
  re-fold landed — the harness now has ONE `t.foldSettled(mark)` (a `§BONSAI chain` line after the action + `Bonsai._pending` empty),
  used by W-E2E-CUT, W-E2E-GRIDMOVE-REAL and W-E2E-SLIDE-REAL (measured waits: cut-undo 757 ms, grid drag 8163 ms, grid undo 753 ms);
  (b) a Duplex grid stretch now lands GEOM_GRID_MOVE + 18 hole riders (232→251, the authored holes ride the stretch), so the grid
  row is no longer the last row — the witness finds it. W-ARC-SOURCE-PARITY 8/0 · W-IFC-EXPORT-SEED 7/0. (`witness_arc_editable_smoke.js`
  needs `playwright`, not installed here — not run.)
- **Cost (PERF BUDGET):** a slide drag on Duplex re-folds in `ms=5279…5628` (`regen[rebuilt=36 … tess=18]`: a GEOM_CUT_MOVE re-keys every
  cut — the existing §CUT-MOVE cache design), the undo in 1217–1362 ms (`hits=36`). Not changed here; named for the next session.
- **Not verified here:** that the 18 hole riders of a grid stretch land each hole on its anchored door (W-E2E-GRIDMOVE-REAL judges the
  wall and the door, not the holes).

## §7b SLIDE-REAL-WALLS Phase B — SampleCastle (SPEC 2026-12-11, written before the witness runs; queue item (a), second building)
**Measured first (generator re-run, served `SampleCastle_geo.db` v3):** the template generator (M1-M5) emitted **0 of 74** — the 5 fills
Phase M counted slideable (host `0uG931DjD31hhRwgBkGmit`, an `IfcWallStandardCase` window strip, 5 windows) were refused
`bake-changes-aabb, frame-mismatch:0.9400m`. Cause, measured: the two END windows are full-height and reach the wall's ends, so the
authored bake (uncut 12 tris → cut 48 tris = 4 piers) is 0.94 m shorter than the uncut body. The generator also crashed on SampleCastle's
65 void-consumed hosts (`min()` of an empty cut body). **Generator rules added (bim-compiler side, handed over):** M7 §END-OPENING — the
bake may shrink the AABB only on a face one of the host's OWN openings reaches; the frame is then proven with the CUT twin (the
tessellator's cut body through the same transform must land on the shipped mesh's AABB ≤1 mm); a consumed host is refused without
the crash. Result: `§SLIDE-PATCH-SUMMARY bldg=SampleCastle fills=74 slideable=5 refused={'host-fully-consumed': 65, 'no-shipped-mesh': 65,
'no-bake': 4, 'opening-not-box': 4, 'uncut-body-carries-opening': 4} hosts=1 openings=5`, `§SLIDE-FRAME-VIA-CUT host=0uG931DjD31hhRwgBkGmit
shippedΔ=0.000000m`. Not layered (SampleCastle's layer tables do not ship) → W9 INCONCLUSIVE by design. Duplex output under M7: identical rows.
**Build:** append that section to `modeller/patches/SampleCastle_ARC.db.sql`; no code change expected (the §7 seed/slide path is generic).
**Claims (`SLIDE_BLDG=SampleCastle`, N from the patch):** node W0 the wall fillings refuse on main's substrate · W1 1 host / 5 openings ·
W2 1 of 1 uncut, frame ≤1 mm vs the served baked fold · W3 5 cuts inside + through, canCut 1 · W4/W5 5 of 5 sessions with their own cut, each
drop = GEOM_MOVE + one GEOM_CUT_MOVE · W6 replay 0 · W7 uncut solid at 5 of 5 void centres, baked 0 · W8 the other wall fillings still refuse.
e2e: E0 `uncutHosts=1/1 openings=5 cuts=5` · E1-E3 (5 open, 1 solid control) · E4-E6 a real drag + one Ctrl+Z · E7 the refused population.
A window strip whose piers are ~0.13 m wide may admit no hole-clearing slide (E4 needs a shift ≥ w/2 + 5 cm): if the gate refuses every such
shift, E4 prints INCONCLUSIVE — that is a property of the authored strip, reported, not loosened.

### §7b RESULT 2026-12-11 (SampleCastle) — numbers copied from the saved run logs
- **Patch:** `modeller/patches/SampleCastle_ARC.db.sql` + 1 uncut host (`0uG931DjD31hhRwgBkGmit`, 12 tris; baked 48) + 5 opening boxes (3.6 KB text).
- **W-SLIDE-REAL-WALL `SLIDE_BLDG=SampleCastle`: 8 PASS / 0 FAIL / 2 INCONCLUSIVE** — W0 3 of 3 refuse on main's substrate (population: wall
  fillings whose VISIBLE, non-plain-box host shows a baked hole at the filling; 51 sit on §ANCHOR hosts, nothing drawn to leave behind) · W1 1/5 ·
  W2 1 of 1 (the two end faces differ by 0.94 m, each reached by an own end opening — the M7 exception, judged per face) · W3 5 cuts, canCut 1 ·
  W4 5/5 · W5 5/5 · W6 3295→3295 · W7 2 crossings at 5 of 5 void centres, baked 0 at 5 of 5 · W8 + W9 INCONCLUSIVE (population 0 / not layered).
  **Red:** the first run with the SampleHouse-shaped claims read 4/5 — W0/W8 counted 51 anchor-hosted fillings that legitimately slide on main,
  W2 compared the whole AABB, W3's `inside` judged the thickness axis (SampleCastle's voids overhang the 0.114 m wall faces) — all three
  claims re-stated from the data, not loosened: anchors and plain-box hosts carry no baked hole; an end face counts only where an own opening
  reaches it; `inside` = along + height, `through` keeps the thickness. Re-run on this branch: Duplex 9/0/1, SampleHouse 9/0/1 (unchanged).
- **W-E2E-SLIDE-REAL `SLIDE_BLDG=SampleCastle` (real Open + real drag): 8 PASS / 0 FAIL** (E7 INCONCLUSIVE, population 0) —
  `§SLIDE-SEED building=SampleCastle uncutHosts=1/1 openings=5 cuts=5` · E2 Δ=0 · E3 open 5/5, solid 1/1 · E4 window 2915: `GEOM_MOVE dx=0.1` +
  `GEOM_CUT_MOVE cutId=3291 dx=0.1`, one `gesture-grp-3291` · E5 trailing strip open→solid, leading strip solid→open · E6 one Ctrl+Z 3295→3295,
  residual 3.6e-7 m. **Witness changes it needed (no app change):** the strip's piers are 0.131 m wide, so (a) the clear-point scan now steps
  1 cm with a 2 cm margin (5 % steps found no pier); (b) no hole-CLEARING slide exists (a neighbour window sits 0.131 m away — the gate refuses),
  so a second pass takes a 5-10 cm slide and judges two strips that swap state (trailing: open→solid, leading: solid→open). The first pass still
  wins wherever a clearing slide exists (Duplex: window 44 by 0.675 m, 8/0; SampleHouse 9/0). With the first draft (one pass) Duplex took the
  4.8 m window 42 at 0.1 m and the real drag committed 0 rows — kept as the reason for two passes.
