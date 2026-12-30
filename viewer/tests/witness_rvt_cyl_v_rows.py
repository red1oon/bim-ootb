#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-CYL-V-ROWS. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-CYL-V-ROWS. Read the § log after EVERY run; exit 0 is not evidence.
# ISSUE IT EXPOSES: a cylinder is straight along its axis, yet the reader's cylinder grid took a row every foot along it (a 31.8 m tube: 13,532
#   triangles for Revit's 108); patch 0019 keeps only the outline's own points there. The judge is the one of W-RVT-RULED-V-GRID, under this name:
#   CV2 = its VG1 (every body: surface and box extents those of before, bar 0.1 %), CV4 = its VG2 (triangles fall, no element has more),
#   CV3 = its VG3 (no element newly refused), with its two RED controls. INCONCLUSIVE, never PASS, on a file the patch does not change.
# usage: VG_NEW=/ours.ifc VG_OLD=/before.ifc python3 viewer/tests/witness_rvt_cyl_v_rows.py
import os, runpy
os.environ['VG_NAME'] = 'W_RVT_CYL_V_ROWS'
runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'witness_rvt_ruled_v_grid.py'), run_name='__main__')
