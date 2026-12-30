<!-- Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com> · SPDX-License-Identifier: MIT -->
# ⚠ DO NOT REMOVE — SPEC_STAIRS: a stair drawn in the Modeller

```
SCOPE: the Stair tool of the Modeller (bim-ootb modeller/*): one straight flight between two storeys, row GEOM_STAIR.
Read the log after every run (Log Mandate). Index: bim-compiler prompts/MODELLER_MASTER.md, NEXT 3.
Owner 2026-12-27, one detail at a time, then: "decide for me, as your logic is all intuitive" (details 7 on are decided here).
```

## §0 Measured before anything was written (2026-12-27, the six building files on this disk)
| fact | source |
|---|---|
| Duplex: 2 stairs, each ONE straight flight, 0.914 m wide, 3.772 m long, rising 3.05 m; rows IfcStair + IfcStairFlight; type name "Residential - 200mm Max Riser 250mm Tread" | `Duplex_extracted.db` elements_meta, element_transforms |
| Clinic "Monolithic Concrete Stair" (the one solid concrete flight in the files): side cut = steps over a straight sloped underside; riser 0.167, tread 0.280, **0.150 m between the inner corners of the steps and the underside** | `section_geom.js sectionOf` on its mesh, cut across its width |
| The other flights (Duplex, Clinic "Concrete Pan", HHS "Massiv") are assembled of separate parts: a side cut is in parts or does not close, so they give no under-step thickness | the same cut: `section-in-parts`, `section-not-closed` |
| `element_defaults.json` already holds `stair.riser` 0.175, `stair.going` 0.25, `stair.width` 1.0 (kind: guess) | used by the drawing import (`dxf2stairs.js`) |
| Counts: IfcStairFlight Duplex 2, Clinic 7, HHS 8, Terminal 32, LTU 32, Hospital 1 | elements_meta |

## §1 Decisions
| # | decision | by |
|---|---|---|
| 1 | The first stair is ONE straight flight between two storeys. Landings, turns (L, U) and rails come later | owner "Yes" |
| 2 | The TYPE states the highest riser and the tread depth. Count = the fewest risers that keep each at or under the limit; riser = rise ÷ count, so the top lands exactly on the floor. No type: the defaults table values, YELLOW. Nobody types a step count | owner "Agree" |
| 3 | The program cuts the hole in the slab above, the size of the flight in plan, in the same action (one undo). The hole belongs to the stair. Where it cannot cut, the stair is placed and the report says so by name | owner "Agree" |
| 4 | One solid piece: steps on top, a flat sloped underside. Exported as one IfcStair holding one IfcStairFlight. Under-step thickness from the type, else a YELLOW default taken from §0 (0.15 m, one sample) | owner "Yes" |
| 5 | Two clicks: foot, then direction. The length is computed (treads × tread depth). Width from the type or the default. It rises from the active level to the next level above; with no level above the tool refuses in words | owner "Yes" |
| 6 | A stair that does not fit is PLACED AND FLAGGED, never refused, never adjusted: through a wall; foot or run off its floor; top arriving where the upper level has no floor | owner "Yes" |
| 7 | The top is bound to the level above, as a column's is: a level height edit changes the rise, and the steps are counted again by rule 2 | decided here |
| 8 | A flight has `count` risers and `count − 1` treads: the last riser steps onto the upper floor, so the solid's top is one riser below it and its length is `(count − 1) × tread` | decided here (Duplex: 16 risers, 15 treads of 250 = 3.75 m against the file's 3.772) |
| 9 | The foot click is the middle of the first riser; the flight lies half its width to each side of the line | decided here |
| 10 | Edited after, on the stair: `w=` width, `riser=` its limit, `tread=`, `waist=`, `z=` base (one stair alone). On its type ("Edit type"): the same four, and every stair of the type follows. The rise is not typed (it follows the levels) | decided here |
| 11 | A type is typed in the tool's own field: `0.2x0.25` (highest riser x tread), `0.2x0.25x0.9` (+ width); it is written as an IfcStairType with the first stair drawn with it. Stair types read from an opened file: later (assembled stairs give no clean measure, §0) | decided here |

