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
