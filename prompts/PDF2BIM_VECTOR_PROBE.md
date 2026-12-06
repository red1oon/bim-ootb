# ⚠ DO NOT REMOVE — PDF2BIM: 2D drawings (vector PDF, scanned PDF, published floor plans) → DXF → Modeller → IFC/DB. Spec first, extract only, read the log after every run.

> **MASTER copy** (bim-ootb). bim-compiler holds a copy (`prompts/PDF2BIM_VECTOR_PROBE.md`): edit here, then re-copy. The reader's paths (`scripts/pdf2bim/`, `types/`) and the archive are **bim-compiler** paths; `modeller/` paths are bim-ootb.
> Compacted 2026-12-06 (owner: *"consolidate and compact it removing stale"*). This file is now the current summary only. The full evidence trail §1-§63 (unedited, what code headers such as `# Implementing PDF2BIM_VECTOR_PROBE.md §58.3` cite) is in bim-compiler **`prompts/archive/PDF2BIM_VECTOR_PROBE_full_before_consolidation_2026-11-25.md`**: a `§N` citation resolves there. Never renumber it; new work continues at **§64** in this file.

## ▶▶ RESUME HERE — call sign **'resume 2D'**

**The idea in one line:** a drawing prints its own answers (words, dimensions, areas, pitch). The reader **measures independently and compares** against them. A dimension nobody prints gets a **registry default with a stated source**. The Modeller (bim-ootb) turns the result into a 3D model.

### The German house: done (2026-11-25)
A **scanned 4-page German house plan set ("DE-1", 200 dpi: title, views + section, ground floor, upper floor)** becomes a complete 3D model with **one command** and no hand tracing:

`scan2dxf.py` (34 steps) → 7 standard DXF sheets → Modeller (gate **qualifies, 0 blocking**) → Viewer DB (**page witness 10 / 10, Convert 94 inserts, 0 errors**).

What the model contains, each item measured from the scan or a stated default:

| Part | How it got there |
|---|---|
| Walls, both storeys, incl. walls only the upper plan shows | traced from the ink; the upper plan says where to look on the lower scan (§51) |
| Openings with library families, corner windows, the entrance door + side light | measured jamb to jamb, sized to DIN 4172 / 18101 where the scan is unclear (§43.16, §43.21, §48, §53) |
| 9 sanitary fixtures, glass that renders see-through | from the plan marks; glass style taken from a real extracted IFC (§52) |
| Stair (15 treads, rise 178.4 mm vs printed 179) + stairwell hole | the stair rule (§50) |
| **Open void over the hall ("LUFTRAUM")** 3.40 x 2.25 m | the printed word found, the cell walked to its nearest lines, checked against the section's printed 2.25: **2.253, PASS** (§58.3) |
| **Guard wall at the void's edge** 180 mm, top 3.75 m | next line beyond the void; top read once from the owner's screenshot into the type file (§63) |
| **Two gable walls, each with a 0.47 x 0.56 m window** | the roof sheet draws them; window size = this house's own (§59.5) |
| **Roof at 22°**, eaves **0.75 m** past the walls | pitch printed `22 GRAD` = model 22.00°; the printed `-30` answered: it is the eave's 0.30 m drop (measured 0.305), not the overhang (§59.1, §63) |

**Public proof (2026-12-07):** the 7 DE-1 sheets, sanitised (geometry + drawing marks only, no names / addresses / title block), are in bim-ootb `samples/german_house_scan/` with a how-to-prove guide; the page witness on those exact files with the published library: `§RESULT judged=12 fails=0 PASS` (Convert 94 / 33 / 33). The scan itself stays private (owner allows test-bed use).

Every importer change was checked on the **real Modeller page with the live library**, not only by unit witnesses. The library is live at `3dcb16af81b1` (204 / 204 shards verified).

### Also done
- **Vector PDF** (a low-cost single-storey house set): live in the Modeller as *"Open 2D drawings from PDF drawing"* (§1-§42; bim-ootb `modeller/pdf2dxf/`).
- **One maker's catalogue (Hartl Haus, public)**: 135 plan images / 72 house pages harvested. The plan reader judges 22 plans at **2.15 % median room-area error** (falsifier 55.8 %). House pages: roof form 72/72, net area 72/72, pitch 63/72 printed (§57, §60).
- **German house type in the Modeller registry** (`modeller/element_defaults.json`): overhang 0.5 m, pitch 22°, wall height 2.63, slab 0.225, gable window 0.47 x 0.56; 102 keys, none PLANNED. Precedence: drawing `@DEFAULT` > editor > type > base (§61, §62).
- **Reserved words** `types/reserved_words.json`: LUFTRAUM (slab void), DACHNEIGUNG (`<n> GRAD`) (§58, §59.1).

