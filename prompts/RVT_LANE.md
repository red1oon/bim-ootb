<!-- Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com> · SPDX-License-Identifier: MIT -->
# ⚠ DO NOT REMOVE — RVT LANE: the entry point for "resume rvt" (.rvt AND .nwd)

```
SCOPE: Revit .rvt and Navisworks .nwd: reading them, the data they carry, writing back, and the films and
guides that show it. This file is the lane's INDEX: rules, layers, state, next work, and where each detail lives.
Read the log after every run (Log Mandate). Spec before code. COUNTS ONLY in any repo, film or guide: the
team's files, names, paths, ElementIds and outputs stay on this machine (~/.cache/rvt_bridge/, ~/rvt_luggage/).
```

**Keeping this file small (rule, 2026-12-27, owner: *"compact, concise and clear to avoid rot"*):**
- This file holds only what is TRUE NOW. Edit a line in place; never stack a new "start here" over an old one.
- A new spec or result is a dated section appended to `prompts/RVT_LANE_LOG.md`. Here it gets one row in §8.
- Budget: 250 lines, no line over 200 characters. Over budget = move the oldest detail to the log, the same turn.
- Everything before this rewrite is kept word for word: `prompts/archive/RVT_LANE_full_2026-12-16_to_27.md`
  (the "full archive" below). A `RVT_LANE.md §NAME` cited in code or another prompt is found there by its name.

## 1. On "resume rvt", in this order
0. **▶ NOW = THE ONE STAY IN REVIT** (the trial ends about 2027-01-17; every other lane is paused). **First read `~/rvt_luggage/next_revit_days/NEXT_SESSION.md`**
   (private): what is left to do here, on Ubuntu, before the stick is filled, and what to do if you are on the Windows side already.
   **Two aims.** (a) Our gaps closed: `PLAN_ALL_GAPS.md` beside it. (b) The harvest, owner 2027-01-02: *"harvest Revit's 'oplog' as completely
   so we need not ever need Revit again to understand how it works"*: `HARVEST.md`, outline `RVT_LANE_LOG.md` §RVT-HARVEST.
   What is packed, and the first hour there: §RVT-STAY-READY. Judged there as it stands: §RVT-WALL-SIZE, §RVT-BOX-WALL, W9 (branch `rvt/w9-wip`).
1. This file, whole. Then `~/.cache/rvt_bridge/UPSTREAM_NEWS.md`: report anything new to the owner word for word.
2. The last section of `prompts/RVT_LANE_LOG.md`, if it has one.
3. The private run folder named in §6 for the job you take (`NOTE.txt` inside it lists its scripts).
4. Only for the detail behind a line here: the section named in §8, in the full archive.

## 2. Standing rules (the owner's; each ranks above any item of work)
| # | rule | his words, or where they are |
|---|---|---|
| 1 | RvtIO is the WRITE engine: pinned, never forked. Our page code stays the independent checker | decision 1 |
| 2 | The .rvt-related 4D work is managed here; "resume 4D" keeps D1 / D3 / D4 | decision 2 |
| 3 | An IFC-only building gives IDENTICAL results after any change of this lane (witness: before / after) | decision 3 |
| 4 | Local standalone .rvt only. We do not touch a user's cloud; the Revit add-in is PARKED | decisions 4, 7 |
| 5 | Reverse engineering only as interoperability: clean-room readers, licensed files, no Autodesk code or SDK | decision 6 |
| 6 | Proof without Revit; feedback from Revit changes ONE data table, never code | decisions 8, 9 |
| 7 | Revit CREATES, we maintain and interoperate. Creation only into a COPY, for the walk | decisions 10, 14, 15 |
| 8 | ONE last stay in Revit, as long as it takes, then none (§1 item 0). It carries reading, writing AND the Modeller's needs. After it: no visit is proposed, find the local route | decision 11; 2026-12-31 |
| 9 | Revit-only data travels with the model as an overlay ("Data-First"), outside the IFC tables | decisions 12, 13 |
| 10 | Goal: *"the final bijective to gain parity with no fallback blocks"* | 2026-12-23 |
| 11 | *"Any fail will not allow a push nor film."* A hard fail forces the solution | 2026-12-21 |
| 12 | A body within its own bar but open-edged ships as UNPROVEN, counted on its own line | 2026-12-23 |
| 13 | UPSTREAM: HOLD by default. The owner reads the full final text. One point a message, on public files. **First it must QUALIFY as a real fix: "QUALIFY" below** | 2026-12-23 |
| 14 | *"always pull and update from rvt-rs"*: sync and re-cut before measuring; drop a patch upstream covers | 2026-12-25 |
| 15 | Learn from other projects with credit; adapt code only where ours stays MIT (no GPL / AGPL code) | 2026-12-27 |
| 16 | Our work and its exchanges stay open; credits name every project and person whose work was used | 2026-12-26 |
| 17 | The Viewer's Find panel has rooms and other derived layers: measure them after any reader change | 2026-12-24 |
| 18 | *"parity is with Revit itself"*: where Revit's IFC export leaves out or cuts coarser, we go past it; its facts judge | 2026-12-30 |
| 19 | A fault seen on a file we do not hold: never ask for the file. Find the branch in our code, force it, make it log | 2026-12-30 |
| 20 | *"Always release early, update often. The rest admin work u can handle"*: no question before a release or its upkeep | 2026-12-30 |

