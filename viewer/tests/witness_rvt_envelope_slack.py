#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-ENVELOPE-SLACK. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-ENVELOPE-SLACK. Read the § log after EVERY run; exit 0 is not evidence.
# ISSUE IT EXPOSES: a saved shape was refused ("surface coordinates outside envelope") and the element drawn as a stand-in box, because the edge of a
#   ruled face crosses its neighbour plane a thousandth of a millimetre past the face's saved range. Claims as the judge names them: PE1 (every corner
#   of Revit's body lies on our body within 1 mm), PE2 (the refusal is gone), PE3 (a file with no such face is unchanged), RED (the reader before the
#   patch fails the element: its box is 0.2 m off). The judge is witness_rvt_plane_edge_limit.py with PE_MEASURE=covers.
# NOT CLAIMED: that the element is right. The one PUBLIC element with this stop, a pilaster of "Snowdon Towers Sample Facades", stands against a wall:
#   Revit's body ends at the wall's face, the saved shape goes 0.15 m on into the wall. The elements that become right are in private models
#   (prompts/RVT_LANE_LOG.md, counts only).
# usage: PE_NEW=/ours.ifc PE_OLD=/before.ifc PE_REVIT=/revit.ifc [PE_SAME="label=/before.ifc|/ours.ifc"] python3 viewer/tests/witness_rvt_envelope_slack.py
import os, runpy
os.environ.setdefault('PE_IDS', '609283'); os.environ.setdefault('PE_STOP', 'surface coordinates outside envelope'); os.environ.setdefault('PE_NAME', 'W_RVT_ENVELOPE_SLACK')
os.environ.setdefault('PE_MEASURE', 'covers')
runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'witness_rvt_plane_edge_limit.py'), run_name='__main__')