## §2 The row and its meaning — `modeller/stair_geom.js`, the ONE owner
`GEOM_STAIR { at:[x,y], dir:[ux,uy], height, base:{z}, max_riser, going, width, waist, defaults:[names taken from the table], level, top:{level, offset}, ifc_class:'IfcStair', predefined_type:'STRAIGHT_RUN_STAIR' }`
- `count(rise, max_riser)` = `ceil(rise / max_riser − 1e-9)`, at least 2. `riser = rise / count`. `run = (count − 1) × going`.
- Side outline (s along `dir`, z up from the base): `(0,0)`, up and along each step to `(run, (count−1)·riser)`, down to the underside, back to the floor. The underside is the line through the steps' inner corners lowered by `waist` square to the slope: `z = (riser/going)·s − waist·√(1 + (riser/going)²)`; it meets the floor at `s0 = waist·√(going² + riser²) / riser`.
- The solid = that outline swept across `width`. Volume = outline area × width.
- Footprint in plan = the rectangle `run × width`.
- Refusals (nothing written): `no-rise` (no level above, or rise ≤ 0), `no-direction` (the two clicks on one point), `value-out-of-range` (a limit, tread, width or thickness ≤ 0; or the underside would not reach the floor inside the run: `s0 ≥ run`).

## §3 Built / not built (rewrite at each close)
| part | state |
|---|---|
| `stair_geom.js`: the count, the outline, the solid, the refusals | BUILT · W-STAIR S1 S2 S3 S7 |
| The row `GEOM_STAIR`: folded, undone, saved and reopened; history, outliner, labels; `w=`; `h=` refused; a level edit counts the steps again | BUILT · S6 S8 S9 |
| The Stair tool: two clicks, the true outline under the hand, the type field, the table's values named on the row (`defaults`) | BUILT · S4 S5 · W-STAIR-PAGE P1 to P4 |
| An IfcStairType written with its first stair; the next stair typed the same uses it | BUILT · S4 S10 |
| Export: IfcStair (no body) holding one IfcStairFlight (the solid; risers, treads, riser height, tread length stated) | BUILT · S10 |
| Decision 6, placed and flagged: through a wall, foot off its floor, no floor to arrive on. Said in the status line, a toast and `§STAIR-FIT`; judged on the meshes on screen | BUILT · S11. In the "What this edit did" panel, a wall and a floor by name: §3b |
| Decision 3, the hole in the slab above (§3a) | BUILT 2026-12-30 · W-STAIR-HOLE H1 to H10 · W-STAIR-PAGE P5 P6. Where the floor cannot be cut (an opened file's floor that is not a plain box) the stair stands and the floor is named |
| "Edit type": riser limit and tread on the type, every stair of it follows; the same typed on one stair | BUILT · S12 (the first run of S12 was red: the type edit was refused, the stair's own list of editable values lacked them) |
| §3c the ceiling under the floor above is opened too; §3d a drawn solid's normals face outward (the treads are lit) | BUILT 2026-12-30 · W-STAIR-HOLE H11 H12 · W-STAIR-PAGE P5b · W-STAIR S13 |
| The ModellerGuide's words and picture (BIMCompiler `docs/ModellerGuide.md`, "Stair") | WRITTEN 2026-12-30 |
| Mirror of a stair; copy and paste of a stair; rails, landings, turns; stair types read from an opened file; a beam or furniture in the flight's way flagged | NOT in this step |

The fit check's four distances are decided here, not measured: a wall counts when its plan reaches more than 0.02 m into the flight's and they share more than 0.05 m of height; a floor serves a level when its top is within 0.5 m below it and 0.05 m above it.

## §3a The hole in the slab above (decision 3) — spec, 2026-12-30
**Rule: the hole is not a shape of its own. It is the flight's plan, read from the stair on every fold.** So it cannot be left behind: whatever changes the stair (its width, riser limit or tread, its type, a level, a move, a turn, a mirror) changes the hole with no row of its own.
- **The row:** one `GEOM_CUT { parent: <floor>, stair: <stair id>, void: {c1, c2, yaw?, through:'host', k:2} }` per floor cut, in the stair's own gesture (one undo). `void` is the hole as placed; the fold replaces it. The tie is `stair`, NOT `slide.fillingFid`: that one makes a host / filling pair (a door rides its wall, goes with it when it is deleted); a stair does not ride the floor above it.
- **What it is:** `stair_geom.js hole(P, moves)`: the footprint (run x width) of the stair's effective parameters, carried through the stair's own moves in order; a quarter turn gives a plain box, any other a box with `yaw`. A motion that leaves no rectangle (a slanted stretch) returns null: the hole stays as placed, and the log says so.
- **Its height:** through the floor whatever its thickness (`through:'host'` on z, the worker's own rule for a wall's thickness).
- **When it is cut:** LAST, after every move of the floor, in world coordinates (`bonsai_kernel.js stairHoles`, beside `splitReorder`). A floor that is moved or stretched later keeps its hole over the stair, with no inverse frame to compute. Its cache key names the solid it cuts. Exception: a later row that picks an edge or a face of that floor by number (fillet, shell, draft, array): the cut then stays at its place in the log, or the numbers would mean other edges.
- **Which floors:** every floor of the level above (`fit()`'s own rule: its top within 0.5 m below the level and 0.05 above) whose plan lies over the flight's. A structural slab and its finish are both cut. A floor that already has its opening there is not.
- **Where it cannot cut** (`Bonsai.canCut` says no: an opened file's floor that is not a plain box): the stair is placed and the floor is named.
- **Deleting:** the stair takes its holes; the floor takes the cut and leaves the stair.
- **In the file:** one IfcOpeningElement + IfcRelVoidsElement per floor; no IfcRelFillsElement.
- **Not in this step:** a floor drawn, or a stair moved under another floor, AFTER the stair was placed gets no hole by itself; copy and paste of a stair.
- **Found on the way, mended (every drawing tool):** the first element drawn on a storey, or with a new type, writes that level / type row; Ctrl+Z took the row and the two lists still named it, so the next click was refused (`no-rise`, `no-target`). The lists are filled again when the log loses what they name (`designer_wall.js _dropGone`); a storey of the opened model stays chosen.
- **Witness: W-STAIR-HOLE** `modeller/tests/witness_stair_hole.js`. ISSUE: a stair led up to a closed floor.

## §3b The flags in the report panel, an element by its name (step c) — spec, 2026-12-30
**Rule: a placed stair that has something to say opens the "What this edit did" panel, and names a wall or a floor as the person knows it.** The status line and the toast pass; the panel stays until the model changes.
- **When:** after a stair is placed with at least one flag of decision 6, or with an opening cut for it. A stair that fits and cuts nothing opens no panel.
- **What it shows:** the stair in one line (risers, riser, run, the two levels) · DOES NOT FIT: one row per flag · DONE WITH IT: one row per floor opened · what was judged (how many walls and floors) · NOT checked, as a list, always: without it the record is refused, as the grid move's is (a short list of flags must not read as an all-clear).
- **NOT checked** is what `fit()` does not read (it reads walls and floors only): `stair_geom.js NOT_CHECKED`, beside `fit()`.
- **The name of an element** (`designer_wall.js _elName`, used for walls and floors alike, in the status line, the toast and the panel): its name in the opened file (`elements_meta.element_name`, read by the report's own cached reader, `edit_shapes.js metaOf`), else its own name, else the name of its type, then always `#number`. No name anywhere: the number alone. Nothing is guessed.
- **Owners:** the flags as rows = `stair_geom.js flags(F, name)` (the words moved there from the tool, unchanged) · the record = `edit_report.js placed()` (pure, holds no stair word, so the next drawn thing that is placed and flagged uses it) · the panel = `edit_report_panel.js placed()` · the page's glue = `window.__placedReport` beside the grid move's `_erEmit`, log `§PLACED_REPORT`.
- **Stale:** undo, redo or any later edit hides it, by the grid report's own rule (`_erLast` and the one `bonsai:oplog` listener).
- **Cost:** no geometry. The name reader opens the building's data once per new name asked and keeps it; `edit_shapes.js` (147 lines) loads with the Stair tool's first click, its shape modules do not.
- **Witness: W-STAIR-REPORT** `modeller/tests/witness_stair_report.js` (node) and W-STAIR-PAGE P7 to P10 (the Duplex's own wall and floors, by the file's names). ISSUE: a stair placed through a wall said so in a line that passes, and named the wall by a number nobody knows.

## §3c The ceiling under the floor above is opened too — spec, 2026-12-30
**Found by a number, not by eye:** for the guide's picture, 45 points on the treads of a stair placed under the Duplex's upper floor were looked at from straight above, with everything above that floor hidden. The stair was met first at 5. At 20 the first thing met was `IfcCovering #196` at z 2.66: the ceiling of Level 1, whole, under the slab the stair had just opened (the other 20: two walls the stair passes through, which are flagged). So #4441 opened the floor and left the stair leading up into a closed ceiling.
**Rule: the stair opens every floor of the level above AND every ceiling or floor finish between its two levels that lies over the flight.** Same hole (the flight's plan, read from the stair on every fold), same row (`GEOM_CUT` tied by `stair`), same undo.
- **What counts** (`stair_geom.js fit()`, a third kind of part, `ceiling`): a drawn slab of kind `ceiling`, or an opened `IfcCovering`, whose underside is more than 0.05 m above the level the stair stands on and whose top is no more than 0.05 m above the level it rises to, and whose plan lies over the flight's. A covering at the foot's own floor (a floor finish under the stair) is under that limit and is left alone.
- **It is never a floor to arrive on:** `floorsBelow`, `floorsAbove`, `footOff` and `topOff` read floors only, as before. `fit()` counts ceilings in `ceilings`.
- **Its word:** `ceiling` when its top is under the upper level (less 0.05 m), else `floor finish`. The word is on the cut row (`host_kind`) for the outliner, in the status line and in the report (`Opening cut in ceiling "<name>" #n`).
- **Where it cannot be cut** (`Bonsai.canCut`): the stair is placed and the ceiling is named, as a floor is (`ceiling-over-it`).
- **Decided here, not measured:** the whole plan of the flight is opened in a ceiling, also over the low steps where a person would still pass under it. It is the floor's own rule (one hole, the flight's plan), and a hole cut to a headroom line is the landing-and-headroom work that is not in this step.
- **Witness:** W-STAIR-HOLE H11, H12 (a drawn ceiling under a drawn floor: both cut, the ceiling's volume; a covering at the foot's floor: not cut; the file has the opening voiding an IfcCovering) · W-STAIR-PAGE P5b (the Duplex: from straight above, no ray to a tread point meets a floor or a ceiling first).

## §3d The treads are lit from above: a drawn solid's normals face outward — spec, 2026-12-30
**Found on the guide's frame (the one look), then by numbers:** the new stair was nearly black seen from above, with a material of `#9fb4c8`. On its mesh, 28 of the 30 tread-top triangles wind upward and carry a normal pointing DOWN. It is not the stair's: on a drawn wall, column, beam and floor 10 of 12 triangles have their normal against their winding (stair: 91 of 120). The winding is the right one: the volume the triangles enclose by winding, signed, is the solid's own (stair 0.899339 against 0.899339). The normals come from the kernel's tessellation (the vendored `occt-wasm`), which the project does not build.
**Rule: the mesh the worker hands over carries, on every vertex, a normal on the side its triangles face.** `bonsai_kernel_worker.js meshOf()` (the one place a kernel mesh is read) turns a vertex's normal when it points against the sum of its triangles' area vectors (`outwardNormals`). Positions, triangles and volumes are untouched; the count turned is in the fold's stats (`normTurned`).
- **Why it showed on a stair first:** its treads are the side faces of a solid swept sideways, and they are what one looks at; on a wall or a column the same faces are seen from the side, where the light differs less.
- **Scope:** every solid the kernel folds (drawn elements, cut boxes and layered bodies). A catalog element's real mesh does not pass there.
- **Witness: W-STAIR S13** (red on main: stair 91 of 120 against). ISSUE: a stair's steps were dark seen from above.

## §4b Results of the report panel (2026-12-30, branch `feat/stair-report-panel`, on the Ubuntu machine)
- **W-STAIR-REPORT** 10 / 0; RED control `MODELLER_SRC=<main>/modeller`: 0 / 1 (R0). A wall of a named type is said `"Brick 200" #8`, a wall with no name `#9`; a stair that fits and cuts nothing hands no record.
- **W-STAIR-PAGE** 11 / 0 on the Duplex: the panel lists the three floors opened by the file's names (`"Floor:Residential - Wood Joist with Subflooring:144800" #48`, #118, #121); a stair across wall #110 is placed and the panel says `It passes through wall "Basic Wall:Exterior - Brick on Block:138157" #110` (57 walls judged); each Ctrl+Z hides the panel (`§EDIT_REPORT stale`).
- **Unchanged and green:** W-STAIR 28 / 0, W-STAIR-HOLE 23 / 0, W-EDIT-REPORT, W-BEAM 54 / 0, W-COLUMN 24 / 0, W-BEAM-PAGE, W-COLUMN-PAGE. The change gate: `§IMPACT_GATE changed_files=6 need=9 pass=9 known_red=0 missing=0 stale=0 not_pass=0 verdict=PASS`.
- **Lines:** the app files 98 in, 24 out (the page and the worker source included). The tool's four hand-built flag sentences moved to `stair_geom.js flags()`; the panel's close button and NOT-checked foot are one function each, used by both reports.
- **#4441 (the hole) is live:** the site's `stair_geom.js` has the hash of main's (62d866473a1dba48), checked 2026-12-30.

## §4c Results of the ceiling and of the outward normals (2026-12-30, same branch)
- **§3c the ceiling:** W-STAIR-HOLE 26 / 0 (H11: floor and ceiling both cut, ceiling volume 2.817000 against 2.817000; H12: the covering at the foot whole, 2.880000; the file has one opening voiding an IfcCovering). W-STAIR-PAGE 12 / 0: under the Duplex's upper floor `cut=[48,118,121,184,185,187,196]` (three floors, four ceilings), and of 45 straight-down rays to the treads none meets a floor or a ceiling first (stair 25, walls it passes through 15, other 5).
- **§3d the normals:** W-STAIR 30 / 0 (S13: stair 136 of 136 triangles agree, wall 12 of 12, floor 12 of 12; 32 upward flat triangles all carry an upward normal). On main: 28 / 2 (stair 33 of 136, wall 2 of 12, upward normals 0 of 32).
- **The change gate on the last state:** `§IMPACT_GATE changed_files=8 need=10 pass=10 known_red=0 missing=0 stale=0 not_pass=0 verdict=PASS`. Run beside it, green: W-CUT-MOVE, W-GRIDMOVE-FOLD-PURE, W-GRID-SCALE-YAW-HARDENING, W-GRID-TILT-GUARD, W-INSERT-OPENING, W-OL-PERSIST, W-DAGEVU-SLIDE, W-SLIDE-REAL-WALL, W-DRAW-TOGETHER 20 / 0, W-FOLD-INCR-PARITY 115 / 0, W-TEAM-MODELLER 33 / 0.
- **Red, not from this work:** W-BOOT-WEIGHT B2 (`before=[0,1,1,1,0,0]`, the same on a clean main the same day) · W_RVT_CAPABILITY K3 (no row for GEOM_COLUMN, GEOM_BEAM, GEOM_STAIR) and K4. **Red, not compared with main:** W-ONE-FRAME 29 / 5, its F5 (IFC-import tables against a base tree; this change touches none of those files).
- **The guide's frame:** `modeller/tests/capture_guide_stair.js` (not a witness). It finds a place by the tool's own fit (1,824 feet tried on a 0.5 m lattice in four directions: 296 fit and have something to open), and takes the lowest of 24 cameras that sees 85 % of the tread points the best one sees (34 of 45). The place: foot [1.417, -11.26] on Level 1, `cut=[48,49,117,118,120,121,122,187]`.
- **Seen and left:** from above, 3 of the 45 rays at that place meet `IfcBeam #249` and 4 meet `IfcFurnishingElement #149`: a beam over the flight and furniture in it are in the NOT-checked list, and are not flagged.

## §4a Results of the hole (2026-12-30, branch `feat/stair-slab-hole`, on the Windows machine's WSL)
- **W-STAIR-HOLE** 23 / 0; RED control `MODELLER_SRC=<main>/modeller`: 0 / 20. Floor volume 28.170000 against 28.170000 at 0, 90 and 30 degrees; after a type edit, a move, a turn of 40 degrees, a move of the floor, a level raised to 3.6; saved and reopened; 5 openings in the file.
- **W-STAIR-PAGE** 7 / 0: under the Duplex's own upper floor the slab and its two finishes are opened (`cut=[48,118,121]`), one Ctrl+Z closes them.
- **W-STAIR** 28 / 0 (its S11 "not cut yet" now reads "cut").
- **Measured:** of an opened file's floors, those the program can cut: Duplex 18 of 21, SampleHouse 1 of 2 (`Bonsai.canCut`: plain boxes and layered bodies). The others are named, not cut.

## §4 Results (2026-12-27, local commits on `feat/stairs-straight-flight`, not pushed)
- **W-STAIR** `modeller/tests/witness_stair.js`: 28 / 0. RED control `MODELLER_SRC=<main>/modeller`: 0 / 1 (S0). The witness's volumes come from its own arithmetic, not from `stair_geom.js`.
- **W-STAIR-PAGE** `modeller/tests/witness_stair_page.js`: 5 / 0 on the Duplex as opened (Level 1 to Level 2, rise 3.1: 16 risers of 193.75, run 3.75).
- The change gate (`code-facts impact --changed --gate`): see MODELLER_MASTER's RESUME block for the count at the close.
- `witness_clipboard.js` printed no `verdict=` word, so the one runner read its pass as NO-VERDICT (on main too): the word is added.
- Seen and not caused here as far as measured: the page error `Cannot read properties of null (reading 'exec')` in the TYPED part of W-COLUMN-PAGE and W-BEAM-PAGE when their two pages run side by side (2 of 3 runs, then 1 of 2); 0 of 2 on main and 0 of 2 here when the part runs alone. It is the untraced error MODELLER_MASTER lists. Not traced here.
- On this machine `~/.cache/puppeteer` is gone: page witnesses ran with `PUPPETEER_EXECUTABLE_PATH` set to the Playwright Chromium already on disk.
