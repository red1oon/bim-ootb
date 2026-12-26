# ⚠ DO NOT REMOVE — SPEC: MOVE GRID on the building's own structure and its own grid. Read the log after every run; an exit code is not evidence.
Parent: BIMCompiler `prompts/MODELLER_MASTER.md` ▶▶ RESUME HERE (owner's decisions Q2 to Q8 and "structure in the file is EDITED", 2026-12-26; STRUCTURE HELD, MEASURED). Older scope notes: BIMCompiler `prompts/GRID_SMART_ELEMENT_SCOPE.md`.
**The principle:** a grid line carries everything that stands on it, and the program says what no longer fits. One pull request per part, each with its witness, red on main.

## §1 The file's structure is held (W-STRUCTURE-HELD)
**Issue:** the Modeller holds `discipline='ARC'` only; a steel frame of 4,020 elements gives it 153, and in their place it draws its own simple columns and beams. A grid line moves the walls and leaves the frame.
- `arc_editable.js`: after the ARC group, a second seed group `strseed-<building>`: every STR row the ARC seed leaves out, by the same resolve and refuse rules (its own mesh, or refused and counted). After it, never mixed in: every ARC feature id stays what it was.
- The walker's skeleton (`strwalk-`) is not laid when the structure is held. The walker still READS the columns (derived grid, span gate).
- A kept log: no edit in it → seeded again, whole. An edit in it → left as saved, and said on screen.
- ~~Limit: 10,000 elements in the scene~~ gone with §6: small elements are drawn together.
- Export › Viewer database: what the scene holds leaves from the scene, the rest is carried as before; nothing twice.
**Witness (node):** S1 every STR row held, or named as refused · S2 ARC ids and rows identical to a seed without it · S3 each stands where the file puts it (its box against the file's own) · S4 a beam moved, undone, saved, reopened · S5 kept logs: untouched → whole, edited → as saved · S7 the rest carried by the export and what is held never overlap, and together are the file. In the page: Garage opens with its own frame and no skeleton.
**RESULT 2026-12-26: BUILT.** `witness_structure_held.js` `pass=12 fail=0 verdict=PASS` (Garage 756 of 756, Duplex 19 of 19, worst corner 0.008 mm off the file's own; Hospital over the limit, as before), `witness_structure_held_page.js` 5 / 0. A number pinned with the stand-ins in the scene changed: W-EDIT-SHAPES N1, 25 box pairs → 23 with the real frame.
**Its two follow-ups (Hospital; no message over the limit) are closed by §6:** no limit is left.

## §2 The file's own grid (W-GRID-OWN)
**Issue:** Move Grid lays lines derived from the columns, or a fixed default; a file that states its own grid is not asked. On the Structure model 44 derived lines, none within 1 cm of the 29 stated.
- `Bonsai.grid.layOwn()` (one owner, called by the Grid button and by Move Grid): the stated lines first (`common/grid_axes.js`, the 2D plans' owner: `ifc_grid_axis`), else the walker's column lines, else the default as today. A grid the user made is never replaced.
- A stated line keeps its label and its own reach (`lo`, `hi`); each is drawn over that reach, not across the whole building. Only lines square to the page are laid (19 of the 29); the others are drawn faint, not draggable, and counted in the log: moving along a slant is not in this step.
- Rows: `GEOM_GRID_MOVE {…, grid: 'stated', label}`. A log whose moves were made on other lines keeps those lines (their ids are positions in a list).
- After a reopen the line stands where it was moved to at once (the fold runs when the grid is laid).
## §3 Everything on the line (W-GRID-CARRY)
**Issue (read 2026-12-26):** `grid_kinematics.js` ties an element to ONE line per axis, so a beam between two lines follows only one of them; a bay made narrower pushes the beam through its neighbour instead of shortening it; and only what is near the hand is asked.
- `grid_carry.js` `plan(elements, lines, id, d)`, pure, the one owner: an element is held by its ENDS, each by the line it stands on (0.5 m, or the face of the column on that line; beyond the outermost line the end is that line's). Both ends: it moves whole. One: that end moves, the other stays. None: it stays. Columns, pads and what is seen across are held by their centre and never stretch.
- Asked of everything along the line's own reach; nothing in another wing (Q8). The near-the-hand limit goes for a building's own lines; it stays for the untouched default grid, whose lines are nobody's.
- Classes held: the list as today, and IfcMember, IfcPlate.
- Tried on the Structure model, C1 by 0.5 m, before it was wired: 65 moved, 44 stretched, 459 of 459 touching pairs still touch; −0.5 m: 456 (3 pairs of footings part); 26 ms.
**Witness:** both ends judged on every bay line of a model, wider and narrower: no member's section changes, no touching pair parts but those named, the other end stays to 1 mm; red on main's engine.
**The app's own default grid (A–D × 1–3) keeps the old engine and its near-the-hand limit:** its lines belong to no building, and the published examples (AI Proposer Guide, `edit_cli`) are pinned to it. Two engines until that grid goes; that is a debt, not a design.
**RESULT of the rule (node, 2026-12-26):** `witness_grid_carry.js`: Hospital's 84 column lines, 168 pulls, no end moved by other than 0 or d, no section changed, 1 of 300 touching column / beam pairs parted; the old engine on a three-column frame parts a column from its beam.
**In the real page (2026-12-26), a private steel model of 4,020 elements that states its own grid:** a drag of one outer line by 0.5 m: the bay 9,400 → 9,900.0 mm; 9 moved whole, 20 stretched; 0 red, 3 amber (three pairs of pads that stood side by side); one Ctrl+Z → 9,400.0. A drag step 21 ms (all of it: what follows, where, its colour),
the release 0.4 s. Two faults found by it and fixed: 3,508 of its 3,760 "beams" are 0.3 m bars of a lattice that runs THROUGH the line, and the few near it were pushed into their neighbours (56 red) → `runs()`: short pieces joined to each other answer as one; `dagevu_engine.js` compared the whole building once per neighbouring pair, on every
step (6 s at the release) → the pair's own boxes only.
### §3b Frames turned against the page (spec: §12)
The Garage stands at 2 degrees: a line square to the page runs off its own columns with length (1.7 m in 50 m), so everything on such a line is not everything on the building's line. It keeps the near-the-hand limit of today. Same root as the slanted stated lines (§2): the plan has to be made in the
line's own direction, and the stretch written as the HINGE command the block shift uses (`bay_add.js`), which the drawn solids' worker does not know yet.
## §4 The frame moves with the hand (W-GRID-LIVE)
**Issue:** during the drag the elements are only coloured; they change on release.
- While the line is dragged each held mesh is shown at the plan's result (a transform on the mesh, nothing written); on release the fold replaces it, on Esc it is taken off. One owner of the numbers: the same `previewCommands` the commit uses.
**RESULT §2 to §4: BUILT.** `witness_grid_own_page.js` 9 / 0 by real drags on the Duplex with a stated grid served to the page. One Ctrl+Z takes a pull back (it took two: the walker's answer was a step of its own), also after a reopen; Ctrl+Z on a building with no edit left takes nothing off it.
**Witness:** in the page, mid-drag, a stretched beam's drawn box = its box after the commit (1 mm); after Esc = before; the time of one drag frame logged.
## §5 The export keeps it (W-GRID-EXPORT)
**Issue:** a moved line did not leave the Modeller. The file's grid was not written at all; 44 moved columns left at their old place (2026-12-24: what moved was a stand-in, what left was the file's own column; §1 ended that); no exported element kept its GlobalId or its name.
- `bonsai_grid.js` `exportRows()`: the file's axis rows, every storey's own, each line where the log's moves have put it. `bonsai_ifc.js` writes one IfcGrid per grid of the file (its GlobalId, name, storey, tags, families), and the Viewer database is read from that file by the one reader (`common/ifc_grid_read.js`).
- An element of the opened file leaves with its own GlobalId and Name, edited or not.
**RESULT 2026-12-26: BUILT.** `witness_grid_export_page.js` 4 / 0: Duplex with a stated grid, one line pulled 0.5 m: six lines back by name, that one moved, the slanted one too as it was; 215 of 215 elements in the file where they stand on the screen and by their own ids, 48 moved ones among them.
**Not here:** a line added by "add a bay" is not written into the file's grid; other lines' ends are not lengthened when an outer line moves out.
## §6 Small elements are drawn together (W-DRAW-TOGETHER)
**Issue:** one draw call for each element. Hospital with its structure is 14,400 elements, so §1 left its frame out (`too-many-to-draw`).
**Measured 2026-12-26 (node, the real seed, no limit):** Hospital 14,400 drawn, 12.35 M vertices, 34 colours; 13,177 elements hold under 1,000 vertices each; 1,442 are glass.
- `draw_together.js`, one owner, called by the page's paint loop only: for the length of one paint the small opaque elements are switched off and merged meshes, one per colour and place, stand in for them; then all is put back. Picking, selecting, hiding, snapping, the export and every other reader see the same separate elements as today.
- An element whose look or place is not the one it was merged with (selected, tinted, hidden, dragged, x-ray, folded again) is drawn by itself from that same paint. Nobody has to tell the module: it compares before each paint.
- Glass and elements over the size limit stay as they are.
- The merged copy is not a second copy: each element's own positions and normals become a view into the merged buffer.
- `STR_HELD_MAX` and `too-many-to-draw` go.
**Witness (node):** D1 every visible element is painted exactly once, by itself or merged, and the merged triangles are its own · D2 select, tint, hide, move, remove: right on the next paint, and back · D3 outside a paint the scene is as it was · D4 memory: no second copy · D5 Hospital: 14,400 held, draw calls under today's 8,315.
**In the page:** the same view painted with and without: calls, CPU time of a paint, and the count of pixels that differ.
**RESULT 2026-12-26: BUILT.** `witness_draw_together.js` 20 / 0 (red with the compare switched off: 4 FAIL); `witness_draw_together_page.js` (software drawing, the machine busy, so read the two columns against each other):
| Hospital, 14,400 held | alone: calls, ms a paint | together | pixels that differ |
|---|---|---|---|
| the whole building | 15,845, 238 | 3,959, 52 | 471 of 1,079,481 (faces of two elements in one plane) |
| close by, one member selected | 175, 88 | 59, 44 | 96 |
| x-ray | 28,804, 483 | 2,110, 83 | 0 |
Before §1 the architecture alone took 8,315 calls. Heap 698 MB with the frame held (701 measured before, one draw call each). The compare before a paint: 1 to 2 ms for 5,400 elements in node.
**Move Grid on Hospital with its frame** (one drag of an inner column line by 0.5 m, software drawing, machine busy): 108 pieces move whole, 26 stretch, 1 held, 5 gaps told; the release 1.1 s. A drag step took 0.5 to 0.7 s: closed by §7.
**Known:** the merge waits ten quiet paints, so the first paints after an open or a big fold are one call each.
## §7 A drag step asks only what moved (W-GRID-STEP-COST, W-GRID-STEP-PAIRS)
**Issue:** a drag step on Hospital took 0.5 to 0.7 s (853 ms on the profiled run, software drawing).
**Measured (CPU profile of a real drag, 8 steps):** 761 of the 853 ms in one place: `dagevu_engine.js` asked the gate about every touching pair of the building, 28,784 of them, at every step, and compared each with the whole list of what moved. The plan itself is about 10 ms, the colours and the display the rest.
- A pair of which neither element moved has nothing to propose. The engine keeps, for each element, its pairs (built once with the engine, two numbers a pair) and asks only the pairs of what moved, in the same order.
- The boxes after the move are held as the few that changed over the boxes as they were, not as a copy of all 14,400.
**RESULT 2026-12-26: BUILT.** The same drag: **853 → 27 ms a step** (worst of 8: 902 → 51), the plan's fingerprint the same (`ac5bc07e`, 427 pieces, 5 held). `witness_grid_step_pairs.js` (node, Hospital, 12 pulls): the same proposals in the same order as asking every pair; red when moved elements are missing from the index.
**The release (measured, not changed, 2026-12-26):** on Hospital the model stands in its new place 0.5 s after the hand lets go; the rest (0.7 s in four blocks: the edit report, its shape check, the cost ledger, the paints) fills in after it. No one place holds it, as the drag step had (`§GRID-RELEASE` in W-GRID-STEP-COST prints it).
## §8 Furniture goes along (W-GRID-FURNITURE; owner's Q4: "follows its bay, moved whole, never stretched")
**Issue:** a line moves its walls and leaves the furniture: a cupboard ends inside the wall, or away from it.
**Which rule (tried on Hospital, Clinic and Duplex, 482 pieces, 140 pulls of 0.6 m, before any code):**
| rule | pushed into a wall | left the wall it stood at | a set pulled apart |
|---|---|---|---|
| stays, as today | 246 | 434 | 0 |
| keeps its share of the bay (the Viewer plan's rule for furniture) | 861 | 1,057 | 2,940 |
| goes with the nearer line | 301 | 629 | 386 |
| **pieces that stand together go with the wall they stand against** | **52** | **105** | **0** |
**Rule:** `grid_carry.js`, beside `plan`, pure:
- `stand(furniture, elements)`, once a drag: pieces within 0.3 m of each other (or one on top of the other) are one set; the set's hold is the wall or column seen across the drag axis (at most 1 m thick: the box of a slanting wall is not its shape) that is nearest to any of its pieces, within 1.5 m, at the same height.
- `follow(furniture, commands, lines, id, d)`, each step: a set goes where its hold goes. A set with no hold goes with the line if that is the nearest of the lines that pass it, else it stays. A set that lies across two lines or more stands in several bays and stays (Hospital's three nurse stations, one piece each, up to 25 m: they alone made Hospital worse); what it then overlaps is told by the report. Always whole (TRANSLATE), never stretched.
- Classes: furniture (IfcFurnishingElement, IfcFurniture, IfcSystemFurnitureElement) and what is fixed like it (IfcSanitaryTerminal, IfcFlowTerminal) among the held elements: a basin left behind is the same fault.
- The moves join the same `GEOM_GRID_MOVE` row: one Ctrl+Z, the same colours, the same ctrl+click to leave a piece out, the same report. The app's default grid is as before.
**Witness:** node: a drawn-up room whose answer is known; the three models, the counts above; no piece stretched; a set never parts; red with `follow` left out. In the page: a real pull on Duplex moves furniture, mid-drag and after, and one Ctrl+Z puts it back.
**RESULT 2026-12-26: BUILT.** `witness_grid_furniture.js`, faults of ordinary pieces, staying → going along: Duplex 98 → 14 (14 pulls), Clinic 603 → 111 (58 pulls), Hospital 1 → 2 in 542 moves (92 pulls): Hospital's furniture stands in open floor, so there is little to gain there and the table's totals above come from the other two. Its four pieces over 5 m are counted apart, unchanged at 21. Reading who stands where: 1 to 20 ms once a drag; each step 0.1 ms.
## §9 A room that is lost is told (W-GRID-LOST-ROOM; owner's Q5: "allowed and flagged, a lost room included; one undo puts it back")
**Issue:** a bay squeezed until a room closes: the edit stands and nothing says that a room is gone.
- `edit_rooms.js` `compare(…)`, one owner: the ONE room walker (`viewer/lib/room_walker.js` `compileRooms`) is asked twice, on a throwaway copy of the open model's database: with every held element at its box before the edit, then after. Same reader, same path both times, so what differs is the edit. Walls and doors drawn here count too.
- **Nothing is written into the model:** its rooms are not redone (Q6), only counted.
- A room of before is still there when a room of after, on the same storey, covers its middle or shares half of the smaller one's area; each room of after answers for one room of before, the one it shares most with. The others are LOST, by name and size; a room of after that answers for none is NEW.
- A room is a room from 1.4 m² up, the smallest one measured in `room_templates.json` (a utility room). The walker also finds pockets of 0.6 to 1.2 m² (ducts, corners) that come and go with its 0.2 m cells at a move of 15 cm: they are not counted.
- It runs after "What this edit did" is on the screen and adds one block to it: `Rooms 7 → 6` and each lost room, in amber: flagged, never a stop (`gateVerdict` is unchanged). Too late (undo, another edit) = not shown. No walker, no walls, or no room before: said, never "0 lost".
**Witness:** node, the real Duplex: R1 no move: the same rooms, none lost · R2 a squeeze that closes a room: named · R3 a small move: none lost, though every wall of a room moved · R4 the model's own database is byte for byte as before · R5 nothing to judge is said · in the page: a real pull shows the block; Ctrl+Z takes the report away.
**RESULT 2026-12-26: BUILT.** `witness_grid_lost_room.js` 5 / 0 on the real Duplex: 22 pulls of 2.5 m, 4 of them close rooms, each named with its floor (Level 2 R1 and R2, 12 m² each); 22 pulls of 0.15 m, none lost; the model's database unchanged. In the page (W-GRID-OWN-PAGE P9): `Closed rooms 9 → 9, none lost`, 130 ms. The walker counts 9 rooms from 1.4 m² up where Duplex states 21: it judges by the walls it can close, so "none lost" speaks for those.
## §10 Rooms and services after a move (W-GRID-STALE; owner's Q6: "MARKED out of date, with one button to redo them; never redone unasked")
**Issue, measured in the real page (Duplex, a line pulled 0.6 m, 2026-12-26):** a walk reads the building as the file was opened. Electrical walked again: 102 of 102 fixtures at their old places; plumbing 18 of 18. And the new walk stands beside the old one: 204 electrical fixtures in the log. A redo button on that would be a lie, and a first walk after a move is wrong already.
- **§10.1 The building as it stands** (`model_now.js`, one owner): a copy of the open database for whoever walks. An element that moved stands at its new place (centre shifted); one that changed size gets its box as it is and its mesh link is dropped, so nobody reads the old shape; one that was deleted is not there. No edit = the very same bytes. The model's own database is never written.
- **§10.2 Rooms go along:** each side of a room goes with the wall or column it stands at (seen across, thin, within 0.6 m, same height), the rule of §8. Name, id and type stay: the rooms he accepted are kept, not found again. A room squeezed to nothing is left out (§9 names it).
- **§10.3 A walk replaces the walk before it:** the earlier rows of that service (fixtures, runs, fittings, joint parts, and moves made on them) are taken off in the same step; one Ctrl+Z brings them back and takes the new ones off. A walk that finds nothing leaves the old one. A partial fill (a `.rvt`'s unfinished rooms) replaces nothing.
- **§10.4 The mark:** a service is out of date when an active edit of the building (not of a walked fixture) is newer than its walk. Read from the log each time, so undo clears it and a reopened model still shows it. Shown on the service's row in the Outliner and in "What this edit did", there with ONE button: "Walk them again". Nothing is walked unasked.
**Not here:** walls drawn in the Modeller are not in the file's database, so no walk sees them (as before).
**Witness:** node, the real Duplex: N1 no edit, same bytes · N2 every moved element at its new box, every other row unchanged · N3 the rooms keep name and id; those at a moved wall change by the pull, the others by nothing · N4 the model's own bytes unchanged · N5 the mark over a log. In the page: walk, pull, mark shown; the button: fixtures at new places, none doubled, mark gone; one Ctrl+Z.
**RESULT 2026-12-26: BUILT.** Real page, Duplex, its last cross wall's line pulled 0.6 m (`witness_grid_stale_page.js`, 6 / 0 for each service): electrical 102 → 102 fixtures, 27 of them at new places, the 102 before superseded in the same step; plumbing 18 → 18, 2 at new places; the mark gone; Ctrl+Z and Ctrl+Y exact. `witness_grid_stale.js` 6 / 0: 21 rooms keep name and id, 8 follow the wall. The copy costs 17 to 30 ms on Duplex. Before: 102 of 102 at the old places, 204 in the log.
**Decided here, said:** the rooms need no redo of their own: they go along with their walls when a walk or Move Room asks, so nothing he accepted is found anew.
## §11 The Viewer's hidden grid drag goes (W-GRID-SAVED-MOVES; owner 2026-12-26: modelling is not in the Viewer)
**Issue:** in the Viewer's 2D plans, a line pressed for half a second and dragged moved furniture, switches, lights and basins of the two bays beside it, and no wall, column or slab: half an edit, told nowhere, beside the Modeller's own Move Grid (§1 to §10).
- **Goes:** `viewer/grid_drag.js` (press, clamp, cascade, shadows, its own undo), the coloured planes `grid_overlay.js` drew for it, and the four parts of `grid_rules.json` only it read (`grid_move`, `clearance`, `plane_3d`, `shadow`).
- **A move saved before stays, and can still be undone.** It lives in the building's saved copy (`kernel_ops` GRID_MOVE, with the places before and after of each element, and `element_transforms`), not in the removed file. `grid_overlay.js` puts the line back at its
  place when the plans open, as before; the step back and forth in the timeline (`universal_history.js` `_applyOp`) now calls `A.replayGridMove` there.
- **Mended on the way:** a step back taken with the plans closed marked the move undone and left the elements where they were, for good. The elements go back first now, plans open or not.
- **And the undone move came back:** a step back marked the NEWEST row of the log undone, after a reopen the `SESSION_START` row, not the move's own, so the next opening of the plans made the move again; and the undo itself was not saved. The step names its own row now (`KernelOps.undoOp(db, opId)` / `redoOp`), and is saved.
- The rules file is loaded by `grid_overlay.js` (the removed file did it for everyone: the line finder and the scissors read it).
**Witness (real page, Duplex):** M1 press, hold and drag on a line: no line, element or log row changes · M2 a saved move opens where it was left, line and elements, drawn and in the database · M3 Ctrl+Z puts all back, Ctrl+Y returns it · M4 the same with the plans closed, and after the next reload the undone move stays undone · M5 the rules are there and the found lines are those of before.
With `SM_OLD_ROOT=<a tree that still has the drag>` the move is made by the old program with the real mouse and opened by this one on the same address; without it, the same rows are written as the old program wrote them.
- **Found under it, in the shared kernel (W-KERNEL-OWN-PAST):** opening the plans prunes old rows of the log (`compact`); one undo then re-seals the log from its start, every hash changes, and the guard against another tab's newer log refused every later save of the tab, with nothing shown. The kernel now remembers the hashes its own log held (`erp/kernel_ops.js` `_ownPast`); a tip another tab wrote is still refused.
**RESULT 2026-12-26: BUILT.** `witness_grid_saved_moves.js` 5 / 0 on a move made by the old program (5 elements, 0.479 m), red with the step broken; the old program itself fails M4 (0 of 5 put back with the plans closed). `erp/tests/witness_kernel_own_past.js` 4 / 0, red without the fix. Parity gate: six verdicts as before the change (456 of 456 documents equal).
W-2D-GRID-DRAG-STATED is retired with the drag.
## §12 Lines turned or slanted against the page (W-GRID-TURNED; SPEC ONLY, nothing built)
**Issue:** a line is stored as one x or y, and a pull is a shift along x or y. On a building that stands turned, the line runs off its own columns; a file's slanted lines are drawn faint and cannot be pulled.
**Measured 2026-12-26 on the Garage, from the directions in its shapes:** 195 of 195 beams and 140 of 140 columns are turned, most by 2.0 degrees (187 beams, 109 columns). Every STORED angle is 0: the turn is in the shapes. So the guard that refuses to stretch a turned element (`yawRad`) never fires there;
only the near-the-hand limit keeps that from showing. (The same reading is too rough for walls and slabs: long diagonals of their triangles pull it off.) The private steel model: 10 of its 29 stated lines are slanted, 0 of 10 can be pulled.
- **§12.1 A line has a direction.** `{id, label, a, b, n}`: its two ends and the unit normal it is pulled along. Lines of one direction are one family; neighbours are of the same family (`common/grid_axes.js` `chains`, the owner). A line square to the page is the case n = x or y, and must give the result of today, number for number.
- **§12.2 Where the direction comes from:** the file's stated line; else the walker's measured turn (`swbGateInfo().theta`). Never guessed from one element.
- **§12.3 The rule is §3's, asked in the line's own frame:** each element's extent along n and along the line is measured from its own points, not from its box on the page. No angle of an element is read or needed. The near-the-hand limit goes for these lines too.
- **§12.4 What is written:** both ends on the line: a shift by d·n. One end: the HINGE of the block shift (`{action: 'HINGE', n, at, dx, dy}`, `bay_add.js`, folded in `bonsai_library.js`): the points beyond a plane between the two ends travel, the others stay, so a turned beam gets longer along itself and keeps its section. Never SCALE on a turned line.
- **§12.5 Who has to learn it,** each with its own check: the drawn solids' worker (`bonsai_kernel_worker.js` knows TRANSLATE and SCALE only; a HINGE would fall into SCALE today) · `bonsai_grid.js` (fold, export rows, labels, snap) · the live preview (§4) · furniture and rooms (§8, §10.2) · the price of an edit (`viewer/edit_delta.js` says "not priced" for an oblique move) · the IFC export's edited list.
- A drawn solid with an opening whose cut the plane would pass through is REFUSED by name, as the block shift does; never bent.
- Ids: a stated line's move carries `grid: 'stated'` and its label, as §2; old logs with gx / gy ids fold as before.
**Not here:** arcs; a line pulled other than along its own normal.
**Witness:** T1 every square line of the Duplex and Hospital: same commands as before (red control: turn the frame 2 degrees) · T2 the Garage, every column line, wider and narrower: no end moves by other than 0 or d along n, no section changes, no touching beam and column part but those named · T3 the same with the element extents taken from page boxes must FAIL (the defect)
· T4 a slanted stated line in the real page: pulled, one Ctrl+Z, reopened, exported and read back · T5 a drawn wall on a turned line lengthens along itself (1 mm).
**Order:** worker and rule (T1 to T3, T5), then the page and the export (T4).
