<!-- Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com> · SPDX-License-Identifier: MIT -->
# ⚠ DO NOT REMOVE — SPEC_STAIRS: a stair drawn in the Modeller

```
SCOPE: the Stair tool of the Modeller (bim-ootb modeller/*): one straight flight between two storeys, row GEOM_STAIR.
Read the log after every run (Log Mandate). Index: bim-compiler prompts/MODELLER_MASTER.md, NEXT 3.
Owner 2026-12-27, one detail at a time, then: "decide for me, as your logic is all intuitive" (details 7 on are decided here).
```

## §0 Measured before anything was written (2026-12-27, the six building files on this disk)
| fact | source |
|---|---|
| Duplex: 2 stairs, each ONE straight flight, 0.914 m wide, 3.772 m long, rising 3.05 m; rows IfcStair + IfcStairFlight; type name "Residential - 200mm Max Riser 250mm Tread" | `Duplex_extracted.db` elements_meta, element_transforms |
| Clinic "Monolithic Concrete Stair" (the one solid concrete flight in the files): side cut = steps over a straight sloped underside; riser 0.167, tread 0.280, **0.150 m between the inner corners of the steps and the underside** | `section_geom.js sectionOf` on its mesh, cut across its width |
| The other flights (Duplex, Clinic "Concrete Pan", HHS "Massiv") are assembled of separate parts: a side cut is in parts or does not close, so they give no under-step thickness | the same cut: `section-in-parts`, `section-not-closed` |
| `element_defaults.json` already holds `stair.riser` 0.175, `stair.going` 0.25, `stair.width` 1.0 (kind: guess) | used by the drawing import (`dxf2stairs.js`) |
| Counts: IfcStairFlight Duplex 2, Clinic 7, HHS 8, Terminal 32, LTU 32, Hospital 1 | elements_meta |

## §1 Decisions
| # | decision | by |
|---|---|---|
| 1 | The first stair is ONE straight flight between two storeys. Landings, turns (L, U) and rails come later | owner "Yes" |
| 2 | The TYPE states the highest riser and the tread depth. Count = the fewest risers that keep each at or under the limit; riser = rise ÷ count, so the top lands exactly on the floor. No type: the defaults table values, YELLOW. Nobody types a step count | owner "Agree" |
| 3 | The program cuts the hole in the slab above, the size of the flight in plan, in the same action (one undo). The hole belongs to the stair. Where it cannot cut, the stair is placed and the report says so by name | owner "Agree" |
| 4 | One solid piece: steps on top, a flat sloped underside. Exported as one IfcStair holding one IfcStairFlight. Under-step thickness from the type, else a YELLOW default taken from §0 (0.15 m, one sample) | owner "Yes" |
| 5 | Two clicks: foot, then direction. The length is computed (treads × tread depth). Width from the type or the default. It rises from the active level to the next level above; with no level above the tool refuses in words | owner "Yes" |
| 6 | A stair that does not fit is PLACED AND FLAGGED, never refused, never adjusted: through a wall; foot or run off its floor; top arriving where the upper level has no floor | owner "Yes" |
| 7 | The top is bound to the level above, as a column's is: a level height edit changes the rise, and the steps are counted again by rule 2 | decided here |
| 8 | A flight has `count` risers and `count − 1` treads: the last riser steps onto the upper floor, so the solid's top is one riser below it and its length is `(count − 1) × tread` | decided here (Duplex: 16 risers, 15 treads of 250 = 3.75 m against the file's 3.772) |
| 9 | The foot click is the middle of the first riser; the flight lies half its width to each side of the line | decided here |
| 10 | Edited after: `w=` width, `z=` base. Riser limit, tread and under-step thickness change through the type. The rise is not typed (it follows the levels) | decided here |
| 11 | A type is typed in the tool's own field: `0.2x0.25` (highest riser x tread), `0.2x0.25x0.9` (+ width); it is written as an IfcStairType with the first stair drawn with it. Stair types read from an opened file: later (assembled stairs give no clean measure, §0) | decided here |

## §2 The row and its meaning — `modeller/stair_geom.js`, the ONE owner
`GEOM_STAIR { at:[x,y], dir:[ux,uy], height, base:{z}, max_riser, going, width, waist, defaults:[names taken from the table], level, top:{level, offset}, ifc_class:'IfcStair', predefined_type:'STRAIGHT_RUN_STAIR' }`
- `count(rise, max_riser)` = `ceil(rise / max_riser − 1e-9)`, at least 2. `riser = rise / count`. `run = (count − 1) × going`.
- Side outline (s along `dir`, z up from the base): `(0,0)`, up and along each step to `(run, (count−1)·riser)`, down to the underside, back to the floor. The underside is the line through the steps' inner corners lowered by `waist` square to the slope: `z = (riser/going)·s − waist·√(1 + (riser/going)²)`; it meets the floor at `s0 = waist·√(going² + riser²) / riser`.
- The solid = that outline swept across `width`. Volume = outline area × width.
- Footprint in plan = the rectangle `run × width`.
- Refusals (nothing written): `no-rise` (no level above, or rise ≤ 0), `no-direction` (the two clicks on one point), `value-out-of-range` (a limit, tread, width or thickness ≤ 0; or the underside would not reach the floor inside the run: `s0 ≥ run`).

## §3 Built / not built (rewrite at each close)
| part | state |
|---|---|
| `stair_geom.js`; the row folded, undone, saved; history, outliner, labels; `w=` and `z=`; level edit recounts | see §4 |
| The Stair tool: two clicks, the outline under the hand, the type field | see §4 |
| Export: IfcStair holding IfcStairFlight | see §4 |
| The hole in the slab above (decision 3) | see §4 |
| The three "does not fit" flags (decision 6) | see §4 |
| Rails, landings, turns, stair types from a file, copy and paste of a stair | NOT in this step |

## §4 Results
(written when the witnesses have run)
