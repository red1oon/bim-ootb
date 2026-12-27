<!-- Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com> · SPDX-License-Identifier: MIT -->
# ⚠ DO NOT REMOVE — RVT LANE LOG: the dated specs and results of the rvt lane

```
SCOPE: one dated section per spec, result, trial or finding of the rvt lane, appended at the END, never edited
after its day but to correct it (say CORRECTED and when). The lane's entry, rules, state and next work are in
prompts/RVT_LANE.md: read that first; each section here gets one row in its §8. Read the log after every run.
COUNTS ONLY: no private file name, path or ElementId.
```

**Form of a section:** `## §RVT-NAME — SPEC | RESULT | TRIAL | FINDING, date` · the issue it proves or disproves ·
the rule · the claims with their RED · the measure · what it does not show. No "start here" and no next-work
list in a section: those are lines of `RVT_LANE.md` §5 and §6, edited in place.

**When this file passes 600 lines:** move its oldest sections, whole, to `prompts/archive/RVT_LANE_LOG_<dates>.md`
and point their §8 rows there.

Everything before 2026-12-28: `prompts/archive/RVT_LANE_full_2026-12-16_to_27.md`.

## §RVT-ENVELOPE-SLACK — SPEC 2026-12-28, written before the code (reader patch 0016)
**Issue:** 24 of Jebel's 163 stand-in boxes are held by "surface coordinates outside envelope" alone: 16 electrical
fixtures of one type and 8 lighting elements of one type. Public S06 has one column held by it alone; three more
elements (Architecture, S10, S12) name it beside other reasons.
**Measured from the copy-free index (study reader, line `§ENV_DBG`; private `runs/boxes3/`):** all 25 fail on one
kind of face, a RULED surface, at the edge where it meets a flat neighbour. The reader solves where that edge crosses
the neighbour's plane; the answer lies past the surface's saved range, across the rail, by 1.286e-5 of the rail on
the 24 (0.00098 mm, one shape in both models) and by 1.772e-6 on S06 (0.00074 mm). The limit is 1e-9. Rounding in
the file, as in patch 0013.
**Two trials, study reader only:** moving such a point back onto the edge does NOT work (the solver then finds no
slope: "edge refinement found no slope"). Letting the surface's own formula carry on past the edge works: at a slack
of 3e-5 all 25 faces decode; at 1e-5 the 24 stay refused.
**Rule (`research/native_parametric_surface.rs`, `evaluate` and `normal`):** on a RULED surface, a point past the
saved range ACROSS THE RAIL is still evaluated when it lies no farther past the edge than a tenth of the reader's
own chord bar (2.5e-5 ft = 0.0076 mm, the limit of patch 0013), measured as a length on the rail at that place. A
ruled surface is a straight line across its rail, so the formula past the edge is exact. Along the profile, and on
every other kind of surface, the limit stays 1e-9: none was measured.
**Claims, witness W-RVT-ENVELOPE-SLACK (whole reads of all 19 models; control = the same stack without 0016):**
- ES1 every element whose drawing changes named "surface coordinates outside envelope" in the control. Else FAIL.
- ES2 the 24 Jebel boxes and the S06 column leave the refused list, or are counted apart with the reason they show.
- ES3 lost 0: no element right on the control's board is not right with the patch (a room by rule RF). The changed
  elements that stay "off" are read too.
- ES4 second measure: each newly drawn body's surface within 1 % of Revit's own; open-edged ones counted UNPROVEN.
- RED the control reader refuses the public element. A witness that judged nothing prints INCONCLUSIVE.
- Cost printed per changed model: the IFC text's bytes before and after.
Any FAIL = no push.

