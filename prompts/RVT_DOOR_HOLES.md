# ⚠ DO NOT REMOVE — RVT DOOR HOLES (§RVT-DOOR-HOLES): one reader patch, `rvt-rs-0004-door-hole-symbol-outline.patch`
Scope: a door's hole in its wall, as the .rvt reader writes it. Nothing else. Read the log after every run: an exit code is not evidence.
Counts and millimetres only in this file; ids, names and paths of the private models stay outside the repo.

## SPEC (2026-12-22, written before the patch file, the build and the runs)
**What goes wrong:** the reader reads the outline a door's symbol cuts, then throws it away when the door's record box reaches more than 0.5 ft (152 mm) past it, and cuts the wall as wide as
the box (`rvt-rs src/ifc/mod.rs` `filler_type_cut` `:2315`, the limit `WINDOW_TRIM_MAX_FEET` `:2305`, the test `:2347`, at the pin `ac16c88a`). The box holds the leaf drawn open.
**The change:** where the opening IS the symbol's own outline, the 0.5 ft limit does not apply; the outline must still lie in the box. An opening read from the type's sizes keeps the limit.
One consequence is handled with it: a hole that now ends within 0.01 ft (3 mm, the reader's own least opening size) of the wall's end runs past that end, so that a wall that is all door
does not keep a strip thinner than that.

**Issue the witness proves or disproves** (W-RVT-DOOR-HOLES, `viewer/tests/witness_rvt_door_holes.py`): "with this one patch the reader's door holes get nearer to Revit's own, and
nothing else in any file changes or gets worse". OLD = main's reader (pin + 0002, 0003); NEW = the same + 0004 alone. Six files: two public samples, a school, a plumbing, a
structure and an architecture model.
- **DH0 RED** (`§W_RVT_DOOR_HOLES_DH0_RED`): a file against itself 0 changed, one coordinate altered ≥ 1; a body against itself 0 mm, shifted 10 mm reads 10 mm ± 0.5.
- **DH1** both readers read every file; the same elements in both.
- **DHa** only the holes of doors change, and each is in a wall: any other changed body, or a changed hole filled by something else, = FAIL. Walls that host them: counted.
- **DHb** each changed hole against Revit's hole for the same door (largest edge difference, one model frame): nearer = PASS, one that is not = FAIL. No Revit IFC = counted, PARTIAL.
- **DHc** each wall that hosts a changed hole, its finished body (holes cut) against Revit's: the largest distance of any corner, or of 400 fixed points, of either body from the
  other's surface; more than 1 mm larger than before = FAIL. A wall with no body before or after is judged by volume. No exception list. School: the world box of the
  Autodesk-written .nwc, same rule.
- **DHd** the patch's unit test passes; with the 0.5 ft limit put back it fails (two logs given to the witness).
- **DHe** a file in which no hole is filled by a door is byte-identical but for the write stamps.
- **Verdict:** FAIL on any claim; INCONCLUSIVE when no changed hole was judged against Revit or DHd's logs are missing; else PASS, PARTIAL parts named.
- **Kept green:** W-RVT-FLIP-DOORS, W-RVT-BLOCKS (no browser legs), W-RVT-PIN-MOVE.

## RESULT 2026-12-22 (one run on the six files, patch 0004 alone; log read)
```
§W_RVT_DOOR_HOLES verdict=PASS (partial; school 46 changed holes without a Revit IFC; arch 1 changed holes without a Revit twin; arch 1 walls without a twin) files=6 changed_door_holes=88 in_walls=40 judged_against_revit=41 without_oracle=46
```
| claim | measured | verdict |
|---|---|---|
| DH0 RED | itself 0 changed, one coordinate altered 1; 0.0000 mm; 10 mm reads 10.000 mm | PASS |
| DH1 | six files read by both, the same elements | PASS |
| DHa only door holes change | architecture 42 (in 32 walls), school 46 (in 8); every one filled by a door, in a wall; nothing else in 20,394 bodies | PASS |
| DHb nearer to Revit's hole | architecture 41 of 41 judged; worst edge, median **816.5 → 0.85 mm**, max 6.05; 30 within 1.1 mm. The other 11, up to 6 mm, end at a wall's end and run 3 mm past it by design | PASS |
| DHc no wall further from Revit | architecture 32 judged: 27 nearer, 5 the same, **0 further**; over 50 mm off or without a body 30 → 10. School (.nwc boxes): 9 of 9 the same | PASS |
| DHd unit test | 346 of 346 pass; with the 0.5 ft limit put back the test fails | PASS |
| DHe no doors, no change | second sample, plumbing, structure: identical but for the write stamps | PASS |

- **One hole more in the architecture file, and one in the school:** a door's hole in a second wall beside its own. The old box was too wide for the reader's own rule for such holes. In the architecture
  file Revit's IFC has the same hole, within 1 mm. The school's cannot be checked against Revit's holes (no IFC).
- The 10 walls still off have other causes (their ends and recesses): not this patch.
- **W-RVT-FLIP-DOORS F4_arch, edited here:** it wanted the same number of products from the old pin and from today's reader, openings included, so that one right hole turned it red (`products patched=2035
  pinned=2034 → FAIL`). It now compares products without openings (1,980 = 1,980) and prints the openings apart (55, 54; fewer than the pin's = FAIL).
- **W-RVT-PIN-MOVE, corrected here:** its PM3 judged a changed hole against the first opening under the door's id. Revit writes one more opening under that id, 10 ft deep, in each wall beside the door's
  own, so 2 of 42 holes were called WORSE against the wrong one (6.9 and 6.2 m³ against a hole of 0.4); and in the school it compared a hole with the box of the door itself (46 more). It now takes
  the opening the door FILLS, and counts a hole as unjudged where only an .nwc is given. The first log is kept beside the second.

**Kept witnesses on this build, logs read** (F2b = the browser leg, not run):
```
§W_RVT_FLIP_DOORS verdict=PASS (partial; INCONCLUSIVE: F2b) judged=F1,F3,F4_arch,F2a          (before the edit above: FAIL F4_arch)
§W_RVT_BLOCKS verdict=PASS (partial; INCONCLUSIVE: F2b) judged=F1a,F3_arch,F4_arch,F1b,F3_school,F4_school,F4_struct,F4_plumb,F4_sample0,F4_sample1,F5,F2a
§W_RVT_PIN_MOVE verdict=PASS (partial; PM3 47 changed bodies unjudged) files=6 changed_bodies=88          (before the correction above: FAIL PM3; now 41 of 41 judged holes BETTER)
§W_RVT_PIN_MOVE_PM5 vendored_wasm=7991b7349bfb products tab=1171 native=1171 bodies_differing=0 whole_text_equal_but_for_stamps=True → PASS
§CI_LOCAL steps=28 ran=24 passed=24 failed=0 skipped=4 verdict=PASS
```
The wasm is rebuilt with the patch and its hash recorded; `sw.js` needs no hand bump (its version is derived from the files, #4243).
**Not done:** the page itself (no browser run); a file opened before keeps the IFC the old reader made until its store is cleared (§RVT-PIN-AC16C88, its own item).
