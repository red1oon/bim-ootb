# ⚠ DO NOT REMOVE — RVT EXTRUDED PARITY
Scope: why the extruded bodies (slabs, standard walls) the .rvt reader writes sit off the bodies in Revit's own IFC export of the same model.
Curved (Hermite) shapes are another lane: not here. Counts and millimetres only in this file; ids, names and paths are in
`~/.cache/rvt_bridge/runs/extruded/NOTE.txt`. Read the log after every run: an exit code is not evidence.

**STATE 2026-12-22, end of round 2 (architecture, debug reader, fixes 1 + 3 + 4 measured by a reader run): slabs off 5 → 1 of 102, standard walls 78 + 2 without a body → 2 of 298,
other walls 30 → 1 of 33. The 4 left are named under R2-D; none is a prism or placement fault. Product code unchanged, nothing pushed.**

**⚠ METHOD WARNING (measured 2026-12-22): the structure .rvt and Revit's structure IFC are DIFFERENT SAVES.** 56 of 131 slabs and walls carry another type name (architecture: 0 of
431), and footings read from Revit's own mesh stand 1.1 m off. A gap on that pair is not a reader fault by itself. Judge parity on the architecture pair; on the structure
file compare a body only with the .rvt's own saved mesh.

Fixed for every step below:
- Reader output judged = kept output of the current pin (`runs/pinmove_ac16c88/arch/new.ifc`). The reader is NOT run on the architecture file.
- Reference = Revit's own IFC of the same model. Join = Revit ElementId (the IFC Tag); all products of one id are one body.
- Frame = the ONE model frame (`runs/trimtol/frame.json`). No per-element alignment.
- Measure = 400 area-weighted points on each mesh, exact distance to the other mesh's nearest triangle, both ways, uncapped; the element's figure is the largest.
- "Off" = largest gap over 50 mm.

## E0 — SPEC: the starting count on the current pin
**Issue it proves or disproves:** "46 of 71 slabs and 30 of 35 standard walls are metres off" was measured on the old pin, through web-ifc, keeping only the
first product of an id. Is it still true on the current pin, with one mesher (IfcOpenShell) for both sides and all products of an id?
- **E0a RED control** (`§EXTRUDED_RED`): a body against itself = 0 (< 0.001 mm); shifted 10 mm across its largest face = 10 mm ± 0.5. Else the run is FAIL.
- **E0b count** (`§EXTRUDED_COUNT`): per Revit class (slab, standard wall, wall), judged / off / over 1 m. Nothing judged = INCONCLUSIVE.
- **E0c groups** (`§EXTRUDED_GROUP`): the off elements by our body source and class. Largest group is worked first.
- Verdict E0 = PASS when RED holds and judged > 0 (it is a measurement: PASS says the count can be trusted, not that parity holds). Parity verdict = PASS only at 0 off.

## E1 — SPEC: what the off walls share
**Issue it proves or disproves:** "the off walls are extrusions placed or sized wrong". If so, their two extents differ in length, thickness or height; if the
extents agree, the gap is material inside the outline (an opening or a cut one side lacks).
- `§EXTRUDED_WALL` per off wall: extents of both bodies along our wall's own length, thickness and height axes (our extrusion's axes, one frame), end differences in mm.
- `§EXTRUDED_WALLGROUP`: counts by cause word: `opening` (extents within 50 mm on all six sides, volume differs), `length`, `top`, `base`, `thick`, split by body source.
- INCONCLUSIVE when no off wall is judged.

## SG2 — SPEC: the door holes
**Issue it proves or disproves:** "a door's hole in our walls is the door's record box (open leaf included) because the reader throws away the outline it read from the
door's symbol when the box reaches more than 0.5 ft past it" (`rvt-rs src/ifc/mod.rs` `filler_type_cut`, `WINDOW_TRIM_MAX_FEET`).
- `§SG2_RULE` per filled hole: was the symbol's outline read (our IFC writes `Qto_OpeningElementBaseQuantities` only then), how far does the hole reach past Revit's on
  each side. The claim needs: every hole with a side over 152.4 mm is wrong, every hole without one is right. One exception = FAIL.
