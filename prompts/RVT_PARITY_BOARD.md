# ⚠ DO NOT REMOVE — RVT PARITY BOARD
Scope: every element of a model, our reading of the .rvt against Revit's own IFC export of the same save, one table; then the biggest gaps, one cause each. (Began with one model, the architecture one; 19 since 2026-12-22.)
Read the log after every run: an exit code is not evidence. PRIVACY: counts and millimetres only in this file. Ids, names, paths, scripts and logs are in
`~/.cache/rvt_bridge/runs/board/` (`NOTE.txt`, private).

# ▶ RESUME HERE (CONSOLIDATED 2026-12-23; the lane's entry is `prompts/RVT_LANE.md`, read that first)
**CURRENT FIGURES ARE NOT IN THIS BLOCK (note of 2026-12-27).** The pin, the patches and the score of today are `prompts/RVT_LANE.md` §5; the next work is its §6.
The figures below are those of 2026-12-23 (pin `10a3c6ae`): they stay as the record of STEP 1 to 13. This file owns the board's RULES and its steps; add a step here, never a state line.
**Rule added since STEP 13:** a room is judged by Revit's `NetVolume` (rule RF, `RVT_LANE.md` §4; archive §RVT-ROOM-FIGURE).

**What this board is:** every element of a model, our reading of the `.rvt` against Revit's own IFC export of the same file, one row each, then what is not right grouped by cause. Since 2026-12-22 night it has TRUE twins:
Revit 2026.1's export of 7 Jebel models and 12 public Autodesk samples, in the reader's own coordinates. Scripts, logs, private ids: `~/.cache/rvt_bridge/runs/board_twin/` (`NOTE.txt`).

