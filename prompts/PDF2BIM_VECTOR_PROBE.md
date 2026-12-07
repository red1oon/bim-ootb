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

### Next: GO HORIZONTAL: an abstraction layer over 3 drawing offices, not deeper on one (proposed 2026-12-07, ⛔ waiting for the owner's go)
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
| **H1** | **Constant inventory:** every Hartl-specific constant in `hartl_rosetta.py` / `hartl_footprint.py` / `hartl_pages.py` (label regexes, ink cuts 140 / 200, storey words, page field names, area format, opening-label stacking) listed with its line, then moved into ONE style template file (e.g. `types/plan_styles.json`, entry `hartl`) read by the reader | default run byte-equal to r5 / f2 after the move |
| **H2** | **Bien-Zenker pilot, ~20 houses** (`*_harvest.py` generic: 1 request / 2 s, generic client, private folder `~/Projects/BienZenker/`, never committed). First: does the plan IMAGE print areas / `w/h`? | code lines vs template entries; W-S57b band; falsifiers |
| **H3** | **Archon pilot, ~20 designs**, only after ⛔ ToS | same + dimension-chain scale vs opening scale agree ≤ 4 % |
| **H4** | Back to depth with 3 styles: corner windows (§64.2a), R2 page join, R4 storeys, R5 plan-only house end to end | each fix witnessed on all three sources |

**⛔ Owner questions (do not guess):** (1) go horizontal in this order? (2) Archon's terms of use: known to the owner, or wait?

**Catalogue status (R1-R7, the earlier plan; still the depth items for H4):**
| # | Goal | Status |
|---|---|---|
| **R1** | Scale from the printed `<w>/<h>` cm opening labels | §64.1 built, **§64.1 RESULT: falsifiers PASS (real signal), accuracy FAIL → stays OFF (`--openings` opt-in).** Judged 22 → 69 plans with it, but the 50 new ones read a 3.48 % median room error (bar ≤ 3 %) with named gross misses, and on the overall path's plans it disagrees on 5 of 18, twice where the overall scale is the right one. Kept as an ALARM: it caught Classic 192 W's wrong overall scale (rooms −45 %). Next for R1 = H3 (Archon's dimension chains as an independent check), not more tuning on Hartl |
| **R2** | Join each plan to its house page (Σ room areas vs net area ≤ 3 %) | not started |
| **R3** | Footprint classes | §64.2 built (`hartl_footprint.py`), instrument PASS 8 shapes x 2 rotations, 0 rotation mismatches on 122 plans; run f2: **53 classed (RECT 36, U 3, T 3, L 2, Z 1, OTHER 8), 11 UNSTABLE, 58 INCONCLUSIVE LEAK (corner windows)**; 28 houses with a classed ground plan, RECT x Satteldach 12 the largest cell |
| **R4** | Storeys registered by the stair outline | not started |
| **R5** | Plan-only house end to end | after H1-H3 |
| **R6** | Second maker pilot | → **H2 / H3** (Bien-Zenker, Archon; fertighaus.de demoted: 640 x 480, no room areas) |
| **R7** | Constants into type templates | → **H1**, and the headline measure of H2 / H3 |

### Open items (stated, not blocking)
- DE-1: right eave measures 0.19 m shorter than the left (the larger is used); fascia hook and guard handrail not modelled; chimney measured but the importer has no chimney body (§55.2); sill heights (`BRH`) need a 300-400 dpi rescan from the owner.
- Convention evidence: overhang 0.5 m = forum practice (LOW), pitch 22° = one maker (MEDIUM); no citable convention for storey height, knee wall, gable window. H2 / H3 are the test.
- Hartl corner windows: a wall line with one end cannot be bridged, the outside floods a room (§64.2a); fix in H4 after checking how makers 2 / 3 draw them.

### How to run
- **Reader** (this repo): `python3 -P scripts/pdf2bim/scan2dxf.py ~/Projects/DeutchesHaus/source/<scan>.pdf <out>` (~7 min). Read `<out>/logs/NN_*.log` (`§SCAN_STEP`, `§VOID_*`, `§EAVE_*`, `§RASTER_EMIT_*`).
- **Convert + DB** (bim-ootb, in a `/tmp/wt-*` worktree on `origin/main`, `ln -s ~/bim-ootb/node_modules`): `NODE_PATH=~/bim-compiler/node_modules SCAN_SET_DIR=<out>/std SCAN_DB_OUT=<file.db> node modeller/tests/witness_dxf_scan_set_page.js` (add `SCAN_LIB_DIR=<lib/>` for a local library). **Run it before merging any importer change.**
- **Importer regression:** `modeller/tests/run_all_witnesses.js` on base and on the change; diff per-witness statuses (only the new witness may differ). Importer change ⇒ bump `modeller/modules.json` cacheVersion + `gen_manifest.js --write modeller`.
- **Catalogue:** `hartl_harvest.py` (1 request / 2 s, generic client), `hartl_pages.py`, `hartl_rosetta.py <plan.png> [--openings]`, `hartl_batch.py <dir> <run> [<prev>] [--openings]` (logs `§HB_W-S64a*`, `§HB_W-S64b`), `hartl_footprint.py --selftest | <plan> | --batch <dir> <out>` (`§HF_*`); shared helpers `hartl_common.py`. Runs live in `~/Projects/HartlHaus/runs/` (r1-r5 §57, r6 / r7 §64 R1, f1 / f2 §64 R3). Code branch: bim-compiler `pdf2bim/r1-r3-catalogue`.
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
9. **An instrument witness runs before the count.** R3's synthetic shapes failed three times before any plan was classed (§64.2a); a count from an untested instrument is not data.

### Where to read in the evidence trail (archive file above)
Catalogue boost R1 / R3 + the horizontal plan: **§64** in THIS file. Vector lane §1-§42 · scanned path §43-§56 (one command §44, Modeller §46, stair §50, stacked walls §51, owner's walks §52-§53, defaults §54, chimney §55) · catalogue + conventions §57, §57.2, §60-§62 · void / roof / gable / eave §58-§59.5, §63.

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
