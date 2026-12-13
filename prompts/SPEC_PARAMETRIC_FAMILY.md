<!-- Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com> · SPDX-License-Identifier: MIT -->
# ⚠ DO NOT REMOVE — SPEC_PARAMETRIC_FAMILY: a harvested part becomes a parametric family (the long-march concept wall)

```
SCOPE: give a placed, harvested component (GEOM_INSERT with a real mesh) parameters that drive its geometry NON-UNIFORMLY under
rules taken from the mesh itself: a door made wider keeps its frame section, its leaf widens, its opening follows. Spike = §0
(Duplex doors, instance w= / h=). Read the log after every run; an exit code is not evidence. Spec before code; witness RED on main.
Owner: BIMCompiler prompts/MODELLER_MASTER.md §LONG-MARCH PRIORITY (2026-12-13). Answers given 2026-12-13: door first; instance
parameters only for the spike (a new size as a new TYPE row = "Duplicate type" comes after viability).
```

## §0 The abstract rule (class-blind) — owner 2026-12-13: *"Will it devise an abstract method that is applicable to other families?"*
**Yes, and it never reads a class name.** A family here is a real mesh + per-axis STRETCH PLANES derived from that mesh:
1. **Local frame.** The insert's own local mesh (the registered real mesh is axis-aligned and centred: measured on all 14 Duplex doors).
   Axes by role, from the mesh bbox only: `h` = local z; `w` = the longer horizontal local axis; `d` = the shorter one.
2. **Stretch plane per axis.** The mesh's distinct vertex coordinates on that axis (≤ 1e-4 m apart = one plane). The stretch plane `s`
   lies in the vertex-free GAP that contains the bbox centre. Vertices on one side keep their place relative to that side's outer face;
   the gap stretches. No gap through the centre → that axis is NOT a parameter (`family-no-plane`).
3. **Prismatic check (honest or refuse).** Every triangle that crosses `s` must have a normal ⟂ the axis (|n·axis| ≤ 1e-3 of |n|):
   then stretching moves no face off its plane — only faces that run along the axis get longer. Otherwise `family-oblique-band`
   (a curved/sloped region would be distorted): refused, named, never a distorted mesh.