### Next: the catalogue boost (R1-R7)
DE-1 proved the chain on one house **with sections**. Most real inputs are **floor plans only**. The 72-house catalogue prints room areas, opening sizes, roof form and pitch: a Rosetta set to give plan-only inputs a scale, a roof and a complete house. Each step: witness claim + falsifier written before code.

| # | Goal | Witness → falsifier |
|---|---|---|
| **R1** | **A scale for every plan** (113 / 135 now INCONCLUSIVE): from the printed `<w>/<h>` cm opening labels vs measured gaps (≥ 3 agreeing pairs) | room-area error in the 2.2 % band; **shuffled labels must NOT be accepted** (run it before wiring, §57.2) |
| **R2** | Join each plan to its house page | sum of room areas vs printed net area within 3 %; a wrong page fails |
| **R3** | Footprint classes (rectangle / L / T / other) | counts per class → which roof templates are needed |
| **R4** | Register the storeys by the stair outline | outline overlap; shifted 1 m must fail |
| **R5** | **Plan-only house end to end** (after R1-R3) | a catalogue plan converts, every non-drawn dimension shows a yellow default row, page witness passes |
| **R6** | Second maker pilot, ~20 houses (`fertighaus.de`, robots.txt allows `/haeuser/`) | judged vs INCONCLUSIVE with reasons; do 22° and 0.5 m hold |
| **R7** | Constants into type templates; importer hip roofs | a second drawing style = a template entry, not code |

### Open items (stated, not blocking)
- DE-1: right eave measures 0.19 m shorter than the left (the larger is used); fascia hook and guard handrail not modelled; chimney measured but the importer has no chimney body (§55.2); sill heights (`BRH`) need a 300-400 dpi rescan from the owner.
- Convention evidence: overhang 0.5 m = forum practice (LOW), pitch 22° = one maker (MEDIUM); no citable convention for storey height, knee wall, gable window. R6 is the test.

### How to run
- **Reader** (this repo): `python3 -P scripts/pdf2bim/scan2dxf.py ~/Projects/DeutchesHaus/source/<scan>.pdf <out>` (~7 min). Read `<out>/logs/NN_*.log` (`§SCAN_STEP`, `§VOID_*`, `§EAVE_*`, `§RASTER_EMIT_*`).
- **Convert + DB** (bim-ootb, in a `/tmp/wt-*` worktree on `origin/main`, `ln -s ~/bim-ootb/node_modules`): `NODE_PATH=~/bim-compiler/node_modules SCAN_SET_DIR=<out>/std SCAN_DB_OUT=<file.db> node modeller/tests/witness_dxf_scan_set_page.js` (add `SCAN_LIB_DIR=<lib/>` for a local library). **Run it before merging any importer change.**
- **Importer regression:** `modeller/tests/run_all_witnesses.js` on base and on the change; diff per-witness statuses (only the new witness may differ). Importer change ⇒ bump `modeller/modules.json` cacheVersion + `gen_manifest.js --write modeller`.
- **Catalogue:** `hartl_harvest.py` (1 request / 2 s, generic client), `hartl_pages.py`, `hartl_rosetta.py <plan.png>`, `hartl_batch.py <dir> <run> [<prev>]`.
- **Where:** reader = bim-compiler `scripts/pdf2bim/` + this file; importer, registry, witnesses = bim-ootb `modeller/` + lane file `prompts/DXF2BIM_MODELLER_LANE.md` (§L44-§L51 are DE-1's importer side).
- **Private data, never committed, no client or contact names in any diff:** `~/Projects/DeutchesHaus/` (`source/` scan, `model/` current sheets + Viewer DB with every earlier version kept as `*_before_*`, `sessions/s47-s56/`), `~/Projects/HartlHaus/`.

### Method rules (learned in this lane)
1. Extract or measure, never invent. An unread value is a registry default whose row names its kind (stated / nearest occurrence / common sense) and source.
2. A witness must be able to fail (INCONCLUSIVE / VACUOUS / falsifier). A consensus over many pairings needs the shuffled-value run first (§57.2: shuffled labels were accepted on 22 plans).
3. Compare printed answer vs measured geometry; never tune the measurement to the answer.
4. The real Modeller page decides importer changes (unit witnesses passed once while the page refused, §L50). One owner per responsibility.
5. OCR at 200 dpi cannot read dimension text or triangle level marks reliably: use geometry, or read the value once from an owner screenshot into a type file with its source.
6. Defaults live only in the registry; a derived value (the eave drop) is not a key.
7. Read the `§` log after every run; a full witness-set status diff beats "my witness passed".

### Where to read in the evidence trail (archive file above)
Vector lane §1-§42 · scanned path §43-§56 (one command §44, Modeller §46, stair §50, stacked walls §51, owner's walks §52-§53, defaults §54, chimney §55) · catalogue + conventions §57, §57.2, §60-§62 · void / roof / gable / eave §58-§59.5, §63.
