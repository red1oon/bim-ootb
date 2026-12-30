<!-- Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com> · SPDX-License-Identifier: MIT -->
# ⚠ DO NOT REMOVE — RVT PRIOR ART: who else builds on the open .rvt readers, and is BIM-OOTB's route lighter than theirs?

```
SCOPE: owner question 2026-12-18: "a lighter version than other players or derivatives of RvtIO / rvt-rs in FOSS could be doing" — checked, not
assumed. One pass, 2026-12-18: 4 web searches + GitHub search + crates.io reverse dependencies + the READMEs of every hit. Claims below are what
each project's OWN README states (UNVERIFIED = not run here). Ideas may be learned from published measurements; code is reused only under its
licence. Owner of the lane: prompts/RVT_LANE.md. Read the log after every run.
```

## Verdict (short)
**"Lighter than every other player" is NOT true as of 2026-12-18.** One project, **rvt-ballet** (github.com/baleti/rvt-ballet, created 2026-10-15,
3 stars, **NO licence file** = all rights reserved: learn from it, never copy it), already does most of what we listed as distinct: a SQLite twin of the
.rvt, convert once with caches, progressive first open (boxes first), in-browser edits (move / rotate / set parameter / delete experimental) written to a
NEW file behind a save gate and a before / after diff, and per-class accuracy against Revit's own dumps. On FIRST OPEN it is ahead of us by its own
numbers. What stays genuinely ours is listed below; it is a different shape of product, not a lighter version of the same one.

## Who else (every hit, with its own claims)
| project | licence | what it is | reads / writes | its own speed claims | source |
|---|---|---|---|---|---|
| rvt-rs (DrunkOnJava; our reader, pinned 0.29.0) | Apache-2.0 | Rust reader + CLIs + Python + wasm browser viewer | read; IFC4 / glTF / SVG / CSV | — | github.com/DrunkOnJava/rvt-rs |
| ≥ 6 GitHub forks of rvt-rs (xyzbety, rubimtech, Hornburg-Holdings, n3ur0m4n, shifatrHtH, BIM4GIB) | Apache-2.0 | copies at different stages, no separate products found | — | — | GitHub search |
| crates.io reverse dependencies of `rvt` | — | exactly ONE: `rvt-rs-mcp` (the same repo, a read-only MCP server) | read | — | crates.io API |
| RvtIO (IOExtend, mahach666; our write engine, pinned 14db78c) | MIT | .NET reader / CLI; parameter edits (single + atomic batches), shared-parameter swap, RvtIO.Nwc (.rvt → .nwc) | read + parameter write | — | github.com/IOExtend/RvtIO |
| **rvt-ballet** (baleti; own reader `rvt-research`, not public; parts being ported to Rust "rvt-core") | **none (all rights reserved)** | local app: Python backend + Three.js page in an app-mode Chromium window (a local server, not a hosted web page) | read 2020-2026; `model.sqlite` (elements + parameters) + `model.glb`; edits MOVE / ROTATE (placed FamilyInstances 2024-2026), SET (stored parameters), DELETE (experimental, off by default) → a NEW file, save gate + `diff BEFORE AFTER`; refuses 2020-2023 edits and wall / floor / roof moves; sheets and views | cold queries "2-4 s on 1 GB"; first picture (levels + boxes) "~1-3 s"; full cold open 9-133 s on 10-35 MB files (6.8 GB peak on the 35 MB one); cache-hit page load 1.4-2.4 s; per-class "reader-accurate" ≥ 96 % vs 60 Revit dumps | github.com/baleti/rvt-ballet README |
| rvt-open (helenkwok) | Apache-2.0 | rvt-rs-shaped toolkit (19 CLIs of the same names), wasm in the tab, no upload | read; IFC / IFCX / glTF / USD / 3D PDF; element table as SQLite / Parquet / XLSX | — | github.com/helenkwok/rvt-open |
| KazuhiroTakahashiAQ/rvt-viewer | not stated | PWA viewer on rvt-rs wasm | read | — | GitHub |
| RVT Shared Parameter Swapper | MIT | binary patch of shared-parameter GUID / name / description, 2020-2027, on copies | narrow write | "22 min → 11 s" on a large model | community.osarch.org discussion 3929 |
| revitless-toolkit (CodeCavePro) | — | shared-parameter / type-catalog TEXT files, not the .rvt | — | — | GitHub |
| rvt-mcp (bimwright) and other Revit MCP servers | — | need Revit running with an add-in: not "without Revit" | — | — | GitHub |
| commercial: BIMCamel (converts on its servers), Open Web Viewer (in-browser, RVT beta), ODA (closed) | — | — | — | — | their sites |