4. **Map.** `w`: grows symmetrically about the placement centre (vertices beyond `s` +Δ/2, before `s` −Δ/2) — Revit's door
   centreline. `h`: grows from the base (beyond `s` +Δ, before unchanged) — the sill stays on the floor. A value whose gap would
   reach ≤ 0 is refused (`family-too-small`, names the kept bands' sum).
5. **Evidence from siblings** (when the source model holds the same design at other sizes): the planes before `s` must be identical
   and the planes beyond `s` shifted by exactly Δ — logged `§FAMILY-SIBLING`, never faked when no sibling exists.

**Measured census, the rule as written, class-blind** (`scratchpad flex_census.py` on Duplex_extracted.db, one design per class+name;
`all3` = all three axes pass, `any` = some):
| class | all3 | any | none |
|---|---|---|---|
| IfcDoor | 4 | | |
| IfcWindow | 5 | 1 | |
| IfcFurnishingElement | 12 | 1 | |
| IfcBeam / IfcSlab / IfcStairFlight / IfcFooting / IfcWallStandardCase | all | | |
| IfcFlowFitting / IfcFlowController (round) | | 2 | 7 |
| IfcRailing | | 1 | 1 |
Round MEP parts are refused, as rule 3 intends. **Not covered by this rule kind:** parts whose COUNT of pieces changes with size
(more glazing bars, more balusters, more treads) — that is the existing `GEOM_ARRAY formula` rule (`bonsai_kernel_worker.js`), a
second family rule kind, specified after viability.

**Measured planes (Duplex, local, from the min corner, m):**
| design | w axis | h axis |
|---|---|---|
| Single-Flush 0762 x 2032 | 0, 0.076, 0.838, 0.914 | 0, 2.032, 2.108 |
| Single-Flush 0864 x 2032 | 0, 0.076, 0.940, 1.016 | 0, 2.032, 2.108 |
| Single-Flush 1250 x 2010 | 0, 0.076, 1.326, 1.402 | 0, 2.010, 2.086 |
| Single-Glass 0813 x 2420 | 0, 0.076, 0.178, 0.787, 0.889, 0.965 | 0, 0.102, 2.318, 2.420, 2.496 |
So the frame is 0.076 on every size; 0762 → 0864 moves exactly the planes beyond the gap by 0.102 (sibling evidence, rule 5);
the glass door keeps its 0.102 stiles and rails and stretches the glass — what Revit's family does.

## §0.1 The spike — W-FAMILY-FLEX on a Duplex palette / copy-into-wall door
**User-visible.** Select a placed door (palette or Copy into wall). The Properties panel lists `Width (overall)` and `Height (overall)`
with source `mesh`. Type `w=1.016` (or `h=2.2`) in `#dim-param`, Enter: the door widens, frame unchanged, the hole widens with it.
**Op design — no new op type.** `GEOM_PARAM {parent: insertFid, path: 'w'|'h', value}` (the §3 row of SPEC_DESIGNER_PARITY), one row,
one Ctrl+Z. `w`/`h` = the OVERALL local size (the mesh bbox): the same quantity the IFC writer already writes as OverallWidth /
OverallHeight (`dxf2ifc.js openingAttrs`, from the body's bbox) — so the typed value and the exported value are one number.
- **ONE owner of the rule:** `modeller/family_flex.js` (new, pure, triple-export, node-testable): `analyse(positions, indices)` →
  `{axes:{w,h,d}: {k, s, lo, hi, ok, reason, crossing}}`, `flex(positions, plan, {w,h})` → new positions + bbox, `mapCoord(plan, axis, v, Δ)`.
- `designer_param.js` (the one owner of parameters): `GEOM_INSERT` leaves the `target-crafted` refusal only when `family_flex.analyse`
  passes for the path; paths `w`, `h`; `effective()` reports `src: mesh`; `resolve()` hands the fold `parameters.flex = {w, h}`.
- **Fold:** `bonsai_library.foldInsert` applies `flex` on the LOCAL geometry, where GEOM_SCALE PATH B already does (before `place()`),
  so placement / yaw / seat / moves compose unchanged (w is centred, h keeps zmin: the bbox the seat reads stays consistent).
- **Opening follows:** the door's tied cut (`GEOM_CUT` with `slide.fillingFid` = the door, the planner's own tie) resolves its void
  through the same map in world coordinates (door yaw a multiple of 90°, else `family-oblique`: the void is a world box). A cut moved
  or resized by `GEOM_CUT_MOVE/RESIZE` is mapped after those overrides. A door that fills a host WITHOUT a cut row (its opening baked
  into the wall, e.g. a seeded resident door) is refused `family-opening-baked` (the hole would stay behind).
- **Fit checks** (the planner's own, reused): the new void stays inside its host (`off-wall`) and overlaps no other active cut of the
  host (`overlaps-opening`); the new top stays below the host's top (`opening-above-top`).
- **Touch set:** `GEOM_PARAM` on an insert touches the insert + the host of its tied cut.
- **IFC:** a flexed insert is written from its flexed mesh, never from the source shape (`_srcWhy` → `flexed`, counted in `§IFC-SRC-SHAPE`);
  OverallWidth / OverallHeight read back = the typed values (≤ 1e-4).
**Refusals** (`§PARAM-REFUSE reason=…`, 0 rows): `family-no-plane`, `family-oblique-band`, `family-too-small`, `family-oblique`,
`family-opening-baked`, `family-cut-edited` (its opening was resized by hand: `GEOM_CUT_RESIZE`; a slid opening, `GEOM_CUT_MOVE`, is a
translation and composes), `family-opening-misfit` (the opening does not span the stretch planes, so the map would move the wrong faces),
`off-wall`, `overlaps-opening`, `overlaps-filling` (added while building: the frame is wider than the hole, so two doors' frames can meet
while their holes do not — Copy into wall's own rule), `opening-above-top`, `value-unchanged`; `target-crafted` stays for `d` and for an
insert with no real mesh. **Amends SPEC_DESIGNER_PARITY §3** ("Inserted crafted components take no GEOM_PARAM"): they take `w` / `h` now,
under this rule; W-PARAM-EDIT's `target-crafted` probe moved from `h=2.5` to `d=0.3`.

**Witness W-FAMILY-FLEX** (issue: *"a harvested door cannot be resized without distorting its frame: the only size change is GEOM_SCALE,
an axis stretch"*). Node part `modeller/tests/witness_family_flex.js` (the Duplex DB's own meshes) + page part (real Open / palette / typed Enter):
- **F0-RED** (both builds): the nearest existing row, `GEOM_SCALE` fy = 1.016/0.914 on the 0762 door, changes the frame band 0.076 → 0.0845
  (measured on the folded mesh) — so a non-uniform rule is needed. On main the typed `w=` is refused `target-crafted` (page, RED).
- **F1** each frame band's size unchanged (≤ 1e-4): the planes before / beyond `s` keep their distances to their outer face.
- **F2** the gap (leaf) = w − Σ kept bands (≤ 1e-4); vertex count, index buffer byte-identical (topology unchanged).
- **F3** the opening box = the source opening box with the same map (each face moved by the map, ≤ 1e-4); a ray through the new hole edge passes.
- **F4** one GEOM_PARAM row; Ctrl+Z restores the door's positions byte-exact and the hole's box; Ctrl+Y re-applies.
- **F5** every refusal from a real input, 0 rows; `family-oblique-band` on a measured round part (a Duplex IfcFlowFitting) in node.
- **F6** sibling evidence: 0762 flexed to w = 1.016 (0864's overall) vs the 0864 mesh in the 0864's frame: w and h planes identical (≤ 1e-4);
  the d axis compared and its difference REPORTED (measured: 0762 leaf plane 0.076, 0864 at 0.098 — the leaf sits on the other face).
- **F7** export: IfcDoor OverallWidth / OverallHeight = typed values; the body is the flexed mesh (its bbox = w × h).
- **PAR** after each committing step the incremental scene equals a cold replay per fid.
- cost: `§FAMILY commit ms= touched=`; `§FAMILY-ANALYSE fid= axes= ms=`.
**Viable =** F1–F5 green on Duplex doors. Then windows (P2 of SPEC_PALETTE_LIBRARY), then "Duplicate type", then the array rule kind.

### §0.1 RESULT 2026-12-13 — the spike BUILT (bim-ootb `feat/parametric-family`)
**What was built:** `modeller/family_flex.js` (new, pure, lazy with `designer_param.js` through `Bonsai.paramLib()`, precached: one visit = whole
Modeller offline); `designer_param.js` (`checkFamily`, `familyOf`, `familyVoid`, `paramTouch`, rows / parse / editable for inserts; the row carries
`mesh: {k, ext, s}`); `bonsai_library.foldInsert` flexes the local real mesh before placement; `bonsai_kernel._foldInsertNoting` folds an insert
RESOLVED (`_foldIncremental` and the full fold pass their ops); `bonsai_kernel_worker.js` a cut's `_pk` re-keys its host; `_touchHost` GEOM_PARAM
w / h → the insert + its openings' hosts. A placed component's selection loads the parameter owner (not page open). Cache v399.
**Found while building (each caught by the witness, not by reading):** (1) the hole followed but the door mesh did not — the host-side insert
fold got the raw row (F2 caught it; F1 had passed on an unchanged mesh, so F1 now prints NO-OP INCONCLUSIVE when the size did not change);
(2) a door widened into its neighbour's FRAME while the holes stayed apart was accepted → `overlaps-filling` added.
**W-FAMILY-FLEX node** (`modeller/tests/witness_family_flex.js`, Duplex's own meshes): **30 PASS / 0 FAIL** — F0-RED GEOM_SCALE turns the 0762
frame 0.076 → 0.0845; F1 / F2 on all 4 door designs (frames, stiles and rails kept to 1e-4, gap = size − kept, topology same, depth same); F5 6 / 6
round fittings refused; F5b the prismatic check fires on real meshes (167 axes in Duplex, first: the skylight's h, 16 of 32 crossing faces sloped);
F6 0762 flexed to 1.016 = the 0864's planes on w and h exactly; d reported (leaf plane 0.076 vs 0.098: the leaf sits on the other face).
**W-FAMILY-FLEX page** (`modeller/tests/witness_family_flex_page.js`, real Open / Wall / Copy into wall / click / typed Enter / Ctrl+Z / export):
**main `origin/main`: 8 PASS / 16 FAIL** (every w= / h= refused `target-crafted`) → **branch: 24 PASS / 0 FAIL**. Door = Duplex
M_Single-Flush 1250 (1.402 × 2.086) copied into a drawn wall: w 1.402 → 1.602, h 2.086 → 2.186: frame bands [0, 0.076] / [0.076, 0] kept, centre
17.5 and base kept, 166 vertices; a ray at the new hole edge solid → open, above the old top solid → open; Ctrl+Z ×2 byte-identical, Ctrl+Y ×2
back; 7 refusals from typed input, 0 rows each; export IfcDoor OverallWidth 1.602001 / OverallHeight 2.186; PAR 0 of 201 fids differ at all 6 steps.
Cost: `§PARAM commit … ms=63–66 touched=2` (the door + its wall).
**Re-run set (branch, one browser witness at a time):** W-PARAM-EDIT 38 / 0 (its target-crafted probe now `d=0.3`) · W-TYPE-EDIT 60 / 0 ·
W-PALETTE extract 21 / 0 (+1 INC, as before) and page 11 / 0 (offline part included) · W-INSERT-OPENING (node) 5 / 0 · W-E2E-INSERT-OPENING 7 / 0 ·
W-FOLD-INCR-PARITY Duplex 115 / 0, SampleCastle 115 / 0 · W-CLIPBOARD 6 / 0 · W-BOOT-WEIGHT 22 / 0 · W-DELETE-HOST 8 / 0 · W-RELOAD-FOLD 6 / 0 ·
W-WALL-DRAW 23 / 0 · W-CLASSED-OPS 21 / 0 · W-DESIGNER-CHAIN PART=2 Duplex 27 / 0 · W-LINK-RIDE with a main-recorded BASELINE 7 / 1: the one red,
L2 "old log … riderRows=0", fails identically on untouched main (main no longer writes rider rows, so the claim judges nothing): pre-existing,
not this change. `gen_manifest --check` exit 0 (v399); eslint 0 errors on the touched files.
**Viable (spec's own bar: F1–F5 green on Duplex doors).** Next per §0.1: windows (P2 of SPEC_PALETTE_LIBRARY), then "Duplicate type" (a new size
as a type row), then the array rule kind (counts that change with size). The film's must-NOT-claim line on parametric families
(SPEC_DESIGNER_PARITY §6) is the owner's to change.
