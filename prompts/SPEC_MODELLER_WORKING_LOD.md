# ⚠ DO NOT REMOVE — SPEC_MODELLER_WORKING_LOD: fast working view in the Modeller (boxes far away, LOD400 where you work)

```
SCOPE: the Modeller's canvas while NAVIGATING and EDITING (orbit, drag, gizmo) — not the edit path (SPEC_INCREMENTAL_FOLD.md
owns that), not memory (BIMCompiler prompts/BROWSER_SCALE_GROWTH.md §MODELLER-MEM owns that). SPEC ONLY, PARKED: owner
2026-12-12, "Spec it, can implement later, as the critical path is the 'TOP' challenge". Read the log after every run.
```

## §0 The rule this view obeys (owner, 2026-12-12)
*"When fully rendered it needs to be LOD400. When working we can be bbxes … but in this case, that won't do as user won't make out
easily its shape."* So: far / occluded / not-being-worked-on elements MAY show as boxes while the camera or a gizmo moves; the element(s)
being edited and the user's surroundings stay LOD400; every finished render, bake, export or still is full LOD400. A fold that draws a
box in place of a MISSING real mesh stays banned (`§LOD400-REFUSE`); this is a view state over real meshes, never a substitute for one.

## §1 Measured facts (2026-12-11/12; logs `~/.cache/author_feas/`)
- The edit path is no longer draw-bound: one Terminal edit = fold 20 ms; the rest is listeners + op-list re-read (MODELLER_MASTER
  START HERE 2026-12-12). This spec does NOT speed an edit.
- The Modeller draws one THREE.Mesh + one material per element: Terminal 35,552 meshes, 35,552 materials (`§IF-MAT`). It loads neither
  `viewer/streaming.js` nor `viewer/scene.js`; it has no DLOD, no room occlusion, no batching.
- **Not measured:** the Modeller's frame time while orbiting/dragging. Everything below is gated on that number (§3 step 0).
- The Viewer already has the mechanism: `viewer/dlod.js` (frustum culling of instances, engages at ≥ 5,000 elements, `MIN_ELEMENTS`),
  `viewer/dlod_nav.js` (distance demote/promote with hysteresis `PROMOTE_DIST 38 m / DEMOTE_DIST 60 m`, a budget boost, and §ROOM_OCCL:
  elements outside the camera's current room demote; the camera's own room stays solid). Witnesses W-DLOD-NAV-*, W-ROOM-OCCL-*,
  W-DLOD-CULL-SOUNDNESS. CLAUDE.md §PERF BUDGET: occlusion helps draws only, it does not move the memory threshold.

## §2 What to build (later)
1. **Working-LOD state per element** (a view state, like x-ray/hidden: registered in the `Bonsai.decor` registry so a re-fold re-applies
   it, `modeller.html` §B1-ROW1): FULL (the real mesh) or PROXY (its world AABB box, edges visible so the user still reads position).
2. **Who stays FULL, always:** the selection, the element(s) under a gizmo/drag and their linked fillings (`Bonsai.relations`), the
   camera's current room (room source: the Modeller's own rooms when present; else distance only), everything within PROMOTE distance.
3. **Who may be PROXY:** beyond DEMOTE distance, or outside the current room (room occlusion), only while the camera or a gizmo is
   moving, or always above a size threshold the measurement sets. Hysteresis as in `dlod_nav.js`; reuse its thresholds as the start.
4. **Full render:** an idle timer (camera still for N ms), any still/bake/export/screenshot, and toggling the mode off promote
   everything back to FULL first and log `§WLOD-FULL n=…`.
5. **Port, don't fork:** extract the demote/promote decision (distance, room, hysteresis, boost) from `dlod_nav.js` into a function
   both pages call (AD-LAYER spirit: one implementation per responsibility); the Modeller's mesh-per-element scene is its own adapter.
6. **A "Lines" view style** (wireframe / hidden-line, Revit's Wireframe/Hidden Line, ArchiCAD/SketchUp equivalents) as a separate user
   toggle for clarity; edges from the real mesh (feature-angle edges), cost logged as verts added (§PERF BUDGET).
7. **Batching** (many elements in one draw: BatchedMesh, the Viewer's path) is the bigger draw win but changes the scene structure and
   memory: it is §MODELLER-MEM's (perf lane) decision; this spec only must not block it (the working-LOD state is per fid, not per mesh).

## §3 Order and witnesses
0. **Measure first — W-WLOD-FPS** (issue: "is the Modeller draw-bound while working?"): headless + ONE real-GPU frame-time log, orbit
   path and a gizmo drag on Duplex / SampleCastle / Terminal; `§WLOD-FPS building= mode=orbit|drag frames= p50ms= p95ms= drawCalls=`.
   If Terminal p95 ≤ 33 ms (30 fps) with today's code, stop here and record "not needed"; the witness must print INCONCLUSIVE when
   the scene was not drawn (cf. W-FOLD-GPU G1: Terminal's group read 3 GPU geometries in the open view).
1. W-WLOD-SAFE: during a drag on Terminal, the dragged element + its fillings + the current room are FULL (per-fid state read), ≥ 1
   far element is PROXY; on release + idle every element is FULL again; a still/bake taken mid-motion is all FULL. RED control: a build
   that demotes the selection must FAIL.
2. W-WLOD-FPS again: p95 before/after on the same path; claim only what it measures.
3. W-WLOD-PARITY: the Viewer's `dlod_nav` decisions on a shared fixture equal the extracted function's (no behaviour change there:
   W-DLOD-NAV-EQUIV, W-ROOM-OCCL-EQUIV stay green).