- `§SG2_AFTER` (no reader run is allowed on the architecture file): the kept IFC with each refused hole redrawn at the outline's own width, placed by OUR door's own frame
  mesh (never by Revit's hole), measured by the E0 judge. RED: holes moved 100 mm sideways must raise the count again.

## SG3 — SPEC: the ends 500 mm short, the holes nothing fills, the joined ends
**Issue it proves or disproves:** "the walls still off after SG2 share a few causes". Three candidates, each judged alone on the SG2 copy:
- `§SG3_PLANE`: walls whose one end is 500 mm ± 2 short: do all those ends lie on one plane of the building, and does anything in OUR file stand on the plane Revit's ends
  reach? One plane in ours and one in Revit's, with walls of unrelated types on it = something moved between the two saves, not a reader fault. Scattered ends = a reader fault.
- `§SG3_HOLES`: cut Revit's own unfilled holes into our walls: how many walls come within 50 mm. That number is the group's size (a measurement of the cause, not a fix).
- `§SG3_ENDS`: ends off by one joined wall's thickness or half of it: counted by which of the two it equals.

### SG3, corrected by the data before it was built
The first SG3 guess ("something moved between the two saves") was tested against the .rvt itself and is FALSE: see the result. The spec that replaces it:

**Issue it proves or disproves:** "for the walls still off, the reader has ALREADY read Revit's own finished mesh of the wall (it takes the wall's `NetVolume` from it)
and still draws its own prism" (`rvt-rs src/ifc/saved_meshes.rs`, `attach_impl`: walls feed quantities only; beams and columns whose body disagrees switch to the mesh).
- `§SG3_VOLUME` per wall, no reader run: our IFC's `NetVolume` against Revit's body volume and against our drawn body's volume (0.5 %).
  Claim holds when, on the off walls that have a `NetVolume`, it equals Revit's; RED = on the walls within 50 mm it equals BOTH.
- `§SG3_FIX` (debug copy; reader run on the structure file only): a wall whose saved mesh decoded whole, with nothing hosted in it, and whose drawn prism differs from the
  mesh (volume over 0.1 %, or a prism corner over 5 mm from every mesh vertex) is drawn from the mesh. Before / after against Revit's structure IFC, by the E0 judge.
  PASS = fewer walls off, none newly off, no other element's body changed. A wall that hosts an opening is left alone (the hole would be cut twice) and counted.

# RESULTS 2026-12-22 (reader pin `ac16c88a` + our patches 0002, 0003; file:line are in that tree)

**State of parity: FAIL.** Three smoking guns proven. Two few-line fixes stand in the debug reader (`fix_1.patch`, `fix_2.patch`), neither measured on the
architecture file by a reader run. No product code changed, nothing pushed.

## E0 — RESULT: the starting count (log `e0.log`)
| claim | measured | verdict |
|---|---|---|
| E0a RED | itself 0.000 mm; shifted 10 mm reads 10.000 mm | PASS |
| E0b slabs | 102 judged, **5 off**, 0 over 1 m, median 5.9 mm | parity FAIL |
| E0b standard walls | 298: 296 judged, **78 off**, 17 over 1 m, median 0.8 mm; **2 have no body left** (their hole eats the wall) | parity FAIL |
| E0b other walls (Revit `IfcWall`) | 33 judged, **30 off**, 6 over 1 m | parity FAIL |

"30 of 35 standard walls" counted only bodies of more than 12 triangles; over all standard walls the old file said 77 of 296.

## SG1 — the slabs were the old measure's fault, not the reader's (log `sg1.log`)
Revit writes 41 of these slab ids as several products; the old comparison kept one product per id and measured our whole slab against one part of Revit's.
| claim | measured | verdict |
|---|---|---|
| old off slabs that are within 50 mm once all parts of the id are compared | 39 of 44 | PASS |
| those 39 are all multi-part in Revit | 39 of 39 | PASS |
| RED: compare only one part again | 41 of 41 multi-part slabs read off, median 27 mm from the old figures | PASS |

Nothing to fix in the reader. **The slab line of the route comparison (46 of 71) is withdrawn.** Walls are not touched by this (0 of 77 standard walls changed).

## SG2 — a door's hole is cut as wide as its open leaf (logs `sg2_sim.log`, `sim2.log`, `judge_sim2red.log`, `test1_green.log`, `test1_red.log`, `test_ifc_all.log`)
The reader reads the outline the door's symbol cuts, then refuses it when the door's record box reaches more than 0.5 ft (152 mm) past it, and cuts the box
instead (`src/ifc/mod.rs:2305` the limit, `:2347` the test, in `filler_type_cut`). The box holds the leaf drawn open, 500-1,040 mm past the opening.
| claim | measured | verdict |
|---|---|---|
| holes in walls filled by a door; outline read; refused by the limit | 52; 48; **42** | measured |
| refused = wrong against Revit, not refused = right | 48 of 48 holes that have a Revit twin (41 wrong, 7 right) | PASS |
| outline width at our own door mesh's middle = Revit's hole | edges within 1.1 mm on 41 of 41 | PASS |
| holes redrawn that way in a copy of the kept IFC (a simulation, no reader run) | standard walls **78 off + 2 without a body → 63**; other walls **30 → 27** | PASS |
| RED: the same holes 100 mm sideways | 81 and 30 off | PASS |

Of the 90 walls then off, 2 are 1-2 mm slivers of walls that are all door, made by the redraw's 1 mm; **88 are real**.
**Fix 1 (`fix_1.patch`):** where the opening IS the symbol's own outline, the 0.5 ft limit does not apply (it still must lie in the box).
Unit test with a real door's sizes (0.90 m opening, 1.65 m box): passes with the fix, fails with the limit put back; the reader's 123 `ifc` unit tests pass with both fixes.
Not measured: the fixed reader on any file with such doors. The structure and plumbing files have no doors. The fix also needs the reader to have placed the outline
(the instance's transform), which the kept output does not show for these 42 doors.

## SG3 — the reader has Revit's finished wall and draws its own prism (logs `sg3_vol_arch.log`, `sg3_plane.log`, `sg3_eligible.log`, `s0.log`, `s1.log`, `sg3_fix.log`)
Every wall's saved mesh is decoded for its quantities (`src/ifc/saved_meshes.rs:595`, `:823`), then dropped unless the wall is a bare box (`:911`). Beams and columns whose
body disagrees with their mesh already switch to it (`:826` onward); walls do not. So wrong ends, missing recesses and missing cuts stay.
| claim | measured on the architecture model, after SG2 | verdict |
|---|---|---|
| the .rvt's own mesh volume = Revit's body volume on the off walls | **73 of 73** that have one (71 real walls + the 2 slivers); 17 have none | PASS |
| same on walls within 50 mm, and = ours | 238 and 232 of 240 | PASS |
| the 12 walls whose end is 500 mm short | mesh = Revit 12 of 12, mesh = ours 0 of 12 | reader fault |

My first explanation of those 12 (all on two planes, so "the model was edited between the .rvt and the IFC") is **withdrawn**: the .rvt's own mesh has Revit's length.

**Fix 2 (`fix_2.patch`):** a wall with a whole mesh, no opening of ours in it, and a prism that differs from the mesh is drawn from the mesh.
Of the 88 walls, 63 have a matching mesh volume and no opening (what the fix should reach; **not run on the architecture file**), 8 have it but hold an opening
(the hole would be cut twice), 17 have no mesh volume.

### Fix 2 on the structure file (the one run, 17 s, 1.8 GB)
**The structure .rvt and Revit's structure IFC are NOT the same save**, so that IFC is a weak reference: 56 of 131 slabs and walls have another type name
(architecture: 0 of 431), and footings read from Revit's own mesh stand 1.1 m off. So the first two rows count most.
| claim | before | after | verdict |
|---|---|---|---|
| walls whose body volume is not their own saved mesh's (of 55 with a volume) | 32 | **0** | PASS |
| other bodies changed (4,037 compared) | | 42 changed, all walls | PASS |
| standard walls off Revit's IFC (60 judged) | 52 | 38 | better |
| other walls off Revit's IFC (18 judged) | 17 | 16 | better |
| none newly off | | **1 newly off** (100 mm: the mesh has a recess Revit's IFC lacks) | **FAIL** |

41 of the changed walls are judged: 28 closer, 5 further, 16 now within 50 mm. The 5 further and the 1 newly off fit "another save"; that is not proven per wall.
**Fix 2 is therefore not cleared** until it is run on the architecture file, where both sides agree.

## Left, as counts (architecture)
- 17 walls with no mesh volume in our output: cause not found (fix 2 may reach the 15 without an opening; not measured).
- 8 walls with a door hole plus another difference: cause known (SG3), fix 2 leaves them out on purpose.
- 5 slabs, 141-300 mm: ours is larger. 1 is Revit's slab before its neighbours' cuts (0 mm when uncut, `slab_uncut.log`); 4 not explained.

## Not measured
- Either fix on the architecture file (reader runs barred there); both together on a file with doors. NEXT = one capped run of the debug reader on it, then `dump.py` + `judge.py`.
- Body cost: fix 2 replaces 12-triangle prisms with saved meshes (structure: +125,272 triangles for 42 walls, IFC 33.8 → 38.3 MB).


# ROUND 2 (2026-12-22): both fixes on the architecture file, then the walls and slabs left

## R2-A — SPEC: fixes 1 and 2 measured by a real reader run
**Issue it proves or disproves:** "fix 1 and fix 2 bring the off walls within 50 mm on the architecture file and make no wall worse".
- One capped run of the debug reader under the shared lock; the E0 judge, same ids, same points. Limits as before; "worse" = largest gap grows by more than 1 mm.
- `§R2_HOLES`: of the 42 refused door outlines, how many are now cut at the outline's width, and their edges against Revit's holes (this says whether the reader placed them).
- `§R2_WALLS`: before / after counts; walls worse; walls newly off; bodies changed in any other class. PASS = off count falls, 0 worse, 0 newly off, no other class changed
  except the doors' holes. Nothing changed = INCONCLUSIVE.

## R2-A — RESULT (one run: 131 s, 8.6 GB; logs `arch_fix/new.log`, `a1.log`, `r2_a1.log`, `r2_holes.log`)
| claim | before | after | verdict |
|---|---|---|---|
| the 42 refused door outlines are cut at the outline | 0 | **42 of 42**; edges within 1.1 mm of Revit on the 41 with a twin; no other hole changed | PASS (fix 1) |
| standard walls off (298) | 78 + 2 without a body | **10** | better |
| other walls off (33) | 30 | **8** | better |
| slabs off (102) | 5 | 5 | not addressed |
| other classes changed (2,245 bodies compared) | | none: 85 walls, 42 holes | PASS |
| no wall worse | | **3 worse, all 3 newly off** (146 mm, 96 mm, and one wall that is all door) | **FAIL** |

## R2-B — SPEC: the 3 worse walls
**Issue it proves or disproves:** "where a wall got worse, the .rvt's own mesh is right and the reference differs for a reason of its own".
- Structure pair, the 5 walls that moved away: compare the prism and the mesh with Revit in plan and top (which the moved foundations do not touch) and in base height.
- Architecture, 2 walls: read what the wall's own record names as cutting it (`§R2B_STEPS`), beside control walls whose slots Revit's IFC does have. A cutter kind the two walls
  have and the controls lack = the cause. No difference = INCONCLUSIVE.
- Architecture, the all-door wall: size of the sliver in each file.

## R2-C — SPEC: walls with an opening, and slabs, drawn from the mesh (fix 3)
**Issue it proves or disproves:** "a wall or slab with an opening of ours can be drawn from its mesh too: the opening then cuts where nothing is left, and harms nothing".
- Trigger: the drawn prism less its openings differs from the mesh (volume over 0.1 %, or a prism corner outside every opening over 5 mm from the mesh). Slabs by the same test.
- `§R2C_WALLS`: before / after as R2-A; PASS = off falls, 0 worse beyond those R2-B explains, no class but walls and slabs changed.
- `§R2C_TWICE`: the changed bodies that hold an opening, each meshed with and without its openings subtracted, in IfcOpenShell AND in web-ifc (what the Viewer uses):
  largest gap to Revit with the opening cut ≤ 50 mm in both. RED: a prism wall with its opening not subtracted must read off.
- `§R2C_REFUSED`: walls and slabs still off whose mesh was not usable, with the reader's own reason.

## R2-B — RESULT: the walls that got worse are right in our file (logs `slot_inside.log`, `who.log`, `r2_arch3.log`)
| claim | measured | verdict |
|---|---|---|
| structure, 41 changed walls: plan and top within 5 mm of Revit | prism 10, **mesh 35** | PASS |
| structure, the 5 worse (round 1 said "1 newly off + 5 further": the newly off one is one of the 5): plan and top within 5 mm | mesh 5 of 5 (prism 3) | PASS |
| 4 of those 5: only the base differs | 654-810 mm: the footings under them stand elsewhere in the other save | not a reader fault |
| the 5th: a recess round a column in the .rvt's mesh, none in Revit's IFC | the cutter named in the .rvt was not traced | INCONCLUSIVE |
| architecture, 2 walls (146 and 96 mm): the slots in our mesh are where neighbour walls butt in | 3 of 3 slots: **in Revit's IFC the wall and its neighbour both fill the same place**; 2 of 2 control walls: only the neighbour | Revit's export is the odd one |
| the all-door wall | a 1-2 mm sliver in both files; gone in the next run | not a fault |

The two architecture walls cannot be "fixed" on our side: our body is the solid the .rvt holds, without the double material (0.15 and 0.19 m³). Why Revit's exporter left the cut
out on 2 of 331 walls is not known.

## R2-C — RESULT: fix 3 (`fix_3.patch` replaces `fix_2.patch`; one run, 97 s, 8.6 GB; logs `arch3/new.log`, `r2_arch3.log`, `twice.log`)
| claim | pin | fix 1 + 2 | fix 1 + 3 | verdict |
|---|---|---|---|---|
| standard walls off (298) | 78 + 2 without a body | 10 | **3** | |
| other walls off (33) | 30 | 8 | **3** | |
| slabs off (102) | 5 | 5 | **2** | |
| worse than the pin | | 3 | **2, the two explained in R2-B** | PASS with 2 named |
| classes changed | | walls, door holes | 99 walls, 12 slabs, 42 door holes; no other of 2,245 bodies | PASS |

| second cut (15 changed bodies hold an opening of ours) | measured | verdict |
|---|---|---|
| walls within 50 mm in IfcOpenShell and in web-ifc | 14 of 14 in both, largest 1.1 mm | PASS |
| RED: the pin's prisms of those 14 with the opening not cut | 14 of 14 off | PASS |
| the 15th, a slab | 138 mm in both, also with its openings not cut: its own cause, below | not the second cut |

## R2-D — SPEC: the 8 left (3 walls whose mesh is refused, 1 slab in two pieces, and the 4 named)
**Issue it proves or disproves:** "the 3 walls keep their prism because one ring of a flat face stays open by a gap far smaller than anything visible, and the two-piece slab
because its id is on two of our elements".
- `§RING_OPEN` (debug print): for each refused wall, the gaps of the ring, in the plane's own units. Claim: one gap per wall, under the limit the reader already uses for a
  coordinated join (`COORDINATED_LIMIT` 3.75e-4 ft = 0.114 mm) and over the one it joins freely (`RING_TOUCHING` 1e-5 ft = 0.003 mm).
- Fix 4: on a PLANE with straight edges only, each longer than the limit, join gaps under `COORDINATED_LIMIT`. Curved faces untouched (another lane).
- Fix 5: a slab id on N of our pieces whose mesh falls into N separate parts: each part goes to the nearest piece. Any other number = left as is.
- `§R2D`: the E0 / R2 judge against the pin and against fix 1 + 3: off falls, none worse than fix 1 + 3; every other body that changes is listed by class, and each that Revit's
  IFC also has is judged too (a mesh that was refused now drawn must not be further from Revit than its box was).

## R2-D — RESULT (one run; logs `arch5/new.log`, `r2_arch5.log`, `ring_gaps.log`, `twice5.log`, `test_lib_all.log`, `last.log`)
**Smoking gun 4: a flat face's outline open by a tenth of a millimetre costs the whole wall.** `src/research/native_saved_mesh.rs:1925` refuses the ring, the element is marked
partial, and the wall keeps its prism.
| claim | measured | verdict |
|---|---|---|
| the 3 refused walls have ONE open gap each | 0.007, 0.041 and 0.111 mm; the reader joins freely under 0.003 mm, and under 0.114 mm only where a second face confirms it | PASS |
| upstream's switches for this (three, none of them for Hermite shapes) help | 0 of 3 walls; the refusal table is unchanged | no |
| fix 4 (flat face, straight edges, each longer than 0.114 mm): the 3 walls are drawn | 3 of 3, all within 50 mm | PASS |

**The two-piece slab:** its id is on two of our elements and the reader skips a shared id (`src/ifc/saved_meshes.rs`, "A Tag carried by several entities"). Its mesh has two parts;
fix 5 gives each piece its own. Within 50 mm.

| architecture, off by more than 50 mm | pin | fixes 1 + 2 | 1 + 3 | **1 + 3 + 4 (5 is inside `fix_3.patch`)** |
|---|---|---|---|---|
| standard walls (298) | 78 + 2 without a body | 10 | 3 | **2** |
| other walls (33) | 30 | 8 | 3 | **1** |
| slabs (102) | 5 | 5 | 2 | **1** |

Against fixes 1 + 3: 5 bodies moved, 0 worse. Against the pin: 111 now within 50 mm, 2 worse (the two of R2-B). Changed classes: 102 walls, 14 slabs, 42 door holes, no other of 2,245
bodies. web-ifc gives the same 4 off as IfcOpenShell. The reader's 345 unit tests pass. By the letter of the R2-A rule ("0 worse") the verdict stays **FAIL**, on those two walls only.

### The 4 left
| body | gap | cause | on our side? |
|---|---|---|---|
| 2 standard walls | 146, 96 mm | Revit's IFC leaves the wall uncut where neighbours butt in, so both fill one place; the .rvt's mesh is cut (R2-B) | no |
| 1 slab | 138 mm | one shaft opening of eight stands 8 m elsewhere in Revit's IFC. The .rvt's own shaft record and its slab mesh agree with each other, a control shaft agrees in both files | no: the two files disagree |
| 1 other wall (a family placed as a wall) | 84 mm | Revit's IFC has a notch 158 mm high where a ceiling meets it (0.013 m³); the .rvt's mesh and the instance's record hold no such cut | not found where the cut is stored |

### Structure file (another save, so its own mesh is the reference)
| claim | measured | verdict |
|---|---|---|
| walls and slabs drawn that differ from their own mesh volume, of those that have one | walls 0 of 55; slabs 6 of 18, all 6 within 50 mm of Revit | walls PASS, slabs not explained |
| against Revit's IFC | standard walls off 52 → 38, other walls 17 → 16, slabs 34 → 26; 6 worse: the 5 of R2-B and 1 slab whose mesh has a cut Revit's IFC lacks | INCONCLUSIVE (reference) |
| other classes | 1 beam now drawn from its mesh: 450 → 250 mm from Revit | better |
| walls and slabs whose mesh is still refused | 10 (9 open rings, 1 edge that disagrees) | not looked into |

## Before any of this goes into the product
- The patches carry debug prints (`eprintln!`, `RVT_DBG_*`) to be taken out.
- Fix 4 widens a join upstream chose not to widen; it needs their reading, or stays ours.
- Not measured: a file with doors and walls other than this one; whether door holes keep their quantities; the page itself.

# §RVT-EXTRUDED-SHIP — SPEC 2026-12-22 (written before the clean patches, the build and the runs; witness W-RVT-EXTRUDED-PARITY, `viewer/tests/witness_rvt_extruded_parity.py`)
**Why:** fixes 1, 3 and 4 stand in a debug copy with prints in it. This makes them patches our builds can carry. Local only: the owner decides the push.
**Issue the witness proves or disproves:** "with three more patches the reader writes the same model, except that walls, slabs and door holes get nearer to Autodesk's own
geometry". A wrong answer = an element that appears or vanishes, another class that changes, or a body further from Revit than before that is not on the named list.
- **What changes in the repo:** `tools/rvt-readers/patches/` gains `rvt-rs-0004` (door hole = the symbol's outline), `0005` (walls and slabs drawn from their saved mesh where the
  drawn body is not that solid), `0006` (a flat face's ring open by under 0.114 mm is closed; its own file, can be dropped alone). 0005 needs 0004: a mesh with a hole cut at
  the open leaf would lose wall. README table and the two comments that list the patches. No wasm, no sw.js, no `viewer/` shipped file.
- **Readers compared:** OLD = the pin + 0002, 0003 (today's); NEW = the pin + 0002-0006, built by `patch_rvt_rs.sh` in its own target folder.
- **Claims (`§W_RVT_EXTRUDED_PARITY_*`):**
  - EP0 RED: a file against itself 0 changed, one coordinate altered ≥ 1; a body against itself 0 mm, shifted 10 mm reads 10 ± 0.5 mm.
  - EP1 every file read by both. EP2 the same elements.
  - EP3 only `IFCWALL`, `IFCSLAB`, `IFCOPENINGELEMENT` bodies change; any other = FAIL unless on the named list.
  - EP4 each changed body with a Revit body to judge it (architecture; structure, WEAK: another save): largest gap both ways, 400 + 400 points, one frame, old and new.
    Further by more than 1 mm = FAIL unless on the named list. A door hole is judged by its edges against Revit's hole for the same door. School: the world box against the
    Autodesk-written .nwc. No oracle = counted, verdict PARTIAL.
  - EP5 properties: an element whose body did not change has the same properties and quantities; on changed ones the property names that changed are counted.
- **The named list** is a private file (id → reason code); the log prints counts. The witness re-measures each code and a code that does not hold = FAIL:
  `revit_overlap` (a point inside Revit's wall and inside Revit's neighbour wall at once, and outside our new wall), `other_save_base` (structure only: plan and top within 5 mm of
  Revit, only the base differs), `other_save_neighbour` (structure only: the
  place cut from our slab is filled by OUR neighbour and not by Revit's), `reference_opening_uncut` (Revit's IFC has openings there that our reference mesher did not subtract: at
  least 95 % of the points inside Revit's meshed body and outside ours lie in Revit's own openings of that wall), `mesh_newly_read` (another class whose saved mesh the old reader refused: must be NEARER to Revit). `other_save_unproven` (structure only) is
  never proven: it is counted in the verdict line as such.
- **Verdict:** FAIL on any claim; INCONCLUSIVE when no changed body was judged; else PASS, with the named list's counts and PARTIAL stated in the line.
- **Also re-run:** W-RVT-FLIP-DOORS and W-RVT-BLOCKS, without their browser legs. Expected RED, stated before the run: W-RVT-BLOCKS F2a, because the vendored wasm was not built
  from these patches (the push step rebuilds it).

## R2-E — SPEC: the structure file's leftovers (one pass)
**Issue:** "10 bodies whose mesh is refused, 1 slab newly off and 6 slabs unlike their own mesh volume each have a cause we can name". Refused: the ring print (`§RING_OPEN`) on the
structure file, gaps against the 0.114 mm limit, flat or curved face. Slabs: the drawn body, its openings and the mesh volume side by side. No cause = "not explained" + what was tried.

### First run (2026-12-22): `verdict=FAIL EP4_school,EP5_arch`, and what it changed in the patch and in the spec
- **A real fault in patch 0005, found by looking behind the counts:** it also redrew bodies that were already the same solid: 42 of 42 changed slabs of the public sample, 48 of 126 in
  the school. Causes: a hole written deeper than its slab was subtracted at full depth, and the corner test looked for a mesh VERTEX where a mesh SURFACE is meant. Fixed in the
  patch (both ways to the surface, hole depth capped at the body); new claim **EP6**: needless redraws ≤ 2 % of the changed walls and slabs, else FAIL.
- **EP5_arch:** one element, still refused, whose refusal TEXT names the next reason now. That text is the reader's diagnostic, not a property of the model: counted apart.
- **EP4_school:** 18 walls read further from the .nwc's boxes (2, 50 or 200 mm). The .nwc is no judge of walls to a millimetre: of 556 UNCHANGED walls only 112 agree with it within 5 mm and
  163 are over 50 mm off, while 2,411 of 2,421 pieces of furniture agree within 5 mm. So every oracle is now calibrated on unchanged bodies in the run (**EP4_CAL**), and a further wall there may be
  named `oracle_not_calibrated`: counted in the verdict as NOT PROVEN, never as proof. A door hole has no twin in the .nwc: counted as such.
- **Second run:** `verdict=FAIL EP6_sample_2024,EP6_school,EP4_school,EP6_struct`: the needless redraws were still there. Named by what the bodies carry, three more trigger faults, all fixed in
  the patch with unit tests: a slab whose OUTLINE already leaves a shaft out was cut by it again; two windows set in one hole counted twice; a wall's edited profile (its hole and
  the corners it takes away) not counted. EP6's own measure was too coarse as well (400 sample points missed 50 mm notches): it now uses every corner of both bodies.
- **Expected RED, stated before running the two kept witnesses on the new reader:** W-RVT-BLOCKS compares with the pin with NO patch and reads every changed body as one that ITS
  patches (0002, 0003) drew. So F2a (wasm not rebuilt), F4_sample0 (body sources change by design) and F1b (walls judged by the .nwc within 5 cm) can fail on this change's walls.

### RESULT 2026-12-22 (third run, final patches; log read; private: `runs/extruded/w_extruded.out`)
```
§W_RVT_EXTRUDED_PARITY verdict=PASS (partial; sample_2024 8 changed bodies without an oracle; school 46 changed bodies without a twin; struct 1 …; arch 1 …) files=6 changed_bodies=363 judged_bodies=307 no_oracle=56
  named_exceptions=[arch:revit_overlap=2 school:oracle_not_calibrated_NOT_PROVEN=18 struct:mesh_newly_read=1 struct:other_save_base=4 struct:other_save_neighbour=1 struct:reference_opening_uncut=1]
```
| file | bodies | changed | walls / slabs / door holes / other | nearer / same / further (judged) | needless | oracle: unchanged walls within 5 mm |
|---|---|---|---|---|---|---|
| sample_2024 | 1,171 | 8 | 8 / 0 / 0 / 0 | no Autodesk geometry | 0 | none |
| sample_ifc5 | 29 | 0 | | | | |
| school | 9,919 | 137 | 78 / 13 / 46 / 0 | 22 / 51 / 18 (the 46 holes have no twin) | 1 | .nwc boxes: 30 of 145, so NOT a judge of millimetres |
| plumbing | 2,993 | 0 | | | | |
| structure | 4,037 | 60 | 44 / 15 / 0 / 1 beam | 40 / 13 / 6 | 1 | another save: 8 of 35 |
| architecture | 2,245 | 158 | 102 / 14 / 42 / 0 | **153 / 2 / 2** | 1 | **147 of 147** |

- **Architecture, off by more than 50 mm: slabs 1 of 102, standard walls 2 of 298, other walls 1 of 33**: the same 4 as in R2-D, now with the clean patches (`ship.log`).
- **Named list, each code re-measured by the witness:** architecture 2 walls (Revit's IFC fills one place twice). Structure 7, all hold: 4 walls differ only in the base (another save); 1 slab
  is cut where OUR neighbour slab stands and Revit's, moved in the other save, does not; 1 wall whose recess Revit's IFC does have, as two openings our reference mesher (IfcOpenShell) did
  not subtract, so round 2's INCONCLUSIVE is closed; 1 beam nearer to Revit (450 → 250 mm). **School 18 walls: NOT PROVEN** (2, 50 or 200 mm further from the .nwc's box).
- Properties: no element whose body stayed changed one. Same seconds and memory (architecture 80.6 → 81.2 s, 8.4 GB); IFC 82.4 → 82.8 MB.
- Unit tests of the patched reader: 350 pass, 6 of them ours.

### R2-E — RESULT: the structure file's leftovers
| group | cause | file:line (at the pin) | verdict |
|---|---|---|---|
| 9 of the 10 refused bodies | rings of CYLINDER faces open by 0.006-0.115 mm: fix 4's cause on a curved face | `native_saved_mesh.rs:1925` | explained; curved faces are another lane, not touched |
| the 10th | one edge shared by a flat and a curved face: the two sides' points disagree | `native_saved_mesh.rs:1197` | explained as far as the reader's own message; size of the gap not measured |
| the newly off slab | see the named list: our neighbour fills the cut | | explained |
| the 6 slabs unlike their "mesh volume" | the BODY is right (0-1 mm from Revit's); the `NetVolume` beside it was the outline's. 2 were drawn from their outline: fixed in patch 0005. 4 were boxes drawn from their mesh by the old reader too: the pass that restates volumes has no slab case | `saved_meshes.rs:1590` | 2 fixed, 4 as before this change |

### PAUSED 2026-12-22 (the coordinator's order: fix 1 first, on its own branch `fix/rvt-door-holes`)
State of this branch: patches 0004-0006, witness and results committed locally, not pushed. **Open:** `§W_RVT_FLIP_DOORS verdict=FAIL F4_arch judged=F1,F3,F4_arch,F2a` with all three patches: 2,035 products against
2,034 (one more is written); F1 passes (76 of 80 doors). Not yet explained here.
W-RVT-BLOCKS on the three-patch reader, log read: `§W_RVT_BLOCKS verdict=FAIL F1b,F4_sample0,F2a`, exactly the three that were stated as expected before the run; F1a = 116 of 116 newly drawn bodies within 5 cm of
Revit's own IFC.
