# A scanned German house plan → 3D model: proof-of-concept sheets

These 7 DXF sheets are what the **scan reader** extracted from a real, scanned 4-page German house plan (*Werkplan*, 200 dpi:
views and section, ground floor, upper floor). The house owner allows its use as a test bed. The scan itself stays private; the
sheets here hold **only geometry and drawing marks**: no names, no addresses, no company or office, no title block. They are the
public reference for checking the result yourself.

| Sheet | Content |
|---|---|
| `plan_eg.dxf` | ground floor (EG): walls, doors, windows, stair, terrace glazing, dimensions, one room (**WC**, yellow `A-AREA-DFLT`, from its drawn WC and basin; the rest of the ground floor is not yet divided into rooms). Five openings carry `@KIND=..,inferred`: their door / window kind is the reader's inference, not printed on the drawing (the garage back door; the two 3.01 m south and the 1.51 m east full-height windows, by the German ground-floor window-door convention; the 0.50 m side light beside the entrance door). The 2D panel lists them in one yellow row, each with **Keep** and **Make it a door / window** |
| `plan_og.dxf` | upper floor (OG): walls, doors, windows, sanitary fixtures, the open void over the hall (*Luftraum*) against the north wall, as drawn, and its guard wall. **Rooms** (yellow layer `A-AREA-DFLT`): the scan cannot read the printed room names at 200 dpi, so each room traced from the walls takes a name from what the plan draws: **WC** / **BAD** (bathroom) from the drawn WC, basin and bath, **FLUR** (landing) where the stair arrives, the void left out, and **ZIMMER** (room) for the other four. Rename any of them in the Modeller |
| `elev_N/E/S/W.dxf` | the four elevations: wall heights, glazing, levels. Window heights are measured on the scanned elevations (upper-floor windows 1.26 m, sill 1.02 m printed). Three windows whose height could not be measured (the two ground-floor corner windows, not visible on any elevation, and one upper-floor west window) are not drawn there: the plan states their printed sill and no height, so the Modeller fills the height from the house type's default (1.20 m) as a yellow row. The garage's south opening is drawn to its floor on the elevation: it is a back door (1.01 x 2.275 m), drawn as a default (yellow layer `A-DOOR-DFLT`) because the drawing does not state its kind or swing |
| `roof.dxf` | roof plan: outline with the measured eave overhang, ridge, pitch 22° |

## Check it in your browser (about 2 minutes, nothing to install)
1. Download the 7 `.dxf` files of this folder.
2. Open the **DAGeVu Modeller**: <https://red1oon.github.io/bim-ootb/modeller/modeller.html>
3. Pill ▸ **Open** ▸ **Open 2D drawings (.dxf)…** and select all 7 sheets at once.
4. The chip should read **Qualifies** (0 blocking items). Press **Convert**.
5. Pill ▸ **Export** ▸ **Viewer database (.db)**, then open that file in the Viewer: <https://red1oon.github.io/bim-ootb/>

**Expected:** Convert = **94 inserted elements, 33 openings cut, 33 filled**; the Viewer reports **"DONE — STD 94 elements"**.
The exported database holds 41 walls, 22 windows, 13 doors, 2 curtain walls, 9 sanitary fixtures, 1 stair flight, 4 slabs
(incl. the opened upper-floor slab) and 2 roof planes, plus 33 opening elements (127 rows).
It also holds **8 rooms** (`ifc_spaces`: WC × 2, BAD, FLUR, ZIMMER × 4), each a yellow best guess you can rename; the MEP walk places into them.
Every yellow row in the 2D panel is a value the drawing does not state, filled from a default whose source is shown. Nothing
defaulted passes as measured.

General Modeller steps with screenshots: the **[2D drawings → model guide](https://red1oon.github.io/BIMCompiler/DXF2BIMGuide/)**.

## Check it without a browser window (the witness)
From a clone of this repository (Node 18+):
```
npm install && npm install --no-save puppeteer
SCAN_SET_DIR=samples/german_house_scan SCAN_EXPECT_FIXTURES=9 SCAN_EXPECT_STAIR=1 \
  node modeller/tests/witness_dxf_scan_set_page.js
```
It drives the real Modeller and Viewer pages headless (software rendering) on the published component library and prints one
`§PASS`/`§FAIL` line per claim. Run on 2026-12-09 against these exact files (library `5db3829800d9`):
`§RESULT judged=12 fails=0 PASS` (gate qualifies with 0 blocking; Convert 94 / 33 / 33; Viewer "DONE — STD 94 elements";
9 fixtures on their marks within 0.000 m; 1 stair flight; glass see-through 25/25; 0 page errors).

## How the sheets were made
One command in the reader (repository **[BIMCompiler](https://github.com/red1oon/BIMCompiler)**, `scripts/pdf2bim/scan2dxf.py`,
34 deterministic steps, no AI): the scan → measured walls, openings, stair, void, roof → these standard sheets. The drawing grades
the reader: where the plan prints a value, the reader measures it independently and compares, e.g. the void's depth
**2.253 m** against the printed **2.25**, and the eave's drop **0.305 m** against the printed **30 cm**.
Method, results and open items: **[PDF2BIM status file](../../prompts/PDF2BIM_VECTOR_PROBE.md)**.

Licence: these sheets are provided as a test reference for this project (see the repository [README](../../README.md#license)).
