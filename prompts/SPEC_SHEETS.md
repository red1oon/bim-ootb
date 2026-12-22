# ⚠ DO NOT REMOVE — SPEC_SHEETS: sheet-grade drawings out of the Modeller (views at ISO scales on one sheet, title block, vector PDF, line weights, regenerate, the closed round trip)

```
SCOPE: the OUTPUT side of the 2D lane only: model -> sheets. The std2d writer (modeller/dxf2bim/std2d*.js, oracle BIMCompiler
2D_Layout/python/std2d.py) already draws the views; this spec puts N of them on ONE ISO sheet at chosen ISO 5455 scales, fills an
ISO 7200 title block from the model, writes the sheet as DXF and as a vector PDF (common/pdfwriter), checks the ISO 128 line-weight
hierarchy and the dimension strings, keeps the layout when the model changes, and closes the round trip (model -> sheets -> our
importer -> model, compared). The PDF/DXF -> BIM READING side is PAUSED (prompts/PDF2BIM_VECTOR_PROBE.md ⏸ block): it is only REUSED
here, as the oracle that reads our own output back. Spec first; every test names its issue; witnesses can say NO-OP / VACUOUS /
INCONCLUSIVE; numbers from § lines; NEVER a screenshot as proof (a drawing is asserted numerically: scale, positions, weights read back).
Read the log after every run (Log Mandate).
Owner go: 2026-12-14 "Printable is an ok to go now" (lifts BIMCompiler prompts/MODELLER_MASTER.md §2D-AND-PDF "⛔ not an objective").
Item 6 (closed round trip) added 2026-12-14 by the coordinator for the owner: "Such superior round trip makes a good Allied enclosing the
target territory … just complete any gaps to showcase".
Private data: the German house scan (DE-1) and the private shed sheets are never committed, shown or named here. Public residents only
(Duplex_ARC.ifc in IFC/, and the public extracted DBs).
Pointer: prompts/DXF2BIM_MODELLER_LANE.md §L5 points here.
```

## §0 What exists (measured on bim-ootb origin/main bea946c45, 2026-12-14)

- `modeller/dxf2bim/std2d.js` writes the standard set: one DXF per view (plans per storey, FRONT/REAR/LEFT/RIGHT elevations, roof plan,
  section A-A), **model space, 1 unit = 1 model mm, `$INSUNITS` 4**, every annotation sized `paper mm x SCALE` with `const SCALE = 100`
  (std2d.js:15). Each view already carries its own title with its scale (`LEVEL 1 PLAN (FFL +0.000)  1:100`, A-ANNO-TTLB, std2d.js:1019,
  1129, 1186, 1235) and running dimension strings on plans (T3 face runs, T2 grid, T1 overall, four sides: `planDims`, std2d.js:608) and
  height chains on elevations / section (std2d.js:1124, 1230).
- Layer weights in the DXF layer table (std2d.js:24-31): A-WALL-FULL 0.50, A-WALL-PRTN 0.35, A-DOOR 0.25, A-GLAZ 0.18, A-GRID 0.18 CENTER,
  A-ANNO-DIMS 0.18, A-WALL-PATT 0.13, … (lineweights in 1/100 mm).
- Export ▸ 2D drawings (`modeller/dxf_export_ui.js`) zips the per-view DXF files. No sheet, no PDF, no title block on the export.
  `modeller/dxf_sheet_frame.js` (W-SHEET-FRAME) draws a frame + ISO 7200 box around ONE IMPORTED sheet for viewing; it is not the export.
- `common/pdfwriter/` = PDFKit 0.15.2 + Liberation Sans / Noto fonts, today used only by the ERP NinjaExcel report (`erp/overlay/ninja/`).
- The PDF2BIM lane's own vector reader in this repo: `modeller/pdf2dxf/pdf_reader.js` (pdf.js; stroked paths in page points with their pen
  width `sw`, and words with boxes), measured against the Python chain's poppler reader by W-PD2 (`modeller/tests/witness_pdf2dxf_reader.js`).
- Parity baseline (BIMCompiler `tests/dxf2bim/witness_std2d_set.js`, Duplex DXARC.db, prefix DXARC.DB, on master 2bfe88129 with the current
  bim-ootb std2d.js copy): **W-LOG FAIL and W-ENT FAIL already on main** — the JS gained rules after 2026-10-23 (bim-ootb is the source,
  `dxf2bim/SOURCE.md`) that the Python oracle does not have: `§WALL drawn_len/pieces`, `§GRID_DRAWN`, `§STAIR_STEPS`, `§SLAB_EDGE`,
  `§SLAB_LEVELS`, `§SECTION_CUT_CHOICE`; entities A-FLOR-STRS, A-FLOR-OTLN, one A-ANNO-NOTE per plan. **"Keep parity" here means: the
  difference list stays exactly this list** (no new family, no new layer difference), at 1:100 and at any new scale.

## §1 The cited conventions (verified 2026-12-14 from the public text; the clause is quoted where it decides a value)

