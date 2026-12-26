#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-RING-WIDE. SPEC: bim-ootb prompts/RVT_LANE.md §RVT-RING-WIDE. Read the § log after EVERY run; exit 0 is not evidence.
# ISSUE IT EXPOSES: a saved shape whose trim loop's edge ends lie up to 0.3 mm apart was refused ("disconnected UV boundary") and the element drawn as a
#   stand-in box. Claims as the judge names them: PE1 (surface and extents equal Revit's body, bar 1 %), PE2 (the refusal is gone), PE3 (a file with no
#   such loop is unchanged), RED (the reader before the patch fails every element): the judge is witness_rvt_plane_edge_limit.py, run here with this
#   patch's refusal text and its default ids = six plumbing fixtures of the public sample "サンプル意匠" (rvt-rs's corpus), each a box before the patch.
# usage: PE_NEW=/ours.ifc PE_OLD=/before.ifc PE_REVIT=/revit.ifc [PE_IDS=..] [PE_SAME="label=/before.ifc|/ours.ifc"] python3 viewer/tests/witness_rvt_ring_wide.py
import os, runpy
os.environ.setdefault('PE_IDS', '54341723,55476746,55477058,55477328,55477521,55478591'); os.environ.setdefault('PE_STOP', 'disconnected UV boundary'); os.environ.setdefault('PE_NAME', 'W_RVT_RING_WIDE')
runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'witness_rvt_plane_edge_limit.py'), run_name='__main__')