### RESULT §RVT-ENVELOPE-SLACK 2026-12-28 — patch 0016 BUILT; W-RVT-ENVELOPE-SLACK **PASS** on a public sample
All 19 models read whole with `ba1790f9f` + 0005 0006 0009 0012 0013 0014 0015 0016; control = the same without 0016.
Private logs `runs/boxes3/`: `all16.log`, `chg16.log`, `board16.log`, `es3.log`, `w16_S06.log`; board rows suffix `x6`.
| claim | measured | verdict |
|---|---|---|
| ES1 nothing else moves | 25 drawings change on 3 models, every one held by this stop in the control; 16 models identical element for element. 24 ports of the same fixtures and 1 Architecture terminal change in values that are not drawn | PASS |
| ES2 boxes leave | Electrical 16, Lighting 8, public S06 1. Jebel's stand-in boxes 163 -> **139** | PASS |
| ES3 lost 0 | 24 newly right on their own bar, 0 lost (2,233 rows judged on the three models) | PASS |
| ES4 second measure | surface 1.003 of Revit's on 24 of 24; 24 of 24 open-edged = UNPROVEN | PASS, unproven counted |
| RED | the control refuses the public element; its box stands 220 mm off Revit's body | PASS |
- **The public element is NOT right, and is counted apart:** a pilaster of S06 against a wall. Every corner of Revit's
  body lies on ours within 0.2 mm (the box before: 220 mm), but ours runs 0.15 m on into the wall, where Revit's body
  ends at the wall's face. The same class as §RVT-STEEL-CONNECTION: Revit cuts a member by its neighbour, the saved
  shape is uncut. The witness claims the cover and the refusal, never "right". Board: S06 stays 311 of 396.
- **The witness's first form was wrong and was changed before the result:** it asked the box extents to equal
  Revit's, which this pilaster cannot (0.616 against 0.465 m deep). The judge gained a mode `PE_MEASURE=covers`.
- **Not moved:** three other elements name this stop beside others. Two keep it (S10, S12: not measured why); one
  (Architecture) now states another reason. None changes its body.
- **Jebel after the patch:** 13,604 of 14,265 right on the own bar (was 13,580).
- **Cost:** Electrical +65,152 triangles (38.29 -> 38.67 MB of IFC text), Lighting +26,592 (27.81 -> 28.12 MB): about
  4,000 and 3,300 a fixture, one shape written 24 times. By the lane's measure about 0.05 GB of heap for all 24.
- **Concept map:** `--touched` on the patched file names none of room, storey, grid.
- **In the page:** the rebuilt wasm (`6a4924e3f3673da6`, patch set `3589478c909db814`) on S06 in a headless tab:
  19,217 entities, equal to the native output (W-RVT-OPEN PASS partial: A, C). `page16_open.log`.
- **Not done:** the released instrument (the owner's call, as for 0012 to 0015).

## §RVT-TRIM-SIDE — TRIAL 2026-12-28, no product change ("missing rectangular trim side": 22 Jebel boxes, Electrical)
**Issue:** 22 Electrical boxes (19 alarms of two types, 3 light fixtures of one type) and 4 light fixtures of public
S12 name "missing rectangular trim side". Is it one limit, as patches 0013 and 0016 were?
**Measured from the copy-free index (study reader, line `§TRIM_DBG`; private `runs/boxes3/`, `trim_*.log`):** in every
case the face has three edges, and the side with no edge is ONE POINT of the surface (its length reads 0 to 2e-14 ft):
a three-sided patch. Kinds: a ruled surface whose two profiles start at one point, a Hermite surface, a cone at its
tip. The reader accepts a side with no edge only on a surface of revolution at its pole, or on a ruled surface whose
profile is saved as a point.
**It is a chain, not a limit (study reader, each stop lifted in turn; nothing of it is product):**
| stop lifted | what shows next |
|---|---|
| a side with no edge is accepted where the surface is one point along it (checked at three places) | "surface normal is singular": the normal is asked at that point |
| the normal there is taken from just inside the face | S12: "trim outside surface envelope". Electrical: "noncollapsed degenerate parametric triangle" and "shared curved edge leaves adjacent plane" on 19 |
| S12 only: the trim allowed past the envelope | the 3 decode, but the trim lies 2.9e-4 past a range of 9.3e-4, a third of it: NOT rounding, and the reader then moves it onto the edge. Not judged against Revit |
- **None of the 22 stands on this reason alone:** all 22 also name "shared edge surface samples disagree" (measured
  on 2026-12-27 as a companion), 19 of them "too many trim loops".
- **So no patch from it.** What these elements need is the mesher's support for a three-sided patch on any surface
  kind (the side, its normal, its triangles), which is a piece of work with its own spec, not a tolerance.
- **For upstream, when the owner wishes (nothing drafted):** public S12 shows it alone on 3 light fixtures.
- **Counted for the queue:** Jebel's 139 boxes hold 22 of this kind. They stay boxes.
