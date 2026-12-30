# ⚠ DO NOT REMOVE — SPEC_LEVELS_JOINS: Part V of the Modeller's Revit roadmap — LEVELS, WALL JOINS, EDIT TOOLS ON DRAWN ELEMENTS

```
SCOPE: the Modeller (modeller/*) Revit layers BIMCompiler prompts/MODELLER_MASTER.md §ROADMAP-LAYERS 2026-12-13 assigns to "Part V":
  §1 LEVELS — levels as data (name, height), from the opened model's storeys or typed; an active level; the work plane at its height;
     drawn elements and inserts record their level; a wall's base and top bound to levels; a level height change moves everything on
     it as ONE row and ONE undo (doors and holes follow); IfcBuildingStorey + containment on export.
  §2 WALL JOINS — T-joins, L-joins between separate chains, joins that survive a move; overlapping walls of separate gestures no
     longer block Save.
  §3 EDIT TOOLS ON DRAWN ELEMENTS — step 0 measures move / rotate / mirror / offset / split / trim-extend on drawn walls, slabs and
     roofs; only the missing ones are built, as signed ops, through the shipped gizmo handles (no second handle system).
NOT in scope: copy / paste of drawn walls, section cut, rooms, the count rule, the schedule (Part IV builder, SPEC_PARAMETRIC_FAMILY §1 /
SPEC_DESIGNER_PARITY §9). Spec before code, each item its own PR, its witness RED on untouched main first. Read the log after every run
(Log Mandate): numbers come from §-tagged lines and app state, never pixels. A witness that judged nothing prints INCONCLUSIVE.
Re-read §0 before each build step. Edits must stay fast: Terminal edit ≤ ~0.2 s (film gate (a), SPEC_INCREMENTAL_FOLD §8) is not regressed.
```

## §0 What is fixed, and what it rests on

**Owner, 2026-12-13** (MODELLER_MASTER §ROADMAP-LAYERS): *"Can we pack the easy fruits into part IV at one go? … That can be part V if you
see fit."* → Part V = levels, joins, edit tools on drawn elements; a second builder; designed well: spec first, one generic mechanism, no
special cases. §STRATEGY-ASSEMBLE-HANDOFF (amended 2026-12-12): drawing is in scope with a type from an authored model or typed values.

