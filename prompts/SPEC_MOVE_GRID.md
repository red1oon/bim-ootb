# ⚠ DO NOT REMOVE — SPEC: MOVE GRID on the building's own structure and its own grid. Read the log after every run; an exit code is not evidence.
Parent: BIMCompiler `prompts/MODELLER_MASTER.md` ▶▶ RESUME HERE (owner's decisions Q2 to Q8 and "structure in the file is EDITED", 2026-12-26; STRUCTURE HELD, MEASURED). Older scope notes: BIMCompiler `prompts/GRID_SMART_ELEMENT_SCOPE.md`.
**The principle:** a grid line carries everything that stands on it, and the program says what no longer fits. One pull request per part, each with its witness, red on main.

## §1 The file's structure is held (W-STRUCTURE-HELD)
**Issue:** the Modeller holds `discipline='ARC'` only; a steel frame of 4,020 elements gives it 153, and in their place it draws its own simple columns and beams. A grid line moves the walls and leaves the frame.
- `arc_editable.js`: after the ARC group, a second seed group `strseed-<building>`: every STR row the ARC seed leaves out, by the same resolve and refuse rules (its own mesh, or refused and counted). After it, never mixed in: every ARC feature id stays what it was.
- The walker's skeleton (`strwalk-`) is not laid when the structure is held. The walker still READS the columns (derived grid, span gate).
- A kept log: no edit in it → seeded again, whole. An edit in it → left as saved, and said on screen.
- **Limit:** 10,000 elements in the scene (one draw call each). Hospital (14,400: a frame 75 → 108 ms) stays as it is until its members are drawn together; the log says `reason=too-many-to-draw`.
- Export › Viewer database: what the scene holds leaves from the scene, the rest is carried as before; nothing twice.
**Witness (node):** S1 every STR row held, or named as refused · S2 ARC ids and rows identical to a seed without it · S3 each stands where the file puts it (its box against the file's own) · S4 a beam moved, undone, saved, reopened · S5 kept logs: untouched → whole, edited → as saved · S6 over the limit: as before · S7 the rest carried by the export and what is held never overlap, and together are the file. In the page: Garage opens with its own frame and no skeleton.
**RESULT 2026-12-26: BUILT.** `witness_structure_held.js` `pass=12 fail=0 verdict=PASS` (Garage 756 of 756, Duplex 19 of 19, worst corner 0.008 mm off the file's own; Hospital over the limit, as before), `witness_structure_held_page.js` 5 / 0. A number pinned with the stand-ins in the scene changed: W-EDIT-SHAPES N1, 25 box pairs → 23 with the real frame.
**Two follow-ups:** Hospital (above) · a file whose structure is over the limit gets no message on screen, only the log line.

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
### §3b Frames turned against the page (OPEN)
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
