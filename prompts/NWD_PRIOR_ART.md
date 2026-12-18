<!-- Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com> · SPDX-License-Identifier: MIT -->
# ⚠ DO NOT REMOVE — NWD (Navisworks) PRIOR ART: can BIM-OOTB open .nwd / .nwc / .nwf, and what does that data lose?

```
SCOPE: a lead list + verdict for opening Navisworks files without Navisworks, written before any code (owner 2026-12-18: "research prior art of
opening NWD. Perhaps it suffers same issue of lossy data"). Web research, one pass (~24 tool calls, a research agent), 2026-12-18: every row has its
source; UNVERIFIED = not confirmed. Nothing built. Same rules as the RVT lane if it is ever built (prompts/RVT_LANE.md decision 6: third-party
clean-room readers only, licensed users' files only, no Autodesk code or SDK). Read the log after every run.
```

## Verdict
- **The owner's suspicion is right, and NWD is LOSSIER than Revit's own IFC.** An NWD is a review snapshot: TESSELLATED meshes (an exporter
  "faceting factor" sets the detail), a scene tree, FLATTENED property name / value lists, plus review data (clash tests, viewpoints, selection
  sets, Timeliner 4D tasks). No parametric families, no relationships. The loss happens when the source model becomes an NWC, before any export
  (e.g. the Revit → NWC option "Convert Element Properties"; users report "Revit Type" properties missing, Revit 2023).
- **Navisworks has no IFC export** (an Autodesk product manager: not on the roadmap). NWD → IFC exists only through third-party tools, rebuilt
  from meshes + properties.
- **What NWD has that a .rvt does not:** the COORDINATION layer — a federated model of many authoring tools in one file, clash results,
  viewpoints, selection sets and Timeliner tasks. That is the value of reading it, not the geometry.