**The three rules every section keeps** (SPEC_DESIGNER_PARITY §0): the signed op-log is the truth (rows immutable; a change is a NEW row,
one gesture = one undo); the true parametry is ours (values come from the user's models or are typed; nothing guessed); LOD400 or refuse
(a gesture that cannot be done honestly is refused with a named reason and writes nothing).

**The object layer** (BIMCompiler `NEURO_SYMBOLIC_ORDER_CONTRACT.md` §0.5 / §0.8, read before changing the edit write path): it is DEFERRED
and changes nothing here — "save → rule hooks → op → signed op-log". Levels are written as signed op rows; a Storey is the object §0.5.4 lists
over `spatial_structure`. Nothing in this spec bypasses `oplog.commit` / `commitGesture`.

**Reference semantics (cited, not invented):**
- IFC4 `IfcBuildingStorey.Elevation`: *"Elevation of the base of this storey, relative to the 0,00 internal reference height of the building"*;
  its `ObjectPlacement` places it in the model's frame. Products are contained by ONE `IfcRelContainedInSpatialStructure`
  (IFC4 §5.4.3: an element is contained in one spatial structure element only).
- Revit wall instance parameters: Base Constraint (a level), Base Offset, Top Constraint ("Unconnected" with an Unconnected Height, or "Up to
  level: X") and Top Offset. Moving a level moves the elements based on it; a wall whose top is "up to" a level follows that level's height.
  IFC4 has NO relation for a top constraint: the exported wall carries its geometry only (said, not hidden).

**Measured / read on bim-ootb main `da64ebe0` (2026-12-13), cited where used:**
| fact | where |
|---|---|
| The drawing plane is `Plane(z = 0)`; "the Modeller has no active-storey control, so no storey is written" | `designer_wall.js:9`, `_ground` (`intersectPlane(new Plane((0,0,1), 0))`) |
| Drawn rows already carry `base:{z}` and the worker honours it (wall extrude lifted to base.z; slab z-range; roof base) | `wall_geom.js:135,166`, `roof_geom.js:71,134` |
| A `GEOM_PARAM base.z` on a wall with openings is refused `base-z-with-openings` ("use Move, which carries them") | `designer_param.js` check |
| A host `GEOM_MOVE {ride:'derived'}` is expanded at fold time into one virtual GEOM_MOVE per rider (Bonsai.relations → SdgCascade.rideClosure); the SAME expansion feeds the host path (`_netMaps`) and the worker batch (`_kernelOps`); the worker keys a virtual row by `op_hash` + rider id | `bonsai_kernel.js` `_rideExpand` (~L428–458) |
| A cut is part of its host's worker solid: a later move of the host moves the hole | `bonsai_kernel_worker.js` buildSolids (GEOM_CUT mutates the parent) |
| Export writes a storey ONLY for an op carrying `parameters.storey` + `storey_elev`; otherwise the product sits in the building (never a guessed storey) | `bonsai_ifc.js:174-187` |
| Inserts and drawn products are written at their folded position (inserts: the scene mesh; drawn: §WALL-XF from the worker's own fold) | `bonsai_ifc.js` |
| A local IFC opened in the Modeller gets `storey_elevation (guid, name, elevation_attr_m, placement_z_m)` from the browser extractor, in the geometry frame | `dxf2bim/ifc_extract_core.js:895-911`, `:1198` |
| The residents' `*_ARC.db` have NO storey elevation: Duplex has `spatial_structure` names only (no z column); Hospital has no `spatial_structure` | sqlite3 on `modeller/Duplex_ARC.db`, `modeller/Hospital_ARC.db` |
| Their source IFCs state it: Duplex storeys Level 1 0.0 / Level 2 3.1 / T/FDN −1.25 / Roof 6.0 (attribute = placement); Hospital Level 1 attr 0.0 at placement z 165.8112 … Level 7 attr 34.0 at 199.8112 (the ARC db's frame: its Level 2 elements' centres 171.0–176.8) | IfcOpenShell `get_local_placement`, `IFC/Duplex_ARC.ifc`, `internal/UNMERGED/Hospital_IFC4_ARC.ifc` |
| Residents get DB fixes as a section of `modeller/patches/<db>.sql`, applied on every open by `_applyPendingPatch`; a generated section is fenced `-- §X BEGIN … END` and regenerated in place | `str_walker_outliner.js:811-893`; `modeller/tools/gen_type_patch.js` |

---

## §1 LEVELS — size M · order 1 (the foundation)

### §1.1 User-visible
- The Wall / Slab / Roof tools show a **Level** list (`#dim-level`): "no level (z 0)", then every level of the model with its height
  ("Level 2 · 3.100 m"), then "+ new level…". A model storey not yet used is marked "· model".
- **The active level is the work plane:** every click of the drawing tools lands on the plane z = the level's height (the preview and the
  floating dimension sit on it too). "no level" = today's z = 0 plane, nothing recorded (unchanged behaviour).
- **New level:** "+ new level…" shows a name and a height field; Enter writes ONE row (one undo). Typed values only.
- **Wall top:** the Wall tool's `#dim-wall-top` list: "height h" (Revit's Unconnected; the typed / type height) or "up to <level>" — the wall's
  height is then that level's height minus the wall's base.
- **Edit a level:** with a level chosen in the list, `#dim-level-set` takes `z=7` (its height) or `name=Roof 2`; Enter = ONE row, one Ctrl+Z:
  every element on that level moves by the change, the doors in its walls and their holes with them; every wall whose top is "up to" that
  level takes the new height.
- The Properties panel of a drawn element names its level ("Level · L2 (z 3.100)") and its top binding.

### §1.2 Rows (the op design)
- **`GEOM_LEVEL {name, z, elevation, source}`** — a DEFINITION row (draws nothing, like `GEOM_TYPE`); its key = its row id (predicted before
  the write by the MAX(id)+1 rule and checked after, as §TYPE does). `z` = the level's height in the model's frame (the work plane).
  `elevation` = the IfcBuildingStorey.Elevation to write: the model's stated attribute for a model storey, `z` for a typed one (datum 0).
  `source` = `{model, guid, placement_z_m, elevation_attr_m}` (a storey of the opened model) | `{typed:true}`.
  - A typed level is written by its own gesture ("+ new level", Enter). A MODEL storey's row is written LAST in the gesture of the first element
    drawn on it (the palette-type pattern, `designer_wall.js` `_commit`), so opening a model and not drawing writes nothing.
- **`GEOM_LEVEL_SET {parent: levelKey, path: 'z' | 'name', value}`** — the edit. Latest active row per (key, path) wins. One Enter = one row.
- **Element rows record their level:** `level: key` on `GEOM_WALL` / `GEOM_SLAB` / `GEOM_ROOF` (= Revit's base constraint / a floor's level)
  and on a `GEOM_INSERT` placed by Copy into wall / a palette door into a drawn wall (= its host wall's level, read from the host row, never
  the active level). `base.z` stays the ABSOLUTE height at draw time (every existing reader keeps working); the base offset is
  `base.z − z(level at the row)`, derived, never stored twice.
- **`GEOM_WALL.top = {level: key, offset}`** (Revit's Top Constraint + Top Offset). The row's `height` = the height at draw time.
- Old rows (no `level`) fold, export and edit exactly as before.

### §1.3 The fold rule — ONE expansion, the derived-ride one
A level height change is a TRANSLATION of what stands on the level, which the derived ride already knows how to do (doors ride, holes are part
of the wall's solid). So `bonsai_kernel.js _rideExpand` — the one expansion both the host path and the worker batch read — gains one rule:
- Walk the rows in op order keeping each level's height (`GEOM_LEVEL.z`, then each active `GEOM_LEVEL_SET z`).
- At an active `GEOM_LEVEL_SET {path:'z'}`: `dz = value − z(level before this row)`; the MOVED SET = every active element row BEFORE this row
  whose `level` is the key, plus each one's ride closure (the relation index with the GEOM_LINK rows applied up to here, exactly as a derived
  host move uses), de-duplicated; emit one virtual `GEOM_MOVE {parent: k, dz, induced:'level'}` per member (same `id` / `op_hash` as the
  level row: the worker keys it op_hash + member id). Not `ride:'derived'`, so nothing is expanded twice.
- An element drawn AFTER the edit is not moved by it (it was drawn at the new height): op order is the semantics, as for moves.
- The owner of "which rows stand on which level, and the level heights over the log" is ONE pure module, `modeller/level_geom.js`
  (`LevelGeom`: `timeline(ops)`, `levels(ops)`, `zAt`, `zFinal`, `boundBefore`), triple-export like `wall_geom.js`, loaded in the same promise
  as `wall_geom.js` / `roof_geom.js` (`Bonsai.wallGeom()`; first use = a log holding a drawn or level row, or the drawing tools).
- **Top binding = an effective parameter**, owned by `designer_param.js` (`Bonsai.params.effective`, the one owner): a wall with `top.level`
  has `height = zFinal(top.level) + top.offset − (base.z + zFinal(level) − zAt(level, row))`. It differs from the row only after a level edit,
  so the `:p` digest re-keys exactly those walls; no edit → keys byte-identical to today.
- `GEOM_LEVEL` / `GEOM_LEVEL_SET` never reach the worker (dropped after the expansion, as link and type rows are) and are not products.

**Touch set (SPEC_INCREMENTAL_FOLD §3.1 row):** `GEOM_LEVEL` → none (a definition; a gesture's walls touch themselves);
`GEOM_LEVEL_SET z` → the moved set ∪ the top-bound walls of the key; `GEOM_LEVEL_SET name` → none. An undone level row reads the same sets
(the elements are still in the log). Drawn members are worker solids → the worker re-folds (op_hash-cached); inserts → the host path.

### §1.4 Refusals (`§LEVEL-REFUSE reason=… (nothing committed)`)
| reason | when |
|---|---|
| `no-name` / `name-taken` | a new level or a rename without a name, or with the name of another level of this model |
| `value-out-of-range` | a height that is not a finite number |
| `value-unchanged` | the level already has that height / name |
| `model-not-open` / `storey-ambiguous` | a height edit of an opened model's storey whose elements cannot be found (§1.9; until 2026-12-22 every such edit was refused `level-from-model`) |
| `top-not-above-base` | a wall drawn "up to" a level at or below its base, or a level edit that would make a top-bound wall's height ≤ 0 (the whole edit refused, the wall named) |
| `opening-above-top` | a level edit that would bring a top-bound wall's top below the top of a hole or door in it (the §3 rule, through the level) |
| `level-bound` | a `GEOM_PARAM z=` (base.z) on an element that records a level, or `h=` on a top-bound wall: change the level (or its top binding) instead |

### §1.5 Model storeys as levels
- **Local IFC:** the open writes `storey_elevation` (browser extractor) — read as is.
- **Residents:** a generated patch section `-- §LEVELS BEGIN … END` in `modeller/patches/<db>.sql` adds `storey_elevation` rows read from the
  resident's SOURCE IFC (IfcBuildingStorey GlobalId, Name, Elevation × the file's length unit, ObjectPlacement z in the world frame), by
  `modeller/tools/gen_level_patch.py` (IfcOpenShell — the same reader that produced the residents' `*_ARC.db`, so the same frame). The
  generator REFUSES a resident whose frame it cannot prove equal: it places a sample of the resident's own elements with IfcOpenShell and
  compares their world bbox centres with the `element_transforms` centres of the same GUIDs (≤ 1e-3 m); a mismatch writes nothing for it.
  Idempotent (`CREATE TABLE IF NOT EXISTS`, `INSERT OR IGNORE`), applied by the existing loader. No binary DB is committed.
- The level list reads `storey_elevation.placement_z_m` as `z` and `elevation_attr_m` as `elevation`. A storey whose z is NULL is not offered. (Since 2026-12-26: unless §1.10 lets the stated height stand in.)

### §1.6 IFC export
- One `IfcBuildingStorey` per `GEOM_LEVEL` row (a level the user or the model declared — never a guessed one, never one for an unused model
  storey): Name = the effective name, ObjectPlacement z = the effective `z`, Elevation = `elevation + (z − z0)` (the stated attribute moved by
  the user's edit, z0 = the row's z). Aggregated under the building (the existing `IfcRelAggregates`).
- Each product whose row records a level is contained in that storey (the existing `IfcRelContainedInSpatialStructure` writer, `storeyFor`).
  Openings stay uncontained (existing rule). Rows without a level: the building, as today.
- Positions are what the fold placed (§WALL-XF for drawn elements, the folded mesh for inserts): a level edit is in the file.
- The top binding is not written (IFC4 has no relation for it); the wall leaves with its effective height.
- `§LEVEL-IFC storeys= contained= byLevel=[…]` one line.

### §1.7 Witness — W-LEVELS (`modeller/tests/witness_levels.js`; issue: *"the Modeller draws only on z = 0: there are no levels, a storey
is never written, and nothing follows a level"*). Real Open, real toolbar, real clicks and keys; numbers off app state; RED on main first.
- **L0 (both builds)** the level list exists (`#dim-level` offered by the Wall tool). RED on main: no control → every L-claim below INCONCLUSIVE.
- **L1 model storeys:** open Duplex; the list holds Duplex's 4 storeys with z = the SOURCE IFC's IfcBuildingStorey placement z, read by the
  witness itself with IfcOpenShell (`levels_ifc.py`), ≤ 1e-6 — independent of the code under test.
- **L2 work plane:** active "Level 2": a 2-click wall → its row `base.z` = 3.1, `level` = the new GEOM_LEVEL row (written in the same gid,
  source guid = Level 2's); the mesh zmin = 3.1 (≤ 1e-6); the wall's axis end points = the clicked pixels' rays ∩ plane z = 3.1, computed in
  the witness (≤ 1e-5). RED on main: zmin = 0.
- **L3 typed level + everything on it:** "+ new level" `L-W` at z 6.5 (1 row); on it: a closed rectangle of walls (h 3), a floor by Pick walls,
  a hip roof by Pick walls (eaves 3), a door of the model copied into one wall. Each row records `level` = L-W; floor top = 6.5; walls zmin 6.5.
- **L4 top binding:** on Level 2, a wall "up to L-W": height = 6.5 − 3.1 (mesh ≤ 1e-6); one drawn "up to Level 1" is refused `top-not-above-base`.
- **L5 one-row edit:** `z=7.2` on L-W → exactly 1 new row (`GEOM_LEVEL_SET`), one history entry; every L-W element's mesh moved by +0.7 in z
  and by 0 in x / y (walls, floor, roof, door: AABB deltas ≤ 1e-5); the door still in its hole (a ray through the hole centre at the new height
  misses the wall); the top-bound wall's height = 7.2 − 3.1; the Level-2 wall unmoved (hash equal); §FOLD-INCR worker=1 and per-fid parity with
  a COLD full replay (the W-FOLD-INCR-PARITY oracle).
- **L6 undo byte-exact:** Ctrl+Z → every fid's position hash = before L5; Ctrl+Y → = after L5; parity each way.
- **L7 refusals from real gestures, 0 rows:** `level-from-model` (z= on Level 2), `value-out-of-range` (z=abc), `value-unchanged`, `name-taken`
  (new level "Level 1"), `top-not-above-base` (z=2 on L-W: the top-bound wall would be −1.1 high), `level-bound` (`z=` on an L-W wall).
- **L8 export + re-open:** IFC export; IfcOpenShell reads (independently): one IfcBuildingStorey per GEOM_LEVEL row (Level 2 at 3.1 with
  Elevation 3.1; L-W at 7.2 with Elevation 7.2), each drawn element and the copied door contained in its level's storey, none of them in the
  building; the walls' / floor's world z = the screen's (≤ 1e-4). A FRESH page re-opens the file (Open ▸ local file): our extractor's
  `storey_elevation` holds both levels at their z, and `elements_meta.storey` names the level for every drawn element.
- **L9 Hospital (the teaser):** `BLDG=Hospital`: the list holds its 8 storeys at the IFC's placement z (165.8112 … 199.8112); a wall drawn on
  Level 3 stands at zmin 176.8112 (≤ 1e-5). RED on main: zmin 0 (165 m under the building).
- **cost:** `§LEVEL commit ms= moved= touched=` per edit, recorded (not asserted); on Terminal the W-FOLD-INCR-COST edit stays ≤ ~0.2 s.
- Logs: `~/.cache/author_feas/levels/`.

### §1.8 Out of scope, said
- Level edits on model storeys: built later, §1.9; levels in the Viewer; plan views per level (the Modeller has one 3D view); a level datum line
  drawn in the scene; the grid's own plane (`bonsai_grid.js` z stays its own: the clicks land on the level plane, the grid lines are only snapped
  in plan); Revit's "Story" vs "non-story" levels; levels for inserts that are not in a drawn wall (they record none).

### §1 RESULT 2026-12-13 — LEVELS BUILT (bim-ootb `feat/levels`)
**What was built:**
- `modeller/level_geom.js` (new, pure, triple-export; lazy with `wall_geom.js` / `roof_geom.js` in `Bonsai.wallGeom()`): `timeline(ops)` (levels,
  heights over the log, who stands on which level, `moveAt` per edit row), `levels`, `level`, `zFinal`, `topHeight`, `touchOf`, `checkName`,
  `checkNew`, `checkSet` — the ONE owner of what the level rows mean.
- Rows: `GEOM_LEVEL {name, z, elevation, source}` (key = row id) and `GEOM_LEVEL_SET {parent, path: 'z'|'name', value}`; element rows record
  `level` (walls, slabs, roofs; a copy into a drawn wall takes its host's), a wall may record `top: {level, offset}`.
- Fold: `bonsai_kernel.js _rideExpand` (the one expansion) turns an active `GEOM_LEVEL_SET z` into one virtual `GEOM_MOVE {dz, induced:'level'}`
  per element standing on the level before that row + each one's ride closure (doors ride; holes are part of the wall's solid). Level rows are
  definitions (dropped after the expansion). `_touchHost`: GEOM_LEVEL → none; GEOM_LEVEL_SET → the moved set + closures + top-bound walls
  (SPEC_INCREMENTAL_FOLD §3.1 rows added). Top binding = an effective parameter in `designer_param.js effectiveOf` (`src.height = up to level …`);
  it re-keys a wall only after a level edit, so every log without one folds byte-for-byte as before.
- UI (`designer_wall.js`, the drawing tools' row): `#dim-level` (no level / this model's levels / the opened model's storeys "· model" /
  "+ new level…"), `#dim-level-name` + `#dim-level-z` (Enter = one GEOM_LEVEL row), `#dim-level-set` (`z=` / `name=`, one GEOM_LEVEL_SET row),
  `#dim-wall-top` ("height h" / "up to <level>"). The work plane, the preview, the floating dimension and the snap marker sit at the level's
  height. A model storey's row is written LAST in the gesture of its first element (keys predicted, checked: `§LEVEL new … (written with its first
  element)`). Properties panel: "Level" and "Top" lines. History: "New level …", "Level #k z = …".
- Export (`bonsai_ifc.js`): one IfcBuildingStorey per GEOM_LEVEL row (placement z = effective z, Elevation = the stated elevation moved by the
  user's edits), each row with a level contained in its storey; `§LEVEL-IFC storeys= contained= byLevel=`.
- Residents: `modeller/tools/gen_level_patch.py` writes `-- §LEVELS BEGIN … END` (`storey_elevation`, the browser extractor's table) into
  `modeller/patches/<db>.sql` from each source IFC (IfcOpenShell), refusing a resident whose frame it cannot prove (median |Δ centre z| of 24 own
  elements ≤ 1e-6 m): Duplex 4 storeys (5.6e-16), HHS 4, Clinic 4, HospitalGarage 12, SampleCastle 6, Hospital 8 (1.1e-13), Terminal 23 (1.0e-7);
  **SampleHouse REFUSED** (sample 7, median 0.154 m: its db's centres are not the IfcOpenShell frame — no levels offered there, said).
  Logs `~/.cache/author_feas/levels/gen_level_patch*.log`.
- Copy into wall (`bonsai_itemdrag.js`): the copy records its host wall's level. `designer_param.js`: `level-bound` refusal (z= on a leveled
  element, h= on a top-bound wall).

**Witness W-LEVELS** (`modeller/tests/witness_levels.js` + `levels_ifc.py`; logs `~/.cache/author_feas/levels/`):
| run | main `da64ebe0` | this branch |
|---|---|---|
| Duplex (L0–L8) | **2 PASS / 20 FAIL** (`main_red2.log`: no level list; the wall stands at z 0, its ends 3.15 m off the level plane; no storey in the file) | **35 PASS / 0 FAIL** (`branch_run2.log`) |
| Hospital (L0–L2, the teaser) | **1 / 5** (zmin 0: 176.8 m under Level 3) | **6 / 0** (`branch_hospital.log`: 8 storeys = the IFC's, zmin 176.8112030) |
Duplex numbers: L1 4 storeys = the source IFC's placement z (IfcOpenShell); L2 wall zmin 3.0999999 (float32 mesh), ends = rays ∩ z 3.1 to 3.9e-13;
L5 one GEOM_LEVEL_SET; 7 elements (4 walls, door, floor, roof) moved exactly +0.7 in z and 0 in plan; the hole open at its new height; the top-bound
wall 3.1 → 7.2; the Level-2 wall unchanged; `§FOLD-INCR changed=1 touched=8 … worker=1`, 0 of 205 fids differ from a cold replay (L5, undo, redo);
L6 undo / redo 0 differ; L7 six refusals, 0 rows; L8 IfcOpenShell: Level 2 (z 3.1, Elevation 3.1), L-W (z 7.2, Elevation 7.2), all 9 drawn products
in their storey, none in the building, world z = screen ≤ 1.9e-7; a fresh page's extractor reads both storeys and names the level of every element.
**Cost:** `§LEVEL commit … bound=7 topBound=1 ms=63 checkMs=1` (Duplex; the fold 53 ms).
**Re-runs** (logs `~/.cache/author_feas/levels/fleet/` after merging main `61d8de7e`; `fleet2/` + `fleet3/` again after merging `5b0995b5`):
| witness | this branch | note |
|---|---|---|
| W-FOLD-INCR-PARITY Duplex / SampleCastle | 115/0 · 115/0 | both merges |
| W-FOLD-INCR-COST (Terminal) | 65/0 | C1 one move: fold 19 ms, commit wall 84–95 ms (gate ≤ ~0.2 s held) |
| W-LINK-RIDE (BASELINE = recorded on main) | 7/1 | L2 fails identically on main (`riderRows=0`, 0 of 196 fids differ): pre-existing, SPEC_DESIGNER_PARITY §1 |
| W-LINK-ROWS · W-DELETE-HOST · W-RELOAD-FOLD | 13/0 · 8/0 · 6/0 | |
| W-E2E-INSERT-OPENING · W-CLIPBOARD | 7/0 · 6/0 | |
| W-BOOT-WEIGHT | 24/0 | the designer group lists `level_geom.js`: absent at open, fetched once with the Wall tool |
| W-DESIGNER-CHAIN PART=1 / 2 / 3 | 21/0 · 27/0 · 13/0 | after the second merge PART=1 read 20/1 once (an offline page error `Cannot read properties of null (reading 'exec')`, no stack); not reproduced in two re-runs (phase B alone 9/0; full 21/0, stack capture on) — logged as an unreproduced flake |
| W-ROOM-AREA · W-WALL-COPY · W-SCHEDULE-EDIT (Part IV, merged meanwhile) | 10/0 · 10/0 · 9/0 | |
| W-LEVELS Duplex / Hospital (after each merge) | 35/0 · 6/0 | |
`npx eslint viewer modeller`: 0 errors, 1 warning (= main). `gen_manifest.js --check`: PASS.

### §1.9 OPENED-STOREY LEVEL MOVE (spec 2026-12-22, before the build; decided 2026-12-14, §5 Q1; MODELLER_MASTER sweep row 16)
**Issue:** a level edit on a storey of the OPENED model is refused `level-from-model`, so the storeys a user really has cannot be moved.
**Decision (Revit is the oracle: a level move carries what is hosted on it):** the edit TRANSLATES that storey's opened elements (rigid meshes), one
row, one undo; stretching an opened element to a top level stays refused.
- **Row:** `GEOM_LEVEL_SET {parent, path:'z', value, opened:[fid…]}`: the opened elements that move are resolved at commit and signed in the row (as
  `GEOM_ROOM_MOVE` signs its members), so a replay needs no building file. A storey with no level row yet gets its `GEOM_LEVEL` row in the SAME gesture,
  before the edit (the definition §1.2 already writes on first use): one edit row, one Ctrl+Z.
- **Which elements:** the active inserts of the open model whose `elements_meta.storey` names the storey, through ONE reader, `LevelGeom.modelStoreys(db)`
  (the rule the IFC writer had for itself: a name with two heights is ambiguous and never guessed). The Level list and the IFC writer read it too.
  An element that records a level of its own (`level:`) moves by that level, never twice.
- **A hosted element follows its HOST** (detail decided here): an opened door / window whose host does not move stays in its hole, though its own storey
  moves; a rider of a moved host moves with it whatever its storey (the ride closure §1.3 already uses). Counted `heldByHost=`.
- **Fold:** no new rule. `LevelGeom.timeline().moveAt` lists `opened` beside the bound elements, `touchOf` too; `_rideExpand` is untouched.
- **Rename** (`name=`) of an opened storey: allowed (one row; nothing moves).
- **Refusals:** `level-from-model` goes. New: `model-not-open` (the storey belongs to a model this page does not have open: its elements cannot be found) and
  `storey-ambiguous` (the model gives that name two heights). Before writing, a top-bound DRAWN wall is still checked as in §1.4.
- **History:** the node is labelled by the edit, not by the level row written with it.
**Out of scope, said:** walls of the storey below are not stretched to the new height (the gap is real and stays visible); an element pasted into an
opened storey without a level is not bound to it; `viewer/edit_delta.js` reads `GEOM_MOVE` rows only, so a level move (like a
room move) is not in its report; `rvt_delta.js` lists it as not applied (`v1_kind_not_mapped`).
**Witness W-OPENED-LEVEL** (`modeller/tests/witness_opened_level.js`, node: the real page modules, occt worker and three.js through
`modeller/tests/node_page.js`; Duplex, Level 2, 3.1 → 3.6; N from the database): each claim with its line `§OPENED-LEVEL <claim> …`
- **O1 ONE GESTURE** the edit writes 1 `GEOM_LEVEL_SET` (+ the storey's `GEOM_LEVEL`) in one gid. `§LEVEL commit … opened=N heldByHost=h`.
- **O2 MOVED** every drawn element of the storey, and every rider of one, moved by +0.500 m in z and 0 in plan, its size unchanged (translated, never
  stretched); every other element moved 0. Holes: the opened wall's cut solid moved with its hole (same volume).
- **O3 UNDO / REDO** one undo returns every box to the start, exactly; one redo moves them again.
- **O4 REOPEN** saved, reloaded from the saved bytes: same boxes; the chain verifies.
- **O5 SECOND EDIT** the now-written level edited back to 3.1 = one row, all boxes back (≤ 1e-5 m).
- **O6 DRAWN + OPENED** a wall drawn on the storey moves with it, once.
- **O7 INCREMENTAL = FULL** the scene after the incremental fold equals a full replay.
- **O8 REFUSALS** z=abc, the same z, and a storey whose model is not open: named, 0 rows; `h=` on an opened wall stays refused.
- **O9 IFC** the exported file has the storey at the new elevation, and its elements' placements moved with it (read back by web-ifc).
- **O10 COST** heap / vertices: no geometry is added (`verts` equal before and after). Hospital's largest storey: the edit's ms, logged, not asserted.
**RED control:** the same witness with `MODELLER_SRC=<main's modeller>` must say FAIL (`level-from-model`, 0 rows).

### §1.10 A STATED HEIGHT STANDS IN FOR A POSITION (spec 2026-12-26, before the build; MODELLER_MASTER ▶▶ RESUME HERE, PENDING 1)
**Issue:** a model whose `storey_elevation` rows state a height (`elevation_attr_m`) but no measured position (`placement_z_m` empty: the Viewer's import and
older conversions write it so) loses EVERY storey on export: all elements leave as 'Unknown', the Viewer has no floor plan. The Level list is empty too.
**Measured first (9 models with both numbers or a patch, + the steel model that showed the fault):**
- Where the file's heights are in the geometry's frame, stated and measured agree (Duplex, SampleCastle, Clinic, HHS, Terminal: equal; Garage: 1.2 mm).
- They are not always: Hospital states Level 1 at 0.0 and it stands at 165.81. So a stated height is never taken unasked.
- "The storey's own elements reach its height" is the wrong test: steel hangs under its floor (stated 4.00, highest element 3.65), it refuses the very model.
**Rule (the frame test the 4D lane already owns, `ScheduleAuthor._chooseStoreyDatum`; same test, no second tolerance):**
1. If ANY storey of the model has a measured position, nothing changes: the measured ones are used, the others are not offered.
2. If none has, the stated heights stand in when they are IN FRAME: at least two different heights, and the span [lowest, highest] contains the median base
   height (`center_z - bbox_z / 2`) of the model's elements.
3. Otherwise the storeys are not used, as before, and the reason is said: `out-of-frame` | `too-few-heights` | `no-elements`.
**Limit, said:** the test finds a model standing somewhere else (a site height), not a shift smaller than the building's own height. Hence "stated" is shown.
**One owner:** `LevelGeom.modelStoreys(db)` (Level list, level edit, IFC writer all ask it). It adds `basis: 'measured' | 'stated' | null`, `reason`, and
`stated: true` on each storey. A `GEOM_LEVEL` row made from such a storey records `placement_z_m: null` (never a measured value that was not measured).
**Shown:** Level list `· model, stated height`; the status line after an export: "storeys at their stated heights", or "storeys left out: …" with the reason.
**Unchanged:** a name with two heights is ambiguous, its elements stay in the building.
**Witness W-STATED-STOREY** (`modeller/tests/witness_stated_storey.js`, node, real page modules):
S1 Duplex with every position emptied: the export, read back by web-ifc, has the same storeys (GlobalId, name, height) and the same elements in each as with
the positions · S2 the list says stated · S3 a level row records `placement_z_m: null` · S4 Hospital's rows with positions emptied: refused `out-of-frame`,
no storey · S5 one position left: only that one is used, basis measured · S6 the verdict equals `ScheduleAuthor._chooseStoreyDatum` on every resident with a
patch · S7 one height: `too-few-heights` · S8 the export's answer carries the basis and the reason for the status line ·
S9 the Viewer's database extracted from that file has every element in the same storey as with the positions. RED: `MODELLER_SRC=<main>/modeller`.
**RESULT 2026-12-26: BUILT.** W-STATED-STOREY `pass=9 fail=0 inconclusive=0 verdict=PASS`; RED on the old code `pass=0 fail=9` (S9: 232 of 232 elements
'Unknown'). W-LEVELS (real page) 35 / 0, W-OPENED-LEVEL 12 / 0. The steel model that showed the fault: 3,997 of 4,020 elements now name a storey (was 0),
read by `modelStoreys` on its database, its own export not run again. W-VIEWERDB judged nothing here (its drawing set is not on this machine's disk).

---

### §1.9 RESULT 2026-12-22 — BUILT
- W-OPENED-LEVEL (node) `pass=12 fail=0 inconclusive=0 verdict=PASS`; RED control on main `fb5a95bf5`: `FAIL O1 … reason=level-from-model rows=` `verdict=FAIL`.
- Duplex Level 2, 3.1 → 3.6: 69 elements name the storey, 67 move, 2 openings stay with their Level 1 host; 129 others move 0; 10 cut walls keep their 24
  holes; the IFC file matches the screen 197/197 (worst 3.9e-7 m). Commit 212 ms (first edit) / 174 ms. Hospital Level 3: 1,035 elements, 1,990 ms (the first
  edit is a full replay: `relations-changed`), 0 vertices added, row 5.2 kB.
- Found and fixed in the same lines: a level RENAME threw (`checkSet` answered null for "fine", its caller read `.reason` of it), so `name=` never worked;
  a storey with a level row lost the model's own GlobalId in the exported file. One storey reader now (`LevelGeom.modelStoreys`): the IFC writer's and the
  tool's own copies are deleted.

## §2 WALL JOINS — size M · order 2 (spec refined before the build, after §1 merges)
**Issue (measured, SPEC_DESIGNER_PARITY §1 RESULT J0):** two walls of different gestures overlapping at a corner make Save RED
(`§SAVE_BLOCKED reason=RED_CLASH`); joins exist only inside ONE drawn chain and only at draw time (`join.start/end.dir` stored on the row); a
moved wall's corner opens; no T-join.
**Direction (to refine into a full section before code):**
- **Joins are DERIVED, never stored as geometry:** on every fold the host resolves, for each straight drawn wall, its ends against the other
  drawn walls' EFFECTIVE axes (rows ⊕ params ⊕ the moves / rotations the fold applies before it): an end within a tolerance of another wall's
  end = an L-join (mitre on the bisector, the shipped `capShift`); an end within tolerance of another wall's axis interior = a T-join (the end
  is extended / trimmed to that wall's near face). `WallGeom.footprint` takes the derived join instead of the stored one; the row is unchanged.
- **Touch set:** a moved / edited wall re-derives its own joins and its neighbours' (the walls whose ends were joined to it before or after).
- **Save:** two drawn walls joined by the rule no longer overlap (measured), so the clash gate sees no RED; walls that still overlap without a
  join stay RED (honest).
- **Witness W-WALL-JOINS:** separate-gesture L corner and T-junction: union volume = Σ volumes (no overlap) and no gap (the union's plan outline
  is one ring); joins hold after moving one wall (re-measured); Save GREEN where main was RED; export valid (IfcOpenShell 0 statements).

### §2 REFINED 2026-12-13 — the join rule, as built (read before §2's RESULT)
**Issue (measured on main, W-WALL-JOINS RED run):** an L of two gestures leaves the corner square open (the Wall tool's own corner snap starts the
second wall on the first one's FACE corner, so the axes never meet: a gap); a wall drawn across the end of an earlier one overlaps it and Save
blocks (`RED clash`); a moved wall opens its corner (stored `join.dir` points at where the neighbour WAS).
**Rule — joins are DERIVED, never stored as geometry (`wall_geom.js deriveJoins`, the one owner; `Bonsai.wallJoins(ops)` memoised per op array):**
- **Who joins whom = "as drawn", op order.** A wall A joins an EARLIER straight wall B when, with B where it stood when A was drawn (B's own moves
  before A's row) and their heights overlapping: **L** an end of A and an end of B both lie within max(tA, tB) of the crossing X of the two axes
  (not parallel, |sin| ≥ 1e-3); **T** an end of A lies in B's band (≤ tB/2 from B's axis) and projects inside B's length; **T the other way**: a
  free end of B lies in A's band (A drawn across it). L before T; per end the nearest; an end takes one L (a three-way corner keeps the first).
  Moving walls together afterwards makes no join (said: joins are made by drawing, as the Wall tool draws against what is there).
- **Where = the walls as they stand now (every fold).** L → both ends capped on the bisector of the two FINAL axes through their crossing (a moved
  neighbour's end follows: it grows or shrinks to meet); T → the end capped on B's near face. The cap is a line in the wall's row frame
  (`P._jc = {start, end}`, `capLine`); the row is never rewritten. A join whose geometry no longer holds (parallel, a T outside B, a cap that leaves
  no wall, heights apart) is BROKEN: butt ends, named in `§WALL-JOINS … notes=`.
- **Byte-for-byte when nothing changed:** a wall whose derived caps equal its stored chain join (≤1e-9) is sent as before (no `_jc`, no key change),
  so every existing drawn chain folds, exports and caches exactly as on main.
- **Which walls:** straight drawn walls whose transforms are pure translations (their moves, derived rides, level edits — read off the same
  `_rideExpand` the fold applies). A rotated / grid-moved / room-moved wall keeps its stored join (said); arc walls join nothing (as §1). *(Turned and arc walls join since §2c.)*
- **Readers, one derivation:** the fold (`_kernelOps`: the wall goes with `_jc`, keyed `:p…j<digest>` like §PARAM), the IFC writer (Body = the
  joined footprint; the Axis stays the row's), the copy-into-wall planner (usable length), the Save gate (`_gateRel`: two JOINED walls meet by
  construction — expected contact, like a door in its wall; walls that merely overlap stay judged).
- **Touch:** a moved / edited wall changes its partners' caps → their keys change → the worker re-folds them in the same incremental fold (the
  moved wall is a worker solid, so the worker path runs; op_hash-cached, only changed keys rebuild).
**Witness W-WALL-JOINS** (`modeller/tests/witness_wall_joins.js` + `joins_ifc.py`): J1 L of two gestures (no overlap, no gap: union = closed L
from the axes); J2 T drawn across a stem's end (no overlap; the stem stops at the face; Save names no clash); J3 joins survive moving either wall
(+ parity with a cold replay); J4 undo byte-exact; J5 control — a crossing (no join) still overlaps and Save still names it; J6 IfcOpenShell reads
each joined wall at its B-rep volume, 0 statements; J7 a one-gesture rectangle keeps its stored mitres (no derived join sent).

### §2 RESULT 2026-12-13 — WALL JOINS BUILT (bim-ootb `feat/wall-joins`)
**What was built:** `wall_geom.js` `deriveJoins(list)` + `capLine` (the rule of §2 REFINED; `footprint(P)` takes `P._jc`); `bonsai_kernel.js`
`wallJoins(ops)` (memoised per op array, `§WALL-JOINS fold walls= joined= L= T= derived= keptStored= broken= skipped= ms=`) and `_withJoin` (the
`_pk` part `j<digest>`); the fold, the IFC writer (`§WALL-EXPORT … joined=`), the copy-into-wall planner and the Save gate's relation read it.
**Witness W-WALL-JOINS** (`modeller/tests/witness_wall_joins.js` + `joins_ifc.py`, Duplex; logs `~/.cache/author_feas/joins/`):
**main `da64ebe0`: 14 PASS / 5 FAIL** (`main_red.log`) → **this branch: 19 PASS / 0 FAIL** (`branch_run1.log`).
| claim | main | this branch |
|---|---|---|
| J1 L of two gestures (B starts on A's end corner, the tool's own snap): no gap | **RED** union 4.2000003 < closed L 4.2600003 (the corner square open) | ✅ union = Σ = 4.2600003 (rel 1.4e-14) |
| J2 T drawn across a stem's end: no overlap | **RED** overlap 0.06 m³ (t·t/2·h) | ✅ 0; the stem stops at the face (union = 4.1400004 = t·h·(Lc + Ls − t/2)) |
| J2 Save: no clash between them | **RED** `clash(235,236)` | ✅ `§SAVE_GATE red=0` |
| J3 B moved +1 m: A grows to meet it | **RED** union 4.2 (corner opened) | ✅ 4.8600003 = t·h·(LA + 1 + LB); rebuilt=2 (the moved wall + its partner) |
| J3 the cross wall moved +0.5 m: the stem follows its face | **RED** | ✅ 4.4400004 |
| J3/J4 parity with a cold replay; two Ctrl+Z byte-exact | ✅ (nothing joined) | ✅ 0 of 200 fids differ each step |
| J5 control: a crossing (no join) still overlaps (t·t·h) and Save names it | ✅ | ✅ `clash(239,240)` only |
| J6 IfcOpenShell volumes = screen (≤1e-4), 0 statements on these walls | ✅ | ✅ |
| J7 a one-gesture rectangle keeps its stored mitres (no derived join sent) | ✅ | ✅ derivedSent=0, union = band 2t(a+b)h |
**Re-runs on the PR branch (main `56166fdc` + this change; logs `~/.cache/author_feas/joins/fleet/`):** W-WALL-JOINS 19/0 · W-FOLD-INCR-PARITY Duplex 115/0,
SampleCastle 115/0 · W-FOLD-INCR-COST Terminal 65/0 · W-LINK-RIDE 7/1 (L2, the same pre-existing failure as on main) · W-LINK-ROWS 13/0 · W-DELETE-HOST 8/0 ·
W-RELOAD-FOLD 6/0 · W-E2E-INSERT-OPENING 7/0 · W-CLIPBOARD 6/0 · W-BOOT-WEIGHT 24/0 · W-DESIGNER-CHAIN PART=1/2/3 21/0 · 27/0 · 13/0 · W-LEVELS 35/0.
**Open (said):** Pick walls (floor / roof) over walls joined from separate gestures still follows end → start of the rows and refuses an L whose second
wall starts on the first one's face (not built); rotated / grid-moved walls keep their stored join; three-way corners keep the first L; the Axis
written to IFC stays the row's (the Body is the joined footprint).

### §2b PICK WALLS OVER JOINED WALLS + joins of walls moved together (spec 2026-12-14, before the build; §2 RESULT "Open")
**Issue (measured, §2 RESULT "Open (said)"):** Pick walls (floor / roof) follows the rows' axes end → start (≤1e-6 m), so walls drawn in separate
gestures — whose axes never meet (the second starts on the first one's FACE corner) — are refused `pick-walls-not-closed` although the screen shows
the corner closed by §2's derived join; a wall drawn the other way round is refused too. Walls moved by a room move or a grid TRANSLATE are skipped
by the join derivation (they keep their stored join: a separate-gesture corner opens).
**Rule:**
- **Pick walls follows the JOINED corners** (`roof_geom.js wallChainRing`, the one owner): each wall's footprint WITH its derived join (`Bonsai.wallJoins`,
  the fold's own, as the IFC writer reads it); from the picked wall's end, the next wall is the one whose end has the same two corners (≤1e-6), entered
  at that end — a wall may run either way along the chain. The face line takes, per wall, its corner on the chosen side where the chain enters it.
  A one-gesture chain (stored mitres) is found exactly as before. A corner that does not close (e.g. two thicknesses: the bisector does not hold
  both faces) stays refused; walls that merely butt are not joined and stay refused. Placements read through `WallGeom.place`, which now honours a
  mirrored placement (§3b.1, `m = −1`).
- **Joins of walls moved together:** a GEOM_ROOM_MOVE member and a GEOM_GRID_MOVE `TRANSLATE` command are translations — the same moves the
  derivation composes (a grid SCALE stretches: still skipped). **Residual, said: a ROTATED wall keeps its stored join** — the worker turns a solid
  about its own bbox centre, which the derived caps themselves move (the pivot depends on the join it would decide), so the derivation cannot
  take it without changing what a rotation means.
**Witness W-PICK-JOINED** (`modeller/tests/witness_pick_joined.js`; issue: *"Pick walls refuses walls drawn in separate gestures and walls drawn the
other way round, and a room move opens a separate-gesture corner"*), Duplex opened:
- **P1** four walls in four gestures, each starting on the previous one's end corner (the Wall tool's own snap), the fourth drawn BACKWARDS (from the
  first wall's start corner to the third one's end) → Slab ▸ floor ▸ Pick walls on wall 1 → ONE GEOM_SLAB; its ring area = the inner rectangle
  (Lx − t)(Ly − t) from the axes (≤1e-6 rel); `§… pick … reversed=1`. RED on main: refused `pick-walls-not-closed`.
- **P2** an open L of two gestures → Pick walls refused `pick-walls-not-closed`, 0 rows (control).
- **P3** the L moved by one GEOM_ROOM_MOVE row (the row the room drag writes, through `oplog.commit`) stays joined: union = Σ = the closed L
  (≤1e-6 rel). RED on main: the corner opens.
- **P4** a one-gesture rectangle mirrored (Shift+M) → Pick walls (floor) → its ring = the mirrored inner rectangle (area equal, box ≤1e-6).
  INCONCLUSIVE where the page has no mirror.
- **P5** incremental = cold full replay after P1.

### §2c JOINS OF TURNED AND ARC WALLS, THREE-WAY CORNERS (spec 2026-12-22, before the build; MODELLER_MASTER sweep row 12)
**Issue:** `deriveJoins` serves straight walls that were only moved: a wall turned with Rotate keeps its old cap, an arc wall joins nothing, and at a corner
of three walls the third keeps a butt end inside the other two. Each leaves a gap or an overlap (Save RED).
**Rule — the same owner, the same topology ("as drawn", op order; L before T; the nearest), three widenings:**
1. **Turned walls.** A wall's place now carries its `GEOM_ROTATE` rows. The fold turns a solid about the centre of its plan box, so the pivot is computed
   the same way (`wall_geom.js planBox` of the row's own footprint, its STORED ends) and sent with the row (`P._pv`): a derived cap that lengthens the wall
   never shifts its pivot. A wall under no derived join is folded byte for byte as before. A grid SCALE still takes a wall out.
2. **Arc walls.** The axis is the circle; the crossing X is the one nearest the ends. **L:** the cap is the straight line through the two crossings of the
   walls' faces (outer with outer, inner with inner): both walls end on ONE line, so nothing overlaps and nothing is open. For two straight walls the
   shipped bisector cap stays (byte for byte). **T:** the end is cut on the host's near face; on an arc host that face is a circle, so the end is that arc.
   Tangent continuation (|sin| < 1e-3 at X) takes no join, as for collinear straight walls: butt ends already share a plane.
3. **Three (or more) walls at one corner.** An end that finds an L already made at that place joins the CORNER. Its walls are sorted by their direction
   around the corner point X; neighbouring walls meet at Q = the crossing of their facing faces; each wall ends on the two lines Q–X–Q'. The wedges
   tile the corner whatever the thicknesses. Two walls keep the shipped mitre.
- **Broken** as before (butt, named in `notes=`): a face crossing farther than 4 x the thicker wall from X (`too-sharp`), a cap that leaves no wall,
  heights apart. **Moves, undo, delete, reopen:** nothing stored; every fold derives again.
- **Export:** the wall's profile is written from the same boundary (`footprint().segs`) for straight and arc walls alike; the arc's own hand-made
  six-point list is deleted.
**Out of scope, said:** Pick walls over an arc or a three-way corner (refused as before).
**Witness W-JOINS-CURVED** (`modeller/tests/witness_joins_curved.js`, node, `node_page.js`; exact B-rep volumes from the worker's fold,
`Bonsai.queryFeatures`): "no overlap" = Σ volumes − union ≤ 1e-6 rel; "no gap" = the corner's points (sampled on a 5 mm grid inside the corner region the
two faces bound, analytic) all inside a wall. Lines `§JOINS-CURVED <claim> …`
- **D1** line + arc L · **D2** arc + arc L · **D3** a line's end on an arc host, inside and outside (T) · **D4** an arc's end on a straight host (T)
- **D5** a wall turned 30° whose end lies at another's end: L closes; the wall's own position is where main puts it (box equal ≤ 1e-6)
- **D6** three walls at one corner at 0 / 90 / 180°, 0 / 120 / 240°, 0 / 90 / 225°; unequal thickness; four walls
- **D7** move one wall: the corner follows; undo: every box as before; reopen: same volumes; delete one of three: the other two are a plain L again
- **D8** export read back by web-ifc: each wall's volume = the B-rep's (≤ 1e-3 rel, the reader's arc facets) · **D9** a plain straight log (moved L, moved T,
  closed rectangle) gives main's caps exactly (compared with `WALL_GEOM_BASE`, main's file).
**RED:** the same witness on main's modules: D1 to D6 FAIL.

### §2c RESULT 2026-12-22 — BUILT
- W-JOINS-CURVED (node) `pass=29 fail=0 inconclusive=0 verdict=PASS`; RED on main `fb5a95bf5`: `pass=5 fail=22 inconclusive=1 verdict=FAIL` (three walls 0 / 90 / 180: overlap 8.3e-3 of the volume; a T on an
  arc host: 9.5e-3; the moved corner: 742 open points).
- Overlap ≤ 1e-15 of the volume on every corner; 0 open and 0 surplus points of about 6,000 to 9,000 judged each; the T on an arc host equals its formula to 1e-6 m³.
- D9: 2,000 random straight logs (moves, mirrors): 1,655 with no corner of three give main's caps and pairs (≤ 1e-9); 345 hold a corner of three (new).
- The screen draws an arc wall in coarse facets (the tessellator's default), so the arc arms judge the boundary the solid is built from; the solid itself is exact. Not changed here.
- Not run: the browser witnesses W-WALL-JOINS, W-PICK-JOINED, W-EDIT-TOOLS, W-MIRROR, W-SPLIT.

### §3c TRIM / EXTEND TO A T (spec 2026-12-22, before the build; sweep row 13)
**Issue:** J makes an L only: a wall that stops short of another, or runs past it, cannot be brought to that wall's face.
**Rule:** Shift+J with two drawn walls selected: the FIRST selected is the reference, the second is trimmed or extended to its near face (Revit's Trim /
Extend Single Element: pick the boundary, then the element). ONE `GEOM_JOIN {a, b, kind: 'T'}` row: a = the trimmed wall, b = the reference; one Ctrl+Z.
A row without `kind` is an L, as before. `deriveJoins` takes the end of a nearest the reference's axis as a T from that row on (replacing what that end had).
Which side is kept: the side of a's longer part, as the wall stood at that row. Arc and turned walls take it too (§2c); J on an arc wall now makes its L.
**Refusals** (`§CORNER-REFUSE`, nothing committed): `not-two-walls`, `parallel` (the axes never meet), `t-outside-host` (the crossing is off the reference
wall), `corner-leaves-no-wall`.
**Witness:** W-JOINS-CURVED arms **E1** extend (gap 0.7 m → the end on the face, union = Σ, length by formula) · **E2** trim (0.5 m past → cut back) · **E3**
the reference moved: the trimmed wall follows · **E4** undo / redo / reopen · **E5** refusals, 0 rows · **E6** an arc reference. RED on main: no `kind`, an L.

**RESULT 2026-12-22 — BUILT:** E1 to E7 PASS in the same run (E1: 0.7 m short → end at y = 0.150000, the face; E3: the reference moved −0.4 m → −0.250000). The key press itself
(Shift+J) is page wiring: `cornerJoin` was run from the page's own source, the key was not pressed in a browser.

## §3 EDIT TOOLS ON DRAWN ELEMENTS — size S–M · order 3 (step 0 first)
- **Step 0 (measure, log the table):** for GEOM_WALL / GEOM_SLAB / GEOM_ROOF, each of move, rotate, mirror, offset (copy at a distance),
  split, trim / extend: does the shipped UI do it, what row does it write, does the result fold, export and undo correctly. One table row each,
  a §-line per cell.
- **Then build only the missing ones,** each as a signed op on the existing op-log, through the shipped gizmo handles (MODELLER_MASTER
  §VISION-REVIEW R1: generalise, do not add a second handle system). Copy / paste of drawn walls is the Part IV builder's.

### §3 step 0 RESULT + the build, refined 2026-12-13 (read before §3's RESULT)
**Census — W-EDIT-TOOLS-CENSUS** (`modeller/tests/witness_edit_tools_census.js`; Duplex, a drawn wall, floor and hip roof; move / rotate / scale through the
gizmo's own commits — `window.__commitMove`, and two test hooks added beside it, `__commitRotate` / `__commitScale`, the ring and cube commits; the
other four looked for as page controls). One `§EDIT-CENSUS cell` line each; the table:
| tool | wall | slab (floor) | roof |
|---|---|---|---|
| move (gizmo / M) | ✅ GEOM_MOVE, mesh +1 m, export Δ 3.8e-7 m, undo byte-exact | ✅ same (5.8e-7) | ✅ same (5.8e-7) |
| rotate (ring / T, `#dim-rot`) | ✅ GEOM_ROTATE, box turned about its centre, export Δ 3.8e-7, undo byte-exact | ✅ same (2.8e-7) | ✅ same (2.8e-7) |
| scale (cubes / S) | ❌ a GEOM_SCALE row that changes NOTHING (mesh unchanged: the worker's GEOM_SCALE is a no-op on a solid), undo fine | ❌ same | ❌ same |
| mirror | no control (no button, no gizmo handle, no command) | no control | no control |
| offset | no control | no control | no control |
| split | no control | no control | no control |
| trim / extend | no control | no control | no control |
Logs `~/.cache/author_feas/edit_tools/`: `census_run1.log` (move, scale and the wall's rotate, on main + the two hooks) and `census_final.log` (4 × 2
floor and roof, so a rotation shows in a box; on this branch the scale cells read "refused"). Found on the way: a census that undoes after a
REFUSED tool takes the previous gesture with it (run 2 lost its roof that way) — the census now undoes only a step that wrote a row.
**Built (each a signed op on the existing log, through what is shipped; no second handle system):**
- **Trim / Extend to corner** — key **J** with two straight drawn walls selected (shift-click) writes ONE `GEOM_JOIN {a, b}`: §2's join derivation
  (`deriveJoins(list, explicit)`) joins, at that row, their ends nearest the crossing of their axes as an L — each wall is extended or trimmed to the
  corner, the joined pair stays joined when either moves. A relation row (the fold drops it; its touch set = the two walls). Refusals
  `§CORNER-REFUSE`: `not-two-walls`, `arc-wall`, `parallel`, `corner-leaves-no-wall`.
- **Offset** — `o=0.5` (or `offset=`) in the dimension field on a straight drawn wall: the shipped Move (`commitMove`: one row, its doors ride, its
  joins follow) by the typed distance along the wall's own left normal. Refusals `§OFFSET-REFUSE`: `value-out-of-range`, `not-a-straight-wall`,
  `rotated-wall` (its normal is no longer its row's: not done here).
- **Scale on a drawn element** — refused (`§SCALE-REFUSE reason=drawn-element`, nothing written): the row it wrote changed nothing; a drawn element
  changes by its dimensions (h= / t=).
- **Not built (said):** mirror, split; offset as a COPY (copy / paste of drawn walls is the Part IV builder's); offset of slabs / roofs.
**Witness W-EDIT-TOOLS** (`modeller/tests/witness_edit_tools.js`): E1 corner (one row; union = Σ = the closed L from the axes' crossing), E2 offset
(one GEOM_MOVE along the normal; the corner follows), E3 two Ctrl+Z byte-exact, E1b trim (a wall past the other is cut back), E1c refusals, E4 scale
refused, E5 IfcOpenShell volumes = screen; parity with a cold replay after each step.

### §3 RESULT 2026-12-14 — Trim/Extend to corner, Offset, scale refused on drawn elements (bim-ootb `feat/edit-tools`)
**Witness W-EDIT-TOOLS** (`modeller/tests/witness_edit_tools.js`, Duplex; logs `~/.cache/author_feas/edit_tools/`): **main `56166fdc` (levels only):
2 PASS / 11 FAIL** (`main_red2.log`: J writes nothing, `o=` refused `path-not-editable`, no scale hook) → **this branch: 14 PASS / 0 FAIL**
(`fleet/edit_tools.log`): E1 J = one GEOM_JOIN, union = Σ = 6.0000000 = t·h·(LA + LB); E2 `o=0.5` = one GEOM_MOVE, A +0.5 m on its normal, the corner
follows (5.7000000); E3 two Ctrl+Z byte-exact; E1b trim back to the corner; E1c `parallel`, `not-two-walls`; E4 scale refused `drawn-element`; E5
IfcOpenShell = screen; parity with a cold replay after each step. One harness note: the first wall of E1c twice found the Wall tool off between its
two clicks (after J + Escape); the witness retries that wall once, logged (`§ET wall P1 (no §WALL line) … state={active:false}`) — not chased.
**Re-runs on the PR branch (main `edb94879` = levels + joins; `fleet/`):** W-FOLD-INCR-PARITY Duplex 115/0, SampleCastle 115/0 · W-FOLD-INCR-COST
Terminal 65/0 · W-LINK-RIDE 7/1 (L2, pre-existing) · W-LINK-ROWS 13/0 · W-DELETE-HOST 8/0 · W-RELOAD-FOLD 6/0 · W-E2E-INSERT-OPENING 7/0 ·
W-CLIPBOARD 6/0 · W-BOOT-WEIGHT 24/0 · W-DESIGNER-CHAIN 21/0 · 27/0 · 13/0 · W-WALL-JOINS 19/0 · W-LEVELS 35/0 · W-EDIT-TOOLS-CENSUS 2/0.
**Not built (said):** mirror, split, offset as a copy, offset of slabs / roofs, trim/extend of a wall to a T (J makes an L).

### §3b.1 MIRROR — drawn walls, slabs and roofs about a picked line (spec 2026-12-14, before the build; owner 2026-12-14: "pursue more easy targets")
**Issue (measured, §3 step 0 table + RESULT "Not built"):** no control mirrors a drawn element; a design that is symmetric must be drawn twice.
**User-visible.** Select drawn walls / floors / ceilings / roofs (click, shift-click), **Shift+M**, click two points of the mirror line on the work
plane (the Wall tool's own snap: wall corners, faces, the grid; Escape cancels). The elements are mirrored in place (Revit's Mirror with "Copy" off;
a copy is Ctrl+C / Ctrl+V first). ONE signed row, one Ctrl+Z.
**Op design — `GEOM_MIRROR {line: [[x0,y0],[x1,y1]], members: [fid…], riders: [{fid, host, dx, dy, drot}]}`, one row, the GEOM_ROOM_MOVE shape
(one row naming N members, folded per member):**
- **Members** (walls, slabs, roofs, the drawn rows the user selected): the worker reflects each member's solid IN OP ORDER about the vertical plane
  through the line (`kernel.mirror`, OCCT `gp_Trsf` mirror) — the GEOM_MOVE / GEOM_ROTATE pattern (a solid op on the parent, cached per (row,
  member)). Its holes are part of its solid, so they are mirrored with it; its layers are mirrored (a true mirror image: the exterior layer stays on
  the reflected exterior side).
- **Riders** (the doors / windows hosted by a member: the ONE relation index, `Bonsai.relations` ride closure, the same set a derived move carries)
  are meshes and are never reflected (an IFC door keeps its handedness): each gets the rigid motion that puts it into the mirrored hole with its
  SWING SIDE kept — the reflection R composed with the reflection S across its wall through its own centre (`Q = R∘S`, a rotation): `drot =
  2θ − 2ψ + 180°` (θ the line's angle, ψ its host wall's) and `(dx, dy) = R(c) − c` (c = its centre, the point foldInsert yaws about). Resolved
  ONCE at commit from the rows before (immutable) and stored on the row — as GEOM_ROOM_MOVE stores its member list. Said: Revit flips the door's
  hand; ours keeps the hand and the swing side.
- **Joins re-derive** (`wall_geom.js deriveJoins`, the one owner): a wall's transforms become affine (translations AND reflections, in op order);
  "who joins whom" and the caps are computed as before on the transformed axes; caps go back to the row frame through the inverse. A mirrored
  L / chain stays joined; a mirrored wall joined to one that was not mirrored is BROKEN (named in `§WALL-JOINS … notes=`), as a move apart is.
- **Export** (`§WALL-XF`): the tracked placement gains `m = ±1` (world = Rot·diag(1, m)·row + t). A mirrored wall / slab / roof is written with a
  right-handed placement and its row-frame profile pre-flipped (y → −y, ring reversed); an opening placed through a mirrored host is flipped about
  its own centre line (a box is symmetric). Axis + SweptSolid stay (no tessellation fallback).
**Refusals** (`§MIRROR-REFUSE reason=… (nothing committed)`): `nothing-selected`; `not-drawn` (an element that is not a drawn wall / slab / roof,
e.g. a wall of the opened model: a mesh is never reflected); `line-too-short` (the two points closer than 1 mm); `rider-tilted` (a hosted part
placed with a tilt: its yaw cannot carry it).
**Not in this step (said):** mirror as a copy in one gesture (Ctrl+C / Ctrl+V, then mirror the copy); mirroring opened-model elements or catalog
inserts on their own; a hole slid (GEOM_CUT_MOVE) AFTER its wall was mirrored moves the other way (the slide's world delta applies at the cut's
place in the fold, before the mirror — the same class as a slide after a rotation, pre-existing).
**Witness W-MIRROR** (`modeller/tests/witness_mirror.js` + `mirror_ifc.py`; issue: *"drawn walls, slabs and roofs cannot be mirrored: a symmetric
design is drawn twice"*), Duplex opened (it holds the doors), the real Wall / Slab / Roof tools, a Duplex door Copied into a drawn wall, Shift+M +
two clicks:
- **M1** two walls of separate gestures meeting as an L (a derived join), a door in the first, a floor and a hip roof → selected, Shift+M, two
  clicks on a line x = X → ONE GEOM_MIRROR row (members = the 4, riders = the door), one gesture. RED on main: Shift+M arms Move, no row.
- **M2** every member's mesh = the reflection of its mesh before (its vertex set reflected about x = X, ≤1e-5; B-rep volume equal ≤1e-9 rel).
- **M3** the door: its box = the reflected box (≤1e-5); it sits in the mirrored hole (a ray through the hole centre misses the wall); its swing
  side kept: the across-wall offset of its vertex centroid from its centre is the reflected one (≤1e-4), the along-wall offset keeps its hand
  (INCONCLUSIVE when the door is symmetric along the wall, |offset| < 1e-4).
- **M4** the L stays joined after the mirror: union = Σ = the closed L from the axes' crossing (≤1e-6 rel), `§WALL-JOINS` names no broken join of it.
- **M5** one Ctrl+Z → every fid identical to before the mirror; Ctrl+Y → identical to after.
- **M6** incremental = cold full replay after the mirror (per fid).
- **M7** export: IfcOpenShell reads each mirrored wall / slab / roof at its on-screen volume and world box (≤1e-4), 0 statements on them.
- **M8** refused, 0 rows: nothing selected; an opened Duplex wall (`not-drawn`); two clicks on one point (`line-too-short`).

### §3b.2 SPLIT — a drawn wall into two at a picked point (spec 2026-12-14, before the build)
**Issue (measured, §3 step 0 "Not built"):** no control splits a drawn wall; to break a wall the user deletes it and draws two again, losing its
doors and its joins.
**User-visible.** Select ONE straight drawn wall, **Shift+S**, click the point on it (projected onto the wall's axis; Escape cancels). The wall
becomes two walls meeting at that point, both of the same type, level and height. A door stays with the piece that holds its centre. ONE row, one
Ctrl+Z.
**Op design — the ONE row is the second piece's own creating row: `GEOM_WALL {…the wall's row values, axis: [P, B], split: {of, s, cuts,
riders}}`.** It is a drawn wall like any other for every reader (selection, schedule, copy, export, joins). What it does to the wall it was split
from is DERIVED by the one owner of effective parameters (`designer_param.js` effectiveOf): the wall `of` ends at `s` along its own row axis (its
stored chain mitre at that end moves to the new piece; the cut end is a butt). The new row is written in world coordinates at the split's place in
the log (the wall's translations before it folded in, its level kept, its base z as it stands, its instance overrides copied as row values), so
nothing before it applies to it twice.
- **Doors and holes:** `split.cuts` = the wall's holes whose centre lies in the new piece, `split.riders` = the doors / windows filling them (the
  ONE relation index). At the fold those cuts are cut from the new piece instead (placed right after its row: the worker batch and the IFC writer
  read the same re-parenting, `Bonsai.splitParents(ops)`), and the riders are re-hosted by the row (read as link rows by `SdgCascade.linkRows`:
  `_rideExpand` and `Bonsai.relations` apply them in op order) — so moving the new piece carries its door. A hole the split point passes through
  is refused (`through-opening`): a door is never cut in two.
- **Joins re-derive** ("as drawn", op order): the shortened wall keeps what joins its start; the new piece, drawn last, joins what met the old end
  (L) and takes the T of a wall whose end lies in its band; the two pieces are collinear: a butt.
**Refusals** (`§SPLIT-REFUSE reason=… (nothing committed)`): `not-one-wall` (no selection / more than one / not a drawn wall: a mesh of the opened
model is not split); `not-a-straight-wall` (arc); `transformed-wall` (rotated, mirrored or grid-moved: its row frame is not the world's, not done
here); `at-end` (a piece shorter than 1 cm); `through-opening` (the point inside a hole's extent along the wall).
**Not in this step (said):** split of slabs / roofs; split by a line through several walls; a split that leaves a gap (Revit "Split with gap").
**Witness W-SPLIT** (`modeller/tests/witness_split.js` + `mirror_ifc.py`; issue: *"a drawn wall cannot be split: it is deleted and drawn again,
losing its doors and joins"*), Duplex opened, a wall W of a NEW type (3 layers) on the default level, a wall C drawn on W's end corner (an L of two
gestures), two Duplex doors copied into W (one each side of the middle), Shift+S + a click at W's middle:
- **S1** ONE row: GEOM_WALL with `split.of = W`, the same `typeRef`, `level`, `base`; `split.riders` = the second door. RED on main: Shift+S arms
  scale, no row.
- **S2** the pieces: W ends at P, the new piece spans P → B (AABBs ≤1e-5); vol(W') + vol(N) = vol(W before) (≤1e-6 rel) and Σ = union over
  {W', N, C} (no overlap) and the union = the union before (no gap at the split or at the corner).
- **S3** the doors: the second door's hole is open in N (a ray through it misses N) and its host is N (`Bonsai.relations.hostOf`); moving N 1 m
  (the Move commit) carries the second door (Δ = 1) and the first door stays; moving W' carries the first door.
- **S4** the type follows: an Edit type `layer1=…` → both pieces take the new thickness; Ctrl+Z → back.
- **S5** one Ctrl+Z after the split → every fid identical to before; Ctrl+Y → identical to after.
- **S6** incremental = cold full replay after the split (per fid).
- **S7** export: IfcOpenShell reads W', N and C at their on-screen volumes and boxes (≤1e-4), 0 statements on them.
- **S8** refused, 0 rows: a click inside the first door's hole (`through-opening`); nothing selected (`not-one-wall`); an opened Duplex wall
  (`not-one-wall`).

### §3b.3 OFFSET AS A COPY — `oc=0.5` (spec 2026-12-14, before the build)
**Issue (measured, §3 RESULT "Not built: offset as a copy"):** `o=` moves the wall; a parallel wall at a typed distance needs Ctrl+C, Ctrl+V and a
click that lands only on the grid.
**User-visible.** A straight drawn wall selected, `oc=0.5` (or `oc=-0.5`) + Enter in the dimension field: a copy of the wall at that distance along
its own left normal, with its doors and their holes, the same type. ONE gesture, one Ctrl+Z.
**Op design — the clipboard path, not a new one:** the page's paste is split into `clipboard.pasteFids(fids, shift)` (Ctrl+V's placement calls it
with the held fids; `oc=` calls it with the selected wall and `shift = d·n`). The rows are exactly a paste's (`clipboard.js build`: GEOM_WALL with
its typeRef, the doors' GEOM_INSERT + GEOM_CUT + GEOM_LINK), so everything a paste guarantees holds (W-WALL-COPY).
**Refusals** (`§OFFSET-COPY-REFUSE reason=…`): those of `o=` (`value-out-of-range`, `not-a-straight-wall`, `rotated-wall` — now also a MIRRORED
wall, whose normal is not its row's either: found writing this step, applies to `o=` too) and `copy-refused` (the clipboard's own refusal, named:
e.g. a mirrored element, §3b.1).
**Witness W-OFFSET-COPY** (`modeller/tests/witness_offset_copy.js`; issue: *"offset only moves a wall: a parallel copy at a typed distance needs a
grid-snapped paste"*), Duplex opened, a typed wall W (new 3-layer type) with a Duplex door Copied into it:
- **O1** `oc=1.5` → ONE gesture: 1 GEOM_WALL (typeRef = W's) + 1 GEOM_INSERT + 1 GEOM_CUT (on the copy) + 1 GEOM_LINK. RED on main: `oc=` is not
  an offset (refused by the dimension parser), 0 rows.
- **O2** the copy's box = W's + 1.5·n and its door's = the door's + 1.5·n (≤1e-5); the copied hole is open; W and its door unchanged.
- **O3** the copy nudged 1 m carries its door; the source door stays.
- **O4** one Ctrl+Z removes the 4 rows; Ctrl+Y restores them.
- **O5** incremental = cold full replay after the copy.
- **O6** refused, 0 rows: `oc=0` (`value-out-of-range`); `oc=1` on a drawn floor (`not-a-straight-wall`).

## §4 Order
| step | section | depends on |
|---|---|---|
| 1 | §1 LEVELS (rows, LevelGeom, expansion, top binding, UI, resident patch, export, W-LEVELS) | — |
| 2 | §2 WALL JOINS | 1 merged |
| 3 | §3 step 0, then the missing edit tools | 1 merged |
Every PR: its witness RED on untouched main first; SPEC_DESIGNER_PARITY §7 re-run set (W-FOLD-INCR-PARITY, W-LINK-RIDE, W-LINK-ROWS,
W-DELETE-HOST, W-RELOAD-FOLD, W-E2E-INSERT-OPENING, W-CLIPBOARD, W-BOOT-WEIGHT) + W-DESIGNER-CHAIN PART=1/2/3 + W-FOLD-INCR-COST green;
`npx eslint viewer modeller` clean; `gen_manifest.js --check` exit 0.

## §5 Owner questions (⛔ — only what code and conventions cannot answer)
1. ✅ ANSWERED 2026-12-14 (yes, translate; never stretch), built §1.9: **Should a level edit on an OPENED model's storey move that storey's own opened elements?** They are meshes: they can translate but
   cannot stretch to a top level, so a Revit-like result is only partly possible. Until answered, an edit of a model storey is refused
   `level-from-model` (typed levels edit fully).
