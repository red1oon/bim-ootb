# ⚠ DO NOT REMOVE — RVT PARITY BOARD
Scope: every element of ONE model (the architecture model), our reading of the .rvt against Revit's own IFC export of the same save, one table; then the biggest gaps, one cause each.
Read the log after every run: an exit code is not evidence. PRIVACY: counts and millimetres only in this file. Ids, names, paths, scripts and logs are in
`~/.cache/rvt_bridge/runs/board/` (`NOTE.txt`, private).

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
