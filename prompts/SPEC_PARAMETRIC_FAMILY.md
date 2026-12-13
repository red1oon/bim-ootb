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

## §0.2 Family TYPES — "Duplicate type" and "edit the type, every door follows" (owner 2026-12-13: "Proceed till done, ready for film")
**User-visible (Revit's Edit Type → Duplicate, on our terms):** select a placed door that has a type (palette) or none (Copy into wall).
In the type field `#dim-type` type `new=Flush 1000` + Enter: a NEW door type named so, holding the door's CURRENT size (w / h), and the door
moves to it — one gesture, one Ctrl+Z. Then `w=1.1` in `#dim-type` (on any door of that type) = ONE `GEOM_TYPE_OVERRIDE` row: every door of
the type that does not state its own size follows, frames kept, holes following. `#dim-retype` lists the types of the SAME mesh only.
**Op design (no new op type):**
- Component types (`GEOM_TYPE kind:'component'`, cls IfcDoorType / IfcWindowType) take type-level `w` / `h`. A `GEOM_TYPE_OVERRIDE {parent: key,
  path: 'w'|'h', value, mesh}` carries the measurement like the instance row. Precedence (§3/§4's, unchanged): type < type override < instance
  `GEOM_PARAM`. A `GEOM_PARAM {path, value: null}` = "follow the type again" (Revit's reset): the instance's own value stops counting.
- Duplicate = ONE gesture: `GEOM_TYPE {cls, kind:'component', name, params: the source type's params (or, untyped, {realGeomHash, ifc_class})
  + w / h = the door's current effective size + flexMesh, source: {duplicateOf: key | 'instance #fid'}}` + `GEOM_RETYPE {parent: fid, typeRef}` +
  a `null` GEOM_PARAM per path the door stated itself (its size now lives on the type, so the next type edit moves it).
- `familyOf(fid)` (the one owner) = type w / h (with its mesh) ⊕ the instance's latest non-null rows. The fold, the opening map and the
  touch set read it; a type row's touch set = its instances + the hosts of their openings.
- Retype among component types only when their `realGeomHash` is the instance's (`type-mesh-differs` otherwise: changing the design is the
  REPLACE verb, not built). Type edit checks EVERY follower with the §0.1 checks; one refusing door refuses the whole row, named.
- IFC: unchanged writer — the new type is one more IfcDoorType over its doors; each IfcDoor carries its flexed OverallWidth / OverallHeight.
**Refusals added:** `type-mesh-differs`, `no-type-name` (`new=` empty), `type-name-taken` (a type of this model already has that name).
**Witness W-FAMILY-TYPE** (`modeller/tests/witness_family_type.js`; issue: *"a door size cannot be shared: a new size is per door, and editing
one door's type cannot move the other doors"*), Duplex, three palette doors of one type in a drawn wall (D1, D2, D3):
- **T1** `new=Wide door` on D1 → ONE gesture: 1 GEOM_TYPE (name, w / h = D1's size, duplicateOf) + 1 GEOM_RETYPE; D1 unchanged on screen (hash).
- **T2** `w=` on D1's NEW type → ONE GEOM_TYPE_OVERRIDE; D1 flexes (overall w = typed); D2 / D3 (old type) byte-identical.
- **T3** retype D2 to the new type (`#dim-retype`) → D2 takes the type's size; its hole follows (ray at the new edge open).
- **T4** `w=` again on the new type → D1 AND D2 follow (both widths = typed, frames kept), one row; D3 untouched.
- **T5** an instance `w=` on D2 wins over its type; `h=` on the type still moves D2's height (per path precedence).
- **T6** Ctrl+Z through T5…T1 restores every door byte-identical at each step; Ctrl+Y back.
- **T7** refusals, 0 rows: a type `w=` that would push ONE follower off its wall (named by fid); `new=` empty; a duplicate name.
- **T8** export: two IfcDoorType (the source + "Wide door"), IfcRelDefinesByType over the right doors, each IfcDoor's OverallWidth = its size.
- **PAR** incremental = cold replay after every committing step. RED on main: `new=` is refused (`type-param-not-editable`).

## §0.3 The film's claim check — W-DESIGNER-CHAIN PART=3 (film Part III "The Great Wall"; owner 2026-12-13 "ready for film")
One real-user run the film follows, on the film rig: Duplex opened, Palette ▸ Add types, Clear, then in the NEW model the palette wall type
(rectangle), two doors of ONE palette door type (chosen by rule: a design the model holds in two widths at one height, D the narrower, S the
wider), and one palette window type. Beats ↔ claims: **F1–F3** w= on D1 (frame planes kept, w typed, hole ray solid → open) · **F4** Ctrl+Z
byte-identical, Ctrl+Y · **F5** w=0.1 refused `family-too-small` · **F6** D's stored mesh flexed to S's width lands on S's planes (the source
model's own other size) · **T1–T4** new= / w= on the type / retype D2 / w= again (both follow) · **window** w= and h= (frame kept on both axes,
hole follows on both: P2 of SPEC_PALETTE_LIBRARY) · **export** IfcDoorType = the duplicate (both doors moved to it; the writer writes used types only), each IfcDoor / IfcWindow Overall size = its size · **signed**.
Phase A only (no offline phase in Part III). The film's sentences cite these `§FAM-*` lines; nothing else of Part III is claimed.

## §0.4 Not only doors — furniture of an opened model (owner 2026-12-13: "You decide what we can do cheaply before film")
**Decided (cheap, no new code):** the rule is class-blind and accepts Duplex furniture 12/13 (node census); an insert with no host and no opening
needs no opening map. Proved on the OPENED Duplex in W-DESIGNER-CHAIN PART=3 before Clear: **§FAM-OTHER** one IfcFurnishingElement (the first by
id whose `w` the app's own `checkFamily` accepts — a rule pick, never a name), `w=` + 0.2 typed in `#dim-param`: ONE GEOM_PARAM; every plane either
stays or moves by exactly Δ, in one step (orientation-free); overall w = typed; vertex count unchanged; Ctrl+Z byte-identical. Claim F16.
**Tried and dropped (measured, not chased):** a structural part. Duplex as the Modeller opens it (its ARC seed) holds NO IfcBeam / IfcColumn /
IfcMember / IfcFooting insert with its own registered mesh — zero candidates — so structure is not claimed in Part III.
**Not cheap, left for after the film (named on its honest card):** the count rule (railings, curtain-wall mullions, stair treads), round parts
(fittings: a diameter rule), palette listing of furniture / columns / beams (SPEC_PALETTE_LIBRARY P4 / P5), visibility and material parameters, nesting.

### §0.2–§0.4 RESULT 2026-12-13 (bim-ootb `feat/family-types`)
**Built:** component types take w / h (`TYPE_CLS` IfcDoorType / IfcWindowType over GEOM_INSERT, `TYPE_EDIT` w / h / name, the override row carries
`mesh`), `familyOf` = type ⊕ instance (a `null` instance row = follow the type), `duplicateType` (`new=` in `#dim-type`, ONE gesture TYPE + RETYPE
+ null rows; `Bonsai.nextOpId` exposed for it), `checkTypeFamily` (every follower checked as it will be, one refusing door refuses the row, named),
retype among types of the SAME mesh only (`type-mesh-differs`), `typesFor(…, fids)` filters by mesh, touch sets add the openings' hosts; the
type field shows for any placed component with its own mesh.
**Found by the witnesses while building:** (1) a syntax slip in the new code (a comment ate a statement) — W-FAMILY-TYPE's page load failed, the
type field never showed; (2) a door sized only by its TYPE widened but its hole did not (the cut resolve ran only when instance rows existed) —
found by T3's ray; **PAR (incremental = cold) passed throughout, because both paths were wrong the same way: PAR is blind to that class.**
**W-FAMILY-TYPE** (`modeller/tests/witness_family_type.js`): main **0 / 1** (no type field on a door: T1 cannot be typed) → branch **25 / 0**.
**W-DESIGNER-CHAIN PART=3** (the film's claim check, §0.3 + §0.4): **12 / 0** — Duplex: Add types; a piece of furniture of the opened model 1 → 1.2 m
(every plane stays or moves by Δ, Ctrl+Z byte-identical); Clear; the 0762 palette door ×2 into a palette-typed rectangle; w 0.914 → 1.114 (planes
[0, 0.076, 0.838, 0.914] → [0, 0.076, 1.038, 1.114], edge ray solid → open); undo byte-identical; w=0.1 refused; 0762 flexed to 1.016 = the 0864's
planes; new= / w= / retype / w= (D1 and D2 at 1.314); the 819 × 759 palette window → 1.019 × 0.859 (frame planes kept on both axes, both rays open);
export IfcDoorType "Wide 0762 x 2032mm" + OverallWidth 1.314 ×2 + window 1.019 / 0.859; signed. Cost `family-flex 57 ms`, `family-type 59 ms`.
Structure tried and dropped (§0.4): no structural insert with its own mesh in the opened Duplex.
**Re-run set (this branch):** W-INSERT-OPENING 5/0 · W-PALETTE extract 21/0 (+1 INC as before) + page 11/0 · W-PARAM-EDIT 38/0 · W-TYPE-EDIT 60/0 ·
W-E2E-INSERT-OPENING 7/0 · W-FOLD-INCR-PARITY 115/0 ×2 · W-CLIPBOARD 6/0 · W-BOOT-WEIGHT 22/0 · W-DELETE-HOST 8/0 · W-RELOAD-FOLD 6/0 · W-WALL-DRAW
23/0 · W-CLASSED-OPS 21/0 · W-DESIGNER-CHAIN PART=2 27/0 · W-FAMILY-FLEX node 30/0 + page 24/0 · W-DESIGNER-CHAIN PART=1 20/1 → the red (B: 3 app
files ERR_ABORTED in the offline phase) re-run PHASES=B: main 9/0, branch 9/0 (a one-off) · W-LINK-RIDE L2 red as on main (pre-existing).

## §0.5 The family is SEEN — members highlighted (owner 2026-12-13: "Ok as long the set family members are highlighted to user to appreciate")
**User-visible:** select ONE door or window that has a component type: every OTHER element of that type lights up amber (tint + outline), beside
the blue of the selection; the click's status line adds `· type "<name>": N other member(s) highlighted` (the click owns the line; a repaint never
writes it — measured: a repaint-written line was overwritten by the click's own message). After a type edit (`w=` in the type field, the selection
kept) the members that just followed are the ones lit. Select an untyped door, a wall, or several elements: no family set.
**Design (one owner of selection paint):** `_paintSel` gains a third tier. Members = `DesignerParam.index(ops).inst.get(key)` of the selected
element's type when that type is `kind:'component'` (doors / windows; drawn wall types are not lit: a scope choice, to keep every existing
selection witness unchanged), minus the selection, active rows only. Emissive `0x4a3200`, outline `0xffb74d` through the same
`_syncSelOutlines` cache. `§FAMILY-SET sel= type=#key "name" members=[…]` when the set changes; `window.__familySet` (witness oracle).
**Witness:** W-FAMILY-TYPE **T9** (after T4: D1 selected → D2 is lit: in `__familySet`, emissive amber, outline amber; D3 (untyped) is not;
D3 selected → no set) and W-DESIGNER-CHAIN PART=3 **§FAM-SET** (the film's type beat: the doors of the type are lit when the type edit lands).

### §0.5 RESULT 2026-12-13 (bim-ootb `feat/family-set-highlight`)
**W-FAMILY-TYPE T9 ✅ → 26 / 0**: D1 selected → `__familySet` {type "Wide door", members [D2]}; D2 emissive 0x4a3200 + outline 0xffb74d; D3 (untyped) 0 /
no outline; the click's status line "· type "Wide door": 1 other member highlighted"; D3 selected → no set. **W-DESIGNER-CHAIN PART=3 13 / 0** (+§FAM-SET:
right after the type edit the other door of the type is lit). Found on the way: a status line written by the repaint was overwritten by the click's own
message → the click now owns the line. Re-run (selection paint changed): W-E2E-SELOUTLINE 5/0 · W-E2E-SEL-TINT-REFOLD 9/0 · W-FAMILY-FLEX page 24/0 ·
W-PARAM-EDIT 38/0 · W-TYPE-EDIT 60/0 · W-BOOT-WEIGHT 22/0 · W-FOLD-INCR-PARITY Duplex 115/0 · W-DESIGNER-CHAIN PART=2 27/0.

## §1 The COUNT rule kind — a part whose pieces multiply as it grows (Part IV, owner 2026-12-13: railing first, count from the pitch)
**Owner, decided 2026-12-13:** the railing first; `w=` stretches the rails by the §0 rule and re-derives the count = the pieces that fit at the
SOURCE pitch, end gaps as measured; new pieces are COPIES of the source piece, never invented geometry; class-blind like §0. "Fixed number,
pitch stretched" is a later switch, not this work. Handoff: BIMCompiler `prompts/MODELLER_MASTER.md` §PART-IV HANDOFF.

**Measured first (2026-12-13, this branch; probes over the shipped extracted DBs, `buildings/<B>_extracted.db`):**
- **The Duplex "1100mm Guard Rail" is a STAIR rail, not a straight one.** Its 57 balusters are TWO runs: 29 (0.025 × 0.025 × 1.016) that step
  (0, 0.125, **0.0969**) — up the stair — and 28 (… × 1.06) that step (0, 0.125, 0) — the level landing run; its rail is ONE connected piece
  holding both a sloped handrail (y −2.139 → 1.62, z −1.80 → 1.10) and a level top rail (y −1.859 → 1.666). The handoff's "57 at one pitch"
  merged the two (the census grouped by shape, not by line). Stretching that part along y would re-slope the handrail: the §0 prismatic check
  refuses it (`family-oblique-band`), with or without a count rule. Both Duplex guard rails (2 instances, 2 meshes) are this shape.
- **A level guard rail exists among the public residents: Clinic "Railing:1100mm Guard Rail:419500"** (mesh `568e0565501c07fa`, yaw 0,
  in `modeller/Clinic_ARC.db`): one level top rail 1.624 m + 15 balusters 0.0196 × 0.0198 × 1.06 — 13 of them a run at **0.120 m** (12 equal
  steps) and one more at each end off the pitch (0.0515 and 0.1075 away: end posts). This is the spike's case.
- Census of the rule as written below (every distinct mesh): **Duplex 835 meshes, 6 hold runs** (4 guard rails / sofas — every one already
  refused on that axis by §0, so no accepted plan changes); **Clinic 9,230 meshes, 43 hold runs; exactly ONE accepted plan changes: the
  level guard rail's `w`** (s 0.0548 → 0.0228, the gap now through the rail once the balusters are set aside). Doors, windows and furniture:
  no accepted plan changes, so §0's claims stand.
- ⛔ **Owner (film, not code):** Part IV's railing on screen is Clinic's level guard rail (proved by the rule) — Duplex has no level railing.
  A stair rail that grows ALONG ITS SLOPE (more treads' worth of balusters, the handrail extended on its own line) is a different rule
  (the pitch is a 3-D vector; the rest must move along that vector, not along y): not built. Say which the film wants; the spike proceeds on Clinic.

**The rule (one owner: `modeller/family_flex.js`, class-blind; never reads a class or a name):**
1. **Pieces.** The local mesh splits into connected pieces: vertices at one welded position (1e-4 m) are one; a triangle joins its corners.
2. **Run.** On an axis k: ≥ 3 pieces that are exact translated copies of one another (every vertex, from its own min corner, equal at 1e-4),
   on ONE LINE (their min corners equal on the two other axes) at ONE PITCH P along k (consecutive steps equal ≤ 1e-4). Runs are found on `w`
   first, then on `h` among the pieces left. A sloped run (its step has a second component) is NOT a run along any axis: it stays in the rest.
3. **Bounded.** A run counts only when the REST of the part (every piece not in a counted run) spans it on its axis (rest min ≤ first piece's
   min, rest max ≥ last piece's max): the rest then defines the overall size, so the typed size is the new overall size. An unbounded run
   stays in the rest (logged in `analyse().dropped`), and the §0 rule judges it like any other piece.
4. **The rest stretches by §0**, judged on the rest only: its planes, its vertex-free gap through the centre, its prismatic check. The run's
   pieces are set aside on THAT axis only (on the other axis they are mapped like any vertex, e.g. `h=` makes balusters taller by §0).
5. **The count.** With the §0 map f of the new size: the run is laid again from f(first piece's min) at the source pitch P, as many copies
   of its FIRST piece as fit before f(last piece's min): n' = ⌊(f(last) − f(first)) / P⌋ + 1. So the start gap is kept as measured and
   the end gap = measured + a remainder < P (Revit's "justify: beginning"). The rest's end pieces (posts) ride their side as in §0.
   The part keeps its type and everything else; only vertex and triangle counts change (by (n' − n) × the piece's).
6. **Refusals** (`§PARAM-REFUSE`, 0 rows): everything §0 refuses, plus `family-count-too-small` — a size whose run would keep fewer than 2
   pieces (a span below one pitch); the message names the least size (ext − span + P).
**Op design — none new.** `GEOM_PARAM {parent, path: 'w'|'h', value, mesh: {k, ext, s, count: [{n, P}]}}` — the §0.1 row, carrying the run it
was made against. Ctrl+Z = one row. Types (§0.2) carry it unchanged (component types are doors / windows today; a railing is untyped).
**Fold:** `bonsai_library.foldInsert` takes `flex()`'s own `indices` when it returns them (the topology changed), logs
`§FAMILY-COUNT fold fid= w n N→N' pitch= verts=`. **IFC:** the flexed insert leaves as its folded mesh (triangles), as §0.1.
**Placeable (P7 of SPEC_PALETTE_LIBRARY is "a new parametric tool each, L"; the smaller route wins):** Copy / Paste of the model's own railing
(`clipboard.js` copies GEOM_INSERT rows and their GEOM_PARAM rows already) — the pasted copy takes `w=` by the same rule. Nothing new built.

**Witness W-FAMILY-COUNT** (issue: *"a railing made longer stretches the gap between two balusters instead of adding balusters: the §0 rule has
no notion of repeated pieces"*).
Node part `modeller/tests/witness_family_count.js` (the residents' own railing meshes; `FF_PATH=<file>` runs it against another family_flex.js,
e.g. main's, for the RED):
- **C1** Clinic level rail, w = ext + 0.5: the baluster run holds ⌊(span + 0.5)/P⌋ + 1 = 17 pieces (re-analysed off the result); and
  w = ext − 0.3 → 10; w = ext → the input unchanged (byte-identical, no new indices).
- **C2** every piece of the new run is an exact copy of the source's first baluster (shape string equal); the end posts' shape unchanged.
- **C3** pitch kept: every step of the new run = P (≤ 1e-4); start gap (run first − part min) as measured (≤ 1e-4); end gap (part max − run
  last max) ≥ measured and < measured + P.
- **C4** the rest stretched by §0: overall w = typed (≤ 1e-5); the rest's kept bands (planes before / beyond s, from their own outer face)
  unchanged ≤ 1e-4; h and d extents unchanged.
- **C6** w below the least size → `family-count-too-small` (names the least size); the least size itself is accepted with n' = 2.
- **C7** the Duplex guard rail (a stair rail) is refused on w, `family-oblique-band`, naming its crossing faces; never a distorted rail.
- **C8 class-blind on h**: the first Clinic mesh whose h holds an accepted run (a rule pick) grows by count on h too (n' as C1's formula).
- **CENSUS** `§FAMILY-COUNT-CENSUS` per building: meshes, meshes with runs, runs per axis, accepted / refused (logged, not judged).
- RED: with main's family_flex.js (`FF_PATH`), C1 reads 13 balusters at w + 0.5 (one gap widened by 0.5) → FAIL.
Page part `modeller/tests/witness_family_count_page.js` (real Open Clinic, `Bonsai.select`, typed `w=` + Enter, Ctrl+Z / Ctrl+Y, Ctrl+C /
Ctrl+V + a click, export):
- **P1** the railing (the first IfcRailing insert whose w plan holds a run the app's own `checkFamily` accepts: a rule pick) w = ext + 0.5 →
  ONE GEOM_PARAM; the scene mesh's run (FamilyFlex.analyse of its WORLD positions, local axes = world at yaw 0) holds 17 pieces at P; overall
  length = typed; `§FAMILY commit … count=13→17`. RED on main: 13 pieces (the §0 stretch accepts and widens one gap).
- **P2** Ctrl+Z → the mesh byte-identical to before (position hash + vertex count); Ctrl+Y → identical to after.
- **P3** `w=0.2` refused `family-count-too-small`, 0 rows.
- **P4** Copy / Paste: Ctrl+C on the railing, Ctrl+V, a click 3 m away → ONE paste gesture; the copy carries the GEOM_PARAM row (17
  pieces); `w=` on the COPY (ext + 0.24) → its run 15 pieces, the source untouched (hash).
- **P5** export IFC: the railing's IfcRailing body (IfcTriangulatedFaceSet) holds the folded mesh's vertex count (n' pieces).
- **PAR** incremental scene = a cold replay after each committing step.
- cost: `§FAMILY commit ms=`, `§FAMILY-ANALYSE` ms for the railing.

### §1 RESULT 2026-12-13 — the COUNT rule BUILT (bim-ootb `feat/family-count`)
**What was built:** `modeller/family_flex.js` — `piecesOf` (connected pieces, welded 1e-4), runs per axis (exact copies, one line, one pitch, ≥ 3,
bounded by the rest), the §0 plan judged on the rest only, `countOf` (n' = ⌊span'/P⌋ + 1), `check` adds `family-count-too-small`, `flex(…, indices)`
lays the run again from its first piece and returns its own `indices` when the topology changes. `bonsai_library.foldInsert` takes those indices
(`§FAMILY-COUNT fold fid= w n N→N' pitch= verts=`); `designer_param` puts the run on the row's `mesh.count` and on `§FAMILY commit … count=N→N'@P`
and the status line. Placeable: Copy / Paste of the model's own railing (nothing new built; the pasted copy carries its row and takes `w=`).
**Measured on the way:** the Duplex guard rail is a stair rail (2 runs, one sloped) — refused, named (C7); the spike's railing is Clinic's level guard
rail. Census: Duplex 835 meshes, 6 with runs, 0 accepted plans changed; Clinic 9,230 meshes, 43 with runs (w: 1 accepted / 41 refused; h: 1 accepted),
exactly one accepted plan changed (the level guard rail). W-FAMILY-FLEX node unchanged (30 / 0).
**W-FAMILY-COUNT node** (`modeller/tests/witness_family_count.js`): **main's family_flex.js (`FF_PATH`): 4 PASS / 6 FAIL** (the run split at one
widened gap, 13 → 7 + 6 off-pitch; shrinking refused `family-too-small`; no count on h) → **branch: 13 PASS / 0 FAIL** — Clinic rail w + 0.5:
13 → 17 balusters, every one the source's shape, steps 0.1200, start gap 0.0541 kept, end gap 0.1101 → 0.1301; w − 0.3: 13 → 10; w = ext: byte-identical;
the least size 0.304 m accepted with 2, 0.254 refused naming it; both Duplex stair rails refused `family-oblique-band` (48 of 96 crossing faces sloped);
class-blind on h: a Clinic switchboard's 4 stacked panels → 5 at 0.5588.
**W-FAMILY-COUNT page** (`modeller/tests/witness_family_count_page.js`, real Open Clinic): **main: 8 PASS / 4 FAIL** (P1 the run reads 7 after w + 0.5,
P3 refused `family-too-small`, P4 the copies 7) → **branch: 13 PASS / 0 FAIL** — railing #1922 w 1.624 → 2.124 = ONE GEOM_PARAM, 17 balusters at 0.12,
`§FAMILY commit … count=13→17@0.12 ms=37 touched=1`; Ctrl+Z byte-identical (1440 vertices back), Ctrl+Y; w=0.2 refused `family-count-too-small` 0 rows;
Ctrl+C / Ctrl+V + a click = one gesture (the copy + its row, 17 pieces), w=1.864 on the copy → 15, the source untouched; export: the IfcRailing body
holds the counted mesh's 1,800 points (16 MB file, 3.7 s); PAR 0 of 1,950 fids differ at every step.
**Re-run set (this branch, one browser witness at a time):** W-FAMILY-FLEX page 24 / 0 · W-FAMILY-TYPE 26 / 0 · W-FOLD-INCR-PARITY 115 / 0 ·
W-CLIPBOARD (node) 6 / 0 · W-RELOAD-FOLD 6 / 0 · W-BOOT-WEIGHT 22 / 0. `gen_manifest --check` exit 0; eslint 0 on the touched files.
**Not built (said, not hidden):** a stair rail that grows along its slope (⛔ above); runs on two axes at once (a grid of pieces: the w run wins, the
other axis maps rigidly); "fixed number, pitch stretched" (the owner's later switch); railing types (component types are doors / windows today).

## §2 THE YELLOW LADDER — (A) the family is a BOM, then (B) every rule says where it comes from
**Owner 2026-12-14:** *"Let's take on the easier but yellow path"* (no Revit, no add-in); on the BOM: *"Yes if it's better and also it's our signature"*;
on retrofitting: *"Can it be retrospective to the earlier done family set without breaking it?"* — step (A) IS that retrofit and changes no old model.

### §2.0 The family is a BOM (step A: extraction + engine sizing, ZERO behaviour change)
**BOM PRINCIPLE (BIMCompiler CLAUDE.md):** one parent, N children each with a quantity, recursive; WHAT / HOW / WHERE never merge. A harvested
family is that: parent = the part; children = its connected pieces (§1 rule 1), each with a strategy per axis and a quantity.
- **HOW = `family_flex.js` is the extractor.** `bomOf(plan, size)` reads the mesh into BOM lines `{child, qty, strategy: {w, h}, piece}`: a piece of
  a run (§1) → `REPEAT` (qty = the count laid at `size`); a piece of the rest that the axis's stretch plane crosses → `SPAN`; a rest piece wholly on
  one side → `FIXED` (it rides its side's outer face); an axis that is not a parameter → `—`. Identical lines are merged (qty summed), so
  Σ qty = the mesh's piece count. Logged per part: `§FAMILY-BOM part= pieces= lines= | <child> w:<S> h:<S> qty=<n> | …` (fold and commit).
- **Sizing CALLS the shared engine** (`viewer/bom_engine/bom_strategies.js`, not copied into `modeller/`, loaded lazily with `family_flex.js` by
  `Bonsai.paramLib()`): the stretch band's new size = `SPAN({available: size − Σ kept, edgeOffset: 0}).size`; a run's count and its copies' offsets =
  `REPEAT({available: span' + e + 0.1 mm, templateSize: e, buffer: P − e, edgeOffset: 0})` (n' = ⌊span'/P + 1e-4/P⌋ + 1, §1 rule 5, unchanged;
  the + 0.1 mm is §1's own 1e-4 m tolerance). `family_flex.js` keeps no stretch / count arithmetic of its own (W-FAMILY-BOM B3 greps for it).
- **Adapter, and the mismatches logged here (the engine's semantics are not edited):** (1) units: the engine is in mm, the families in m — ×1000 in,
  ÷1000 out; (2) the engine returns 1-D centre positions per axis — the adapter turns REPEAT's centres into copy offsets (centre − first centre), and
  SPAN's size into the band's growth Δ = size − gap; (3) a KEPT band is not the engine's FIXED: FIXED re-positions proportionally when the parent
  resizes, a kept band keeps its distance to its own outer face — the face is moved by the part's growth rule (w about the centre, h from the base:
  the WHERE), so no strategy call is made for it and the BOM line says FIXED only for "never recounted, never resized".
- **No migration (owner's retrofit guarantee):** the BOM is DERIVED at fold time from the rows that exist (GEOM_PARAM w / h, GEOM_TYPE / _OVERRIDE /
  RETYPE, the §1 count rows); no new row kind is written; old signed rows stay valid and verify unchanged.
- **The quantity is real, the export unchanged:** IFC has no schema place for "pieces of a railing" (IFC4 Pset_RailingCommon and
  Qto_RailingBaseQuantities hold no count), so nothing is written for it (no invented Pset): the export of a saved model is the same before and after.
  **Seam (not built):** `bomOf()` is what a 5D / ERP reader would take (a parent, children, quantities); the wiring is later work.
**Witness W-FAMILY-BOM** (`modeller/tests/witness_family_bom.js`, node; issue: *"a family's pieces and their counts are not a BOM: the same strategies
exist twice (the BOM engine and family_flex), and the quantities are nowhere readable"*), the residents' own meshes:
- **B1** every accepted family of Duplex and Clinic (doors, windows, furniture, railings): its BOM lines' Σ qty = its piece count; the Clinic level rail
  at w + 0.5 → a `REPEAT` line qty 17 (the count rule's 13 → 17).
- **B2 regression guard (byte-for-byte):** this build vs main's `family_flex.js` (`FF_OLD`) on the same inputs — every accepted axis of every family
  mesh of Duplex and Clinic flexed to ext + 0.2 and ext − 0.1 (and 0.5 for parts with runs): the result's positions (Float32 bytes), indices and
  counts identical, or the same refusal.
- **B3** `family_flex.js` holds no stretch / count arithmetic of its own (no `Math.floor(span`, no `size - ax.ext` growth) and calls
  `SPAN` and `REPEAT`.
**Witness W-FAMILY-BOM-REPLAY** (`modeller/tests/witness_family_bom_replay.js`, page; issue: *"a retrofit that re-derives the family's sizing could
change a model saved before it"*): `PHASE=record` on untouched main saves op-logs (Export ▸ Native .db) of: a Duplex palette door flexed (Part III's
door), a window flexed on w and h, a furniture piece flexed, a door TYPE edited with both doors following, and Clinic's railing counted 13 → 17 plus
its pasted copy at 15; each re-opened in a fresh page and its snapshot (per fid: vertex count + position hash), `§FAMILY-COUNT` counts, one Ctrl+Z /
Ctrl+Y snapshot, `verify`, and the IFC export (OverallWidth / OverallHeight per door / window, vertex count per body) stored as the BASELINE.
`PHASE=replay` (this build) re-opens the SAME files and must equal the baseline in every field. Run on main first (replay of main = baseline: RED-free).
**§2.0 RESULT 2026-12-14 (bim-ootb `feat/yl-family-bom`, step A):** `family_flex.js` `bomOf` / `bomLine`, sizing through `SPAN` (`spanGrowth`) and `REPEAT`
(`repeatRun`); `Bonsai.paramLib()` loads `viewer/bom_engine/bom_strategies.js` lazily before `family_flex.js` (a lazy site of bonsai_kernel.js listed in
modules.json, precached; `gen_manifest --check` PASS with no DEPS_REVIEW_STALE line: the new load is a lazy site, not an `importScripts` / `import` edge);
`§FAMILY-BOM` from the fold and the commit; `W-DESIGNER-CHAIN SAVE_OPLOG=<dir>` saves the chain's model (test-only). Cache v415.
**W-FAMILY-BOM (node): main 0 / 2 / 2 INCONCLUSIVE** (no `bomOf`; the old arithmetic present) **→ branch 4 / 0**: Σ qty = pieces on 165 of 165 Duplex / Clinic
families; Clinic's rail at w + 0.5 = a REPEAT line qty 17 (`§FAMILY-BOM … w:REPEAT h:SPAN qty=17 | … w:FIXED h:SPAN qty=2 | … w:SPAN h:FIXED qty=1`);
**B2 byte-for-byte = main on 636 flexes** (positions, indices, counts, refusals: 0 differ); B3 no own arithmetic, SPAN + REPEAT named.
**W-FAMILY-BOM-REPLAY (page), models saved on untouched main by W-DESIGNER-CHAIN PART=3 (13 / 0) and PART=4 (8 / 1, the known A4 SECTION red):**
record on main 4 / 0, **replay on main 13 / 0 (the baseline is RED-free), replay on this build 13 / 0** — p3_furniture (196 fids), p3_family (7 fids: the
flexed palette doors, the duplicated type, the window), p4_railing (1,960 fids; counts `fid=1922 w n 13→17`, `fid=1952 w n 13→15`): every fid's mesh hash,
the counts, the Ctrl+Z and Ctrl+Y scenes, `verify=true` and the IFC export (Overall sizes, point lists, the file's normalised hash) identical. The only
intended difference: none (no IFC place for a piece count). **Found, not chased:** on p4_railing ONE Ctrl+Y after ONE Ctrl+Z does not return the
opened scene on main either (fids 1963–1966 differ: the last gesture's rows), recorded in both baselines.
**Re-run (this build):** W-FAMILY-FLEX node 30 / 0 + page 24 / 0 · W-FAMILY-TYPE 26 / 0 · W-FAMILY-COUNT node 13 / 0 + page 13 / 0 · W-DESIGNER-CHAIN PART=3
13 / 0, PART=4 8 / 1 (A4 SECTION, known). **Deletion budget (app code):** family_flex.js +48 / −8, bonsai_kernel.js +5 / −3, bonsai_library.js +1, designer_param.js +4
(the BOM extraction is the new part; every stretch / count line it replaced is gone). Logs: `~/.cache/author_feas/designer/yellow/logs/family_bom_*`,
`bomreplay_*`, `A_*`.
### §2.0b The owner's policy this implements (2026-12-09)
 a value or kind that is not stated is inferred in a fixed order and shown yellow — (1) evidence
(measured geometry, printed sizes, the model's own data); (2) a stated method that turns that evidence into a value (a written rule with its falsifier,
logged with its basis); (3) the type's convention (a cited standard) where the evidence stops; (4) the result arrives as a YELLOW default the user
accepts or switches. No Revit, no add-in, no Revit-as-oracle (MODELLER_MASTER §REVIT-VAULT-STUDY route (c) is NOT taken: its licence question stays open).

### §2.0a Census first — what the public residents' IFCs carry (`modeller/tools/family_ifc_census.py`, IfcOpenShell 0.8.4, 2026-12-14)
| resident (schema) | doors: n · OverallWidth/Height stated · Pset_DoorCommon values | windows: n · Overall stated | lining / panel entities (via the type) · with any value |
|---|---|---|---|
| Duplex (IFC2X3, Revit) | 14 · 14/14 · Reference, IsExternal, FireRating | 24 · 24/24 | 6 door + 6 window lining · **0** |
| SampleHouse (IFC4, Revit) | 3 · 3/3 · Reference, IsExternal, ThermalTransmittance | 4 · 4/4 | 3 lining + 3 panel + 1 window lining · **0** |
| HHS (IFC2X3) | 133 · 133/133 · Reference, IsExternal | 0 | 24 lining · **0** |
| Clinic (IFC2X3, Revit) | 254 · 254/254 · Reference, IsExternal, FireRating | 58 · 58/58 | 19 + 1 lining · **0** |
| HospitalGarage (IFC4, Revit) | 9 · 9/9 | 28 · 28/28 | 5 lining + 5 panel + 4 window lining · **0** |
| Hospital (IFC4, Revit) | 440 · 440/440 | 131 · 131/131 | 40 lining + 40 panel + 17 window lining · **0** |
| SampleCastle (IFC2X3, ArchiCAD) | 205 · 104/104 · IsExternal, GlazingAreaFraction, ThermalTransmittance, FireRating | 259 · 67/67 | 12 door lining · **12**, 16 panel · **16**, 4 + 5 window · **4 + 4** |
So: OverallWidth / OverallHeight are stated almost everywhere (the w / h a user types); the lining facts that would name a KEPT BAND (LiningThickness
= the jamb / head width, ThresholdThickness = the sill) are filled only in the ArchiCAD resident (SampleCastle: LiningThickness 90 mm, LiningDepth 114,
ThresholdThickness 67; window FrameThickness 78). Revit's exporter writes them only from family parameters with those names (§REVIT-VAULT-STUDY f3):
every Revit resident has them EMPTY. Pset_*Common holds no size. Terminal is left out (its source is not a public file).

### §2.1 The rules of a part, and the evidence level of each (`family_ladder.js`, new, pure; geometry stays in `family_flex.js`)
A part's resize rules, per role `w` / `h` (§0 / §1), each with ONE evidence level and its logged basis (`§FAMILY-RULE fid= role= kind= level= basis=`):
| kind | what it says | levels it can reach |
|---|---|---|
| `stretch` | which band of the axis holds the BOM's SPAN (§0 rule 2: the vertex-free gap through the centre) | SIBLING · IFC · SHAPE · DEFAULT · CHOSEN |
| `kept` | the bands either side keep their size (frame, stiles, sill: the BOM's FIXED lines) | SIBLING · IFC · SHAPE |
| `count` | a run of repeated pieces is laid again (§1) by a strategy: keep pitch = REPEAT / fixed number = FIXED / max gap = CENTERED at a convention's count | SIBLING · SHAPE · CONVENTION · CHOSEN |
| `slope` (§2.4) | a part whose crossing faces all run along ONE sloped direction grows along it | SIBLING · DEFAULT · CHOSEN |
| `refused` | the axis is not a parameter, with the §0 / §1 reason | SHAPE (the measured reason) |
**The ladder, best first (a stated method each, with its falsifier):**
- **SIBLING** (confirmed, not yellow): the model's OWN other size of the same design. *Design* = the model's name for it: the IFC class + the text
  before the first `:` of the element name (Revit writes `Family:Type:Id`), else the whole name (ArchiCAD names the object). The rule on axis `r` is
  confirmed when this mesh flexed to the sibling's extent on `r` has the sibling's planes on `r` (≤ 1e-4 from the min face: §0.1 F6's metric); a
  count rule when the sibling's run has the same piece and pitch and the count `countOf` predicts. *Falsifier:* a sibling whose planes differ — the
  rule is then NOT sibling-confirmed and its basis says `sibling <hash> disagrees by Δ` (it keeps its lower level).
- **IFC**: the part's IFC lining data, when the file fills it: a `kept` band on `w` equal to LiningThickness on both sides (≤ 1 mm), on `h` the top
  band = LiningThickness and the bottom band = ThresholdThickness (or 0 when none is stated) → `kept` and the `stretch` it implies are IFC. OverallWidth
  / OverallHeight equal to the mesh extents (≤ 1 mm) are logged in the basis (the typed value IS the IFC value), not a level on their own.
  *Falsifier:* a stated thickness that differs from the measured band → logged `ifc disagrees`, no IFC level.
- **SHAPE**: the mesh alone leaves no alternative. `stretch`: the axis has exactly ONE interior candidate band (a gap between two planes, neither of
  them the outermost, whose crossing faces pass the §0 prismatic check). `kept`: the measured bands. `count` in keep-pitch mode: the pitch measured
  on exact copies (§1). *Falsifier:* the census §2.3 (a SHAPE rule that a held-out sibling refutes counts against SHAPE).
- **CONVENTION** (yellow): a row of `modeller/family_conventions.json` for the part's IFC class, each row citing a published standard (clause +
  source URL + what was read). **No citation, no row:** a row without `source.standard`, `source.clause`, `source.url` and `source.quote` is REFUSED
  at load (`§FAMILY-CONVENTION refused row=…`) and never applies.
- **DEFAULT** (yellow): the class-blind rule's own choice where nothing above decides it: `stretch` with SEVERAL interior candidates (the centre one
  is chosen), and `slope` (§2.4).
- **CHOSEN** (the user's, blue "you", the 2D editor's look): a switch the user made (§2.2).
A part's rules are computed once per mesh (memoised by hash, as `planFor`) plus once per sibling set.

### §2.2 Shown and switchable — the 2D yellow-marker look and model, reused
**The model** (one implementation): the rows go through `Dxf2Prep.Defaults()` — the 2D importer's register: SIBLING / IFC / SHAPE rows are
`stated(key, value, evidence)`, DEFAULT / CONVENTION rows are `assume(key, value, why, options)`, a switch is `override(key, value)` → `chosen`.
**The look:** the Properties panel's new group **"How it resizes"** (props_panel.js) uses the 2D editor's classes and colours (dxf_meta_editor.js):
a yellow row background (`dm-defrow`, rgba(245,217,10,.16)) and a yellow `default` chip (`dm-src default`, #f5d90a) for DEFAULT and CONVENTION; a blue
`you` chip (`dm-src user`) for CHOSEN; the level word in grey for SIBLING / IFC / SHAPE. Each row's title (hover) is its basis.
**The switches** (a `<select>` on the row; changing it = ONE signed row, one Ctrl+Z):
- `stretch` → any candidate band of that axis (`rule.w.band` / `rule.h.band`, value `[lo, hi]` from the min face, 1e-6 m). "Keep a band" (e.g. a
  sill) is choosing another band to stretch: the sill then keeps its size.
- `count` → `pitch` (default, the engine's REPEAT) · `fixed` (FIXED: the source number, re-positioned in proportion between the mapped first and
  last piece) · `maxgap` (only when a convention row gives a sphere for the class: the fewest pieces whose clear gap is < the sphere, placed by
  CENTERED; the engine clamps a MAX count and a sphere asks a MIN, so that count is the adapter's, the one mismatch with the engine logged here)
  — `rule.w.count` / `rule.h.count`. **BOM view:** a switch changes ONE line's strategy (which line holds SPAN; a run's REPEAT / FIXED / CENTERED).
- value `null` = back to the default (the §0.2 reset pattern).
**The row:** an element WITH a component type → `GEOM_TYPE_OVERRIDE {parent: typeKey, path: 'rule.w.band' | …, value}` (the rule is the design's:
every element of the type follows); an untyped element → `GEOM_PARAM {parent: fid, path, value}`. Precedence = §0.2's (type < type override <
instance). Duplicate type (§0.2) copies the effective rule with the size. The fold reads `parameters.flex.rule` (designer_param `resolve`), family_flex
`withRule(plan, rule)` re-derives the plan (memoised), the opening map is unchanged (w still grows about the centre, h from the base).
**Refusals** (`§PARAM-REFUSE`, 0 rows): `rule-not-a-candidate` (a band that is not a candidate of the axis), `rule-no-convention` (maxgap with no
convention row), `rule-unchanged`.

### §2.3 A score without Revit, from the residents' own data (the accuracy of the rule, and the evidence for which DEFAULTs to trust)
For every design (§2.1's key) with ≥ 2 sizes in a resident (size = the mesh's w × h extent to 1 mm), every ordered pair (A → B): flex A to B's
extents on the axes where they differ, with A's rule as the ladder would give it WITHOUT sibling evidence, and compare with B's real mesh by
F6's metric (planes per axis from the min face, ≤ 1e-4; a different plane count is a mismatch). Verdict per pair MATCH / MISMATCH / REFUSED, per
design HOLDS (every pair matches). Reported per resident and class AND per the level A's rule had (SHAPE vs DEFAULT), printed from
`§FAMILY-SCORE` lines by W-FAMILY-YELLOW. Residents: Duplex, Clinic, Hospital, HHS, SampleCastle (buildings / modeller `*_extracted.db`).

### §2.4 Coverage extended as YELLOW where §0 refuses — only where a method exists
- **Slope rule (a stair / ramp rail):** on an axis refused `family-oblique-band`, when EVERY face crossing the stretch plane (pieces of a sloped
  run set aside) runs along ONE direction v (|n·v̂| ≤ 1e-3 of |n|; v̂ = the normalised cross product of the two least-parallel crossing normals),
  the part grows ALONG v: the side of the plane that holds the HIGH end moves by Δ·v̂/|v̂ₖ| (Δ = typed − extent on the axis), the low end stays (so
  its floor contact and the seat are unchanged), every sloped member stays one straight member (its faces stay on their planes). A **sloped run**
  (≥ 3 exact copies with one constant 3-D step whose axis component ≠ 0, the step ∥ v̂ within 1e-3) is laid again from its mapped first piece at
  the SOURCE 3-D step: n' = ⌊span'ₖ / Pₖ⌋ + 1 (§1 rule 5 along the slope). Level DEFAULT (yellow; SIBLING when a sibling confirms it).
  Faces crossing in TWO directions (the Duplex 1100 mm guard rail: a sloped flight rail and a level landing rail in one piece) stay refused
  `family-oblique-band`, the reason naming both directions: one map cannot keep both.
- **Round parts** (a diameter rule): not built in this section — a method needs the profile (DXF2BIM `parametric(profile, params)`), ⛔ not decided here.

### §2.5 Witness W-FAMILY-YELLOW (issue: *"a part's resize rule is guessed from its shape and shown as a fact: the user cannot see which part of it is
evidence and which is a guess, nor switch a guess"*)
Node part `modeller/tests/witness_family_yellow.js` (the residents' own meshes; `FF_PATH` / `FL_PATH` judge another build):
- **Y1** every rule of every door / window / railing / furniture design carries a level from the five and a non-empty basis (count printed; VACUOUS
  if 0 parts judged).
- **Y2** regression: the §0.1 F6 pair (Duplex 0762 → 0864) is SIBLING-confirmed on w (their h is the same: a sibling says nothing on h), and the
  rule equals today's (the flexed planes = F6's [0, 0.076, 0.940, 1.016]).
- **Y3** levels decide what is yellow: the Duplex 0813 glass door's `w` stretch has 3 interior candidates → DEFAULT; the 0762 flush door's `w`
  → SIBLING (its 0864 sibling), and WITHOUT siblings → SHAPE (one interior candidate).
- **Y4** IFC rung: a SampleCastle door whose type states LiningThickness: its `w` kept bands vs the stated value (agree → IFC; disagree → logged).
- **Y5** switch maths (pure, no page): `withRule` on the glass door, band = the left stile → flexed w: the glass and right stile keep their size,
  the left stile grows by Δ; count `fixed` on Clinic's level rail → 13 pieces, evenly spaced; `maxgap` with the guard convention → clear gap < 0.100.
- **Y6** conventions: every row of `family_conventions.json` loads with its citation; **falsifier:** the same file with one row's `source` removed →
  that row refused at load, the others load.
- **Y7** the census §2.3, printed per resident / class / level from `§FAMILY-SCORE` lines (a measurement, judged only as "non-empty").
- **Y8** slope (§2.4): Clinic's ramp guard rail (8 posts at a 3-D step + 2 end posts, 5 sloped pipes) w + 1.0 → posts on the slope at the source
  step (every step = the source step ≤ 1e-4), count = ⌊span'/P⌋ + 1, each pipe still ONE straight member (its vertices collinear in pairs along v
  ≤ 1e-4); the low end unchanged; the Duplex 1100 mm guard rail still refused `family-oblique-band` naming two directions.
Page part (`witness_family_yellow_page.js`, W-FAMILY-TYPE's setup, the door picked by RULE: the opened model's first door whose w stretch is
DEFAULT): **P1** D1 selected → "How it resizes", the w stretch row DEFAULT with the yellow chip (#f5d90a) and row tint; **P2** w = +0.2 typed, then the
band left of the centre chosen in the row's select → ONE GEOM_PARAM `rule.w.band`; that band +0.2 and the centre band back to its source size; Ctrl+Z
byte-exact, Ctrl+Y; **P4** re-selected → CHOSEN with the blue "you" chip; **P3** a typed door (D2, `new=`; D3 retyped to it) switched → ONE
GEOM_TYPE_OVERRIDE, D2 AND D3 take it, D1 untouched; PAR after each committing step. RED on main: no ladder.
**Not built here (said):** the IFC rung in the PAGE (it needs the lining facts in the opened DB: an extractor table + resident patches); the page's
SIBLING rung reads the opened model's element names (a palette door has none: no sibling there). **Found:** on SampleCastle 4 of 13 doors' IFC lining
disagrees with the band the centre rule picks — the IFC names another candidate band; using it as the default is a behaviour change, left for after
the page has the IFC facts.
Re-run: W-FAMILY-FLEX node + page, W-FAMILY-TYPE, W-FAMILY-COUNT node + page, W-DESIGNER-CHAIN PART=3 / 4 (known red: PART=4 A4 SECTION on Clinic).
**§2 (B) RESULT 2026-12-14 (bim-ootb `feat/yl-ladder`):** `family_ladder.js` (new, pure: the ladder, `loadConventions` (no citation, no row), `designKey`,
`siblingCheck` (F6's metric), `ruleOf`; rows through `Dxf2Prep.Defaults()`), `family_conventions.json` (2 cited rows: Approved Document K 2013 ¶1.39 a / 3.3 a,
100 mm sphere; IBC 2024 1015.4, 4 in / 102 mm), `family_flex.js` (`candidates`, `withRule`; count strategies REPEAT / FIXED / CENTERED; the §2.4 slope
rule and sloped runs), `designer_param.js` (`chosenOf`, `ruleFor`, `familyRules`, `commitRule`, `ladderLib`, the page's siblings by the opened model's
names; `resolve` hands `flex.rule` to the fold), `bonsai_library.js` (the fold applies `withRule`), `props_panel.js` ("How it resizes", the 2D yellow look,
the switch select), `modeller.html` (`ctx.familyRules` / `switchRule`, the names reader), `tools/family_ifc_census.py` (§2.0a + `--json`).
**W-FAMILY-YELLOW node: main 0 / 0 / 1 INCONCLUSIVE (no ladder) → branch 12 / 0** — Y1 675 rules on 178 Duplex / Clinic parts, each a level + basis (SHAPE 392,
DEFAULT 283); Y2 0762 → 0864 SIBLING on w, flexed planes [0, 0.076, 0.94, 1.016]; Y3 glass door w DEFAULT (5 bands to switch to), 0762 SHAPE alone;
Y4 SampleCastle: 9 of 13 doors IFC-confirmed (kept bands = LiningThickness), 4 logged as disagreeing; Y5 left stile as SPAN → +0.2 there, the rest kept;
`fixed` 13 at 0.1617; `maxgap` (ADK 0.100 governs) → 14 pieces, clear gap 0.091 (the source's 0.1002 does not satisfy ADK; it does IBC's 0.102);
Y6 2 rows load, the falsifier refuses the row without a source; Y7 36 census rows; Y8 Clinic ramp rail 8 → 9 posts on the 3-D step, 5 / 5 pipes straight, low
end kept; the Duplex 1100 mm guard rail refused naming (0, 0.790, 0.613) and (0, 1, 0).
**W-FAMILY-YELLOW page: main 1 / 1 (no ladder) → branch 8 / 0** — P1 the glass door's w row DEFAULT, row tint + chip rgb(245, 217, 10); P2 w 0.965 → 1.165 then
the left stile chosen → ONE GEOM_PARAM `rule.w.band` = [0.076, 0.178], bands [0.076, 0.102, 0.809, 0.102, 0.076] → [0.076, 0.302, 0.609, 0.102, 0.076], Ctrl+Z /
Ctrl+Y byte-exact, PAR 0 / 200; P4 CHOSEN "you"; P3 `new=Yellow ladder` on D2, D3 retyped → ONE GEOM_TYPE_OVERRIDE, D2 AND D3 switched, D1 untouched, PAR 0 / 200.
**W-FAMILY-BOM (node) with this build:** 4 / 0 — byte-for-byte = main on 636 flexes, 12 flexes newly accepted by the slope rule (main refused them oblique:
the Duplex 900 mm handrails, Clinic's pipe guard rails).
**Re-run (this build):** W-FAMILY-FLEX node 30 / 0 + page 24 / 0 (F5: the 6 round fittings still refused — the slope rule does not take them) · W-FAMILY-TYPE
26 / 0 · W-FAMILY-COUNT node 13 / 0 + page 13 / 0 · **W-FAMILY-BOM-REPLAY 13 / 0 against main's saved models (the ladder changes no old model)** ·
W-DESIGNER-CHAIN PART=3 13 / 0, PART=4 8 / 1 (A4 SECTION, known) · W-PROPS-PANEL 6 / 2 here vs 5 / 3 on main (P4 falsifier + P6 opened .db red on both:
pre-existing). Cache v416. **Deletion budget (app code):** +≈420 / −34 — new rules, no code superseded: the old default rule stays the DEFAULT rung.

### §2.9 One engine: bay and baluster (step C; owner 2026-12-14: "the reason I bring it up is concern of fragmentation")
The shed's "Add a bay" (DXF2BIM_FOUNDATION_LANE §D88–§D90; the rule = the building type row's `edits.bay_repeat`) is the same idea as a railing that
counts its balusters, so it is sized by the SAME engine functions (`viewer/bom_engine/bom_strategies.js`), not by its own arithmetic:
- **The building as a BOM** (derived per plan, nothing stored; `§DXF-BAY-BOM`): the bay set = a `REPEAT` line at the measured bay pitch (qty = the bays
  after), provenance **CONVENTION** (stated by the type row, not measured); the full-length members / coverings / slab / roofs = `SPAN` lines; frames
  on grid lines and hosted fillings = `FIXED` (riding, as today).
- **Sizing:** `bay_add.js` `bayRepeat(pitch, n)` = `REPEAT({available: (n + 1)·pitch, templateSize: pitch, buffer: 0})` → the new bay's step (= the copies'
  shift and the moved side's travel, signed by the end); `spanFactor(L, step)` = `SPAN({available: L + step}).size / L` → each full-length member's
  GEOM_SCALE. The plan's tag carries the signed step (`shift`), which `modeller.html`'s bay gate reads (it no longer multiplies dir × pitch itself).
- **Unchanged:** the plan's classification, the copies through the clipboard, the cascade riders, the cost (§S8 owner), the gate, one gesture.
**Witnesses:** W-DXF-ADD-BAY B0–B10 unchanged and green (needs the private marked shed sheets through `SHED_MARKED_DIR`: never committed);
**W-BOM-ONE-ENGINE** (`modeller/tests/witness_bom_one_engine.js`, node): E1 the railing count and the bay call the same REPEAT and SPAN (an
instrumented counter on the one module object); E2 none of the old idioms (`Math.floor(span / R.P`, `size - ax.ext`, `c * R.P`, `(Lm + pitch) / Lm`,
`d = dir * pitch`, `bc.dir * bc.pitch`) remains in family_flex.js, bay_add.js, dxf_import_ui.js, tools/model_session.js, modeller.html; E3 FALSIFIER: a copy
of bay_add.js with its local stretch put back is caught by E2.
**§2.9 RESULT 2026-12-14 (bim-ootb `feat/yl-bay-bom`, step C):** `bay_add.js` `bayRepeat` (REPEAT) + `spanFactor` (SPAN) + the plan's `bom` (`§DXF-BAY-BOM`) and the
signed step in its tag (`shift`); `dxf_import_ui.js` loads the engine before `bay_add.js` and logs the BOM; `modeller.html`'s bay gate reads the tag's `shift`.
**W-DXF-ADD-BAY: main 18 / 0 → branch 18 / 0** (B0–B11 unchanged: counts, boxes to 1 mm, cost B4, gate B7, rider B3r, edited-wall copy B9, Complete B10, undo B5;
the private marked sheets read through `SHED_MARKED_DIR`, not committed); its log carries `§DXF-BAY-BOM bay … REPEAT qty=14 [CONVENTION …] | full-length members
/ coverings SPAN qty=14 | frames + hosted fillings FIXED qty=9`, then qty=15 for the second bay. **W-BOM-ONE-ENGINE: main 1 / 2 → branch 3 / 0** (REPEAT
from railing 1 + bay 1, SPAN from railing 3 + bay 1; no old idiom in the five files; the falsifier copy caught). **Deletion budget (add-bay path):** +28 / −9 —
NOT net negative: the engine loader (6 lines) and the BOM record (4 lines) are new; each of the two formulas became one call.
