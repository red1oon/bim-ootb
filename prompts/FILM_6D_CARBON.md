# ⚠ DO NOT REMOVE — FILM "WHOLE-LIFE CARBON (6D)" — SPEC, 2026-12-10
Scope: a FAST DOCUMENTARY (bim-compiler `prompts/FILM_NARRATION.md` "HOUSE STYLE — THE FAST DOCUMENTARY") of the 6D whole-life carbon tab and
why it matters (EU whole-life carbon disclosure). Presenter = option A: the owner's own opening / closing clips in the small frame (PART 9
arrangement of `prompts/FILM_NL_TALKBOX.md`). Ends on the trial invitation card, then the LAST CARD (prior art · credentials · costs). Builder:
`scripts/film_6d_carbon/`. Every voiced sentence traces to a row below. CPU only, headless, never the GPU. READ THE LOG AFTER EVERY RUN — the exit
code is not evidence. The film file is never committed. Honour this block until the lane is DONE.

## The ask (owner, 2026-12-10, verbatim)
> "make a film decribing this 6D and its relevance." · "have last card prior art/credentials" · "consider FILM_NARRATION where my personal
> open/close clips used"
Feature: bim-ootb PR #3895 (`feat/6d-wlc-carbon-pack`, ON TRIAL, not merged) · spec bim-compiler `prompts/EU_COMPLIANCE_STATEMENTS.md` §5.2–§5.4.

## Rows (S = read first-hand / measured · S2 = secondary page named · I = our argument, labelled)
| row | level | fact | where |
|---|---|---|---|
| E1 | S2 | "life-cycle global warming potential is calculated and disclosed in the energy performance certificate for all new buildings with a floor area larger than 1 000 m² from 2028" · "This requirement will extend to all new buildings as of 2030." | European Commission, energy.ec.europa.eu … /global-warming-potential-buildings_en (read 2026-12-10; the Directive text on EUR-Lex returned no content) |
| E2 | S2 | EN 15978 stages: product A1–A3, construction A4–A5, use B1–B7, end of life C1–C4, beyond the system boundary D | DIN's published table of contents of EN 15978 (the standard itself not read) |
| O1 | S | ÖKOBAUDAT is provided by the Federal Ministry (BMWSB) "free of charge"; "free distribution of unmodified data is permitted, provided that the source is named" | ÖKOBAUDAT Manual v2.1 §3.4.2 (pdftotext of the official PDF) |
| O2 | S | the pack = official CSV 2024-III, 52,188,879 B, SHA-256 5620b15d…; one changed byte / truncated / other hash → refused | `viewer/carbon_pack.js`; W-6D-WLC P1, P2a–c |
| V1 | S | volume = the element's closed mesh, never the bounding box; one Duplex exterior wall (`2O2Fr$t4X7Zf8NOew3FNtn`): box 11.376 m³, mesh 5.676 m³ | W-6D-WLC C1; `element_transforms` |
| W1 | S | 11,333 lines on 4 buildings recomputed independently, every one equal | W-6D-WLC `§6D_WLC_VERDICT PASS lines_judged=11333` |
| L1 | S | the model DB keeps a layered element's FIRST material; AC11Institute's 21 slabs read "Aluminium" → 261.9 m³ | `extractIFCtoDB.py` :533-547; EU_COMPLIANCE_STATEMENTS §5.4 |
| T1 | S | nothing leaves the computer while the tab works | the take's request count (`§FILM_REQUESTS outside=0`) |
| P1 | S | pack mechanism learned from iDempiere `Translation.importTrl` (Translation.java:148–180) | iDempiere source |
| I1 | I | the number must come from the model and be checkable | our argument |

## Storyboard (ONE sentence per beat, ≤ 6.0 s of picture; app = the real page, recorded from the feature branch on Duplex)
| # | picture | sentence | rows |
|---|---|---|---|
| 1 | card: EU 2028 · over 1,000 m² · disclosed on the energy certificate | From 2028, large new EU buildings must disclose their whole-life carbon. | E1 |
| 2 | card: 2030 · every new building | From 2030, every new building does. | E1 |
| 3 | card: from the model · checkable | The number must come from the model, and be checkable. | I1 |
| 4 | app: cost charts, then the 6D button scrolls to the tab | Our carbon tab sits beside cost and schedule, on the same model. | — |
| 5 | app: the tab's pack line (zoom) | Its factors come from ÖKOBAUDAT, Germany's free federal database. | O1 |
| 6 | app: a one-byte-changed file → "Pack refused (hash)" (zoom) | Change a single byte, and the pack is refused. | O2 |
| 7 | app: the official file → the results appear | The official file loads unchanged, and stays on your computer. | O2, T1 |
| 8 | card: mesh 5.676 m³ vs box 11.376 m³ (one Duplex wall) | Each volume comes from the element's closed mesh, never its bounding box. | V1 |
| 9 | app: stage table (zoom) | Carbon is split into the European standard's life-cycle stages. | E2 |
| 10 | app: the D row (zoom) | Benefits beyond the building, module D, are shown apart, never netted off. | E2 |
| 11 | app: "not computed" rows (zoom) | Stages the data does not cover say not computed, never zero. | — |
| 12 | app: by-material table (zoom) | Every material names its exact ÖKOBAUDAT dataset and conversion. | O2 |
| 13 | app: coverage table (zoom) | Coverage says what was computed, what was not, and why. | — |
| 14 | app: a drill-down opened (zoom) | Any total opens down to the elements behind it. | — |
| 15 | app: 6D Excel clicked, the saved file named | The whole calculation exports to Excel, line by line. | — |
| 16 | card: the witness verdict line | A witness recomputed every line, on four buildings, and all matched. (the card shows 11,333) | W1 |
| 17 | card: first layer only | One limit: a layered wall still counts as its first layer. | L1 |
| 18 | card: AC11 roof 261.9 m³ "aluminium" | So one roof reads as solid aluminium, until layers are extracted. | L1 |
Then: invitation card (voiced "Still on trial. Testers are welcome.", address shown) → last card + presenter closing.
Cover (with presenter opening): kicker `BIM OOTB · 6D CARBON`, title "Whole-life carbon", sub "EN 15978 stages · ÖKOBAUDAT factors · every number traceable".