| Standard | Clause | What it fixes here | Source read |
|---|---|---|---|
| ISO 5455:1979 Technical drawings — Scales | §3 Designation: "SCALE 1:X for reduction scales"; "SCALE" may be omitted | the scale text `1:50` | iTeh sample PDF `cdn.standards.iteh.ai/samples/11500/…/ISO-5455-1979.pdf` (scanned; OCR'd locally) |
| | §4.1 "The designation of the scale used on the drawing shall be inscribed in the title block" | title block `Scale` field | same |
| | §4.2 "Where it is necessary to use more than one scale on a drawing, the main scale only shall be inscribed in the title block, and all other scales adjacent to the … reference letter of a detail view (or section)" | main scale = the scale of the largest view by paper area; every view keeps its own scale in its view title (std2d already writes it) | same |
| | §5.1 table: enlargement 50:1 20:1 10:1 5:1 2:1; full size 1:1; reduction 1:2 1:5 1:10 1:20 1:50 1:100 1:200 1:500 1:1000 1:2000 1:5000 1:10000; range extendable by powers of 10 | the scale list offered (reductions only: a building is never enlarged) | same |
| ISO 128-2:2020 Basic conventions for lines | §5.1 widths "0,13 mm; 0,18 mm; 0,25 mm; 0,35 mm; 0,5 mm; 0,7 mm; 1 mm; 1,4 mm; 2 mm" … "extra wide, wide and narrow lines are in the ratio 4:2:1"; §5.2 deviation ≤ ±0,1d | the only widths written; the witness tolerance on a read-back width | iTeh sample `…/69129/…/ISO-128-2-2020.pdf` (Annex B "Lines on construction technical drawings" is normative but NOT in the sample) |
| ISO 128-23:1999 Lines on construction drawings (withdrawn 2020-07-08, its content moved to ISO 128-2 Annex B) | Table 1: 01.2.1 continuous WIDE = "visible outlines of parts in cut and section when hatching is used"; 01.3.1 extra-wide = the same "when hatching is not used"; 01.1.11 narrow = "visible outlines of parts in view"; 01.1.12 narrow = "simplified representation of doors, windows, stairs, fittings"; 01.1.7 / 01.1.8 narrow = extension lines, "dimension lines and their terminators"; 01.1.2 narrow = hatching; 01.1.4 narrow = "arrow lines in stairs"; 01.1.5 narrow = "modular grid lines, first stage"; 02.1.3 dashed narrow = hidden outlines | the class of every std2d layer (§6) | iTeh sample `…/22292/…/ISO-128-23-1999.pdf` (Table 1 + Table 2 in the sample) |
| | §5 "three line widths, narrow, wide and extra-wide … proportions 1:2:4. A special line width is used for … graphical symbols … between the narrow and the wide line"; Table 2 line groups 0.25 / 0.35 / 0.5 / 0.7 / 1 (group 0.5: narrow 0.25, wide 0.5, extra-wide 1, symbols 0.35) | the line group (§6) | same |
| ISO 5457:1999 Sizes and layout of drawing sheets (via IS 10711:2001, "identical with ISO 5457:1999", law.resource.org) | Table 1 trimmed sizes A0 841x1189, A1 594x841, A2 420x594, A3 297x420, A4 210x297; drawing space A0 821x1159 … A4 180x277 | paper | `law.resource.org/pub/in/bis/S01/is.10711.2001.pdf` |
| | §4.1 title block "in the bottom right hand corner of the drawing space"; A0–A3 horizontal only, A4 vertical only | orientation + title block place | same |
| | §4.2 "The border shall be 20 mm wide on the left edge, including the frame … All other borders are 10 mm wide"; "frame … continuous lines of 0,7 mm width" | frame | same |
| | §3 "The size designation shall be placed in the bottom border at the right corner" | `A1` text | same |
| ISO 7200:2004 Data fields in title blocks (via IS 11665:2009, "identical with ISO 7200 : 2004") | Table 1 identifying: Legal owner M, Identification number M (16), Revision index O (2), Date of issue M (10), Segment/sheet number M (4), Number of segments/sheets O, Language code O; Table 2: Title M (25/30), Supplementary title O; Table 3: Responsible department O, Technical reference O, Approval person M, Creator M, Document type M, Classification O, Document status O ("In preparation", "Under approval", "Released", "Withdrawn"), Page number O, Number of pages O, Paper size O; §6 "The total width is 180 mm" | the fields and the 180 mm width (§4) | `law.resource.org/pub/in/bis/S01/is.11665.2010.pdf`; iTeh sample of ISO 7200:2004 confirms Table 1 |
| ISO 13567 (layer names) | — | NOT applied: std2d keeps its AIA/NCS-style names (A-WALL-FULL …); the importer reads them. Stated, not changed. | — |

Not checked and not claimed: ISO 3098 lettering heights (std2d's TXT_NOTE 2.0 mm is written as it is); ISO 5457 §4.3 centring marks and
§4.4 grid reference system (not drawn in this slice: a known gap, listed in §9).

## §2 Output choice (item 1): views composed at scale in ONE drawing, in paper millimetres, with the frame — not paper-space viewports

Tested 2026-12-14 against the readers this product ships and the dev reader:
- our reader `viewer/dxf_sheet_view.js` (`parse` / `toDrawList`): reads every entity of ENTITIES flat; it ignores group 67 (paper-space flag)
  and has no VIEWPORT handler (grep: no `VIEWPORT`, no `67`). A paper-space layout would be drawn overlaid on model space, wrong.
- `modeller/lib/dxf-parser.js` (gdsestimating dxf-parser, what the importer uses): reads `inPaperSpace` but has no VIEWPORT entity handler
  ("Unhandled entity VIEWPORT"), no OBJECTS / LAYOUT section. Viewports would be lost.
- ezdxf 1.4.3 (dev time) reads layouts, but it is not in the page.
So a paper-space sheet would read correctly only in desktop CAD. **Decision: the sheet DXF is ONE drawing in paper millimetres
(`$INSUNITS` 4, 1 unit = 1 mm on paper), every view transformed `paper = anchor + model / scale`, the ISO 5457 frame and the ISO 7200 title
block drawn in it.** Every web reader above draws it right, and a CAD user prints it 1:1. The per-view model-space DXF set (1 unit = 1 model
mm) is still written next to it, unchanged, for CAD reuse and for the importer (round trip, §8). Dimensions in the sheet DXF are written as
their drawn parts (lines + text, the *D block content), not as DIMENSION entities: a DIMENSION in a paper-mm drawing would measure paper mm.

## §3 Item 1 — views at a chosen scale on one sheet

**3.1 Scale in the writer.** `writeStdSet(q, prefix, {scale})` (JS) and `std2d.py --scale` (oracle): `scale` ∈ the ISO 5455 §5.1 reduction
list (anything else: refused, `§GAP:scale_not_iso`, the set is not written). Default 100 = today, byte-identical output at 100. Every
annotation that is a paper size becomes `paper mm x scale`: SCALE itself, BUBBLE_MIN_SPACING = 8.4 mm paper (written `84 * SCALE / 10`, exact
840 at 100), GRID_STAGGER = 9 mm paper (`9 * SCALE`), and the JS-only marks (north arrow 15 / 5 / 8 / 4.5 mm paper, stair arrow 2.5 mm,
scale bar height 2 / label 3.5 / inset 15 mm; the bar itself stays 5 x 1 m of model). The view title says `1:<scale>`. Scoped sets (§L6 KEY /
wing sheets, `std2d_scopes.js` 2 x 100 / 5 x 100 texts) stay 1:100 only: a sheet takes unscoped views (stated).
Parity: the oracle takes the same `--scale`; W-STD2D-SET's difference list must equal §0's at 1:100 AND at 1:50.

**3.2 The sheet.** New pure module `modeller/sheet_compose.js` (UMD, no DOM, `window.SheetCompose`):
- `ISO` constants from §1 (papers, scales, line groups, title block fields, borders).
- A sheet = `{paper, lineGroup, views: [{id, scale, row: {x, y}}], fields}`. A **view** is one std2d view DXF at its scale. Its **anchor** is
  the model point (0, 0) of that view's DXF; the layout row `{x, y}` is where the anchor lands on paper (mm from the sheet's lower-left
  corner). Paper = row + model / scale. The anchor is a model point, not the drawn extent, so an edit that changes a view's extent does not
  move the view (§7).
- **Auto first fit (YELLOW default).** Views in set order (plans by storey, elevations F/R/L/Ri, roof, section), each as its drawn paper box
  (our reader's bounds / scale + 5 mm), packed in shelves from the top-left of the drawing space, 10 mm apart, never over the title block
  (180 mm wide, bottom right). Paper: the user's, or (YELLOW) the smallest ISO size in which every chosen view fits at its scale; none fits
  -> `§SHEET_FIT none` with the overflow in mm and nothing is placed by guess. Each auto row is logged `§SHEET_ROW view=… x=… y=… by=auto`.
- **Place-view edit row.** The user moves one view: `{view, x, y}` (mm). `by=user`. A user row is never recomputed by the auto fit; it is
  refused if the view's box leaves the drawing space or overlaps the title block (`§SHEET_ROW refused …`), and the old row stays.
- Main scale (ISO 5455 §4.2) = the scale of the view with the largest paper area; written in the title block Scale field. Each view keeps
  its own scale in its own title.
- **Sheet DXF** (§2): `Std2dDxf.Doc` (the same writer), layers = the std2d layers + `SHEET-FRAME`, `SHEET-TTLB`, with the ISO 128 weights of
  §6; the frame per ISO 5457 §4.2; the size designation (`A1`) in the bottom border at the right corner (§3 of ISO 5457).
- Log: `§SHEET paper=A1 mm=841x594 views=4 main_scale=1:50 lineGroup=0.5`, one `§SHEET_VIEW id=… scale=… box=x0,y0,x1,y1 anchor=x,y by=auto|user`
  per view, `§SHEET_FIT …`.
- **UI** (`dxf_export_ui.js`, after the drawable report): a SHEET section: each view a row (include ✓, scale select from the ISO list), paper
  select (Auto = smallest that fits, yellow), the view rows with x / y inputs (yellow while auto), "Download sheet (DXF + PDF)". Scripts
  lazy (loaded on first use of the section), as the rest of the export.

**3.3 Witness W-SHEET-GRADE, item 1 arms** (`modeller/tests/witness_sheet_grade.js`, node; Duplex_ARC.ifc through the browser extractor
path, as W-L5-ROUNDTRIP). Witness sheet: A1, FLOOR_LEVEL_1 + FLOOR_LEVEL_2 at 1:50, FRONT + SECTION at 1:100 (two scales on one sheet).
- `G1 PAPER` (issue: the sheet is not the ISO size): the outer frame line = 841 x 594 mm; the drawing frame = 20 / 10 / 10 / 10 mm in.
- `G2 SCALE` (issue: a view is not at its stated scale): for every view, every grid line pair's distance on the sheet (read back by OUR
  reader AND ezdxf) = the model grid spacing (from `R.grid`) / that view's scale, |Δ| ≤ 0.1 mm; and its title text ends with `1:<scale>`.
- `G3 ANNOTATION` (issue: annotation sized for another scale): every grid bubble on the sheet has radius 4.0 mm (BUBBLE_R) ± 0.01 in every view.
- `G4 LAYOUT` (issue: views overlap / leave the space / sit on the title block): the view boxes are pairwise disjoint, inside the drawing
  space, outside the title block.
- `G5 PLACE-ROW` (issue: moving one view disturbs others): a user row (+30, −20 mm) on FRONT moves every FRONT entity by exactly that and
  leaves every other entity's coordinates identical; a row that would overlap the title block is refused.
- `G6 READERS` (issue: one reader sees a different sheet): our reader and ezdxf give the same entity count per layer.
- `G7 PARITY-ORACLE`: W-STD2D-SET difference list at 1:50 = at 1:100 = §0 (run in BIMCompiler).
Every arm reads INCONCLUSIVE when its population is empty (no grid pair, no view). On untouched main: the module does not exist -> RED.

## §4 Item 2 — title block fields from project data

ISO 7200 fields (§1) in a 180 mm block, bottom right of the drawing space. Each field has a value AND a source; nothing is invented:

| Field (ISO 7200) | Value from | When the model does not state it |
|---|---|---|
| Title (5.2.2, M) | the sheet's views: the view titles joined (`LEVEL 1 PLAN, LEVEL 2 PLAN, FRONT ELEVATION, SECTION A-A`) | — (always derived) |
| Supplementary title (5.2.3) = project name | IfcProject.LongName, else IfcProject.Name, else IfcBuilding.Name | YELLOW placeholder `Project name` |
| Identification number (5.1.3, M) = drawing number | — (no model field holds a drawing number) | YELLOW placeholder `Drawing no.` |
| Revision index (5.1.4) | — | YELLOW placeholder `Rev.` |
| Date of issue (5.1.5, M) | — (the IFC's dates are the model's, not this drawing's release) | YELLOW placeholder `Date of issue` |
| Segment/sheet number (5.1.6, M) / Number of sheets (5.1.7) | the sheet's number in this export (1 / 1) | — |
| Creator (5.3.5, M) = author | IfcOwnerHistory.OwningUser → IfcPerson (given + family name) | YELLOW placeholder `Creator` |
| Legal owner (5.1.2, M) | IfcOwnerHistory.OwningUser → IfcOrganization.Name (non-empty) | YELLOW placeholder `Legal owner` |
| Approval person (5.3.4, M) | — | YELLOW placeholder `Approved by` |
| Document type (5.3.6, M) | `Drawing` (convention: what this is) | — |
| Document status (5.3.8) | `In preparation` (ISO 7200 5.3.8's first term) until the user changes it | — |
| Scale | ISO 5455 §4.2 main scale | — |
| Paper size (5.3.11) | the sheet's ISO size | — |

- The model values come from the IFC through the extractor core: an optional `ctx.projectInfo` callback in `extractToDb` receives
  `{name, longName, phase, person, organization}` read with web-ifc from IfcProject / IfcOwnerHistory (no DB table changes; the core's
  tables stay row-for-row the same). A `.db` input (§L5.9) has only `project_metadata.project_name / building_name`: those are used.
- The BIM Document register (`modeller/tools/project_inputs.js`: no / rev / status per sheet) is not reachable from the export path today:
  stated, not wired (§9).
- A YELLOW field is drawn in the title block as its placeholder in yellow-marker style on screen, and in the files as the placeholder text with
  `?` (e.g. `Drawing no. ?`) so a printed sheet shows it is not filled; the user fills it in the SHEET section (one text input per field).
  Filled values persist with the layout rows (§7). Log `§SHEET_TB field=… value=… src=model|user|derived|yellow`.
- Witness arms: `T1 FIELDS` (issue: a field is missing or invented): every ISO 7200 M field is present; each value equals its source
  (Duplex: project name `Duplex Apartment` = IfcProject.LongName; creator `cskender` = IfcPerson.GivenName; legal owner: the IFC's
  organization name is empty -> YELLOW); every unstated field is a placeholder with `?`. `T2 USER` (issue: a user value does not reach the
  files): a filled drawing number appears in the DXF and the PDF and the yellow count drops by one. Read back from BOTH files.

## §5 Item 3 — vector PDF

- New `modeller/sheet_pdf.js` (UMD, pure; PDFKit and the font bytes are injected): the sheet draw list (paper mm) -> PDF. Page = the ISO size
  in points (mm x 72 / 25.4), no margins. Lines and polylines as stroked paths with the §6 width, dashed linetypes as dash arrays (CENTER /
  DASHED pattern lengths from the DXF LTYPE table x the sheet's LTSCALE), arcs as arcs, SOLID hatches as fills; text as TEXT (Liberation
  Sans embedded, the same font file the ERP uses), font size = DXF text height / cap height ratio of the font (Liberation Sans capHeight
  1409 / 2048 em) so a 2.5 mm text has 2.5 mm capitals; alignment and rotation as the DXF says. Coordinates with PDFKit's 6 decimals.
- **One writer:** `common/pdfwriter/pdfkit.standalone.js` is used as it is (no fork, no copy, the file is not edited), loaded lazily from
  `../common/pdfwriter/` the first time a sheet PDF is asked for; fonts fetched then. Not precached (the ERP does not precache it either):
  the first PDF needs the network once, then the browser cache. ERP PDFs stay byte-identical because nothing under `common/pdfwriter/` or
  `erp/overlay/ninja/` changes; `erp/tests/witness_ninja_pdf.js` is run before and after to show it.
- Deterministic: CreationDate = the export's date (witness: fixed), no random id beyond PDFKit's own.
- Log `§SHEET_PDF bytes=… paths=… texts=… fonts=1 page_pt=2383.94x1683.78`.
- Witness arms (read with `modeller/pdf2dxf/pdf_reader.js`, the PDF2BIM lane's reader; page size also with poppler `pdfinfo`, words also
  with poppler `pdftotext -bbox`): `P1 PAGE` (paper = ISO size ± 0.01 pt), `P2 SCALE` (every view's grid-pair distance on the PDF = model /
  scale ± 0.1 mm), `P3 TEXT` (every view title, every dimension value, every title-block value is a WORD in both readers, within 1 mm of its
  DXF insertion), `P4 WEIGHTS` (§6 per class), `P5 SAME-AS-DXF` (every DXF line of the sheet has a PDF path segment at the same place ±0.05 mm),
  `P6 ERP-UNCHANGED` (ninja PDF witness same result as main, `common/pdfwriter` files unchanged).

## §6 Item 4 — line-weight hierarchy and dimension strings (ISO 128)

**Classes (ISO 128-23 Table 1) per std2d layer**, widths from ONE line group (Table 2; YELLOW default group 0.5, because its WIDE line
(0.5 mm) is the cut-wall weight the writer already states (A-WALL-FULL 0.50); the user may pick 0.35 or 0.7):
| class | width (group 0.5) | layers | ISO 128-23 |
|---|---|---|---|
| CUT (hatched) | wide 0.5 | A-WALL-FULL, A-WALL-PRTN, A-WALL-CURT, A-COLS, S-COLS, S-SLAB, A-SECT | 01.2.1 (std2d hatches the cut solid: A-WALL-PATT) |
| SEEN | narrow 0.25 | A-WALL (elevation outlines), A-ROOF, A-FLOR-OTLN, A-DOOR, A-GLAZ, A-GLAZ-SILL, A-FLOR-STRS | 01.1.11, 01.1.12, 01.1.4 |
| HIDDEN / overhead | narrow 0.25, dashed | A-GLAZ-OVHD, A-DOOR-OVHD | 02.1.3 |
| DIM | narrow 0.25 | A-ANNO-DIMS | 01.1.7, 01.1.8 |
| GRID | narrow 0.25, long-dash-dot | A-GRID lines | 01.1.5 (std2d draws it CENTER) |
| SYMBOL | 0.35 | grid bubbles, A-ANNO-LEVL, A-ANNO-TTLB marks (north arrow, scale bar) | §5 "graphical symbols" |
| HATCH | fill (no stroke) | A-WALL-PATT | 01.1.2 |
| FRAME | 0.7 | SHEET-FRAME | ISO 5457 §4.2 |
| TB | narrow 0.25 | SHEET-TTLB lines | (ISO 7200 states no width: the group's narrow line, stated) |
Text is text (glyphs filled), not a stroked width.
- Rule checked: every width ∈ ISO 128-2 §5.1; WIDE = 2 x NARROW (Table 2 1:2); in every plan and the section: min(CUT) > max(SEEN ∪ DIM ∪
  GRID ∪ HIDDEN); DIM and GRID = NARROW. A layer with no class -> `§SHEET_LW unclassified layer=…` and the witness FAILS (a new std2d layer
  must be classed here first).
- The per-view model-space DXF set keeps the writer's own layer weights (parity with the oracle); the SHEET DXF and the PDF carry §6.
- **Dimension strings:** the plans' running strings are std2d's (T3 / T2 / T1, unchanged, oracle = std2d.py `_dim`). On the sheet each
  dimension's printed value must equal its own measured paper length x the view's scale (the value is model mm, rounded as the writer
  writes it), and each string's parts must add up to its overall. Arms: `L1 SERIES`, `L2 RATIO`, `L3 HIERARCHY` (per view), `L4 DIM-THIN`,
  `D1 DIM-VALUES` (every DIMENSION of every view on the sheet: text = round(paper length x scale), |Δ| ≤ 0.5 mm model + rounding),
  `D2 CHAINS` (per side, T3 parts sum = T1 and T2 parts sum = grid extent), read from the PDF AND the sheet DXF.

## §7 Item 5 — regenerate on edit

- The sheet state (paper, line group, views + scales, layout rows, filled title fields) is saved as ONE JSON row per model in
  `localStorage['m-sheet:' + prefix]` and reused on the next export of that model; a re-export re-runs std2d on the edited model and composes
  with the KEPT rows. Auto rows are kept too once a sheet was downloaded (they become the sheet's layout; "Auto layout" re-fits on request).
- Witness `R1 MOVE` (issue: an edit changes more than the edited element, or the layout drifts): on the extracted Duplex model, one interior
  wall is moved +0.5 m in X (its bbox + its vertex buffer, the model edit), the set re-written, the sheet composed with the same rows. On paper:
  every entity carrying that wall's BIMGUID moved by exactly 500 / scale mm (±0.01) in x and 0 in y; every entity not carrying it and not a
  dimension or grid derived from it is at identical coordinates; the dimensions / grid lines that DID change are listed by name with the
  model reason (a face-run dimension of that wall). Read from the PDF (the wall's cut outline segments) and the sheet DXF. The wall is chosen
  so the derived grid does not change (not exterior, not gridded: from `§WALL … ext=False gridded=False`); `INCONCLUSIVE` if none exists.
- In the browser, the export re-reads the user's IFC (`window.__lastIfcFile`); a Modeller edit reaches the 2D export only through the IFC the
  Modeller saves. Checked in item 5's PR: if the edited model does not reach the export, that is the gap and it is closed (or ⛔ if it needs
  a direction decision).

## §ROUND-TRIP-CLOSED (item 6) — W-ROUNDTRIP-CLOSED

**Issue:** W-L5-ROUNDTRIP proves the exported set re-imports and "qualifies"; it never compares the re-imported building with the original.
**Loop:** model (IFC) -> the sheet-grade set (the per-view DXF set at the sheet's scales, with its markings, the set that ships next to the
sheet; the composed sheet DXF is a print in paper mm and is not an importer input, §2) -> our importer (`dxf2bim_import.js` readSheets /
gate / convert, as the Modeller runs it) -> BIM -> compare with the original extracted model.
**PDF lap:** the PDF2BIM lane reads PDFs of the house types it has rules for (`pdf2dxf/types/*`); a std2d sheet is not one of them, and the lane
is paused. The PDF arm therefore reads INCONCLUSIVE with that reason (it is not dropped and not faked).
**Residents:** Duplex_ARC (2 storeys) and one more std2d draws (a public multi-storey resident from the cached DBs; named in the RESULT).
**Comparison, per class (walls, doors, windows, slabs, roofs, grid lines, levels):** counts; walls: axis (start/end) and thickness; doors /
windows: insertion position (centre in plan), width, height, sill; levels: elevation. Matching is by position (nearest within tolerance, one
to one), not by GUID (the drawing does not carry GUIDs as identity for the importer).
**Tolerance basis (from the drawing):** a line on the sheet is as precise as its own width: positions within HALF the narrow line width on
paper x the scale (group 0.5: 0.125 mm x 100 = 12.5 mm at 1:100; 6.25 mm at 1:50); sizes (thickness, width, height) the same; levels the
same. The measured max deviation is printed beside every row, so an exact match reads as exact.
**Every difference is reported by name** (class, original id/name, the value each side). A difference the 2D cannot carry by nature is
`OUT-OF-SET` with its reason (furniture / MEP / spaces not drawn on the architectural set; a curtain wall's panels; an element the writer
reports as `§GAP`), never silently dropped. A value the drawing leaves unstated and the importer fills with a YELLOW default (e.g. a wall
height from the storey band) is `YELLOW` in the table, with the importer's own source.
**Second lap:** the re-imported model's wall moved 0.5 m, sheets regenerated: the moved line is the only change on paper (§7's arm, on the
round-tripped model).
Output: one table per resident `class | original | re-imported | matched | max dev | OUT-OF-SET | YELLOW | differences`. RED / INCONCLUSIVE
on main (the comparison does not exist).

## §ROUND-TRIP-CLOSING (item 7) — closing the gaps W-ROUNDTRIP-CLOSED names (2026-12-14, owner: "we winning only that 2D3D roundtrip, the rest keeps the gap honestly")

Goal: W-ROUNDTRIP-CLOSED green on Duplex: every in-set class matched within §ROUND-TRIP-CLOSED's tolerance, every out-of-set item named with a
cited reason; the second lap still PASS; Clinic as far as it honestly goes. One witness arm per gap, RED on main first, one PR per gap. A value
the drawing does not carry is never faked: YELLOW by evidence → method → convention, or OUT-OF-SET with the rule that keeps it off the sheet.
Diagnosis numbers below are from the §RT_DIFF lines of `witness_roundtrip_closed.log` on main `ea09aa8bf` and scratch probes of the same loop.

- **G7 the opened building's IFC has no storeys** (§10.5: 0 IfcBuildingStorey, "Redraw from the current model" refused). Rule: `bonsai_ifc.js`
  writes one IfcBuildingStorey per storey the OPEN model declares (`storey_elevation` of `window.__dwBuf`: the local-IFC open writes it, a
  resident gets it from its §LEVELS patch section, SPEC_LEVELS_JOINS §1.5) with the model's own GlobalId, Name, placement z and Elevation; a seed
  element is contained in the storey its source row names (`elements_meta.storey`); a name given two heights, or an element whose storey is not
  declared ('Unknown'), stays in the building. A GEOM_LEVEL row made from a model storey (`source.guid`) is that storey (one entity). "Redraw
  from the current model" draws the Modeller's model PLUS the opened building's non-ARC rest (footings, beams, roof container: §M3B-CARRY, the
  rows Export ▸ Viewer database already carries), else a footed building is drawn under another grid regime. Arm: W-E2E-SHEET-REGEN **M0
  STOREYS** (IfcOpenShell reads the file: storeys = the declared ones, per-storey containment = the open model's count); M1 / M2 then judge.
- **G6 the round-tripped grid differs** (x 5 / y 2 vs x 3 / y 4). Measured: the original grid is NOT decided by load-bearing psets: Duplex has
  footings, so std2d derives it under the footing regime (R4a: a grid-storey wall bearing on a foundation wall, + exterior walls); the source's
  own `LoadBearing` is FALSE on the party walls that carry grid line 2 (x 4.400). The re-imported model has no footings and no foundation walls
  (G5), so std2d falls to the no-footing regime (LB2 continuity) and finds other lines. Carrying the psets alone would NOT give the same grid
  (it would drop x 4.400). Rule: the same facts make the same grid — the foundation storey's walls and footings must come back (G5); then the
  grid re-derives under the same regime. Arm: W-ROUNDTRIP-CLOSED **RT Duplex lap-2 grid** (the round-tripped model's grid = the original's,
  labels and positions within the plan tolerance). Depends on G5.
- **G3 two party walls "0.114 m thinner"** — measured: neither the writer nor the reader is wrong. The party wall `…FKRH` is I-shaped in plan
  (0.550 at its ends, 0.436 between): the original mesh cut gives 0.436 at all three stations, and the re-imported piece is 0.436. The 0.114 is
  2 × 0.057: the two 152 mm furring walls (`…q4j_U`, `…q4jDb`) stand inside the party wall's END-FLANGE box, and the witness counted their
  pieces as the party wall's (it clipped every piece overlapping the box). Likewise the "1 mm sliver piece AB with no original" IS in the
  original: wall `…KpZw` ends at x 6.2940 and its door opening at 6.2934 (mesh cut at z 4.0: 4.7700 5.5314 6.2934 6.2940), a 0.6 mm jamb the
  re-import keeps. Rule (witness): a re-imported piece belongs to the original wall it overlaps most (plan overlap area × z overlap); a piece
  inside an original wall's box (± plan tolerance) belongs to it. Arm: **RT Duplex walls** (thickness / extra-piece rows).
- **G2 16 slabs come back at the level.** Measured: 14 are floor FINISHES (IfcSlab "Finish Floor – Ceramic Tile" 13 mm / "– Wood" 19 mm,
  thickness < std2d `SLAB_MIN_THICK` 0.05 m): the plan does not draw them (std2d §D70 window), the section draws their band where it cuts them
  (`§SECT_CUT … S-SLAB z=(3100,3119)`), which gives no plan outline. 2 are the 150 mm exterior slabs on grade (top 0.013) drawn as their own plan
  pieces, but every piece carries its level GROUP's top and thickness (std2d §D75: the largest slab of the group, 0.000 / 0.127).
  Rules: (writer) §D75 per piece: a drawn piece carries the top and thickness of the largest slab of its group that lies in it (a piece holding
  only the porch slab says 0.013 / 0.150); the writer logs `§SLAB_FINISH guid= thick=` for every slab it leaves off the plan as a finish.
  (witness) a slab std2d logs as `§SLAB_FINISH` is OUT-OF-SET with that rule. Arm: **RT Duplex slabs**. The §D70 / §D75 slab edge is a JS-only
  rule (not in std2d.py; W-STD2D-SET lists it as such): the per-piece change stays in that rule.
- **G4 the two roof-storey windows** are skylights (`M_Skylight 1180 x 1170`) hosted by the roof, drawn on the ROOF plan (`§SKYLIGHT`, A-GLAZ);
  the reader's roof plan accepts the glazing layer and makes nothing. Rule: the roof plan's A-GLAZ rectangles become window openings in the roof,
  plan box from the drawing, sill = the roof top the sheet states (`@ROOF`); the height only where the sheet states it (a roof-plan
  `@SCHEDULE`/`@TAG` the writer derives from the model's window), else YELLOW. Arm: **RT Duplex windows**.
- **G5 21 walls out of set.** 11 on storeys with no wall plan: T/FDN 7 (foundation walls) and Roof 4 (parapets 6.000–6.609). Rule (writer, both
  std2d versions): the foundation storey gets a plan (cut at its storey + 1.2 m like every plan) when it has walls the cut plane meets; footings
  are drawn on it (seen, below the cut) so the reader can restore the foundation regime (G6). Parapets 0.609 m high are below any 1.2 m cut
  plane: they stay OUT-OF-SET by the cut-height rule unless the roof plan draws them. 10 thin walls above their plan's cut plane: OUT-OF-SET
  (std2d §PLAN_CUT, the convention that a plan shows what the cut plane meets), unchanged. Arm: **RT Duplex walls** OUT-OF-SET count + reasons.
- **G1 stairs** (Duplex 0/2, Clinic 0/6): drawn on the plans (A-FLOR-STRS outline + treads) and in no importer path for a std2d set. Rule: the
  reader's existing stair reader (`dxf2stair.js`, @STAIR=<risers>,<rise>,<going>) is fed by a writer marking derived from the model's stair
  (risers, rise, going from the IfcStairFlight). Arm: **RT stairs**.
- **G8 Clinic** (after Duplex): its DB is `~/.cache/dxf2bim/db/CLINIC2.db` (not in the repo, built by the lane's extractor from the public
  Clinic IFC); absent → INCONCLUSIVE with the path. Diagnose the run gaps and the 216 / 254 doors only after Duplex is green.
- **G9 PDF lap**: stays INCONCLUSIVE (the PDF2BIM reader holds house-type rules only; a generic std2d-sheet rule would be a new reader, the lane
  is paused). Not chased.

## §8 Witness W-SHEET-GRADE — the whole list and how it is run

`NODE_PATH=~/bim-compiler/node_modules node modeller/tests/witness_sheet_grade.js [IFC]` (default `IFC/Duplex_ARC.ifc`); writes
`modeller/tests/logs/witness_sheet_grade.log`; prints `§RESULT judged=N fails=F PASS|FAIL|INCONCLUSIVE`. ezdxf / poppler arms run when
`python3 -c "import ezdxf"` / `pdfinfo` exist, else that arm is INCONCLUSIVE (named). Regressions kept green (or at their main status):
W-E2E-DXF-EXPORT, W-L5-ROUNDTRIP, W-SHEET-FRAME, W-STD2D-SET (difference list = §0), `erp/tests/witness_ninja_pdf.js`.

## §9 Not in these items / ⛔

- ISO 5457 §4.3 centring marks and §4.4 grid reference system: not drawn (a "shall" of ISO 5457; next slice).
- BIM Document register -> title block (number / rev / status): the register lives in the ERP; the export has no link to it.
- Scoped (wing / KEY) sheets on a composed sheet: 1:100 only, not composed.
- Several sheets in one export: one sheet per download; the user repeats.
- Editable annotation (moving a dimension or a tag on the sheet): not in scope (only whole views move).

## §10 RESULTS (appended per item, newest last)

### §10.1 RESULT item 1 (2026-12-14) — views at ISO scales on one sheet
- Built: `std2d` `opts.scale` (ISO 5455 list, refuses others; 1:100 output byte-identical, checked on all 8 Duplex views); oracle `std2d.py --scale` +
  `witness_std2d_set.js` `STD2D_SCALE` (BIMCompiler #1923). `modeller/sheet_compose.js` (layout, frame, title block skeleton, sheet DXF in paper mm);
  the SHEET section of Export ▸ 2D drawings (`dxf_export_ui.js`, lazy). Auto first fit = highest-then-left free spot (a shelf packer failed: A1 held
  the 4 views only with the right column filled under FRONT).
- W-SHEET-GRADE (Duplex, A1, plans 1:50 + FRONT / SECTION 1:100): **main 0/6 → branch 6/6** (G1 PAPER 841x594 frame 20/10; G2 SCALE 30 grid pairs
  worst 0.00000 mm, our reader + ezdxf; G3 35 bubbles r = 4.0000; G4 no overlap; G5 FRONT row moves 57 entities exactly, 0 others, title-block row refused;
  G6 our reader = ezdxf on 32 layers / 996 entities). Log `modeller/tests/logs/witness_sheet_grade.log`.
- W-E2E-SHEET (browser, real clicks): **main 0/1 (no SHEET section) → branch 5/0** (E1 lazy, E2 compose, E3 typed row by=user, E4 downloaded DXF ==
  node compose byte for byte).
- W-STD2D-SET (G7): the difference list on master (pre-existing JS-only rules) is identical at 1:100 and 1:50. W-L5-ROUNDTRIP 7/0 unchanged.
- Found, not chased: std2d's left-side T1/T2 dimension texts overlap on the Duplex plans (`17600` over `2143`) at any scale (the offsets are paper
  mm); the plan view's extent includes a long `SLAB EDGE` note (240 mm at 2 mm text), which widens every plan view on a sheet.

### §10.2 RESULT item 2 (2026-12-14) — the ISO 7200 title block from the model
- Built: the extractor core's optional `ctx.projectInfo` hook (IfcProject Name / LongName / Phase, IfcOwnerHistory.OwningUser person + organization; no
  table change), `SheetCompose.titleFields` (13 ISO 7200 fields, each with value + source: derived / model / convention / user / YELLOW), the block
  (180 x 56 mm: two full rows, two columns of six), the TITLE BLOCK rows in the SHEET section (typed values persist with the sheet). A model value equal to
  its own field's label (`Project Name` in SampleHouse's IfcProject.LongName) counts as not stated.
- W-SHEET-GRADE T1/T2: item-1 base 6/8 → 8/8 (Duplex: project `Duplex Apartment` = IFCPROJECT LongName read from the IFC text, creator = IFCPERSON
  GivenName, legal owner / number / date / approval / revision YELLOW `?`; typed number + date reach the DXF, yellow 5 → 3).

### §10.3 RESULT item 3 (2026-12-14) — the vector PDF
- Built: `modeller/sheet_pdf.js` (pure; PDFKit + font bytes injected), "Download sheet PDF" in the SHEET section (PDFKit and Liberation Sans fetched
  from `../common/pdfwriter/` on the first PDF; `common/pdfwriter/` and `erp/overlay/ninja/` untouched). Text = TEXT (size = height / capHeight 0.688),
  CENTER / DASHED as dash arrays (pattern x 0.5 = the sheet DXF's $LTSCALE). Also: a view's box now includes its texts' extent (a level text stood
  past the frame), a long title-block value shrinks to its cell (≥ 1.8 mm).
- The witness sheet is now paper **Auto**: plans 1:50 + FRONT / SECTION 1:100 need **A0** once the texts' extent counts (the std2d plan carries a
  240 mm `SLAB EDGE` note at 1:50); G1 also checks that no smaller ISO paper holds them.
- W-SHEET-GRADE P1-P6, read with `modeller/pdf2dxf/pdf_reader.js` (the PDF2BIM lane's reader) and poppler: item-2 base 8/13 → 13/13 (P1 page
  3370.39 x 2383.94 pt = A0 in pdf.js and pdfinfo; P2 15 grid pairs worst 0.00000 mm; P3 158 texts / 264 words in both readers, 0 off place, 13
  title-block values; P5 1874 DXF segments all on a PDF segment with their pen width; P6 `common/pdfwriter` + `erp/overlay/ninja` unchanged).

### §10.4 RESULT item 4 (2026-12-14) — ISO 128 line weights and dimension strings
- Built: `SheetCompose.CLASS` (every std2d layer → its ISO 128-23 Table 1 class), `LINE_GROUPS` (Table 2), `penOf(d, group)`; the sheet DXF's layer
  table carries the same widths; grid bubbles and labels on `A-GRID-IDEN` (graphical symbols); a Lines select (0.35 / 0.5 default / 0.7).
- W-SHEET-GRADE on the PDF read back: item-3 base 15/19 (L1-L4 RED; D1 / D2 were already true of std2d's strings) → 19/19. Measured widths
  {0.25, 0.35, 0.5, 0.7}; per view (mode of the carrying segments) CUT 0.5 > SEEN / HIDDEN / DIM / GRID 0.25; 80 dimensions: printed value =
  paper length x scale within the writer's rounding; 18 running strings tile their span.
- D2 checks that each string's parts touch and add up to its span; "the face-run string reaches the overall" is not asserted separately (std2d
  builds T3 from the same envelope ends as T1).
- ERP pdf witness (`erp/tests/witness_ninja_pdf.js`), run on origin/main after items 1-2 AND on bea946c45 (before this lane): the same verdict both times,
  `N3=FAIL` (the one-page PDF editor reads 274.80 back at C6 and three other cells changed) and everything else PASS / N4 INCONCLUSIVE. N3 is
  pre-existing and outside this lane (`pdf/`); `common/pdfwriter`, `erp/` and `pdf/` are byte-identical between the two runs and on every branch here.

### §10.5 RESULT item 5 (2026-12-14) — regenerate on edit
- Built: the sheet of a model is kept (`localStorage['m-sheet:' + prefix]`: paper, line group, views + scales, rows, title fields; every row
  becomes kept on download); a cut hatch written without its own BIMGUID takes its outline's (same boundary points); **Redraw from the current
  model** (the Modeller's own IFC build, `Bonsai.ifc.exportModel({download:false})`). The R1 arm lives in `witness_sheet_grade_lib.js`
  (shared with W-ROUNDTRIP-CLOSED).
- W-SHEET-GRADE R1 MOVE: item-4 base FAIL (the wall's hatch changed with no identity) → PASS: wall `0iEHWY1$XA8eQeeULq4jDb` (Level 1, interior,
  not gridded, hosts nothing) +0.5 m → its 2 entities move 10.00 mm at 1:50, 1013 others identical, PDF 1 path removed / 1 added.
- W-E2E-SHEET-REGEN (browser): **M3 KEPT PASS** (Export again → `§SHEET_KEPT model=DUPLEX rows=1`, the typed FLOOR_LEVEL_1 row x = 86.0 comes back);
  **M1 CURRENT INCONCLUSIVE, M1b PASS**: the Modeller's own IFC of the opened Duplex (1,229,373 bytes, saved by a page probe) holds **0
  IfcBuildingStorey** (57 walls, 36 IfcRelFillsElement), so std2d cannot draw it storey by storey (it threw in `planStoreys`); the button now
  refuses with that reason. **Gap, not chased (IFC-export lane):** a Modeller edit to an OPENED building reaches the sheets only once
  Export ▸ IFC writes the opened building's storey structure (ModellerGuide "IFC": "Not in the file yet … their storey structure").
  A building drawn in the Modeller does carry its storeys.

### §10.6 RESULT item 6 (2026-12-14) — W-ROUNDTRIP-CLOSED (`modeller/tests/witness_roundtrip_closed.js`)
Main (no comparison existed): `§FAIL RT comparison` (run on origin/main after item 1: no PDF pens) → branch: the comparison runs; its verdict is
**FAIL, 8 of 16 class rows differ**, and every difference is named in the log (`§RT_DIFF`, `§RT_OUT`, `§RT_OUT_OF_SET`). Loop: IFC / model DB → std2d
set (plans 1:50, the rest 1:100, with markings) → `dxf2bim_import.js` readSheets / gate / convert (node: the OCI door / window library is not
reachable, so doors and windows are compared from the importer's DXF_OPENING ops, i.e. what it would place) → compared by position.
Tolerance: plan 0.00625 m (½ x 0.25 mm x 50), heights 0.0125 m (½ x 0.25 mm x 100). Door width = the door body along the wall incl. its frame
(`opening_box.along`) vs the IfcDoor's own box; wall thickness = the solid width across the axis at 3 stations of the mesh cut (cavity walls = 2 solids).

**Duplex_ARC** (convert 139 ms; importer verdict blocked = 36, all `lod400_library_unreachable` in node)
| class | original | re-imported | matched | max dev (m) | OUT-OF-SET | YELLOW | differences |
|---|---|---|---|---|---|---|---|
| walls | 57 (36 on the set) | 120 pieces | 34 | 0.114 | 21 | 0 | 3: two party walls (`…FKRH`, `…FKau`) 0.114 m thinner than the original's solid; one 1 mm sliver piece `AB` with no original |
| doors | 14 | 14 | 14 | 0.000 | 0 | 0 | 0 |
| windows | 24 | 22 | 22 | 0.000 | 0 | 0 | 2: the two roof-storey windows, drawn on the ROOF plan as A-GLAZ; the importer makes no opening from a roof plan |
| slabs | 20 | 6 bodies | 4 | 0.000 | 0 | 0 | 16: floor slabs whose top is 13-19 mm above the storey level are re-imported with the top AT the level (0.000 / 3.100) |
| roofs | 1 | 1 | 1 | 0.000 | 0 | 0 | 0 |
| grid lines | 7 | 7 | 7 | 0.000 | 0 | 0 | 0 |
| levels | 2 | 2 | 2 | 0.000 | 0 | 0 | 0 |
| stairs | 2 | 0 | 0 | - | 0 | 0 | 1: both stairs are drawn on the plans (A-FLOR-STRS) and not re-imported as stairs |
OUT-OF-SET walls (21, the writer's own reasons): 7 on the foundation storey T/FDN and 4 on the Roof storey (no wall plan: drawn only where the
SECTION cuts them); 10 thin walls (furring 54 mm, a 124 mm partition) that lie above their plan's cut plane (std2d §PLAN_CUT). OUT-OF-SET classes
(std2d loadModel never reads them): IfcBeam x8, IfcCovering x13, IfcFurnishingElement x61, IfcRailing x4, IfcSpace x21. YELLOW: 0 (every door /
window height came from an elevation or a tag, no default door).
**Second lap PASS:** the re-imported Duplex → IFC (our `dxf2ifc.js`, 127 bodies, 72,579 bytes) → extracted again → sheet; one wall +0.5 m → its
2 entities move 10.00 mm at 1:50, 544 others identical, PDF 1 path out / 1 in. Found on the way: the round-tripped model derives ANOTHER grid
(x 1,2,3,4,5 at 0.208 / 4.106 / 4.400 / 4.694 / 8.591; y 2 lines) than the original (x 3, y 4): the re-imported walls carry no LoadBearing /
exterior facts, so std2d's grid rules (R4) pick other walls.

**Clinic** (public sample; Node-schema DB `~/.cache/dxf2bim/db/CLINIC2.db`, not in the repo: INCONCLUSIVE where absent; convert 3.6 s; importer verdict blocked = 359)
| class | original | re-imported | matched | max dev (m) | OUT-OF-SET | YELLOW | differences |
|---|---|---|---|---|---|---|---|
| walls | 1080 (1004 on the set) | 1721 pieces | 953 | 5.180 | 76 | 0 | 56: 24 gaps in a run, 15 thickness not measurable (the cut misses the mesh), ends early / late, 2 tops |
| doors | 254 | 228 | 216 | 0.152 | 0 | 0 | 54: 22 missing on the floors, 4 on 'TOF Footing' (no plan), 7 base / head, 3 width, 9 re-imported doors without a position |
| windows | 58 | 58 | 58 | 0.000 | 0 | 0 | 0 |
| slabs | 3 | 1 body | 0 | 0.000 | 0 | 0 | 3: three 2.6-3.0 m² slabs at 2.109 m, nearest re-imported slab top 4.570 |
| roofs | 0 | 0 | - | - | 0 | 0 | INCONCLUSIVE (vacuous) |
| grid lines | 52 | 52 | 52 | 0.000 | 0 | 0 | 0 |
| levels | 3 | 3 | 3 | 0.000 | 0 | 0 | 0 |
| stairs | 6 | 0 | 0 | - | 0 | 0 | 1: 6 stair elements drawn, none re-imported |
OUT-OF-SET walls 76 (above / below their plan's cut plane); classes IfcCovering x250, IfcFlowTerminal x102, IfcFurnishingElement x118, IfcRailing x9,
IfcSpace x269. PDF lap: INCONCLUSIVE (the PDF2BIM reader has rules for its own house types only, and the lane is paused).
**Not chased (reading side, paused lane; the writer draws them):** stairs are not re-imported; roof-plan glazing makes no opening; slab tops are
put at the storey level; party-wall cavities lose a leaf; Clinic's missing doors and run gaps. **Writer side:** foundation and roof-storey walls
have no plan (by the std2d rules, drawn only in the section).

### §10.7 RESULT G7 (2026-12-14) — the opened building's IFC carries its storeys; "Redraw from the current model" draws it
- Built: `bonsai_ifc.js` §RT-STOREYS (one IfcBuildingStorey per storey `storey_elevation` of the open model declares, its own GlobalId / Name / z / Elevation; each
  seed contained in the storey `elements_meta.storey` names; 'Unknown' / undeclared / a name with two heights → the building; a GEOM_LEVEL made from a model
  storey is that storey; written only when the open model's own elements are in the export). `dxf_export_ui.js` runCurrent: the Modeller's model + the opened
  building's non-ARC rest (`Bonsai.carryRest`, the §M3B-CARRY rows of Export ▸ Viewer database: Duplex 7 footings, 8 beams, 4 members, the roof, 2 stairs).
  Log: `§IFC §RT-STOREYS declared=4 written=4 viaLevel=0 contained=128 notDeclared=68`.
- W-E2E-SHEET-REGEN (browser, Duplex): main `ea09aa8bf` **3 PASS / 1 FAIL** (M0 FAIL: IfcOpenShell reads 0 storeys; M1 INCONCLUSIVE, refused) → branch **5 PASS / 0
  FAIL**: M0 4/4 storeys = the declared (T/FDN −1.25, Level 1 0, Level 2 3.1, Roof 6.0), contained T/FDN 7 / Level 1 46 / Level 2 69 / Roof 6 = the open
  model's counts; M1 drawable 8 views; M2 SAME-MODEL: same views, grid (x 3 / y 4) and storeys as the opened IFC. Without the carried rest M2 read x 5 / y 6
  and a T/FDN plan (no footings → the no-footing grid regime): measured, then fixed by the carry.
- Regressions, branch vs main (browser, alone): W-EXPORT-ROUNDTRIP PASS 14 / GAP 47 → **PASS 20 / GAP 41** (C3a storeys Duplex 0/4 → 4/4, SampleHouse 0/2 → 2/2;
  C3b contained 0/146 → 128/146: the 18 left are the non-ARC elements the Modeller does not seed); W-LEVELS **35/0** (L8: the GEOM_LEVEL "Level 2" is the model's
  storey, one entity); W-IFC-EXPORT-SEED 7/0; W-E2E-ANCHOR-SAVE-ROUNDTRIP 6/0; W-INSERT-NO-BOX 5/0; W-IFC-VALID PASS; W-E2E-EXPORT-DB 4/2 = main 4/2 (E1 menu
  rows, E4: pre-existing); W-IFC-SPATIAL times out at `?ifc=demo` on main and branch alike (pre-existing).

### §10.8 RESULT G3 (2026-12-14) — wall identity in W-ROUNDTRIP-CLOSED (the party walls were never thinner)
- Built: the witness's wall identity (§ROUND-TRIP-CLOSING G3): a re-imported piece is a wall's when it overlaps the wall along its axis and in z and its cross
  extent lies within the wall's own cross range (± 6.25 mm). No writer or reader change: measured, both were right (original solid width 0.436 at the 3 stations
  of `…FKRH` and `…FKau`, the re-imported piece 0.436; the 0.114 was 2 x 0.057 of the furring walls `…q4j_U` / `…q4jDb` inside the party wall's end-flange box;
  piece `AB` = the original's own 0.6 mm jamb, mesh cut at z 4.0 `4.7700 5.5314 6.2934 6.2940`).
- Arm **RT Duplex walls**: main `ea09aa8bf` **FAIL 34/36, max dev 0.114, 3 differences** → branch **PASS 36/36, max dev 0.000, 0 differences** (21 OUT-OF-SET,
  unchanged, G5). Clinic walls (already FAIL): 953 → 952 matched, 56 → 60 differences: the stricter identity now names 3 re-imported pieces WIDER than the wall they
  stand on (e.g. `9BA` 0.340 m across vs 0.267) that the box rule had hidden; listed in the log, left for G8.
### §10.9 RESULT G2 (2026-12-14) — slab tops: the porch slab per piece, the finishes named
- Built (writer, `std2d.js` §D75): a drawn slab piece states the top / thickness of the LARGEST slab of its group that lies in it (plan area, then guid: the group's
  own rule, per piece); `§SLAB_PIECE_LEVEL` names a piece that differs from its group (Duplex Level 1: the two 150 mm slabs on grade, top 0.013 / 0.150, drawn on
  `A-FLOR-LEVL` as a level change, std2d's existing rule). `§SLAB_FINISH storey= guid= thick= top=` for every slab of the storey's window left off the plan as
  thinner than `SLAB_MIN_THICK` 0.05 m (Duplex: 14 finishes, 13 / 19 mm). The same `§SLAB_FINISH` line in the oracle `std2d.py` (BIMCompiler PR, Python
  reference). `sheet_compose.js` CLASS: `A-FLOR-LEVL` = SEEN 01.1.11 (a slab outline in view, as `A-FLOR-OTLN`; W-SHEET-GRADE L4 refused an unclassed layer).
- Witness: a slab the writer names `§SLAB_FINISH` is OUT-OF-SET with that rule. Arm **RT Duplex slabs**: main **FAIL 4/20, 16 differences** → branch **PASS 6/6,
  0 differences, 14 OUT-OF-SET** (the finishes, by name). Clinic slabs unchanged (FAIL 0/3: three 2.6–3.0 m² slabs at 2.109, G8).
- Regressions (node): W-SHEET-GRADE 20/20 PASS (19/19 + the L4 class); W-L5-ROUNDTRIP 7 PASS / 0 FAIL (= main); second lap PASS (546 unchanged, the moved wall's 2
  entities 10.00 mm). W-STD2D-SET on Duplex: the difference list = main's + `§SLAB_PIECE_LEVEL py=0 js=2` (inside the JS-only §D70/§D75 slab edge, like
  `§SLAB_EDGE` / `§SLAB_LEVELS` already); `§SLAB_FINISH` py=14 js=14 equal.

### §10.10 STATUS after G7 + G3 + G2 (2026-12-14) — W-ROUNDTRIP-CLOSED is NOT green yet: 2 Duplex classes stay red, named
Run of the three branches together (`witness_roundtrip_closed.js`, `§RESULT judged=16 fails=6 inconclusive=2 FAIL`; main: fails=8):
| Duplex class | original | re-imported | matched | max dev | OUT-OF-SET | YELLOW | verdict |
|---|---|---|---|---|---|---|---|
| walls | 57 (36 on the set) | 120 pieces | 36 | 0.000 | 21 | 0 | **PASS** (was FAIL, G3) |
| doors | 14 | 14 | 14 | 0.000 | 0 | 0 | PASS |
| windows | 24 | 22 | 22 | 0.000 | 0 | 0 | **FAIL**: the 2 roof skylights (G4 ⛔) |
| slabs | 20 (6 on the set) | 6 | 6 | 0.000 | 14 | 0 | **PASS** (was FAIL, G2) |
| roofs / grid lines / levels | 1 / 7 / 2 | 1 / 7 / 2 | all | 0.000 | 0 | 0 | PASS |
| stairs | 2 | 0 | 0 | – | 0 | 0 | **FAIL** (G1 ⛔) |
Second lap PASS (546 unchanged, the moved wall's 2 entities 10.00 mm); its grid still differs (x 5 / y 2 vs x 3 / y 4: G5 + G6 ⛔). PDF lap INCONCLUSIVE (G9).
Clinic (`~/.cache/dxf2bim/db/CLINIC2.db`, the lane's own extract of the public Clinic IFC; absent → INCONCLUSIVE): walls 952/1004 FAIL (60), doors 216/254 FAIL
(54), windows 58/58 PASS, slabs 0/3 FAIL, roofs VACUOUS, grid 52/52 PASS, levels 3/3 PASS, stairs 0/6 FAIL — G8 not started (Duplex first).
OUT-OF-SET Duplex, each with the writer's own rule: walls 21 = 7 on T/FDN + 4 Roof parapets (no wall plan; the parapets 6.000–6.609 lie under any 1.2 m cut plane)
+ 10 thin walls above their plan's cut plane (std2d §PLAN_CUT); slabs 14 floor finishes (§SLAB_FINISH, < SLAB_MIN_THICK 0.05 m); classes std2d never reads
(IfcBeam 8, IfcCovering 13, IfcFurnishingElement 61, IfcRailing 4, IfcSpace 21).
**⛔ not closed in this pass (each needs a reader feature of the PAUSED lane, or a writer rule in both std2d versions):**
- **G1 stairs**: the reader builds ONE IfcStairFlight per plan from a SINGLE `@STAIR` mark (§L43); the Duplex Level 1 plan draws two stairs and the writer
  writes no `@STAIR`. Needs: a per-stair mark (risers / rise / going from the IfcStairFlight) and a reader that builds one flight per outline.
- **G4 skylights**: the roof plan's A-GLAZ rectangles are read as nothing; the DXF_OPENING path is wall-hosted (dxf2mesh cuts walls). Needs a roof-hosted opening
  (roof body cut + window body) and a roof-plan size marking for the height (else YELLOW).
- **G5 + G6 (together)**: the grid differs because the re-imported model has no footings and no foundation walls (std2d's footing regime R4a decides Duplex's
  grid; the source's own LoadBearing is FALSE on the party walls that carry line 2, so carrying psets would NOT give the same grid). A foundation plan alone
  would make it worse (T/FDN walls without footings → LB2 continuity picks more lines). Needs: std2d (JS + std2d.py) draws the foundation storey's plan with
  its footings (seen, below the cut) + a marking of the footing depth, and the reader makes IfcFooting from it; then the same facts re-derive the same grid.

### §10.11 RESULT G5 + G6 (2026-12-14) — the foundation plan with its footings; the round-tripped grid re-derives the original
Spec (refines §ROUND-TRIP-CLOSING G5 / G6, coordinator 2026-12-14: the ⛔ items are build work):
- **§FDN_PLAN (writer, std2d.js + std2d.py):** the foundation storey (R2: the one storey holding IfcFooting; never the grid storey) gets its own plan
  `FLOOR_<storey>` when it has walls. A foundation wall is usually lower than the 1.2 m cut (Duplex: the lowest top is −0.127, 1.123 m above
  T/FDN), so this plan cuts at the level + HALF its lowest wall top above it when that is under 1.2 m (Duplex −0.688): every foundation wall is
  drawn cut. Its footings, below the cut plane, are hidden outlines (`S-FNDN`, DASHED, the mesh outline at mid-height). Logs `§FDN_PLAN`,
  `§FOOTING guid= z= outlines=`. The elevations / section state its level line (D26: the levels the set states; R11 keeps its walls off the
  elevations). The grid derivation is unchanged (the foundation plan is not grid evidence): the original grid stays x 3 / y 4.
- **Marks (std2d_marks.js):** the foundation plan states `@BODYZ=footing,z0,z1` FROM the model (one range per sheet; footings at several depths →
  `§MARK_GAP`, not marked) and every exterior wall's top / base per piece (no elevation draws a below-grade wall).
- **Reader (dxf2bim_import.js):** `@BODYZ=footing` + the closed `S-FNDN` outlines → IfcFooting (the outline as drawn, z from the mark; §L36's column
  rule for footings, `§DXF-FOOTING`). A plan that states its footings and draws no slab edge is a foundation plan: no floor slab at its level, so
  its slab-derivation gaps and the section's `GAP:section_no_slab` at that level leave the verdict, named (`§DXF-FDN … gaps_dropped=[…]`).
  `S-FNDN` is an excluded plan layer for the wall reader (dxf2shell_config STD MAP_PLAN); sheet_compose classes it HIDDEN 02.1.3 (as the overhead outlines).
- **Witness:** a footings row (plan box per side ≤ 6.25 mm, z ≤ 12.5 mm); `RT Duplex lap-2 grid` (the round-tripped grid = the original's, labels +
  positions ≤ 6.25 mm); a wall a plan's cut plane crosses is drawn (std2d writePlan's own rule: the foundation plan logs no §WALL); levels = the
  writer's own plans (`R.views.plan`).

Results (Duplex): main `21c7af63d` → branch
- **RT Duplex footings FAIL 0/7 → PASS 7/7** (dev 0.000); **RT Duplex lap-2 grid FAIL (x 5 / y 2) → PASS (x 1@0.208 2@4.400 3@8.591, y A..D = the
  original)**; walls 36/36 (21 OUT-OF-SET) → **43/43, 14 OUT-OF-SET** (the 7 T/FDN walls in the set, matched; left out: 4 Roof parapets 6.000–6.609
  under any 1.2 m cut, 10 thin walls above their cut); levels 2/2 → 3/3. Second lap PASS (675 unchanged, the moved wall's 2 entities 10.00 mm).
- W-STD2D-SET (Duplex): JS 9 files = Python 9 files; the § family difference list = main's (`§FDN_PLAN`, `§FOOTING`, the foundation plan's
  `§PLAN_CUT` / hosts / dims all equal). W-SHEET-GRADE 20/20; W-L5-ROUNDTRIP 7/0; W-E2E-SHEET-REGEN 5/0 (M2: the current model draws the same
  foundation plan); W-E2E-DXF-EXPORT 14/0 (D7d now expects one KEY per plan of the set: 3); W-E2E-SHEET main 4/1 → 5/0 (E2 lists every plan; E4
  parity now gives node the page's own paper, rows and project: on main E4 already failed by the title block's project name, `Project name ?` vs
  `Duplex Apartment`). 43 node witnesses that load std2d / std2d_marks: the same exit on main and branch (most need a DB argument and exit 2 on both).

### §10.12 The foundation plan's cut height is a STATED METHOD, not a cited convention (2026-12-14, coordinator correction)
**Choice: STATED METHOD.** No published drafting rule for a foundation plan's cut height was found and checked, so none is cited. §10.11's
"half the lowest foundation wall top above the level, under the 1.2 m cut" is restated as a method of this writer:
- **Basis:** every foundation wall reads as cut (std2d's plan rule: a wall is drawn when the cut plane crosses it). The 1.2 m plan cut (R7) would miss
  one: measured on Duplex, `fdnCutAbove: 1.2` → `§FDN_PLAN … cut_z=-0.050 by=user walls_cut=6/7` + `§FDN_PLAN_FALSIFIED … walls_cut=6/7` (wall `…FK1b`,
  top −0.127, carries grid line 2's party wall).
- **Falsifier:** `walls_cut < walls` → `§FDN_PLAN_FALSIFIED storey= walls_cut=n/m` (std2d.js and std2d.py, the same line).
- **Log:** `§FDN_PLAN storey= elev= cut_z= by=method|user walls_cut=n/m (STATED METHOD …; basis …; YELLOW default)` (JS = Python: W-STD2D-SET's list
  unchanged).
- **YELLOW on the sheet:** the foundation plan carries `@DEFAULT=plan.foundation_cut,<m above its level>` (Duplex `0.562`) when the method chose it;
  `writeStdSet(q, prefix, { fdnCutAbove: m })` switches it (`by=user`, no default marking). W-ROUNDTRIP-CLOSED counts the 7 T/FDN walls as YELLOW
  (walls row: 43 matched, 14 OUT-OF-SET, **7 YELLOW**).
- Regressions: W-SHEET-GRADE 20/20, W-L5-ROUNDTRIP 7/0, W-ROUNDTRIP-CLOSED unchanged except the YELLOW column; browser W-E2E-DXF-EXPORT 14/0, W-E2E-SHEET-REGEN 5/0, W-E2E-SHEET 5/0.

### §10.13 NEXT (spec for G1 stairs and G4 skylights, not built yet — a fresh builder starts here)
**G1 stairs** (Duplex 0/2, Clinic 0/6). Measured: the plan draws only the steps below its cut (`§STAIR_STEPS … steps=12 z=0.144..1.162` of a stair
z 0..3.05), its closed `A-FLOR-STRS` ring is the stair's SECTION at the cut (not the flight's footprint), and the reader (`dxf2stair.js` build) takes
ONE flight per plan from a SINGLE `@STAIR` (the largest closed ring = outline, exactly one open polyline = walk line; any other closed ring inside
= a hole, so the arrowhead / cut ring would be holes).
- Writer (std2d.js AND std2d.py, parity): per IfcStair / IfcStairFlight starting on the plan's storey, draw its full plan footprint and its full walk line
  (the up-facing faces of the WHOLE flight: `stairSteps(e, z0, z1)` over its own z range) on a layer of their own, DASHED above the cut (e.g.
  `A-FLOR-STRS-OVHD`, classed HIDDEN 02.1.3 in sheet_compose), and one positioned marking per stair at the walk line's start:
  `@STAIR=<risers>,<rise mm>,<going mm>` FROM the model (risers = distinct tread heights + 1, rise = its z span / risers, going = the mean step
  spacing along the walk line); a value the model does not give → YELLOW by the evidence → method → convention order.
- Marks (dxf2marks.js): `@STAIR` becomes MULTI when each carries a position (two at one point with different values = conflict); `desc.stair` stays
  the single-mark form (§L43 witnesses unchanged).
- Reader (dxf2bim_import.js §L43 block): one flight per positioned mark: its own entity subset (the footprint ring containing the mark + the walk line
  starting in it), `Dxf2Stair.build` per subset; storey and top from the plan levels as now.
- Witness: a stair row per flight: plan box (≤ 6.25 mm per side) and z range (≤ 12.5 mm) vs the original IfcStair / IfcStairFlight; RED on main.
**G4 skylights** (Duplex 2 roof windows, `M_Skylight 1180 x 1170`, hosted by the IfcRoof, z 6.457..6.635).
- Writer (both versions): the roof plan's skylight (A-GLAZ, `§SKYLIGHT`) gets a positioned size marking FROM the model (`@SCHEDULE`/`@TAG` window form:
  width, height, sill = its z0); absent → height YELLOW.
- Reader: the ONE opening path (`DXF_OPENING`, dxf2mesh cut) takes a host-kind parameter `roof`: the roof body is cut and the window body placed;
  no second opener.
- Witness: windows row matches the two skylights (centre, width, sill, head); RED on main.

### §10.14 SPEC G1 as built (2026-12-14, refines §10.13 with what the Duplex mesh measures)
Measured first (Duplex, both flights `IfcStairFlight`, mesh z 0.000..3.050, Level 2 at 3.100): the up-facing faces come in PAIRS per step: a tread
(250 mm deep) and, 50 mm under its nosing, the 12.5 mm top of the riser board (`z 0.144` under the tread at `0.194`, …); the highest up-face (z 3.050,
12.5 mm deep) is the top riser board's top, 50 mm under Level 2 (its floor finish). The model's own Revit pset says 16 risers × 193.75 mm, going 250
(native, not cited; the mesh rule below gives the same numbers, which is the check). §10.13's "rise = its z span / risers" would give 190.625: not used.
- **§STAIR_FLIGHT (writer, std2d.js AND std2d.py, the same line):** per IfcStair / IfcStairFlight whose mesh base lies on the plan's storey (storey
  elev − 2 mm ≤ z0 < the next storey's elev). Steps = the up-facing faces grouped by height (mm); a step is SEEN when its area centroid lies in no
  up-face of a higher step (the riser tops under each tread are hidden; plan rule: what is seen from above). rise = the median spacing of consecutive
  seen heights; risers = round(flight z span / rise); going = the median plan distance between consecutive seen-step centroids. Footprint = the union
  of the up-face projections (its outer ring); walk line = the seen-step centroids, collinear vertices dropped, both ends extended along the line to
  the footprint's edge. Both on `A-FLOR-STRS-OVHD` (DASHED; sheet_compose HIDDEN 02.1.3; dxf2shell_config STD plan ignore). Log:
  `§STAIR_FLIGHT guid= storey= risers= rise_mm= going_mm= seen= box=(x0,y0)-(x1,y1) walk_m=`. Duplex: 16 / 193.75 / 250, seen 16, walk 3.773 m.
- **Mark (std2d_marks.js):** one `@STAIR=<risers>,<rise mm>,<going mm>,<flight base m>,<flight top m>` per §STAIR_FLIGHT AT the walk line's start
  point (FROM_SOURCE_MODEL; the z range absolute, as `@BODYZ`). Measured before adding the z range: with the 3-value mark the reader's flight ends at its
  last tread (n−1 risers × rise = 2.906 on Duplex) while the original's mesh top is its top riser board (3.050), and on Clinic the flights that start
  on the half landing (z 2.059) were built from the storey level: the flight's own z range is a model fact the plan alone does not carry.
- **dxf2marks.js:** `@STAIR` takes 3 values (§L43) or 5 (+ the flight's base and top, top > base). It stays SINGLE-valued for `desc.stair` when one
  mark is on the sheet (§L43 unchanged); every mark is also listed with its position in `desc.stairs`; two marks at one point with different values
  = `MARK:conflict`; marks at different points no longer conflict and `desc.stair` is then unset (there is no single stair).
- **Reader (dxf2bim_import.js §L43):** a plan with positioned marks (`desc.stairs`) that draws `A-FLOR-STRS-OVHD` builds ONE IfcStairFlight per mark
  from its own subset: the OVHD ring holding the mark (on its edge counts: the walk line starts on the footprint's edge) + the OVHD open polyline
  starting within the plan tolerance (6.25 mm) of the mark, relayered to `A-FLOR-STRS` for `Dxf2Stair.build` (one builder). The flight rises from
  the mark's base by risers × the marked rise (no z range on the mark: this storey to the next, as §L43). `opts.fill`: the walk line runs edge to edge
  of the footprint (the writer's rule), so the first tread reaches the walk line's start; `opts.top` (the marked top): when it lies above the last
  tread, the walk line's end margin is the top riser, built from the last tread's top up to it (Duplex: the 11 mm strip past the last tread, 2.906
  → 3.050, the original's own top riser board); otherwise the last tread reaches the end. The §L44 stairwell is not taken from a positioned plan
  (the writer's slab edge, §D70.1, already draws the slab's openings). Log `§DXF-STAIR … mark=(x,y) z=… top_riser=…` per flight.
- **Witness row per flight:** plan box (each side ≤ 6.25 mm) and z range (base and top ≤ 12.5 mm) vs the original flight, one to one, nearest
  centre (`§RT_STAIR` per flight). Tread heights are not compared (the drawing states risers × rise; Clinic's upper flights take their treads from
  the flight's base, which on a landing is the riser board's foot: named here, not witnessed).

### §10.15 RESULT G1 stairs (2026-12-14)
W-ROUNDTRIP-CLOSED, main `ee3f170e7` → branch: **RT Duplex stairs FAIL 0/2 (re-imported 0) → PASS 2/2** (`§RT_STAIR` plan_box_dev 0.000, base 0.000 vs
0.000, top 3.050 vs 3.050, both flights); **RT Clinic stairs FAIL 0/6 → PASS 6/6** (dev 0.000: the 3 lower flights z 0..2.059, the 3 upper 2.059..4.520).
`§RESULT judged=18 fails=6 → 4` (Duplex windows = G4; Clinic walls / doors / slabs = G8). Every other Duplex row unchanged; second lap PASS (735
unchanged, the moved wall 10.00 mm), lap-2 grid PASS. Writer: `§STAIR_FLIGHT … risers=16 rise_mm=193.75 going_mm=250.00 seen=16 box=(467.00,-9747.50)-
(1381.40,-5975.10) … walk_m=3.772 z=0.000..3.050` (= the model's own Revit pset 16 × 193.75 / 250). Reader: `§DXF-STAIR … z=0..3.05 treads=15
top_riser=true`.
Kept green: W-SHEET-GRADE 20/20 (G6 READERS layers 34 → 35, entities +4: the two footprints and walk lines); W-L5-ROUNDTRIP 7/0; W-L43
(`witness_dxf_stair.js`) all PASS as on main; W-F7 stairs (`witness_dxf_stairs.js`) S2–S5 PASS as on main; scan set S1 PASS (S2/S3 SKIP, private);
browser W-E2E-DXF-EXPORT 14/0, W-E2E-SHEET 5/0, W-E2E-SHEET-REGEN 5/0. W-STD2D-SET (BIMCompiler, DXARC.db, bim-ootb's std2d.js against std2d.py):
the difference list equals main's at 1:100 and at 1:50 (`§STAIR_FLIGHT` JS = Python line for line; no layer difference for `A-FLOR-STRS-OVHD`).

### §10.16 SPEC G4 as built (2026-12-14, refines §10.13 G4 with what exists)
Measured: the roof plan's skylight rectangles (A-GLAZ, `§SKYLIGHT`) ALREADY cut the roof body: `Dxf2Shell.roofPlan` reads every closed glazing rectangle
of the roof sheet as a roof hole and the roof prism is built with those holes (§L2.3). What the set loses is the WINDOW: no opening record is made, so
the re-imported model has 22 of 24 windows. One implementation per responsibility: the roof hole stays the roof body's cut; G4 adds the opening record.
- **Marks (std2d_marks.js, ROOF sheet; marks are JS-only, no std2d.py change):** per `§SKYLIGHT guid=`, FROM the model: `@SCHEDULE=<type>,window,<w mm>,
  <h mm>,<sill mm>` (w = the window's longer plan side, h = its z extent, sill = its z0 above the roof sheet's `@LEVEL`; one entry per type, a type with
  two sizes is labelled `<type> [WxH S<sill>]` as planWindows does) and `@TAG=window,<label>` at the skylight's centre. A type name holding `, [ ]`
  or none: `§MARK_GAP`, not marked.
- **Reader (dxf2bim_import.js):** for each roof hole (`R.roofPlan.holes`), the `@TAG=window` inside it binds its `@SCHEDULE` entry → ONE `DXF_OPENING`
  op `{kind:'window', host_kind:'roof', handle, centre, width, depth, angle_deg, bbox, sill, height, height_source:'schedule'}` (the plan window's
  own params; centre/depth from the drawn rectangle, width = the schedule's w), appended to the TOP plan storey's ops AFTER the wall bridge and the
  fills (the wall bridge never sees it: its void is the roof hole), sill re-based to that storey's level. No tag: height = `window.height` default
  (YELLOW, `height_source:'default'`), sill = the roof underside (`R.roofZ.bottom`, stated method). Log `§DXF-ROOF-WINDOW handle= centre= w= sill= h= src=`.
  Not placed: the LOD400 window body (placeFills takes the wall voids only; on Node every window is `GAP:lod400_library_unreachable` anyway): named.
- **Witness:** the windows row (centre, width, sill, head) matches the two skylights; RED on main (22/24).

### §10.17 RESULT G4 skylights (2026-12-14) — W-ROUNDTRIP-CLOSED is GREEN on Duplex
Main (G1 merged) → branch: **RT Duplex windows FAIL 22/24 → PASS 24/24** (dev 0.000): `§DXF-ROOF-WINDOW handle=A1 centre=1.376,-10.665 w=1.2245
sill=3.357 (above the top plan storey, 3.100) h=0.1778 src=schedule` and `A2 centre=7.409,-7.135`, i.e. sill 6.457, head 6.635 = the original
`M_Skylight` boxes. Roof sheet marks: `@SCHEDULE=<type>,window,1224.5,177.8,457` + one `@TAG=window` per skylight (FROM_SOURCE_MODEL).
`§RESULT judged=18 fails=3 inconclusive=3` (the 3 = Clinic walls / doors / slabs, G8). Importer verdict unchanged (Duplex blocking 36 = the Node
`GAP:lod400_library_unreachable`, as main).

| Duplex class | original | re-imported | matched | max dev | OUT-OF-SET | YELLOW | verdict |
|---|---|---|---|---|---|---|---|
| walls | 57 (43 on the set) | 127 pieces | 43 | 0.000 | 14 | 7 | PASS |
| doors | 14 | 14 | 14 | 0.000 | 0 | 0 | PASS |
| windows | 24 | 24 | 24 | 0.000 | 0 | 0 | PASS |
| slabs | 20 (6 on the set) | 6 | 6 | 0.000 | 14 | 0 | PASS |
| roofs / grid lines / footings / levels | 1 / 7 / 7 / 3 | 1 / 7 / 7 / 3 | all | 0.000 | 0 | 0 | PASS |
| stairs | 2 | 2 | 2 | 0.000 | 0 | 0 | PASS |
Second lap PASS (735 unchanged, the moved wall's 2 entities 10.00 mm), lap-2 grid PASS. PDF lap INCONCLUSIVE (the PDF2BIM lane is paused, G9).
OUT-OF-SET stays as named in §10.11 (4 Roof parapets, 10 thin walls above their cut, 14 floor finishes; classes std2d never reads); the 7 YELLOW walls
are the T/FDN walls cut at the foundation plan's stated-method height (§10.12). Not placed: the skylights' LOD400 window bodies (named in §10.16).
Kept green: W-SHEET-GRADE 20/20, W-L5-ROUNDTRIP 7/0, W-L43 + W-F7 stairs as on main, W-E2E-DXF-EXPORT 14/0, W-E2E-SHEET 5/0, W-E2E-SHEET-REGEN 5/0;
no std2d.js / std2d.py change (W-STD2D-SET untouched).

### §10.18 STATUS G8 Clinic (2026-12-14) — NOT built; where it stands, measured, for the next builder
After G1 + G4 (`witness_roundtrip_closed.js` on CLINIC2.db): stairs **6/6 PASS** (G1), windows 58/58 PASS, grid 52/52, levels 3/3; roofs / footings
VACUOUS (INCONCLUSIVE). Still FAIL, each residual named from the log (no fix attempted in this pass):
- **doors 216/254** (54 differences): 22 First / Second Floor doors MISSING in the re-import — 3 are curtain-wall door parts (`host_source=ifc_part`,
  `§STOREY_BY_Z … (curtain-wall door part)`), 4 have no `§OPENING` (writer `GAP:opening_no_host` ×5), 15 are wall-hosted single / double doors the
  writer draws with an arc (`§DOOR_ARC … basis=ifc_convention`) and the reader does not re-import: cause NOT yet probed; 4 `TOF Footing` doors (no plan
  of that storey in the set); 11 base / head off (4 First, 7 Second Floor); 2 widths off; 3 re-imported doors with no position (CA3, CA7, C6D).
- **walls 953/1012** (59): 29 "gap ≈0.9 m in the run" — the run's hole where a MISSING door stands (door width 0.865–0.915 m: these follow the doors
  above); 13 "thickness not measurable" (the cut misses the original's mesh); 9 thickness off; 4 Roof - Main parapets top 10.601 vs 12.670; 2 MISSING;
  ends / starts off on a few Second Floor walls.
- **slabs 0/3**: the three are the stair half-landings (`IfcSlab`, storey Unknown, top 2.109 = 12 × 175.77 mm, the landing the 12-riser flights reach);
  the set draws no plan at 2.109, so no slab is re-imported there. Candidate rule (not decided): landings belong with the stair (the §STAIR_FLIGHT
  footprint of a landing slab), or OUT-OF-SET by a named writer rule.

### §10.19 SPEC + RESULT G8.1 — the Clinic doors that came back with no position (2026-12-14)
Probe (`§RT_DIFF … re-imported door <h> has no position`): 16 Clinic doors WERE re-imported, but without `opening_box` (dxf2bim.js: the box is set only
when exactly ONE wall line holds the closed leaf). Measured per door (temporary probe, not shipped):
- **12 doors: two candidate lines** — a door at a corner, a curtain-wall band beside the wall, a furring piece. In every case exactly one candidate's gap
  equals the door's width (e.g. `B83 gaps=y:1.83,y:21.43 width=1.83`, `B93 gaps=y:8.12,x:0.915 width=0.915`).
  Rule: the opening is the line whose gap the closed leaf spans (|gap − width| ≤ snap tol); one such → that box; else none, as before.
  Log `§DXF-DOOR-BOX door= candidates= gaps= width= fit=`.
- **6 doors: no single band holds both jambs: a LAYERED wall** (e.g. `BBD`: a 89 mm leaf + a 35 mm lining drawn as two pieces on one side, one 124 mm
  piece on the other). Rule (only when the equal-band rule found nothing): the jambs are the pieces whose band holds the hinge line, one ending at the
  closed leaf's start and one starting at its end, gap = width (snap tol); the box spans both jambs' layers (the whole wall) and the frame lines as the
  equal-band rule (`along`). The opening bridge (dxf2shell.js bridgeOpenings) takes such a `layered` box: its jambs = the thickest pieces inside the box's
  band ending at / starting from the gap; the void and its infill take the whole band. Log `§DXF-DOOR-BOX door= layered wall: …`.
Results, W-ROUNDTRIP-CLOSED main → branch: **Clinic doors 216/254 → 229/254** (doors with no position 16 → 0); **Clinic walls 953 → 963/1012**
(the "≈0.9 m gap in the run" walls 15 → 4); Duplex unchanged (every row PASS). Remaining door diffs (25) and walls (50) are named in §10.20.
Kept: W-SHEET-GRADE 20/20, W-L5-ROUNDTRIP 7/0; the door witnesses as on main (doors 11/0, door_dflt_row 4/0, insert_opening 5/0, opening_slide 11/0,
route_pattern_bridge 10/0); W-DOOR-ELEV (BASE = main, 5 residents) all PASS, importer blocking 359 → 347 on Clinic, 184 → 182 on one other resident, never
higher; W-BRIDGE-LONG B1 PASS on all, its B2 "every non-slab element byte-identical to BASE" now differs on Clinic (+12) and two other residents (+2 each):
these are the new door infills (headers over the doors that now bridge), the intended change.

### §10.20 SPEC + RESULT G8.2 — one drawn door repeated (the Clinic's coincident curtain-wall doors) (2026-12-14)
Probe: at 3 places the source holds TWO identical IfcDoor (same box to 1 mm: a curtain-wall door part, storey Unknown, and a First Floor door of the same
type, e.g. `0bpfx…v4q` + `3Ljua…rQS` at -37.85,34.28). The writer draws both (two identical arcs) and one `@TAG` (`§L1.25`: one label at one point).
The reader read two door ops, and the tag hit both: `GAP:label_ambiguous`, then no height (`GAP:no_elevation_height`), so both doors were dropped (6 MISSING).
Rule (dxf2types.js applyTags): when every hit is the same drawn door (same hinge, width and swing within the snap tolerance), the tag names each of them;
anything else stays ambiguous. Log `§DXF-TAG-COINCIDENT text= doors= handles=`.
Result: Clinic doors re-imported 244 → 250; the 6 are no longer MISSING, they are now measured differences (matched stays 229/254): centre off 0.040–0.045 m
(they stand in the curtain-wall band; the reader's box takes the bounding wall piece's band), base 0.000 vs 0.050 and head 2.401 vs 2.375 (the leaf
2.325 sits on a 50 mm sill; the schedule states w × h, no door sill, and the reader adds the sheet's head frame 0.076). Kept: as §10.19 (door suite as on
main, W-DOOR-ELEV PASS on 5 residents, Clinic blocking 347 → 341, height gaps 8 → 2), W-SHEET-GRADE 20/20, W-L5-ROUNDTRIP 7/0, Duplex all PASS.

### §10.21 STATUS G8 Clinic after G8.1 + G8.2 — where it stands (2026-12-14, for the next builder)
`§RESULT judged=18 fails=3` (Clinic walls / doors / slabs); Duplex all PASS. Clinic **doors 229/254**, **walls 963/1012**, **slabs 0/3**. Every residual, measured:
- **Doors (25):**
  - 13: the door BASE is above the floor (6 coincident curtain-wall doors with a 50 mm sill, §10.20; 4 First + 3 Second Floor
    `3qpE7f…` 250 mm, toilet-cubicle doors). The door schedule form (`@SCHEDULE=t,door,w,h`) has no sill, and a door is cut and checked from its level.
    Fix candidate (writer + reader + bridge + dxf2mesh): an optional 5th value = door sill, as the window form (§F8 D24). Not built.
  - 5: width 1.830 vs 1.982 (double doors: the reader's along = the leaves; the IFC box holds a wider frame; no frame line touches only that door).
  - 2: head 6.146 vs 6.070 (the head frame default).
  - 1 (`1qc5…`): a 1.73 m double door whose hinge lies inside a layered wall (centre 0.183 off).
  - 4: on storey `TOF Footing` (no plan in the set): not probed. The plan's cut-plane rule (§L1.5 P1) may still draw them; check before calling them OUT-OF-SET.
- **Walls (50):**
  - 15: "gap ≈0.9 m in the run", including the 4 left after G8.1: these are EMPTY openings (an IfcOpeningElement with no filling, e.g. `2j55…N2p`
    z 0..2.13 in `3Egy…bfms`). The plan draws the gap, the set states no head height, so no header is re-imported. Fix candidate: a positioned opening-head
    marking from the opening element (writer), and the bridge making the header. Not built.
  - 12: "thickness not measurable" (the witness's mesh cut misses the original).
  - 9: thickness off; ends / starts off on several Second Floor walls.
  - 4: Roof - Main parapets, top 10.601 vs 12.670.
  - 2: MISSING.
  - 1: a re-imported piece over the 1.73 m door above (500).
- **Slabs (3):** the stair half-landings (IfcSlab, storey Unknown, top 2.109 = 12 × 175.77). Decision NOT taken in this pass. The two honest routes:
  - (a) the writer draws each landing with its stair (on `A-FLOR-STRS-OVHD`, the slab whose top lies in a §STAIR_FLIGHT's z range and touches its
    footprint) with a positioned `@BODYZ=landing,z0,z1`, and the reader makes the IfcSlab;
  - (b) OUT-OF-SET by a stated method + a YELLOW `@DEFAULT` marking, as §10.12. No published drafting rule was checked for (b).

### §10.22 SPEC G8.3 — the stair half-landings (Clinic slabs 0/3), route (a) decided by the coordinator (2026-12-14)
Measured (CLINIC2.db): the three `IfcSlab` of storey `Unknown` are 50 mm plates, z 2.059..2.109, each touching two flights edge to edge (e.g. `0ZGcf…`
y 54.834..55.984 against `1Qj_…` y 51.182..54.834, z 2.059..4.520, and `33Cz…` z 0..2.059). No plan's §D70 slab window (storey elev −0.5 / +0.3 m) holds
a top of 2.109, so no plan draws them, and the importer makes no slab there. `@BODYZ` is one range per kind per sheet and its kinds are the body-layer
kinds (W-KINDS: dxf2prep BODY_KINDS = dxf2marks LAYER_TYPES.BODY, each with a builder); a landing is not a typed layer, so route (a) uses a positioned
mark of its own, as `@STAIR` is (§10.14).
- **§STAIR_LANDING (writer, std2d.js AND std2d.py, the same line):** on the plan that draws the flights (§STAIR_FLIGHT), every `IfcSlab` that no plan's
  slab window takes (its top outside [elev − SLAB_TOP_BELOW, elev + SLAB_TOP_ABOVE] of every storey), that is not part of a roof, whose top lies in a
  flight's z range (z0 < top ≤ z1 + 2 mm) and whose plan box touches that flight's box (gap ≤ 2 mm on both axes): drawn as its footprint (the union of its
  face projections, the outer ring, collinear vertices dropped, as the flight's) on `A-FLOR-STRS-OVHD` (closed), once per plan. Log
  `§STAIR_LANDING guid= storey= flight= box=(x0,y0)-(x1,y1) at=(x,y) z=z0..z1`; `at` = the box centre when it lies inside the ring, else `none`.
- **Mark (std2d_marks.js, FROM_SOURCE_MODEL):** one `@LANDING=<z0 m>,<z1 m>` per §STAIR_LANDING AT its `at` point; `at=none` → `§MARK_GAP`, not marked.
- **dxf2marks.js:** `@LANDING` is a positioned MULTI key: `desc.landings = [{z0, z1, x, y, by}]`; two values / z0 ≥ z1 → `MARK:malformed`; two marks at one
  point with different ranges → `MARK:conflict`.
- **Reader (dxf2bim_import.js, the §10.14 positioned stair path):** for each `@LANDING` on a plan, the smallest closed `A-FLOR-STRS-OVHD` ring that holds the
  mark strictly → ONE `IfcSlab` (prism of the ring, z0..z1 from the mark); none → `GAP:landing_outline`. A ring that holds a landing mark is never a flight's
  ring (an upper flight's mark stands on the edge it shares with its landing). Log `§DXF-LANDING storey= mark=(x,y) ring= z= area_m2=`.
- **Witness:** the existing slabs row (plan overlap + top within 12.5 mm). RED on main: Clinic slabs 0/3. Duplex has no landing (its flights reach
  Level 2's slab window): unchanged.
- **Measured while building:** Clinic has no `IfcRoof`, so R11's roof (the highest `IfcSlab`) IS the three landings (`§VIEW ROOF storey='ROOF' elev=2.0592`);
  the landing rule therefore does not exclude R11's fallback roof. The landing's top must lie strictly inside the flight's z range (z0 < top < z1 − 2 mm): a
  slab at a flight's top is the floor it reaches. The ROOF view at 2.059 is R11's reading, not changed here (roofs row VACUOUS: no IfcRoof); named for item 6.

### §10.23 RESULT G8.3 landings (2026-12-14)
W-ROUNDTRIP-CLOSED main `969dc8999` → branch: **RT Clinic slabs FAIL 0/3 → PASS 3/3** (dev 0.000; re-imported bodies 1 → 4). Writer:
`§STAIR_LANDING guid=0ZGcf… storey='First Floor' flight=1Qj_… box=(-38110.00,54834.44)-(-35790.00,55984.44) at=(-36950.00,55409.44) z=2.059..2.109` (and
`04RQ…`, `1Yhb…`); reader `§DXF-LANDING storey=Level 1 mark=(-36950,55409.44) ring=B68 z=2.059..2.109 area_m2=2.668` (×3). `§RESULT judged=18 fails=3 → 2`
(Clinic walls / doors). Clinic stairs 6/6 and every Duplex row unchanged (all PASS).
Kept: W-SHEET-GRADE 20/20, W-L5-ROUNDTRIP 7/0, W-L43 7/0, W-F7 stairs PASS on Clinic, W-KINDS PASS (no body kind added), W-HEADFRAME 5/0, browser
W-E2E-DXF-EXPORT 14/0, W-E2E-SHEET 5/0, W-E2E-SHEET-REGEN 5/0. W-STD2D-SET (BIMCompiler, std2d.py `stair_landings`): the difference list equals main's on
DXARC.db and CLINIC2.db at 1:100 and 1:50 (`§STAIR_LANDING` 3 = 3 lines JS = Python, no A-FLOR-STRS-OVHD layer difference).

### §10.24 SPEC G8.4 — empty openings (the Clinic walls "gap in the run" with no door or window in it) (2026-12-14)
Measured (CLINIC2.db, `rel_fills_host` rows with no filling): 99 `IfcOpeningElement` with no filling; those the plans' cut planes cross are drawn as
gaps (the wall mesh is cut there) and nothing in the set states their sill or head, so the reader leaves the gap open full height (e.g. `2j55…N2p`,
0.914 m, z 0..2.134 in `3Egy…bq6o` whose top is 4.468: 2.334 m of wall above it is lost). Some are door-height (sill 0), some window-like (z 1.0..2.0,
0.36..1.722), some full height of their wall.
- **§OPENING_EMPTY (writer, std2d.js AND std2d.py, the same line):** on a plan, every `IfcOpeningElement` that no filling's row names (`opening_of`) and
  that the plan's cut plane crosses (z0 < cut_z < z1). Log `§OPENING_EMPTY guid= storey= box=(x0,y0)-(x1,y1) width= z=z0..z1` (box mm, width = the
  longer plan side, m). Nothing is drawn: the gap is already the wall's cut.
- **Mark (std2d_marks.js, FROM_SOURCE_MODEL):** one `@VOID=<width m>,<z0 m>,<z1 m>` per §OPENING_EMPTY AT the box centre.
- **dxf2marks.js:** `@VOID` is a positioned MULTI key: `desc.voids = [{width, z0, z1, x, y, handle, by}]`; three numbers, width > 0, z0 < z1, else
  `MARK:malformed`; two at one point with different values → `MARK:conflict`.
- **Reader (dxf2bim_import.js, after the wall bases, before the first bridge):** per `@VOID`, the gap it stands in: on each axis, the wall pieces whose
  band holds the mark (± snap tol), the nearest ending before it (A) and starting after it (B), both of one band, and no piece holding the mark; of the
  two axes the shorter gap. Gap length ≠ the mark's width (± snap tol) → `GAP:void_gap_mismatch`; no gap → `GAP:void_no_gap`. Else ONE
  `DXF_OPENING {kind:'void', handle, bbox (the gap × the band), centre, width, sill = z0 − level, height = z1 − z0, height_source:'void_mark'}`.
  Log `§DXF-VOID storey= mark=(x,y) gap= sill= h= (A,B)`.
- **Bridge (dxf2shell.js bridgeOpenings):** a `void` op is bridged as a window is (its bbox, sill, height): the header above it and the wall below it
  are infill; it has no filling (placeFills, bindTypes and the witness's door / window rows take only `door` / `window`).
- **Witness:** the walls row. RED on main: the Clinic walls whose diff is a gap at an empty opening.
- **As built (branch `feat/rt-voids`, NOT merged):** the reader takes the gap per BAND (a wall crossing the gap is not a jamb) and the gap must lie within
  the opening's own extent (mark ± width/2); a gap under half the width = `GAP:void_gap_mismatch`. A `void` op needs no fill (the Node fills-stopped path
  and placeFills skip it). The writer marks only openings hosted by a WALL (`void_host`: Duplex's 8 empty openings are in furniture).

### §10.25 STATUS G8.4 (2026-12-14) — built on a branch, NOT merged: W-DOOR-ELEV D5 would go red
Measured on `feat/rt-voids` (bim-ootb) + `feat/std2d-voids` (BIMCompiler std2d.py, same `§OPENING_EMPTY` line): **Clinic walls 963 → 972/1012** (diffs
50 → 41; 38 voids bridged, `§DXF-VOID … gap= sill= h=`), Duplex all PASS, Duplex blocking 36 = 36. But **Clinic blocking 341 → 355** (W-DOOR-ELEV D5
"blocking does not rise" FAILS), named:
- 7 `GAP:void_no_gap`: the plan draws NO gap at the mark (a wall piece of the mark's band runs through it, e.g. `7FD` −31.486..−20.495 × 28.553..28.703
  at mark (−25990.5, 28628.2)): the opening is not cut out of the wall's plan contour. Next: the writer emits `§OPENING_EMPTY` only where its host's
  cut contour is open at the box centre (both writers), so a void the plan does not show is not marked.
- 6 `GAP:opening_outside_wall` on Roof - Main: the parapet voids z 10.317..12.117 stand above the RE-IMPORTED parapet top 10.601 (original 12.650):
  item 6's parapet-top defect, not the void rule. Fix item 6 first, then these bridge.
- Not touched by voids: the 4 cubicle partitions (gap 0.865, the 250 mm door sill = item 3), the 2 full-height layered openings (5.13 m, z 0..3.0 in a
  4.468 m wall), the parapets (item 6).
Merge only when D5 holds (blocking ≤ main) with every other row as §10.23.

### §10.26 SPEC + RESULT G8.5 — the 4 `TOF Footing` doors (item 5) (2026-12-14)
Probe (CLINIC2.db + the writer's log): the four are chain-link fence gates, `M_Curtain Wall Dbl Chain Link`, z −1.000..0.962: two are curtain-wall door
parts (`1I_Rp…aqf`, `…aqj`, storey Unknown, `§STOREY_BY_Z … -> 'TOF Footing' (curtain-wall door part)`) and two coincident `IfcDoor` on storey
`TOF Footing` (`2NHD…StT`, `3eIX…uxf`, the same boxes; the writer logs `GAP:opening_no_host` for them). The plans cut at 1.200 / 5.770 / 10.450
(`§PLAN_CUT`); the whole body lies below the lowest cut, so the plan's cut rule (std2d §L1.5 P1: an element is cut where minZ < cut_z < maxZ) does not
draw them, and `TOF Footing` has no plan (no wall the 1.2 m rule cuts, §STOREY). The drawing is right by its rule: nothing to fix on the sheet.
Rule (witness): a DOOR that matched nothing and that no plan's cut plane crosses is `OUT-OF-SET` with that reason (cut heights printed), not MISSING.
A door the cut crosses and that is missing stays a difference.
Result: **Clinic doors 229/254 (25 diffs) → 229/250 on the set (21 diffs, 4 OUT-OF-SET)**; Duplex doors 14/14 (no door outside the cuts).

### §10.27 MEASURED item 4 — double doors 1.830 vs 1.982 (2026-12-14, not built)
The model's own type names state the leaf: `1830 x 2134mm Exterior` (5 doors) and `1730 x 2134mm` (`1qc5…VC`); their IfcDoor boxes are 1.982 and 1.882 =
leaf + 2 × 0.076. So **the IFC box includes the frame** (76 mm a side = the STD config `casing` 0.076 = the sheet's `@HEADFRAME`). The reader's width
here is the leaves (no frame line touches only that door), the witness compares it with the box: leaf vs frame. Like for like (next builder): when the
reader's box has no frame span (`opening_box.along` absent), compare the leaf span with the original box minus 2 × the frame the set states
(`@HEADFRAME`), and say so in the row; the tolerance stays 6.25 mm. Not built in this pass (context).

### §10.28 STATUS after G8.3 + G8.5 (2026-12-14, for the next builder)
W-ROUNDTRIP-CLOSED `§RESULT judged=18 fails=2` (Clinic walls 963/1012, doors 229/250 on the set); Clinic slabs 3/3, stairs 6/6, windows 58/58, grid 52/52,
levels 3/3; Duplex every row PASS. Open, in the coordinator's order:
- **Item 2 voids**: §10.24-10.25, branches `feat/rt-voids` (bim-ootb) + `feat/std2d-voids` (BIMCompiler), walls 963 → 972, held back by W-DOOR-ELEV D5
  (Clinic blocking 341 → 355: 7 marks where the plan draws no gap, 6 parapet voids above the re-imported parapet top).
- **Item 3 door sill**: not started (13 doors: 6 curtain-wall 50 mm, 7 cubicle 250 mm; also the 4 cubicle partition walls' 0.865 m gap).
- **Item 4**: measured (§10.27), not built.
- **Item 6**: parapet top 10.601 vs 12.650 (also blocks 6 voids), 2 MISSING (`2d8H…NxT` 0.344 m, `3MOO…N7` 4.944 m, Second Floor), piece `500`
  (Level 1, z 2.210..4.468 over the 1.73 m door `1qc5…`): not probed.
- **Item 7 W-BRIDGE-LONG B2**: restated, §10.29.
### §10.29 SPEC + RESULT item 7 — W-BRIDGE-LONG B2 restated (2026-12-14)
B2 said "every non-slab element byte-identical to BASE": any change that ADDS elements on purpose (the §10.19 door headers: Clinic +12, two residents +2)
is red by design, and stays red against every older BASE. Restated: (a) no non-slab element of BASE is lost or changed (guid, class, vertices), and
(b) every element BASE does not have is printed `§B2_ADDED <db> guid= class= handle= named|NOT NAMED` and passes only when the change names it by guid
in `B2_ALLOW` (a JSON file the change ships with its PR); anything else still FAILS. Result vs BASE = origin/main `f7217fd73`: **B2[CLINIC2] PASS**
(1775 = 1775, lost_or_changed 0, added 0), **B2[DXARC] PASS** (143, 0, 0); B1 PASS on both. B3[DXARC] FAILS on main with main's own witness
(`long=0 listed=`, unchanged here, not this item). Not run: a falsifier with a real addition (the §10.24 branch's marks are unknown to main's reader,
so BASE refuses that set); the next change that adds elements is its first run.

### §10.30 SPEC item 6a — the Roof - Main parapet tops (10.601 vs 12.650 / 12.670) (2026-12-14)
Probe (CLINIC2.db, the reader's wall-height pass on `FLOOR_ROOF_MAIN`): the parapet pieces `A0`, `B6`, `B8`, `BA` (walls `0ayGa9…whM`, `2$JMvr…sd8v`, `2j55…G5t`)
carry the writer's own `@WALLTOP=handle:B6,12.65` (etc.), but `applyWallHeights` (dxf2elev.js) gave them `base 0, height 1.351, height_source=elevation,
elev_members=[A1]`: `A1` is the RIGHT (maxX) elevation's rectangle y 35.717..35.984 z 9.25..10.601, the END of the low wall `2cDwFt…` (x −20.42..−13.62, top
10.601) that stands nearest that face in the same band. The "exact span" path takes a rectangle whose span equals the wall's span on ANY face the wall does not
touch: seen end-on, every wall of the band has that span, and only the nearest one is drawn. The marking never applies (applyWallTops only takes walls the
elevation left with `GAP:no_elevation_height`).
- **Rule (reader, dxf2elev.js applyWallHeights):** a wall NOT on the face whose top the plan states per handle (`@WALLTOP=handle:`) takes an exact-span
  rectangle only when the face SEES it: the plan's wall pieces whose near side lies nearer that face (by more than tol), taken together, do not cover its span.
  Else the rectangle is not its own: logged `§DXF-WALL-BEHIND handle= part= face= span= rect=`, and the wall takes its own `@WALLTOP` IN that pass (the one
  `markedWall` of applyWallTops; a wall left pending there loses its openings' host for the door / window passes that follow). A wall ON the face is
  unchanged (nothing is nearer). A marking whose base lies BELOW the plan's level is not taken this way: it states a wall running up through the storey
  (measured: HHSM2's curtain band `2C5`, marked 0.094..10.6 on Level 2, took it and one opening at its end went `GAP:gap_height_conflict`, blocking 166 → 167). A wall with NO per-handle marking keeps the end rectangle: measured, applying the rule to every wall hid 64 pieces (most are the
  pieces of ONE run split at its openings, seen end-on: the same wall, the same top) and one Clinic run lost its height (`3LbNSB…BWM` gap 1.000 m, blocking
  341 → 342), so the rule is bounded to the walls the sheet states per handle. Reader only: no writer rule changes, W-STD2D-SET parity untouched.
- **Witness:** W-ROUNDTRIP-CLOSED walls row. RED on main: `RT_DIFF … (Roof - Main …): top 10.601 vs 12.670` (4 walls). Expected: those tops match; Duplex unchanged.

### §10.31 SPEC item 6b — the 2 MISSING Second Floor walls (2026-12-14)
Probe: `3MOO…N7` (partition, z 4.57..6.642) and `2d8H…NxT` (furring, z 4.57..6.675) ARE drawn (pieces `69F`, `28E` on `A-WALL-PRTN`); no elevation shows
them, and the writer logged `WALLTOP piece 69F: matches walls with different tops, no marking (gap stays)`: the piece also lies inside the box of `2j55…HL7`
(exterior panel, z 6.761..9.176, the band y 28.493..28.760 over both), a wall standing ABOVE the plan's cut (5.770) that the plan does not draw. The reader
then has no height (`GAP:no_elevation_height`), the wall is MISSING.
- **Rule (std2d_marks.js planWallTop, a marking rule; std2d.py writes no markings, as §10.22's marks):** a wall the plan's cut plane does not cross
  (`§PLAN_CUT … cut_z`, std2d §L1.5 P1: drawn when z0 < cut_z < z1) owns no drawn piece (nor "covers" one for the other-storey rule), UNLESS it stands ON a
  wall the cut crosses that holds the same piece (its z0 = that wall's top within ELEV_TOL: one wall split in height, the drawn piece is the stack). Measured:
  without the stack clause JKR2's `2Iu5…tT` (84.5..85.8, cut) got its own top 85.8 while its window (85.5..87.0) stands in `1qfd…pe` (85.8..87.8, stacked
  on it, not drawn): 7 openings outside the wall, blocking 182 → 184. The marks it adds are logged as before (`WALLTOP=handle:…`).
- **Witness:** W-ROUNDTRIP-CLOSED walls row (RED on main: the 2 MISSING).

### §10.32 MEASURED item 6c — piece `500` and the 1.73 m door `1qc5…VC` (one cause, not fixed: a measured reason) (2026-12-14)
The door's host `3LbNSB…DUC` is the wall OVER the door only (z 2.134..4.468, x −38.720..−38.596); the First Floor cut (1.200) does not cross it, so the plan
does not draw it (writer `§GAP GAP:opening_host_not_cut guid=1qc5… host=3LbNSB…DUC z=(2.134,4.468) cut_z=1.200`). What the plan draws around the door: the
furring `…Bw`/`…OJ` (x −38.720..−38.666) and two returns `…39q`/`…Ow` (x −38.666..−38.284, 54 mm deep) whose ends are exactly the 1.73 m gap; the hinge
(x −38.658, the door's own centre line) lies 8 mm outside the furring band, so the §10.19 layered rule takes the returns' band −38.666..−38.284: the door's
centre is 0.183 m off and the bridge's header over it is piece `500` (z 2.210..4.468), which overlaps no original wall. Both close only when the set states
the wall the cut does not cross (an overhead header line), which the plan's cut rule does not draw: no fix in this pass; the reason stands in the row.

### §10.33a RESULT item 6 (§10.30 + §10.31; §10.32 measured, not fixed) (2026-12-14)
W-ROUNDTRIP-CLOSED main `8a16a130e` → branch: **Clinic walls 963 → 967/1012** (gone: the 4 `top 10.601 vs 12.6xx` parapet tops, the 2 MISSING Second Floor
walls; reader `§DXF-WALL-BEHIND handle=B6 … face=maxX … rect=A1@9.25..10.60083` ×9 on Clinic, 1 on First Floor, 0 on Duplex); Clinic blocking 341 → 339;
Clinic doors 229/250 unchanged; Duplex every row PASS; `§RESULT judged=18 fails=2`. The two 18.536 m parapets still read "starts 5.180 m late, gap 6.905 m
in the run": their empty openings (item 2, §10.24). Kept: W-DOOR-ELEV D5 PASS on all 6 residents (CLINIC2 341 → 339, DXARC 36, HHSM2 166, JKR2 / JKR3 182,
SCASTLE 468 = BASE), D7 PASS; W-SHEET-GRADE 20/20; W-L5-ROUNDTRIP 7/0; W-L43 7/0; W-KINDS 5/0; W-HEADFRAME 5/0; doors 11/0, door_dflt_row 4/0, door_cut,
door_swings 5/0, door_tag 3/0 ×2; browser W-E2E-DXF-EXPORT 14/0, W-E2E-SHEET 5/0, W-E2E-SHEET-REGEN 5/0. W-BRIDGE-LONG: B1 PASS; **B2 restated once more**:
an element BASE has that the change alters ON PURPOSE is printed `§B2_CHANGED <db> guid= class= handle= z a..b -> c..d named|NOT NAMED` and passes only when
named in `B2_ALLOW` (a LOST element always fails); this change names its 9 (the 8 parapet pieces 9.25..10.601 → their own tops, and `8AE` 0..5.027 → 0..3.950,
its own `@WALLTOP`) in `modeller/tests/b2_allow/rt_parapet.json`: B2[CLINIC2] PASS (changed 9, unnamed 0), B2[DXARC] PASS. B3[DXARC] FAILS as on main
(§10.29). W-STD2D-SET: no writer change (std2d.js / std2d.py untouched).

### §10.34 SPEC item 2 — empty openings, marked only where the plan draws the gap (refines §10.24-10.25) (2026-12-14)
Measured on `feat/rt-voids` rebased on item 6 (§10.30): Clinic walls 967 → 976, blocking 339 → 349: 7 `GAP:void_no_gap` (a curtain band `A-WALL-CURT` or a
wall drawn through the mark, e.g. `7FD` at (−25990.5, 28628.2); two 13.866 m openings that run past their host's end, `2j55…G5c` / `…Nqh`, where the plan draws
no wall at all), 2 more whose jambs are two walls of different heights (the parapet openings that start at their host's very end, x0 = −38.826 both), and one
reader slip (two jamb pieces 0.5 mm apart in band were taken as two bands).
- **Writer rule (std2d.js AND std2d.py, the same lines):** an empty opening the cut crosses is marked (`§OPENING_EMPTY`) only when (a) its box centre lies in
  no wall or curtain-band contour the plan draws (`§OPENING_EMPTY_CLOSED guid= storey= at= wall=` otherwise), and (b) its host extends beyond it by more than
  2 mm at both ends along its long plan axis, i.e. the gap has a host jamb on each side (`§OPENING_EMPTY_END guid= storey= host=` otherwise). Not marked =
  the plan's gap stays as on main.
- **Reader (dxf2bim_import.js):** the void's jamb pieces form one band when their cross ranges agree within the snap tolerance (as gapOpenings groups them).
- **Bridge (dxf2shell.js):** a `void` reaching outside its jambs' wall range is clamped to it (`§DXF-VOID-CLAMP handle= z= wall= -> `): an empty opening is
  the absence of wall, and outside the re-imported wall there is none to cut (JKR2: a void from 81.092 in a run re-imported from 81.200 → blocking +1).
- **Witness:** W-ROUNDTRIP-CLOSED walls row; W-DOOR-ELEV D5 (blocking ≤ main on every resident); W-STD2D-SET (the `§OPENING_EMPTY*` family JS = Python).

### §10.34a RESULT item 2 (2026-12-14)
W-ROUNDTRIP-CLOSED, main + item 6 → branch: **Clinic walls 967 → 975/1012** (gone: 8 "gap in the run" walls whose empty opening now bridges; 37 `§OPENING_EMPTY`
marked, 8 `§OPENING_EMPTY_CLOSED`, 5 `§OPENING_EMPTY_END`; no `GAP:void_*` left); Clinic blocking 339 = 339; Duplex every row PASS (its empty openings are in
furniture: none marked). Left from the voids: the two 18.536 m parapets "start 5.180 m late" — their first opening starts at the host's very end
(`§OPENING_EMPTY_END … 3eM8…6gC host=2j55…G5t`), its left jamb is another wall (`0ayG…wjk`, 9.37..12.278 vs the host 9.25..12.65), so no void is marked and
the gap stays open as on main. Kept: W-DOOR-ELEV D5 PASS on all 6 residents (CLINIC2 341 → 339, every other = BASE), D7 PASS; W-SHEET-GRADE 20/20; W-L5-ROUNDTRIP
7/0; W-L43 7/0; W-KINDS 5/0; W-HEADFRAME 5/0; door witnesses as item 6. W-BRIDGE-LONG: B1 PASS; B2[CLINIC2] **INCONCLUSIVE** (new, honest): main's reader
refuses a set carrying `@VOID` (`MARK:unknown_key`), so there is nothing to compare against (BASE's own set is no help: every guid hashes the set's text); the
witness used to crash there. B2[DXARC] PASS. W-STD2D-SET (BIMCompiler std2d.py, the same `§OPENING_EMPTY` / `_CLOSED` / `_END` lines): the `§OPENING_EMPTY*`
family is identical JS = Python (50 lines, CLINIC2 1:100), and the difference list equals main's on CLINIC2 and DXARC at 1:100 and 1:50.

### §10.35 MEASURED items 3 + 4 — door sill AND the door's own frame (2026-12-14, NOT built: context; the next builder starts here)
Measured on CLINIC2.db (`door_operation.overall_height` vs the IfcDoor box, sill = box z0 − storey placement): 235 doors have frame = box height − OverallHeight
= **0.076** and sill 0; the **toilet-partition doors** (`M_Toilet Partition:0865 x 1500mm`, 6 at sill 0.250, 2 at 0) and the **curtain-wall glass doors**
(`M_Curtain Wall Sgl/Dbl Glass`, sill 0.050) have frame **0.000** (−0.002); one `M_Single-Flush 0915 x 2134mm Rated` has sill 0.250 and frame 0.076. So a sill
alone does NOT close item 3: with sill 0.250 the cubicle head becomes 0.250 + 1.500 + 0.076 = 1.826 vs 1.750 (the reader adds the sheet head frame, §L2.7 (2)).
- **Item 3 spec (to build):** the door schedule entry takes the window form's 5th value and a 6th: `@SCHEDULE=<label>,door,<w>,<h>[,<sill>[,<frame>]]` (mm),
  written (std2d_marks.js planDoors) when the door's sill (z0 − level) ≠ 0 or its own frame (box height − OverallHeight) differs from the set's head frame
  (`@HEADFRAME`, else `CASING` 0.076) by more than 2 mm; both enter the size key so doors that differ get their own label (as planWindows' `S<sill>`).
  dxf2marks.js: a door entry with 5 or 6 values (`sill`, `frame`). dxf2elev.js applyDoorHeights (schedule path): `head_frame` = the entry's frame when stated,
  `sill` = the entry's sill; dxf2shell.js bridgeOpenings: a door's z0 = level + sill (the wall below it is infill, as a window's); dxf2mesh.js: the door body
  on its sill; W-ROUNDTRIP-CLOSED: a door's z0 = level + sill. Marks only (std2d.py writes no markings: W-STD2D-SET untouched). Expected: the 13 sill doors and
  the 4 cubicle partitions' 0.865 m gap.
- **Item 4 depends on it.** Built on a scratch branch and measured: comparing the leaf span with box − 2 × `head_frame` whenever no frame line widened the box
  (`opening_box.along` = `s`) closes the 5 double doors (`§RT_LEAF … leaf 1.830 vs box 1.982 - 2 x 0.076 = 1.830`) but turns 15 frameless doors red (the
  partitions and curtain-wall doors: `leaf 0.865 vs box 0.865 - 2 x 0.076 = 0.713`), because the reader's `head_frame` is the SHEET's 0.076 for every door.
  Once item 3 states each door's own frame (0 for those), the same comparison is like for like: build item 4 after item 3, on `head_frame`.

### §10.36 SPEC item 3 — the door's sill AND its own frame on the schedule entry (builds §10.35) (2026-12-14)
RED on main `2d30df7ac` (W-ROUNDTRIP-CLOSED, Clinic doors 229/250, 21 diffs): 6 curtain-wall glass doors `base 0.000 vs 0.050, head 2.401 vs 2.375` (+ `centre off
0.040..0.045`), 6 cubicle doors `base 0.000 vs 0.250, head 1.576 vs 1.750` (and 4.570 / 6.146 on Second Floor), 2 cubicle doors at sill 0 `head 6.146 vs 6.070`,
the Rated door `1eHJ…BAY` `base 0.000 vs 0.250, head 2.210 vs 2.460`; walls: the 4 cubicle partitions `gap 0.865 m in the run`. The probe (`§PROBE` on the reader's
op) shows each takes `height_source=schedule, head_frame=0.076`, z0 = the level: the entry has no way to say the sill or that the door has no frame.
- **Writer (std2d_marks.js planDoors, marks only):** per door, sill = box z0 − the storey's elevation, frame = box height − OverallHeight (mm, 0.1). When |sill| > 2 mm
  or |frame − CASING| > 2 mm (CASING = `dxf2shell_config.js` 0.076, the head frame the reader adds when the set states no `@HEADFRAME`; the writer writes none), the
  door's size key gains ` S<sill> F<frame>` and its entry is `@SCHEDULE=<label>,door,<w>,<h>,<sill>,<frame>`; every other door keeps the 4-value entry and its old
  key (so a type whose doors all sit on the floor with the standard frame keeps its plain label). Labels as before: a type with one key keeps its name, else
  `<type> [<key>]`. std2d.py writes no markings: W-STD2D-SET untouched.
- **dxf2marks.js:** a DOOR entry takes 4, 5 or 6 values: `w,h[,sill[,frame]]`, each a finite number (a window keeps 4 or 5; 6 values on a window = `MARK:malformed`).
  Parsed `sill`, `frame`. dxf2types.js scheduleFromDesc carries `frame` (m) beside `sill`.
- **Reader (dxf2elev.js applyDoorHeights, the schedule path only):** head frame = the entry's `frame` when stated, else the set's (`@HEADFRAME`, else CASING);
  sill = the entry's `sill` when stated (op param `sill`, m above the level); height = leaf + head frame, as before (measured from the sill). The elevation path is
  unchanged (it pairs only a door drawn from the level).
- **Bridge / body / cut (dxf2shell.js bridgeOpenings + placeFills, dxf2mesh.js):** a door's z0 = level + (its `sill`, 0 when absent): the wall under it is infill,
  as a window's; its body stands on the sill.
- **Witness:** W-ROUNDTRIP-CLOSED doors row: the door's z0 = level + sill. W-HEADFRAME gains H6..H9 (the 5- and 6-value forms through the real import, the entry's
  frame beats the sheet's `@HEADFRAME`, malformed forms, and the wall under a sill door is infill). Expected: the 13 sill doors and the 2 sill-0 cubicle heads close,
  and the 4 cubicle partitions' 0.865 m gap; the curtain-wall doors' `centre off` is NOT a sill/frame fact (the reader takes the curtain band's centre, the door
  box sits 45 mm off it): measured, its own reason in the result. Duplex: every door sits on its floor with the standard frame (no entry changes): all PASS.
- **Measured on the build (partitions):** with the sill read, the 4 cubicle partitions (`3qpE…tU4` etc., z 0.25..1.75) still read `gap 0.865 m in the run`: their
  door (`3qpE…tWA`, z 0.25..1.75) fills the partition's WHOLE height, so the bridge leaves no infill (nothing above, nothing below) and the original wall has no
  solid there either (its own full-height hole). The walls row compared "pieces cover the run" with no regard to whether the ORIGINAL is solid there. **Witness rule
  (W-ROUNDTRIP-CLOSED walls row):** a gap in the re-imported run is a difference only where the original wall's own mesh is solid in it: at the gap's 25 / 50 / 75 %
  stations and at 5 heights (5 / 25 / 50 / 75 / 95 % of the wall's z), `solidWidth` (the mesh cut) finds no solid at all → the gap is the original's own
  (`§RT_OWN_GAP <wall> gap=a..b`), not counted. A gap where the original is solid at any sample stays a difference. Tolerances unchanged.
- **Measured on the build (below the floor):** JKR2 has 4 doors whose box starts 50 mm BELOW Level 2 (84.45 vs 84.5, frame 0) and a Bilco floor hatch 297 mm
  below its floor: stating that sill put each door under its host wall's base (`GAP:opening_outside_wall wall=[84.5,87.65] z=[84.45,86.6]`, D5 blocking 182 → 186).
  **Writer rule:** a door whose box starts more than 2 mm below its floor states NO sill / frame (its 4-value entry as on main, logged `§MARK_GAP SCHEDULE door
  <guid>: its box starts <d> mm below its floor`): the plan's storey holds no wall under its floor to cut. Also: the sill / frame text never reads `-0.0` (two
  keys for one size split a type's label and untagged JKR2 doors).
- **Keep:** W-DOOR-ELEV D5 (blocking ≤ BASE on every resident), W-BRIDGE-LONG B2 (any changed element named in `B2_ALLOW`).

### §10.36a RESULT item 3 (2026-12-14)
W-ROUNDTRIP-CLOSED main `2d30df7ac` → branch: **Clinic doors 229 → 238/250**, **Clinic walls 975 → 979/1012**; Duplex every row PASS; `§RESULT judged=18 fails=2`.
Writer: 7 new entries on Clinic (`0865 x 1500mm [865.0x1500.0 S250.0 F0.0],door,865,1500,250,0`, `… [865.0x1500.0 S0.0 F0.0],…,0,0`, `0915 x 2134mm Rated [915.0x2134.0
S250.0 F76.0],…,250,76`, the curtain-wall `Sgl Glass` ×2 sizes and `Dbl Glass,door,1800,2326.9,50,-1.9`); Duplex none. Gone: the 13 sill doors' base / head and
the 2 sill-0 cubicle heads; the 4 cubicle partitions (`§RT_OWN_GAP Clinic 3qpE…tU4 gap=47.244..48.109` ×6 gaps on 4 walls: the original is not solid there either).
Left in the doors row (12): the 5 double doors `width 1.830 vs 1.982` (item 4), `1qc5…VC` (item 4 + §10.32), and **6 curtain-wall doors `centre off 0.040 / 0.045 m`
— measured reason:** the reader takes a door's cross position from its host band (`opening_box.band` −37.88..−37.73 on `0bpfx…v4q`, centre −37.805), the IfcDoor's
box is −37.907..−37.793 (centre −37.850): the glass door stands 45 mm off its curtain band's centre, 27 mm proud of its face; the plan draws the curtain band and
the swing (hinge at the door's own centre line, x −37.850, std2d doorHingeIfc), and nothing that states a door's depth inside its band, so the reader has no fact
to place it off the band's centre (a hinge-based rule is not general: the placement path, doorHinge, puts the hinge on a face, e.g. `1eHJ…BAY` hinge −25.776 =
the band's face, its box centred on the band).
Kept: W-DOOR-ELEV D5 PASS on all 6 residents (BASE = main: CLINIC2 blocking 339 → 333, DXARC 36 = 36, HHSM2 166 → 152, JKR2 / JKR3 182 = 182, SCASTLE 468 → 460;
the drops are doors that now bridge, then meet `GAP:lod400_library_unreachable` offline), D7 PASS ×6; W-SHEET-GRADE 20/0; W-L5-ROUNDTRIP 7/0; W-KINDS PASS;
W-HEADFRAME 12/0 (H1b, H6–H9 new: RED on main, a 5/6-value door entry is `MARK:malformed` there); doors, door_dflt_row 4/0, door_cut, door_swings, door_tag ×2,
stairs ×2, W-F7 stair: PASS; browser W-E2E-DXF-EXPORT 14/0, W-E2E-SHEET 5/0, W-E2E-SHEET-REGEN 5/0. W-BRIDGE-LONG: B1 PASS ×2, B2[DXARC] PASS, B2[CLINIC2]
INCONCLUSIVE (main's reader refuses a 6-value door entry: nothing to compare against, as §10.34a), B3[DXARC] FAILS as on main (§10.29). W-STD2D-SET untouched
(marks only). Modeller sw v437.

### §10.37 SPEC + RESULT item 4 — a door's width compared like with like (builds §10.27, §10.35) (2026-12-14)
RED on main `05d21d8b6`: Clinic doors 238/250, 5 double doors `width 1.830 vs 1.982` and `1qc5…VC` `width 1.730 vs 1.882`: the reader's box for these is the LEAF
span (`opening_box.along` = `s`, no frame line on the plan widened it), the IfcDoor's box holds the frame (the type names state the leaf: `1830 x 2134mm Exterior`;
1.982 = 1.830 + 2 × 0.076).
- **Witness rule (W-ROUNDTRIP-CLOSED doors row, nothing else changes):** when the matched op's box has no frame span (`along` absent or equal to `s`) and the op
  states its `head_frame` (item 3: the door's own frame, else the set's), the width compared is the leaf span vs the original box − 2 × that head frame, printed
  `§RT_LEAF <name> <guid> leaf <w> vs box <W> - 2 x <hf> = <W'>`; else the drawn box (frame included) vs the box, as before. One line per resident states how
  many of each: `§RT_WIDTH <name> doors: <n> compared as the LEAF span …, <m> as the drawn box …`. Tolerance unchanged (6.25 mm). Matching (nearest centre)
  still uses the box width.
- **Result:** main → branch **Clinic doors 238 → 243/250** (`§RT_LEAF … leaf 1.830 vs box 1.982 - 2 x 0.076 = 1.830` ×5, `1qc5…` 1.730 = 1.882 − 0.152;
  `§RT_WIDTH Clinic doors: 20 … LEAF …, 230 … drawn box`); Duplex `0 … LEAF, 14 … drawn box`, every row PASS. The 2 `M_Curtain Wall Dbl Glass` doors compare
  1.800 vs 1.800 − 2 × (−0.002) = 1.804 (their own frame −2 mm: box height 2.3249 vs OverallHeight 2.3269), inside the 6.25 mm tolerance.
  Left in the doors row (7), each with its measured reason: 6 curtain-wall glass doors `centre off 0.040 / 0.045 m` (§10.36a: no fact on the set places a door
  off its band's centre) and `1qc5…VC` `centre off 0.183 m` (§10.32: its host is the wall over the door only, not cut by the plan).

### §10.38 SPEC + RESULT — the walls row: "thickness not measurable" measured, and every wall difference with the writer's own reason (2026-12-14)
RED on main `485c4487c`: Clinic walls 979/1012, 15 of 34 differences read `thickness not measurable (the cut misses its mesh)`. Probe (the witness's `solidWidth` on
`0tIh…4Ci`, a 0.969 m wall z 0..4.468, mesh vertex levels 0 / 2.134 / 4.468): at the plan's cut (1.2) every station (25 / 50 / 75 %) lies in its door opening, so
the original has no solid there to measure; at 2.234 / 4.021 it is solid, 0.124 wide.
- **Witness rule (thickness):** at a station where the cut meets no solid of the original, the thickness is measured at the middle of the LONGEST band between two
  consecutive vertex levels of the original's mesh where it is solid (never near an opening's edge: a first try at 50 % of the height landed 4 mm under a Duplex
  window head inside the 12.5 mm height tolerance and read 4 false `thickness off`), both models at that same station and height; logged `§RT_THICK_AT <name>
  <guid> cut z … meets no solid … measured at <station>@<z>`. A wall with no solid at any band stays "not measurable".
- **Witness rule (reasons, nothing re-derived):** every wall difference is matched with the plan writer's own § lines (the 1:50 plans' log): `§GRID_DRAWN_WALL
  drawn= ≠ bbox=` (the plan draws less than the wall, D25), `§OPENING_EMPTY_END host=` / `§OPENING_EMPTY_CLOSED` (an empty opening it hosts is not marked,
  §10.34), `§PLAN_CUT … other-storey walls` (drawn on another storey's plan). Printed `§RT_REASON <name> <guid>: <difference> <- <reasons>`, and one count line
  `§RT_REASONED <name> walls: <k> of <n> differences carry a writer-log reason; not by the writer's log: <guids>`. The verdict is unchanged: a reasoned
  difference is still a difference.
- **Result:** main → branch **Clinic walls 979 → 989/1012** (10 walls whose thickness is now measured and matches; 149 `§RT_THICK_AT` lines over both residents),
  Duplex walls 43/43 PASS (every row PASS), doors 243/250 unchanged. `§RT_REASONED Clinic walls: 14 of 23 differences carry a writer-log reason`. The 6 walls
  that now read `thickness off <their full thickness>` beside a gap / late start / early end are the same missing run measured at one more station (no new
  defect). **Not reasoned by the writer's log (9):** `0ayGa9…xNk` (Roof - Main parapet, gap 7.916 m: only `§COLLINEAR_DROP` lines name it), `3LbNSB…BEp` (gap
  1.000 m; of its 3 openings 2 are filled and the empty one, `3eM8…sfL` 0.298 m, is marked `§OPENING_EMPTY`: cause not probed), and 7 walls `thickness off` 0.019..0.700 m (`3Egy…gtU`, `…qUb`,
  `…qVN` 0.751 × 0.751 box, `…t0o` 0.603 × 0.603 box, `3LbNSB…FXR`, `…FjP`, `…Fks`: square or L boxes whose solid across the axis at a station includes a return
  leg; not probed).

### §10.39 STATUS after items 3 + 4 + §10.38 (2026-12-14, for the next builder)
W-ROUNDTRIP-CLOSED on main `ed2dc30b9`: `§RESULT judged=18 fails=2` — Clinic walls **989/1012** (23 differences), Clinic doors **243/250** (7); every other Clinic
row and every Duplex row PASS. Modeller sw v437 live. Residuals, each with its measured reason:
- **Doors (7):** 6 curtain-wall glass doors `centre off 0.040 / 0.045 m` (§10.36a: the set states no door depth inside its curtain band); `1qc5…VC` `centre off
  0.183 m` (§10.32: its host is the wall over the door only, not cut by the plan).
- **Walls, writer-log reason (14, `§RT_REASON`):** the plan draws less than the wall (`§GRID_DRAWN_WALL drawn ≠ bbox`, D25) and/or an empty opening it hosts is not
  marked (`§OPENING_EMPTY_END`: no host jamb on one side, the two 18.536 m parapets' "starts 5.180 m late" among them; `§OPENING_EMPTY_CLOSED`: the plan draws
  another wall through it) and/or it is drawn on another storey's plan. Next for these: a void whose one jamb is ANOTHER wall of a different height (the bridge
  answers `GAP:gap_height_conflict` today) — a bridge rule, watch W-DOOR-ELEV D5.
- **Walls, thickness (7), probed (`solidWidth` per station vs the re-imported pieces):** the original is not a rectangle in plan at the cut, the re-imported piece is
  its box: `3Egy…qVN` solid 0.175 inside a 0.751 box (piece 17.563..18.314 = the whole box), `3LbNSB…FjP` 0.124 inside 0.339 (piece = the box), `3Egy…gtU` 0.124
  at 25 / 50 % but 0.066 at 75 % (the outline narrows), `3LbNSB…FXR` 0.054 / 0.054 / 0.035 (same); `…t0o`, `…Fks`, `…qUb` the same family (not printed one by
  one). Next: the plan writer's outline of a non-rectangular wall vs the reader's rect piece (a reader rule, the `polygon_footprint` path).
- **Walls, not probed (2):** `0ayGa9…xNk` (Roof - Main parapet, gap 7.916 m; only `§COLLINEAR_DROP` names it) and `3LbNSB…BEp` (gap 1.000 m; its empty opening
  `3eM8…sfL` is marked). Piece `500` (no original wall): §10.32.

## §11 Sheet polish (2026-12-14, carry list of BIMCompiler MODELLER_MASTER "▶ STATE 2026-12-14": items 11.1-11.6, one PR each)

### §11.1 SPEC — dimension values that overlap (the Duplex plans' left side, every scale)
**Measured on main `18e488a78`** (std2d set of Duplex_ARC.ifc through the browser extractor; each dimension value's printed box = PDFKit's
`widthOfString` in Liberation Sans at the sheet PDF's size (height / cap 0.688) x its cap height, turned by its rotation): every plan and the roof
plan have 2 overlapping value pairs at 1:50, 1:100 and 1:200 (`2143` over `17800`: the W and E strings), the foundation plan 4; at 1:200
FLOOR_LEVEL_1 4 and FLOOR_LEVEL_2 10 (narrow values too). Elevations and section: 0.
**Cause (read, std2d_dxf.js `dimension`):** the JS writer puts every value horizontal and centred ON its dimension line. A vertical string's value is
then a 10 mm wide horizontal word on a line 8 mm from the next tier's line. The oracle does not: `std2d.py` `_new_doc` dimstyle STD100 states
`dimtad = 1` (value above the line), `dimgap = 0.6`, `dimtih = 0` / `dimtoh = 0` (value aligned with the line); ezdxf renders a value centred at
the line midpoint + (0.6 + 2.5 / 2) mm x scale along the text's up vector (-sin a, cos a), rotated by the dimension angle (measured with ezdxf
1.4.3: a W-side 17600 at x = -2600 -> MTEXT centre (-2785, 8800), rotation 90). So this is a JS-vs-oracle placement defect, not a missing rule.
**Second cause (at 1:200, both writers):** R7 moves a narrow value (`meas < (chars x 0.9 x 2.5 + 1) mm x scale`) outward by `DIM_NARROW` 4.5 mm,
centred on its own segment. Two neighbouring narrow segments then print over each other, and on the S / E sides (where "above" points at the
building) a moved T3 value meets the T2 value above its line.
**Rule (both writers, W-STD2D-SET parity):**
1. JS: the value is written as the oracle writes it: centre = line midpoint + (DIM_GAP 0.6 + TXT_DIM / 2) x scale along (-sin a, cos a), TEXT
   rotation = the dimension angle (group 50), DIMSTYLE carries DIMTAD 1 / DIMGAP 0.6 / DIMTIH 0 / DIMTOH 0. The oracle already does it.
2. Both: **a narrow value slides along its dimension line, out of the way (a STATED METHOD of this writer — no cited standard fixes where a
   value that does not fit goes; ISO 128 / 5455 / 5457 / 7200 are silent on dimension values):** per view, every value's box is estimated the
   way R7 already estimates a value (width = chars x 0.9 x TXT_DIM, height = TXT_DIM, paper mm x scale). The values that fit are fixed (above
   their line). Narrow values, in string order, start at the R7 spot; if the box meets a box already placed (with DIM_GAP clearance), the value
   moves along its line to the nearest free spot (candidates: just before / just after each box it meets; least shift wins, a tie goes to +).
   Log, the same line in std2d.js and std2d.py: `§DIM_TEXT_SLID <tag> value=<v> along=<shift paper mm>` (falsifier: the witness below).
**Witness (W-SHEET-GRADE arm `O1 DIM-TEXT`, issue: a printed dimension value overlaps another one):** every value of every std2d view of the
Duplex set at 1:50, 1:100 and 1:200, boxes from the font the PDF prints (PDFKit widthOfString, not the writer's estimate): overlapping pairs = 0
per scale; and on the composed witness sheet (every A-ANNO-DIMS text of the sheet list) = 0. INCONCLUSIVE when no value is read. Main: RED (the
counts above). Regressions: W-SHEET-GRADE (D1 reads each value back within 4 mm of its text point), W-STD2D-SET difference list = §0 at
1:100 and 1:50 (the new `§DIM_TEXT_SLID` family must agree), W-L5-ROUNDTRIP, W-ROUNDTRIP-CLOSED, W-E2E-DXF-EXPORT, W-E2E-SHEET.

### §11.1a RESULT (2026-12-14)
- Built: `std2d_dxf.js` writes a value as the oracle's STD100 does (centre = line midpoint + 1.85 mm paper x scale along the text's up vector, TEXT
  rotation = the dimension angle; DIMSTYLE DIMGAP 0.6 / DIMTAD 1 / DIMTIH 0 / DIMTOH 0). Checked with ezdxf: a W-side 17600 at x = -2600 -> block TEXT
  (-2785, 8800) rot 90, the same point ezdxf renders for std2d.py. `dimRun` (std2d.js) = `_dim_run` (std2d.py, BIMCompiler PR): every plan side, the
  roof plan and the elevation / section height chains place their values before writing; narrow values slide (`§DIM_TEXT_SLID`).
- W-SHEET-GRADE **main 20/21 (O1 FAIL: 1:50 = 10, 1:100 = 10, 1:200 = 20, sheet = 4 overlapping value pairs) → branch 21/21 (O1 0 / 0 / 0 / 0, 387
  values)**. The Python oracle's own output, the same font boxes: DXARC 1:200 15 → 0, 1:100 0 → 0.
- W-STD2D-SET (DXARC.db, bim-ootb std2d.js vs std2d.py): the difference list = main's at 1:100, 1:50 and 1:200 (§WALL, §GRID_DRAWN, §STAIR_STEPS,
  §SLAB_PIECE_LEVEL, §SLAB_EDGE, §SLAB_LEVELS, §SECTION_CUT_CHOICE; W-ENT the same lines); the new `§DIM_TEXT_SLID` family is equal JS = Python (5 lines at
  1:100, 23 at 1:200; JS alone against master's Python showed `py=0 js=5` / `py=0 js=23`).
- Kept: W-L5-ROUNDTRIP all PASS; W-ROUNDTRIP-CLOSED `judged=18 fails=2` = main (Duplex all PASS; Clinic walls 989/1012, doors 243/250 as §10.39);
  browser W-E2E-DXF-EXPORT 14/0, W-E2E-SHEET 5/0.
### §11.2 SPEC — the SLAB EDGE note widens every plan view (the 4-view witness sheet needs A0)
**Measured on main `e79e51f5b`** (Duplex set; a text's extent as the composer counts it, 0.8 x height per character): the plan's drawing (every
entity but text) is 258.0 mm wide at 1:50 and 170.0 mm at 1:100; the one-line note `SLAB EDGE (A-FLOR-OTLN): JOINTS UNDER 50 MM CLOSED, …` (153
characters, 2 mm text, 248.9 mm printed in Liberation Sans) starts at the building's left face E[0] (41 mm in from the drawing's left) and runs
27.8 mm (1:50) / 115.8 mm (1:100) past the drawing's right edge, on FLOOR_LEVEL_1 and FLOOR_LEVEL_2. The composer counts the text's extent (§10.3),
so each plan view's box is that much wider and the witness sheet (plans 1:50, FRONT + SECTION 1:100) needs **A0** (`§SHEET paper=A0 by=auto`).
**Why it sits outside:** the note is written as ONE TEXT entity whatever the plan's width (std2d.js, the `§D70.1` note after `planRooms`). The other
texts past the drawing are the level labels of the elevations / section (A-ANNO-LEVL, written to the right of their datum line by design): not touched.
**Rule (std2d.js only: the note is JS-only, it is on W-STD2D-SET's difference list as "one A-ANNO-NOTE per plan", §0):** the note's words are wrapped
into lines no wider than the plan's own drawing right of E[0] — from E[0] to the right grid bubbles' outer edge (`max(E[1], grid x) + (BUBBLE_C +
BUBBLE_R) x scale`) — each line's width estimated as R7 estimates a value (characters x 0.9 x TXT_NOTE; Liberation Sans averages 0.813 on this note,
the composer 0.8, so a line the writer passes prints inside the drawing). The first line stays where the note is today; the next ones go down at
the pitch this writer already uses for its two-line room labels (1.4 x TXT_NOTE, `planRooms`). A STATED METHOD (no cited standard fixes a general
note's line length). No writer § line of its own (a new JS-only family would grow W-STD2D-SET's list, §0): the witness's `§N1` lines print every
note line's extent against its view's drawing.
W-STD2D-SET: the same difference families; the JS-only `TEXT:A-ANNO-NOTE` count of a plan becomes its line count (no new layer, no new family).
**Witness (W-SHEET-GRADE arm `N1 NOTE-FIT`, issue: a general note widens its view, so the sheet needs a larger paper than its drawings):** on the
witness sheet every A-ANNO-NOTE text's printed box (PDFKit width, as O1) lies inside the x-range of its own view's non-text items, and every plan
view's box is its drawing + 2 x PAD wide (the note adds nothing). The 4-view sheet's **size class is asserted as measured after the fix, with its
cause**: the auto paper and, for the next size down, the column the auto fit leaves right of the two 1:50 plans against the view that must go there
(`§N1_SIZE`). INCONCLUSIVE when no view carries a note. Main: RED (note overrun 31.9 mm right of each 1:50 plan, printed width). Regressions:
W-SHEET-GRADE all arms, W-E2E-SHEET, W-E2E-SHEET-REGEN, W-E2E-DXF-EXPORT, W-L5-ROUNDTRIP, W-ROUNDTRIP-CLOSED, W-STD2D-SET as above.

### §11.2a RESULT (2026-12-14)
- Built: `noteLines` (std2d.js): the SLAB EDGE note wraps into the plan's own width right of E[0] (Duplex: 2 lines at 1:50, 3 at 1:100), first line in
  place, then 1.4 x TXT_NOTE down. No writer § family added: W-STD2D-SET (DXARC.db, master std2d.py) gives main's family list at 1:100 and 1:50; the one
  W-ENT line that moves is the JS-only `TEXT:A-ANNO-NOTE` of the two plans, 1 → 3 (1:100) / 1 → 2 (1:50), as §11.2 states.
- W-SHEET-GRADE **main N1 FAIL (the note's printed box 31.9 mm right of each 1:50 plan's drawing) → PASS** (4 note lines inside; each plan box =
  its drawing + 2 x 5 mm: FLOOR_LEVEL_1 295.8 → 268.0 mm wide). Whole witness 22/22 with §11.1.
- **The size class, measured: still A0**, now for another, named reason: `§N1_SIZE paper=A0 next_down=A1 its_column_right_of_the_plans=250.0 mm
  widest_other_view=SECTION 268.3 mm short=18.3 mm` — the SECTION at 1:100 (its drawing 229.3 mm + its level labels, written right of their datum
  lines, 29 mm) does not fit the column A1 leaves right of two 1:50 plans. Not changed here (the level labels are the drawing, not a note); a user
  picking A1 gets `§SHEET_FIT none` as before. Carried: §11.2b if the owner wants the 4-view witness sheet on A1 (e.g. SECTION at 1:200 or below the plans).
- Kept: W-L5-ROUNDTRIP all PASS; W-ROUNDTRIP-CLOSED `judged=18 fails=2` = main (Duplex all PASS; Clinic walls 989/1012, doors 243/250); browser
  W-E2E-SHEET 5/0, W-E2E-SHEET-REGEN 5/0, W-E2E-DXF-EXPORT 14/0.

### §11.2b SPEC — the 4-view sheet on A1 (2026-12-22, before the build; MODELLER_MASTER sweep row 18)
**Issue:** both plans at 1:50 + FRONT + SECTION at 1:100 need A0: on A1 the first fit finds no spot for the SECTION.
**The named default ("place a view that does not fit beside the plans BELOW them", YELLOW, the user can move it), measured first:** the first fit already
tries the spots below every placed view, so the default is in place wherever there is room (arm N2 proves it on the same model). On THIS sheet there is no
room below: A1's drawing space is 574 mm high, the plans' boxes are 541.3 and 479.8 mm, the SECTION's is 125.1 mm (479.8 + 125.1 > 574, whatever the
order). So the default alone cannot give the A1 sheet; what is 18.3 mm short is the row of boxes, and 20 mm of that row is spare air:
two neighbours are GAP 10 + PAD 5 + PAD 5 = 20 mm apart (drawing to drawing), and ISO 5457 / 128 state no distance between views.
**Rule (decided here, one line):** when the first fit finds no spot at GAP 10, the same first fit runs once more on the same paper with GAP 0: the boxes
may touch, the drawings stay 2 x PAD = 10 mm apart. Scales are the user's and are never changed. Still `by=auto` (YELLOW), still first beside, then below.
The log says it: `§SHEET_GAP gap=0 (drawings 10 mm apart) …`. Auto paper = the smallest that fits either way. Touching boxes are not overlapping ones
(tolerance 1e-6 mm: a kept row is read back from its numbers).
**Witness (W-SHEET-GRADE, new arms; Duplex):** `N2 FOUR-VIEWS-A1`: the sheet with paper A1 AND with paper Auto is A1, 4 views at their scales, no overlap,
all inside, none on the title block, the smallest distance between two drawings >= 10 mm, and the same rows given back as kept (user) rows are accepted
unchanged · `N2b BELOW`: three plans 1:100 + SECTION 1:50 on A1: no room beside, the SECTION lies below a plan, gap 10. `§N1_SIZE` (which stated why A0)
goes. **RED:** main says `§SHEET_FIT none paper=A1`. Out of scope: rotating a view, changing a scale to fit.

### §11.2b RESULT 2026-12-22 — BUILT
- `sheet_compose.js` autoFit = the first fit at GAP 10, else the same fit at GAP 0 on that paper. Duplex, plans 1:50 + FRONT + SECTION 1:100: auto paper
  **A0 → A1**; the SECTION goes below the FRONT, right of the plans; nearest two drawings 10.00 mm (FRONT / SECTION); kept rows accepted unchanged.
- W-SHEET-GRADE `judged=27 fails=0 inconclusive=0 PASS` (was 25/25); RED on main: `§FAIL N2 FOUR-VIEWS-A1 … paper=A1 ok=false auto=A0`.
- N2b: the named default (below the plans) holds where there is room: 3 plans 1:100 + SECTION 1:50 on A1, 236 mm beside, 490 mm needed, placed below.

### §11.3 SPEC — ISO 5457 centring marks (§4.3) and the grid reference system (§4.4)
**Source read (2026-12-14):** IS 10711:2001 ("identical with ISO 5457:1999"), law.resource.org `is.10711.2001.pdf`, pages 8-9 OCR'd locally
(tesseract) and Figures 4 / 5 looked at for the geometry. Quoted:
- §4.3: "four centring marks **shall** be provided. These marks are placed at the ends of the two axes of symmetry of the trimmed sheet with a symmetry
  tolerance of 1 mm. The form of the centring marks may be chosen freely. It is recommended to indicate them by continuous lines of 0,7 mm width,
  starting at the grid reference border and extending 10 mm beyond the drawing frame (see figure 5)."
- §4.4: "The sheets **shall** be divided into fields … The individual fields should be referenced from the top downwards with capital letters (I and O
  shall not be used) and from left to right with numerals figuring on both sides of the sheet. For the size A4, they are located only at the top and the
  right side. The size of letters and characters is 3,5 mm. The length of the fields is 50 mm, starting at the axes of symmetry of the trimmed size
  (centring marks). The number of fields depends on the size (see table 2). The differences resulting from the division are added to the fields at the
  corners. The letters and numerals shall be placed in the grid reference border, and are to be written in vertical characters according to ISO 3098-1.
  The grid reference system lines shall be executed with continuous lines of 0,35 mm width."
- Table 2 fields (long side x short side): A0 24 x 16, A1 16 x 12, A2 12 x 8, A3 8 x 6, A4 6 x 4.
- Figure 4: the grid reference border (key 3) is a line **5 mm outside the frame** (on the left 15 mm from the trimmed edge, the frame at 20).
**Rule (sheet_compose.js `frameItems`, sheet only; the per-view std2d set is untouched, so W-STD2D-SET is not concerned):**
1. Grid reference border: a closed rectangle 5 mm outside the frame, layer `SHEET-GRID`, 0.35 mm (class GRIDREF = ISO 5457 §4.4, any line group).
2. Field division lines across the 5 mm strip (border line to frame) at axis ± 50 k (k = 1 … n/2 - 1, n from Table 2 for that edge); the corner fields
   take the rest (§4.4 "added to the fields at the corners"). No division line at the axis itself: the centring mark is there.
3. Labels: 3.5 mm, upright (rotation 0), centred in each field's span inside the frame corners and in the middle of the strip; numerals 1 … n left to
   right on the top and bottom strips, letters A … (I, O skipped) top downwards on the left and right strips; A4: top and right only.
4. Centring marks: 4 lines on `SHEET-FRAME` (0.7 mm) at x = W / 2 and y = H / 2 exactly (tolerance 0), from the grid reference border to 10 mm inside the
   frame (15 mm long).
5. The marks reach 10 mm into the drawing space: the layout keeps each out of every view's DRAWING (the view box less its 5 mm PAD; the PAD margin may
   touch a mark): an auto row avoids it, a user row that puts a mark under a drawing is refused (`§SHEET_ROW refused`). (Measured: treating the whole
   box with its PAD as the obstacle left the round trip's three 1:50 plans with no A0 layout at all, `§SHEET_FIT none`.)
6. The size designation (ISO 5457 §3, "bottom border at the right corner") moves from y = 5 (on the new grid reference border line) to the middle of
   the 5 mm band between the trimmed edge and that line (y = 2.5), so it crosses no line and no numeral.
Log: `§SHEET_GRID paper= fields=<long>x<short> sides=<4|2> lines= labels= marks=4 (ISO 5457 §4.3/§4.4, Table 2)`.
**Witness (W-SHEET-GRADE arms, read back from the sheet DXF by our reader; widths from the layer table and on the PDF by P5):**
- `C1 CENTRING` (issue: a "shall" of ISO 5457 §4.3 is not drawn, or not on the axes): on every paper A4 … A0 (FRONT at 1:200 composed on each, and the
  witness sheet), 4 SHEET-FRAME lines at |x - W/2| ≤ 1 / |y - H/2| ≤ 1 mm, each from the grid reference border to 10 mm past the frame, 0.7 mm; no
  view's drawing (box less PAD) crosses a mark on the witness sheet.
- `C2 GRID-REF` (issue: the §4.4 fields are missing or wrong): per paper, the border rectangle 5 mm outside the frame; the number of fields per edge =
  Table 2 (A4: labels on top and right only); every interior field 50 mm ± 0.01 measured from the axis; labels 3.5 mm, the letter sequence without I / O
  top down, numerals left to right; SHEET-GRID width 0.35.
INCONCLUSIVE when a paper cannot be composed. Main: RED (no marks, no grid). Regressions: W-SHEET-GRADE all arms (G1 frame, G4 layout, P3 words, P5 lines),
W-E2E-SHEET, W-E2E-SHEET-REGEN.

### §11.3a RESULT (2026-12-14)
- Built (sheet_compose.js): `gridItems` — the grid reference border 5 mm outside the frame, the Table 2 field divisions 50 mm from the axes (corner
  fields take the rest), numerals / letters (no I, O) 3.5 mm upright, A4 top + right only, layer SHEET-GRID class GRIDREF 0.35 mm; the four centring
  marks on SHEET-FRAME 0.7 mm from the grid reference border to 10 mm inside the frame; the marks kept out of every view's drawing (auto rows avoid,
  user rows refused); the size designation at y = 2.5. `§SHEET_GRID paper=A0 fields=24x16 sides=4 lines=72 labels=80 marks=4`.
- W-SHEET-GRADE **main C1 + C2 FAIL on every paper A4 … A0 (marks=0, grid_lines=0, labels=0) → PASS** (A4 6 + 4 fields on top / right; A3 8 x 6, A2 12 x 8,
  A1 16 x 12, A0 24 x 16 on four edges; every interior field 50.00 mm; widths read from the sheet DXF's layer table 0.7 / 0.35). Whole witness 24/24:
  P3 reads all 244 sheet texts (the 80 grid labels among them) as words in pdf.js and poppler, P5 finds all 1986 DXF segments on the PDF with their pens,
  L1 widths {0.25, 0.35, 0.5, 0.7}. The witness sheet's layout is main's (no view moved).
- Found while building: treating a view's whole box (with its 5 mm PAD) as the marks' obstacle left W-ROUNDTRIP-CLOSED's three 1:50 round-trip plans
  with no A0 layout (`§SHEET_FIT none`); the rule is the view's drawing (box less PAD), §11.3 rule 5.
- Kept: W-ROUNDTRIP-CLOSED `judged=18 fails=2` = main; browser W-E2E-SHEET 5/0, W-E2E-SHEET-REGEN 5/0. std2d untouched (W-STD2D-SET not concerned).
### §11.4 SPEC — the title block from the BIM Document register (read only)
**What exists (read 2026-12-14):** the ERP plugin `erp/plugins/bim_document.mjs` keeps a project's deliverables (BIM_Document: DeliverableNo, Revision,
Name = title, DocStatus DR / IP / CO / RE, FileKind) and offers, read only, **Export Register (JSON)** (`registerRows` + `registerDigests`: per row
`{no, rev, status, discipline, filekind, sha256, name}`, sha256 = the attached file's own digest, null when nothing is attached). The same JSON is
already the register input of `modeller/tools/project_inputs.js` (DISC_WALK_DRAWN_INTEGRATION §12): ONE interface. "Open in Modeller / Viewer"
opens the app at `?open=store:<sha256>&name=<file>` (W-BIMDOC O-1 asserts that URL exactly). The export path has no other link to the ERP.
**Decision (read only, no ERP code or data touched, the ERP twin rule untouched):** the SHEET section takes the project's register (that JSON) once
("Register (JSON)…", kept with the sheet of the model, §7). The row that belongs to THIS model is found by its file, never by guess: the row whose
`sha256` equals the sha256 of the file the export reads (the `open=store:<sha256>` the Modeller was opened with, else the SHA-256 of the opened IFC
bytes); several rows (revisions of one file) -> the highest `rev`. No row -> nothing is filled, `§SHEET_TB_REGISTER … matched=0 reason=…`.
**Fields from the matched row** (each `src=register:BIM_Document.<column>`; a typed user value still wins, §4):
| ISO 7200 field | from | |
|---|---|---|
| Identification number (5.1.3) | `no` (DeliverableNo) | |
| Revision index (5.1.4) | `rev` (Revision) | |
| Document status (5.3.8) | `status`, written as the plugin's own display name of that code (`STATES` exported by bim_document.mjs: CO -> "Published - A Authorized and accepted"), not mapped to another vocabulary | code not in STATES -> stays the §4 convention |
Not in the register, so they stay as §4 says (YELLOW where §4 says YELLOW): date of issue, approval person, legal owner, creator, project.
Log `§SHEET_TB_REGISTER rows=<n> matched=<no>/<rev>|0 by=sha256 sha=<first 12> status=<code>` (+ the usual `§SHEET_TB … src=register:…`).
**Witness (W-SHEET-GRADE arm `T3 REGISTER`, issue: a register value does not reach the title block, reaches it for the wrong file, or an unstated
field is filled):** a register in the export's own shape (rows written with the keys `registerRows` / Export Register writes; STATES imported from
bim_document.mjs) holding: the model's file (sha256 of IFC/Duplex_ARC.ifc) at rev 1 (RE) and rev 2 (CO), and another deliverable with another sha.
Read back from the sheet DXF's title block: number / revision / status = the rev-2 row; date, approval, legal owner still `?` YELLOW; yellow count 5
-> 3. Control: the same register with the model's sha changed by one hex digit -> nothing filled (yellow 5), `matched=0`. Browser: W-E2E-SHEET arm
`E5 REGISTER` (the real file input, then Compose: the §SHEET_TB_REGISTER line matched, the DXF title block carries the number). Main: RED (no register
input). Regressions: W-SHEET-GRADE, W-E2E-SHEET, W-E2E-SHEET-REGEN; nothing under erp/ changes (P6).

### §11.4a RESULT (2026-12-14)
- Built: `SheetCompose.registerMatch` + `titleFields(…, rm)` (number / revision / status from the matched row, `src=register:BIM_Document.*`); the SHEET
  section's **Register (JSON)** input (kept with the model's sheet); the file's sha256 from `open=store:` or the opened IFC's bytes; the state names
  imported from `erp/plugins/bim_document.mjs` STATES (read; if the import fails offline, status stays the §4 convention, logged). Nothing under `erp/`
  changes (W-SHEET-GRADE P6 `changed=[]`).
- W-SHEET-GRADE **T3 REGISTER main FAIL (no §SHEET_TB_REGISTER, yellow 5) → PASS**: `matched=A-201/2 by=sha256 sha=b347a2c8aa8f status=CO`; the DXF title
  block reads number A-201, revision 2, status "Published - A Authorized and accepted"; date / approval / legal owner still `?`; yellow 5 → 3; control
  (another file's sha) `matched=0 reason=no register row carries this file`, yellow 5. Whole witness 25/25.
- W-E2E-SHEET **E5 REGISTER (new; main: no input) PASS** — real file upload, page sha `b347a2c8aa8f` = node's, the number input shows A-201, the downloaded
  DXF carries it; W-E2E-SHEET 6/0 (with NO-ERROR), W-E2E-SHEET-REGEN 5/0.
- **Found + fixed on the way (pre-existing):** with Paper = Auto and every view's row kept (any recompose after a download), compose took A4 (autoFit
  never checks kept rows against the paper), refused every row and ended `§SHEET_FIT none view=FLOOR_LEVEL_1`. Now a paper whose space refuses a kept
  row is skipped first (fallback = the old loop).

### §11.5 SPEC — a UI switch for the foundation plan's cut (the §10.12 YELLOW default)
**What exists:** `writeStdSet(q, prefix, { fdnCutAbove: m })` switches the foundation plan's cut height (`by=user`, no `@DEFAULT=plan.foundation_cut`);
without it the writer's STATED METHOD chooses it (`by=method`, YELLOW, Duplex 0.562 m above T/FDN). The 2D export panel (`dxf_export_ui.js`) has no way
to pass it (measured: `make()` builds `wo` from scaleBar / sectionAt / extent / depth / rooms / north / slabEdge only).
**Rule:** ONE control in the 2D export panel, shown only when the set has a foundation plan (a `§FDN_PLAN` line): "Foundation plan cut [m] above its
level", its value = the cut the writer used (`cut_z - elev` of that line), yellow while `by=method`. A typed value > 0 redraws the set with
`fdnCutAbove` (the panel's set AND every scale the SHEET section writes); an emptied field goes back to the method. A `§FDN_PLAN_FALSIFIED` line
(a foundation wall not cut at that height) is shown beside it in amber, with its `walls_cut=n/m`. The value lives with the export run (B), not in the
model. Log `§FDN_CUT_UI by=user|method above=<m>` on each change.
**Witness (W-E2E-SHEET arm `E6 FDN-CUT`, real typing in the panel; issue: the YELLOW default cannot be switched from the UI, or the switch does not
reach the drawing):** Duplex: the control shows 0.562 (yellow, by=method). Type 1.2 → `§FDN_PLAN … cut_z=-0.050 by=user walls_cut=6/7` +
`§FDN_PLAN_FALSIFIED … walls_cut=6/7` (the numbers §10.12 measured with the API) and the marked FLOOR_T_FDN sheet carries no
`@DEFAULT=plan.foundation_cut`; empty it → `by=method cut_z=-0.688` and the marking is back. Main: RED (no control). Regressions: W-E2E-SHEET E1-E5,
W-E2E-DXF-EXPORT, W-SHEET-GRADE.

### §11.5a RESULT (2026-12-14)
- Built (`dxf_export_ui.js`): `fdnOf(B)` reads the writer's own `§FDN_PLAN` / `§FDN_PLAN_FALSIFIED` lines; the panel shows ONE input "Foundation plan cut … m
  above its level" (yellow while `by=method`), only when the set has a foundation plan; a change sets `B.fdnCut` and redraws the set (`make(…, { fdnCutAbove })`,
  the markings re-derived) and every scale the SHEET section writes; empty = the method again. `§FDN_CUT_UI by= above=` + the writer's lines on the console.
- W-E2E-SHEET **E6 FDN-CUT main FAIL (no control) → PASS**: shows 0.562 yellow, `@DEFAULT=plan.foundation_cut` on FLOOR_T_FDN; typed 1.2 → `§FDN_PLAN storey='T/FDN'
  elev=-1.2500 cut_z=-0.050 by=user walls_cut=6/7` + `§FDN_PLAN_FALSIFIED … walls_cut=6/7` (= §10.12's API numbers), no @DEFAULT, not yellow; emptied →
  `cut_z=-0.688 by=method walls_cut=7/7`, @DEFAULT back, yellow. Kept: W-E2E-SHEET 7/0 with E5 after the merge, W-E2E-DXF-EXPORT 14/0 (std2d untouched: W-SHEET-GRADE,
  W-STD2D-SET not concerned). Modeller sw v445, viewer v2012.

### §11.6 ⛔ BLOCKED — "sealed ×2 (ECDSA + SLH-DSA)" on the closed accounting periods (display only; read 2026-12-14, nothing built)
Read: BIMCompiler `prompts/ERPSecurity.md` §34 (the hybrid seal: one `PERIOD_SEAL` op per closed period, valid only if BOTH signatures verify AND the SLH-DSA key is
pinned from outside the books; no pin -> `UNANCHORED`, never OK), `docs/PostQuantumSecurity.md`, bim-ootb `erp/erp_pq_seal.js`, `erp/period_close_ui.js`, SPEC_COORDINATION §C6.
Two facts stop a display-only build:
1. **There is no closed-period LIST.** The only closed-period display is glassbowl's one-line readout under "Close period" (`period_close_ui.js` `paint`: "Period N carried
   forward — K accounts (Σ=…)"), and §34 kept that page unchanged on purpose ("No screen changes (twin rule: nothing the user sees differs)").
2. **"Verifies" needs keys read, and the only readers write.** `verifySeals` says OK only with `opts.pin` (the device's SLH-DSA public key) and `opts.ecdsaVerify` (the edge
   signer). The only loaders are `ErpPqSeal.loadOrMintKey()` and `ErpSigner.loadOrMint()`, and both MINT a key when the device has none (a key write); a read-only getter
   would be a change inside the crypto module, which this display slice may not touch.
**The one question for the owner:** may the closed-period readout on the period-close panel carry " · sealed ×2 (ECDSA + SLH-DSA)" (a visible change on a page §34 kept
twin-identical), and may `erp_pq_seal.js` / `erp_signer.js` gain a read-only key getter (no mint) for it? With both yes: the line shows only when `verifySeals` returns OK
for that period under the device's own pin; witness = a sealed period shows it, the same books with `slh_sig` stripped (or `ecdsa_sig` stripped) do not.
