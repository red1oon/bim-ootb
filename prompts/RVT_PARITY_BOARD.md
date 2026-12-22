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
