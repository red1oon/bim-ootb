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

## §2 The file's own grid · §3 everything on the line · §4 the frame moves with the hand · §5 the export keeps it
To be specified, each before its code, in this file.