**The figures (by distance to Revit's body, 50 mm, and class):** Jebel's seven models on the product now (pin `10a3c6ae` + patch 0004): **13,125 of 14,286 right (91.9 %)**; twelve public samples: **38,120 of 42,056 (90.6 %)**.
**The same boards, hardened (STEP 9, 2026-12-23):** Jebel **9,571 right on the part's own bar, 8,100 of them also by volume**; the drop is one cause, 3,432 round bars of Structure drawn as square boxes. Quote these, with the 50 mm figure beside them, never the 50 mm figure alone.
**With product patch 0006 (STEP 10 built, 2026-12-23 third session; branch `feat/rvt-beam-shape`, `RVT_LANE.md` §RVT-BEAM-SHAPE RESULT): Jebel 13,024 of 14,286 right on the part's own bar (91.2 %), 11,553 of them also by volume; 13,146 at 50 mm. Fallback blocks 4,067 -> 606.**

**Read these in this order; each later step corrects the earlier ones:**
| step | what it found | still true? |
|---|---|---|
| STEP 13 | upstream's CURRENT build (`3c03ca81`) with its own switch, 12 public samples | **read first.** its switch alone draws 1 body; with its one scope stop lifted 44 get a body, 0 worse: 38 that are not railings all within their own bar (37 open-seamed with Revit's surface area within 1 %), 6 railings (3 over their bar, 2 with 5 % more surface); our area limit changes nothing on public files; upstream's own written reasons for both locks quoted |
| STEP 12 | patch 0005 on the current pin (the saved-mesh recovery with a railing stop), 19 models | **read first.** Jebel 13,024 -> 13,108 right on the own bar, blocks 606 -> 530; 96 bodies leave a block on 7 models, 0 worse, 95 of them unproven (open seams) with Revit's surface area within 1 %; 6 railings held back; the school's "24 to 54 m off" was the judge's kernel, not the reader |
| STEP 11 | Revit's OWN quantity figures as a second measure with no mesher, 19 models | **read first.** 17,040 bodies judged by Revit's own volume figure; the same answer as the meshes on 99.3 %; about 110 bodies the meshes call "not right by volume" are right by Revit's number; 94 of Jebel's 824 open-edged bodies backed by the area figure; walls, stairs, roofs and MEP have no usable figure |
| STEP 10 | the beams drawn as a rectangle along their line: cause found, a one-condition fix measured in a debug build, then BUILT as product patch 0006 with witness W-RVT-BEAM-SHAPE | **read first.** Jebel Structure 471 -> 3,924 right; held-out: one sample PASS, the control NO-OP, one sample PASS with 2 unproven open-seamed bodies (the owner's rule); the product build gives the debug build's figures digit for digit |
| STEP 9 | the hardened board: a bar that follows the part, volume beside distance, open edges | read second. 13,125 -> 9,571 on the own bar; 8,100 by both measures; Structure 471 of 4,043 |
| STEP 8 | the same scrutiny on our own claims: a second measure, volume | read second. 102 newly drawn shapes agree by distance and volume; 70 thin ones pass distance only and are NOT proven; our meshes have open seams |
| STEP 7 | the room rule: a room is right when its volume is Revit's own Volume parameter | yes; Jebel has no room volumes, so it cannot be applied there |
| STEP 6 | patch 0005 on the public samples | its "109 of 109 right" holds by distance only: see STEP 8 |
| STEP 5 | the largest box cause, a spline profile; upstream's unmerged #2101 | the 56 sign elements agree by both measures; "within 5 mm" for the rest: see STEP 8; the cost is the face grid, not the outline |
| STEP 4 | the seven twins scored; T6 the next pin measured (now merged); T5 the samples | yes; its "31 rooms read worse" is corrected inside it: the reader was right |
| STEP 1-3 | the first board, against a later copy of the Architecture model | superseded for the numbers; the method and the group causes stand (the 97 glazed roofs' fix is still not shipped) |

**The board's rules, as they stand:** one element per ElementId; no per-element alignment (the twins need none); `real` / `box`, `within` / `hidden` / `off` at 50 mm; an element with no ElementId is counted apart; `unjudged` when Revit's body
cannot be meshed here; rooms also by Revit's Volume parameter (STEP 7). **Since STEP 9 the board also has:** a bar that follows the part (0.218 of its thickness, never over 50 mm), volume beside distance, open edges and inward faces counted (`hard.sh MODEL [SUFFIX]`, `sum_h.py`).
**Never compare two of our outputs unless both were read the same way** (`dump_tfs.py`), and never run a file over 500 MB outside a capped scope.

**Next action, one (ordered by the owner's objective of 2026-12-23, parity with no fallback blocks; the table is in `prompts/RVT_LANE.md`):** the beams are DONE (patch 0006). The second measure with no mesher is BUILT (STEP 11). Of Jebel's 606 fallback blocks left, 391 are stand-in boxes where a saved
shape was refused: **patch 0005 (Hermite shapes) onto the new pin, judged by the hardened board** (`hard.sh` on base and patched outputs, then a judge like `viewer/tests/witness_rvt_beam_shape.py`'s: moved, right by both, unproven, worse, changed elsewhere).
Board rows of this step: suffix `w` = the reader with patches 0004 + 0006 (`S_w`, `S02_w`, `S05_w`, `S12_w`; `S02_t` = the too-wide rule, the RED); the seven-model sum `runs/beam_shape/sum7_p.log`. Upstream stays on hold.
**A mistake of the session that built patch 0006, found and repaired the same evening (2026-12-23):** those rows were first written under suffix `p`, which on the public samples was ALREADY the old pin's rows of STEP 4 T6
(`samples_head.sh`). Three of them (the control and the two held-out samples) were overwritten. Repaired: the new rows renamed to `w`; the three old rows regenerated from their kept reader outputs with T6's own commands; the
regenerated rows give the kept `S??_n.cmp.log` again line for line (but for one line the compare gained since). No figure in this file came from the overwritten rows after they were overwritten. **Rule: list `board_twin/*_<suffix>*` before using a suffix.**

# (history) RESUME as it stood at the 2026-12-22 close, before the twins

**▶ THE TRUE TWINS ARE IN (2026-12-22 night): read "STEP 4 — RESULT" first. All seven Jebel models scored against Revit's own export of the same saves: 12,649 of 14,286 right. The reference question below ("not proven to be the same save") is settled for the total and for groups 5, 8, 11, 14; open only for the 5 ids of group 15.**
| step | state | verdict line |
|---|---|---|
| 1 the board | DONE | `§BOARD verdict=PASS parity=FAIL real_within=1830 of 2177 with a body on a side (of 2224 in both)` |
| 2 the groups | DONE | `§BOARD_GROUPS_ADD_UP elements=2270 right=1860 not_right=410 in_groups=410 groups=17 OTHER=0 PASS` |
| 3, group 2 (97 glazed roofs) | fix measured in a debug build; the clean patch text NOT compiled | `§BOARD_COMPARE verdict=PASS`, 97 -> 0, worse=0 |
| 3, group 4 (42 refused shapes) | NOT FINISHED, not fixed: 6 covered by the coordinator's reader, 10 followed to a second refusal, 26 open | |
| 3, group 5 (22 other class) | two causes tested and DISPROVEN for 21, one element explained, not fixed | |

**▶ RE-SCORE ON THE NEW PIN, 2026-12-22 (third session; read before the three actions below).** The reader's pin moved to upstream `c696cd4d` (bim-ootb PR #4292, `RVT_LANE.md` §RVT-PIN-C696CD4). Its architecture output was scored with the same scripts (`score.sh`, name `pinc696`; logs `pinc696.*` in the private folder). The board's "ours" until now was the pin `ac16c88` output from BEFORE the door-holes patch, so the gain below is door holes (#4284) and the pin move together.
```
§BOARD_GROUPS_ADD_UP elements=2270 right=1910 not_right=360 in_groups=360 groups=17 OTHER=0 PASS          (was right=1860 not_right=410)
§BOARD_COMPARE real_within 1830 -> 1880 ; right (shape and class) 1860 -> 1910 of 2270 ; better=54 worse=1
§BOARD_COMPARE group "walls" 111 -> 61 ; bodies changed outside the group=5
§BOARD_GROUP n=61 owned=walls-and-slabs lane | walls | cells={'real_hidden': 45, 'real_off': 14, 'revit_only': 2}
```
- **No other group moved** (97 glazed roofs, 63 Hermite, 42 other refused, 17 class, the small ones: all as before). From here "ours" = the `pinc696` output; the debug reader of step 3 (`rvt-rs-board-dbg`) is still on the OLD pin: `fix_1.patch` and `build.sh` must be re-based on `c696cd4d` before action 1.
- **The one WORSE** is a wall whose own body went from 499.8 mm off to 1.2 mm; the compare reads its NET body, which is 1,208 mm off before and 1,225 mm after because of a void we do not write. Probe (`runs/pin_c696cd4/void2.py`): Revit cuts that wall twice, once for its door (ours matches it exactly, size and place) and once where another element (a generic family we also draw) passes through it; we write the door's hole only.
- **That void is one of a class, counted on the whole file** (`openings.py`, a text scan that found 128 of Revit's 133 openings): Revit's export has 48 openings a door or window fills and 80 that nothing fills (49 in walls, 31 in floors and roofs), tagged with the id of the element that does the cutting (56 distinct ids, 46 of them elements we also write). Ours has 55: 52 filled, 3 unfilled. Where a wall has no door, upstream's #2391 now draws it from Revit's saved mesh, cut included (that is most of the 50 walls gained); a wall WITH a door keeps its extrusion and loses the other cut. Upstream's #2408 (a wall cut by a joined column; one of the 5 commits after our pin, measured by its author on Revit 2024 only) is the nearest fix; the cutter here is not a column. **Next for the wall group: take the 61 left apart by this split (has a door and a second cut / other), then the 31 floor and roof cuts against the slab group.**

**Read "THE REFERENCE IS NOT PROVEN TO BE THE SAME SAVE" below before blaming the reader for a small group.** Wherever this file says "the same save", read "a close copy".
**Where it stopped:** `build.sh build5.log` (clean fix 1 + the `§DBG_LEAVES` print), stopped at the close by the coordinator's order; a fourth reader run was to follow and never started. Nothing is running.

**Next three actions, in order:**
1. `bash build.sh build5.log`, read it; `bash run_reader.sh run4`; `bash score.sh <board>/run4/new.ifc run4 "roof: we draw"`; `compare.py` run1 against run4. Expected: no body differs, so `fix_1.patch` is cleared; and
   `§DBG_LEAVES` in `run4/new.log` gives the distance that holds back the 10 of group 4.
2. Settle the reference: ask the owner whether the IFC came from a later copy, and what was changed in it. It decides groups 5, 8, 11, 14 and 15.
3. Group 7 (10 elements): keep a roof or ceiling record without volume where Revit does; the 40 roof parts can then find their whole through fix 1's rule.

**Files, all under `~/.cache/rvt_bridge/runs/board/` (private):** `NOTE.txt`. Scripts: `facts.py`, `dump_all.py`, `dump_revit.sh` (Revit's IFC in 8 parts; the whole at once passes 8 GB), `pmd.c` / `pmd.so` (distance), `board.py`,
`groups.py`, `compare.py`, `score.sh` (all of these on one IFC), `some.py` (one group only), `roofs.py`, `guid.py`, `build.sh`, `run_reader.sh`; scratch: `inv.py`, `look.py`, `one.py`. Kept data: `revit.*.pkl`, `ours.*.pkl`,
`board.json`, `find.txt`, `g42.txt`. Logs: `board.log`, `groups.log`, `groups_ids.log`, `roofs.log`, `guid.log`, `dump_*.log`, `facts_*.log`, `some_*.log`, `build0-5.log`; runs `run1` (fix 1), `run2` (+ join + family category),
`run3` (+ switch), each `runN/new.log`, and `run1` / `run2` `.board.log`, `.groups.log`, `.cmp.log`. Patch: `fix_1.patch`. Debug reader: `~/.cache/rvt_bridge/src/rvt-rs-board-dbg`, target `rvt-ifc-board-target` (its binary is
still run 2's build).

**This board is the architecture model only.** The structure .rvt and its Revit IFC are different saves (56 of 131 type names differ), and the plumbing and school files have no
Revit IFC here, so no other file can be scored this way.

Fixed for every step:
- Ours = the kept output of the current pin (`runs/pinmove_ac16c88/arch/new.ifc`, `new.diag.json`). The product as it is, without the fixes other lanes hold in debug copies.
- Reference = Revit's own IFC of the same save.
- Join = the Revit ElementId: the IFC `Tag`; a space has no Tag, so its type object's Tag on Revit's side and the `ElementId` property on ours. All products of one id are ONE element.
- Frame = the ONE model frame (`runs/trimtol/frame.json`). No per-element alignment.

## STEP 1 — SPEC: the board (written before the script)
**Issue it proves or disproves:** "where our reading of the .rvt matches Revit's own export has only ever been measured class by class; nobody can say X of N for the whole model".
- **Population.** An element = an `IfcElement` that is not an opening and not a port, or an `IfcSpace`. The rest (site, building, storeys, grids, annotations, ports, openings) is listed as
  "not an element" with counts. `§BOARD_ADDS_UP`: products = elements' products + not-elements, for each file; ids = both + one side only; every id of "both" in exactly one shape cell.
- **Shape cells of an id in both:** `none/none` (a container in both files), `ours only` (we draw a body, Revit gives none), `Revit only`, then with a body in both: `box` or `real`, each
  `within` or `off`. **Box** = the reader's own rule for `bounding_box_bodies` (record-box source, profile not resolved), plus the turned record box, which that count leaves out. Everything else is `real`.
- **Figure A (the verdict): every corner of Revit's mesh to OUR nearest triangle; the largest.** Revit's corners lie on the true surface; the middles of its triangles do not, so its own
  faceting is not counted against us. Exact point-to-triangle distance, no cap, no sampling.
- **Figure B (beside it, never mixed): every corner of OUR mesh to Revit's nearest triangle.** Holds Revit's faceting too.
- **Figure C: the walls-and-slabs lane's judge** (`runs/extruded/judge.py`: 400 area points each way), reused as it is. A and B are blind to a hole that one side lacks: the hole's corners lie
  ON the other side's flat face and read 0. So an element `within` by A and over the tolerance by C is counted apart as **`hidden`** and is NOT called good.
- **Tolerance 50 mm**, the figure the walls and slabs were judged with, so their counts can be compared. A 50 mm mullion can hide a fault under it, so the count over 10 mm is printed too.
- **Class** same = our class is Revit's class, or its IFC4 subtype / rename (Revit wrote IFC2x3, we write IFC4), read from the IFC4 schema, not from a hand list, except the renames IFC4 made
  (`IfcWallStandardCase`, `IfcFurnishingElement`, `IfcFlowTerminal`... are supertypes or subtypes in IFC4 as well). **Name** same = the product's `Name` is the same text. **Type name** same = the type
  object's `Name` is the same text; a side without a type name is counted as `none`, not as different.
- **RED controls** (`§BOARD_RED`): a body against itself A = B = 0; shifted 100 mm it goes from `within` to `off`; a wall whose hole is filled reads A within and `hidden` by C; the fast distance equals the
  kept judge's distance on real pairs (< 0.001 mm).
- **Cross-check** (`§BOARD_CROSS`): on walls and slabs, figure C's off counts equal the walls-and-slabs lane's own on this pin (78 + 2 without a body, 30, 5).
- **Verdict:** `FAIL` if a RED control, the cross-check or the adds-up line fails; `INCONCLUSIVE` if nothing was judged; else `PASS` = the board can be trusted. Parity itself is a second word on the line.

## STEP 2 — SPEC: the groups
**Issue:** "what is not right falls into a few causes". Every element that is not `real` + `within` + not hidden + same class (and not `none/none`) lands in exactly ONE group, keyed by cell, class, our body source
and the reader's refusal text. `§BOARD_GROUP` one line each, ranked by size; `§BOARD_GROUPS_ADD_UP`. Names are a second ranked list (`§BOARD_NAMEGROUP`): a wrong name is not a wrong shape. Owned = another lane has
it (walls, slabs, door holes; curved shapes; the eight with no saved shape, listed). No element in a group = INCONCLUSIVE.

# RESULTS 2026-12-22 (reader pin `ac16c88a` + patches 0002, 0003)

## STEP 1 — RESULT: the board (`board.log`) — `§BOARD verdict=PASS parity=FAIL`
**1,830 of the 2,177 elements that have a body on a side are drawn with a real body within 50 mm of Revit's** (2,224 elements are in both files; 47 are containers without a body in either).

| | Revit's IFC | ours |
|---|---|---|
| products in the file | 2,779 | 2,489 |
| of these not elements (ports, openings, grids, annotations, site, building, storeys) | 386 | 240 |
| element products | 2,393 | 2,249 |
| elements (one per ElementId) | **2,250** | **2,244** |
| only on this side | 26 | 20 |
| in both | **2,224** | **2,224** |

The adds-up line: 1,830 + 79 + 61 (real: within, hidden, off) + 6 + 0 + 97 (box) + 7 (only Revit) + 97 (only we) + 47 (neither) = 2,224. `§BOARD_ADDS_UP` PASS x3.
The older figure "about 1,879 match" is not used here: joined by ElementId over all classes, spaces included, it is 2,224.

| class (Revit) | Revit | ours | both | real body, within | real, hidden | real, off | box, within | box, hidden | box, off | only Revit has a body | only we draw a body | no body in either | class differs | name differs | type name differs / none in Revit / none in ours |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| IfcPlate | 495 | 494 | 494 | 493 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 / 0 |
| IfcFlowTerminal | 420 | 420 | 420 | 371 | 0 | 0 | 0 | 0 | 49 | 0 | 0 | 0 | 8 | 0 | 0 / 0 / 0 |
| IfcMember | 319 | 316 | 315 | 311 | 2 | 0 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 31 | 0 / 0 / 25 |
| IfcWallStandardCase | 298 | 298 | 298 | 218 | 40 | 38 | 0 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 0 / 0 / 0 |
| IfcRoof | 167 | 165 | 163 | 62 | 1 | 2 | 0 | 0 | 1 | 0 | 97 | 0 | 0 | 97 | 0 / 57 / 97 |
| IfcFurnishingElement | 117 | 117 | 117 | 84 | 5 | 0 | 0 | 0 | 28 | 0 | 0 | 0 | 12 | 0 | 0 / 0 / 0 |
| IfcSpace | 92 | 97 | 92 | 84 | 1 | 1 | 0 | 0 | 0 | 5 | 0 | 1 | 0 | 0 | 0 / 0 / 0 |
| IfcDoor | 81 | 81 | 81 | 77 | 0 | 0 | 0 | 0 | 4 | 0 | 0 | 0 | 1 | 0 | 0 / 0 / 0 |
| IfcBuildingElementProxy | 63 | 60 | 52 | 31 | 0 | 2 | 6 | 0 | 13 | 0 | 0 | 0 | 1 | 1 | 0 / 0 / 1 |
| IfcSlab | 42 | 42 | 42 | 37 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 / 0 |
| IfcCurtainWall | 37 | 37 | 37 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 37 | 0 | 23 | 23 / 0 / 0 |
| IfcWall | 33 | 36 | 33 | 2 | 18 | 13 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 / 0 |
| IfcCovering | 32 | 26 | 26 | 20 | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 / 0 |
| IfcStairFlight | 25 | 25 | 25 | 20 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 / 0 / 1 |
| IfcRailing | 14 | 14 | 14 | 14 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 / 0 |
| IfcStair | 9 | 9 | 9 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 9 | 0 | 0 | 0 / 0 / 0 |
| IfcDistributionControlElement | 2 | 2 | 2 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 / 0 |
| IfcWindow | 2 | 2 | 2 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 / 0 |
| IfcFlowSegment | 1 | 1 | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 / 0 |
| IfcColumn | 1 | 1 | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 / 0 |
| IfcAlarm | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 / 0 |
| TOTAL | 2250 | 2244 | 2224 | 1830 | 79 | 61 | 6 | 0 | 97 | 7 | 97 | 47 | 22 | 153 | 23 / 57 / 124 |

Class = the class in Revit's file (ours for the 20 only we have). A roof and the slabs that carry its body share one id in Revit's file and are one element here.

| control | measured | verdict |
|---|---|---|
| a body against itself | A = B = 0 | PASS |
| the same body shifted 100 mm | A = 100.0 mm, `within` -> `off` | PASS |
| a wall whose door hole is filled | A = 0 mm, C = 442 mm, `hidden` | PASS |
| fast distance against the kept judge's, 33 real pairs | 0.000000 mm apart | PASS |
| walls and slabs, figure C against the walls-and-slabs lane's own run | 78 / 78, 30 / 30, 5 / 5 off; 431 of 431 elements, 0.0000 mm apart | PASS |

| figure (2,073 elements with a body on both sides) | median | p90 | over 5 mm | 10 mm | 20 mm | **50 mm** | 1 m |
|---|---|---|---|---|---|---|---|
| **A: Revit's corners to our triangles** | 0.89 mm | 2.0 | 174 | 169 | 162 | **158** | 22 |
| B: our corners to Revit's triangles | 0.92 mm | 5.9 | 212 | 182 | 169 | 162 | 20 |
| C: 400 surface points each way (the older judge) | 0.91 mm | 76 | 327 | 292 | 245 | 236 | 40 |

Moving the tolerance from 50 to 5 mm adds 16 elements by A: the result does not hang on the 50 mm. **Figure A alone would have called 79 elements good that are not** (58 walls whose holes or
cuts differ, 5 slabs, 16 others): the corners of a missing hole lie on the uncut face. That is why `hidden` is its own column.

## STEP 2 — RESULT: the groups (`groups.log`) — 410 of 2,270 elements are not right, each in one group (`§BOARD_GROUPS_ADD_UP` PASS, 0 in OTHER)
| # | elements | group | what is wrong | owned |
|---|---|---|---|---|
| 1 | 111 | walls | door holes, ends and cuts (`RVT_EXTRUDED_PARITY.md`); 2 of them have no body left | walls-and-slabs lane |
| 2 | **97** | roofs we draw a body for, where Revit gives only parts | glazed roofs: Revit writes a container and its mullions and panels; we write a solid as well | **no** |
| 3 | 63 | refused saved shape, a Hermite surface in it | drawn as a box | coordinator |
| 4 | **42** | refused saved shape, no Hermite surface | drawn as a box (40) or from the sketch (2): spline edges 23, an open outline 11, others 8 | **no** |
| 5 | **17** | right shape, another class | 16 are written as `IfcBuildingElementProxy` where Revit writes an appliance, furniture or a door; 1 the other way (5 more elements with this fault sit in group 8) | **no** |
| 6 | 11 | not in ours: placed families (10), a set of lines (1) | two device families are missing; the lines have no body in Revit either | no |
| 7 | 10 | not in ours: 4 glazed roofs, 6 ceilings without thickness | no solid of their own in Revit's file | no |
| 8 | 10 | drawn from the saved shape, another size than Revit's | 100 mm to 939 mm at one end or side | no |
| 9 | 8 | no saved shape in the .rvt | drawn as a box; Revit's IFC does not have these 8 at all | nobody yet |
| 10 | 7 | spaces | 5 areas without an outline, 2 rooms with another outline | no |
| 11 | 7 | not in Revit's IFC, not spaces | 3 walls, 2 proxies, 1 roof, 1 alarm | no |
| 12 | 6 | ceilings | 3 are vertical bodies drawn as their box, 3 lack a small cut or hole | no |
| 13 | 5 | slabs | `RVT_EXTRUDED_PARITY.md` | walls-and-slabs lane |
| 14 | 5 | not in Revit's IFC: spaces | 4 rooms, 1 area | no |
| 15 | 5 | not in ours: curtain wall parts | see step 3 | no |
| 16 | 5 | stair flights | 50 mm: Revit's flight has a lip 50 mm lower at its foot | no |
| 17 | 1 | one sloped roof | 173 mm | no |

Owned by others: 179. Nobody yet: 8. Un-owned: 223.
Names, a second list (`§BOARD_NAMES`, 2,224 in both): the name is the same on 2,071, differs on 153: 97 = group 2 (we write a number, no family or type), 31 stair stringers (25 without a type name, 6 with
another running number), 23 curtain walls (the type name is read as other characters), 1 stair flight, 1 furniture.

## STEP 3 — SPEC: group 2, the 97 glazed roofs (written before the fix)
**Issue it proves or disproves:** "the reader ties curtain mullions and panels only to WALLS, so a glazed roof is never seen as a whole made of parts: it keeps a solid Revit does not write, its parts
stand alone and it gets no family name".
- `§ROOF_PARTS` (kept output, no reader run): the parts Revit gives these 97 roofs; how many we have; how many stand without a whole in ours. Claim: all of them. One part under a whole = FAIL.
- `§ROOF_BODY`: is our solid the parts drawn twice, or something Revit's file holds nowhere? Every corner of ours against the parts, Revit's and ours.
- Fix 1 (debug copy): a part without a wall whose reference list names exactly one roof is that roof's part; a roof a MULLION names is held as a whole (no solid of its own while it has parts) and is of the
  family Revit supplies for it. A panel alone does not make a roof a whole (the rule the reader has for walls).
- `§BOARD_COMPARE` (one capped reader run): before / after cells, every element whose cell, class, name, type, parent or body changed, by class. PASS = the group's 97 leave it, 0 elements worse, no body
  outside the group changed. Nothing changed = INCONCLUSIVE.

## STEP 3 — SPEC: group 4, the 42 refused shapes with no Hermite surface (written before the run)
**Issue it proves or disproves:** "the 42 are refused for one cause". They carry eight different refusal texts, so first: which are already drawn by the coordinator's debug reader, and is the refusal's own
claim true for the largest text left (`disconnected UV boundary`, 11)?
- `§SOME` (kept output of the coordinator's reader, no run): the 42 by refusal text there, and how many are drawn within 50 mm.
- `§DBG_RING` (one run, debug print): for every refused outline, the surface class and the gap between neighbouring edges in feet. The claim "disconnected" is true where a gap is wider than the reader joins
  freely (`RING_TOUCHING` 1e-5 ft = 0.003 mm); it is the walls lane's cause where every gap is under `COORDINATED_LIMIT` (0.114 mm). No line for the 11 = INCONCLUSIVE.

## STEP 3 — SPEC: group 5, right shape and another class (22 elements, 5 of them sitting in group 8)
**Issue it proves or disproves:** "the .rvt holds an 'Export to IFC As' value for these elements and the reader does not read it, or reads it and does not act on it".
- `§DBG_KEY` / `§DBG_IFC` (same run): every place the four export parameters or an `Ifc...` text stands in the file, with the object that owns it. Claim holds when the 22 elements, or their types or families,
  own such a value and it names Revit's class. No such value for any of them = the claim is FALSE, and the class comes from somewhere else.
- `§DBG_RECORD`: the category word in the elements' own records, against the category we write.

### First run (group 2's fix + the prints; 100 s, 8.6 GB; log `run1/new.log`): what it says about groups 4 and 5, and the claims of the second run
- Group 5's issue is **DISPROVEN**: 1,756 places hold one of the four export parameters or its key, 80 hold an `Ifc...` text; none is owned by one of the 22 elements or their types.
  Seen instead: the 22 are 11 whole families, 10 of them (21 elements) written as Generic Models by us; Revit's classes for them are the ones it gives to Food Service Equipment, Furniture and Doors.
- **New issue for group 5:** "the family's own record holds another category than its placed elements' records do; Revit's exporter follows the family, the reader the element record".
  `§FAMCAT_ELEMENT`: for every placed family, the category in the element's record against `Family.m_categoryId`. Claim holds when the two differ on the generic models Revit writes as another class and agree on
  the generic models Revit writes as proxies too (the control). Fix 2 (debug copy): a generic model takes its family's category. PASS by `§BOARD_COMPARE`.
- Group 4, the largest text (11): 10 elements of one family have two open outlines each: a flat face, one gap of 0.0051 mm, and a cylinder face, one gap of 0.046 mm; the reader joins freely under 0.003 mm.
  **Issue:** "those 10 are boxes only because of these two gaps". Fix 3 (debug copy): the join the walls lane made for flat faces with straight edges (gap under 0.114 mm, every edge longer than that), for any face
  whose lengths can be measured. PASS = the 10 drawn within 50 mm of Revit, 0 elements worse.

### Third run — SPEC (no new build: the reader's own switch `RVT_2085_SHARED_PLANE_ANCHOR` on top of fix 3)
**Issue:** "after the two gaps are joined, the 10 of group 4 are held back only by one flat-face edge whose end point leaves the plane by less than the 0.12 mm the reader's own switch allows".
PASS = the 10 are drawn within 50 mm and nothing gets worse; the refusal text after the run says which it is; the same text as before = DISPROVEN.

## STEP 4 — SPEC: the TRUE twin (2026-12-22 night, written before any run; the twins trip is back on the USB; the stick's files are stamped 12-23 by the Windows clock)
**Issue it proves or disproves:** "the board's reference was a later copy (22 saves against 1,671), so groups 5, 8, 11, 14 and 15 may be faults of the reference and not of the reader; and only ONE of Jebel's seven models
has ever been scored". The trip brought Revit 2026's own IFC4 Reference View and Design Transfer View of all seven Jebel `.rvt` (every hash equal to the files read here) and of 12 public Revit 2026 samples.
Private copy: `~/rvt_luggage/trip_twins_2026-12-22/RESULTS/`; private run folder `~/.cache/rvt_bridge/runs/board_twin/` (`NOTE.txt`). The JUDGE is the Reference View (Autodesk's own triangles).
- **T0 `§TWIN_COPY`**: every file copied from the stick has the SHA-256 the Windows side wrote down. One differing file = FAIL, nothing else runs.
- **T1 `§TWIN_SAME_SAVE`**: the twin's largest ElementId is not above the `.rvt`'s element table (the later copy had 5 above it); ids in both = counted. `§TWIN_FRAME`: a rigid fit of the centres of the elements in both
  (ours against the twin) is the identity (turn under 0.001 degrees, shift under 1 mm), because the export was asked for the Internal Origin. RED: the same fit against the later copy returns its known 28.2776 degrees.
  Not the identity = the measured fit is the frame, said so; no per-element alignment either way.
- **T2 the board**, same scripts, same 50 mm, same RED controls, only the reference changed (the cross-check against the walls-and-slabs lane's run is left out: that run was against the later copy).
- **T3 `§TWIN_VS_COPY`**: every element's cell against the later copy and against the twin. Per old group: how many left the not-right list (the reference was the fault) and how many stay (now a reader fault on the
  same save). Nothing judged = INCONCLUSIVE.
- **T4 the other six Jebel models**: one board each, ours = the product reader at pin `c696cd4d` + patch 0004 (kept outputs for Plumbing and Structure; one capped run each for Electrical, ELV, Mechanical and Signage,
  never read here). Structure is judged against the export of the Revit 2026 RE-SAVE (the original froze the automatic export three times), said so on its line. One line per model: `X of N right`, then the sum of seven.
  The frame of each model is fitted as in T1, never assumed.
- **T5 held-out, PUBLIC: Autodesk's own 12 sample models of Revit 2026** (Snowdon Towers x7, Golden Nugget x2, the Japanese set x3; the `.rvt` bytes came back on the stick, equal to the installed originals). Added
  2026-12-22 night, before any run on them. Issue: "the reader has only been scored on Revit 2025 team files; nobody knows what it does on Revit 2026 files, nor on models nobody here has seen". First the cheap
  half: one capped reader run each, `§TWIN_SAMPLE_READ` = read or refused, elements written, boxes kept. Then a board each as machine time allows, smallest first. Their counts may be published (public models).
  Nothing is tuned on them: a fix is proven on Jebel and only COUNTED here.
- **T6 the NEXT pin, measured before it is moved** (added 2026-12-22 night, after T4's six boards were read and before this run). T4 found the largest gap of the six engineering models is not a shape: it is
  elements Revit exports WITH a body that ours does not have at all, in ten Revit categories. Upstream `main` is 25 commits past our pin (`10a3c6ae`) and names cable trays, flexible ducts, accessories and insulation
  among them. Issue: "the next pin move brings most of the missing elements, and brings no element that Revit does not export". One plain build of `10a3c6ae` (no patch of ours), one capped run per Jebel model,
  the same board, `compare.py` element by element. PASS = missing-with-a-body falls, 0 elements worse, every NEW element is one Revit's twin has. An element new in ours that the twin does not have is counted and named
  by class, never waved through. This is a measurement: the pin itself moves by its own witnesses (W-RVT-PIN-MOVE and the three others), not by this line.
- **Added to the board's cells (said before the first twin run was read):** `unjudged` = Revit's file holds a Body for the element and the mesher here (IfcOpenShell) returns none. No reference, so it is neither
  right nor wrong by shape; it has its own column and its own group, and is left out of "with a body on a side".

## STEP 4 — RESULT (2026-12-22 night): the true twins of all seven Jebel models — `§TWIN_SUM models=7 elements=14286 right=12649 (88.5%)`
Private logs: `~/.cache/rvt_bridge/runs/board_twin/` (`t0_copy.log`, `<model>.frame.log`, `<model>.board.log`, `<model>.groups.log`, `A.same_save.log`, `A.twin_vs_copy.log`, `sum7.log`, `S_h.cmp.log`, `A_h.cmp.log`; scripts
`dump.sh`, `frame.py`, `one.sh`, `score.sh`, `sum.py`, `missing.py`, `twin_vs_copy.py`, `same_save.py`, `read.sh`). Reader = the product reader, pin `c696cd4d` + patch 0004. Judge = Revit 2026.1's own IFC4 Reference View.
| claim | measured | verdict |
|---|---|---|
| T0 the copy from the stick | 117 of 117 files have the SHA-256 written on Windows; the four `.rvt` taken from the stick's zip (Electrical, ELV, Mechanical, Signage) have the hashes of the Windows table | PASS |
| T1 frame, all seven models | turn 0.000000 to 0.000122 degrees, shift 0.000 to 0.020 mm: **no frame at all**, the twins sit in the reader's own coordinates. Fitted on 8 to 3,895 real bodies per model | PASS |
| T1 same save, header | `NumberOfSaves: 1671` in the Architecture twin = the `.rvt`'s own count (the later copy said 22) | PASS |
| T1 same save, ids | **FAIL as worded**: the twin has the SAME 5 ids above our largest id that the later copy had. They are not an edit made after our save. Either Revit makes them when it upgrades 2025 to 2026 in memory, or the `.rvt` holds them and the reader's element table does not show them. Not settled: a Revit 2025 export (no upgrade; 2025 is installed on that machine) would say which | FAIL |
| T2 RED controls, seven boards | self 0 mm, shifted 100 mm = off, filled hole = hidden, the fast distance = the kept judge's: every board | PASS |

**One line per model** (elements = one per ElementId, in either file; right = a real body within 50 mm of Revit's, no hidden hole, the same class):
| model | elements | right | not right | drawn as a box | only Revit has it: with a body / without | only we have it |
|---|---|---|---|---|---|---|
| Architecture | 2,299 | 1,908 | 391 | 103 | 21 / 34 | 14 |
| Structure (twin = the export of the Revit 2026 re-save) | 4,043 | 3,904 | 139 | 36 | 0 / 4 | 14 |
| Plumbing | 3,240 | 2,992 | 248 | 1 | 189 / 58 | 0 |
| Electrical | 1,595 | 1,419 | 176 | 67 | 95 / 14 | 0 |
| ELV | 242 | 95 | 147 | 14 | 112 / 21 | 0 |
| Mechanical | 2,746 | 2,321 | 425 | 18 | 231 / 176 | 0 |
| Signage | 121 | 10 | 111 | 111 | 0 / 0 | 0 |
| **seven models** | **14,286** | **12,649** | **1,637** | **350** | **648 / 307** | **28** |

**What the seven boards say, largest first** (`§TWIN_SUM_GROUP`, `§TWIN_MISSING`):
1. **648 elements Revit exports WITH a body are not in ours at all. It is a list of categories, not a shape problem** (the reader exports the categories it knows): Duct Accessories 152, Pipe Insulations 110,
   Security Devices 85, Pipe Accessories 79, Cable Trays 50, Flex Ducts 42, Communication Devices 37, Mechanical Control Devices 37, Cable Tray Fittings 25, Electrical Fixtures 20, then Architecture's 6 ceilings and 5
   curtain wall parts. 307 more have no body in Revit's file either (lines only): not a shape to draw.
2. **350 drawn as a box**: 238 refused without a Hermite surface (111 of them are the Signage model: 111 of its 121 elements), 115 with one (patch 0005 below), the rest small.
3. Walls 103 and slabs 18 (holes, ends, cuts), the 97 glazed roofs (fix measured in STEP 3, not shipped), 22 with no saved shape.
- When an element IS read and has a saved shape, it is right: Plumbing 2,992 of 2,993, Mechanical 2,321 of 2,339, Structure 3,913 of 4,020 real bodies within 50 mm.

**T3 Architecture, the later copy against the true twin** (the same output of ours scored twice; `A.twin_vs_copy.log`): right 1,910 of 2,270 on the copy, **1,908 of 2,299 on the twin**. The copy was a fair judge of the total, and wrong in the detail:
- Revit's corners to our triangles, median: 0.88 mm on the copy, **0.00 mm on the twin**. The 0.88 mm was the reference and its fitted frame, never the reader.
- Old group 5 (right shape, another class, 17): **16 are right on the twin**. The class difference was the later copy. 1 stays.
- Old group 8 (another size, 10): 7 right on the twin, 3 stay; 7 other elements newly read another size (roofs). Old group 11 (not in Revit's file, 7): 4 right, 3 stay. Old group 14 (5 spaces): 3 are in the twin with another outline, 2 not in it.
- Old group 15 (5 curtain wall parts not in ours): still not in ours; see T1 ids.
- Walls 61 -> 76: the twin writes 183 openings (the copy 133), so 18 more walls show a hole or cut we do not write, 3 fewer for other reasons.
- 29 more elements in the twin than in the copy, all "only Revit has it".
- Groups 2 (97 roofs), 3 (63 Hermite), 4 (42 other refused): unchanged, element for element. They were reader faults and stay so.

**Patch 0005 (Hermite shapes, local branch `feat/rvt-hermite-shapes`) judged on the true twins** (`A_h.cmp.log`, `S_h.cmp.log`; this replaces the re-judge that stopped at 30 of 47):
| model | bodies changed | cell | Revit's corners to our triangles, worst | our corners to Revit's, worst | worse | changed outside the group | right |
|---|---|---|---|---|---|---|---|
| Architecture | 47 (23 terminals, 20 furniture, 4 doors) | 47 box -> real, within | 1.49 mm | 1.59 mm | 0 | 0 | 1,908 -> 1,955 of 2,299 |
| Structure | 36 beams | 28 box -> real, 8 hidden -> within | 0.15 mm | 1.84 mm | 0 | 0 | 3,904 -> 3,940 of 4,043 |

`§BOARD_COMPARE verdict=PASS` on both. Triangles of the 47: ours 810,628, Revit's 3,254,203. The patch's FAIL stands where it was: 4 school shapes (no twin for the school).

**T5 the 12 public Revit 2026 samples, read** (`§TWIN_SAMPLE_READ files=12 read=12 elements=39944 boxes=488 PASS`): the reader opens every one (2.8 to 28.7 s, peak 0.3 to 1.2 GB), all twelve Revit 2026 files, never seen here before.

**T6 the NEXT pin, measured before it moves** — upstream `main` at `10a3c6ae` (25 commits past our pin), a plain build with NO patch of ours, one capped run per model, the same boards (`head6.out`, `headA.out`,
`<model>_n.cmp.log`, `<model>_n.new.log`, `sum7_head.log`):
| model | right, our pin -> upstream head | elements newly read | of them in Revit's twin | of them right | worse | missing with a body |
|---|---|---|---|---|---|---|
| Plumbing | 2,992 -> **3,180** of 3,240 | 189 (110 pipe insulations, 79 pipe accessories) | 189 | 188 | 0 | 189 -> 0 |
| Electrical | 1,419 -> **1,494** of 1,595 | 75 (cable trays and their fittings) | 75 | 75 | 0 | 95 -> 20 |
| ELV | 95 -> **111** of 242 | 34 (communication devices) | 34 | 16 (18 are boxes) | 0 | 112 -> 78 |
| Mechanical | 2,321 -> **2,515** of 2,746 | 194 (152 duct accessories, 42 flexible ducts) | 194 | 194 | 0 | 231 -> 37 |
| Signage | 10 -> 10 of 121 | 0 | | | 0 | 0 |
| Structure | 3,904 -> 3,904 of 4,043 | 0 | | | 0 | 0 |
| Architecture | 1,908 -> 1,888 of 2,299 | 3 | 3 | 3 | **28 walls** | 21 -> 18 |
| **seven models** | **12,649 -> 13,102** of 14,286 (88.5 -> 91.7 %) | **495** | **495** | 476 | 28 | 648 -> 153 |

- **The issue holds on the six engineering models: `§BOARD_COMPARE verdict=PASS` on Plumbing, Electrical, ELV, Mechanical, Structure (Signage: nothing changed, INCONCLUSIVE).** 495 elements newly read, every one of them
  an element Revit's twin has; none invented, none lost.
- **Architecture reads FAIL on the plain head, and the cause is ours to keep, not upstream's fault:** all 28 worse elements are walls where our pin writes a door hole with patch 0004 and the plain head writes it
  its own way (28 of 28 have an opening on both sides). The head was built without 0004 on purpose (a control). So the pin move must carry 0004, and W-RVT-DOOR-HOLES decides it, as at the last move.
- **The move itself is BUILT (2026-12-23, local branch `fix/rvt-pin-10a3c6ae`, `RVT_LANE.md` §RVT-PIN-10A3C6AE on that branch), and the product reader it makes (pin `10a3c6ae` + patch 0004) was scored on the seven
  twins (`moved.out`, `sum7_moved.log`): right 12,649 -> **13,125 of 14,286 (91.9 %)**, Architecture 1,908 -> 1,911 with 0 elements worse (the 28 walls hold with 0004), the six others as the plain head. From here "ours" on
  the boards = that reader's outputs (`<model>_m.json`).**
- **Still missing after the move, 153 with a body:** Security Devices 85, Mechanical Control Devices 37, Electrical Fixtures 20, then Architecture's 6 ceilings and 5 curtain wall parts. These three device
  categories are the next thing to report upstream, each with its count against Revit's own export (the way upstream itself admits a category: a census scored against Revit's Tag set).
- **Boxes do not move with the pin** (350 -> 369: the 18 newly read ELV devices and 1 insulation come in as boxes). By the reader's own refusal text on the seven models: a NURBS spline profile 138 (Signage 81,
  Architecture 35, Electrical 22), a Hermite surface 81 alone (patch 0005 draws 83 of those), a disconnected outline 57, coordinates outside the envelope 24, faceted topology 24, others 26.

**T5 the public Revit 2026 samples as held-out, eight of twelve scored** (the four largest are running; `§TWIN_SAMPLE`; every frame fitted = the identity; nothing was tuned on them):
| sample | elements | right | boxes | only Revit has it: with a body / without | only we have it |
|---|---|---|---|---|---|
| Snowdon Towers HVAC | 2,655 | 2,596 (97.8 %) | 0 | 31 / 28 | 0 |
| Snowdon Towers Structural | 1,429 | 1,147 (80.3 %) | 0 | 64 / 76 | 111 |
| Snowdon Towers Electrical | 2,443 | 2,428 (99.4 %) | 0 | 0 / 15 | 0 |
| Japanese sample, structure | 2,028 | 1,842 (90.8 %) | 1 | 18 / 2 | 0 |
| Snowdon Towers Facades | 399 | 298 (74.7 %) | 39 | 0 / 24 | 5 |
| Snowdon Towers Site | 86 | 70 (81.4 %) | 1 | 8 / 0 | 1 |
| Japanese sample, architecture | 5,981 | 4,392 (73.4 %) | 47 | 2 / 66 | 882 |
| Japanese sample, services | 4,933 | 4,615 (93.6 %) | 10 | 134 / 0 | 0 |
| **eight samples** | **19,954** | **17,388 (87.1 %)** | 98 | 257 / 211 | 999 |

**The four largest, scored later the same night (all twelve are now scored; `§TWIN_SAMPLE_SUM samples=12 elements=42056 right=36535 (86.9%)`):**
| sample | elements | right | boxes | only Revit has it: with a body / without | only we have it |
|---|---|---|---|---|---|
| Snowdon Towers Plumbing | 6,404 | 6,243 (97.5 %) | 0 | 161 / 0 | 0 |
| Golden Nugget, building services | 6,404 | 5,369 (83.8 %) | 11 | 1,024 / 0 | 0 |
| Snowdon Towers Architectural | 6,299 | 5,437 (86.3 %) | 205 | 46 / 55 | 26 |
| Golden Nugget, architecture and engineering | 2,995 | 2,098 (70.1 %) | 63 | 346 / 45 | 111 |
| **all twelve samples** | **42,056** | **36,535 (86.9 %)** | 377 | 1,834 / 311 | 1,136 |

- **The held-out models miss the same things Jebel misses** (`§TWIN_MISSING`, the four with the most): pipe insulations 768, pipe accessories 347, structural rebar 169, structural connections 122, cable trays and
  their fittings 104, duct accessories 49, plumbing equipment 35. Upstream's head names insulation, accessories, cable trays and rebar among its 25 commits: T6 on the samples is the next count to take.
- **T6 on the held-out, taken (`samples_head.out`, `§TWIN_SAMPLE_NEXT_PIN_SUM`; the plain upstream head against our pin, both read the direct way):** the twelve samples go **36,535 -> 38,064 right of 42,056
  (86.9 -> 90.5 %)**; 1,633 elements newly read, **every one in Revit's twin**; missing with a body 1,834 -> 279. Largest: Golden Nugget services 5,369 -> 6,359 (739 pipe insulations, 187 valves), Snowdon Towers
  Plumbing 6,243 -> 6,404 of 6,404, the Japanese services sample 4,615 -> 4,727, Golden Nugget architecture 2,098 -> 2,230 (143 reinforcing bars).
- **42 elements read WORSE on the head, in two classes, both worth knowing before the pin moves:** (a) 11 walls, every one with a door or window opening: the plain head has no patch 0004, the same cause as
  Architecture's 28 (the move carries 0004); (b) 31 rooms on two samples (Snowdon Towers Architectural 19, Golden Nugget architecture 12): their body changed from the record's box to the saved mesh
  (upstream's "a room under a ceiling that steps or slopes has its real shape", one of the 25 commits), and 21 of them went from within 50 mm of Revit's IFC room to off it.
  **CHECKED BY HAND 2026-12-23 (owner: "Check that last one by hand") AND IT IS NOT A FAULT OF THE READER: it is the board's referee that is wrong for rooms** (`§ROOMS_VOLUME`, `rooms_volume.py`, both files public).
  Revit exports each room's own Volume parameter as a property. Three volumes per room: that parameter, the body Revit's IFC export writes, the body the head writes.
  | sample | rooms the head draws from the saved mesh | head's body within 0.1 % of Revit's Volume parameter | Revit's own IFC body within 0.1 % of it |
  |---|---|---|---|
  | Snowdon Towers Architectural | 42 | **42** | 5 |
  | Golden Nugget, architecture and engineering | 16 | **16** | 1 |

  Of the 21 that went from within to off, 21 of 21 have the head's body on Revit's parameter and Revit's IFC body is LARGER than it on 20. Revit's IFC export writes a room as its plan outline pushed straight up to its height
  (one room: 235.0 m3 in the IFC body, 76.9 m3 by Revit's own parameter, 76.9 m3 in the head's body); the room Revit computes stops under the ceiling. Upstream's change reads the room Revit computes. **So for rooms the IFC body
  is the cruder witness and Revit's Volume parameter is the better one; the 31 are not to be reported upstream as a fault.** What I told the owner the same night ("what their change broke: 31 rooms") was wrong.
  **Rule to add to the board before rooms are scored again (not built yet):** a room whose body volume equals Revit's Volume parameter within 0.1 % where Revit's IFC body does not is RIGHT, said on its own line; it is
  never counted off for standing inside a larger extruded IFC body. It will move the samples' and Architecture's room groups.
- **What the head still does not read on the samples, 279 with a body (`§TWIN_SAMPLE_MISSING_ON_HEAD`):** Structural Connections 190 (three samples), Structural Fabric Reinforcement 27, Structural Rebar 22,
  mass floors and masses 23, toposolid sub-divisions 8, roof soffits and fascias 5, others 4. Jebel's three device categories (Security Devices 85, Mechanical Control Devices 37, Electrical Fixtures 20) do not
  show on any sample as missing: there is no public file yet to report them with, only Jebel's counts.
- One sample (Golden Nugget, architecture and engineering) has 951 products with NO ElementId in Revit's file (steel fasteners, plates): they cannot be joined to anything and are counted apart as not-elements
  (`§BOARD_ADDS_UP`), a rule added to the board for it.
- Held-out lands where Jebel does (86.9 % on twelve public models against 88.5 % on Jebel's seven): the board's figure is not a property of one project.
- **New on the samples, not seen on Jebel: we write elements Revit's export does not have** (882 on one sample: 425 members, 215 plates, 108 walls, 85 curtain walls; 111 on another: 91 proxies, 20 columns).
  Not looked into. First thing to test: are they elements of a phase, a design option or a hidden category that Revit's export leaves out.

## STEP 5 — SPEC: the largest box cause on the twins, a NURBS spline profile (2026-12-22 night, written before the build)
The seven boards rank the 350 boxes by the reader's own refusal text. First: `unsupported parametric profile curve GNurbSpline`, alone or with others, **138 boxes** (Signage 81, Architecture 35, Electrical 22).
- **What the teacher says, read before any code** (`§TWIN_DTV`, `§TWIN_DTV_PROFILE`, Revit's Design Transfer View of the Signage model, `AG.dtv.log`, `AG.dtvprof.log`): the 81 boxed sign elements are 2,273
  **extrusions** in Revit's own exact export, and their profiles hold 1,952 polylines and 43 circle arcs: **no B-spline at all**. Revit itself writes the spline of a letter's outline as a polyline. So the
  reader does not need an exact spline in its output; and Revit's polyline points are points Autodesk says lie on the curve: a test of the curve we decode, point by point.
- **Upstream already has a reader for this curve, unmerged:** draft pull request rvt-rs #2101 (open since 2026-11-19; 4 files, +132 lines; a rational B-spline of degree 1 to 5 as the profile of a ruled surface or
  a surface of revolution). Its author measured it on his own files: nothing newly drawn, every body stops at a later refusal. It has never been run on a file like the Signage model.
- **Issue it proves or disproves:** "the 138 are boxes only because the reader cannot evaluate that curve; with upstream's own unmerged reader for it they draw, and what draws is Revit's shape".
- **Run:** upstream `10a3c6ae` + the diff of #2101 (it applies clean, `git apply --check` exit 0), a debug build, nothing in the product; one capped run each on Signage, Electrical, Architecture; the same boards;
  `compare.py` against the plain head. `§TWIN_NURBS`: of the 138, how many leave the box cell, how many of those are within 50 mm of the twin, and the refusal text of those that stay (the NEXT cause, counted).
  PASS = at least one draws, every one that draws is within 50 mm, 0 elements worse, no body outside the 138 changes. Nothing drawn = DISPROVEN for these files (as on upstream's), and the next refusal's table is the result.

## STEP 5 — RESULT (2026-12-23): upstream's unmerged NURBS-profile reader, measured on the twins — PASS on Signage, DISPROVEN on Electrical and Architecture
Debug reader = upstream `10a3c6ae` + the diff of draft PR #2101, nothing else (`build_nurbs.log`, `pr2101.diff`). One capped run per model; logs `<model>_u.board.log`, `<model>_u.cmp.log`, `<model>_u.nurbs.log` in the private folder.
| model | boxed for a NURBS profile | leave the box | of those within 50 mm of the twin | worst gap: Revit's corners to ours / ours to Revit's | worse | cells changed outside the family | right, plain head -> with #2101 |
|---|---|---|---|---|---|---|---|
| Signage | 81 | **56** | **56** | 0.05 mm / 2.50 mm | 0 | 0 | 10 -> **66** of 121 |
| Electrical | 22 | 0 | | | 0 | 0 | 1,494 -> 1,494 |
| Architecture | 36 | 0 | | | 0 | 0 | 1,888 -> 1,888 |

- **Signage: `§BOARD_COMPARE verdict=PASS`.** The curve reader is right: Revit's own corners lie within 0.05 mm of the surfaces it gives. On upstream's own files this pull request drew nothing; on this model it draws 56 elements.
- **The cost is not acceptable as it is: 2,936,714 triangles for those 56 against Revit's 208,302 (14 times).** The same fault as the curved faces of the architecture model (§CDT): every spline side is cut far
  finer than Revit cuts it. Revit's own cut is known here: its exact export writes these outlines as polylines (STEP 5 spec), so the number of points Revit puts on each spline can be read off and matched.
- **What holds back the rest, by the reader's refusal text after the change (the next cause, counted):** Signage 24 `shared edge surface samples disagree`, 1 disconnected outline. Electrical 19
  `a trim loop does not close in the surface's parameters; malformed ruled-surface edge`, 3 `missing rectangular trim side; nonmeridional singularity`. Architecture: 17 stop at a Hermite surface (patch 0005's
  subject), 8 at `a trim loop is open or crosses itself` (the 1e-9 area limit patch 0005 also moves), 5 at an unsupported spline degree, 6 at others. So on Architecture this change and patch 0005 have to be
  measured TOGETHER: neither draws these 36 alone.
- **A tool fault found and fixed on the way:** IfcOpenShell passed 12 GB meshing our 2.9 M triangle output and was killed by its cap three times. Our own bodies are now read straight from their triangle sets
  (`dump_tfs.py`); its RED line: on 121 and 875 elements the direct read gives the same corner set as the kernel's mesh, 0.000000 mm apart.
- **Next-step (1) done the same night, and it CORRECTS the line above ("every spline side is cut far finer than Revit cuts it"): the outline is NOT where the triangles come from** (`§TWIN_REVIT_CUT`, `AG.dtvcut.log`;
  `§TWIN_NURBS_COST`). Revit's own polylines for these 56 elements: 7,981 points on 212 profiles; on curved runs a point every 11.9 degrees of turn (median; 4.7 to 14.8 from the 10th to the 90th percentile),
  segments of 1.6 mm, chord error 0.038 mm. The reader cuts a spline to a chord error of 0.305 mm, at most 128 steps (`native_parametric_mesh.rs:1382`, `native_parametric_surface.rs:455-472` at `10a3c6ae`): on
  letters this small that is COARSER than Revit's outline, not finer. Yet ours has 8.8 times Revit's triangles per element (median; 4.2 to 22.1) on the same surface area (ours / Revit's = 0.9999). So the surplus is
  inside the faces, the grid the reader lays over a face (§CDT's third smoking gun: every outline point adds a full grid line), not the outline's cut. **No new rule is needed for the outline; the fix is the one the
  curved faces are waiting for.** Revit's outline reads as an angle rule near 12 to 15 degrees a point (the turn's spread is 3.1, the chord error's 5.3): noted, not needed now.
- **Next-step (2) done the same night: upstream's NURBS-profile reader AND our patch 0005 together, on the twins** (debug reader = `10a3c6ae` + #2101's diff + patch 0005, they apply clean together; `both.out`,
  `<model>_b.cmp.log`, `<model>_b.var.log`; compared with the plain head, both read the same direct way):
  | model | boxes before | leave the box | of those within 50 mm | worst gap: Revit's corners to ours / ours to Revit's | worse | bodies changed outside | right |
  |---|---|---|---|---|---|---|---|
  | Architecture | 103 | **53** (47 Hermite, 6 NURBS profile) | 53 | 1.49 / 1.90 mm | 0 | 0 | 1,888 -> **1,941** of 2,299 |
  | Structure | 36 | **28** (+ 8 beams hidden -> within) | 28 | 0.15 / 1.84 mm | 0 | 0 | 3,904 -> **3,940** of 4,043 |
  | Signage | 111 | **56** | 56 | 0.05 / 2.50 mm | 0 | 0 | 10 -> **66** of 121 |
  | ELV | 32 | 1 | 1 | 1.37 / 4.87 mm | 0 | 0 | 111 -> 112 of 242 |
  | Electrical | 67 | 0 | | | 0 | 0 | 1,494 -> 1,494 |

  `§BOARD_COMPARE verdict=PASS` on all five. **138 of the 369 boxes the plain head draws on the seven models (350 on our pin; 19 more come in as boxes with the newly read elements) draw with these two changes, every one within 5 mm of Revit's own shape, nothing else moves.** Triangles of the newly drawn:
  Architecture 960,844 (Revit's 3,255,319), Structure 138,024 (49,792), Signage 2,936,714 (208,302), ELV 49,061 (8,224). Only the Signage figure is a cost problem.
  A first compare read `worse=1` on two models; it was my tool: the base had been meshed by the kernel and the new output read directly, so the 400 sample points of figure C fell elsewhere (1 mm on one
  curved element). Both sides read the same way: 0 worse.
- **Boxes left on the seven models after both changes: 231 of the 369 the plain head draws** (`§TWIN_BOXES_AFTER_BOTH`, `boxes_after_both.log`; Architecture 50, Structure 8, Signage 55, Electrical 67, ELV 31, Mechanical 18, Plumbing 2). By the reader's refusal word, an element with two words counted under each: `shared edge surface samples disagree` 62, `disconnected UV boundary` 61, `malformed ruled-surface edge is connected to face #` 27, `unsupported faceted topology` 26, `surface coordinates outside envelope` 24, `missing rectangular trim side` 22, `boundary sample was discarded by triangulation` 19, `unsupported nonmeridional parametric singularity` 13, `a trim loop is open or crosses itself` 13.
  outside the envelope 24, a triangulation boundary sample 19, a malformed ruled-surface edge 22, an open or crossing trim loop 12, others.
- **Next for this family, in order:** (1) ~~the point count~~ (done, see the line above; what remains of it is the face grid): read Revit's polyline off the Design Transfer View for one sign letter, our spline's cut for the same edge, and state the rule that gives Revit's count
  (then the 14 times goes); (2) #2101 + patch 0005 together on Architecture, one capped run, the same board; (3) the 24 Signage elements at `shared edge surface samples disagree`.

## STEP 6 — SPEC: patch 0005 (Hermite shapes) judged on the PUBLIC samples, held-out (2026-12-23, written before the run)
Patch 0005's standing FAIL is 4 school shapes that newly draw 24 to 54 m from their Navisworks box, and the school has no Revit IFC. Upstream keeps its own Hermite reader off because three railings it checked
"weren't Revit's bodies". Both doubts are about whether a Hermite shape, once drawn, is Revit's shape. The public samples can answer it in the open: on our pin they hold **70 boxes refused for a Hermite surface**
(Snowdon Towers Facades 28, Snowdon Towers Architectural 32, Golden Nugget architecture 8, Golden Nugget services 1, Japanese structure 1), each with Revit 2026's own export of the same file.
- **Issue it proves or disproves:** "a Hermite shape the patch draws is Revit's shape, on models it was never tried on". Nothing is tuned on these files.
- **Run:** the debug reader of STEP 5 (`10a3c6ae` + #2101's diff + patch 0005) on those five samples; `variant.sh <sample> b n` (against the plain head, both read the direct way).
- `§TWIN_VARIANT` per sample: Hermite boxes before, how many leave the box, how many of those are within 50 mm of Revit's own body, the worst gap, and every one that is NOT within, counted by cell.
  PASS = at least one draws and every one that draws is within 50 mm, 0 elements worse, no body outside the boxes changes. One drawn shape off Revit's = FAIL, and that shape is the next thing to look at
  (it would be the school's fault seen on a public file, where anyone can repeat it). Nothing drawn = INCONCLUSIVE.

## STEP 6 — RESULT (2026-12-23): patch 0005 on the public samples, held-out — PASS on four samples, nothing drawn on the fifth
Debug reader = `10a3c6ae` + #2101's diff + patch 0005; against the plain head, both read the direct way; `step6.out`, `<sample>_b.cmp.log`, `<sample>_b.var.log`. Nothing was tuned on these files.
| public sample | boxes on the head | leave the box | of those within 50 mm of Revit's | worst gap: Revit's corners to ours / ours to Revit's | railings that had no body and now have Revit's | worse | verdict |
|---|---|---|---|---|---|---|---|
| Snowdon Towers Architectural | 205 | 16 (Hermite) | 16 | 0.04 / 6.22 mm | 3 (1.58 / 2.16 mm) | 0 | PASS |
| Snowdon Towers Facades | 39 | 2 (Hermite) | 2 | 1.14 / 6.43 mm | 0 | 0 | PASS |
| Golden Nugget, architecture and engineering | 63 | 1 | 1 | 0.00 / 0.11 mm | 3 (1.58 / 1.70 mm) | 0 | PASS |
| Japanese sample, structure | 1 | 1 (Hermite) | 1 | 1.37 / 1.50 mm | 0 | 0 | PASS |
| Golden Nugget, building services | 44 | 0 | | | 0 | 0 | INCONCLUSIVE (nothing drawn) |

- **26 shapes newly drawn on models the patch had never seen (20 from boxes, 6 railings that had no body at all), every one within 6.5 mm of Revit's own body, 0 elements worse, no other body moved.** With Jebel's 83 that is
  109 of 109 drawn shapes judged right against Revit's own export of the same file. The school's 4 misplaced shapes stay the only fault seen, on the one file that has no Revit export.
- **The six railings matter for the upstream thread:** rvt-rs keeps its Hermite reader off because three railings it checked "weren't Revit's bodies". Here six railings of two of Autodesk's own samples, refused before for
  a Hermite surface and written with no body, come out within 2.2 mm of Revit's export. Public files, Revit's own IFC: anyone can repeat it. A draft for the owner, not posted: `~/rvt_luggage/REPLY_2373_PUBLIC_SAMPLES_DRAFT.md`.
- **Most Hermite boxes of the samples do not reach the patch:** of the 70 refused for a Hermite surface on our pin, 20 draw; on Snowdon Towers Facades 24 stop next at `disconnected parametric trim in model coordinates`,
  on Snowdon Towers Architectural 43 boxes are `face regions need subdivision` and 127 have no saved mesh.
- **Cost, again the face grid:** the 16 on Snowdon Towers Architectural are 87,544 triangles against Revit's 2,896; the 2 on Facades 93,503 against 3,362; the 3 railings of Golden Nugget 733,806 against Revit's 900,048 (there Revit is the heavier one).

## STEP 7 — SPEC: the room rule (2026-12-23, written before the run; owner: *"So thus we just corrected our figures and it improved?"*)
The hand check of T6 showed the board's referee is wrong for rooms: Revit's IFC export writes a room as its plan outline pushed straight up, while Revit's own Volume parameter for the room (exported as a property) is the
room it computes. Until now only the written finding was corrected; the figures still count such rooms as wrong.
- **Rule:** an `IfcSpace` in both files, same class, with a body on our side, is RIGHT when it is within 50 mm of Revit's IFC body (as before) OR when our body's volume is within 0.1 % of Revit's Volume parameter for that
  room. A room with no Volume parameter in Revit's file (an area, an unplaced room) is judged by the IFC body alone, as before. The parameter is read in the file's own volume unit and turned into cubic metres by the unit the file states.
- **Issue it proves or disproves:** "the rooms counted not right are mostly right by Revit's own measure". `§ROOM_RULE` per model: rooms in both, right by the IFC body, right by the parameter only, still not right by either, and the
  model's right count before and after. RED: a room whose body is scaled by 1.01 in height must NOT pass the parameter test. No room with a parameter = INCONCLUSIVE for that model.
- **Scope:** a figure correction only. No reader code changes. Applied to the product reader's outputs (Jebel: `<model>_m`; samples: the head's `<sample>_n`).

## STEP 7 — RESULT (2026-12-23): the room rule applied — two samples gain 56 rooms, Jebel does not move (`room_rule.log`, `room_rule.py`)
| model | rooms in both | with a Volume parameter in Revit's file | right by the IFC body | right by the parameter only | still not right | model right, before -> after | verdict |
|---|---|---|---|---|---|---|---|
| Snowdon Towers Architectural | 199 | 99 | 154 | **40** | 5 (none has a parameter) | 5,452 -> **5,492** of 6,299 | PASS |
| Golden Nugget, architecture and engineering | 86 | 86 | 70 | **16** | 0 | 2,230 -> **2,246** of 2,995 | PASS |
| Jebel Architecture | 94 (65 rooms, 29 areas) | **0** | 79 | 0 | 15 | 1,911 -> 1,911 of 2,299 | INCONCLUSIVE |
| Japanese sample, architecture | 193 (113 rooms, 80 areas) | **0** | 0 | 0 | 193 | 4,391 -> 4,391 of 5,981 | INCONCLUSIVE |
| Snowdon Towers Structural | 7 | 0 | 2 | 0 | 5 | 1,237 -> 1,237 | INCONCLUSIVE |

RED: a body 1 % taller passes the parameter test on 0 rooms. The eight other samples hold no room.
- **The twelve samples on the head: 38,064 -> 38,120 right of 42,056 (90.5 -> 90.6 %).** All 86 rooms of Golden Nugget are right; on Snowdon Towers 194 of 199.
- **Jebel's figure does not change, and the rule cannot judge it:** its file carries no Volume parameter on any room (Revit writes one only where the project computes room volumes), and the same holds for the Japanese
  sample. There the IFC body stays the only referee, with the weakness the hand check showed: a room that stands inside a taller extruded IFC body would read "off" while being right. Jebel's 15 rooms and the Japanese
  sample's 193 that are not right are therefore NOT proven reader faults; 10 of Jebel's 15 are drawn from the record's box (`§BOARD_GROUP` spaces), which is a different thing and still open.
- From here the samples' boards are read with this rule (`room_rule.py` after `one.sh`); it is a second pass over the board's rows, the board's own cells are unchanged.

## STEP 8 — the same scrutiny turned on our own claims (2026-12-23; owner: *"Has our previous upstream messaging need changing with such scrutiny?"*). Spec and result in one block: the check was a re-read of kept data, no reader run.
**Issue:** "the rooms showed that 'within 50 mm of Revit's IFC body' can call a right thing wrong. Can it also call a doubtful thing right? Do the figures we POSTED upstream, and the ones in the unposted draft, hold under a second measure?"
- **What was posted and depends on a Revit reference: one claim, the doors of rvt-rs #2373** ("76 of 80 within 5 cm, median difference 0.000 m, 68 triangles per door, Revit's 76"), measured then against the later copy.
  Re-measured the same way against the true twin (`§UP_RECHECK`): **76 of 80, 0.000 m, 68, Revit's 76.** It stands, digit for digit. The refusal lists we posted are the reader's own diagnostics and do not depend on any reference.
- **A second measure for the shapes the Hermite patch and #2101 draw: our body's volume against Revit's body's volume** (`§SECOND_MEASURE`, `second_measure.log`):
  | newly drawn | n | volume ours / Revit's | part thickness (4 V / A) | reading |
  |---|---|---|---|---|
  | Jebel: doors 4, furniture 20, sign elements 56, ELV furniture 1 | 81 | 0.993 to 1.006 | 9 to 271 mm | agrees |
  | Samples: generic models 18, member 1, column 1 | 20 | 1.000 to 1.007 | 97 to 681 mm | agrees |
  | Jebel Structure: beams | 36 | 1.086 to 1.099 | 24 mm | ours larger |
  | Jebel Architecture: sanitary terminals 23, generic models 6 | 29 | 1.025 and 1.274 | 7 and 8 mm | ours larger |
  | Samples: railings | 6 | 1.002, 1.112, 1.112, 1.219, 1.219, 1.228 | 8 to 22 mm | ours larger on 5 |
- **Reading, and it changes two lines written earlier in this file.** 102 shapes agree by both measures (the 101 of the first two rows and one railing). On 70 shapes, all of them thin parts, the surfaces are within 2.2 mm but our volume is 2.5 to 27 % above Revit's. Both meshes
  are faceted; on a part 8 mm thick a millimetre or two is within what faceting alone does, and these meshes cannot tell that apart from a real difference in shape. So **"109 of 109 drawn shapes judged right" (STEP 6) and "every
  one within 5 mm of Revit's" (STEP 5) are true by the board's distance bar and NOT proven for those 70**: the bar is too wide for thin parts. Not a fault found; a claim that was stronger than its evidence.
- **The six railings, looked at one by one (`railing_check.py`):** the same number of separate parts as Revit's on all six (99, 99, 100, 86, 70, 48), the same extents within 1 mm, and OUR mesh is not watertight: 2,464 to 3,732 open
  edges each, Revit's 0. The upstream draft (v3) now gives the volume column and says the railings are not proven; its clean case is the other 17 elements.
- **Rules to add before the next score:** (1) a tolerance that follows the part: the distance bar as a fraction of the part's own thickness, not 50 mm for everything; (2) volume beside distance on every newly drawn body, printed, never
  folded into one verdict; (3) a watertight count for our own meshes (open edges), since a shape with open seams has no volume to speak of. The teacher for thin parts is the Design Transfer View's exact faces, not the triangles.

## STEP 9 — SPEC: the hardened board (2026-12-23, written before any code; the three rules STEP 8 owes)
**Issue it proves or disproves:** "the count of right elements holds when a part is judged at its own scale and by a second measure". A probe of the kept rows, made to set the bar, already gave one answer before
any rule was written (`probe_th.py`, counts only): **3,434 Structure beams counted right are round bars in Revit's export (26 sides, 50 mm across) and a square box of the same size in ours** (body source = the
beam's axis). The old verdict missed it for a plain reason: figure A measures Revit's CORNERS to our triangles, and every corner of a bar lies in its two end planes, which the box shares: 0.04 mm. The two-way
area figure C read 10.5 mm, under 50 mm. So the board called them right.
- **Rule 1, the bar follows the part.** Thickness of a part = 4 x volume / area of Revit's body (a plate reads twice its thickness, a bar its diameter; the measure STEP 8 used). The bar = the same share of the
  part that 50 mm is of a wall: **50 mm / the median thickness of Jebel's walls = 50 / 229.6 mm = 0.218** (407 walls with a closed Revit body, Architecture 329, Structure 78; measured once, fixed from here,
  printed in `§BOARD_BAR`), and never above 50 mm. The owner's own case agrees: 2 mm on an 8 mm bar is over it (1.7 mm). A part whose Revit body has no sound volume keeps 50 mm and is counted apart as
  `bar=default`. **The verdict keeps its shape and only the bar changes:** `off` = figure A over the bar; `hidden` = figure B or C over the bar (B, our corners to Revit's triangles, is exact where C is 400 sampled points: at a
  bar this tight a sample must not decide); else `within`. Counts at 2.5, 5 and 10 % of the
  thickness are printed beside it (`§BOARD_BAR_LADDER`), so the one figure is never read alone.
- **Rule 2, volume beside distance, never one verdict.** Per element with a body on both sides: our volume / Revit's, in one of the cells `agree` (within 1 %), `near` (1 to 2.5 %), `ours larger`, `ours smaller`,
  `no volume` (with the side and the reason). The 1 % and 2.5 % are the edges of the gap STEP 8 measured (agreeing shapes 0.993 to 1.007, doubtful ones from 1.025). `§BOARD_VOLUME` = the cross table of the hardened
  distance cell against the volume cell. "Right" stays a distance-and-class count; "right and volume agrees" is printed beside it as its own number. `compare.py` prints the same two columns for every newly
  drawn body (`§BOARD_COMPARE_NEW`).
- **Rule 3, a mesh has a volume only if it is closed.** Corners welded at 0.01 mm; per element and per side: open edges (an edge of one triangle), edges of more than two triangles, and faces wound against their
  neighbours. Open edges = `no volume`. Faces wound the wrong way on a closed mesh are turned to agree with their neighbours first (per connected shell), counted, and the volume is the sum of the shells; if that
  cannot be done the cell is `no volume`. `§BOARD_OPEN` (elements with open edges, ours and Revit's, by our body source) and `§BOARD_WINDING` (the same for faces wound inward). The probe saw the second on all
  3,434 boxes: one face of each is wound inward, which made the old volume figure read 0.857 where the true one is 1.286.
- **RED controls, one per rule, each built from numbers (`§BOARD_RED_HARD`):** (bar) an 8 x 8 x 1000 mm bar moved 2 mm sideways is `within` at 50 mm and NOT within on its own bar, and a 200 mm wall moved 2 mm
  stays `within`; (the case found) a 26-sided bar 50 mm across against the square box around it is `within` at 50 mm, NOT within on its own bar, volume cell `ours larger` at 1.286; (volume) a box 10 % thicker
  reads `ours larger` 1.100, itself 1.000, and with one face wound inward still 1.000 with 2 turned triangles counted; (open edges) a closed box 0, the same box without one triangle 3, the box with every face
  on its own corners 0.
- **RED, nothing else moved (`§BOARD_HARD_SAME`):** the old cell of every element (`shape`, the 50 mm verdict) in the new rows equals the kept `<model>_m.json`, element by element. One difference = FAIL.
- **Verdict words.** `§BOARD_HARD verdict=`: FAIL if a RED control fails; INCONCLUSIVE if no element was judged; else PASS (the board can be trusted). Per model `right at 50 mm -> right on its own bar`, and
  beside it `and volume agrees`. `§HARD_SUM` for the seven. A volume table with no closed pair = INCONCLUSIVE for that model.
- **Scope.** The referee only: no reader code changes. Run on the kept outputs (`ref/<model>`, `ours/<model>_m`), no reader run, nothing over 500 MB is opened. The rows keep the old cell, so `groups.py`,
  `sum.py`, `compare.py` and `room_rule.py` read them as before. What the rule cannot do: it does not tell a moved thin part from a wrongly shaped one (both are "over the bar"), and the volume of a part with a
  hollow closed inside it is over-counted on both sides alike.

## STEP 9 — RESULT (2026-12-23): the hardened board — `§HARD_SUM models=7 elements=14286 ; right at 50 mm=13125 (91.9%) -> right on its own bar=9571 (67.0%)`
Private: `~/.cache/rvt_bridge/runs/board_twin/` — `hard.py` (the three rules), `board.py` (calls them; the copy before is `board.py.pre_step9`), `hard.sh MODEL [SUFFIX]`, `sum_h.py`, `compare.py` (new line
`§BOARD_COMPARE_NEW`); logs `<model>_m_h9.board.log`, `<model>_m_h9.groups.log`, `sum_h9.log`, and for the samples `S??_n_h9.*`, `sum_h9_samples.log`. No reader run: every figure is the kept output read again (1 to 16 s a model).
| claim | measured | verdict |
|---|---|---|
| RED, one per rule, on all 19 boards | 8 mm bar moved 2 mm: `within` at 50 mm, `off` on its own bar (1.74 mm); 200 mm wall moved 2 mm: `within` (bar at its 50 mm cap). The found case: `within` at 50 mm, `hidden` on its own bar (9.82 mm against 10.47), volume 1.2857 `ours larger`. Box 10 % thicker 1.1000; itself 1.0000; one face wound inward 1.0000 with 2 triangles turned (the old figure read 0.6667). Closed box 0 open edges, one triangle out 3, faces on their own corners 0 | PASS |
| nothing else moved (`§BOARD_HARD_SAME`) | the old cell of every element equals the kept rows: 0 differing of 14,286 (Jebel) and of 42,056 (samples) | PASS |
| the newly-drawn line of `compare.py` | on a public sample that gained bodies with the pin move: 14 newly drawn, 13 within on their own bar and volume agrees, 1 not within and `ours larger`; where nothing is newly drawn it says INCONCLUSIVE | PASS |

**Jebel's seven models on the product (pin `10a3c6ae` + patch 0004), one line each** (`sum_h9.log`):
| model | elements | right at 50 mm | right on its own bar | of them with a body: volume agrees / near / ours larger / ours smaller / no volume to compare | our bodies with open edges |
|---|---|---|---|---|---|
| Architecture | 2,299 | 1,911 | 1,836 | 1,519 / 60 / 76 / 2 / 133 | 152 of 2,083 |
| Structure | 4,043 | 3,904 | **471** | 350 / 0 / 1 / 24 / 91 | 91 of 4,020 |
| Plumbing | 3,240 | 3,180 | 3,180 | 2,699 / 76 / 19 / 0 / 386 | 386 of 3,182 |
| Electrical | 1,595 | 1,494 | 1,457 | 1,014 / 86 / 196 / 0 / 161 | 161 of 1,561 |
| ELV | 242 | 111 | 111 | 102 / 0 / 0 / 0 / 9 | 9 of 143 |
| Mechanical | 2,746 | 2,515 | 2,506 | 2,408 / 57 / 0 / 0 / 41 | 41 of 2,533 |
| Signage | 121 | 10 | 10 | 8 / 0 / 0 / 0 / 2 | 2 of 121 |
| **seven** | **14,286** | **13,125** | **9,571** | **8,100 / 279 / 292 / 26 / 823** (51 more are containers with no body on either side) | **842 of 13,643** (Revit's own: 133) |

**What the three rules say, largest first:**
1. **One cause is 3,432 of the 3,554 elements the bar moved: Structure's short round bars drawn as square boxes.** Revit: 100 triangles, 26 sides, 50 mm across, 0.17 to 0.53 m long, 9 type names. Ours: 12 triangles, a box of
   the same length and width, made from the beam's axis with no section read (the reader's own record names no profile for them). Both measures say so: every one is over its own bar and 1.28 to 1.29 times Revit's volume.
   Structure is therefore 471 right of 4,043, not 3,904. **Honest edge:** by distance alone the case sits at 21.8 to 24.3 % of the thickness against a bar of 21.8 %: a hair over. It is the volume column that makes it
   plain; at 10 % of the thickness there is no doubt either (`§BOARD_BAR_LADDER`). This is why the two columns are never folded.
2. **Each of those bodies reads with one face wound inward, THROUGH THE MESHER USED HERE: not proven in the file, not proven on the canvas** (`§BOARD_WINDING`: 3,469 bodies, 6,938 triangles; Revit's 0).
   **Corrected the same day, before any merge:** the reader does not write these as triangles. It writes a swept solid (a rectangle carried along the beam's line), and the board meshes that with IfcOpenShell. One face comes
   out inward on 3,469 of 3,469 swept bodies and on 0 of the 3 written as a plain extrusion; on two public samples 77 of 77 swept, 0 of 47 extruded. A second test (each face's normal against the body's centre) agrees, but it
   reads the same mesh, so it is not a second measure of the FILE. Not known: whether the fault is in how the solid is written or in that one mesher, and what the product's own mesher (web-ifc) makes of it. What stands:
   it is why the old volume figure read 0.857 for them, and the volume column does not depend on it (faces are turned before the volume is taken).
3. **Open seams are the saved-mesh route and nothing else:** all 842 of our open bodies come from the saved mesh (median 42 to 420 open edges each, by model); 823 of them are counted right by distance and have no volume to
   check them by. Revit's own export has 133 open bodies (68 generic models, 35 of them Signage's; 34 sanitary terminals; 25 alarms; 6 others), so 133 parts keep the 50 mm bar (`bar=default`).
4. **Right by distance, volume not agreeing, 597** (near 279, ours larger 292, ours smaller 26): 271 light fixtures 2.7 to 4.4 % larger (Electrical 196, Architecture 75; thin parts of 18 to 64 mm, about 1.5 mm off) and
   127 more of them 1.1 to 1.8 % larger; 24 Structure beams from the saved mesh 4.5 % smaller (10 mm thick, one type); the rest small groups of fittings and terminals at 1 to 2.5 %. A lead for each, not a fault found.
5. **The other 122 real bodies the bar moved off `within`** (not the round bars): 81 keep Revit's volume while a surface is over the bar (20 Electrical generic models, 17 roofs, 17 cable tray fittings, then walls,
   coverings and others): one measure against the other, so a lead only; 21 are larger by volume too; 18 have no volume; 2 near.
- **The ladder, real bodies within** (13,274 real bodies in both): 50 mm 13,089; own bar 9,535; 10 % of the thickness 9,362; 5 % 8,766; 2.5 % 7,546.
- **Right by both measures (own bar, same class, volume within 1 %): 8,100 of 14,286.** That is the figure nothing measured here contradicts. 9,571 is right by distance at the part's own scale; 13,125 was right at 50 mm.

**Held-out, the twelve public samples** (the plain upstream head `10a3c6ae`, their kept `_n` outputs, no room rule; `sum_h9_samples.log`): **right at 50 mm 38,064 -> on its own bar 34,759 of 42,056**; with a body
34,506: volume agrees 28,256, near 691, ours larger 511, ours smaller 13, no volume 5,035 (our open bodies: 5,551 of 40,033; Revit's 312). The bar moved 3,307 real bodies there: 1,787 are larger by volume too
(1,694 of them pipe fittings 9 mm thick on two samples), 524 have no volume, 860 keep Revit's volume (walls mostly: of the 955 walls the bar moved on three samples, 685 keep Revit's volume: a lead), 88 near, 48 smaller. Nothing was tuned on them; the share 0.218 came from Jebel's walls.

**Does any of it pass the UPSTREAM RULE? No (owner asked 2026-12-23: *"Has upstream intent passed my conservative rule?"*). Nothing here is ready to send:**
| candidate point | what it has | what it lacks |
|---|---|---|
| a beam with no section read is drawn as the rectangle around it | public: on two Autodesk samples 77 of 77 such bodies are over their own bar AND larger than Revit's by volume (two measures agree); Jebel 3,432 | not re-run on upstream's `main` of today (the kept outputs are `10a3c6ae`, at least 11 commits and one release behind); the cause is not known (no section in the file, or one the reader does not read); it may be a fallback upstream already declares; it answers nothing the maintainer asked |
| one face wound inward | counted through one mesher only | everything: see result 2. A lead for OUR side first (what does web-ifc draw?) |
| the unposted draft v3 (17 elements) | its two measures agreed at 50 mm | its build is the old pin with patch 0005; not judged by the hardened board; it waits for the patch on the new pin |

**What this result does not show.** It does not say why a part is over its bar (moved, or another shape). `near` and the 84 / 860 "same volume, surface over the bar" are not judged either way. The bar's share is one
number taken from Jebel's walls; the ladder is printed so no reading depends on it alone. Rooms keep their own rule (STEP 7). No figure here was looked at in a viewer.

**Next:** see "Next action" in the RESUME block at the top (the beams first, by the owner's objective). For any patch judged from here on: a newly drawn shape counts only when it is within its own bar AND its volume agrees (`§BOARD_COMPARE_NEW`); open edges are counted, not waved through.

## STEP 10 — SPEC: the beams drawn as a rectangle along their line (2026-12-23, written before any reader run; first by the owner's objective: 3,470 of Jebel's 4,067 fallback blocks)
**Issue it proves or disproves:** "the real section of these beams can be reached from the `.rvt`, so the rectangle is not the end of the road". Private run folder: `~/.cache/rvt_bridge/runs/beam_round/` (`NOTE.txt`).
**Known before the run (kept data and the reader's source at our pin, no run):**
- The reader's record for all 3,472 beams drawn along their line says the section is resolved, as a width and a depth (50 x 50 mm on the bars), and names no refusal.
- That is the reader's DESIGN, stated in its source: a beam along its line keeps the extrusion of its section, as a wall does; its saved shape is read beside it for quantities only, and replaces the body only when the box is over five
  times the shape's size. The section kinds it knows from a family type are the rectangle, the I and the tube. No command-line switch draws such a beam from its saved shape. So this is not a bug to report: it is a choice with a measured cost.
- Only 2 of the 3,472 carry quantities taken from a saved shape (area, volume), and on those 2 the volume is Revit's body's to four digits. The other 3,470 carry a length only: for them the saved shape was not found, not read, or not accepted. Which, is B1.
- **B1, one capped reader run** (the product reader, the Structure model, with the reader's own per-element decision list and provenance): `§BEAM_DECISIONS` = for the 3,470, each stage and reason the reader gives, counted. INCONCLUSIVE if the
  list names none of them.
- **B2, by B1's answer, one of two.** (a) A saved shape is there and decodes: a debug build draws a beam from its saved shape when that shape's section area differs from width x depth by more than the reader's own section
  tolerance; judged by `hard.sh` + `compare.py`. (b) No saved shape: find where the round section is stored (the family type's parameters, as for the I and the tube) and what Revit's export reads it from.
- **Done means:** the 3,470 are within their own bar AND agree by volume, 0 elements worse elsewhere (`§BOARD_COMPARE`), the same on the two public samples' 77 bodies (held-out, counted not tuned). RED: the judge on the unchanged output still counts 3,470.
- **Not in scope:** upstream (on hold); the inward face (a lead about one mesher, STEP 9 result 2).

### STEP 10 — B1 RESULT (2026-12-23): `§BEAM_DECISIONS beams_along_their_line=3472 named_in_the_decision_list=0 -> INCONCLUSIVE`
One capped run of the product reader on the Structure model with its decision list and provenance (16.6 s, 1.9 GB peak; output equal in beam count to the kept one; `b1.log`, `b1.diag.json`). The list holds 600 decisions in 7 reasons
(374 records without an ElementId, 56 saved shape not used, 53 body is the record's box, 44 shaft openings, 36 no level, 34 another phase, 3 low confidence). **None is about a beam drawn along its line.** The reader records a decision
only where it gives something up; for these beams it gives nothing up in its own eyes. So B1 cannot say whether a saved shape is there: INCONCLUSIVE, as the spec said it might be.
**B2 changed to fit:** upstream ships a probe for exactly this question (`probe_re328_beam_meshes`: each such beam's body against the shape Revit saved for it, counts only). It is compiled at our pin, unpatched, and run on the Structure
model. Note before its run: by its own description that probe calls a section "equal" when its EXTENT across the line equals the saved shape's. A round bar and the square around it have the same extent, so "equal" there cannot tell
them apart: the same blind spot as the board's old figure A. What to read from it is the count of beams whose saved shape decodes whole.

### STEP 10 — B2 RESULT (2026-12-23): `§BEAM_SAVED_SHAPE beams_along_their_line=3517 saved_shape_whole=3508 none=9 -> PASS (the shape is in the file)`
Upstream's `probe_re328_beam_meshes` at our pin, unpatched, one capped run on the Structure model (12.6 s, 2.0 GB peak; `b2_re328.log`): of 3,517 beams the reader draws along their line, **Revit saved a shape that decodes whole for
3,508; 9 have none.** The probe's own "section" test reads all 3,508 as the same width as their body (ratio at most 1.01) and 3,468 as the same depth within 10 %: by extent the square and the round bar are one, as foreseen.
**Why the reader does not use the shape (read in its source at our pin, `src/ifc/saved_meshes.rs`, the beam branch, and `mesh_volume.rs`):** for a beam drawn along its line it reads the saved shape only to take quantities and to move the
ends, and both need a shape whose every face is a plane. A round bar has a curved face, so it gets neither, keeps the rectangle, and no refusal is written. The body is replaced by the saved shape in two cases only: the box is over five
times the shape, or the ends are not square. A column already has the third case (its saved shape's section is not its type's rectangle: drawn from the shape); a beam does not.

### STEP 10 — B3 SPEC (written before the build): a beam whose saved shape has a curved face is drawn from that shape
- **The change, in a debug copy of the product reader (pin `10a3c6ae` + patch 0004), one condition in the beam branch:** where the beam's saved shape decodes whole and has a face that is not a plane, the body is the saved shape
  (the same hand-over the box-over-five-times case uses), and no end is moved on it. Nothing else changes. It is OUR debug build, to measure; not a patch of the product and not a proposal to anyone yet.
- **`§BEAM_B3` on the Structure model:** `hard.sh` on the new output, `compare.py` against the kept product output. PASS = the 3,432 leave the fallback list by BOTH measures (within their own bar, volume within 1 %), 0 elements worse,
  no body changed outside the beams drawn along their line (`§BOARD_COMPARE changed body`). Counted beside it: triangles added (the cost; the perf budget asks for it), open edges on the new bodies.
- **RED:** the unchanged product output through the same judge still shows the 3,432 (that is STEP 9's own row, re-read, not re-argued).
- **Held-out:** the two public samples that hold the same kind of body (77), one capped run each with the same build: counted, not tuned.
- **Then the other six Jebel models** with the same build, one capped run each (the big Architecture file under the lock and the cap): 0 worse is the bar; a model with no such beam says INCONCLUSIVE for the gain and still owes the 0 worse.

### STEP 10 — B3 RESULT, first try (2026-12-23): `§BEAM_B3` PASS on Jebel Structure and one public sample, **FAIL on the control sample: the rule was too wide**
The first rule was "the saved shape is whole and has a curved face". Logs: `try1/*.judge.log` (the judge `b3_judge.py`; its RED on the unchanged output reads FAIL with 3,471 not right, as it must).
| model | beams along their line | moved to the saved shape | of them right by both measures | worse | body changed elsewhere | triangles on those beams (Revit's own) | verdict |
|---|---|---|---|---|---|---|---|
| Jebel Structure | 3,472 | 3,461 | 3,461 (volume 0.999 of Revit's, 0.5 % of the thickness off) | 0 | 0 | 41,664 -> 537,464 (360,924) | PASS |
| public, a Japanese structural sample | 109 | 66 | 66 | 0 | 0 | 1,308 -> 66,108 (17,518) | PASS |
| public, Golden Nugget | 15 | 13 | 11; 2 have open edges, so no volume | 0 | 0 | 180 -> 21,484 (5,316) | FAIL |
| **public, Snowdon Towers Structural (the control: 377 beams already right by both measures)** | 377 | **377** | 306; **71 lost their volume to open edges** | **71** | 0 | **58,812 -> 491,436 (58,812)** | **FAIL** |
- **On Jebel Structure the model goes from 471 to 3,924 right of 4,043 on the part's own bar, and from 356 to 3,817 right by both measures.** Nothing outside those beams changed in any model.
- **What the control showed:** the 377 beams of Snowdon Towers Structural were drawn with their real section (an I shape read from the type) and were right, with exactly Revit's triangle count. Their saved shape has curved faces too
  (the fillets of a rolled section), so the wide rule threw a right body away for a heavier one, eight times the triangles, and 71 of them with open seams. A rule must not touch a body that is already right.
- **Second rule (spec, before its build): the same, and only where the body the reader drew is a plain rectangle.** A rectangle's prism has flat faces only, so a whole saved shape with a curved face cannot be that rectangle: the test
  cannot be wrong about a right body. Same judge, same four models; the control must now read "moved 0, worse 0".
- **Left for a later step, counted now:** beams whose saved shape has only flat faces and is still not the rectangle (21 on the Japanese sample, 2 on Jebel Structure), 8 Jebel beams whose saved shape does not decode whole (the Hermite
  group), and the cost: our saved-shape bodies carry 1.5 to 4 times Revit's triangles on these beams, and every one is written out in full where Revit's export shares one shape among the copies of a type.

### STEP 10 — B3 RESULT, second try (2026-12-23): the narrowed rule — PASS on Jebel Structure and one public sample, NO-OP on the control as wanted, **FAIL on one public sample for 2 bodies with open seams**
Rule: the beam's saved shape is whole, has a face that is not a plane, AND the body the reader drew is a plain rectangle. Debug reader = pin `10a3c6ae` + patch 0004 + `b3_beam_curved.patch` (private, 60 lines of diff, one condition and one
helper). One capped run per model; every output read the same direct way as its base; logs `<model>_r.judge.log`, `<model>_r.log` in the run folder.
| model | beams along their line | moved to the saved shape | of them right by both measures | worse | body changed elsewhere | triangles on those beams (Revit's own) | verdict |
|---|---|---|---|---|---|---|---|
| Jebel Structure | 3,472 | 3,461 | 3,461 | 0 | 0 | 41,664 -> 537,464 (360,924) | **PASS** |
| public, a Japanese structural sample | 109 | 66 | 66 | 0 | 0 | 1,308 -> 66,108 (17,518) | **PASS** |
| public, Snowdon Towers Structural (the control) | 377 | **0** | — | 0 | 0 (the output equals the product's but for its stamps) | 58,812 -> 58,812 | **NO-OP, as wanted** |
| public, Golden Nugget | 15 | 13 | 11 | 0 | 0 | 180 -> 21,484 (5,316) | **FAIL (2 unproven)** |
RED: the unchanged product output through the same judge reads NO-OP with 3,471 beams left not right; it cannot read PASS.
- **Jebel Structure: 471 -> 3,924 right of 4,043 on the part's own bar; 356 -> 3,817 right by both measures.** Jebel's seven models with it: 9,571 -> **13,024 of 14,286** on the own bar (the other six hold no beam drawn along its
  line, so the changed branch cannot be reached in them; said from the kept rows, not from a run). Fallback blocks on Jebel: 4,067 -> 606.
- **The 2 that fail on Golden Nugget:** drawn from the saved shape, 0.7 mm from Revit's on parts 115 mm thick, and the old volume figure reads 1.000; but our mesh has 962 and 1,661 open edges (234 and 391 still open when corners are
  welded at 1 mm), so the board has no volume for them. Unproven, not shown wrong. It is the saved-shape seam fault STEP 9 counted (842 bodies on Jebel), met again.
- **Left on the line and still not right** (their saved shape has only flat faces, or does not decode whole): Jebel Structure 10 (8 of them the Hermite group), the Japanese sample 21, Golden Nugget 1.
- **Cost, stated because the budget asks for it:** on Jebel Structure the whole model goes from 464,229 to 960,029 triangles; on these beams ours is 1.5 times Revit's own count there and 3.8 to 4 times on the two samples. Each body
  is written out in full, where Revit's export shares one shape among all copies of a type (3,464 of Jebel's are shared copies in Revit's file).
- **What this does not show.** It is a debug build: no product build, no browser run, no witness of the product's own (W-RVT-PIN-MOVE and its three) has been run with it. Only 4 models hold such beams. The rule's safety rests on one
  argument (a rectangle has flat faces only) and one control model.

### STEP 10 — the second measure that shares no tool with the first: Revit's OWN volume figure (2026-12-23, harvested from the last visit's export, no new run of Revit)
`§HARVEST_QTY` (run folder `board_twin/`, the Structure export's quantity sets read as the file states them): Revit writes its own volume for 3,472 of the 3,472 beams drawn along their line. Against that figure, p1 to p99:
Revit's own mesh 0.9903 to 0.9906 (a 26-sided bar against a true circle is 0.9903, so the figure is the exact shape, not a mesh); **ours before the fix 1.2699 to 1.2746; ours after 0.9894 to 0.9897.** So a number Revit computed
itself, with no mesher of ours or theirs between, says the same as the board: a quarter too much before, and after it the same one percent short that Revit's own triangles are. This closes the doubt left when the inward face was
withdrawn (both board measures pass through one mesher). `§FIVE_IDS` (the same hour, `beam_round/five/`): the 5 ids of Revit's Architecture export above our largest id are in neither the reader's 3,195 decoded elements nor its
decision list; they are 4 curtain wall members and 1 panel made by Revit 2026 on opening the 2025 file. Not a reader fault; no Revit 2025 export is needed.

**State of the item: the cause is found and a one-condition fix is measured. Not shipped.** Before it can ship: (1) the seam fault, or a rule the owner accepts for "within its bar, no volume" bodies (his rule: any fail stops a push);
(2) a clean patch on the product branch with its own witness and the four pin witnesses; (3) the triangle cost (one shared shape per type is the lever, the lane's "face grid" item is the other); (4) the flat-faced case.

## STEP 11 — SPEC: Revit's OWN quantities as columns of the hardened board, all 19 models (2026-12-23 evening, written before the script; the first unused item of `RVT_LANE.md` "⚖ HARVEST")
**Issue it proves or disproves:** "for every element Revit wrote a quantity for, our body can be judged against a number Revit computed itself, with no mesher of ours or theirs between". The board's volume column compares two
MESHES (ours, and Revit's Reference View body through one kernel); both measures of STEP 9 therefore pass through that mesher, a Revit body that is open or cannot be meshed leaves an element with no volume cell, and a body of
ours with open edges has no volume at all. STEP 10 used the figure once, by hand, on one class of one model (ours 1.27 before the beam patch, 0.990 after, Revit's own triangles 0.990).
- **What is read** (the Reference View exports already here, a text read of each file, no reader run, no Revit): every `IfcElementQuantity` and the element it is given to: `NetVolume`, `GrossVolume`, and the surface-area
  quantities it holds. Joined to the board's rows by ElementId; all products of one ElementId are one element (the board's rule), their figures summed.
- **The figure must earn its place, per quantity set (the data decides, not the name):** a set's volume figure is USABLE for a class when Revit's OWN closed mesh of the same element agrees with it on that model set
  (the share within 2.5 %, printed; usable = at least 95 % of at least 20 elements). Net is tried first, then Gross. A set that fails is printed and not used: it means the figure is another quantity than the body
  (a wall's gross volume before its openings, a layered part), not that a body is wrong. The same for a surface-area figure against Revit's own mesh area.
- **Columns added (a file beside the rows, the hardened rows are not rewritten):** `q_vol` (Revit's figure), `q_cell` = ours / figure with STEP 9's own limits (agree within 1 %, near within 2.5 %, else ours larger / ours smaller;
  a faceted round bar is 1 % under its true volume, so `near` is the honest cell for it), `q_area_cell` likewise for the area where a usable area figure exists.
- **What the step reports, per model and summed:** (a) coverage: elements with a usable figure, by class; (b) the two measures side by side where both exist, as a table (mesh cell against figure cell), and every disagreement
  counted by class and cause; (c) **elements the mesh measure could not judge and the figure can** (Revit's body open or not meshed, ours closed); (d) **bodies of ours with open edges, which have no volume: judged by surface
  area against Revit's own area figure where one is usable** (the 842 "no volume" bodies of Jebel, the lane's "unproven" class).
- **RED:** the Structure rows of the reader BEFORE patch 0006 (`S_m`) must read `ours larger` for the 3,471 beams drawn as a rectangle (STEP 10's hand figure, 1.27); the rows after it (`S_w`) must not. A judge that reads both alike is not a judge.
- **VACUOUS:** a model whose export holds no quantity set, or no usable one, says INCONCLUSIVE for itself; the sum names how many models were judged.
- **Not in it:** no board cell is changed and no "right" total is restated by this step: it adds a measure. Folding it into the verdict is a later decision, after its disagreements are read. Upstream: on hold.

## STEP 11 — RESULT (2026-12-23 evening): Revit's own figure judges 17,040 bodies of 19 models and says the same as the mesh measure on 99.3 % — `§QTY_SUM models=19 judged=19` (`qty.log`, `qsum19.log`; scripts `qty.py`, `qty.sh`, `qsum.py`)
```
§QTY_SUM models=19 judged=19 rows=56342 with a Revit body=54218 ; usable volume figure=17926, ours judged by it=17040, NEWLY judged (no volume cell from the meshes)=95 ; usable area figure=6427 ; ours with open edges=947, judged by area=105, backed=105
§QTY_CAL sets with a usable volume figure=10 of 15 ; with a usable area figure=6 of 26
§QTY_TWO_MEASURES mesh cell (rows) against figure cell (columns), elements with both=16945 ; the two say the same (right / not right)=16832 (99.3 %)
§QTY_TWO | mesh \ figure | agree | near | ours larger | ours smaller |
§QTY_TWO | agree | 15933 | 69 | 0 | 3 |
§QTY_TWO | near | 250 | 10 | 0 | 0 |
§QTY_TWO | ours larger | 34 | 11 | 484 | 1 |
§QTY_TWO | ours smaller | 65 | 0 | 0 | 85 |
§QTY_RED model=S the beams drawn along their line before the beam patch: figure cells BEFORE={'agree': 1, 'ours larger': 3471} AFTER={'agree': 3454, 'ours larger': 10, 'near': 8} -> RED AS EXPECTED
§QTY_RED_AREA model=S the same beams by Revit's own AREA figure: BEFORE={'agree': 2, 'ours larger': 3470} AFTER={'agree': 3463, 'ours larger': 9} -> RED AS EXPECTED
```
**What was read.** Every one of the 19 Reference View exports holds quantity sets (`§QTY_READ`, 19 of 19). **Seven of the twelve public samples state their volumes in cubic feet and their areas in square feet** (`§QTY_UNITS`: an
`IfcConversionBasedUnit` in the file's unit assignment); Jebel's seven and five samples are in m3 / m2. Each file's own unit is resolved and every figure brought to m3 / m2.
**Found on the first run, said in full because the script was changed after it:** the first read took every volume as m3. Almost no set passed its calibration (2 of 15), the RED read "NO RED", and the ratio 0.0283 stood in every
percentile line: a cubic foot. The fault was the read, not the threshold; no limit was moved.
**Which figures earn their place** (Revit's own closed mesh against Revit's own figure, pooled; usable = at least 20 elements, 95 % of them within 2.5 %):
| quantity set | volume figure | area figure |
|---|---|---|
| beams (5,976 calibrated) | net, 98.4 % within; Revit's mesh is 0.992 of it at the median | `NetSurfaceArea`, 99.4 % |
| proxies (4,221) | net, 95.7 % | not usable |
| members (3,686) | net, 97.4 % | not usable (71.5 %) |
| plates (1,639), slabs (1,295), columns (447), footings (36), and the three sets that come with an opening's set | net, 98.9 to 100 % | columns and footings usable; plates and slabs not (their area is one face: the mesh is 2.1 to 2.3 times it) |
| **walls (2,935)** | **NOT USED: 81.6 % within by net, 71.2 % by gross.** The figure is another quantity than the exported body for one wall in five (openings, joins, layers: not taken apart here) | not usable (a side area) |
| stair flights (112), a roof-with-slab set (68, the figure 10.76 times under the mesh on imperial files: a square-foot factor in a volume, Revit's own; a lead, not looked into), ramps (2) | NOT USED | |
| pipes, ducts, cable carriers, coverings | no volume figure | not usable (cross-section and outer-surface figures, not the whole surface) |
**What the two measures say together.** On 16,945 bodies that have both, they give the same answer (right / not right) on 16,832. The 113 that differ:
| n | class, body source | the meshes say | Revit's figure says | reading |
|---|---|---|---|---|
| 53 (Jebel 24, samples 29) | beams drawn from their saved shape | ours smaller | agree | Revit's exported body is larger than Revit's own figure for these: by the figure ours is right. The rooms' case again (STEP 7) |
| 36 (samples) | members drawn from their saved shape | 24 ours larger, 12 ours smaller | agree | the same |
| 21 (samples) | proxies drawn from their saved shape | ours larger | 10 agree, 11 near | the same |
| 3 (samples) | slabs | agree | ours smaller | not looked into |
So about 110 bodies the board counts "not right by volume" are right by Revit's own number; on Jebel that is 24 beams. **No total is restated here** (the spec): they are named so the next re-score can count them.
**What the figure judges that the meshes could not:** 95 bodies with no volume cell (Revit's body open or not meshed), **all 95 read `ours larger`: 91 are stand-in boxes or record boxes, 4 (one sample) are columns drawn from the record with a join cut** (Jebel 63, all boxes: Signage 35, ELV 18, Architecture 8,
one each in Structure and Plumbing). No surprise, and now a number: a fallback block is larger than Revit's own volume wherever Revit states one.
**Bodies of ours with open edges (the "unproven" class).** They have no volume. Where the set has a usable AREA figure they can be judged by surface: **105 judged, 105 agree** (103 of them within their own bar by distance). On Jebel:
824 bodies are right by distance with open edges; **94 of them now have a second measure and all 94 agree (Structure 90 of its 91, Architecture 4)**. The other 730 are in sets with no usable area figure (MEP parts, proxies,
members, plates, slabs): still unproven. `§QTY_RED_AREA` shows the area figure can fail (3,470 square boxes read `ours larger`).
**The beams of patch 0006 by this measure:** ours / Revit's figure 0.9907 to 0.9909 (p1 to p99, 3,461 beams), Revit's own mesh / its figure 0.9916 to 0.9918. (STEP 10's hand figures were 0.9894 and 0.9903, from the rows' older volume
sum; these are from the closed-mesh volume of STEP 9. Either way ours is 0.1 % under Revit's own triangles and both are a faceted bar under a true circle.)
**What it does not show.** Walls, stairs, roofs, pipes, ducts and fixtures have no usable figure: 17,926 of 54,218 bodies have one (Jebel 5,793 of 13,803). The samples' rows are the plain upstream head (`_n`), not the product.
The calibration uses Revit's own mesh, so a set where Revit's mesh and figure differ for most elements is dropped, not explained. Nothing here passes the upstream rule or is meant to.
**For the next patch (0005, Hermite shapes):** of its 70 thin shapes that passed distance only, the 36 Structure beams have a usable volume figure; of the 29 Architecture terminals and generic models only the generic models (proxies) do (the export gives a terminal no quantity set); the 5 railings have none (their set holds a length). Judge by `q_cell` beside the mesh cell where there is one
(`qsum.py MODEL:SUFFIX …`; the cells are written to `MODEL_SUFFIX_q11.cells.json`).

## STEP 12 — patch 0005 (the saved-mesh recovery, with a railing stop) on the current pin, by the hardened board and Revit's own figures (2026-12-23 evening; spec and full result: `RVT_LANE.md` §RVT-HERMITE-ON-PIN; witness W-RVT-HERMITE-SHAPES)
Rows: base = suffix `w` (Structure and the samples) and `m` (the other six Jebel models: the same reader's text); the first cut = suffix `x`; the final cut = `x` where its output is the first cut's text (17 of 19 models) and `y` on the two samples it changes.
Run folder `~/.cache/rvt_bridge/runs/hermite_pin/` (`NOTE.txt`).
```
§HARD_SUM models=7 elements=14286 ; right at 50 mm=13230 (92.6%) -> right on its own bar=13108 (91.8%) ; … volume agrees=11553, near=279, ours larger=292, ours smaller=26, no volume to compare=907        (before: 13146 / 13024 / 823)
```
| model | blocks before | leave the block | within their own bar | by volume | surface area, ours against Revit's | worse | still a block or no body |
|---|---|---|---|---|---|---|---|
| Jebel Architecture | 162 (63 name a Hermite surface) | 47 | 47 | none has one (open seams) | 1.001 to 1.006 of Revit's mesh | 0 | 115 |
| Jebel Structure | 40 (32) | 28 beams (+8 other beams nearer) | 28 | none (open seams) | 0.999 of Revit's own area figure, all 28 (1.023 to 1.025 of Revit's mesh, which is 0.976 of that figure) | 0 | 12 |
| Jebel ELV | 131 (1) | 1 | 1 | none | 0.999 of Revit's mesh | 0 | 130 |
| Jebel Electrical, Plumbing, Mechanical, Signage | 503 (19) | 0 | | | | 0 | 503 |
| public, Japanese structural sample | 21 (1) | 1 column | 1 | none | 1.001 | 0 | 20 |
| public, Snowdon Towers Facades | 63 (28) | 2 | 2 | none | 1.000 of Revit's own area figure | 0 | 61 |
| public, Snowdon Towers Architectural | 270 (35) | 16 generic models | 16 | none | 0.999 to 1.000 | 0 | 254 (3 railings held back by the rule) |
| public, Golden Nugget architecture | 312 (11) | 1 member | 1 | agrees (closed) | 1.000 | 0 | 311 (3 railings held back by the rule) |
| the other eight samples | | 0 | | | | 0 | their IFC text equal to the base reader's but for its stamps |
- **Jebel: 13,024 -> 13,108 of 14,286 right on the part's own bar; 11,553 by both measures, unchanged, because every one of the 76 new bodies has open seams and so no volume. Fallback blocks 606 -> 530 (stand-in boxes 391 -> 315).**
- **What "unproven" means here, with the measure an open mesh does have:** all 95 newly drawn bodies with open seams are within their own bar and carry Revit's surface area to within 1 % (67 against Revit's mesh, the 2 facade parts also against Revit's own area
  figure; the 28 beams against Revit's own area figure). The 96th, a member, is closed and right by both measures. By the owner's rule they ship as unproven and are counted as such; the seam fault is the item that turns them into "right by both".
- **STEP 8's line "36 Structure beams 8.6 to 9.9 % larger by volume: not proven" is answered:** the larger volume was measured against Revit's EXPORTED mesh, which for these beams is 0.906 of Revit's own volume figure and 0.976 of its own area
  figure. Against the figures ours is 0.999 by area. The cruder body was the export, as with the rooms (STEP 7) and the 53 beams of STEP 11.
- **Railings are the one class that fails,** as upstream said of its own three: of six on two public samples three are over their own bar (corners 2.9 to 3.6 mm off on parts 8.3 mm thick, 97 % of Revit's surface) and two carry 5 % more surface.
  The final cut holds a railing back (it stays without a body, as on `main`); nothing else changes between the cuts.
- **The board's rows that are still blocks after it, by the reason the reader now gives (Jebel):** Electrical's 19 are a spline profile (upstream's #2101); Architecture's 16: 10 a spline profile, 2 still outside the repair scope (one is the runaway
  shape the cap holds), 4 other trims; Structure's 4 an open trim loop.

## STEP 13 — SPEC: upstream's CURRENT build with its own switch, on the public samples only (2026-12-23 night, written before the build; owner: *"Do that one run on his current build first"*)
STEP 12's figures are on our pin (`10a3c6ae`) with our patches. Upstream's `main` is now `3c03ca81` (v0.30.0 + 23 commits, 32 past the pin); its recovery is still off by default, its scope stop and its `1e-9` area limit are still in the source (read, not run).
Nothing can be said to its maintainer about HIS code from a build 32 commits old with three patches of ours on it.
- **Issue it proves or disproves:** "on upstream's own build of today, with upstream's own switch and nothing of ours, the recovery draws Revit's bodies on public Autodesk samples". A wrong answer = nothing draws (then the switch alone is not the
  news), or a drawn body over the bar of its own thickness, or an element worse.
- **Build A = upstream `3c03ca81`, no patch.** Each of the 12 public samples is read twice by it: plain, and with `RVT_2085_HERMITE_RECOVERY=1`. Where the two texts are equal but for the stamps the sample is NO-OP. Where they differ, both are scored on
  the hardened board (rows: suffix `j` = plain, `k` = with the switch; both checked unused) and judged by W-RVT-HERMITE-SHAPES's own judge (block before -> body after: within its own bar, volume or surface area, worse anywhere, changed elsewhere).
- **Build B, only if build A draws nothing or little:** the same commit + the two lines of our patch that are his code's limits (the area check at `1e-6`; the scope stop lifted under the cap), no railing rule, no flag. Same runs, rows suffix `l`.
  It answers "what stands between his switch and the shapes", one change at a time if the two differ in effect.
- **Also printed, because a pin move will need it:** what his build of today draws WITHOUT the switch against our pin's plain build on the same samples (elements right on their own bar, blocks), from the `j` rows against the kept `n` rows. Counted, not judged.
- **Scope:** public files only; no Jebel, no school. Private run folder `~/.cache/rvt_bridge/runs/head_3c03ca81/`. One reader run per command, each capped, one heavy job at a time. Upstream: nothing is sent or drafted by this step; it only makes the numbers his.

## STEP 13 — RESULT (2026-12-23 night): on upstream's build of today its own switch draws ONE body; one stop of its own holds back the rest; what that stop releases is right except on railings (`w_head.out`, run folder `~/.cache/rvt_bridge/runs/head_3c03ca81/`)
Build A = upstream rvt-rs `3c03ca81` (v0.30.0 + 23 commits), no patch. Build B = the same commit with two debug switches of ours and nothing else (`RVT_B_LIFT_SCOPE`: the "outside the coordinated repair scope" stop lifted under 1,000,000 triangles;
`RVT_B_AREA_1E6`: the area check at `1e-6`). Sanity: build B with upstream's switch only writes build A's text. All 12 public samples read; rows `j` = plain, `k` = upstream's switch, `l` = + the stop lifted.
| the five samples that hold such shapes | saved-mesh refusals | bodies still a box |
|---|---|---|
| upstream's build, plain | 419 | 277 |
| + `RVT_2085_HERMITE_RECOVERY` (upstream's own switch) | 418 | 276 |
| + its scope stop lifted | 375 | 239 |
| + the area check at `1e-6` | 375 | 239 (the IFC text of all five equal to the row above) |
```
§W_RVT_HERMITE_HS2 file=golden_nugget_architecture_switch_only leave_the_block=1 ; right_by_both=1 NOT_RIGHT=0 ; worse_anywhere=0 → PASS                         (upstream's switch alone, all five samples: this one member)
§W_RVT_HERMITE_HS2 file=japanese_structural leave_the_block=19 {'Hermite': 19} ; unproven=19 NOT_RIGHT=0 ; ours / Revit's mesh area n=19 within 1 %=19 min=1.0003 max=1.0006 ; bodies_changed elsewhere=0 worse=0 gone=0 → PASS (not proven=19)
§W_RVT_HERMITE_HS2 file=snowdon_facades leave_the_block=2 ; unproven=2 (area-backed 2: 1.0001 of Revit's own area figure) NOT_RIGHT=0 ; worse=0 → PASS (not proven=2)
§W_RVT_HERMITE_HS2 file=snowdon_architectural leave_the_block=19 (16 generic models, 3 railings) ; unproven=19 NOT_RIGHT=0 ; area n=19 within 1 %=17 min=0.9993 max=1.0495 ; worse=0 → PASS (not proven=19)
§W_RVT_HERMITE_HS2 file=golden_nugget_architecture leave_the_block=4 (1 member, 3 railings) ; right_by_both=1 NOT_RIGHT=3 {('IfcRailing', 'real_hidden', 'no volume')} ; worst distance as a share of thickness max=0.4329 (bar 0.2178) ; worse=0 → FAIL
```
- **Upstream's switch alone is not the news:** on its own build of today it draws one member on five samples. Every Hermite shape stops at the reader's own next line, "Hermite surface outside the coordinated repair scope", or at a trim limit.
- **With that one stop lifted, 44 elements get a body, none anywhere is worse, no other body changes, none is gone.** 38 are not railings: 37 have open seams, each within the bar of its own thickness and with Revit's surface area to within 1 % (19 + 2 + 16), and 1 is closed
  and right by both measures. **6 are railings: 3 over their own bar (Golden Nugget, parts 8.3 mm thick), 2 with 5 % more surface than Revit's, 1 clean.** The same six as on our pin (STEP 12).
- **Our area limit does nothing on public files** (five texts equal with and without it). What it changed was on Jebel; it has no public case, so it is not a point to make.
- **The other seven samples: the IFC text with the switch and the stop lifted equals the plain text** but for the stamps.
- **Cost, as on our pin:** the Japanese structural sample +948,558 triangles for 19 bodies (3.1 times Revit's own count on them), Snowdon Towers Architectural +403,276 (5.9 times), the two facade parts 28 times; the railings are lighter than Revit's (0.82).
- **Why upstream has the two locks, in its own words (its source tree at this commit, read 2026-12-23):**
  - the default: `reports/element-framing/RE-460-hermite-surf.md`: *"So a railing drawn from its saved graphics is not Revit's body: for these two railings the saved graphics do not hold part of what Revit exports … which elements it may draw by default is
    the open question, with the railings answered 'not these'. Nothing of #1941 lands or is on by default until a railing's whole body is within the bar."* (It found 54 of 630 corners of Revit's railing body on no face stored in the file.)
  - the stop: `CHANGELOG.md`: the switch recovers *"Hermite faces whose owner graph exercises the bounded perimeter repair"* (#2188, contributed by shifatrHtH); `RE-498`: that repair is *"positive on the one family both were fitted to"*. A shape that did not go
    through the measured repair is refused because it was not measured, not because a fault was seen in it.
  - it also knows the seams: its changelog says of one body *"its mesh is left open at 1,388 edges"*.
- **So the run answers the question upstream calls open ("which elements it may draw by default"), on public files, on its own build:** everything this stop holds back that is not a railing is within its own bar; the railings are as upstream found them.
- **Counted for the pin move, not judged:** upstream's plain build writes far smaller files than our pin's (Snowdon Towers Architectural 163 MB against 306 MB; the Japanese structural sample 24 MB against 84 MB), reads 19 Hermite blocks on the Japanese sample where our pin
  reads 1, and Golden Nugget joins to 2,885 elements against 2,995. Our patches 0004 and 0006 still apply to it; 0005's text does not (its `ifc/saved_meshes.rs` hunk).
- **What it does not show:** volume for any of the 37 (open seams); any private model; Revit releases other than the samples' 2026 export; the railing cause beyond upstream's own finding. **Upstream: nothing sent, nothing drafted; whether and what to send is the owner's call.**

## ⚠ THE REFERENCE IS NOT PROVEN TO BE THE SAME SAVE (measured 2026-12-22, `guid.log`, `run1/new.log`)
The head of this file and every earlier step of this lane call Revit's IFC "the same save" as the .rvt. The files do not say so:
| | the .rvt | Revit's IFC |
|---|---|---|
| Revit release | 2025 | exported by 2026, so from an upgraded copy |
| saves counted | 1,671 | 22 |
| version id | one id | another id, not found as text in the .rvt |
| ElementIds | the element table has a largest id | 5 elements have larger ids: they are not in the .rvt |

Those 5 are group 15, all in ONE curtain wall, and 3 of group 8 (parts of that same wall) are longer in ours than in Revit's file. So these 8 of the 410 fit "edited after our save" and are not shown to be reader faults.
The two files are still close (2,224 ids in both, median 0.89 mm), so the board stands as a reference, but a small group is not a reader fault until the .rvt itself shows it. It may also be the answer to what the
walls-and-slabs lane left as "the two files disagree"; not tested.

## STEP 3 — RESULT, group 2: the 97 glazed roofs — `§BOARD_COMPARE verdict=PASS`, 97 -> 0 (`run1.cmp.log`)
**Cause:** the reader looks for the owner of a curtain mullion or panel among WALLS only (`src/research/partition_schema_mvp/curtain.rs:596`; classes that may be a whole: `fields.rs:499`, stair and curtain wall). A glazed
roof is therefore never a whole made of parts: it keeps a solid saved in the file, its parts stand alone, and it gets no family name.
| claim | measured | verdict |
|---|---|---|
| Revit's parts of the 97 roofs that we have; that stand without a whole in ours | 217 of 217; 217 of 217 | PASS |
| my first guess, "our roof solid is its parts drawn a second time" | 0 of 97 lie within 5 mm of the parts | DISPROVEN |
| roofs a mullion names in its own reference list | 97 | PASS |
| fix 1, debug copy, one reader run (100 s, 8.6 GB) | group 97 -> **0**; 97 names and 97 type names now Revit's; 217 parts under the whole Revit gives them | PASS |
| elements worse; bodies changed outside the group | **0; 0** | PASS |

Right (shape and class) 1,860 -> **1,957** of 2,270. Real bodies within 50 mm stay 1,830, of 2,080 with a body on a side (was 2,177).
Side effect: `bounding_box_bodies` in the diagnostics goes 84 -> 181, because it counts a whole that has no body (it did so for the 9 stairs). No box is drawn.
**Not finished:** `fix_1.patch` is the measured code with its one debug print taken out; that exact text applies to the pin (dry run) but its build was stopped at the close, so it is not compiled or run. No unit test.
No other file with glazed roofs was tried.

## STEP 3 — RESULT, group 4: the 42 refused shapes without a Hermite surface — several causes, NOT FIXED
| part | elements | measured | state |
|---|---|---|---|
| spline edge, 1 family | 6 | the coordinator's reader draws them, all within 1.9 mm (`some_turn24.log`) | covered there |
| spline edge, others | 17 | still refused there: 8 crossing outline, 5 spline degree, 4 incomplete outline | open |
| one family with two open outlines | 10 | below | cause followed to its second refusal |
| others | 9 | still refused there | not looked into |

The 10: the first refusal is true and small, gaps of 0.0051 and 0.046 mm (`src/research/native_saved_mesh.rs:1925`; joined freely only under 0.003 mm, `:1939`). Joining them (debug copy) moves all 10 to a second refusal,
"shared curved edge leaves adjacent plane" (`:1137`, limit 0.00003 mm), and changes no body. The reader's switch `RVT_2085_SHARED_PLANE_ANCHOR` on top: refusal table unchanged, 0 of 10 drawn (`run3`), **DISPROVEN**.
**Not finished:** how far the edge leaves the plane is not measured; the print for it (`§DBG_LEAVES`) is in the debug copy, not built. No patch kept: the join alone draws no element.

## STEP 3 — RESULT, group 5: right shape, another class (22 with the 5 in group 8) — cause NOT FOUND for 21
| claim | measured | verdict |
|---|---|---|
| the .rvt holds an "Export to IFC As" value for them | 1,756 hits of the four keys and 80 `Ifc...` texts: none owned by the 22 or their types | DISPROVEN |
| their family is of another category than their element record (`§FAMCAT_ELEMENT`, `run2`) | no generic model has a family of another category (48 the same, 6 without a family read). 1 piece of furniture: its family is Generic Models, which is Revit's class | DISPROVEN for 21, holds for 1 |

A class set in the later copy would fit the 21 (see the warning above); **not proven**. The 1 is not fixed.

## Seen on the way, not worked
- Group 7, 10 of 10: the reader skips them as `element_record_without_volume` and says Revit's export leaves such records out; Revit's IFC has these 10. The 40 parts of the 4 glazed roofs among them are in ours: 22 without a
  whole, 18 under a curtain wall instead.
- Group 6, 10 of 11: probably two device categories missing from the reader's list (`src/research/partition_element_records.rs:438`, 44 categories); their category word was NOT read from the file. The 11th is lines only.