## Last card (written by `last_card.py` from this run's logs; REFUSES a non-PASS witness)
PRIOR ART · what this learned from: ÖKOBAUDAT Manual §3.4.2 + CSV 2024-III (O1, O2) · iDempiere `Translation.importTrl` (P1) · EN 15978 stage
structure via DIN's table of contents (E2) · EU dates via the Commission's page (E1). Never "first" or "novel".
CREDENTIALS: W-6D-WLC verdict + lines, W-NLP-MESHVOL, the take's outside requests, PRs bim-ootb #3895 (on trial) + BIMCompiler #1768.
COSTS (measured in the take): pack check + load ms, 6D compute ms, lines. LICENCE: MIT · red1org@gmail.com · the ÖKOBAUDAT attribution.
Guide link: NONE exists for 6D yet (feature on trial) → the card says "User guide: not yet written (on trial)"; a gap to close before posting.

## Film checks (`film_witness_6d.py`)
F1 planned frames == counted · D1 every beat ≤ 6.0 s · D2 one sentence per beat · P1 presenter picture == the clip (MAD) · P2 presenter audio ==
the clip (correlation) · T1 outside requests == 0 · A1 whole-film ASR finds each beat's key words inside its beat · decode errors 0 · levels.

## RESULT v1 — 2026-12-10 · `~/Videos/Whole_Life_Carbon_6D_EN_v1_2026-12-10.mp4` (1920x1080, 30 fps, **124.73 s = 3742 frames**: cover + presenter opening 261 · 18 beats 3008 · invitation 138 · last card + presenter closing 335; planned == counted; 26,389,564 B, sha256 74770c0101039427…) — never committed
Recorded from the frozen feature worktree `feat/6d-wlc-carbon-pack` @ `1297a95f1` (PR #3895, on trial), Duplex, headless Chromium, CPU. Logs: `scripts/film_6d_carbon/logs/`.
- **Film witness `§FILM_WITNESS judged=12 fail=0 verdict=PASS`:** F1 3742 == planned · D1 beats 5.50–6.00 s · D2 one sentence each · 104.9 s between the presenter
  clips · P1 presenter picture == the clips (MAD 3.25 / 4.91; other clip 9.01 / 11.19) · P2 presenter audio == the clips (correlation 0.984, lag 3.0 ms = AAC
  priming) · T1 outside requests 0 · E decode errors 0 · L −16.7 LUFS, peak 0.840 · A1 every beat's key words heard inside its beat (faster-whisper small.en).
- **Last card (from this run's logs):** W-6D-WLC PASS 11,333 lines / 4 buildings, pack controls 5 PASS, failure controls 3 caught · W-NLP-MESHVOL 10/10 ·
  take: outside 0, local 33 · costs: changed pack refused 162–303 ms, official pack checked + computed in ~0.5–0.65 s (compute alone ~30 ms, 556 lines, 100 meshes).
- **Fixes during the build (stated):** beats 5 and 16 shortened (6.1 s / 7.2 s sentences did not fit 6 s — the build refused); the page is recorded at
  1920x1080 with `html{zoom:1.5}` (a 1280 viewport was padded, not scaled); zoom crops sized by the element's height + a per-beat width, because every
  table on the page is full width; the witness's ASR is given samples (this venv's PyAV rejects a path) and joins words ("whole life", "life cycle").
- **Open:** no user guide section for 6D yet (the card says so; a gap to close before posting) · the film shows an unmerged feature (PR #3895 held on
  the first-layer material finding) · English only.
- Rebuild: `OOTB=<frozen feature worktree> SERVE=… OEBD_CSV=… BAD_CSV=… bash scripts/film_6d_carbon/make_film_6d.sh <runDir> <out.mp4>` (REBUILD=1 reuses the take).

## ⚠ CORRECTION 2026-12-10 (found after v1, while building the layer fix; bim-compiler EU_COMPLIANCE_STATEMENTS.md §5.6)
Cards 17–18 are wrong about AC11's CAUSE. Row L1 said the 261.9 m³ of "aluminium" comes from the first-layer limit. Measured in the source IFC:
AC11's 21 roof slabs "Dach-001" (≈ 0.4 m thick) carry ONE `IfcMaterial` "Aluminium" — the model's own material, no layer set; the tab reports what
the model says. The first-layer limit is real elsewhere (BimWhale roof: metal 20 · tar paper 5 · timber 13 mm counted as metal; Duplex walls).
The owner said "need not update the film" before this was found: v1 stands until the owner decides. A fix would replace card 18's line with
e.g. "And it reports what the model says: one model gives its roof solid aluminium." (rows: §5.6).
