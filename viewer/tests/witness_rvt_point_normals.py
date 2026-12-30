#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-POINT-NORMALS. SPEC: bim-ootb prompts/RVT_LANE.md §RVT-POINT-NORMALS. Read the § log after EVERY run; exit 0 is not evidence.
# ISSUE IT EXPOSES: a saved faceted mesh that binds one normal to each point was refused ("unsupported normal binding 0 of FacetedTopology##")
#   and the element drawn as a stand-in box. Claims PN1 (= PE1: surface and extents equal Revit's body, bar 1 %), PN2 (= PE2: the refusal is gone),
#   PN3 (= PE3: a file with no such mesh is unchanged), RED (the reader before the patch fails every element): the judge is witness_rvt_plane_edge_limit.py,
#   run here with this patch's refusal text and its default ids = two bodies of Autodesk's public "Snowdon Towers Sample Facades".
# usage: PE_NEW=/ours.ifc PE_OLD=/before.ifc PE_REVIT=/revit.ifc [PE_IDS=..] [PE_SAME="label=/before.ifc|/ours.ifc"] python3 viewer/tests/witness_rvt_point_normals.py
import os, runpy
os.environ.setdefault('PE_IDS', '998941,998942'); os.environ.setdefault('PE_STOP', 'unsupported normal binding'); os.environ.setdefault('PE_NAME', 'W_RVT_POINT_NORMALS')
runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'witness_rvt_plane_edge_limit.py'), run_name='__main__')