## Routes found
| Route | Kind | Licence / cost | Reads | Loses / limits | Source |
|---|---|---|---|---|---|
| **NwcIO** (IOExtend; main author **mahach666**, the same as RvtIO, our .rvt write engine — GitHub API 2026-12-18: 379 of its commits, 1,056 on RvtIO) | clean-room .NET reader (its own claim), 100 % managed, .NET 8 / 10, Windows / Linux / macOS | MIT; repo created **2026-11-10** (5 weeks old), last push 2026-12-17 | .nwc / .nwd / .nwf: hierarchy, meshes, transforms, GUIDs, materials, properties, XRefs, viewpoints; clash, TimeLiner, IFC2X3 / IFC4, GLB, OBJ export ("frozen", fixes only); tested on Navisworks 2016–2026 | meshes > 200k vertices skipped on its lenient path; stream caps 512 MiB each / 2 GiB total; scene tree heuristic without a DbCache; no native .nwd writer; what its IFC drops UNVERIFIED | github.com/IOExtend/NwcIO · nuget.org/packages/NwcIO.Scene · ioextend.github.io/NwcIO |
| ODA BimNv SDK | commercial C++ | 60-day trial; Sustaining tier ~$6,250 (2024 PDF, current UNVERIFIED) | hierarchy, geometry, properties, clash, Timeliner, animation, selection sets; reads 2016–2026, writes NWD / NWC (2016 + 2026) | IFC export roadmap only; closed source (the lane dropped ODA for .rvt for that reason) | opendesign.com/products/bimnv |
| HOOPS Exchange (Tech Soft 3D) | commercial SDK | not stated | NWD 2012–2026, tree, tessellation, properties with units | B-rep only for cylinders / circles; no markups or animations | docs.techsoft3d.com (navisworks_reader) |
| FME (Safe) | commercial reader | not stated | NWF / NWD / NWC | "Tech Preview", not for production | docs.safe.com (navisworks) |
| Datakit CrossManager | commercial converter | not stated | .nwd 2016–2027 | details UNVERIFIED | datakit.com |
| CAD Exchanger | commercial | — | "not supported yet" (page undated) | — | cadexchanger.com/navisworks |
| APS Model Derivative | Autodesk cloud | paid | NWC / NWD → SVF / SVF2 (NWF not listed) | skips Timeliner + appearance properties by default; cloud (decision 4: we do not touch users' clouds) | aps.autodesk.com (supported translations) |
| Navisworks .NET API | Autodesk | needs Simulate / Manage | everything | one major version per build; not in Freedom | aps.autodesk.com (navisworks-api) |
**Format:** undocumented publicly; a custom binary stream (header `#LcUStream-V1.1`, PRONOM fmt/858), NOT an OLE compound file like .rvt; zlib-compressed (64 KB segments with a directory: one 2024 post, UNVERIFIED). **Legal:** the Navisworks licence's reverse-engineering clause was NOT found; NwcIO states it holds no Autodesk code and reads for interoperability (the same basis as RVT_LANE decision 6).

**Checked against the README (2026-12-18):** reads `.nwc/.nwd/.nwf` from disk without Navisworks or its API; hierarchy, meshes, transforms, GUID tables, property categories; JSON export (scene tree, properties, GUIDs, transforms, mesh summaries); IFC2X3 / compact IFC4, GLB, OBJ export are "frozen extras (bug fixes only)"; also a clash matrix and a revision diff written as BCF; native `.nwd` writing NOT supported. Same young-single-maintainer risk as RVT_LANE decision 5 (pin it, keep an independent check).

## If the owner wants it (nothing decided; one detail at a time)
Recommended first rung, same pattern as the .rvt bridge: run NwcIO (pinned, no-network wrapper like `rvtio_nonet.sh`) on the 2 Navisworks files on
this machine (counts only), and measure against their source models where a pair exists: elements by GUID, mesh within tolerance, properties kept,
clash / viewpoint / Timeliner counts. Its value for BIM-OOTB = the coordination layer (clash, viewpoints, 4D tasks) into the SQLite DB, read only;
there is no write-back case (Navisworks is a review tool).
**Not known:** NwcIO on large real files; its IFC losses; NWD readers on PyPI / npm / crates.io (not searched); the current Navisworks EULA text.

## Owner questions recorded at the 2026-12-18 close (for "resume rvt"; answer from measurement, one detail at a time)
1. *"So BCF will lose much data compared to NWD?"* — Different kinds of file. BCF (buildingSMART) carries ISSUES: a topic, status, comments, viewpoints (camera, selected / hidden element GlobalIds), snapshots; it carries NO model, it points at one by GlobalId. NWD carries the model (meshes, flattened properties) PLUS review data. So BCF does not lose the model, it never had it; against NWD's clash data it keeps the clash as an issue (the two elements, the view) but not the clash TEST (rules, tolerance) and not Timeliner. BIM-OOTB already writes BCF (`modeller/bcf_export.js`, one writer `common/bcf_write.js`) that Navisworks / Solibri / BIMcollab open; NwcIO writes a clash matrix and a revision diff as BCF.
2. *"Can NWD merge or be organised well as an overlay, as present Clash, structural analysis etc?"* — Two shapes, NOT decided: (a) **NWD as its own building** (equal citizen, like .rvt: its meshes + properties into a SQLite DB, then our clash / 4D / 5D run on it; loses what NWD lost: no families, no relationships); (b) **an overlay on our own model**: keep the model from .rvt / IFC, import only NWD's coordination layer (clash results, viewpoints, selection sets, Timeliner tasks) as rows keyed by element GUID, shown in the existing panels (clash, BCF viewpoints, Time Machine). (b) stands or falls on ONE measurement: do NWD element GUIDs match our DB's ids (IFC GlobalId / Revit ElementId) for the same source model? UNVERIFIED. Structural analysis gains nothing from NWD: it has no analytical model and no support relationships (our structural oracle works from geometry either way). First rung (above) measures the GUID match; then the owner picks (a) or (b).
3. **Test set (owner 2026-12-18: "i can get a related RVT and NWD workfile set"):** the owner will supply a .rvt and the .nwd made from it. That pair is the input of the first rung: open the .rvt with our reader (DB ids) and the .nwd with NwcIO, count GUID matches per class, and say which ids match (IFC GlobalId, Revit UniqueId, ElementId). Private like the other team sets: counts only in any repo, the files and logs under `~/.cache/rvt_bridge/`.