**QUALIFY a fix before any upstream text is drafted** (owner, 2026-12-31: *"make a note to qualify a real fix next time in our rvt lane"*). One "no" = it is not offered; it stays here or is dropped.
1. **What does a user of THEIRS gain?** Said in one sentence, with a public example and counts: before, after, lost. (Corrected 2026-12-31: "do we use it ourselves" and "better words are a remark, not a fix" stood here. They would have stopped #568, which the maintainer calls useful.)
2. **Is it whole?** The same result on their newest commit, their test form, nothing else changed.
3. **Is it new to them?** Said in one sentence: what they learn that their own code, tracker and newest commit do not show.
4. **Could our proof have failed?** Old and new run on the same inputs, by value, on data that CAN show the harm (count those cases; 0 proves nothing), two reasons at once included, with a red control.
5. **Has someone who did not hear our reasoning read the change against every sentence of the text?**
6. **Worth their time? They say, not we.** Small and clear: send it. A review with small points is answered with the fixes, the same day; a pull request is closed only when it is wrong at its root, or on their word.
**The case:** #568. Three faults in it, all found by its review: "refusal codes unchanged" was untrue for grouped walls (4 above: we had not tested one), two messages claimed more than the check proves (5). We closed it as noise. The maintainer took it over as #571, our commit kept, and wrote: *"there was no noise here. The code was useful to the project, and the review points were small fixes."*
**Sending it was right, closing it was the mistake.** Pulled and tried here the same night: 273 questions on 91 walls of two public files, no refusal code changed, 205 answers say why now; their 63 wall height tests pass (`runs/rvtio_help/pr571/`). Unproven, by our second look: a railing may be called "other walls". **Next to be judged by this list:** the beam fix 0022 for rvt-rs (288 of 300 beams right on a public sample; 4 and 5 to be done).

Full wording of each: the full archive (⚖ blocks at its top, and the ⚖ blocks inside its resume block).

## 3. Layers: `.rvt` and IFC, one concern each
The owner's words: *"Separation of concern so that feedback only impact a control/config pattern."* (2026-12-16) ·
*"Perhaps we reuse an abstract layer that IFC also does, so that we have separation of concern?"* (2026-12-22) ·
*"IF any data where the IFC does not cater in its schema, do advise an extension overlay to correlate in the
SQLite DB, but outside the IFC schema"* (2026-12-18).

| layer | its one concern | owner (code) | it never |
|---|---|---|---|
| 1 SOURCE | the file as it is. The `.rvt` is the truth for what it holds | the user's file | is written, except a made copy |
| 2 READER | `.rvt` records to IFC text: exact shape and facts, or a stated refusal | rvt-rs at our pin + `tools/rvt-readers/patches/` | knows the Viewer |
| 3 IMPORT | IFC text to the building DB. ONE import for an IFC file and for our reader's IFC | the shared IFC import | asks which program wrote the IFC, but for the two marked rows below |
| 4 OVERLAY | what IFC has no place for: rows of `element_psets` with their source (`RvtSavedParameters` today; `BimOotb_Rvt*` not built) | `viewer/rvt_saved_params.js` | writes an IFC-derived table |
| 5 CONSUMERS | Find, 2D, walk, 4D, ERP, export: read the DB | Viewer / Modeller | reads a `.rvt`, or asks where a row came from |
| 6 WRITE-BACK | a change file applied to a COPY of the `.rvt` | `modeller/rvt_delta.js` + `rvt_write_capability.json` + `tools/rvt-vault` | writes what the table has not proven |
| 7 JUDGE | Revit itself: its facts tables and stated figures; its IFC export is one view of it | `RVT_PARITY_BOARD.md`, `tools/rvt-readers/after_patch.py` | is a product path |

**Rules that keep the layers apart:**
- A fix belongs to the layer that owns the fault. A shape fault is a reader patch, never a Viewer special case.
- Layers 3 and 5 carry no "if this came from a .rvt" branch. The only three today, all keyed on DATA the reader
  wrote and all empty on an IFC-only building: its `IfcFlowTerminal` is plumbing (§RVT-CLASS-RENAMED), the reader's refusal marks (`viewer/standin_box.js`), and the
  class skip list being off for a file our reader wrote (#4343; the list stays for IFC files, decided, not reopened).
- What IFC can hold goes into IFC, once. The overlay never copies it. The overlay travels in our IFC export as
  `BimOotb_*` property sets (never `Pset_` / `Qto_`), default on, with a "standard only" switch.
- Every field has ONE owner (R = the `.rvt`, O = our overlay, E = the ERP, M = a regenerated mirror):
  bim-compiler `prompts/RVT_FIELDSET.md` Part B. Our IFC and DB are a TWIN of the `.rvt`, judged against it.
- A lesson from `.rvt` reaches IFC-only buildings only as a rule that passes a held-out building, with its source.
- One concept, end to end: `python3 tools/rvt-readers/concept_map.py --show room` (room, storey, grid so far), or
  `code-facts q @concept room` once bim-ootb #4445 is in. **Before a reader change is judged, run `--touched <its files>`.**

## 4. Rooms (the lane's clearest gain over IFC; keep it in sight)
Owner, 2026-12-27: *"room info from rvt was great in School rvt and came out more accurate than IFC room data
as shown in early rvt film"*.
- **Rooms are IN the `.rvt`** and the `.rvt` is their truth. A Revit IFC export carries them only with a setting
  on, may double them, and writes each as its plan outline pushed straight up (`RVT_FIELDSET.md` B4).
- **Measured: our room from the `.rvt` equals Revit's own stated volume where Revit's IFC body does not.**
  Public S11 + S12: 59 of 59 rooms drawn from the saved mesh equal Revit's `NetVolume`; Revit's exported body is
  off its own figure on 53 of them. Public S08: 113 of 113 equal the figure; all 113 of Revit's bodies are off it.
- **Rule RF (the judge of a room):** right = equal to Revit's `NetVolume` within 0.1 % where the export states
  one; the mesh distance only where it states none; no figure and no body = INCONCLUSIVE.
- The school: 67 rooms read from the `.rvt`; the walk fills only the rooms that hold none of a kind (decision 15).
  It has no Revit export, so its rooms are not judged by a second source: say so, do not claim a figure.
- Open: 16 of Jebel Architecture's 62 rooms differ from Revit's figure. Mesh and record agree with each other.
  "Revit 2026 recomputed them on opening the 2025 file" is WITHDRAWN: Revit 2025's own export gives the same cell for
  all 97 spaces (§RVT-REF-BOARD (a)). Counted apart as "stored room differs"; cause open.
- Detail: §RVT-ROOM-FIGURE, §RVT-FIND-LAYERS (inside §RVT-FROM-2D), parity board STEP 7.

## 5. State (2026-12-31)
- **Product (2026-12-30):** rvt-rs at upstream `1778255e` + twenty patches (to 0033), wasm `fcc3f2db12bbe105`: in the tab as in the native
  reader (S08, S10, S12: 14,804 elements, none decided differently). List and build: `tools/rvt-readers/README-RVT.md`.
- **Score against Revit 2026.1's own export, 19 models, 56,088 elements:** 50,272 of 56,092 right (50,181 before 0027 to 0033), lost 0.
- **By the picture (§RVT-PICTURE), one private building in Revit's own frames:** 92.8 % of its pixels right before 0027 to 0030; since then its outline is the same
  on 100 %, 94.5 % of Revit's black lines and 95.8 % of the site's ink are there (three frames): rank a refused
  element by the pixels it shows, not by how many share its reason.
- **Held out:** 8 Revit-2023 samples: 31,716 of 32,899 right (96.4 %; before 31,712, lost 0).
- **Against Revit itself (rule 18), measures only:** of 73,299 elements Revit holds with geometry we carry 54,593, its own
  export 53,765; on 2,016 of 2,411 curved parts ours is nearer Revit's own solid than its export is.
- **Find layers:** Architecture, Structure, Signage at parity with Revit's IFC; the five service models not re-measured.
- **Write-back is PARTIAL: 6 of the Modeller's 45 kinds of edit (the 6th: a pipe's length, not released), a few classes each (§RVT-SAVE-BACK-GAP, the list and the order of work).** One
  apply path, into a copy; the writer is RvtIO. Every result line says `revit=not_opened` unless a visit's verdict is cited.
- **The drawing set does not come over yet:** 68 % of a file's rows are annotation kept per view (§RVT-TAKEOVER-MAP).
  Views and sheets are listed by upstream's `rvt-views`; the annotation records are measured readable, no row built.
- **The instrument** (`rvt-vault`, for files over 100 MB and for saving back): 0.5.4, 2026-12-31, the live reader, many moves in one write; its release: the last CLOSE of the log.
  A live reader change gets a release the same day. The moves of one save go in ONE write on `main` (§RVT-ONE-WRITE); no release carries it yet.
- **Upstream:** RvtIO #571 (our #568, finished by its maintainer) is MERGED, 2027-01-01. rvt-rs #2547 open; he takes 0009 and 0006 in (0006 with two more checks). **Nothing new is sent for now: ours matures first
  (owner 2026-12-30: "We delay to let mature").** Candidates when he says so: 0033, 0027, 0028, 0031; the older held texts after them.
- **Watch:** crontab 09:23 daily, `~/.local/bin/rvt_upstream_watch.sh`, read only, writes `UPSTREAM_NEWS.md`.
## 6. Roadmap: take over a Revit file and continue working (owner 2026-12-30; the judge is Revit itself)
Each item: spec in the log → run → log read → the board or its own witness → one row in §8. Map: §RVT-TAKEOVER-MAP.
**A. The model, shape for shape**
1. Rule RI, "right by Revit itself" (§RVT-JUDGE-REVIT-ITSELF): first read, per category, which solids Revit's stated
   volume counts (light fixtures 1,800); then the rule with its three controls. Worth about 2,000 curved parts.
2. DONE 2026-12-30: the pin moved, with the 38 beams kept and the column-trimmed beams right (§RVT-PIN-1778255E STEP 3).
3. **The film, part of this lane: a DRAFT is cut, the owner has not seen it** (LOG, CLOSE 2026-12-31; §RVT-SERVICE-HELD built for it). Then 287 parts with no colour (§RVT-DEFAULT-GREY),
   the 273 walls off (§RVT-GAPLIST), 84 beams; the roof's cables and loudspeaker (two boxes, four faults: 0.05 % of the picture).
4. Boxes: the pointed-side pair (§RVT-BOX-TRIMSIDE, 26), then the 17 reasons not looked at (137); Jebel's (§RVT-BOXES-LEFT).
5. Jebel's 115 boxes by reason (§RVT-BOXES-LEFT; the Revit-2025 referee changed 9 of 14,265: not a cause).
6. The face grid (after 2; §RVT-REV-GRID: a shared round edge's points set once); real bodies not right (§RVT-LOST-28).
**B. What Revit shows and its export leaves out**
7. The imported CAD drawing (a site's roads): measured, it decodes; SPEC written, three stops named (§RVT-IMPORT-SYMBOL).
8. Design options and phases on saves of 2024 and later (872 extra elements on one sample; upstream's code).
9. Toposolid (2 of 10), mass floors, a linked model's own placement. Board rules: notes and lines set aside, labels.
**C. The drawing set** (owner: "the 2D is done on IFC. If cross learn and use that be good")
The 2D engine has ONE owner, the Modeller 2D lane (bim-compiler `prompts/MODELLER_2D.md`): a view is a row (`model_views`),
sheets and PDF (`modeller/dxf2bim/std2d*.js`, `sheet_compose.js`), plans from the model with grid, dimensions and marks,
judged against the author's own sheet (W-2D-ROSETTA). This lane READS and hands over rows; it builds no drawing engine.
10. Views, sheets, placements, templates as rows (its N1, N2): `rvt-views` lists them; the tab has no view call yet.
11. Annotation as rows (§RVT-ANNOT-DECODE: all 65,757 records of two models decode whole; anchors proven by value).
    Next: the field map a class and the rows; a tag's text is computed, YELLOW when its target or value is missing.
12. Free 2D (detail lines, arcs, filled regions) draws straight from saved graphics; second source: the issued DXF set,
    read by the drawings-in lane. Schedules are table views: to the ERP side.
13. When A is in, tell that lane: it judges the `.rvt` route again (it failed 6 of 13 on 2026-12-24).
**D. Data and structure the model carries** (each a measure first; Revit-only data rides the overlay, §RVT-RICH-DATA)
14. The Modeller's Viewer-database export loses the grid table, the unit and 169 names (branch
    `fix/modeller-viewerdb-export-keeps-model`); then the overlay's first slice (W-RVT-OVERLAY-TRAVEL).
15. MEP systems and circuits; groups, assemblies, parts; areas; reinforcement; the analytical and energy models.
**E. Carried** (status as archived: test before quoting): re-take the Find layers measure on the five service models;
the board's own rules (§RVT-CYL-V-ROWS); the record index's next form; RESOLVE LIST R1 to R21; glazed roofs (97); the import weld; the scrubber; large files; Navisworks.
**F. Write-back: what only Revit can judge** (owner 2026-12-30: the Revit trial is *"limited (18 days)"*, then a free online reader).
The gap in one list: §RVT-SAVE-BACK-GAP. The queue W1 to W11 in §RVT-WRITE-QUEUE, with why the earlier stays missed them: acts Revit does once so we learn the bytes, then
files of ours it opens. Prepared here to the last step; he says when. W6 is READY; W8 in part (§RVT-W8-PIPE-DUCT); W1 done (§RVT-DOOR-MARK). Pipe length done (§RVT-W8-STRETCH). Next: fittings.
**Waiting on the owner (none blocks A):** the held upstream texts, one at a time (first: design options, after 0006 and 0009 are in). Closed 2026-12-30: the reader keeps
the file's own points on a tiny arc (§RVT-CYL-ROUND rule B not taken); no post for a small slip that leaves numbers and conclusion true.
**Lane branches with no pull request:** `fix/import-free-meshes`, `fix/import-skip-geom-by-body`, `feat/rvt-hermite-shapes`,
`rvt/extruded-parity`, `feat/rvt-import-weld`, `fix/modeller-viewerdb-export-keeps-model`; the `pin-caf` ones are superseded.

## 7. This machine: rules that each cost a session
- A reader run on a file over 500 MB: `flock ~/.cache/rvt_bridge/bigfile.lock systemd-run --user --scope -q
  -p MemoryMax=14G -p MemorySwapMax=0 /usr/bin/time -v <run>`, one run a command (a hook refuses a bare one).
- Every witness leg runs in its own capped scope, never in the session's shell (the terminal was killed four times).
- Read our outputs from their triangle sets (`runs/board_twin/dump_tfs.py`), never through the IFC kernel;
  compare two outputs only when both were read the same way. List `board_twin/*_<suffix>*` before using a suffix.
- A control must be able to FAIL on the body it runs on; a population that holds nothing prints INCONCLUSIVE or
  NO-OP, never PASS. Read the changed elements that stay "off" too, not only those that cross the bar.
- When our body fails the judge, first print whose error it is: Revit's own figure often sides with us.
- Before writing a patch, measure upstream's drafts and switches on the twins.
- Code Facts from a `/tmp/wt-*` tree: `CODE_FACTS_DICT=$HOME/.cache/rvt_dict/code_facts.db
  CODE_FACTS_CACHE=$HOME/.cache/rvt_dict/cache`. `cd <tree> || exit 1` before any write.
- `systemd-run -E` of an UNSET variable sets it empty: test a switch by its value, not by its presence.
- Agents: Sonnet by default, two builders at most, only on the owner's word. One push at the close, after
  `node devtools/code-facts/code-facts.js check --ci` passes locally. RvtIO only through `rvtio_nonet.sh`.
- Disk (2026-12-30): once a run's result is written in this file or the log, its bulky outputs go (dumps, output IFCs,
  build targets); scores, logs, scripts, notes, patches, reader binaries, referee files and inputs stay. List before deleting.
- The referee: Revit 2026.1's own exports of 19 models (7 Jebel, 12 public Autodesk samples), Reference View
  and Design Transfer View, `~/rvt_luggage/trip_twins_2026-12-22/RESULTS/`; scripts `runs/board_twin/`.

## 8. Where each thing lives
**One owner a topic (do not copy between them):**
| topic | file |
|---|---|
| the score per model and cause, the board's rules, STEP 1 to 13 | `prompts/RVT_PARITY_BOARD.md` |
| files over 160 MB, the instrument's tiers, merge-open, the convert-once key | `prompts/LargeRVT.md` |
| Navisworks `.nwd` / `.nwc` | `prompts/NWD_PRIOR_ART.md` |
| who else builds on rvt-rs / RvtIO | `prompts/RVT_PRIOR_ART.md`; §RVT-DOWNSTREAM |
| door holes · the leak check | `prompts/RVT_DOOR_HOLES.md` · `prompts/RVT_SCRUBBER.md` |
| which field has which owner; the write field set | bim-compiler `prompts/RVT_FIELDSET.md` |
| the patches, how to build the reader and the wasm | `tools/rvt-readers/README-RVT.md` |
| films | bim-compiler `prompts/FILM_REVIT_*.md`, `FILM_JEBEL_RVT_TOUR.md`, `FILM_DATA_FIRST_BIM.md` |
| user guides | bim-compiler `docs/BIMUserGuide.md` (Open a Revit .rvt file), `docs/RvtWriteBack.md` |
| the 2D engine, views as rows, a `.rvt`'s views and detail parts (N1 to N3) | bim-compiler `prompts/MODELLER_2D.md` |
| scripts of the first weeks (page seals, A0, census) | bim-compiler `scripts/rvt_bridge/` |
| what only Revit could give (private; parity = rules 10 and 18) | `/data/rvt_windows_side_2026-12-29/` (README first), `/data/rvt_windows_unpacked/` |
| new specs and results from 2026-12-28 | `prompts/RVT_LANE_LOG.md` |

**Sections of `prompts/RVT_LANE_LOG.md`:**
| section | outcome |
|---|---|
| §RVT-ENVELOPE-SLACK (0016) | 24 Jebel boxes right (unproven: open edges), lost 0; a public pilaster drawn, not right |
| §RVT-TRIM-SIDE · §RVT-BOXES-LEFT | trial, no patch: the 22 are three-sided patches; three stops deep and the third is not rounding · what holds the remaining boxes, by reason |
| §RVT-DISCARDED-SAMPLE · §RVT-SAMPLES-DISAGREE | finding, no patch: the flat face's outline crosses itself as built (23 of 23 judged) · trial: gaps of 0.2 mm, not rounding; 13 right at 0.25 mm |
| §RVT-SAMPLES-WIDE (0017) | 13 Signage boxes right by both measures (closed), lost 0; kept only where the mesh closes |
| §RVT-RULED-V-GRID (0018) | a ruled face cut across only as its twist asks: 4.5 million triangles fewer, 11 more right |
| §RVT-GRID-LEFT | where the 1.54 times is, by class; a straight-line trial changed nothing; the cylinder path next |
| §RVT-CYL-GRID | measure: rows along the axis are the trays' excess (98.5 %); fittings and fixtures are round it |
| §RVT-CYL-V-ROWS (0019) | no row along a cylinder but its outline's: 4.45 million fewer, 7,392 bodies the same surface |
| §RVT-CYL-ROUND · §RVT-CYL-STEPS (0020, NOT shipped) | steps round a cylinder: 3.5 % fewer, 1,882 closed bodies open: fails |
| §RVT-REV-GRID | measure: an elbow's revolved face takes the cylinder's steps and adds its own, 2.5 times its bar |
| §RVT-PIN-1778255E (0 to 3) · §RVT-GAP · §RVT-FACTS · §RVT-BOX-REGIONS-HOLES | the live pin: nine patches, 50,099 -> 50,168, lost 0 · gap by cause · Revit's facts · 0021 |
| §RVT-WINDOWS-MOVE · §RVT-WINDOWS-ARRIVAL | the move's plan · WSL2 set up, 19 of 19 outputs the same but the run's time |
| §RVT-UBUNTU-REBASE · §RVT-REF-BOARD (b) | back on Ubuntu: 19 of 19 equal Windows (50,130) · 8 held-out samples 95.3 % right |
| §RVT-FINER-THAN-REVIT · §RVT-JUDGE-REVIT-ITSELF | rule FR withdrawn · ours nearer Revit's own solid than its export on 2,016 of 2,411 |
| §RVT-DETAIL-COUNT · §RVT-IMPORT-SYMBOL | a site's roads are one imported CAD drawing, in neither export · 4,168 of 4,168 faces reached; spec |
| §RVT-TAKEOVER-MAP | census of 153 Revit classes in 19 models against what we carry: holds for the model, not the drawing set |
| §RVT-SAVE-BACK-GAP · -WRITE-QUEUE · -W6-WALL-WITH-OPENINGS · -W8-PIPE-DUCT · -W8-FITTINGS · -W8-STRETCH · -W8-INSULATION · -RVTIO-0110 · -DOOR-MARK · -ONE-WRITE | gap, queue, each step |
| **§RVT-WRITE-BACK-FIRST** · §RVT-GAP-VIEWS · §RVT-CLASS-RENAMED · §RVT-LAST-STAY | the work list found without Revit, a wall drawn as its box first · walked fixtures and plumbing mended · the stay, outline |
| §RVT-GAPLIST · §RVT-DECISION-LOG | walls are the gap · decisions logged by class, tab = native |
| §RVT-PICTURE · §RVT-ROOF-RUNAWAY · §RVT-MATERIAL-TWICE · §RVT-POINTED-FACE | Revit's pictures measured: four elements were 60 % · 0025 · 0024 · 0026 |
| §RVT-ONE-KNOT · §RVT-BALANCED-SPLINE · §RVT-IMPORT-DRAW · -DEFAULT-GREY · -EDGE-LINES · -OLD-INSTRUMENT · -SITE-LINES-MODELLER · -FILM-HARD-SHAPES | 0027 to 0030 · edges · notice · site · film |
| §RVT-ANNOT-DECODE · §RVT-BEAM-COLUMN-CUT (built: 0022) | every annotation record decodes; row spec · 300 held-out beams: a trimmed box never replaced, spec |
| §RVT-VAULT-0.5 | the instrument released; why 0.4.0 never was; it refuses a write on a Revit release not proven |
| §RVT-FILE-SERVICES · §RVT-SERVICE-HELD | a file's own pipes, ducts and electrical seen in the Modeller · a click takes hold of ONE: moved, priced, undone; W-SERVICE-HELD PASS |

**Sections of the full archive, by name (outcome in a few words; the section holds the measure):**
| section | outcome |
|---|---|
| ⚖ OWNER DECISIONS 1 to 12 (13 to 15 in `archive/RVT_LANE_resume_history_2026-12-18_to_23.md`) | §2 above |
| ▶ RESUME HERE (2026-12-23 / 24 blocks) | superseded by §5 to §7; holds HARVEST, the six patterns, the branch table |
| §RVT-PARITY | write-back as X of N cells; the control table; proof ladder L1 to L6; the 2026-12-17 results |
| §RVT-FORMAT-GATE · §RVTIO-NONET · §MIGRATION TO THE WINDOWS PARTITION | one command judges a written `.rvt` · RvtIO with no network · a plan of 2026-12-16; the lane stayed on Linux |
| §RVT-AFFIRM · §RVT-EXPORT-STUDY | the licensed-user box, wording B, built (#4067) · IFC / DB to `.rvt`: a concept study only, not production |
| ▶ REDEMPTION GATE (G1 to G10) | the gaps before the film; G8g rooms for "walk there" fixed (#4056) |
| §RVT-RICH-DATA · §RVT-TIMELINER · §RVT-READER-GAPS | the overlay's inventory and design; decided 2026-12-24; not built · W-RVT-TIMELINER PASS 5 / 0 · the reader gaps of 2026-12-18 |
| §RVT-ONE-APPLY · §RVT-BIG-TWIN | one apply path, four kinds · the 1 GB file with its DB twin, PASS 10 / 0 |
| §RVT-CREATE-COPY, -REFS, -INSERT · §RVT-WALK-UNFINISHED | a walk written into a copy; school copy PASS |
| §RVT-EXTEND-AREA · §RVT-HANDBACK-ANY · §RVT-MOVE-ORIGIN | save back on any standalone file; placement moves, 14 of 14 |
| §RVT-FILM-V2, -V3 · §RVT-BLOCKS-AND-LOADTIME · §RVT-STANDIN-CAUSE | the films' faults; boxes' anatomy; the 227 s open |
| §NWD-R3 · §RVT-CONCEPT-MAP | the owner's coordination `.nwd`, counts only · room, storey, grid mapped end to end; W-CONCEPT-MAP PASS |
| §RVT-READERS-SOURCE · §RVT-REVIEW | readers' source in our stack · the outside read, R15 to R21 |
| §RVT-TRIP-1221 · §RVT-STEEL-CONNECTION | the Revit 2026 trip judged: no repair prompt on any file · S12's columns 14 mm tall: Revit cuts them for an end plate; a cause, no code |
| §RVT-PIN-AC16C88, -C696CD4, -10A3C6AE, -CAF4E529, -CAEB7008E, -BA1790F | each pin move; the last is the live one |
| §RVT-BEAM-SHAPE (0006) · §RVT-HERMITE-ON-PIN, §RVT-HERMITE-SHAPES (0005) | 3,461 beams right · 96 bodies leave a block |
| §RVT-SPLINE-PROFILE (0007, 0008) · §RVT-DEVICES-DRAWN (0011) | both dropped: upstream merged the same |
| §RVT-TEAM · §RVT-PRESTAGE · §RVT-UNREAD · §RVT-ROADMAP | the agent night, its crash study; 153 unread elements each with a cause |
| §RVT-LEVELS (0009) · §RVT-FROM-2D (+ §RVT-FIND-LAYERS) | storeys and grids of five models · what the 2D lane found |
| §RVT-UPSTREAM-STUDY · §RVT-UPSTREAM-2547 · §RVT-HEAD-CAF4E529 | how the maintainer works; our report and his answer |
| §RVT-LOST-28 | none of the 28 was lost by the pin move; seams, shifted stair ids, Revit's own figures |
| §RVT-REFUSE-AFTER-MERGE | a merged model's refused shapes are refused too (#4373) |
| §RVT-RULED-OPEN-EDGE (0012) · §RVT-PLANE-EDGE-LIMIT (0013) | the roof drawn · 15 bodies, a rounding limit |
| §RVT-AFTER-PATCH · §RVT-FACTS-DB | one command after a patch; one results table an output, PASS 9 of 9 |
| §RVT-RECORD-INDEX · §RVT-INDEX-LIGHT | the record index: 0.6 s a shape; the copy-free form 142 MB, 22 s |
| §RVT-POINT-NORMALS (0014) · §RVT-DOWNSTREAM | 26 of 26 right · Rodeo (AGPL) patches the same fault: ideas only |
| §RVT-RING-JOIN · §RVT-RING-WIDE (0015) | the trial; then 88 newly right, lost 0, Jebel's boxes 219 → 163 |
| §RVT-ROOM-FIGURE (+ step 2) | rule RF; the "lost" room was made right; Jebel's 16 rooms are not a reader gap |
