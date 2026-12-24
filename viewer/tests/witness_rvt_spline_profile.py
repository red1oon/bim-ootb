#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-SPLINE-PROFILE. SPEC: bim-ootb prompts/RVT_LANE.md §RVT-SPLINE-PROFILE (claims SP0-SP6). Read the § log after EVERY run; exit 0 is not evidence.
# Implementing RVT_LANE.md §RVT-SPLINE-PROFILE — Witness: W-RVT-SPLINE-PROFILE
# ISSUE IT EXPOSES: an element whose saved shape has a face with a spline profile stays a stand-in block ("unsupported parametric profile curve
#   GNurbSpline"). Patch rvt-rs-0007 (the text of rvt-rs's own draft pull request #2101) lets the reader evaluate that curve. Is every body it
#   newly draws Revit's shape of that element by TWO measures, is nothing else made worse, and what does it cost? A wrong answer shows as a
#   newly drawn body over its own bar or with another volume, an element made worse, an element gone, or a runaway mesh.
# ONE JUDGE: this file holds no judge of its own. It runs witness_rvt_hermite_shapes.py (the claims HS0-HS6 are SP0-SP6 here, same cells, same
#   RED) with the tag SPLINE and patch 0007 asked for in the pinned tree and in the wasm's patch set.
# usage: the environment of witness_rvt_hermite_shapes.py (HS_BOARD, HS_MAIN, HS_HELD, HS_SAME, HS_UNIT_GREEN, HS_WITNESSES, HS_BEAM, HS_WORK)
#        python3 viewer/tests/witness_rvt_spline_profile.py
# This witness starts no reader: every .rvt run is its own capped command, made before it.
import os, sys, importlib.util

os.environ['HS_TAG'] = 'SPLINE'; os.environ['HS_PATCH'] = '0007'
os.environ.setdefault('HS_WORK', os.path.expanduser('~/.cache/rvt_bridge/runs/spline_profile'))
sp = importlib.util.spec_from_file_location('hermite_shapes', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'witness_rvt_hermite_shapes.py'))
m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)

if __name__ == '__main__':
    sys.exit(m.main())