## Against BIM-OOTB, measured vs claimed (different files: an ORDER of size, not a race)
| point | rvt-ballet (its claim) | BIM-OOTB (measured here) |
|---|---|---|
| first picture | levels + boxes in ~1-3 s (its "quick element table") | none until the full convert: ~200 s on our 1.1 GB file; R3 "boxes first" not built |
| full first open | 9-133 s on 10-35 MB files | 25.5-29 s on the 33 MB public file; 168-229 s on 1.1 GB |
| reopen | 1.4-2.4 s cache-hit page load | 5.5-5.7 s (33 MB), 34 s (1.1 GB, Modeller) |
| edit kinds written | move, rotate, set parameter, delete (exp.) | Mark / Comments (Revit opened it); move / delete / retype at file level (builder in progress, item 4) |
| install | Python + venv + app-mode Chromium; local server | none for ≤ 160 MB (the tab reads the file); one small binary above |
**What this says for our roadmap:** R3 (boxes first) is shown feasible by an independent reader: Revit's stored per-element boxes can be read in seconds without the full record recovery. That moves R3 up: it is the largest gap.

## What is still ours (checked against every hit above)
1. **No install for most files:** the browser tab itself reads ≤ 160 MB .rvt (rvt-rs wasm); rvt-ballet needs a Python backend for every file.
2. **Equal citizen in a whole platform:** the converted .rvt is an ordinary BIM-OOTB building: 4D / 5D, ERP, clash, measure, 2D plans, BCF, merge with other buildings. Every other hit is a viewer / converter.
3. **Two independent readers judge every write** (rvt-rs + RvtIO, W-RVT-WRITE-NUM), and a DATA table decides what may be written (decision 9); rvt-ballet's diff is its own reader judging its own writer.
4. **Network refusal is enforced, not promised:** every write-engine run under strace, PASS only with zero sockets.
5. **Engine-neutral change file** keyed by ElementId + GlobalId cross-check, aimed at a phone edit applied on the licensed desktop (decision 10; not built yet).
6. **Licences:** our whole chain is MIT / Apache-2.0; rvt-ballet's code cannot be reused by anyone.
None of these makes us "lighter"; they make us a different thing. The honest one-line positioning: *the Revit file as an equal citizen of an open, browser-first BIM + ERP platform, with every write checked by two independent readers* — not *the lightest .rvt viewer*.

**Not checked:** NuGet dependents of RvtIO; GitLab / Codeberg; closed-source products beyond the three named; any project newer than this search.

## 2026-12-28 — who is behind rvt-rs, who came before, where its forks go (owner's question; one pass, public sources only)
Sources: the repository itself at `origin/main` (README, ROADMAP, CLEANROOM, Cargo.toml, git log), the GitHub API (forks, pull requests,
the author's other repositories), four web searches. Counts are of that day. Nothing here is from a private channel.
- **The author** publishes under the handle DrunkOnJava and names himself in the crate's `authors` field; no employer, place or bio is stated,
  and none is guessed here. Three public repositories: rvt-rs (2026-04, 198 stars, 58 forks), dwg-rs (a DWG reader from the ODA's
  published specification), octetproof (a verification protocol for readers of undocumented formats).
- **His stated aim:** inspect, validate and exchange Revit files *"without installing Revit or uploading private models to a third-party
  service"*. His thesis (octetproof): *"Closed binary formats are not a reverse-engineering problem. They are a verification-graph
  problem."* and *"A vendor seat is needed once, not forever"*: a licensed Revit exports once, a named witness; all else runs open.
  His first contribution priority: *"Openly licensed models with a Revit export of the same file"*. Write is out of scope (gated).
- **Pace:** 2,231 commits in eight months (700 in 2026-11), agent tooling in the tree; 1.0 = Revit 2024 to 2027 with no stand-in.
- **Before him, open:** container and metadata only, by his own list: Apache Tika's extractor, chuongmep/revit-extractor, phi-ag/rvt,
  forensics papers (*"since at least 2014"*). No earlier open reader of elements and geometry was found.
- **Closed:** ODA BimRv (from 2017 as Teigha BIM; reads 2011 on, writes the latest release only; paid membership), HOOPS Exchange
  (2015 to 2026, tessellated), FME's native reader, Autodesk's own Navisworks and cloud services. Reading without Revit is therefore
  not new; open, in the browser and measured against Revit's export is.
- **Forks:** 58; 26 touched after forking; 3 hold commits of their own on their main branch: one feeds a separate viewer product (rooms,
  levels, columns), one adds MEP spaces and packaging, one goes deep into MEP (ducts, pipes, HVAC systems, *insulation and lining with
  their host and thickness*: the very point of our pipes finding). No fork competes as a second reader.
- **Outside pull requests:** 85 by nine people, 62 merged, 18 closed, 5 open. Directions: older Revit releases and stairs (the largest
  contributor), the meaning of record flag bits (format research), saved-mesh geometry (three people), views and sheets, nested framing,
  workshared saves. Work flows INTO upstream; he merges most of it.
- **What it means for us:** decoding has become the cheaper half; a trusted Revit export of a real model is the scarce half, and we hold
  19. Our place is the measuring partner (lane rule: pin, patch, contribute; never fork). Dependency on one maintainer stays a risk.
