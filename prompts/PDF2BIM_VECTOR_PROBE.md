# ⚠ DO NOT REMOVE — PDF2BIM: 2D drawings (vector PDF, scanned PDF, published floor plans) → DXF → Modeller → IFC/DB. Spec first, extract only, read the log after every run.

> **MASTER copy** (bim-ootb). bim-compiler holds a copy (`prompts/PDF2BIM_VECTOR_PROBE.md`): edit here, then re-copy. The reader's paths (`scripts/pdf2bim/`, `types/`) and the archive are **bim-compiler** paths; `modeller/` paths are bim-ootb.
> Compacted 2026-12-06 (owner: *"consolidate and compact it removing stale"*). This file is now the current summary only. The full evidence trail §1-§63 (unedited, what code headers such as `# Implementing PDF2BIM_VECTOR_PROBE.md §58.3` cite) is in bim-compiler **`prompts/archive/PDF2BIM_VECTOR_PROBE_full_before_consolidation_2026-11-25.md`**: a `§N` citation resolves there. Never renumber it; new work continues at **§64** in this file.

## ▶▶ RESUME HERE — call sign **'resume 2D'**

### ▶ START HERE (session closed 2026-12-09 night: §82.1 (b2)+(b3) + DXF2BIM §L56; before: §D118 phase 1, §82.1 (a) + DXF2BIM §L55 merged, §82.1 (b) spec; earlier §77-§82.0b + DXF2BIM §D116-§D118; this box is current, the text below is the record)
**▶ NEXT SESSION, in this order (each spec-first, witnesses before code):**
1. ~~DXF2BIM §D118 phase 1~~ **DONE 2026-12-09** (DXF2BIM_ARCHITECT_REVIEW.md §D118 RESULT: W-LAYERS-SAME / PICK / RULES PASS, runner no new FAIL vs main, DE-1 12 / 0, Compact 56 10 / 0 + walk 7 / 0). `catalogue_emit.py` now takes its values from `dxf2defaults.js`; W-NO-LAUNDER also catches that and stays RED until §82.1. Phase 2 (the editor) is DXF2BIM's, not this lane's.
2. **PDF2BIM §82.1 (a) DONE 2026-12-09** (catalogue writer plan + roof only; Modeller plan-only path DXF2BIM §L55; Compact 56 11 / 0 yellow, blind 4 of 8 unchanged, DE-1 12 / 0). **(b) `raster_emit.py`: (b1) DONE + APPLIED 2026-12-09 (§82.1 (b1) RESULT + (b1 apply) RESULT): 13 windows take their measured heights (9 OG 1200 → 1260, 3 EG "Fenstertüren" → windows at BRH 1020 / 1260, garage 1260 window → 1010 at its measured sill); families CL020; library `5db3829800d9` LIVE (owner flipped 2026-12-09; was `3dcb16af81b1`), W-LIB-PUB 4 / 4, page 12 / 0 on the live URL; public `samples/german_house_scan` elevations replaced. **(b2) + (b3) DONE 2026-12-09** (§82.1 (b2)+(b3) RESULT: 3 windows sill-only → `window.height` yellow via DXF2BIM §L56, no-section fallback removed; W-S82b2 6 / 0, W-L56 9 / 0, DE-1 page 12 / 0; W-NO-LAUNDER now names only the garage S1010's 2 keys). NEXT: §82.2: an opening's KIND is inferred (evidence → method → type convention → yellow, user switches); the Modeller must read `A-DOOR-DFLT` first.** W-NO-LAUNDER still RED for it.
3. **§D118 phase 3 evidence** from this lane (Bien-Zenker knee wall + 2.21 m door heads, pitch basis citing both makers, §82.0b).
4. **§82**: open-plan room boundary from the plan's printed areas, ring on `A-AREA-DFLT`, yellow on import (owner 2026-12-09: *"Go for best guess and let user edit to their confidence"*).
5. **Walk the German house WITH rooms** (owner 2026-12-09: *"Has MEP Walking been used on the German house?"*). Measured: DE-1 was walked once (§66.1, 2026-12-07): it found and fixed a walker bug (#3794) but **placed 0** (PLB 8 / ELEC 42 provisional, ACMV refused, FP 5 provisional) because the house had no rooms. M1 (German room words) and M2 (`A-AREA` ring → IfcSpace, §L52) were then built and used ONLY on Bien-Zenker (Compact 56 / 60 / 45 / 42, ambience 110: PLB and ELEC placed). **DE-1 was never re-walked, and it still cannot be:** `raster_emit.py` writes no `A-AREA` ring and the public `samples/german_house_scan/plan_eg.dxf` / `plan_og.dxf` hold 0 `A-AREA` entities. Next: DE-1's printed room names + areas → named rings on `A-AREA` (the §75 rule, two storeys), then the walk with `WALK_DB`; open from §66.1: whether PLB uses DE-1's 9 drawn sanitary fixtures or places its own beside them.
6. Open regressions found by DXF2BIM §D116.1 (not this lane's, listed so they are not lost): shed wall edit (since `57974f972`), 4 left-out pre-filled shed bodies (since §D115 item 3), impact ranking (since `1f6e28f38`), yellow-list docs page (FIXED and PUBLISHED 2026-12-09: master BIMCompiler #1702, live via `safe_gh_deploy.sh` with the gitignored `glassbowl_data.db` copied in first, as `DOCS_DEPLOY_POLICY.md` §Known guard trip says; guard PASS 1125 = 1125, canaries 200), stale A11a / E2 / edefaults E1 counts. **Shed check 2026-12-09:** after §D118 + §L55 every shed-set witness has the same status AND the same first failing line as main (the 8 shed reds above are pre-existing, not ours).
**State:** 1 of 8 unseen bungalows passes all bars, 4 of 8 convert end to end (compact 42 / 45 / 60, ambience 110). The rules are hardened (DXF2BIM §D117: types thin, building facts only, one resolver, no laundering, runner needs the shed set). Unmerged on purpose: bim-compiler `pdf2bim/s77-resolution`, `pdf2bim/s80-pier-NOT-MERGED` (each failed its bar).
**Next, in order (§76 causes; spec before code, one cause at a time):**
1. ~~Resolution rule~~ **§77: tried, FAILED its bar, not merged; it is not what blocks the houses** (0 of 8 still pass; the gates block on walls / roof / door sizes).
2. **Openings the importer cannot host:** §78 (an opening takes its wall line's faces) + §79 (one-slope gable wall §L54, jamb trim): **4 of 8 convert end to end (compact 42 / 45 / 60, ambience 110), compact 60 passes all bars.** Left: ambience 77 / 209 (openings with no wall on one side, printed head 2.71 above the default wall 2.63, a misread 7.21 m window).
2b. **Room naming:** the misses are open-plan splits (§81). Owner 2026-12-09: best guess + yellow, the user edits → **§82** (boundary from the plan's printed areas, rooms on `A-AREA-DFLT`, yellow on import).
3. **Inside / outside on courtyard plans** (ambience 209).
Then re-run the 8 (no longer blind) and keep a fresh sample for the next real test (method rule 10).
**Before deciding how an unstated value is handled (§81.1):** read bim-ootb `prompts/DXF2BIM_ARRANGE.md` (Behaviour 1-7: yellow effective markings, the user accepts) and `DXF2BIM_ARCHITECT_REVIEW.md` §D108 / §D114 / §D115: the answer is a best guess with its basis, YELLOW, never an owner question. Importer checks run `run_all_witnesses.js` WITH `SHED_RAW_DIR=~/Videos/dxf2bim_film_work/why/raw` (without it 9 witnesses skip).
**Re-run (private, outputs never committed; make fresh `/tmp/wt-*` worktrees of both repos and symlink `node_modules` into the bim-ootb one):**
- the eight: `~/Projects/BienZenker/blind/emit_all.sh <bc wt> <ootb wt>` → `stage36.sh <bc wt> <ootb wt> <scratch>` → `node judge.js <ootb wt> ~/Projects/BienZenker/blind`
- Compact 56 (must stay green: page 10 / 0, rooms 6 of 8): `~/Projects/BienZenker/runs/s74/run.sh <bc wt> <ootb wt> <scratch>`, then `witness_dw_house_rooms_walk.js` with `WALK_DB`
- German house guard: page witness on `samples/german_house_scan` WITH `SCAN_EXPECT_FIXTURES=9 SCAN_EXPECT_STAIR=1` (12 / 0, Convert 94 / 33 / 33; without them it judges 10)
**Standing facts:** catalogue door / window sizes are NOT published (the live Modeller cannot convert these houses); an `@ACCEPT` comes only from a caller file (owner delegated 2026-12-08), covering grid / dimension codes; `Accept all` in the Modeller can turn a blocked house set into a door-only `qualifies` (§73, unfixed); publishing the sizes and Hartl wait until §76 passes.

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

### Next: GO HORIZONTAL: an abstraction layer over 3 drawing offices, not deeper on one (owner 2026-12-07: *"Go with your advice. Those that we cannot obtain, we leave it first."*; H0-H2 DONE, H3 parked; ▶ NEXT = R5, see the box below)
**Why (the insight, keep it):** an abstraction layer cannot be built from ONE source. With Hartl alone every reader constant looks universal: the `<w>/<h>` cm opening labels, `xx,xx m²` areas, solid black walls, the storey words, the page's "Hausdetails" fields. Only a 2nd and 3rd maker show which constants are a STYLE (template data) and which are GENERAL (code). Going deeper on Hartl now means fitting one maker's habits: the next deep fix (corner windows, 58 / 122 footprints INCONCLUSIVE, §64.2a) must first be checked against another maker's drawings. It also serves the end product: the plan-only house (R5) fills pitch / overhang from defaults whose evidence is ONE maker (22°) or forum practice (0.5 m); three makers make them conventions with sources (that was R6).
**The measure of success (R7, now the headline witness):** a new source costs **template entries, not code lines**. Each pilot reports `code lines changed` vs `template entries added`, plus the same per-source witnesses (W-S57b room-area band + falsifier, W-S64a opening-scale falsifiers). Zero code lines = the abstraction holds; code lines = the layer is wrong, fix the layer, not the source.

**Sources (researched 2026-12-07: one sample house page per source opened, nothing harvested; V = verified on a page):**
| Source | What it prints | Access | Role |
|---|---|---|---|
| **Hartl Haus (DE)** https://www.hartlhaus.de/alle-hauser.html, 72 houses / 135 plans | room areas + `w/h` openings on the image, sometimes overall size; page: net area DIN 277, roof form, pitch (§57, §60) | harvested, private `~/Projects/HartlHaus/` | source 1, the reference |
| **Bien-Zenker (DE)** https://www.bien-zenker.de/haeuser/, 217 houses | page: room areas (text), net area DIN 277, Dachform, Dachneigung, footprint (V on `/haeuser/bungalow/compact-42.html`); whether the IMAGE prints `w/h` / areas NOT yet checked | robots.txt blocks only `/typo3/` (V); no ToS found | **source 2 first**: same language and fields, different office = the cheapest test of the layer |
| **Archon+ (PL)** https://www.archon.pl/projekty-domow, 3,244 designs | image: `w/h` openings (80/230, 220/140 …) + dimension chains + overall size, numbered rooms; page: room-area table, roof pitch (V on `projekt-dom-w-bakopach-g2e-mbb9288266b05e`); 853 px GIF with a diagonal watermark | robots.txt allows project pages (V); **ToS not found** (/regulamin 404) | **source 3**: other country / language / numbering; its dimension chains are a 2nd INDEPENDENT scale to check R1 against. ⛔ ToS must be settled before bulk use |
| Swiss Dwellings v3 https://zenodo.org/records/7788422, CC BY 4.0, ~45k apartments | exact WKT geometry in metres (walls, openings, rooms); prints nothing | open | later: render to a known style = a ground-truth bench (R3 has no ground truth today) |
| fertighaus.de (portal, >300 makers) | page: Wohnfläche, roof, outer size; 640 x 480 images, no room areas | `/haeuser/` allowed | weak for measuring; roof / footprint statistics at most |
| ✗ Extradom (PL) | rich | **ToS §14.10 forbids scraping / TDM** | skip |
| ✗ ceskestavby.cz (CZ) | — | **robots.txt `Disallow: /` for generic bots** | skip |
| ✗ CubiCasa5K (FI) | — | **CC BY-NC-SA (non-commercial)** | skip unless the owner says the use is non-commercial |
| ✗ Okal (DE) | dimensioned plans behind a login | — | skip |
No usable NL / FR / Scandinavian catalogue was found.

**Order (each step: spec + witness + falsifier before code, as always):**
| # | Step | Witness |
|---|---|---|
| **H0** | ✅ DONE 2026-12-07 (§64.1 RESULT): R1 falsifiers PASS, accuracy FAIL, default OFF. Scale stays the shared problem of plan-only sources → Archon's dimension chains (H3) are the second, independent scale route | the §64.3 rows |
| **H1** | ✅ DONE 2026-12-07 (§65 RESULT): `scripts/pdf2bim/types/plan_styles.json` (entries `hartl`, `bienzenker`: overall-size grammar, area-label grammar, opening unit rule); resolution = ONE generic rule (`hartl_common.normalize`: cap > 3300 px wide, resample to a 16 px wall when outside 3..31 px); `--style=<entry>` | W-S65a PASS: Hartl 135 / 135 logs byte-identical, footprints equal |
| **H2** | ✅ DONE 2026-12-07 (§65 RESULT): 20 Bien-Zenker houses / 33 plans; page block 20 / 20; plans judged 27 / 33 but room areas **8.1 % median (FAIL)**, diagnosed as ROOM TRACING, not scale; the page room list = a clean answer key (73 % of plan labels found on it, 0 % on another house's page) | W-S65b PASS, W-S65c FAIL (band) / PASS (page copy), W-S65d 0 rotation mismatches |
| **H3** | ⛔ PARKED (owner: "those that we cannot obtain, we leave it first"): Archon's terms of use not found. Resume only when the owner says they are known | — |
| **H4** | Back to depth with 3 styles: corner windows (§64.2a), R2 page join, R4 storeys, R5 plan-only house end to end | each fix witnessed on all three sources |

**Owner answers 2026-12-07:** (1) horizontal = yes, in this order; (2) Archon = leave until obtainable.

**▶ NEXT, stated by the owner's own question 2026-12-07** (*"Are such material helping in our overall 2D conversion?"*): **only indirectly so far.** The catalogue gives the conversion a scale route for plan-only inputs, a measuring test on drawings the reader was not built on, defaults with sources (pitch, roof form, knee wall) and roof-template counts. But the catalogue reader only MEASURES (`hartl_rosetta.py` writes JSON, no DXF), and no catalogue plan has reached the Modeller. **So stop widening; prove the material in the conversion:** (a) **R5**: one Hartl + one Bien-Zenker plan → DXF → Modeller → Viewer DB, every non-drawn value a yellow default row, page witness passes (first find out whether `scan2dxf.py` can take a single marketing plan, or what the shortest emit path is: not tried); (b) the room-tracing fault Bien-Zenker exposed (§65 RESULT: rooms off both ways in 11 of 24 plans, 18 labels in no room) is a reader defect that R5 will hit too; (c) the two-maker defaults (pitch, knee wall) into the registry with sources. A third drawing office only if R5 shows a gap more styles would close. **Owner 2026-12-07: "Yes and MEP walker test too"** → §66: MEP walker test DONE on DE-1 (walker bug fixed, bim-ootb #3794); **M1 DONE 2026-12-07 (§67 RESULT), M2 DONE (bim-ootb DXF2BIM §L52: a named ring on `A-AREA` is a room; the walker places into it)**; **T1 built, band NOT met (§68 RESULT)**; R5a slice (a) built; **§71: German closing rules tried, the strip fix puts Hartl at W2 90.6 % (Bien-Zenker 75.5 %)**; **§72: the combined opening set built (Bien-Zenker W3 PASS, Hartl FAIL 66 vs 69)**; **§73-§74: R5a DONE for one house: Bien-Zenker Compact 56 converts to the Viewer (11 doors, 7 windows, 27 walls, slab, roof; page 10 / 0, local parts library)**; **§75: R5b DONE: 8 named rooms, the walker places into them (PLB 6, ELEC 47, ACMV 9)**. **§76 BLIND TEST: the chain is NOT general yet: 0 of 8 unseen bungalows pass** (1 converts end to end). ▶ NEXT = the §76 causes in order: (1) the resolution rule, (2) openings the importer cannot host, (3) inside / outside on courtyard plans; then re-run §76's `~/Projects/BienZenker/blind/` scripts. Publishing and Hartl wait (German room words, rooms → IfcSpace in the importer, BZ room tracing, catalogue wall tracer + emitter adapter, walk the converted catalogue houses).

**Catalogue status (R1-R7, the earlier plan; still the depth items for H4):**
| # | Goal | Status |
|---|---|---|
| **R1** | Scale from the printed `<w>/<h>` cm opening labels | §64.1 built, **§64.1 RESULT: falsifiers PASS (real signal), accuracy FAIL → stays OFF (`--openings` opt-in).** Judged 22 → 69 plans with it, but the 50 new ones read a 3.48 % median room error (bar ≤ 3 %) with named gross misses, and on the overall path's plans it disagrees on 5 of 18, twice where the overall scale is the right one. Kept as an ALARM: it caught Classic 192 W's wrong overall scale (rooms −45 %). Next for R1 = H3 (Archon's dimension chains as an independent check), not more tuning on Hartl |
| **R2** | Join each plan to its house page (Σ room areas vs net area ≤ 3 %) | not started |
| **R3** | Footprint classes | §64.2 built (`hartl_footprint.py`), instrument PASS 8 shapes x 2 rotations, 0 rotation mismatches on 122 plans; run f2: **53 classed (RECT 36, U 3, T 3, L 2, Z 1, OTHER 8), 11 UNSTABLE, 58 INCONCLUSIVE LEAK (corner windows)**; 28 houses with a classed ground plan, RECT x Satteldach 12 the largest cell |
| **R4** | Storeys registered by the stair outline | not started |
| **R5** | Plan-only house end to end | **▶ the next step** (box above) |
| **R6** | Second maker pilot | ✅ = H2 (Bien-Zenker); Archon parked |
| **R7** | Constants into type templates | ✅ = H1; score in §65 RESULT (the real zero-code test = a 3rd office) |

### Open items (stated, not blocking)
- DE-1: right eave measures 0.19 m shorter than the left (the larger is used); fascia hook and guard handrail not modelled; chimney measured but the importer has no chimney body (§55.2); sill heights (`BRH`) need a 300-400 dpi rescan from the owner.
- Convention evidence: overhang 0.5 m = forum practice (LOW), pitch 22° = one maker (MEDIUM); no citable convention for storey height, knee wall, gable window. H2 / H3 are the test.
- Hartl corner windows: a wall line with one end cannot be bridged, the outside floods a room (§64.2a); fix in H4 after checking how makers 2 / 3 draw them.

### How to run
- **Reader** (this repo): `python3 -P scripts/pdf2bim/scan2dxf.py ~/Projects/DeutchesHaus/source/<scan>.pdf <out>` (~7 min). Read `<out>/logs/NN_*.log` (`§SCAN_STEP`, `§VOID_*`, `§EAVE_*`, `§RASTER_EMIT_*`).
- **Convert + DB** (bim-ootb, in a `/tmp/wt-*` worktree on `origin/main`, `ln -s ~/bim-ootb/node_modules`): `NODE_PATH=~/bim-compiler/node_modules SCAN_SET_DIR=<out>/std SCAN_DB_OUT=<file.db> node modeller/tests/witness_dxf_scan_set_page.js` (add `SCAN_LIB_DIR=<lib/>` for a local library). **Run it before merging any importer change.**
- **Importer regression:** `modeller/tests/run_all_witnesses.js` on base and on the change; diff per-witness statuses (only the new witness may differ). Importer change ⇒ bump `modeller/modules.json` cacheVersion + `gen_manifest.js --write modeller`.
- **Catalogue:** `hartl_harvest.py` / `bz_harvest.py <dir> [20]` (1 request / 2 s, generic client), `hartl_pages.py`, `hartl_rosetta.py <plan.png> [--openings]`, `hartl_batch.py <dir> <run> [<prev>] [--openings]` (logs `§HB_W-S64a*`, `§HB_W-S64b`), `hartl_footprint.py --selftest | <plan> | --batch <dir> <out>` (`§HF_*`); shared helpers `hartl_common.py`. Any reader / batch takes `--style=<plan_styles.json entry>` (default `hartl`). Runs: `~/Projects/HartlHaus/runs/` (r1-r5 §57, r6-r8 §64 R1, f1-f3 §64 R3, r9 / f4 §65 regression), `~/Projects/BienZenker/runs/` (b2 reader, bf1 footprints; `harvest2.log`). Code branch: bim-compiler `pdf2bim/r1-r3-catalogue`.
- **Catalogue plan → sheets (§73):** `BIM_OOTB=<bim-ootb worktree> python3 -P catalogue_emit.py <harvest dir> <plan file> <out> --style=<entry> [--key=<answer key>]` (single-storey, gable roof only), then the page witness with `SCAN_CATALOGUE=1 SCAN_SET_DIR=<out>/std` (`§CE_*`, `§GATE-ROWS`, `§GATE-DEFECT`). The whole chain for Compact 56 incl. the local parts library: `~/Projects/BienZenker/runs/s74/run.sh <bim-compiler wt> <bim-ootb wt> <scratch dir>` (private).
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
8. **A second source before a deep fix.** One source makes every constant look universal; a fix that only one drawing office needs is fitting, not reading (2026-12-07, §64 / H0-H4).
10. **A blind sample before 'done'.** §73-§75 passed on one house and failed on 8 of 8 unseen ones (§76).
9. **An instrument witness runs before the count.** R3's synthetic shapes failed three times before any plan was classed (§64.2a); a count from an untested instrument is not data.

### Where to read in the evidence trail (archive file above)
Catalogue boost R1 / R3: **§64**; horizontal (style template, Bien-Zenker): **§65**; R5 design + MEP walker test: **§66**; German room words: **§67**; Bien-Zenker room tracing: **§68**; what R5a must emit: **§69**; wall tracer: **§70**; German closing rules on it: **§71**; combined opening set: **§72**; one catalogue plan to sheets: **§73**; that house converted: **§74**; its rooms + walk: **§75**; the blind test: **§76**, all in THIS file. Vector lane §1-§42 · scanned path §43-§56 (one command §44, Modeller §46, stair §50, stacked walls §51, owner's walks §52-§53, defaults §54, chimney §55) · catalogue + conventions §57, §57.2, §60-§62 · void / roof / gable / eave §58-§59.5, §63.

---

## §64 SPEC — CATALOGUE BOOST R1 (A SCALE FROM THE PRINTED OPENING SIZES) + R3 (FOOTPRINT CLASSES) (owner 2026-12-07: *"Yes."* to "start R1 and R3, spec first, with the shuffled-label falsifier before any code is wired in"; source = Hartl Haus public catalogue https://www.hartlhaus.de/alle-hauser.html, private copy `~/Projects/HartlHaus/`, never committed)

### §64.0 Measured first (2026-12-07; probes in a session scratchpad, not shipped; nothing typed from a plan)
- **What a plan prints for an opening:** `<width>` over `<height>` in cm, stacked with a fraction stroke that runs as a leader to the opening's centre, outside the wall (e.g. `141` / `85`). On a horizontal wall the label reads rotated 90°, on a vertical wall upright; the entrance door sometimes prints one line `90/203`. Ambition 100 P prints **no overall size at all** but 10 opening labels, all 10 OCR'd right (rotated passes included).
- **The opening is a gap in the wall mask** (the existing `opening3` wall mask: thin glazing / leader strokes are removed). From the label, march perpendicular to its fraction stroke until the first wall band that has ink on both sides of the stroke's along-coordinate and none on it; the gap = the run between those two ink ends, median over the band's columns. The gap's centre sits on the stroke within -0.2 .. -2.5 px on every probed label (the label is centred on its opening): the pairing is **positional, one gap per label**, no value is used to choose it.
- **Calibration on the 21 plans the overall-size path already judges (r2), ratio = gap_m / printed width_m with the r2 scale:** 160 labels; per plan the ratios form one tight cluster (e.g. Ambition 129 W 0.978..0.998 x 8, Avantgarde 113 F 0.992..1.035 x 9, Elegance 128 W 0.971..0.996 x 10), median over all 1.02; outliers are gaps spanning two adjacent windows (ratio ~2, ~3.7, ~4: a mullion thinner than 3 px is removed with the glazing). Spread inside a cluster is ±1 px of quantisation (an 81 cm window is ~33 px at 40 px/m: 1 px = 3 %).
- **Finding: Classic 192 W (EG):** all 10 labels agree at ratio **0.73 (0.722..0.747)**, i.e. the overall-size scale is 37 % too large; r2's own room comparison on that plan reads **-45 % median** (the plan was "judged" but wrong). The opening labels are an independent source that catches a wrong overall scale.

### §64.1 R1 rule (`hartl_rosetta.py`, flag `--openings`, default OFF until §64.3 passes)
1. **READ** opening labels: OCR passes at 0° / 90° CW / 90° CCW x (grey page, cut 200); integer tokens of 2-3 digits; a label = token A with token B directly below it in the same pass (x-centres within 1.5 line heights, B's top 0.8..2.6 line heights below A's top) → width = A cm, height = B cm; plus one-line `w/h` tokens. Deduped by page position (8 px). Plausible width 40..400 cm (DIN 4172 / 18101 range covers 50..300; the band is wide on purpose, logged). Area labels (`xx,xx`) never match (integers only).
2. **MEASURE** each label's gap as in §64.0; a label whose stroke lands on ink, or whose gap centre is off the stroke by more than 25 % of the gap, is logged `§HR_OPEN_MISS` and not used.
3. **Per label** s_i = gap_px / width_m. **Consensus:** clusters of s within ±4 % of a seed (the measured ±1 px spread plus margin); support = distinct labels; the plausibility band of §57.2 (wall thickness 0.115..0.50 m) applies first. Accept the top cluster when support ≥ 3 AND every rival cluster (> 5 % away) has lower support; scale = the cluster median. Each pair logged `§HR_OPEN_PAIR`, the result `§HR_OPEN_SCALE support= spread= rivals=`.
4. **Precedence:** overall-size scale first (unchanged). The opening scale is used when the overall path gives none. When BOTH exist they are compared, `§HR_SCALE_XCHECK overall= openings= diff=`: agreement ≤ 4 % keeps the overall verdict; a disagreement > 4 % makes the plan **INCONCLUSIVE `two scale sources disagree`**, with the room comparison logged under both scales as a diagnostic only. **The room areas never choose a scale** (§57.2 lesson: that is selecting on the answer).

### §64.2 R3 rule (`hartl_footprint.py`, scale-free; one plan → `§HF_JSON`)
Silhouette = the house wall pieces (same ≥ 3 % rule), closed and hole-filled (the §57.2 silhouette). Resampled to a grid of cell b = 2 x the measured wall thickness px (a cell is in when ≥ 50 % filled). **Notches** = connected regions of (grid bbox − silhouette) that touch the bbox edge, ignored when smaller than 2 cells on either side (~1 m at a 0.25 m wall: below a roof-template decision). Classes: **RECT** 0 notches; **L** 1 notch touching two adjacent edges (a corner); **U** 1 notch touching one edge; **T** 2 corner notches sharing one edge; **Z** 2 corner notches at opposite corners; **OTHER** anything else (count logged). Join to the house page (`pages_index.json`: roof form, pitch) → table footprint class x roof form.

### §64.3 Witnesses (written before code; each can fail)
| # | Claim | Falsifier / fail condition |
|---|---|---|
| **W-S64a** | R1 on the 21 overall-judged plans: opening scale exists and agrees ≤ 4 % with the overall scale on ≥ 15; every disagreement is listed with its r2 room error | the same pairing with values **shuffled among the plan's own labels** (plans where the shuffle changes < half the values = VACUOUS, counted apart) and with **another plan's label values**: a falsifier acceptance whose scale differs > 4 % from the real one is a FALSE accept; false accepts must be ≤ 1/4 of the real acceptances, else R1 FAILS like §57.2 and stays off |
| **W-S64b** | plans newly judged by the opening scale: single-label room error median ≤ 3 % and ≥ 50 % of rooms within 5 % (the W-S57b band) | a median above 5 % = the opening scale is wrong, R1 stays off |
| **W-S64c** | regression: with `--openings` off the run equals r5 (verdicts + errors) | any change = FAIL |
| **W-S64d** | R3 instrument: synthetic RECT / L / U / T / Z (+ a 1-cell bump that must stay RECT) classify right; every plan rotated 90° gets the same class | a synthetic misclass or a rotation mismatch = instrument FAIL; plans whose class changes between b and 1.5 b are `UNSTABLE`, listed, not counted |
| **W-S64e** | R3 over the set: counts per class and class x roof form; INCONCLUSIVE with reason when no silhouette | VACUOUS if every plan is OTHER or INCONCLUSIVE |

### §64.2a R3 rule AMENDED by its own instrument witness before any count was taken (2026-12-07; W-S64d is what failed, each fix is a stated rule, none reads a class)
1. **Cell grid dropped.** Cells of 2 x wall rounded a 0.9 m bay (synthetic `RECT+bump`) up to a notch: T instead of RECT. A notch is now defined in px: a region of (bbox − footprint) that survives a **morphological opening by a 4 t square** (t = drawn wall thickness px, ~1 m), padded with "not notch" beyond the bbox (morph's erosion treats the off-array as set, so a shallow recess open to the air never eroded), with the dilation by the **reflected** line (the shared line morphology is asymmetric for even sizes: the opening shifted 1 px off the edge, every L read U).
2. **Footprint = bridged walls, not the closed silhouette.** The §57.2 silhouette (9 px closing) leaks through every window: Classic 132 S read a 2 x 15-cell wall strip. Now: the house walls with openings bridged (the §57 bridge in wall units: band ≤ 2 t, gap ≤ 16 t ~ 4 m), outside = what reaches the page edge, footprint = the largest remaining piece. **Glazed facade:** a gap of any length is also bridged when ≥ 90 % of its pixels are ink (g < 200: the glazing lines): Ambition 100 P's west facade is glazing over > 16 t (read U, now RECT 390 x 586 px). A U's open mouth has no ink across it and stays open (synthetic `U wide`, mouth 240 px > 16 t).
3. **Leak self-check** (after batch f1: 31 OTHER, most with the footprint filling 5..40 % of its bbox): a true notch lies on the bbox edge along its whole side; a room flooded through one unbridged opening touches the edge only through that gap. A notch whose contact with each touched edge is < 80 % makes the plan **INCONCLUSIVE `LEAK`**, never classed. Diagnosed cause on the highest-fill leaks (Ambition 129 W / 157 S Duo OG): **corner windows** (`162/123` meeting `101/123` at the corner) leave a wall line with only one end, which the bridge cannot close.
Synthetic set now 8 shapes (RECT, L, U, T, Z, RECT+bump, U wide, RECT glazed) x 2 rotations.

### §64.2 RESULT — R3 run f2 (2026-12-07; logs `~/Projects/HartlHaus/runs/f2_selftest.log`, `f2.log`, `f2/footprints.json`)
- **W-S64d PASS:** synthetic 8 shapes x 2 rotations, 0 failures; real plans: **0 rotation mismatches of 122**; 11 UNSTABLE (class differs at 4 t vs 6 t notch size: a notch of 1..1.5 m), listed in the log, not counted.
- **W-S64e READ:** 53 classed: **RECT 36, OTHER 8, U 3, T 3, L 2, Z 1**; **58 INCONCLUSIVE `LEAK`** (the leak self-check; run f1 without it had classed 31 of those as OTHER / L / T from a footprint filling 5..40 % of its bbox). Houses with a classed ground plan: 28; class x roof form: RECT x Satteldach 12, RECT x Walmdach 4, RECT x Pultdach 2, U x Satteldach 2, OTHER x Satteldach 2, one each RECT x Flachdach, T x Walmdach, L x Walmdach, L x Flachdach, Z x Walmdach, T x Satteldach.
- **Reading:** on what is classed, a rectangle under a gable roof dominates; the L / T share is UNDER-counted because those shapes carry more corner glazing (the LEAK cause). Not a template decision yet: H4 re-runs it on three makers after the corner-window fix.

### §64.1 RESULT — R1 runs r6 / r7 (2026-12-07; logs `~/Projects/HartlHaus/runs/r6.log`, `r7.log`, `r7/results.json`, per-plan `r7/logs/`)
- **W-S64c PASS:** r6 (default, `--openings` off) vs r5: `§HB_REGRESSION ... changed or lost: 0 -> PASS`; judged 22, room median 2.15 %, falsifier 55.8 %, identical to r2 / r5.
- **W-S64a falsifiers PASS (the opening pairing is NOT chance, unlike §57.2):** population 103 plans with ≥ 3 measured labels; values shuffled among the plan's own labels: 18 VACUOUS, **2 false accepts** vs 68 real acceptances; another plan's values: 13 VACUOUS, **7 false accepts** vs 68 (bar: ≤ 1/4).
- **W-S64a agreement FAIL:** on the overall path's plans (18 unique with an opening scale; the r7 log line "71 plans" also counted the opening-judged plans, a witness-count bug fixed in `hartl_batch.py`, number recomputed from `r7/results.json`): agree ≤ 4 % on **13** (bar ≥ 15). The 5 disagreements, with the room error under the OVERALL scale: Avantgarde 95 F EG (openings 60.44 vs overall 56.94, rooms 1.2 % → the overall scale is right), Avantgarde 181 F OG (71.61 vs 48.39, rooms 0.7 % → overall right), Classic 173 W EG (48.94 vs 46.87, 6.3 %), Style 163 W EG (37.80 vs 42.53, 21.8 % → overall likely wrong), Classic 192 W EG (41.87 vs 57.61, 45.3 % → overall wrong; §64.0).
- **W-S64b FAIL:** 50 plans newly judged by the opening scale (69 judged in all), single-label rooms n = 282 (deduped by plan file; 284 with the shared files), **median 3.48 %** (bar ≤ 3 %), 158 within 5 % (56 %, bar ≥ 50 % met). Gross misses named: Trend 146 S 24 / 38 EG (support 3, one room, 99.6 %), MFH 377 W 01 / 02 (scale 75.3 / 97.8 px/m, 78 % / 87 %), Ambition 138 W Duo 01 (45 %), Classic 180 S DG (22 %). Good ones exist: Ambition 115 S Dreispänner 02 (support 15, 1.6 %), MFH 495 S 03 (0.7 %), Classic 170 S EG (0.2 %).
- **Decision (by the spec, not re-tuned after seeing the numbers):** R1 stays **OFF by default**; `--openings` remains for the cross-check. The thresholds (support 3, ±4 %) are NOT moved to make it pass: a lower bar chosen now would be selecting on the answer (method rule 3). What it is good for today: an **alarm** on the overall scale (192 W, likely 163 W EG). The next independent evidence is a second scale source (Archon's dimension chains, H3), which also tells which of two disagreeing scales is right without reading the room areas.

## §65 SPEC — GO HORIZONTAL: H1 (STYLE TEMPLATE) + H2 (BIEN-ZENKER PILOT, ~20 HOUSES) (owner 2026-12-07: *"Go with your advice. Those that we cannot obtain, we leave it first."* → H3 Archon PARKED until its terms of use are known; H1 → H2 now)

### §65.0 Measured first (2026-12-07; one house page + one plan, `~/Projects/BienZenker/raw/`, private, never committed; robots.txt `Disallow: /typo3/` only)
- **Page** (`/haeuser/bungalow/compact-42.html`) prints a fixed block: `DACHART` Satteldach, `DACHNEIGUNG` 5°, **`KNIESTOCK` 20 cm** (Hartl prints no knee wall), **`RÄUME EG` = every room with its area** (Technikraum 3,17 m² …), `Nettogrundfläche nach DIN 277` 41,75 m². The page's room list is a second, independent copy of the plan's printed areas (R2 for free on this source).
- **Plan image** = the lightbox link `<a class="img_block" href="/fileadmin/_processed_/…/csm_<MODEL>_EG_….jpg">`, **6540 x 5627 px**, 0.7 MB. Same family of style as Hartl (solid black walls, grey furniture) but different notation:

| | Hartl (style 1) | Bien-Zenker (style 2) |
|---|---|---|
| opening label | `121` over `123`, both **cm integers** | **DIN 1356 mixed units**: `1.53` over `62`, `80` over `2.21`, `1.15⁵` over `2.32` (≥ 1 m in metres with a point, < 1 m in cm, superscript 5 = + 0.5 cm) |
| room area | `10,41 m²` (comma), name in normal case | `11.99 m²` (point), name in SPACED CAPITALS, some rotated 90° |
| overall size | `8,95 m` (comma, separate `m` token) | `8.807m` (point, 3 decimals, `m` attached), arrows, one per axis |
| resolution | 600..1000 px wide, wall **16 px** median (p10 11, p90 20, 122 plans) | 6540 px wide; at 1308 px the wall is **33 px** (≈ 0.34 m at 95.7 px/m) |

### §65.1 H1 rule — ONE style file, the reader reads it (no behaviour change for Hartl)
1. **`types/plan_styles.json`** (bim-compiler, beside `reserved_words.json`): one entry per drawing office, each value with its source (`§57` / `§65.0`). Fields = every constant that differs between the two measured styles: the decimal separator, the overall-size token grammar, the area-label grammar, the opening-label unit rule (`cm` | `din1356`), the page's field names. **Not** in the file (physical or generic, same for every office): wall band 0.115..0.50 m, bridge limits 0.5 m / 4 m, house pieces ≥ 3 %, notch 4 t, consensus ±4 % / support 3.
2. **Resolution is NOT a style entry: one generic rule.** The raster rules were measured at a wall of ~16 px (Hartl median). Every plan is resampled so its measured wall thickness is 16 px (measure t at a cheap working width, scale by 16 / t, LANCZOS) before anything else; plans already within 11..20 px (Hartl p10..p90) are NOT resampled, so Hartl's runs stay byte-identical. Logged `§HR_RESAMPLE from=… to=… wall_px=…`.
3. `hartl_rosetta.py` / `hartl_footprint.py` / `hartl_batch.py` take `--style=<entry>` (default `hartl`). File names stay `hartl_*` (renaming = churn; the style file is the abstraction).
4. **Honest limit, stated before the run:** this template is designed knowing BOTH styles, so style 2 costing "zero code" afterwards proves less than it sounds. The real zero-code test is the THIRD office (Archon when its terms are known, or another that can be obtained); H2 still counts its code lines and template entries.

### §65.2 H2 rule — the Bien-Zenker pilot
- `bz_harvest.py`: the 11 listing pages (`/haeuser/?page=1..11`), ~217 house links; **20 houses chosen deterministically** (sorted by category then slug, every k-th, k = N / 20) so every category is represented; per house the page block of §65.0 (roof form, pitch, knee wall, rooms per storey, net area) and the lightbox plan images; 1 request / 2 s, generic client, `~/Projects/BienZenker/` (private, never committed); same `index.json` / `pages_index.json` schema as Hartl.
- Reader: `--style=bienzenker`.

### §65.3 Witnesses (before code)
| # | Claim | Fail / falsifier |
|---|---|---|
| **W-S65a** | H1 moved the constants: Hartl default run (r9) per-plan logs byte-identical to r8 (135 / 135), footprints == f3 | any diff = FAIL |
| **W-S65b** | the page block is READ on ≥ 18 / 20 BZ houses (roof form, pitch, knee wall, net area, rooms per storey); Σ page room areas vs printed net area within 3 % (R2's check on the page alone) | a field that does not exist (`Dachfarbe-XYZ`) must read 0 / 20 |
| **W-S65c** | BZ plans judged by the reader (any scale route): room areas measured vs printed, the W-S57b band (median ≤ 3 %, ≥ 50 % within 5 %); also the PLAN's printed areas vs the PAGE's room list (two printed copies must agree, exact match expected) | another plan's labels must fail (the §57 falsifier); a plan judged on 0 rooms = VACUOUS |
| **W-S65d** | footprint classes on BZ (W-S64d instrument re-used): rotation mismatches 0 | as W-S64d |
| **W-S65e** | the abstraction score: reader code lines changed to add style 2 vs `plan_styles.json` entries added, both printed in the result | stated, not a pass/fail (see §65.1 point 4) |

### §65 RESULT — H1 + H2 (2026-12-07; logs `~/Projects/HartlHaus/runs/r9.log`, `f4.log`; `~/Projects/BienZenker/harvest2.log`, `runs/b2.log` (b1 = same § lines, its `results.json` was lost to a batch bug, fixed), `runs/b2/results.json`, `runs/bf1.log`)
- **W-S65a PASS (H1 changed nothing for Hartl):** r9 vs r8 per-plan logs 135 / 135 byte-identical, batch log identical, `§HB_REGRESSION 0 changed`; footprints f4 == f3.
- **Harvest:** 217 houses listed (bungalow, doppelhaus, einfamilienhaus, zweifamilienhaus), 20 picked every 10th; **33 plans from 17 houses** (two file-name styles: `csm_<MODEL>_EG_…` and `csm_Bien-Zenker-Haeuser-…-Grundriss-EG_…`; 3 houses link their plans another way, not fetched), 0 failures.
- **W-S65b PASS:** page block READ on 20 / 20: roof form 20, pitch 19, **knee wall 11** (20 / 160 / 269 cm), rooms per storey 20, net area 20; falsifier `DACHFARBE-XYZ` 0 / 20; Σ page room areas = printed net area within 3 % on **19 / 20** (17 exact; Smart 123 +3.7 %).
- **W-S65c FAIL on the band, PASS on the page copy:** 27 / 33 plans judged (Hartl's overall path: 22 / 135), single-label rooms n = 83, **median 10.1 %** (all regions 8.1 %; Hartl 2.2 %); the §57 falsifier still separates (another plan's labels: 50.8 %). **Page copy:** of 127 area labels read on the plans, **93 (73 %) equal a room on the house's own page, 0 (0 %) on another house's page**: the page list is a clean answer key and the plan OCR of areas is mostly right.
- **Diagnosis (measured from `b1/logs`, not a fix): the failure is ROOM TRACING, not the scale.** A wrong scale would push all rooms of a plan the same way; in **11 of 24** plans with ≥ 2 rooms the rooms are off BOTH ways (> 5 % over and > 5 % under), only 1 plan is off one way only, most plans have at least one room within 5 %. Also **18 area labels land in no room region** and **11 regions are open-plan merges**. Candidates, untested: Bien-Zenker's interior walls are thin relative to its 0.34 m outer walls, so after the 16 px wall normalisation they are ~5 px and close to the 3 px stroke removal; rotated room labels (WOHNEN, SCHLAFEN) are not read (the area pass reads the upright page only).
- **Scale on Bien-Zenker:** the overall-size path read a scale on only 2 plans, both agreeing with the opening scale (≤ 4 %); the opening scale carried 25 plans. Opening falsifiers PASS (shuffle 0 false / 28; other plan 3 / 28). W-S64b on this source FAILS for the same room-tracing reason, so it says nothing about the opening scale here.
- **W-S65d:** footprints 33 plans: 15 classed (RECT 11, L 3, U 1), 7 UNSTABLE, 11 INCONCLUSIVE, **0 rotation mismatches**.
- **W-S65e, the abstraction score (stated, see §65.1 point 4):** H1 = reader code **+48 / −19 lines** (`hartl_rosetta.py` +30 / −16, `hartl_common.py` +15, `hartl_footprint.py` +3 / −3), written knowing both styles; adding Bien-Zenker AFTER H1 = **1 template entry (8 lines of `plan_styles.json`), 0 reader code lines**. Witness code (batch) +23 / −3 and the source's harvester (87 lines) are plumbing, not the reader. The real zero-code test is a third office.
- **What it means for the conversion:** a second office's NOTATION is now data (DIN 1356 opening units, point decimals, attached `m`), and its scale route works; its ROOM tracing does not yet, and that is a reader defect any plan-only input will hit. Next = the ▶ NEXT box in RESUME (R5 end to end; the tracing fault on the way).

## §66 SPEC + RESULT — R5 (A CATALOGUE PLAN THROUGH THE CONVERSION) + THE MEP WALKER TEST (owner 2026-12-07: *"Yes and MEP walker test too"*)

### §66.1 MEP walker test on the converted German house (DONE 2026-12-07)
- **Path (measured):** `modeller/tests/witness_dxf_scan_set_page.js` on `samples/german_house_scan` (12 / 12 PASS, Convert 94 / 33 / 33, `SCAN_DB_OUT` keeps the Viewer DB) → headless walk through `modeller/tools/walk_node.js` (`loadStack`, `openBuildingRules`, `walkLive`, `summarize`, the page's own order). **Rules:** a single-family house walks `duplex_rules.db` (WalkerDoctrine; routed by name in `common/walk_rules.js` `RESIDENTIAL_RE`: the probe names it `GermanHouse_SH`); FP is borrowed from `terminal_rules.db` (`§WALKNODE rules=duplex_rules.db … borrowFP=terminal_rules.db`). No CLI takes a DB path (`walk_cli.js` takes manifest keys only): the witness is the driver.
- **FINDING 1, a walker bug, FIXED (bim-ootb PR #3794, cache v341):** PLB / ELEC / ACMV threw `no such column: center_x`. The Modeller's Viewer-DB export writes `spatial_structure` WITHOUT room boxes (`modeller/dxf2bim/ifc_extract_core.js:1021`: guid, type, name, parent_guid, object_type, predefined_type, elevation); the walker's third room source (`disc_walker.js` `spacesOf`) queried `center_x … size_z` there. §SS-COLS probes the columns as the table is probed, logs `§DW-SPACE-SOURCE spatial_structure has no room boxes`, and reaches the measured-band walk. **W-DW-SSCOLS** (`modeller/tests/witness_dw_scan_house_walk.js`, `WALK_DB=<db>`): 6 / 6 PASS; fix reverted: 5 / 6 FAIL. Regression: `witness_space_record` 13 / 13, `witness_modeller_walk` 27 / 27, logs identical before / after.
- **Result on DE-1 (residential rules):** PLB 8 provisional (6 IfcFlowTerminal, 2 IfcFlowController, float band), ELEC 42 provisional (39 terminals, 3 controllers, bound), **ACMV refused honestly** ("4 duct or pipe pieces with no main"), FP 5 provisional IfcAlarm. **Placed 0 everywhere: every item is provisional**, because the converted house has NO ROOMS.
- **FINDING 2, why there are no rooms (measured):** the DXF importer has **no room / space layer type** (`dxf2marks.js` PLAN layer types: wall, wallline, slab, component, opening, glazing, ignore), so a converted house carries no IfcSpace; `ifc_open_db.js:14` also drops IfcSpace. The walker's schedule path (rooms → fixtures per room type) cannot start.
- **FINDING 3, German room words (read in `duplex_rules.db`, not yet run):** `rule_space_alias` holds Malay + English aliases, **no German** (BAD, KÜCHE, WOHNEN, SCHLAFEN, DIELE, WC …); the room-word split `/[^A-Z0-9]+/` (`disc_walker.js:411`) cuts "KÜCHE" into "K" / "CHE". Fix = a `modeller/patches/duplex_rules.db.sql` patch (self-heal loader exists) + an umlaut-safe split; spec first; the German words come from the plans' own printed room names (Hartl + Bien-Zenker, 2 offices), never invented.
- **Open, to check:** the house already HAS 9 drawn sanitary fixtures (IfcSanitaryTerminal from the plan marks, P8); whether the PLB walk uses them as its terminals or places its own 6 beside them is not yet judged.

### §66.2 R5 design (measured, before code)
- **What the Modeller needs (read in `dxf2qualify.js:221-235`):** ≥ 1 `@VIEW=PLAN` sheet, exactly one `@VIEW=ROOF` sheet (`QF:set_no_roof` blocks), and an `@VIEW=ELEV` sheet for EVERY building face (`QF:face_no_elev` blocks). A plan-only house must therefore still emit 4 elevations + a roof, heights `@DEFAULT` from the registry (the yellow rows).
- **The emitter that already writes them:** `raster_emit.py` (DE-1). It reads ~15 work files in DE-1's own schemas: `chains.json` (GREEN dimension chains, `scale_px_per_m`, `overall`), `walls.json` / `walls_all.json` (wall axes, `faces_mm`, `thk_chain_m`, runs), `openings.json`, `doors.json`, `fixtures.json`, `stair.json`, `voids.json`, `notch.json`, `brh.json`, … The catalogue reader measures rooms and a scale; it does **not** yet trace walls as axes with thicknesses.
- **Recommended route (one owner per responsibility: the emitter owns the STD sheets):** (1) a catalogue **wall tracer** (axes + thickness from the same wall mask, scale from the §64 / §65 routes); (2) an **adapter** writing the emitter's work files where every field carries its source (`READ` overall label / opening labels, `MEASURED` mask, `DEFAULT` registry): **no fake chain ticks**: if `raster_emit.py` cannot run without a printed chain, the emitter gets an explicit `scale source` input instead (a small emitter change, spec'd, not a forged file); (3) **rooms → IfcSpace**: the catalogue rooms carry printed names + areas, exactly what the walker lacks (FINDING 2): a PLAN layer type `space` in the importer (bim-ootb DXF2BIM lane, spec first) — this is where catalogue material and the MEP walker meet.
- **Upstream defect first:** Bien-Zenker's room tracing (§65 RESULT: rooms off both ways in 11 / 24 plans, 18 labels in no room) feeds (1) and (3).

### §66.3 Order (each: spec → witness + falsifier → code → § log)
| # | Step | Witness |
|---|---|---|
| **M1** | German room aliases (from the plans' printed names) + umlaut-safe room-word split, as a `duplex_rules.db.sql` patch | a German-named space resolves to its type; a non-room word does not; Malay / English aliases unchanged |
| **M2** | Importer PLAN layer `space` → IfcSpace (bim-ootb DXF2BIM lane) | the walker logs `§DW-SPACE-SOURCE` with rooms > 0 on a converted house; placed > 0 |
| **T1** | Room tracing on Bien-Zenker (thin interior walls after normalisation; rotated room labels) | W-S65c band on BZ without moving Hartl (r-run byte-identical) |
| **R5a** | Catalogue wall tracer + emitter adapter (sources per field) | one Hartl + one BZ plan: gate qualifies, Convert > 0, every non-drawn value a yellow default row, page witness passes |
| **R5b** | Walk the converted catalogue houses (W-DW-SSCOLS driver) | placed > 0 once M1 + M2 are in |

## §67 SPEC — M1: GERMAN ROOM WORDS FOR THE WALKER (§66.3; 2026-12-07)
**Issue:** `rule_space_alias` has no German, and the word split `/[^A-Z0-9]+/` cuts "Küche" into "K" / "CHE", so a German-named room gets no type and the schedule walk places nothing in it.
**Source of the words (two offices):** Bien-Zenker house pages' room lists (20 houses, 41 distinct names, page text); Hartl plan images (102 read by OCR, `~/Projects/HartlHaus/runs/words1/words.log`, private; "Windfang" confirmed on the image). A row exists only for a word one of the two prints.
**Mapping rule:** a row only where an existing space type names the same room.
| Type | Printed words |
|---|---|
| KITCHEN | KÜCHE, KOCHEN, KOCHEN_ESSEN (the run "Kochen/Essen": the kitchen keeps its sink and exhaust) |
| OPEN_PLAN | WOHNEN_ESSEN |
| LIVING / DINING | WOHNEN, WOHNZIMMER / ESSEN, ESSZIMMER |
| BEDROOM | SCHLAFZIMMER, KINDERZIMMER |
| BATHROOM | BAD, DUSCHE (WC is already an alias) |
| CORRIDOR / LOBBY / STAIR | DIELE, FLUR / WINDFANG / TREPPE |
| OFFICE | ARBEITSZIMMER |
| STORAGE | ABSTELLRAUM, ABSTELL, SPEIS, SPK |
| MECHANICAL | TECHNIKRAUM, TECHNIK, HZG |
**Printed but NOT mapped** (stay untyped, listed by `§DW-SPACE-TYPE left=`): Ankleide, Schrankraum, Garderobe, Empore, Galerie, Sauna, Bibliothek, Kaminzimmer, WIFA, Balkon, Dachterrasse, Terrasse, Atrium, Luftraum.
**Code:** the word split becomes letter-aware (`\p{L}`) after NFC; the exact step normalises NFC too. No German word enters code: rows only.
**Data:** a marked block `§DE-ROOM-WORDS` in `modeller/patches/duplex_rules.db.sql`, idempotent (delete by provenance, insert). The patch generator (bim-compiler `build/project_rule_placement_mix.py`) keeps marked blocks when it rewrites the file.
**Witness `modeller/tests/witness_dw_german_room_words.js`:** G1 printed names type as the table says; G2 unmapped / non-room words stay untyped; G3 every type value and every earlier alias resolves the same with and without the patch; G4 red control: without the patch German names are untyped; G5 patch twice = same row count; G6 decomposed umlaut input types; G7 `placeSchedule` on a synthetic German-named house places PLB with the patch and none without.

### §67 RESULT (2026-12-07)
- **W-DW-DEWORDS PASS 53 / 0.** Red control: the old `disc_walker.js` against the same rows fails 3 (a longer name with an umlaut, and both decomposed-umlaut inputs). `§DEWORDS_WALK` on a synthetic four-room German-named house: PLB 3 → 6 placed, ELEC 3 → 22, untyped 3 → 0.
- **Nothing else moved:** every earlier type value and alias resolves the same with and without the block (G3); `witness_space_type_words` 34 / 0 (census 910 labels, 0 changed), `witness_disc_room_type_weight` 7 / 0, `witness_space_record` 13 / 13, `witness_modeller_walk` 27 / 0, `witness_walk_rules_mesh` PASS. `witness_dw_livewire` 10 / 12 (L3, L4), the same two on untouched `origin/main`.
- **Generator:** regenerating over the shipped patch is byte-identical (`§PLACEMENT-MIX kept block §DE-ROOM-WORDS`).
- **Not proven:** no converted house has rooms yet, so no German name has reached a real walk (= M2).
- **Open for the owner:** "Zimmer" (Hartl's most frequent room word) stays untyped. Typing it BEDROOM would be a guess about the room's use.


## §68 SPEC — T1: ROOM TRACING ON BIEN-ZENKER (§66.3; 2026-12-07)
**Diagnosed on region overlays (two failing plans, W-S65c):** thin black furniture and cabinet strokes survive into the wall mask, count as wall ends, and the opening bridge draws false walls across rooms.
**Measured (`§INK`):** every one of the 33 Bien-Zenker plans draws its walls in blue (blue share of thick dark ink min 0.98); 0 of 101 Hartl plans does (0.00).
**Rule:** wall ink colour is a STYLE constant: `plan_styles.json` entry field `wall_ink: {"blue_minus_red_min": 50}`. When a style states it, the wall mask is built from the dark ink of that colour only; OCR still reads the unfiltered page. A style without the field (Hartl) takes exactly the old path.
**Witness (W-S65c re-run + guard):** Bien-Zenker run b3 against the band (single-label rooms median ≤ 3 %, ≥ 50 % within 5 %), judged-plan and label counts stated beside b2; the another-plan's-labels falsifier must stay far above; **Hartl run r10: 135 per-plan logs byte-identical to r9**. A band miss is reported as a miss: no threshold is tuned to it.

### §68 RESULT (2026-12-07; logs `~/Projects/BienZenker/runs/b3.log` vs `b2.log`, `~/Projects/HartlHaus/runs/r10.log` vs `r9`)
| single-label rooms, Bien-Zenker | before (b2) | after (b3) |
|---|---|---|
| plans judged | 27 / 33 | 28 / 33 |
| rooms | 83 | 90 |
| median area error | 10.1 % | **4.8 %** |
| within 5 % | 38 (46 %) | 47 (52 %) |
| another plan's labels (falsifier) | 50.8 % | 59.7 % |
- **W-S65c still FAILS** (median bar ≤ 3 %; the ≥ 50 % within 5 % half is now met). Opening falsifiers still PASS.
- **Hartl guard PASS:** 122 / 122 per-plan logs byte-identical to r9, `§HB_REGRESSION changed or lost: 0`.
- **What is left is mostly the LABEL READ, not the tracing** (`§T1_SPLIT`, a diagnostic: the house page is a second printed copy, the measured area is never consulted): labels the page confirms n = 69, median **3.6 %**, 59 % within 5 %; labels not on the page n = 21, median 18.1 % (e.g. a printed 18.17 read as 13.37 for a room traced 17.72). Many labels are not read at all.
- **Next for T1, untried:** OCR of the area labels (spaced capitals, labels on grey furniture fill), then re-judge. Do not filter by the page list to pass the band: that would be choosing reads by an answer key.

## §69 R5a: WHAT A PLAN-ONLY HOUSE MUST EMIT (measured 2026-12-07; NOT started, no code)
- **The gate (`dxf2qualify.js`)** blocks without: ≥ 1 `@VIEW=PLAN`, a `@VIEW=ROOF` sheet, and one `@VIEW=ELEV` sheet for EVERY face (`minX maxX minY maxY`), all with one `@SET`.
- **Marks the public sample set carries** (`bim-ootb samples/german_house_scan`): plan `@UNITS @SET @VIEW @NAME @LEVEL @GRIDX @GRIDY` (+ `@SCHEDULE @TAG @HEADFRAME @WALLTOP`); elevation `@VIEW @FACE @HAXIS @ROOF @Z @GRIDH` with level lines and window rectangles; roof `@LEVEL @ROOF @PITCH @DEFAULT=building.type` with the outline, ridge and gable lines. Rooms = §L52 (`A-AREA` ring + name).
- **The emitter** `raster_emit.py` (486 lines) reads DE-1's own work files (dimension-chain ticks, snapped wall traces). A catalogue plan has a mask, a scale and opening gaps, no chains.
- **So R5a is three witnessed slices:** (a) a wall tracer: axis-aligned wall rectangles + openings from the §64 / §68 masks, witnessed against the traced room areas; (b) the emitter takes those with an explicit scale source and writes plan + roof + 4 elevations, every height a registry default row; (c) Modeller gate, Convert, page witness, then R5b = the walk.

## §67 OPEN QUESTION — "Zimmer" (evidence for the owner's decision, `~/Projects/HartlHaus/runs/words1/zimmer.log`)
Hartl plans, OCR: a bare "Zimmer" on 70 of 102 plans; 56 of those 70 also print "Bad" (4 of the 32 without "Zimmer"), 32 also "Schlafzimmer" (4 of 32), 0 print "Arbeitszimmer". So "Zimmer" sits on the sleeping floor beside the named bedroom. **Advice: type it BEDROOM**. **Owner 2026-12-07: "Yes, you may proceed."** ADDED: `ZIMMER` → BEDROOM, provenance `printed-room-words:de:whole-label` = it types the WHOLE label ("Zimmer", "Zimmer 2") and is never matched as a word inside a longer name (the evidence is about the bare word; "Arbeits-Zimmer" must not become a bedroom). W-DW-DEWORDS covers both.


## §70 SPEC — R5a SLICE (a): THE WALL TRACER (§69; 2026-12-07; bars fixed before the first run)
**Issue:** the catalogue reader has a wall MASK; a drawing sheet needs wall RECTANGLES and openings. Can the mask be turned into rectangles without losing the rooms?
**Rule (`scripts/pdf2bim/plan_walls.py`, fed by `hartl_rosetta.py --masks=<file.npz>`; the flag changes no log line):**
1. A wall pixel belongs to a HORIZONTAL wall when its horizontal run is longer than its vertical run, else to a VERTICAL one. Per direction, consecutive rows (columns) whose run ends differ by ≤ 2 px merge into one rectangle.
2. An opening = a rectangle of bridged pixels (the reader's own bridge minus wall ink), kept when ≥ 0.1 m across the wall and ≥ 0.5 m along it; thinner bridges are artefacts, dropped and counted.
3. Output in metres: walls `[x0,y0,x1,y1]`, openings the same plus `axis`; rooms traced by the reader pass through with their labels.
**Witness W-S70 (over every JUDGED plan of both offices):**
- **W1 cover:** rectangles hold ≥ 95 % of the wall ink and ≤ 10 % of their own area is not wall ink (median over plans).
- **W2 rooms survive:** rooms re-traced from the rectangles + kept openings ONLY have the reader's own area within 3 % on ≥ 90 % of rooms (all plans pooled).
- **W-F falsifier:** the same with the openings left out must lose rooms (reproduced share falls by half or more); a W2 that passes without openings proves nothing.
- No judged plan or no room = VACUOUS. A miss is reported as a miss; bars are not moved.

### §70 RESULT (2026-12-07; `~/Projects/HartlHaus/runs/r10/walls.log`, `~/Projects/BienZenker/runs/b3/walls.log`; per plan `walls/<plan>.json`)
| W-S70 | Hartl (21 plans) | Bien-Zenker (28 plans) | bar |
|---|---|---|---|
| W1 wall ink held / excess (median) | 99.9 % / 0.1 % | 100.0 % / 0.1 % | ≥ 95 / ≤ 10 → **PASS** |
| W2 rooms reproduced | 88.7 % of 106 | 70.8 % of 106 | ≥ 90 → **FAIL** |
| W-F without openings | 0.0 % | 0.9 % | ≤ half → PASS |
- **The wall rectangles lose nothing** (`§W2_DIAG`): with every bridged pixel kept, 103 / 106 and 106 / 106 rooms come back. **The miss is the opening filter:** bridges thinner than 0.1 m across the wall do separate rooms (with only the 0.5 m length test: 102 / 106 and 96 / 106).
- **Not amended to pass:** a hairline bridge is not a door or a window; putting it on a sheet as one would be false. **Next:** name what those thin separators are on the drawing (overlay), then give them their own kind (a wall stub's continuation, or nothing) before the emitter slice (b).

## §71 SPEC — THE GERMAN HOUSE'S CLOSING RULES ON THE CATALOGUE WALLS (owner 2026-12-07: *"That discovery should assist you"*; spec and bars BEFORE code)
**Issue:** §70's openings come from the pixel-row bridge, which leaves hairlines. The scanned house already solved "which gaps close" (§43.3 / §43.4, `raster_rooms.py`): closures with evidence, each spanning a whole wall band.
**Rule (ported to `plan_walls.py`, on the §70 rectangles):**
1. **Wall piece** = a rectangle at least 0.1 m thick (below the 0.115 m wall band it is an edge sliver and takes no part).
2. **Collinear gap:** two pieces of one axis whose both faces agree within 3 px, no piece between: a closure over the whole band.
3. **No wider than the sheet's own openings:** the limit is the widest such gap on the OUTER walls (pieces on the house's bounding edge), itself never above the reader's 4 m.
4. **Pass-through** (only where ≥ 2 area labels share one region): from each wall end, a strip of that wall's band along its axis to the first wall; the SHORTEST strip that puts the labels in different regions closes.
**Witness W-S71 (every JUDGED plan, both offices; each rule set reported: 2+3 alone, then with 4):**
- **W2** (the §70 bar): the reader's rooms reproduced within 3 % on ≥ 90 %.
- **W3** (the printed answer, the stronger oracle): over labels that sit alone in a region, the number within 5 % of the printed area is ≥ the reader's and the median error ≤ the reader's.
- **W-F:** with no closure at all the reproduced share is ≤ half.
- Misses reported as misses; no bar or constant moved after the run.

### §71.1 AMENDMENT (2026-12-07, after run 1; the bars unchanged)
**Run 1 (rules as above): W2 and W3 FAIL** (W2 74.5 % Hartl, 42.5 % Bien-Zenker). **Cause found on one plan:** an 11 px wall crossed by a black dashed line (invisible to the colour mask, so it notches the wall) was cut by §70's row merging into a 7 px and a 3 px strip; both are under the 0.1 m piece minimum and vanish, so a door beside them has no partner. A defect of the rectangle step, not of the closing rules.
**Fix:** after the row merge, rectangles of one axis join first when both faces agree within 3 px and the break along the wall is ≤ 3 px, then when they touch across the wall (gap ≤ 1 px) and both ends agree within 3 px. (A looser first try, joining on half overlap, painted over floor: W1 excess 0.1 → 7.7 %, rejected before use.) W-S70 (W1 guards against over-merging) and W-S71 re-run.

### §71 RESULT (2026-12-08; logs `~/Projects/BienZenker/runs/b3/s71.log`; tracer `runs/{r10,b3}/walls2.log`)
**The exercise fixed the tracer; the German rules alone do not carry the catalogue.**
| | Hartl | Bien-Zenker | bar |
|---|---|---|---|
| §70 tracer W2 before the §71.1 strip fix | 88.7 % | 70.8 % | ≥ 90 |
| **§70 tracer W2 after it** | **90.6 % PASS** | 75.5 % FAIL | ≥ 90 |
| German rules (collinear + pass-through) W2 | 77.4 % FAIL | 49.1 % FAIL | ≥ 90 |
| W3 labels within 5 % of printed: German rules / reader | 60 / 69 FAIL | 42 / 47 FAIL | ≥ reader |
| W3 median error: German rules / reader | 2.4 / 2.2 % | **2.0 / 4.8 %** | ≤ reader |
- **What the German rule closes is real:** on the overlay read, every closure was a drawn door or window, and it does not invent the false wall the pixel bridge draws between two door jambs (which makes the reader's own dressing room too small: W2 counts that against the German rule).
- **What it misses:** a door hard against a junction has no wall piece on one side; openings wider than the widest outer one are skipped (23 Hartl, 56 Bien-Zenker); pass-through cut only 5 + 2 times.
- **Diagnostic, not a witness (`§UNION`, both opening sets together):** Hartl W2 89.6 %, 64 labels within 5 % (reader 69); Bien-Zenker 76.4 %, **48 within 5 % (reader 47), median 2.4 % (reader 4.8 %)**.
- **Next:** specify the combined set properly (collinear closures first, a hairline only where two labels would otherwise share a room, each opening carrying which rule made it), judged on W3 (the printed areas), not W2: W2 treats the reader's own mistakes as the truth.

## §72 SPEC — THE COMBINED OPENING SET (§71 RESULT "Next"; 2026-12-08; rules, order and bars written BEFORE code)
**Issue:** neither closing set alone gives rooms that match the PRINTED areas: the pixel bridge (§70) draws false walls and needs hairlines it cannot name; the German rules (§71) miss doors hard against a junction and wide openings. The emitter (slice b) needs one opening list in which each entry says what it is.
**Rule (`plan_walls.py --s72`), applied in this order, on the §70 / §71.1 rectangles; every entry carries `kind` = the rule that made it:**
1. `collinear`: §71 rules 2 + 3.
2. `bridge`: the §70 openings (≥ 0.1 m across, ≥ 0.5 m along), except one already ≥ 50 % covered by a `collinear` closure (the same opening, listed once).
3. `separator-hairline`: only inside a region that still holds ≥ 2 area labels. The dropped (thin or short) bridges of that region are added together; if they then separate the labels, they are removed again one at a time, longest first, while the labels stay separated. Otherwise none is added.
4. `separator-pass`: §71 rule 4, only on regions still shared.
A `separator-*` entry is a ROOM BOUNDARY, never a door or window: slice (b) must not draw it as one. Selection reads label POSITIONS only, never a printed area.
**Witness W-S72 (every JUDGED plan, both offices, masks of runs r10 / b3; each step reported cumulatively; the verdict is on the full set):**
- **W3 (verdict):** labels alone in a region: the number within 5 % of the printed area ≥ the reader's, AND median error ≤ the reader's.
- **W-F no closures:** within-5 % count with walls only ≤ half the full set's.
- **W-F2 wrong answers:** each plan's printed areas rotated by one among its own labels: within-5 % count ≤ 1/4 of the real one.
- W2 (rooms reproduced) is printed for information only (§71: it treats the reader's own mistakes as truth).
- **Guard:** the `--s71` log is byte-identical before and after the change. No label alone = VACUOUS. A miss is reported as a miss; no bar or constant moves after the run.

### §72 RESULT (2026-12-08; `plan_walls.py --s72 <run r10> <run b3>`; per plan `<run>/walls/<plan>.s72.json`, private)
| labels alone: within 5 % of printed / median error | Hartl (21 plans) | Bien-Zenker (28 plans) |
|---|---|---|
| the reader (to beat) | 69 / 2.17 % | 47 / 4.78 % |
| `collinear` only | 58 / 2.14 % | 40 / 2.01 % |
| + `bridge` | 64 / 2.17 % | 48 / 2.42 % |
| + `separator-hairline` | 64 / 2.17 % | 51 / 2.42 % |
| + `separator-pass` (full set) | **66 / 2.82 %** | **57 / 3.48 %** |
| **W3** | **FAIL** | **PASS** |
| W-F no closures / W-F2 wrong areas | 0, 8 PASS | 1, 12 PASS |
| entries collinear / bridge / hairline / pass | 411 / 36 / 0 / 7 | 489 / 112 / 3 / 7 |
- **Guard:** `--s71` log identical before and after (the label-separation test now has one owner, `separates`).
- **Why Hartl misses (diagnostic, label by label against the reader; no rule or bar changed):** 6 labels lost, 3 gained. Four of the six are 2-3.5 m2 rooms at +5.9 .. +7.9 % (just over the band); two are larger misses (13.71 at -40 %, 13.13 at -17 %). The median rise comes from `separator-pass` exposing 10 open-plan labels one by one that the reader only summed, and missing them: 4 on Classic 173W EG, 4 on Classic 192W EG (whose overall scale is already known wrong, §64.0), 2 on Trend 146 W. One printed area there reads 0.28 m2, an OCR error.
- **For slice (b):** the opening list is `<plan>.s72.json`; `separator-*` entries are room boundaries, never doors or windows. `collinear` and `bridge` entries are not yet split into door / window / open passage: that is slice (b)'s first question.

## §73 SPEC — R5a SLICE (b): ONE CATALOGUE PLAN → STD SHEETS → MODELLER (§69; 2026-12-08; rules, answer key and bars BEFORE code)
**Issue:** does a marketing floor plan convert: walls, doors, windows, roof, with every value the plan does not state shown as a default?
**Houses:** first **Bien-Zenker Compact 56** (single storey, page: Satteldach 5°; reader scale 94.95 px/m from the overall labels, 96.08 from the openings, 1.2 % apart). **Hartl: no house in the harvest is both single-storey and gable-roofed**; its bungalows have hip roofs (the importer builds gable planes only, `gableRoof` takes the highest plane) or flat roofs on L plans (`roofPlan` takes a rectangle). Hartl waits for a hip roof in the importer or for R4 (two storeys).
**Openings (`catalogue_emit.py`), from the §72 `collinear` + `bridge` entries, overlapping entries of one wall merged; `separator-*` never used.** An opening is EXTERIOR when one side of it is outdoors. A printed size label is paired by position: the nearest opening of its wall direction whose span contains the label's leader line (amended before the emitter was written: on Compact 56 `gap_of` returns one 5.9 m gap for two labels of the east wall). A SWING ARC = ≥ 90 % of a quarter circle (10°..80°, centre on a jamb at a wall face, radius 0.7..1.05 of the gap, or two arcs of 0.4..0.55) lies on dark ink; dashed arcs stay below the bar.
| Opening | printed height ≥ 2.00 m | printed height < 2.00 m | no label |
|---|---|---|---|
| exterior | arc → DOOR, else full-height WINDOW (sill 0) | WINDOW | arc → DOOR, else WINDOW (all sizes default) |
| interior | arc → DOOR | WINDOW | arc → DOOR, else PASSAGE (nothing drawn) |
**Values:** width = printed when within 5 % of the measured gap, else measured (flagged). Window sill = `max(0, head − height)`, head = the plan's most common printed full height (nearest occurrence; registry `door.height` when none). Wall height, slab, overhang = registry type `German Einfamilienhaus`. Pitch and roof form = the house page (READ). Ridge along the longer side (common sense). No dimension string, grid line or `@ACCEPT` is ever written: the missing-grid / missing-dimension rows are the person's to accept in the Modeller.
**Sheet writing has one owner:** `std_sheet.py` (moved out of `raster_emit.py`; DE-1 sheets must stay byte-identical).
**Answer key (read off the drawing 2026-12-08, before code):** 13 printed opening labels; exterior DOORS 7 (90/221 x2, 80/221 x3, 112/222.5, 115.5/232); exterior WINDOWS 6 (153/62 x3, 153/171 x2, 153/221 x1) + 1 unlabelled window in the wall that runs on to the south-east; interior DOORS 4.
**Witness W-S73:**
- **a (openings):** doors and windows by kind and size against the key; every miss and every extra listed. Bar: ≥ 10 of the 13 labelled openings with the right kind, ≥ 3 of 4 interior doors, 0 doors where the key has a passage.
- **b (arc test falsifier):** the same test on solid wall stretches of the same widths fires on ≤ 1 in 20.
- **c (sheets):** written entities read back; DE-1 `raster_emit.py` output byte-identical after the move.
- **d (page):** the real Modeller page: before acceptance every blocking row is of an acceptable code (L37) or is listed as a defect; after Accept all (the test acting as the user) the gate qualifies; Convert inserts > 0 with no hard fail; the Viewer DB holds walls, doors, windows and a roof.

### §73.1 AMENDMENT (2026-12-08, after run 1; bars and answer key unchanged)
**Run 1: W-S73a FAIL** (8 of 13, one extra interior door, 4 unlabelled windows against 1), **W-S73b FAIL** (arc test fired on 10 of 37 solid stretches). Two causes, both in the log: (1) a short pier is classed as the OTHER wall direction by the row / column split, so a `collinear` closure ran 2.7 m across a window, the pier and a door; (2) jamb slots of 0.1..0.3 m were taken as openings, and a quarter circle of that radius lies on ink almost anywhere.
**Rules added:** a candidate opening is cut wherever wall ink fills ≥ half of its band (a pier is a wall whatever its shape); an opening shorter than 0.5 m (`MIN_ALONG_M`, §70) is not an opening, and the falsifier draws its widths from the same set.

### §73.2 AMENDMENT (2026-12-08, after the first page run: 91 blocking rows, 38 not acceptable)
**Measured:** the importer joins an opening to TWO wall pieces whose faces equal the opening's band (`bridgeOpenings`), a door takes its height from a stated size, and a fill is only ever a LIBRARY part at that size ("never a box"). Run 1 failed on all three: ragged faces (`no_host_cut`, `roof_no_outline`, `slab_inner_face_conflict`), no stated door height (`no_elevation_height`), unbound fills.
**Rules added:** wall faces within 40 mm of one another take one value; each opening's band is its hosts' snapped band and each end has a piece of exactly that band (a pier or a crossing wall gets a jamb piece only where wall ink fills ≥ half of it); every door and window states its size with `@TAG` + `@SCHEDULE`, family id in the `DEWP_` scheme of `raster_emit.py`. Missing library parts are then the only fill defect left, named per size.

### §73.3 AMENDMENT (2026-12-08, after page run 2: 31 rows not acceptable, 17 of them the missing parts)
**Rules added:** (1) after face snapping, pieces that touch end to end with the same two faces, or side by side with the same two ends, are one piece; a piece still under 100 mm thick is left out (it is a strip of a wall, and a door picked it as its wall). (2) Only a piece of EXACTLY the opening's band counts as its host; otherwise a jamb piece is added (ink ≥ half). (3) Where windows of one face overlap in an elevation only the NEAREST is drawn; the others stand by their `@SCHEDULE` size (as `raster_emit.py` does for a window hidden behind the garage).
(4) A host must be longer than it is thick (`doorStrip` ignores a square one): a short host is lengthened to thickness + 50 mm.
(5) Each door also draws its leaf standing open (the plans draw it): the importer then takes the door's wall from the two pieces around the swing, not from the first piece touching the hinge.

### §73 RESULT (2026-12-08; `catalogue_emit.py`; outputs + logs private `~/Projects/BienZenker/runs/s73/`)
**The house does not convert yet.** The reading of the drawing passes; the Modeller gate is blocked.
- **W-S73a PASS (run 2):** against the answer key: exterior doors 7 / 7, interior doors 4 / 4, labelled windows 6 / 6, unlabelled window 1 / 1. Labelled openings right 11 / 13: the two misses are labels OCR never read (`1.15⁵`, `2.22⁵`), their openings still come out as doors with measured widths. **W-S73b PASS** (arc test fired 0 / 18 on solid wall). **W-S73c PASS** (6 / 6 sheets read back; DE-1 sheets and log byte-identical after the writer moved to `std_sheet.py`; the reader's log unchanged by the new `--masks` field).
- **W-S73d FAIL.** Page rows that a person cannot accept: 38 on the first run → **22** now: `GAP:fill_unbound` 18, one door with the wrong host wall (2 rows), `GAP:roof_no_outline` 1, `GAP:slab_no_underside` 1. The other 50 rows are missing grid / dimension rows (acceptable, §L37).
- **A false pass caught:** with door leaf lines drawn, the page proposed reading `A-DOOR` as bare swing bodies; the witness's `Accept all` confirmed it, the gate said `qualifies` and Convert made 11 doors and no wall. The leaf lines were removed (so §73.3 rule 5 is withdrawn: doors' host pieces are written first instead), and the witness now never presses `Accept all` in catalogue mode and fails if a proposal is offered. **For the importer lane:** `Accept all` can turn a blocked house set into a door-only "qualifies".
- **Next, in order:**
  1. **Library parts:** 16 door / window sizes of this house (`§CE_SIZES`) do not exist in the component library. Same route as DE-1: generate the families (migration), export the library, test with `SCAN_LIB_DIR`, publish only after that.
  2. **Roof on a stepped plan (bim-ootb, importer):** `roofPlan` needs a rectangular wall outline (`RECT_MIN_COVER` 0.9) and the pitched roof is built only when it passes (`dxf2bim_import.js`, `R.roofPlan.ok`). Compact 56 is stepped, so it cannot be roofed today, gable rectangles or not.
  3. **Emitter:** draw the ground slab on `A-FLOR-OTLN` (top 0, thickness from the registry type) following the footprint; fix the one door's host.
  4. **Owner:** a missing-grid / missing-dimension row can only be accepted by an `@ACCEPT` line naming a person. The page has no button for it, and the emitter writes none. DE-1's carry the owner's rulings.

## §74 SPEC — THE FOUR §73 ITEMS (owner 2026-12-08: *"proceed as u deemed fit"*)
**Decisions taken under that delegation:** (a) an `@ACCEPT` line is written only from a file the caller passes (`--accept=<json who, date, reason, codes>`); for Compact 56 it names red1, quotes those words as the reason, covers only the missing-grid / missing-dimension codes and stays with the private outputs. (b) The parts library is built and tested LOCALLY; nothing is published and the catalogue sizes' migration stays with the private outputs.
1. **Parts:** the emitter writes the sizes it tagged (`work/parts_*.json`); the §43 generators make the families, stating the TRUE size source (`width_source`) instead of DIN; applied to a COPY of `component_library.db`, exported `--full`, served with `SCAN_LIB_DIR`.
2. **Floor:** a ground slab on `A-FLOR-OTLN`, top 0, thickness = registry `synth.slab.thickness` of the type, outline = the footprint (the walls and the rooms; strips under 0.5 m wide, such as a free garden wall, are not floor).
3. **Door host:** fixed in the importer (bim-ootb §L53: the band that bounds the leaf), not by file order: two doors needing different bands on one face admit no order (4 cycles measured).
4. **Roof on a stepped plan:** importer, spec in bim-ootb `DXF2BIM_MODELLER_LANE.md` before code.
A lengthened host piece (§73.3 rule 4) stops at the neighbouring opening (measured: a 299 mm pier lengthened to 377 mm cut 78 mm into the next door).
**Witness W-S74:** the real page on the catalogue sheets with the local library: 0 blocking after the stated acceptance; Convert places every tagged door and window (11 + 7); DB holds walls, a slab with the footprint's area, and a roof; DE-1 page run unchanged (12 / 0); `gen_werkplan_*` output byte-identical without `width_source` (CL009, CL011 regenerate equal).

### §74 RESULT (2026-12-08; private `~/Projects/BienZenker/runs/s74/`: `run.sh`, `emit.log`, `page.log`, `page_noaccept.log`, `compact56/viewer.db`, the generated migrations)
**The first catalogue plan reaches the Viewer.**
- **W-S74 PASS 10 / 10** on the real page with the local library (`§DXF-LIB families=16`): gate qualifies, `blocking 0`, 50 grid / dimension rows accepted by the caller's `@ACCEPT` (red1, 2026-12-08, the delegation quoted); Convert 48 inserts / 18 cuts / 18 fills; DB `IfcDoor 11, IfcWindow 7, IfcWall 27, IfcSlab 1 (z -0.225..0), IfcRoof 2, IfcOpeningElement 18`; Viewer `DONE — STD 48 elements`; 7 / 7 windows see-through; 0 page errors.
- **Control:** the same run without the acceptance file stays blocked on exactly those 50 rows and nothing else (`QF:dim_missing` 4, `dim_point_missing` 30, `elev_height_dim_missing` 12, `grid_missing` 4).
- **Blocking rows on the way:** 22 (§73) → 5 (parts + floor) → 1 (bim-ootb §L53) → 3 → 0 (a lengthened pier cut into the next opening; two openings added the same pier).
- **Parts:** 16 families from the §43 generators with the true size source (`width_source`; CL-style SQL kept private, NOT published, NOT committed). `gen_werkplan_*` output without `width_source` is byte-identical to before.
- **What this model is NOT:** no room is named yet (the walker has nothing to place into: R5b). The roof is one gable over the wall envelope, so it also covers the steps and the free garden wall (the plan draws no roof). Heights, floor thickness, overhang and ridge direction are registry defaults. Door leaves and frames are the generator's plain shapes.

## §75 SPEC — R5b: NAMED ROOMS FROM THE CATALOGUE PLAN, THEN THE WALK (owner 2026-12-08 *"proceed"*; rules, answer key and bars BEFORE code)
**Issue:** the converted house has no rooms, so the walker places nothing into it (§66.1 FINDING 2).
**Measured first (Compact 56):** whole-page OCR reads 5 of 8 room names and the reader 4 of 8 area labels; OCR of each traced room region on its own crop reads 7 of 8 areas, and shows one 35.07 m² region that is four rooms (printed 3.49 + 16.05 + 7.24 + 8.26 = 35.04): the §72 separators act only where a region holds ≥ 2 labels, and it held none.
**Rules (`catalogue_emit.py`):**
1. **Labels per region:** each traced region (≥ 1 m²) is OCR'd on its own crop (upright and both turns); area labels it adds join the reader's labels and §72's separator rules run again. Only the ROOMS use this second pass: walls and openings are as before.
2. **Name** = a printed word of the region that is in the walker's room vocabulary (`rule_space_alias` of `duplex_rules.db`, read from the patch file: one list for reader and walker). Several names = an open room, joined with `/`. No vocabulary word = the ring is written unnamed (the importer then makes no room): never a name from the area, the page or a partial word.
3. **Ring** = the region's outline on `A-AREA`, the name as text inside it (§L52).
4. **Walker words added** (`§DE-ROOM-WORDS`, whole label only, as printed on this office's plan): `SCHLAFEN` → BEDROOM, `KIND` → BEDROOM, `ARBEITEN` → OFFICE (`DU/WC` already types through `WC`).
**Answer key (the maker's house page, private `pages_index.json`; used only to judge):** TECHNIK 3.49, KOCHEN/ESSEN 16.05, DU/WC 5.43, DIELE 2.85, SCHLAFEN 9.35, WOHNEN 8.26, KIND 7.24, ARBEITEN 3.23 m².
**Witnesses:**
- **W-S75a (rooms):** ≥ 6 of 8 rooms named correctly with ring area within 5 % of the page; 0 wrong names. Falsifier: the areas rotated among the names pass ≤ 2.
- **W-S75b (page):** the converted DB holds one `ifc_spaces` row per named ring; W-S74 still passes.
- **W-S75c (walk, residential rules):** PLB and ELEC place > 0 items into the rooms (not provisional); falsifier: the same DB with `ifc_spaces` emptied places 0.

### §75.1 AMENDMENT (2026-12-08, after try 1: 2 of 8, one merged name; bars and key unchanged)
**Cause:** §72 rules 3 and 4 accept a cut only when it separates ALL labels of a region at once; with five labels in one region no single cut does, so none is made. **Rule for the ROOMS pass only:** a cut is accepted when it separates the region's labels into at least two groups, and the rule runs again on each group. §71 / §72 behaviour and logs are unchanged.

### §75.2 AMENDMENT (2026-12-08, after try 2: 4 of 8, 0 wrong names; bars and key unchanged)
**Causes:** (1) the living room was cut by the SHORTEST strip, though the plan DRAWS the open boundary as dashed lines; (2) `KIND` and `ARBEITEN` read only with a dark / light threshold or block layout mode the region pass did not try.
**Rules (rooms pass only):** (1) a cut whose two faces are drawn (≥ 30 % dark ink along each, within 2 px) is tried before any bare cut, shortest first within each group; (2) region OCR uses thresholds grey, 90, 130, 200 and layout modes sparse and block.

### §75.3 AMENDMENT (2026-12-08, after try 3: 4 of 8; bars and key unchanged)
**Rules:** region OCR reads the crop of the region's box both PLAIN and with the surroundings whited out, and keeps the words whose centre lies in the region (whiting out lost `ARBEITEN`, plain alone lost the `7.24` label); a name is the vocabulary token's parts rejoined (a stray `/` is not part of it).
**Not changed, stated:** the drawing has two identical dashed double lines around the strip beside the hall; which one bounds the living room is told only by the printed area, and areas never choose geometry (§57.2). `WOHNEN` and `KOCHEN/ESSEN` may stay split at the wrong line.

### §75 RESULT (2026-12-08; private `~/Projects/BienZenker/runs/s74/`, key `compact56_rooms_key.json`)
- **W-S75a PASS:** 6 of 8 rooms named with the area within 5 % of the maker's page (TECHNIK 3.51 / 3.49, DU/WC 5.34 / 5.43, DIELE 2.89 / 2.85, SCHLAFEN 9.44 / 9.35, KIND 7.28 / 7.24, ARBEITEN 3.26 / 3.23), 0 wrong names, rotated-areas falsifier 0. Off: KOCHEN/ESSEN 19.41 / 16.05 and WOHNEN 4.40 / 8.26 (the two-dashed-lines ambiguity of §75.3: one strip of floor is on the wrong side).
- **W-S75b PASS:** 8 `ifc_spaces` rows (all 8 rings named); W-S74 still 10 / 10.
- **W-S75c PASS 7 / 7** (`bim-ootb modeller/tests/witness_dw_house_rooms_walk.js`, `WALK_DB=<db>`): 8 rooms all typed (`left=[]`); PLB 6 and ELEC 47 placed on schedule, 0 provisional, every item inside the room it names; with `ifc_spaces` emptied: 0 by room. ACMV 9 on schedule; FP 2 provisional (no residential schedule).
- **What it took (4 tries, bars unchanged):** one cut at a time for regions with many labels (§75.1); drawn dashed boundaries before bare cuts (§75.2); OCR per room, plain and whited-out crops (§75.3). §72's own results are unchanged (log identical).
- **Not judged:** whether the walker's quantities suit a 56 m² house (47 electrical items) is the walker's own rule set, not this lane.
- **Honest limit of the whole chain (§73-§75):** it is proven on ONE house, with several rules added while looking at that house. A second house of the same office, run unchanged, is the test of whether they are rules or fitting (method rule 8).

## §76 SPEC — BLIND TEST: THE SAME CHAIN ON HOUSES IT HAS NEVER SEEN (owner 2026-12-08 *"Your call"*; written before any page is fetched)
**Issue:** §73-§75 added rules while looking at ONE house. Are they rules, or a fit to that house?
**Frozen:** reader and emitter at bim-compiler `4ec84a277`, importer and walker at bim-ootb `b15097af4`. No rule, constant or word is changed for any test house; a crash or refusal is a result.
**Sample (deterministic, before looking):** the maker's 33 bungalows, one per model number (first variant in name order), Compact 56 excluded: ambience 77, 88, 100, 110, 111, 113, 130, 162, 209 (satteldach), compact 42, 45, 60, 87. A house enters the run when its page says one plan and `Satteldach` with a pitch (what the chain accepts); the others are listed with the reason.
**Measured per house, in this order; each stage only for houses that passed the one before:** (1) reader: scale read; (2) emitter: sheets written; (3) rooms: named rings whose area is within 5 % of a page room of the same walker type (each page room used once), and names with no such room; (4) Modeller gate with the acceptance file: blocking rows by code; (5) Convert + Viewer DB; (6) walk: PLB and ELEC placed.
**Openings:** for the first three houses (name order) that reach stage 2, a key (exterior doors, interior doors, windows) is read off the drawing BEFORE their output is opened.
**Bars (as §73-§75):** a house PASSES when the gate qualifies, it converts, ≥ 75 % of page rooms are named right with no wrong name, and PLB and ELEC place > 0; openings: every kind's count within 1 of the key. The chain is called general only if ≥ 2 of 3 entering houses pass; otherwise the failures are listed by cause and nothing is fixed in this section.

### §76 RESULT (2026-12-08; private `~/Projects/BienZenker/blind/`: `emit_all.sh`, `stage36.sh`, `judge.js`, `openings_keys.json`, per house `runs/<slug>/{emit,page,walk}.log`)
**The chain is NOT general: 0 of 8 entering houses pass the bars.** Nothing was changed for any of them. (13 sampled: 4 link no plan image, 1 has two plans.)
| House | image px/m | reader | rooms right (of page) | gate | converted | walk |
|---|---|---|---|---|---|---|
| ambience 100 | — (927 px wide) | **no scale** | — | — | — | — |
| ambience 88 | — (1312 px wide) | **no scale** | — | — | — | — |
| ambience 110 | 72 | ok | 4 / 11 | qualifies | **yes** (7 doors, 8 windows, 32 walls) | PLB 9, ELEC 51 |
| ambience 209 | 48 | ok | 7 / 15 | blocked 6 | no | — |
| ambience 77 | 49 | ok | 1 / 8 | blocked 30 | no | — |
| compact 42 | 49 | ok | 3 / 6 | blocked 1 (gable wall outside the roof) | no | — |
| compact 45 | 49 | ok | 4 / 6 | blocked 1 (a size mismatch a person may accept; the file lists grid / dimension codes only) | no | — |
| compact 60 | 95 | ok | **8 / 8** | blocked 3 (one door without a host) | no | — |
- **Openings against the two blind keys** (the third house's totals were on screen before it could be keyed, so it is not used): ambience 110: interior doors 6 / 6, exterior doors **1 / 4**, windows 8 / 5 (three glazed doors read as windows). Ambience 209: windows 19 / 19, exterior doors **10 / 5**, interior doors **1 / 8** (inside doors of a courtyard plan taken as outside). Both FAIL.
- **The arc falsifier (W-S73b) also fails on compact 42 and 45** (1 of 14 solid stretches).
- **Causes, in the order they explain the failures:**
  1. **Resolution.** Every house at ~49 px/m does badly. `normalize` shrinks a plan whose wall exceeds 31 px to a 16 px wall: compact 42 / 45 (38 / 40 px) went from 1600 to ~650 px wide. **Compact 56 and 60 sit exactly on the 31 px edge and stayed at full size: §73-§75 succeeded partly by that luck.** The ambience images are small at source (927-1312 px), a separate limit.
  2. **Openings the importer cannot host** (`no_host_cut`, `opening_gap_unbounded`, `fill_no_void`, `opening_outside_wall`): compact 60, ambience 209 and 77. The §73-§74 wall-piece rules were fitted to one house's junctions.
  3. **Inside / outside** by flood fill fails on courtyard (U) plans, and rooms that leak outdoors take their doors and floor area with them (ambience 209: slab 140 m² against a page net area of 205 m²).
- **What held:** the scale routes where a scale was read (overall vs openings within 1 % on compact 42 / 45 / 60); room naming where walls close (compact 60 all 8); the library-part and acceptance route; the walker into whatever rooms exist (ambience 110).
- **Method lesson:** rule 8 again, one level up: one HOUSE makes constants look universal as surely as one office does. A blind sample goes in before "done" is said.

## §77 SPEC — §76 CAUSE 1: THE RESOLUTION RULE SHRINKS TO THE BAND'S EDGE, NOT TO ITS MIDDLE (2026-12-08; written before code)
**Issue (§76 cause 1):** `hartl_common.normalize` resamples a plan whose wall lies outside `band=(3, 31)` px so its wall is **16 px** (Hartl's median). Above the band, that is a shrink to about half the band's top, and thin interior walls go with it.
**Measured first (`§R77_PROBE`, scratch probe over the §76 plans + Compact 56, the frozen code):**
| plan | source px | after the cap | wall px | out width now |
|---|---|---|---|---|
| compact 56 | 7959 | 1600 | 31.0 | 1600 (on the edge: not resampled) |
| compact 60 | 7969 | 1600 | 31.0 | 1600 (on the edge) |
| compact 42 | 6540 | 1600 | 38.0 | **674** |
| compact 45 | 6133 | 1600 | 40.0 | **640** |
| ambience 100 / 209 / 77 | 927 / 1062 / 1090 | — | 15 | unchanged |
| ambience 110 / 88 | 1255 / 1312 | — | 23 / 22 | unchanged |
The Bien-Zenker pilot (run b3, 33 plans) has 9 plans shrunk the same way (walls 36-64 px → 16; `§HR_RESAMPLE` in `b3.log`). **Hartl: 0 plans resampled** (no `§HR_RESAMPLE` line in r9 / r10). `scan2dxf.py` (the German house) does not call `normalize`.
**Rule (one generic change, no style entry):** a plan whose wall is **above** the band is resampled so its wall equals the band's **top (31 px)**, not 16: the smallest change that brings it into the range measured to work (Compact 56 / 60 converted at exactly 31 px). Below the band nothing changes (resample to 16). The cost cap (3300 → 1600 px wide) is unchanged.
Not chosen: no shrink at all. That puts walls of 38-64 px into rules that were never run on them (the `opening3` 3 px stroke removal and the 9 px silhouette close are fixed in px).
**Witnesses (bars fixed now; a miss is reported, nothing is tuned to it):**
| # | Claim | Pass / falsifier |
|---|---|---|
| **W-S77a** | the rule is the only change | probe re-run: compact 42 / 45 out at 1600·31/38 ≈ 1305 / 1600·31/40 = 1240 px wide, wall 31 ± 1 px; every plan now within the band is unchanged |
| **W-S77b** | the guards are untouched | Hartl batch: per-plan logs byte-identical to r10 (0 plans in its resample branch); Compact 56 emit log byte-identical to `runs/s74/emit.log`; the five Ambience emit logs byte-identical to §76 |
| **W-S77c** | the larger sample moves the right way | Bien-Zenker batch b4 vs b3 (same flags): single-label room median and within-5 % stated for the 9 resampled plans and for all 33; the other-plan falsifier must stay > 40 %. A worse median on the 9 is a FAIL of the rule |
| **W-S77d** | the §76 chain on the two affected houses | compact 42 / 45 re-emitted and run through stages 3-6 with the §76 bars; their causes now stated afresh (rooms right, gate rows by code, arc falsifier W-S73b) |
Then §76 cause 2 (openings the importer cannot host) starts from whatever W-S77d leaves.

### §77 RESULT (2026-12-08; private: `~/Projects/BienZenker/runs/b4.log` vs `b3`, `~/Projects/HartlHaus/runs/r11.log` vs `r10`, `runs/s77/`, `blind/runs/` vs the archived `blind/runs_s76/`)
**The rule FAILS its own bar (W-S77c) and is NOT merged** (code: bim-compiler branch `pdf2bim/s77-resolution`, `hartl_common.py` +4 / −3). The bigger finding: **resolution is not what blocks the §76 houses.**
| # | Result |
|---|---|
| **W-S77a PASS** | compact 42: 1600 → 1305 px wide, compact 45: 1600 → 1240 px, wall 31.0 px on both; the other 7 plans unchanged (`§R77_PROBE`) |
| **W-S77b PASS** | Hartl r11: 122 / 122 per-plan logs byte-identical to r10, 0 plans resampled, `§HB_REGRESSION 0 changed`; Compact 56 emit log byte-identical to §74, page `§RESULT judged=10 fails=0 PASS`; ambience 100 / 110 / 209 / 77 / 88 + compact 60 emit logs byte-identical to §76 |
| **W-S77c FAIL** | the 9 plans the old rule shrank: single-label median **2.53 % → 2.78 %** (the stated FAIL), but n 21 → 26 and within 5 % 13 → 19 (62 → 73 %); 1 plan lost (Celebration 139 DG → INCONCLUSIVE), EVO 154 EG / OG went from gross misses (431 % / 35 %) to 3.5 % / 0.9 %. All 33: median **4.78 % → 3.73 %**, within 5 % 47 / 90 → 53 / 95, judged 28 → 27; falsifier 59.7 % → 54.1 % (still far above) |
| **W-S77d** | compact 42: rooms right **3 → 4 of 6**, gate still blocked by the same row (`GAP:roof_gable_wall_outside`, the gable wall at x 8.48-8.81 m); compact 45: rooms **4 → 3 of 6** (a ring named `BED`, a misread), arc falsifier W-S73b now PASS (0 / 14), gate 2 `fill_size_mismatch` door rows a person may accept, which the acceptance file does not list. **0 of 8 still pass** |
- **What it means:** a shrink to the band's top reads MORE rooms and removes two gross misses, but the bar was the median of the 9 and it got worse; per method, the rule is not changed after the run to pass. The §76 gates block on wall / roof geometry and on door-size rows, not on the pixel scale: **cause 1 is not the blocker; cause 2 is next** (compact 60 is one door short with all 8 rooms right, and compact 42's gable wall sits outside the roof).
- **If resolution is ever reopened:** compare per room (the same printed label in b3 and b4), not the median of two different populations. Write that bar before a new run; it was not tried here.

## §78 SPEC — §76 CAUSE 2, PART 1: AN OPENING TAKES THE FACES OF THE WALL IT SITS IN (2026-12-08; written before code)
**Issue:** compact 60 is one door short (`fill_no_void` + `no_host_cut` + `opening_gap_unbounded` on one door, all 8 rooms right). Measured in its `plan_eg.dxf`: the east wall's long pieces have the outer face at **6779.0 mm**; its two windows, the door between them and the piers the emitter added for them have **6736.8**. The importer only bridges an opening between pieces of EXACTLY its band, so the door sees the nearest 6779 pieces **5.19 m** apart (`gap_max` 5). §73.2 wrote the rule *"each opening's band is its hosts' snapped band"*; the code approximates it by snapping faces within 40 mm, and 42.2 mm escaped.
**Measured first (`§CE_FACE_STEPS`, a diagnostic line added to the emitter, no behaviour; 9 houses incl. Compact 56):** faces that still differ between touching, collinear neighbours after the 40 mm snap are **2-6 px** on every house (compact, 10.5 mm / px: 42.2 = 4 px, 63.1 = 6 px; ambience, 20.4 mm / px: 40.8 = 2 px … 124.8 = 6 px); most pairs are wall-to-opening (`WO`). The noise is in pixels, so no millimetre tolerance fits all scales: the rule must not be a tolerance.
**Rule (implements §73.2 as written; walls are not touched):** after face snapping, each door / window takes the two faces of its host: the nearest TRACED wall piece of the same direction, along its axis on either side, whose band overlaps the opening's band by at least half the opening's thickness. When the nearest pieces on the two sides differ, the longer piece wins. An opening with no such piece keeps its own band and is logged (`§CE_BAND_HOST none`). Jamb pieces (§73.2) are then cut to the new band as before. Each move is logged `§CE_BAND_HOST #i moved=<mm>`.
**Witnesses (bars fixed now):**
| # | Claim | Pass / falsifier |
|---|---|---|
| **W-S78a** | the compact 60 door is hosted | its 3 gate rows gone; gate qualifies with `accept.json`; then the §76 bars on compact 60 (converts, rooms ≥ 75 % right with no wrong name, PLB and ELEC > 0) |
| **W-S78b** | no wrong host | every `moved` ≤ half the opening's thickness (a bigger move means it took a wall it is not in = FAIL) |
| **W-S78c** | it never makes a house worse | per house, gate rows of `no_host_cut` / `opening_gap_unbounded` / `fill_no_void` / `opening_outside_wall` after ≤ before, on all 8 entering houses |
| **W-S78d** | guards | Compact 56 page `§RESULT … fails=0` and its walk (rooms placed as in §75); the reader (`hartl_*`) untouched by construction (the change is in `catalogue_emit.py` only, `scan2dxf.py` does not import it) |

### §78.1 AMENDMENT (2026-12-08, after run 1; bars unchanged)
**Run 1:** compact 60's 3 hosting rows gone, but 2 `fill_size_mismatch` rows came instead (doors D1168 / D1137, Δw −1.33 / −0.24 m). Cause, from the two `plan_eg.dxf`: the west wall's long traced pieces have the outer face at **0.0**, one short traced pier between two doors reads **42.2**; "the nearest traced piece" took that outlier for door #8, so the doors on either side of it ended on different bands. W-S78b / c held (0 wrong hosts, no house worse).
**Rule changed to:** the host faces are each face's **length-weighted median over every traced piece of the opening's wall line** (same direction, band overlapping the opening's by ≥ half its thickness), not the nearest piece. Walls are still not moved.

### §78.2 AMENDMENT (2026-12-08, after run 2; bars unchanged)
**Run 2:** **compact 60 PASSES the §76 bars** (gate clean, converts: page 10 / 0, rooms 8 / 8 right, walk PLB 6 placed + ELEC, W-S75c 7 / 0); **compact 45 now converts** (gate clean, page 10 / 0) but rooms 4 / 6 (67 % < 75 %); Compact 56 page 10 / 0. **W-S78b FAILS: 3 wrong hosts** (ambience 209 #6, ambience 77 #2 / #13): thin interior openings (100-145 mm) whose "line" took in a thicker wall's piece (77 #13: 143 → 285 mm). New size rows: compact 42 one door 7 mm off (`fill_size_mismatch`, tol 5 mm), ambience 209 one window 0.25 m off.
**Rule changed to:** a traced piece is in the opening's line only when EACH of its two faces lies within half the opening's thickness of the opening's face. **Honest consequence: W-S78b is now true by construction** (a median of values each within the bound stays within it), so it no longer tests anything; what tests the rule from here is W-S78a / c / d on the chain.

### §78 RESULT (2026-12-08, run 3 = the §78.2 rule; private `~/Projects/BienZenker/blind/runs/` (runs 1 / 2 archived as `runs_s77`, `runs_s78r1`, `runs_s78r2`; §76 as `runs_s76`), `runs/s78/`)
**One house now passes the §76 bars: compact 60** (0 of 8 → **1 of 8**). Code: bim-compiler `catalogue_emit.py` `band_host()` (+ the `§CE_FACE_STEPS` diagnostic).
| House | §76 gate rows | §78 gate rows | page | rooms right | walk |
|---|---|---|---|---|---|
| **compact 60** | fill_no_void 1, no_host_cut 1, gap_unbounded 1 | **none** | **10 / 0** | **8 / 8** | **PLB 6, ELEC 47** → **PASS** |
| compact 45 | fill_size_mismatch 1 | **none** | **10 / 0** | 4 / 6 (67 %) | PLB 3, ELEC 24 → rooms bar FAIL |
| ambience 110 | none | none | 10 / 0 | 4 / 11 | PLB 9, ELEC 51 (unchanged) |
| compact 42 | roof_gable_wall_outside 1 | the same + **fill_size_mismatch 1** (a door 7 mm off, tol 5) | blocked | 3 / 6 | — |
| ambience 209 | no_host 3, gap 2, outside 1 | no_host 2, gap 1, outside 1 + **fill / type size 1 each** (a window 0.25 m off) | blocked | 7 / 15 | — |
| ambience 77 | fill_no_void 8, no_host 11, gap 5, outside 5, elev 1 | fill_no_void 8, no_host 11, gap 4, **outside 6**, elev 1 | blocked | 1 / 8 | — |
- **W-S78a PASS** (compact 60). **W-S78b** true by construction since §78.2 (see there; it FAILED in run 2). **W-S78c PASS by its letter** (the four hosting kinds per house: 209 6 → 4, 77 29 → 29, compact 42 0 → 0, 45 0 → 0, 60 3 → 0), **but stated plainly: two NEW size rows** came (compact 42 door, ambience 209 window), a kind outside the four. **W-S78d PASS:** Compact 56 page `§RESULT judged=10 fails=0 PASS`, walk PLB 6 / ELEC 47 / W-S75c 7 / 0, its 8 `§CE_ROOM` lines identical to §74; the reader untouched.
- **Left of §76 cause 2, by house:** compact 42 = a gable wall outside the roof (wall / roof geometry) + a 7 mm door; ambience 77 / 209 = openings with NO wall piece on one side (`before: null` / `after: null`), **printed heads above the default wall height** (ambience 77: head 2710 > wall 2630 = `opening_outside_wall`), a 7.21 m window (a misread label). Then cause 3 (inside / outside on courtyard plans) and the room-naming misses (compact 45: `KOCHEN/JESSEN/WOHNEN` one merged ring; ambience 110 4 / 11).

## §79 SPEC — §76 CAUSE 2, PART 2: COMPACT 42 (A ONE-SLOPE GABLE WALL; A DOOR 7 MM WIDE OF ITS PART) (2026-12-08; written before code)
**(a) The gable wall** (importer, bim-ootb `prompts/DXF2BIM_MODELLER_LANE.md` §L54): compact 42's east gable wall covers one slope only; its eave end is under z0 and the §L50 end clip ran only for walls crossing a ridge. W-L54 G4 / G5 + red control; on the real page the `roof_gable_wall_outside` row went (measured: gate rows → `fill_size_mismatch` 1 only).
**(b) The door** (emitter): door #10 (printed 112 / 222, part 1120) is hosted on its line's band (§78), but the two TRACED pieces of the old outlier band beside it end 3.5 mm short of each jamb (−3709.0 / −4836.0 against the edges −3712.5 / −4832.5), so the importer's gap is 1127 (Δw −7 mm, tol 5). Before §78 the exact-band step trimmed them by chance. **Rule:** every piece of the opening's wall LINE (§78.2: both faces within half the opening's thickness) that ends within reach (150 mm) of a jamb, coming from outside the opening, ends exactly at that jamb. Logged `§CE_JAMB_TRIM n=`.
**Bars:** compact 42 gate qualifies; per house, gate rows of every kind ≤ §78 run 3; compact 45 / 60 / ambience 110 / Compact 56 still page `fails=0` and walk PASS; then the §76 bars on compact 42 (rooms ≥ 75 % right with no wrong name is the remaining test: it named 3 / 6 in §78).

### §79 RESULT (2026-12-08; private `~/Projects/BienZenker/blind/runs/` (§78 archived as `runs_s78`), `runs/s79/`)
**Compact 42 now converts** (gate clean, page 10 / 0, walk PLB 6 / ELEC 31, W-S75c 7 / 0). **4 of 8 houses convert end to end** (compact 42, 45, 60, ambience 110); **1 of 8 passes all §76 bars** (compact 60): the other three fail on ROOM NAMING only (compact 42 3 / 6, compact 45 4 / 6, ambience 110 4 / 11).
- (a) importer §L54 PASS (see there; 0 per-witness differences vs main, DE-1 12 / 0, Convert 94 / 33 / 33). (b) `§CE_JAMB_TRIM` n = 8-25 per house; compact 42's 7 mm door row gone.
- **Bars:** gate rows per house, every kind, ≤ §78 run 3 on all 8 (ambience 209 / 77 identical, the compacts and 110 all 0). Compact 45 / 60 / ambience 110 page 10 / 0 + walk PASS; Compact 56 page 10 / 0, walk PLB 6 / ELEC 47, W-S75c 7 / 0.
- **Left:** ambience 77 / 209 = openings with no wall piece on one side, printed heads above the default wall height (77: 2710 > 2630), a misread 7.21 m window; then cause 3 (courtyard inside / outside); and now the biggest single blocker of the bars: **room naming** (merged open-plan rings `KOCHEN/ESSEN`, `KOCHEN/JESSEN/WOHNEN`, rings named off by area).

## §80 SPEC — ROOM NAMING, PART 1: A PIER CONTINUES ITS WALL IN BOTH DIRECTIONS (2026-12-08; written before code)
**Issue (§79 RESULT: three houses convert but miss the rooms bar):** in open-plan living spaces the room boundary is in the wrong place. Compact 42: page Kochen/Essen 11.99 + Wohnzimmer 8.26 = 20.25 m²; the emitter makes 15.10 + 4.39 = 19.49 (the sum holds, the split line is 1.5 m too low: the 3.1 m² strip between them).
**Measured first (`§PW_PASS_CANDIDATES` / `§PW_PASS_PIECES`, diagnostic lines in `plan_walls.pass_through`, env `PW_PASS_DIAG=1`, no behaviour):** the §71 rule 4 pass-through ("from each wall end, a strip of that wall's band along its axis to the first wall; the shortest that separates the labels") had ONE separating candidate on compact 42, the 102 px strip at the bedroom's top-wall line. The architect's boundary is the line of the kitchen's south wall stub, piece (449, 233, 463, 254) px: 14 x 21 px, so it is classed **V** and its strip is only tried up / down; along H it would run 92 px to the next wall and be the shortest. Also measured, NOT this section: the area labels `11.99` / `11.07` are read as `1.99` / `1.07` (compact 42 / 45: a leading 1 lost), and compact 42's `TECHNIK` name is not read.
**Rule:** a wall piece whose long side is less than twice its short side is a PIER: its pass-through strips are tried along BOTH axes (with its band across each). Every other piece unchanged; the shortest separating strip still wins; selection still reads label positions only.
**Witnesses (bars fixed now):**
| # | Claim | Pass / falsifier |
|---|---|---|
| **W-S80a** | compact 42's split moves to the stub line | its two open-plan rooms within 5 % of 11.99 / 8.26 (judge.js), rooms right 3 → ≥ 4 of 6 |
| **W-S80b** | it does not make another house worse | judge.js rooms right per house ≥ §79 on all 6 houses with rooms (110, 209, 77, 42, 45, 60); Compact 56: its named rings within 5 % of its key ≥ §75 (6 of 8) |
| **W-S80c** | the wider sample | `plan_walls.py --s72` on r10 (Hartl) + b3 (Bien-Zenker): W3 within-5 % count and median not worse than before the change, W-F2 (rotated areas) still ≤ 1 / 4 |
| **W-S80d** | the chain still converts | the 4 converting houses page `fails=0`, walk PASS |

### §80 RESULT (2026-12-08; private scratch emits of compact 42, logs read; no chain run)
**W-S80a FAILS; the rule is NOT merged** (bim-compiler branch `pdf2bim/s80-pier-NOT-MERGED`, `plan_walls.py` +9 / −1). Only the env-gated diagnostic lines are merged (`PW_PASS_DIAG=1`: `§PW_PASS_PIECES`, `§PW_PASS_CANDIDATES`); without the env the compact 42 emit log is byte-identical to §79.
- **What the rule did:** compact 42's split moved to the kitchen stub line, as measured: the pier's H strip (93 px) is now the shortest separating candidate (before: 102 px at the bedroom wall line). **Kitchen 11.50 m² (page 11.99, −4.1 %, inside the bar), living 7.65 (page 8.26, −7.4 %, outside)**; the kitchen ring's name became `KOCHEN/ESSEN/BAD`: a stray `BAD` token now falls inside the smaller ring, which judge.js counts as a wrong name. The bar asked for both rooms within 5 %: FAIL. W-S80b-d not run (the rule failed its first bar; nothing to protect).
- **Measured on the way (each its own next item, none started):** (1) area labels `11.99` / `11.07` read as `1.99` / `1.07` (a leading 1 lost, compact 42 / 45); (2) a stray vocabulary token (`BAD`) inside a ring makes a wrong name: names need a rule for which tokens belong to a room (position near the area label?); (3) compact 42's `TECHNIK` is not read; (4) open-plan sums: page 20.25 m², traced 19.15-19.49, so ~1 m² of the open space is not in either ring.
- **Next for room naming:** (2) first: it turns an inside-the-bar room into a wrong name; then retry the split with the name fault gone (the §80 branch exists).

### §81.1 CORRECTIONS (2026-12-09, owner: *"are we learning from the previous 2D phases since Shed, Jebel, German House and is the default during arrange concept still intact?"* and *"how come 2D can drift from what was done?"*)
- **§81's owner question was drift.** The 2D doctrine already answered it: a value the drawing does not state gets a best guess with its basis, shown YELLOW for the user to accept or edit (DXF2BIM §D108 "salvage best effort shape", §D114 / §D115 "default rules first … the landed best 2D to BIM tool", Arrange's yellow effective markings, doors on `A-DOOR-DFLT` §F7 D18). Owner 2026-12-09: *"Go for best guess and let user edit to their confidence."* The open-plan boundary is such a value → §82.
- **§L54's "0 per-witness differences vs main" covered 136 of 145 witnesses:** both runs lacked `SHED_RAW_DIR`, so 9 shed-set witnesses skipped. Re-run with it: Arrange, evidence and yellow-group give the same failures on main as with §L54 (A11a, E2 x 2 are stale since DXF2BIM §D114, see §D116 there; §L54 touches only `gableWalls`).
- **Start-of-session rule for this lane (added to the ▶ START HERE box):** read DXF2BIM `ARRANGE.md` behaviour 1-7 and ARCHITECT_REVIEW §D108 / §D114 / §D115 before deciding how an unstated value is handled; run the witness runner with `SHED_RAW_DIR`.

## §82.0 FINDING — THE CATALOGUE EMITTER LAUNDERS TYPE DEFAULTS INTO STATED MARKINGS (2026-12-09; owner: *"is the 2D yellow marker default principle intact and still applicable? Note it has own building type to segregate its default sets"*)
**The principle in the Modeller holds:** `modeller/element_defaults.json` = 102 base defaults + building types `General` (no overrides), `German Einfamilienhaus` (3 overrides, sourced: DE-1 + the Hartl pages), `Farming Shed` (6, sourced); one resolver `dxf2defaults.js` (drawing `@DEFAULT` > editor choice > building type > base, each row tagged `guess` / `standard` + the type name); witnesses on main with `SHED_RAW_DIR`: `german_type`, `type_tie`, `yellow_rules`, `yellow_group` PASS, `edefaults` E2 / E3 PASS (E1 a stale count, DXF2BIM §D116.1).
**Where it is broken: this lane's catalogue emitter (§73-§79).** §69 required *"plan + roof + 4 elevations, every height a registry default row"*. `catalogue_emit.py` (lines 322-326) instead resolves the German type ITSELF (a second, partial copy of `dxf2defaults`: no editor choice, no drawing precedence) and writes the results as STATED markings: `@LEVEL=2.63` / `@ROOF=<ridge>` on the roof sheet, `@Z=0` + `@Z=2.63` + level lines on every elevation, door heads 2210 in `@SCHEDULE`. Markings in the file are accepted, not yellow (ARRANGE.md Behaviour 3), so on the page wall height, ridge and head height read as the drawing's facts. Only `@DEFAULT=building.type,German Einfamilienhaus` passes through the default system (itself the emitter's classification of the catalogue).
**What is legitimately stated:** pitch (printed on the house page), opening sizes READ from the plan's `w/h` labels, MEASURED widths, the scale, room names and areas.
**Fix (spec before code, §82.1):** the emitter states only what the plan or page prints or what it measured; every value it takes from the registry is left to the Modeller's resolver so it arrives yellow with its type and basis (the gate's need for 4 elevations, §69, must then be met by the importer's own derived / yellow path, or the elevation heights carried as yellow suggestions — to be measured first). The §82 open-plan room boundary follows the same rule: a ring on `A-AREA-DFLT`, yellow on import.

### §82.0b ADDENDUM (2026-12-09; owner: *"Harden the rule/s. Has analysis of the other 2D sources helpful in the German haus default formulation?"*)
- **Rules hardened:** DXF2BIM §D117 R1-R4 (a type is thin; it changes building facts only; one resolver, writers never launder; a full witness run needs `SHED_RAW_DIR`). Witnesses: W-TYPE-RULES 7 / 0, the runner refuses without the env, **W-NO-LAUNDER RED** for `catalogue_emit.py` AND `raster_emit.py` (the German house's own writer takes `wall.height`, `window.sill`, `window.height`, `synth.slab.thickness` from the registry) → §82.1 covers both writers.
- **Did the catalogue sources shape the German type? Only the pitch.** Measured (private indexes): `roof.slope_deg = 22` came from Hartl (34 of 72 pages print 22°); **Bien-Zenker confirms it independently** (8 of 20 Satteldach pages, the mode; 5° and 25° 5 each) — not yet cited in the basis. Wall height 2.63, slab 0.225, gable window: DE-1 only (one house); overhang 0.5: DE-1 + forum practice. **Not fed back:** Bien-Zenker prints `KNIESTOCK` on 21 of 31 pages (20 cm on 14, 160 on 5, 269 on 2) and the registry has no knee-wall key; its plans' door heads read 2.21 m (the emitted plans: 2210 on 80 of 93 doors, the unlabelled ones take the plan's most common printed head), the German type has no `door.height` override (base 2.1). §65 NEXT (c) "the two-maker defaults (pitch, knee wall) into the registry with sources" was never done.
- **Next, in order:** §82.1 (both writers stop laundering; the gate's 4-elevation need met by yellow values), then the registry evidence update (pitch basis cites both makers; candidate German overrides `door.height` 2.21 and a knee-wall key, each spec + witness first, DE-1 page guard), then §82 (open-plan boundary from printed areas, yellow).

## §82.1 SPEC — THE 2D WRITERS STOP LAUNDERING (owner 2026-12-09 chose *"Plan-only path"*; written before code)
**Measured first** (the importer's own `readSheets` + `convert` on Compact 56): the importer has no yellow route for an unstated height; dropping the writer's `@Z=2.63` / roof `@LEVEL`/`@ROOF` / the elevations makes it refuse the set. So the importer gains the PLAN-ONLY path (bim-ootb DXF2BIM_MODELLER_LANE.md **§L55**), and the writer then states only what the source prints or what it measured.
**`catalogue_emit.py` (a)** writes: the plan (walls, openings, `@SCHEDULE` with READ widths / heights; a window's sill only where the plan's printed head and the label give it), rooms, the slab outline WITHOUT a thickness; the roof sheet with the outline, ridge line WITHOUT a height, `@PITCH` (printed), `@DEFAULT=building.type,German Einfamilienhaus`, no `@LEVEL` / `@ROOF`; **no elevations**. It no longer reads `element_defaults.json` nor asks `dxf2defaults.js`. The doors with no printed full height get no height (the importer's `door.height`, yellow).
**`raster_emit.py` (b)** (DE-1, which HAS scanned elevations and a section): its registry reads are fallbacks for values the scan does not give; measured and fixed as a separate step after (a), with the DE-1 page guard (12 / 0).
**Witnesses:** W-NO-LAUNDER N1 for `catalogue_emit.py` turns green after (a), fully green after (b); W-L55 (importer); Compact 56 page on the new writer qualifies with `GAP:heights_defaulted` rows; the 8 blind bungalows re-run (no fewer converting than 4).

### §82.1 RESULT (a) (2026-12-09)
- `catalogue_emit.py` writes plan + roof only: no elevations, no `@LEVEL` / `@ROOF`, ridge line without a height, roof outline ON the wall envelope, slab outline with its top and no thickness; an unlabelled window gets no tag / schedule row; a door with no printed full height in the plan gets none (Compact 56 prints 2210). It no longer reads the registry nor asks the resolver; stale sheets of an earlier run are removed from `std/` (`§CE_STALE`). **W-NO-LAUNDER:** `catalogue_emit.py` clean; still RED for `raster_emit.py` until (b).
- Modeller side = DXF2BIM §L55 (RESULT there): Compact 56 page 11 / 0 with 5 yellow height rows, walk 7 / 0; blind eight 4 of 8 (the same four); DE-1 12 / 0.
- **Next:** (b) `raster_emit.py`, then §D118 phase 3 evidence, §82 (open-plan boundary), the DE-1 walk with rooms.

### §82.1 (b) SPEC — `raster_emit.py` (DE-1) stops laundering (2026-12-09; measured before code, not started)
**Measured** (the latest DE-1 emit log, private `~/Projects/DeutchesHaus/sessions/s56/run13/logs/34_emit.log`; the mechanism is unchanged on main):
- `wall.height` / `synth.slab.thickness`: **not used for DE-1.** `§RASTER_EMIT_HEIGHTS READ-GEOM (section …) OG level=2855 slab=225 roof_bottom=6120 | replaces DEFAULT …`; the registry is read for the log line and for the no-section fallback only (no current input takes that branch).
- `window.sill`: `§RASTER_EMIT_SILL` EG 7 × `900 (DEFAULT registry)`, all then replaced by the owner's Fenstertür rule (sill 0, 2275); the NE corner window keeps `sill 900 height 1200 (DEFAULT registry)`; every OG sill is READ (BRH label, 1020).
- `window.height`: **every window without its own rule is drawn on the elevations at the registry's 1200** (`gh_ = g.get('h', WH)`): the 10 OG windows and the 2 EG corner windows arrive as drawn elevation rectangles, i.e. as measured facts. This is the laundering that matters.
**Route (extract first, then yellow):**
1. **(b1) Measure** each window's head / height on the scanned elevation it appears in (the same kind of box measure as the gable window, §59.5), sill from the BRH label where printed; log `READ-GEOM` per window, with the falsifier that a window not visible on any elevation is listed, not guessed.
2. **(b2) What the scan does not give** is not written as a drawn height: the elevation draws no rectangle for it and the plan's `@SCHEDULE` states what was READ. The Modeller then needs a narrow rule, ONLY for a window whose schedule entry states a sill and no height (`@SCHEDULE=<fam>,window,<w>,,<sill>`, a marking-grammar change): `window.height` yellow (DXF2BIM §L55 rule 3 widened to that one case; spec there first). Any other missing elevation evidence stays blocking as today (the shed's gate must not weaken).
3. **(b3)** The no-section fallback (`H`, `SLAB` from the registry) is removed: without a section the writer leaves the heights to the plan-only path (§L55) or refuses with the reason.
**Witnesses:** W-NO-LAUNDER fully green; a new raster window-height witness on the DE-1 log (READ-GEOM count, the 1200 gone except as a yellow row); DE-1 page 12 / 0, Convert 94 / 33 / 33 (window heights may move: each change listed with old → new); shed set unchanged (runner with `SHED_RAW_DIR`, no new FAIL).

#### §82.1 (b1) SPEC — the measuring rule (2026-12-09, written before the module; first exploration on the s56/run13 work folders, private)
- **What is measured:** each plan window of the four elevations (`ANSICHT SÜD / NORD / OST / WEST`, page 2) = the window drawn there as a box of frame lines. **Edges = stroke centres**, both axes (the plan's widths are jamb stroke centre to centre, §43.16; measured first with the outer ink edge, every width came out +1.7 px = one stroke too wide).
- **Scale and position, from the drawing itself:** one x-map per view (offset) and ONE scale for the four elevations, fitted on the upper storey's windows: the plan's READ widths against the boxes found as closed rectangles. A height is then rows / k, datum-free. **Vertical datum:** the upper floor = the matched upper windows' bottom + their READ sill (BRH label); the ground floor = that + the section's READ storey level (2855).
- **Height of a window:** the longest run of rows where both jambs (at the mapped edges) carry ink, inside its storey's band, pushed to the frame line, then stroke centres.
- **Size class (noise, not a new rule):** a 1:200 elevation at 200 dpi is ~25 px/m (1 px = 40 mm), so single windows scatter ±1.5 px. Windows of the same storey and the same plan width are one GROUP: its median height, classed to the type's opening series (`opening_series` x·125 + 10, the series the widths use, §43.16); a member more than 2 px from the group median is a FINDING and not grouped. The class is accepted only if the median lies within 1 px of it.
- **Falsifiers (logged, never silent):** a matched box whose width disagrees with its plan width by > 1.5 px is a FINDING (not used); the views' scales must agree (spread printed, bar 2 %); a ground-storey window's measured sill is compared with the set's READ BRH (independent: it goes through the section's level); a window with no jamb pair on its face is **NOT-VISIBLE: listed, not guessed**; no view with 2 matched upper windows = INCONCLUSIVE, nothing applied.
- **What it may change:** only a window whose height today is the registry's `window.height`. A ground-storey Fenstertür (owner default 2026-11-24, which says itself *"a READ sill would win"*) is compared, not changed, in (b1): where the elevation draws a window at the set's BRH the disagreement is listed for (b1 apply).
- **Bar:** every upper-storey window matched with its width within 1.5 px; scale spread ≤ 2 %; the class of each group stated with its margin; the sheets byte-identical to the public `samples/german_house_scan` while the measure is log-only (the Modeller binds a window family within `FILL.size_tol` 5 mm, and the library's German windows are all 1.20 m high: a new height needs its families generated and published first, = (b1 apply)).

#### §82.1 (b1) RESULT (2026-12-09; `raster_elev_windows.py`, wired in `raster_emit.py` LOG-ONLY; witness `witness_elev_windows.py` W-S82b1; logs private: a full `scan2dxf.py` run on the DE-1 scan, `34_emit.log`)
- **Full chain:** 34 / 34 steps exit 0 (9 min); the 7 sheets **byte-identical** to the public `samples/german_house_scan` (so the page guard's input is unchanged: 12 / 0, Convert 94 / 33 / 33 as published). **W-S82b1 7 / 0** on that log; on a log without the measure it says INCONCLUSIVE (exit 2), not PASS. W-NO-LAUNDER still RED for `raster_emit.py` (expected until (b1 apply) + (b2) + (b3)).
- **Scale:** one k = 25.361 px/m for the four elevations (S 25.491, N 25.304, E 25.361; spread 0.7 %; W has one upper window and takes the shared k). Widths at stroke centres vs the plan: 10 checks, |d| ≤ 1.3 px except OG W1010 (−1.6 px → FINDING, not used).
- **The issue, measured:** the upper storey's eight 1510 windows read 1222-1321 mm (median **1282**, 2.08 px above the registry's 1200), the 1010 one 1282 → class **1260** (DIN 4172 series, margin +22 mm = 0.56 px). So **9 OG windows: drawn 1200 (registry) → 1260 READ-GEOM**; their sill 1020 READ (BRH) stays. Garage S 1260 window: height 1200 → **1010**, sill 900 (registry) → measured 1312.
- **Listed, not guessed:** the two EG corner windows (N1900, E1945) have no jamb pair on their elevations (NOT-VISIBLE) → stay registry 1200 for now = (b2) yellow; OG W1010 (width FINDING).
- **Findings against today's rules (for (b1 apply)):** (1) **three EG openings the owner's Fenstertür default makes full-height (N1510, W1010 × 2) are drawn on the elevations as WINDOWS at the set's BRH** (measured sill 977 via the section level vs BRH 1020 = 1.1 px; height 1222 → class 1260). That default says itself *"a READ sill would win"*, so apply = sill 1020, height 1260. E1510 and S3010 (east) reach their floor: the rule AGREES. S3010 (west) and the side light are disturbed by drawn figures in front: rule kept. (2) **Garage S1010 is drawn as a DOOR** down to its floor (height 2326): the plan reader writes a window there; owner item, not applied.
- **Why LOG-ONLY:** the Modeller binds a window family within `FILL.size_tol` 5 mm (`dxf2shell_config.js`), and every German window family in the library is 1.20 m high (`gen_werkplan_window_families.py` takes `window.height` from the registry). Writing 1260 now would leave those windows unbound (blocking).
- **Next = (b1 apply):** (i) `gen_werkplan_window_families.py` takes the measured heights (1510 × 1260, 1010 × 1260, 1260 × 1010) instead of the registry's, migration + library build, uploaded BESIDE live, the owner flips; (ii) `raster_emit.py` then writes the READ-GEOM heights (and the three EG windows' BRH sill), log line old → new; (iii) DE-1 page guard re-run (counts may move: each change listed). Then (b2) / (b3) as specified above.

#### §82.1 (b1 apply) SPEC (2026-12-09, owner: *"yes"* to generating the families and uploading beside live; written before code)
- **Writer (`raster_emit.py`):** a window whose height today is the registry's and whose group class is ACCEPTED takes that class as its height (9 OG windows → 1260; garage S1260 → 1010 with its MEASURED sill, raw mm: the garage prints no BRH). The three EG openings the elevation draws as windows at the set's BRH (N1510, W1010 × 2) leave the Fenstertür default: sill = the set's READ BRH 1020, height = their group class 1260 (the default's own rule: *"a READ sill would win"*); `fenstertueren.json` loses them. Every change: one `§RASTER_EMIT_WINDOW_HEIGHT … APPLIED old → new` line. Unchanged: the 2 corner windows (NOT-VISIBLE, (b2)), OG W1010 (width FINDING), garage S1010 (drawn as a door: owner item), the window doors that reach their floor, the side light. The emit writes `elev_windows.json` (the applied sizes, for the family generator).
- **Families (`gen_werkplan_window_families.py` → `migration/CL020_werkplan_measured_window_heights.sql`):** the sizes of `elev_windows.json` not already in CL009-CL019: expected **DEWP_W1510_1510x1260, DEWP_W1010_1010x1260, DEWP_W1260d240_1260x1010** (3 families, 6 map rows, 6 meshes); description and map provenance name the height source (the generator gains an optional `height_source`; today it writes "+ registry" for every height). No window family of these sizes (±5 mm) exists in the live library (checked on a rebuild of it: CL006-CL019 on the local DB reproduces the live sha 3dcb16af81b1 exactly).
- **Library:** live rebuild + CL020 → `export_library_subset.js --full`; `types/library_next_publish.json` states the 3 families / 6 map rows BEFORE W-LIB-PUB runs (P1 old meshes byte-equal, P2 old families resolve as before, P3 Duplex samples unchanged, P4 exactly the stated additions). Page witness on the NEW sheets with the NEW export served locally (`SCAN_LIB_DIR`): gate qualifies 0 blocking, each count change listed. Then upload `<sha12>/` beside live, every shard read back from the public URL; `latest.json` NOT touched (the owner flips).

#### §82.1 (b1 apply) RESULT (2026-12-09; logs private scratch: emit on the full run's work folders = step 34, page logs, `upload.log`)
- **Writer:** 13 windows APPLIED, each `§RASTER_EMIT_WINDOW_HEIGHT … APPLIED` line old → new: 9 OG 1200 → **1260** (sill 1020 READ); EG N1510 + W1010 × 2 sill 0 / 2275 → **1020 / 1260** (window doors → windows, `fenstertueren.json` 6 → 3); garage S1260 900 / 1200 → **1312 / 1010** (under its wall top 2530). Unchanged as specified: 2 corner windows (NOT-VISIBLE), OG W1010 (width FINDING), garage S1010 (drawn as a door), E1510 + S3010 east (reach the floor), S3010 west + side light (disturbed measure). Only the 4 elevation sheets change; plans and roof byte-identical. **W-S82b1 8 / 0** (W8: every applied height = its group class).
- **Families:** `migration/CL020_werkplan_measured_window_heights.sql` = exactly DEWP_W1510_1510x1260, DEWP_W1010_1010x1260, DEWP_W1260d240_1260x1010 (3 families, 6 map rows, 6 meshes). The generator names the measured height source (header, description, map provenance) instead of "+ registry".
- **Library `5db3829800d9`** = the live `3dcb16af81b1` (CL006-CL019 on the local DB reproduces its sha exactly; the shards byte-equal; the index differs only in the source file name, so the export is made from a file named `lib.db` as before) + CL020. **W-LIB-PUB 4 / 4:** P1 389 / 389 live meshes byte-equal, P2 99 / 99 families resolve as before, P3 the 8 marked Duplex samples (private `~/Projects/DeutchesHaus/sessions/s52/samples/`; the `deploy/dev/dxf/DX_*` sheets carry no marks and are refused) qualify with the same 36 fills / 158 elements on live and new, P4 exactly the 3 stated families + 6 map rows.
- **Page (real Modeller + Viewer, new sheets, new library served locally): 12 / 0**, gate qualifies 0 blocking, Convert **94 / 33 / 33** (unchanged); DB windows: OG 9 at z 3.875 h 1.26, EG 3 at 1.02 h 1.26, garage 1.312 h 1.01, corner windows 1.02 h 1.2. Advisories vs today's live run on the public sheets: 148 → 147, the one removed = a `GAP:type_defaulted` (OG 1010 × 1200 had two candidates; 1010 × 1260 binds alone); none added.
- **Uploaded BESIDE live:** `dxf2bim/library/5db3829800d9/` 206 / 206 files (index last), each absent before, gzip + `application/json`, read back from the public URL byte-equal; `latest.json` unchanged (still `3dcb16af81b1`, sha checked before and after).
- **⛔ The owner flips `latest.json` → `5db3829800d9`.** Until then the writer on master emits sheets the LIVE library cannot fully bind (the 1260 windows): use the public sample sheets, or serve the new library (`SCAN_LIB_DIR`). With the flip: replace bim-ootb `samples/german_house_scan` elevations with the new ones (README window list: OG 1.26 m) and re-run the page witness on the live URL. Rollback = put `latest.json` back to `3dcb16af81b1`.

#### §82.1 (b1 apply) FLIP RESULT (2026-12-09, owner: *"Okay, proceed."* after the advice to flip and keep the 3 EG openings as windows)
- **`dxf2bim/library/latest.json` → `5db3829800d9`** (was `3dcb16af81b1`). Before: the live object downloaded (155 bytes, compact JSON, gzip, `application/json`, etag recorded); the put conditional on that etag, same format (no trailing newline, gzip, `Content-Encoding: gzip`); served bytes == written, CORS `*` kept. Rollback = the same put with the `3dcb16af81b1` line (the old version stays on the bucket).
- **Page witness on the LIVE URL (no local library): 12 / 0**, `§DXF-LIB sha=5db3829800d9`, Convert 94 / 33 / 33, both on the writer's sheets and on the updated `samples/german_house_scan` (its 4 elevations replaced; plans and roof unchanged; the README's DB counts re-checked: 41 walls, 23 windows, 12 doors, 2 curtain walls, 9 fixtures, 1 stair, 4 slabs, 2 roofs, 33 openings = 127 rows).
- **Next:** (b2) the 2 corner windows' height yellow (DXF2BIM §L55 rule 3 widened, spec there first), (b3) the no-section fallback removed; the KIND of an unlabelled opening (the garage's S1010) is inferred by §82.2 (evidence → method → type convention → yellow), Modeller part first.

#### §82.1 (b2) + (b3) SPEC (2026-12-09; measured on the (b1 apply) emit log before code)
- **Measured:** after (b1 apply) three windows still have the registry's height drawn on an elevation, each with a READ sill (1020): EG N1900 + E1945 (the corner windows, NOT-VISIBLE) and OG W1010 (its elevation box: width FINDING). The garage S1010 has NO read sill and no read height (sill 900 / height 1200 registry; its elevation box reaches the floor = a door by §82.2): it is §82.2's, not (b2)'s. No house window hides behind the garage in DE-1 (no `GARAGE_HIDDEN_WINDOW` line).
- **(b2) writer:** a window whose height is still the registry's (no own rule, no READ-GEOM height) and whose sill is READ: the elevations draw NO box for it; its plan gets `@TAG=window,W<w>_<storey><face><along>` at its centre and `@SCHEDULE=<that>,window,<w>,,<sill>` (the importer's §L56: `window.height` yellow, the sill stated). One `§RASTER_EMIT_WINDOW_HEIGHT … SCHEDULE-SILL-ONLY` line each. The plan sheets are written AFTER the elevation measure (they were written before it).
- **(b3) writer:** the no-section fallback (`wall.height` / `synth.slab.thickness` from the registry; a single-plan set at `wall.height`) is removed: without a section's heights the writer REFUSES with the reason (`§RASTER_EMIT verdict=REFUSED`); a plan-only input is `catalogue_emit.py`'s (§82.1 a, §L55). The elevations' second `@Z` mark states the READ roof bottom (it stated the registry's `wall.height` at y = that value: the map is the same, the source is the drawing's).
- **What stays (named, not hidden):** `window.sill` / `window.height` from the registry for a window with no READ sill (DE-1: the garage S1010 only) until §82.2 infers its kind; listed by one `§RASTER_EMIT_REGISTRY_LEFT` line. **W-NO-LAUNDER therefore stays RED after (b2)/(b3)**, its message naming only those two keys; it turns green with §82.2.
- **Witnesses:** W-L56 (bim-ootb); a new `W-S82b2` on the emit log + sheets: 3 SCHEDULE-SILL-ONLY lines, 3 sill-only entries on the plans each with its tag, no elevation box at those windows, no `@Z` equal to the registry's `wall.height`, `REGISTRY_LEFT` = the garage S1010 only; falsifier: on the (b1 apply) log/sheets it FAILS. DE-1 page 12 / 0 on the new sheets with the live library (Convert counts listed; the 3 windows' heights stay 1.20 = `window.height` of the German type, now yellow), then the public `samples/german_house_scan` replaced (plans + elevations) only after the §L56 Modeller is live.

#### §82.1 (b2) + (b3) RESULT (2026-12-09; logs private scratch: emit on the (b1 apply) work folders, page logs)
- **Writer:** 3 `§RASTER_EMIT_SCHED_SILL_ONLY` windows (EG N1900 `W1900_EGN10225`, EG E1945 `W1945_EGE365`, OG W1010 `W1010_OGW1088`, sill 1020 READ / READ-SET): no elevation box, plan tag + `@SCHEDULE=<tag>,window,<w>,,1020`. No-section fallback removed (refuses, exit 2); the elevations' second `@Z` = 6.12 (READ roof bottom; was 3.0 = registry wall.height). `§RASTER_EMIT_REGISTRY_LEFT n=1 ['GARAGE S1010']`. Sheets vs the published: plans +2 / +1 tag+entry pairs, elev N / E / W −1 box each, every elevation's `@Z`, roof byte-identical.
- **Witnesses:** W-S82b2 `witness_elev_b2.py` **6 / 0** (falsifier: the (b1 apply) output fails B1 / B2 / B4); W-S82b1 8 / 0 (the (b2) line has its own tag so W2 stays one line per window); **W-NO-LAUNDER still RED for `raster_emit.py`, now only `window.sill` + `window.height` (the garage S1010 → §82.2)**, was 4 keys.
- **Modeller:** bim-ootb DXF2BIM §L56 RESULT (W-L56 9 / 0, runner no new FAIL). **DE-1 page 12 / 0** on the new sheets with the live library, Convert 94 / 33 / 33, the DB's 23 windows identical to before (the 3 at 1.20, now yellow). `samples/german_house_scan` plans + elevations replaced in the same bim-ootb PR as §L56 (they deploy together); README says which 3 windows are yellow.
- **Next:** §82.2 (the garage S1010's kind; then W-NO-LAUNDER green), §D118 phase 3 evidence, §82, the DE-1 walk with rooms.

## §82.2 SPEC — THE KIND OF AN OPENING IS INFERRED, NEVER DECIDED (2026-12-09; owner: *"We cannot have human or AI deciding, but has to be based on evidence and methodology how we infer, including on convention for such model type. Again it can default and user can switch during the yellow marker stage"*)
- **Correction (drift):** §82.1 (b1) RESULT ended the garage S1010 as "owner item", and the session asked the owner whether the 3 EG openings "really are doors". Both were questions the rule below answers; neither is a human or an AI choice.
- **Rule, in this order, each step logged with its basis:**
  1. **Evidence.** Plan: a wall gap; a drawn swing arc = a door, STATED (`A-DOOR`). Elevation: the opening's box measured (§82.1 b1): its sill and height. Section: door outlines (§43.21).
  2. **Method.** No arc on the plan → the elevation decides: a box down to its floor (sill within 2 px) = a door / window door; a box standing on a sill = a window. A measured kind is READ-GEOM (not yellow), like a measured height.
  3. **Convention of the building type** (German Werkplan EFH), only where the evidence stops (opening on no elevation, or its measure disturbed): a ground-storey house opening = a Fenstertür (§52.2, sill 0, the storey's door height); a garage wall opening reaching its floor = a single-leaf side door, DIN 18101 width nearest the opening, height = the ground storey's READ door height (2275, §43.21) when the measure agrees within 1.5 px, else the measured class.
  4. **Yellow.** A kind that comes from step 3, or from step 2 with no arc on the plan, arrives YELLOW with its basis: a door on `A-DOOR-DFLT`; the user switches door ↔ window in the yellow-marker stage.
- **This house:** garage S1010: no arc, elevation box to its floor (sill −48, height 2326; 2275 agrees within 1.3 px) → door 1010 × 2275, YELLOW (binds the live DEWP_D1010_1010x2275; its depth 365 vs the garage wall 240 = a d240 family at the next library publish, listed). The 3 EG openings (elevation at the BRH) stay READ-GEOM windows; S3010 west and the side light (measure disturbed) keep the convention, now YELLOW.
- **Modeller first (bim-ootb DXF2BIM, its own spec before code), because today it refuses the layer:** probe 2026-12-09, the T30 arc of the public `plan_eg.dxf` moved to `A-DOOR-DFLT` → gate `blocked`, `QF:layer_unmapped` ("neither mapped nor excluded"); `R.defaultDoors` is counted but shown nowhere; no switch door ↔ window exists. Needed: (a) `MAP_PLAN` reads `A-DOOR-DFLT` as an opening; (b) each opening read from a `-DFLT` layer is a yellow row ("kind inferred: <basis>") with a door ↔ window switch, the switch rewrites the marking and gate / Convert re-run; (c) witness: the switch flips the IfcDoor / IfcWindow row in the DB, and an unswitched set converts as today. Then the reader writes the yellow kinds (this section), DE-1 page guard re-run.
