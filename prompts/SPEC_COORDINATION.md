# ⚠ DO NOT REMOVE — SPEC: COORDINATION ("Normandy" group, owner go 2026-12-14)
# Scope: close the coordination gaps where a contractor, owner or consultant works with our model. Five items, each its own section,
#   each its own PR: C1 BCF round trip · C2 clash re-run on a new model version · C3 check a user's IDS in the app · C4 an author on
#   every change · C5 ISO 19650 state names on BIM Document. Source rows: BIMCompiler prompts/MODELLER_MASTER.md §TOP-STUDY RESULT
#   (A8, C2, C3, C4, H2) + "Open follow-ups … 2026-12-11" (the BCF defects) + "Rulings that stand" (keys / signing / relay / trust list
#   belong to the team-relay security lane: never touched here).
# NOT in scope: modeller/dxf2bim/*, common/pdfwriter* (the sheet-drawings builder works there); common/comm/team_keys.js, comm_*, the
#   relay, the trust list; MODELLER_MASTER and every FILM file.
# Read the log after every run: each witness writes its §W-… lines to the log named in its section; the verdict lines are the result,
#   the exit code is not. A witness prints INCONCLUSIVE, never PASS, when it judged nothing (no model, no fixture, empty population).
# The oracle is the published standard and an independent tool, never our own code: BCF-XML 2.1/3.0 (buildingSMART), IDS 1.0
#   (buildingSMART) checked by ifctester (IfcOpenShell), ISO 19650 via the UK BIM Framework guidance that reproduces its figure and table.

## Standards read for this spec (quoted, not remembered)
- **BCF-XML 2.1** — buildingSMART `BCF-XML` branch `release_2_1`, `Documentation/README.md`, §"Visualization information (.bcfv) file /
  Components": *"The numeric values in this file are all given in fixed units (meters for length and degrees for angle)."* §Coloring: *"The
  color is given in ARGB format. Colors are represented as 6 or 8 hexadecimal digits. If 8 digits are present, the first two represent the
  alpha (transparency) channel."* §ClippingPlanes: *"Each clipping plane is defined by Location and Direction."* Schema: `visinfo.xsd`
  (IfcOpenShell's copy `src/bcf/bcf/v2/xsd/visinfo.xsd`): `Components/Coloring/Color@Color` pattern `[0-9,a-f,A-F]{6}([0-9,a-f,A-F]{2})?`,
  `ClippingPlanes/ClippingPlane(Location: Point, Direction: Direction)`; `markup.xsd`: `Comment(Date, Author, Comment, Viewpoint?,
  ModifiedDate?, ModifiedAuthor?)@Guid`, `Topic(… CreationDate, CreationAuthor, ModifiedDate?, ModifiedAuthor? …)`.
- **BCF-XML 3.0** — branch `release_3_0`, `Documentation/README.md`: *"Numeric values in this specification are all in fixed units - meters
  for length and degrees for angle."* ClippingPlanes: *"The Direction vector points in the _invisible_ direction meaning the half-space that
  is clipped."* PerspectiveCamera FieldOfView: *"The entire vertical field of view angle of the camera, expressed in degrees."* Implementation
  note 1: legacy files lacking AspectRatio use 1.0 (so a 2.1 file's FieldOfView is read as vertical, as three.js `camera.fov` already is).
- **IDS 1.0** — buildingSMART `IDS` repo, `Schema/ids.xsd` (ifctester ships the same file, `ifctester/ids.xsd`), facets entity, attribute,
  property, classification, material, partOf; `Documentation/UserManual`. Sample: `Documentation/Examples/IDS_wooden-windows.ids` + its
  `IDS_wooden-windows_IFC.ifc` at commit `870f9c4e`, licence: *"(c) buildingSMART International Ltd. This work is licensed under the Creative
  Commons Attribution-NoDerivatives 4.0 International License."* (repo `LICENSE`) — verbatim redistribution with attribution is allowed.
- **ISO 19650** — UK BIM Framework, *Information management according to BS EN ISO 19650 — Guidance Part C: Facilitating the common data
  environment (workflow and technical solutions)*, Edition 1, September 2020: Figure 2 "CDE concept as demonstrated in ISO 19650-1 Figure 10"
  names the states WORK IN PROGRESS (*"Information being developed by its originator or task team, not visible to or accessible by anyone
  else"*), SHARED (*"Information approved for sharing with other appropriate task teams and delivery teams or with the appointing party"*),
  PUBLISHED (*"Information authorized for use in more detailed design, for construction or for asset management"*), ARCHIVE (*"Journal of
  information transactions, providing an audit trail of information container development"*). Table 2 "ISO 19650-2 Table NA.1 - Status codes
  for information containers within a CDE" (the UK National Annex to BS EN ISO 19650-2:2018): WIP S0 *Initial status*; Shared (non-contractual)
  S1 *Suitable for coordination*, S2 *Suitable for information*, S3 *Suitable for review and comment*, S4 *Suitable for stage approval*, S5
  *Withdrawn* (*"Status code S5 is no longer used and has been withdrawn"*), S6 *Suitable for PIM authorization*, S7 *Suitable for AIM
  authorization*; Published (contractual) A1, An *Authorized and accepted*, B1, Bn *Partial sign-off (with comments)*; Published (for AIM
  acceptance) CR *As constructed record document*. §6.1: *"information issued for construction should have a Published status code."*

---

## C1 — BCF round trip (2026-12-14 SPEC)
### The issue (each measured or code-read; file:line on origin/main bea946c4)
1. **Re-export loses an imported issue.** `viewer/bcf_export.js` `_issueToTopic` knows nothing of `kind:'bcf'` rows (written by
   `viewer/bcf_import.js` `_issueOf`): the title becomes `notes.slice(0,80)` or "Site note — …", the author becomes `'BIM OOTB Viewer'`, the
   date becomes the row's `timestamp`, every imported comment is dropped, a new Topic Guid is minted (a consultant's tool then sees a NEW topic,
   not their own coming back), the status/priority/labels/type are re-derived. (`prompts/BCF_IMPORT.md` RESULT, "Not done here".)
2. **Clipping planes and colouring are read by nobody.** `common/bcf_read.js` reads camera, selection, visibility; not `ClippingPlanes` nor
   `Components/Coloring`. A consultant's section view or red/green colouring arrives as a whole, uncoloured model.
3. **The Modeller's export frame is asserted against itself.** `modeller/bcf_export.js` writes `A.camera.position` verbatim; W-E2E-BCF B4
   asserts *file == live camera*. That proves only that the writer copies a number; it proves the MODEL frame only if the Modeller's scene IS
   the IFC world frame (Z up, metres, no offset). Nobody measured that. (Open follow-up 2026-12-11: "the Modeller's BCF export writes three.js
   coordinates (W-E2E-BCF B4 asserts it today)".)
4. **Two writers.** `viewer/bcf_export.js` (232 lines) and `modeller/bcf_export.js` (147 lines) each carry the same CRC32, STORE-zip, xmlEsc
   and XML templates (the Viewer's header says "ported verbatim from modeller/bcf_export.js"). One responsibility, two implementations.

### Rule
- **ONE writer: `common/bcf_write.js`** (pure, UMD, `window.BcfWrite` / `module.exports`): `zipStore`, `crc32`, `xmlEsc`, and
  `build(topics) -> Uint8Array` where a topic is the SAME shape `common/bcf_read.js` returns (guid, type, status, title, priority, index,
  author, date, modifiedAuthor, modifiedDate, assignedTo, dueDate, stage, description, labels, header, comments[], viewpoints[] with camera,
  selection, visibility, coloring, clipping, snapshot). Writer = inverse of reader, so a read topic is written back field for field. BCF 2.1
  output (VersionId 2.1), elements in `markup.xsd` / `visinfo.xsd` sequence order. `viewer/bcf_export.js` and `modeller/bcf_export.js` keep
  only their app glue (collect the app's issues / camera / selection → topics) and call `BcfWrite.build`; their copies of the zip / CRC / XML
  code are DELETED.
- **Re-export of an imported topic writes the topic as read**: same Topic Guid, TopicType, TopicStatus (unless the user changed the row's
  status in the Viewer: then TopicStatus follows the row and ModifiedDate/ModifiedAuthor are set), Title, Priority, CreationDate,
  CreationAuthor, Description, Labels, every Comment (Guid, Date, Author, text, viewpoint ref), every viewpoint (Guid, camera numbers
  verbatim, selection, visibility, coloring, clipping planes) and the snapshot bytes. Nothing is re-derived from the Viewer's own fields.
- **Clipping planes + colouring are read** (`bcf_read.js`: `viewpoint.clipping = [{location:[x,y,z], direction:[x,y,z]}]`,
  `viewpoint.coloring = [{color:'AARRGGBB'|'RRGGBB', guids:[…]}]`) and **applied on the card click** (`bcf_import.js` `bcfRestoreIssue`):
  - Clipping: each plane → a `THREE.Plane` in the scene frame: normal = −`ifc2threeDir(Direction)` (BCF 3.0: Direction points to the
    INVISIBLE side; three.js keeps the side where `normal·p + constant ≥ 0`), through `ifc2three(Location)`. Applied as
    `renderer.clippingPlanes` (global, the section owner the Viewer already has: `viewer/grid_views.js` uses `renderer.clippingPlanes`);
    cleared by the next restore without planes and by the existing section reset.
  - Colouring: resolved GUIDs get the colour through the Viewer's existing colour-override owner (found at build time and cited; never a
    second tinting engine); unresolved GUIDs counted, never matched. Over 1000 coloured components → the status line says so (BCF README
    "Optimization Rules").
  - Log `§BCF_RESTORE … clip=<n> clipApplied=<n> color=<groups>:<resolved>/<total>`.
- **Model coordinates in every export.** The Viewer converts with `A.three2ifc` (done in #3925). The Modeller: MEASURE first whether its
  scene frame equals the IFC world frame (a Duplex element's scene AABB vs an IfcOpenShell world AABB of the same GlobalId). If equal ≤ 1 mm
  on every sampled element, the Modeller's scene numbers ARE model coordinates: record the measurement, and B4 is restated as the frame
  claim (below). If not equal, the Modeller export converts through the measured map, and that map is the one owner (`window.Bonsai.toModel`).

### Witness — W-BCF-ROUNDTRIP (`viewer/tests/witness_bcf_roundtrip.js`, log `viewer/tests/logs/w_bcf_roundtrip.log`)
Node arms run the REAL modules (bcf_read, bcf_write, the Viewer glue's `_issueToTopic` through `A._bcf`, zipParse, xmlTree).
- **RT-TP (the third-party file comes back byte-equal per field).** buildingSMART `MaximumInformation.bcf` (fixture, sha256-checked) →
  import (`bcf_import.js` `_issueOf`, a stand-in A with an empty building) → the Viewer export path for those rows → re-read. Per topic, the
  fields of the BCF schema (Topic@Guid, @TopicType, @TopicStatus, Title, Priority, Index, CreationDate, CreationAuthor, ModifiedDate,
  ModifiedAuthor, AssignedTo, DueDate, Stage, Description, Labels, Header File; per Comment Guid/Date/Author/Comment/Viewpoint@Guid/
  ModifiedDate/ModifiedAuthor; per viewpoint Guid, camera kind + every number, Selection, Visibility default + exceptions, Coloring,
  ClippingPlanes; snapshot bytes): **X of N equal, string-equal for text, exact for numbers.** RED on main: title, author, comments, guid.
- **RT-OWN (our own issue twice round).** A Viewer issue → export → import → export → import: the second export equals the first, field for
  field (a writer that re-derives on the second pass fails).
- **CLIP (third-party clipping + colouring read and applied).** A fixture with ClippingPlanes and Coloring is needed: the buildingSMART
  BCF-XML 2.1 test cases are searched for one (`Test Cases/v2.1/Visualization/…`); if found it is committed verbatim with its sha256 in
  `NOTICE.md`. Reader claims vs the Info-ZIP + text oracle (plane count, numbers, colour groups, GUID sets). PAGE: the card click puts
  `renderer.clippingPlanes.length` = N planes whose normal and constant equal the expected (computed by the witness with the scene.js formula
  from the file's numbers, ≤ 1e-9), and the coloured resolved elements read back the file's colour.
- **FRAME (Modeller, the restated B4).** Real `modeller/modeller.html`, Duplex opened; pick a wall; put the camera AT a point computed from
  that wall's IfcOpenShell world AABB centre (read at dev time from `IFC/Duplex_ARC.ifc` by `ifcopenshell.geom`, `use-world-coords`), export,
  read CameraViewPoint back: it equals the IfcOpenShell point ≤ 1 mm. Plus `§BCF_FRAME` sample: K elements, max |scene AABB − IfcOpenShell
  AABB|. **W-E2E-BCF B4 is corrected** to this claim (the issue stays named in it: "the camera in the file is in the MODEL frame, read
  against an independent IFC reader, not against the live camera that produced it").
- **ONE WRITER.** `grep` proves `crc32`/`zipStore`/`<VisualizationInfo` templates exist only in `common/bcf_write.js` (count = 1 file).
- **RED controls**: one comment dropped from a re-export (RT-TP turns red); the CameraViewPoint X moved 2 mm (FRAME red); a clipping plane's
  direction NOT negated (CLIP red).

### C1 RESULT 2026-12-14 (W-BCF-ROUNDTRIP, log `viewer/tests/logs/w_bcf_roundtrip.log`; W-BCF-IMPORT, poc_bcf_export, W-E2E-BCF re-run)
- **main 18198cc7 (RED):** `VERDICT FAIL pass=1 fail=8` (node arms): ONE-0 no shared writer; RT-TP **0 of 265** leaves come back (the re-export mints NEW Topic Guids
  and drops everything else); RT-EDIT 0 of 260; CLIP-R reader planes/colours `none` on 3 of 3 viewpoints; RT-OWN 0 of 69 (new Guids each pass); **XSD 4 of 6 files valid:
  the Viewer's own markup.bcf fails `markup.xsd` on `<Labels>`** (it wrote the 3.0 `<Labels><Label>` form and a `<ReferenceLinks>` wrapper of element GUIDs, neither valid
  BCF 2.1); ONE writer code in 3 files.
- **branch:** `VERDICT PASS pass=12 fail=0 inconclusive=0`. RT-TP **265 of 265** leaves (every attribute, leaf text and file of both topic folders, incl. BimSnippet,
  DocumentReference, RelatedTopic, bitmaps) equal to the original, read by Python's zipfile + xml.etree; RT-EDIT marked Fixed -> exactly TopicStatus=Resolved +
  ModifiedDate + ModifiedAuthor differ (257 of 260 equal); RT-OWN 66 of 66; XSD 7 of 7 (Viewer, Modeller, the edited third-party markup); CLIP-R 3 of 3 viewpoints;
  ONE writer = `common/bcf_write.js`; PAGE P1 import through the real input, **P2 two clipping planes applied, normal = -Direction in the scene frame, <= 1e-9**, P3 the
  colour groups through the tint owner (ff0000 x2, 00ff00 x1 with alpha 80 dropped and counted, the unresolved GUID not matched). REDs R1/R2/R3 each turned red.
- Regressions on the branch: W-BCF-IMPORT `PASS pass=15 fail=0` (its R2 regex follows the writer's multi-line numbers; `t.status` replaces the old `t.bcfStatus`);
  poc_bcf_export 20/20 (its "ReferenceLinks carry the GUIDs" claims are corrected to "the viewpoint <Selection> carries the GUIDs": the old claim asserted the invalid form).
- **The Modeller frame, MEASURED (W-E2E-BCF B4 restated, the issue kept in its header):** on main 18198cc7, 12 of 12 sampled Duplex elements: the Modeller scene AABB equals
  the IfcOpenShell world AABB of the same GlobalId in `IFC/Duplex_ARC.ifc` (`ifcopenshell.geom`, `use-world-coords`) to **4.1e-7 m**; a camera put at an IfcOpenShell-derived
  point is written to the file at **2.1e-13 m**, direction 1.7e-5 deg. So the Modeller's scene IS the model frame (Z up, metres, IFC world, no offset) and its export already
  wrote model coordinates: the 2026-12-11 follow-up "the Modeller's BCF export writes three.js coordinates" is RETRACTED as an output defect — what was wrong was the old B4,
  which compared the file with the camera that wrote it (a copy, not a frame). The restated B4 is green on main AND on the branch; it now fails if the frame ever drifts.
- Not carried (stated): archive-level files of an imported BCF (bcf.version, project.bcfp, extensions.xsd, files outside a topic folder) are not kept per issue; a
  DocumentReference to `../markup.xsd` therefore dangles in a re-export. Lines and Bitmaps of a viewpoint are carried verbatim (in the topic folder) but not shown.

---

## C2 — Clash re-run on a new model version (2026-12-14 SPEC)
### The issue
The clash matrix (`viewer/clash_matrix.js`, rules `viewer/clash_rules.json`, broad phase `measure.js` `_queryClashesPairRtree`, narrow
phase `viewer/clash_narrow.js` triangle-exact) runs on the model that is open; nothing remembers a previous run, so a coordinator cannot
see what a new version fixed or broke (TOP-STUDY row C2: "Missing: the Viewer matrix re-run on a new model version").
### Rule
- **A run** = every rule pair of `clash_rules.json` over the whole model: broad phase (the same `_queryClashesPairAll`), then
  `A.clashNarrow.qualifyRows`. Its result = `{ model, version, at, rulesHash, pairs: { '<guidA>|<guidB>' (sorted): { verdict, discA, discB,
  overlap } } }`. A pair is an OPEN clash when its narrow verdict is CLASH; UNKNOWN (geometry not resident) is kept and counted apart, never
  called NEW or RESOLVED on its own.
- **Model identity** = `project_metadata.building_name` (else the opened file's name); **version** = sha256 of the opened DB bytes. Runs are
  persisted per model in IndexedDB (`bim_ootb_clash_runs`), the last run per (model, version).
- **On open of a version whose model has a stored run of a DIFFERENT version**, and on the user's "Re-run clashes" in the clash panel: run,
  then classify against the latest stored run of that model: **NEW** (open now, not open before) · **RESOLVED** (open before, not open now —
  including a pair whose element is gone) · **STILL OPEN** (open in both). Keyed by the GlobalId pair only (never row order, never names).
  The rule tolerance is part of the run (`rulesHash`): a run under different rules is compared and the line says `rulesChanged=1`.
- Log `§CLASH-DIFF model= from=<ver12> to=<ver12> new= resolved= still= unknown= rulesChanged= ms=` + one `§CLASH-DIFF-PAIR kind= a= b=`
  per NEW / RESOLVED pair (first 50). **Shown** in the clash panel as three counts with the pairs listed under NEW and RESOLVED (click = the
  existing zoom-to-pair). **Exportable** as BCF topics through `common/bcf_write.js`: one topic per NEW / RESOLVED / STILL OPEN pair, label =
  the class, TopicStatus Open (NEW, STILL OPEN) or Resolved (RESOLVED), the two GlobalIds as Selection, camera = the isometric fallback on the
  pair (model frame).
### Witness — W-CLASH-DIFF (`viewer/tests/witness_clash_diff.js`, log `viewer/tests/logs/w_clash_diff.log`)
Public resident Duplex. v1 = `Duplex_extracted.db` as is. v2 = a copy (temp file, never committed) with `element_transforms` edited for two
elements: X (with no open clash in v1) moved into an element Y of a ruled discipline pair so their boxes overlap by more than the pair's
tolerance; A (with exactly one open clash, A|B, in v1) moved 200 m away. Expected, computed by the witness from the v1 run read on the page
(not from the classifier): NEW = {X|Y} plus nothing else, RESOLVED = {A|B}, STILL OPEN = v1's open set − {A|B}. Claim: the page's
`§CLASH-DIFF` sets equal the expected sets exactly (set equality, not counts). The narrow verdict of X|Y must be CLASH (the move is chosen so
the solids interpenetrate; if the narrow phase says CLEAR the arm is INCONCLUSIVE with the reason, not PASS). Plus: the BCF export of the
diff re-read by `bcf_read.js` gives one topic per classified pair with the right status. RED on main: no `§CLASH-DIFF` line (the feature is
absent). Controls: v2 = v1 (no change) → new=0 resolved=0 (a classifier that calls everything NEW fails).

### C2 RESULT 2026-12-14 (W-CLASH-DIFF, log `viewer/tests/logs/w_clash_diff.log`)
- **Built:** `viewer/clash_versions.js` (lazy row `clashver`): `clashRunAll` (every rule: `_queryClashesPairAll` + `clashNarrow.qualifyRows`), `clashClassify`,
  `clashVersionRerun`, `clashVersionOnOpen`, `clashDiffBcf` (through `common/bcf_write.js`), the `#clash-diff-panel`; **↻ Re-run** in the clash matrix title bar; `main.js`
  checks IndexedDB once on open and loads nothing for a model with no stored run. Version = SHA-256 of the clash-relevant rows (transforms, boxes, geometry hash).
- **main (RED):** `D0 FAIL` — no clash re-run per version exists. **branch:** `VERDICT PASS pass=6 fail=0`: v1 run 528 box rows, 373 open, 18 unjudged (geometry not
  resident: counted apart, never NEW/RESOLVED); v2 (X = an ELEC terminal moved into a wall, A = a beam with one open clash moved 200 m) re-ran BY ITSELF on open:
  **NEW = {X|Y}, RESOLVED = {A|B}, STILL OPEN = 372 = v1's open minus A|B — set-equal to the expectation computed from the v1 run**; X|Y's narrow verdict CLASH; the
  panel shows the counts; the BCF export re-read gives 374 topics, the RESOLVED one with TopicStatus Resolved. Control: v1 against itself new=0 resolved=0.
- **Found while building (fixed in the harness, not in the app):** a witness server that maps only `/buildings/<db>` lets the Viewer's self-heal fetch the LIVE copy of
  the resident instead (its request is `/viewer/buildings/<db>`): measured, a different Duplex (1,119 transform rows against the repo's 1,193). The first runs compared
  that live copy with a local v2 and showed 2 extra NEW / 2 extra RESOLVED pairs that were not clashes of the moves. The same mapping is used by W-BCF-IMPORT and
  W-BCF-ROUNDTRIP (their claims do not depend on which Duplex is loaded, but their "Duplex" is the live one): not chased here.
- Cost measured on Duplex: a whole run 1.0-1.3 s (528 box rows); whole-model time on larger residents not measured in this lane.

### C2.1 — a row click in "Clashes since the last version" frames the pair (2026-12-15 SPEC, follow-up)
**The issue (found by a film take, not by W-CLASH-DIFF):** clicking a NEW / RESOLVED row of `#clash-diff-panel` does not move the camera; the page logs
`§ZOOM_SET_MISS n=2` and nothing else. The C2 build wired the rows to `diff.js` `A.zoomToGuids`, which looks for a `THREE.Mesh` whose `userData.guid` is the GlobalId;
the Viewer draws elements in shared InstancedMesh batches (S232), so no such mesh exists and the lookup finds 0 of 2. STILL OPEN pairs are not listed at all, so they
cannot be clicked. W-CLASH-DIFF never clicked a row (scope-blind on this path).
**Rule:**
- The clash list's own pair view is the ONE owner: `measure.js` `A._flyToClash(idx)` keeps its list part (row index, row highlight, Go there / Reply) and hands the
  pair to **`A._flyToClashPair(c, opts)`**, which tints both elements (`A._elementOverlay` from the DB geometry, the existing red/blue overlap clip when the boxes
  overlap), outlines them and flies the camera. The diff panel calls `A._flyToClashPair` with the stored pair; no second zoom implementation. `diff.js`
  `A.zoomToGuids` is no longer used by the panel.
- **No overlap** (a RESOLVED pair whose elements moved apart, or a clearance clash): both elements are still tinted (whole element, no clip) and the camera frames the
  UNION box of the present elements (target = its centre, distance from its largest side), so both lie in view. With an overlap the flight is unchanged.
- **An element absent in this version** (deleted: RESOLVED "including a pair whose element is gone"): the present one is tinted and framed, and the status line says
  which GlobalId is not in this version; none present → the status line says so and the camera does not move. Never silent (the old `posRows.length < 2 → return`
  was silent for the deep-link and Issues callers too).
- The panel lists STILL OPEN pairs as well (a collapsed `<details>`, so a long list does not push NEW / RESOLVED away); every row class is clickable.
- Go there / Reply stay tied to the clash LIST (they read `A._currentClashes[A._currentClashViewIdx]`); a diff-panel view hides them rather than show a stale clash.
- Log `§CLASH_PAIR_VIEW from=<list|diff-new|diff-resolved|diff-still> a= b= present=<n>/2 missing=<guids|none> sel=<tinted guids> overlap=<0|1> target=x,y,z
  span=<m>` once per view (the selection = the GlobalIds of the tinted overlays, `A._clashHighlights`).
### Witness — W-CLASH-DIFF arm D5/D6 (same file, same log)
v2 additionally DELETES an element D with exactly one open clash D|E in v1 (rows in elements_meta / element_transforms / element_instances / task_elements), so
RESOLVED = {A|B, D|E}. After D4, click (DOM `click()` on `.cd-pair`) one row of each class, wait for the flight, read on the page: the tinted GlobalIds, the camera
target, the NDC of each present element's centre. **D5.<kind>** (new, resolved = A|B moved 200 m, still): the tinted set equals the pair, the camera target lies in the
pair's union box (computed by the witness from the v2 file's rows, mapped by `A.ifc2three`), and both centres project inside the view (|x|,|y| ≤ 1, -1 < z < 1).
**D6** (resolved D|E, D deleted): the status line names D as not in this version, the tinted set = {E}, E's centre in view. RED on main: no row moves the camera
(`§ZOOM_SET_MISS`), STILL OPEN has no row. W-BCF-ROUNDTRIP and the clash witnesses stay green.
### C2.1 RESULT 2026-12-15 (W-CLASH-DIFF, log `viewer/tests/logs/w_clash_diff.log`)
- **Cause (§ line of the witness):** on the X|Y pair, plain meshes carrying the GlobalId = 0, InstancedMesh batches = 31: `zoomToGuids` finds 0 of 2 → `§ZOOM_SET_MISS n=2`.
  Not a GlobalId-vs-fid key mismatch in the data: the GlobalIds are right, the lookup is in the wrong place (per-element meshes do not exist in the batched scene).
- **main (RED):** `VERDICT FAIL pass=6 fail=4` — D5.new / D5.resolved / D6: `sel=[]`, target stays 0,0,0 (outside the union box), `§ZOOM_SET_MISS n=2`; D5.still: no row.
- **branch:** `VERDICT PASS pass=10 fail=0`. D5.new target 4.12,-0.90,0.99 in the box, overlap flight; D5.resolved (A moved 200 m) overlap=0, target 97.85,-0.75,-5.03,
  span 204.36 m, both centres in view (NDC ±0.19/±0.31); D5.still target 0.18,-0.44,0.42; D6 status "Clash pair: <D> is not in this version; showing <E>", sel = {E}, E centred.
- **Found while building (harness):** a headless frame can stall for seconds (measured: no frame between 1.6 s and 4.8 s of a 2 s flight), so the arm waits for the
  camera to reach the target its own `§CLASH_PAIR_VIEW` states before reading; the claim is still judged against the witness's box from the v2 file.
- **Kept green (branch):** W-BCF-ROUNDTRIP PASS 12/0 · W-CLASH-COUNT-AGREE 27 of 27 · W-NL-CLASHLIST PASS 12/0 (it walks `_flyToClash`) · W-CLASH-OPEN-REQUEST PASS 18/0 ·
  W-MOBILE-CLASH-SHEET PASS. W-GO-THERE FAIL 3 of 32 (P1 227/245, P3b, P5): the SAME three on untouched main, run back to back: older and not from this change, not chased here.
  W-CLASH-BOXONLY-HIDE: INCONCLUSIVE (Civil Works model, "frame got detached" while loading in software GL, before any clash code runs).
- **Not chased, stated:** `diff.js` `A.zoomToGuids` has the same blind spot for its other caller, `rule_checklist.js` (Sanity/Egress row multi-select) — not measured here.

---

## C3 — Check a user's IDS file in the app (2026-12-14 SPEC)
### The issue
We check OUR OWN IDS at dev time only (`modeller/tests/witness_ids.js` W-IDS, `ifctester`). A user who receives an IDS from a client cannot
check a model against it in the app (TOP-STUDY row C4).
### Rule
- **`common/ids_check.js`** (pure, UMD): `parse(xmlText) -> {info, specs[]}` through the ONE XML reader (`pdf/invoice_xml.js` `xmlTree`);
  `check(specs, model) -> per specification: applicable[] , per requirement: {facet, verdict:'pass'|'fail'|'not checked', failed:[guid…]}`.
  `model` is an accessor over the opened IFC read by web-ifc (the page's `web-ifc-api-iife.js`): entities by class (with IFC subtype
  handling as ifctester does it: the IDS entity name matches the EXACT class), attributes, property sets (IfcPropertySet + quantity sets,
  type-inherited properties), classification references, materials, aggregation parents.
- **Facets in v1: entity (name + predefinedType), attribute, property, classification.** `simpleValue` and `xs:restriction` (enumeration,
  pattern, bounds, length) on values. **material and partOf: checked only if the facet is the simple form (material presence / value; partOf
  `IFCRELAGGREGATES` with an entity name).** Anything not implemented is reported per requirement as **"not checked"** (counted, shown, never a
  pass). A specification is "pass" only when every requirement was checked and passed; with a not-checked requirement it is "incomplete".
- **UI**: one "Check IDS…" entry (file input `.ids,.xml`) where an IFC model is open; the result panel lists specifications → requirements →
  pass / fail (n failing elements, click = select them) / not checked. Log `§IDS-CHECK file= specs= applicable= reqs= pass= fail= notChecked=`
  + one `§IDS-REQ spec= idx= facet= verdict= failed=` per requirement.
### Witness — W-IDS-APP (`modeller/tests/witness_ids_app.js` or the Viewer's, wherever the IFC is open; log under that app's `tests/logs/`)
Oracle: `ifctester` 0.9.0 (IfcOpenShell 0.9.0, `~/.venvs/dxf2bim-dev`) run at dev time on the SAME IFC + IDS by a helper
(`ids_oracle.py`) that prints per specification its applicable GlobalIds and per requirement its failed GlobalIds. Pairs: (1)
`standards/ids/dxf2bim-evidence-1.ids` on the real shed IFC W-IDS already uses; (2) buildingSMART `IDS_wooden-windows.ids` on its own
`IDS_wooden-windows_IFC.ifc` (committed verbatim under a fixtures folder with `NOTICE.md`: source URL, commit, sha256, CC BY-ND 4.0).
Claim: of the N requirements ifctester judged, X have the SAME verdict and the SAME failed-GlobalId set in the app; every requirement the app
marks "not checked" is listed (never counted as agreement). RED on main: no IDS check exists (INCONCLUSIVE→FAIL: entry absent). Controls:
one property value edited in a copy of the IFC so one requirement fails for one element — both tools must flip that requirement.

### C3 RESULT 2026-12-14 (W-IDS-APP, log `modeller/tests/logs/w_ids_app.log`; oracle ifctester 0.9.0 / IfcOpenShell 0.9.0.post1)
- **Built:** `common/ids_check.js` (pure; facets entity, attribute, property, classification, material, partOf for IFCRELAGGREGATES / IFCRELCONTAINEDINSPATIALSTRUCTURE;
  `ifcVersion` is not filtered, as ifctester's default) + `modeller/ids_check_ui.js` (lazy) + Export ▸ **Check against IDS…**. The model checked is the opened `.ifc`
  (`window.__lastIfcFile`), else the current model as it exports. The second pair is **IDS_wooden-windows** (+ its IFC), buildingSMART `IDS` commit 870f9c4e, committed
  verbatim under `modeller/tests/fixtures/ids/` with NOTICE.md (CC BY-ND 4.0). Pair 1 runs on `IFC/Duplex_ARC.ifc` (the private shed IFC W-IDS uses is not public).
- **main 18198cc7 (RED):** `VERDICT FAIL pass=1 fail=2` (N0 no checker; P1 `window.Bonsai.checkIds` absent).
- **branch:** `VERDICT PASS pass=7 fail=0 inconclusive=0`. N1 Duplex **11 of 11** requirements same verdict + same failing GlobalIds as ifctester, applicable sets 7 of 7;
  N2 wooden windows **27 of 28** same, **1 not checked** (Paneel: `Pset_PlateCommon.ThermalTransmittance` bounds — a value ifctester converts by unit; listed, never a pass),
  0 different, applicable 6 of 6; C1 control (one door's Draairichting edited in a temp copy): both tools flip "Deur" req 1 to fail for the same 1 element. PAGE: P1 the real
  Open ▸ Duplex · ARC.ifc + the real menu row + the real file chooser: 11 of 11 (`§IDS-CHECK … source=opened … ms=170`); P2 wooden windows on the page 27 of 28 + 1 not
  checked; P3 clicking the failing "material" row selected 39 of its 50 failing elements (11 have no mesh in the Modeller: counted in `§IDS-SELECT`).
- **Not checked by design (v1):** unit conversion of measure values, IfcPropertyBounded/List/Table values, partOf without a relation or by group / nest / voids,
  applicability without an entity facet; each is reported per requirement with its reason.

---

## C4 — An author on every change (2026-12-14 SPEC)
### The issue
The op-log (`modeller/kernel_ops.js` `kernel_ops`) has no author column; `user_tag` is `'local'` on every solo row and is overwritten with
`'team'` on every projected team row (`modeller/team_sync.js` rebuild), so even in team mode the history cannot say WHO made an op, although
the comm layer knows it (each envelope is authored by a person, `S.author`). BCF exports write `'BIM OOTB Viewer'` / `'DAGeVu Modeller'`.
### Rule (read only — the identity is the team / relay layer's, never minted here)
- An op's author = the identity the team layer ALREADY carries for it: for a row projected from the comm log, the envelope's author
  (person + display name from the roster / directory the Team panel already reads); for a row made on this device while paired, the
  device's paired person (from `comm_phone`). Shown on each history entry (tooltip + the chip) and written as BCF `CreationAuthor` /
  comment `Author` when known. Unknown → the entry says "author: not recorded" and BCF keeps the app name (honest, never a guess).
- **⛔ Solo mode (not paired)**: there is no identity to read; giving every solo op an author needs a person identity + a signing decision
  that belongs to the team-relay security lane (Rulings that stand; solo signer is a demo key `bonsai_oplog.js:12`). Marked ⛔ here, not
  built: the one question for that lane is "which identity signs a solo op?".
- Nothing in `common/comm/team_keys.js`, `comm_*`, the relay or the trust list is edited. Any new read goes through their exported API.
### Witness — W-AUTHOR (`modeller/tests/witness_author.js`, log `modeller/tests/logs/w_author.log`)
Two paired devices in the existing team-mode test bench (the one W-TEAM-MODELLER uses, local pipe): device P (person "Ana") and Q ("Ben")
each make one op; after both visit, each page's history lists the two ops with authors {Ana, Ben} exactly, matching the envelopes' authors
read from the comm log (oracle = the comm store's own records, not the history). Solo page: every entry says "not recorded" (VACUOUS for
the author claim, stated). RED on main: authors absent.

### C4 RESULT 2026-12-14 — ⛔ solo mode; team mode already carries the author (no code change)
Read before building (code, cited): in TEAM mode every op that crosses the relay is an envelope whose `author` is the signer's key id (`common/comm/comm_envelope.js:88`
`body.author = body.author || signer.kid`); the roster maps key -> person -> name (`common/comm/comm_roster.js:265-266`), and the Modeller's People panel already lists
WHO did WHAT per person from those authors (`modeller/team_sync.js:357` `history(person)` -> `common/comm/team_people.js:124` `historyOf`). So "an author on every change"
is already true for every op a team shares. The gap TOP-STUDY row A8 names is the SOLO op (`kernel_ops` has no author column; `user_tag` is `'local'`; the solo signer is a
demo key, `bonsai_oplog.js:12`). Reading an existing identity cannot close it: a solo device has none. **⛔ the one question for the team-relay security lane: which identity
signs (and so names) a solo op?** Nothing was built for C4; no file of `common/comm/`, the relay or the trust list was opened for writing. W-AUTHOR is not written (it would
judge only the team path, which the People panel already serves: VACUOUS for the gap).

---

## C5 — ISO 19650 status names on BIM Document (2026-12-14 SPEC)
### The issue
`erp/plugins/bim_document.mjs:36` lists the states as a firm's title-block words (Draft / Issued for review / Issued for construction /
Superseded); a client working to ISO 19650 asks for CDE states and the UK suitability codes (TOP-STUDY row H2).
### Rule (CARDINAL twin rule: stored values never change)
- BIM_Document is a plugin table staged as dictionary DATA (not an iDempiere table), but its `DocStatus` uses the framework's codes; the
  STORED values DR / IP / CO / RE, the FSM (`FAMILY.allow`) and every SQL that reads them (`DocStatus='CO'`) are unchanged. Only the
  display (AD_Ref_List.Name of reference 'BIM Document Status', and `FAMILY.labels.status`) changes:
  | code | ISO 19650 state (Guidance Part C Fig. 2) | UK NA suitability (Table NA.1) | display name |
  |---|---|---|---|
  | DR | Work in progress | S0 Initial status | `Work in progress (S0)` |
  | IP | Shared | S3 Suitable for review and comment | `Shared - S3 Suitable for review and comment` |
  | CO | Published | A Authorized and accepted | `Published - A Authorized and accepted` |
  | RE | Archive | (none: the archive is the journal) | `Archive (superseded)` |
  Why these codes: IP is the firm's "Issued for review" = NA S3 "Suitable for review and comment"; CO is "Issued for construction" and
  Guidance Part C §6.1 says such information "should have a Published status code"; the NA's A codes carry a stage number n ("An") which
  BIM_Document does not record, so the display says "A" without inventing n. The firm's old words stay in the AD_Ref_List Description.
- Every place that prints the names reads the list (the AD layer), so no host code changes; W-BIMDOC's chip assertions follow the list
  (read N from the dictionary, not the literal).
### Witness — W-BIMDOC-ISO (`erp/tests/witness_bimdoc_iso.js`, log `erp/tests/logs/w_bimdoc_iso.log`)
Node, the plugin module itself: of the 4 status rows, X carry the display name in the table above, and X of 4 stored values are unchanged
(DR/IP/CO/RE); the FSM `allow` map is byte-identical to main's; every `DocStatus='..'` literal in the plugin is one of the 4 codes. Then
W-BIMDOC (the live page) is re-run: B-2's chip shows the new names and the transitions still persist. RED on main: 0 of 4 ISO names.

### C5 RESULT 2026-12-14 (W-BIMDOC-ISO, log `erp/tests/logs/w_bimdoc_iso.log`)
- main bea946c4 (RED): `S1 NAMES FAIL 0 of 4`, `S3 OLDWORDS FAIL 0 of 4`, S2 / S4 / S5 / R1 PASS -> VERDICT FAIL pass=4 fail=2.
- branch: `VERDICT PASS pass=6 fail=0`: S1 4 of 4 ISO names, S2 4 of 4 stored values unchanged (DR/IP/CO/RE), S3 4 of 4 old words kept in the Description, S4 the FSM
  `allow` map unchanged and `FAMILY.labels.status` = the list names, S5 9 `DocStatus` literals, all within the 4 codes; R1 the judge fed the old names says FAIL.
- W-BIMDOC (live page) re-run on the branch: its chip checks now read the names from the plugin's `STATES` (no literal). B-2 shows the chips `Work in progress (S0)`,
  `Shared - S3 Suitable for review and comment`, `Published - A Authorized and accepted`; C-1 `Archive (superseded)`. Its other non-PASS arms are the SAME on main bea946c4
  (run 2026-12-14, before any change): B-2 "phase Generate Order" FAIL, B-3 INCONCLUSIVE, R-9 FAIL, FILM order FAIL / NOT-BUILT — pre-existing, not touched by C5.
- Display only: `erp/plugins/bim_document.mjs` STATES carries [code, ISO display, old word]; the AD_Ref_List Name is the display, its Description the old word; the
  reference's own Description names the source. `erp/sw.js` CACHE_VERSION v1238 -> v1239.


---

## C6 — A "two locks" badge per device in the team list (owner 2026-12-14 "Yes put that 2 badge in"; queued by the coordinator after C1–C5)
Lane: the post-quantum thread is bim-compiler `prompts/ERPSecurity.md` §31–§35 (that file is the lane's own log; this bim-ootb spec holds the display slice, pointer there).
### The issue
Keys are never shown (bim-compiler `docs/PostQuantumSecurity.md`: "Nothing changes on screen"), so a user cannot see that a device's key grant is locked twice
(ML-KEM + ECDH, §31/§35) or still classical (a device enrolled before §31; a key period granted before its KEMKEY, the guide's limit 2).
### Rule — DISPLAY ONLY
- `common/comm/team_locks.js` (new, pure): `locksOf(roster, {selfKid})` reads the roster the store ALREADY folded (`devices[kid].kem`, `grants[]` of the current
  `epoch`, `revokes`, `holdersAll`, `persons[].hist` for the admin flag) and, per device, the lock structure of its CURRENT key period grant as stored:
  ML-KEM ciphertext of the device key's size -> "2 locks · ML-KEM-1024 + ECDH" / "2 locks · ML-KEM-768"; no ciphertext -> "1 lock (classical) — upgrades on next
  visit" (no ML-KEM key) or "1 lock (classical) — … a new key period locks it twice" (key published after the grant); a size that does not match, or no grant -> "not checked"
  with the reason. Admin only: "start a new key period to lock new data twice" when the current period has a classical grant to a device that has a key.
- The hosts' `pairState()` (erp/team_sync.js, modeller/team_sync.js) attach `st.locks` + `§PQ_BADGE` (logged on change); `common/comm/team_panel.js` lists the devices.
- NOT touched: key generation, grants, signing, the relay, the trust list, any `comm_*` file or crypto path. Wording: "2 locks", never "quantum-safe" (ERPSecurity Limits).
- Not in this slice: the closed-books line "sealed ×2 (ECDSA + SLH-DSA)" on the period list (`erp/erp_pq_seal.js verifySeals` needs a pinned key to say OK; open item).
### Witness W-PQ-BADGE (`common/tests/witness_pq_badge.js`, log `common/tests/logs/w_pq_badge.log`)
Real engine, 5 devices (founder + new ML-KEM-1024 + old ML-KEM-768 + none + one that publishes its key after its grant). Oracle = the KEYGRANT envelopes read from the
store's op table, not the roster. B1 badge == stored grant for X of N; B3 admin note to the admin only; F1 falsifier: the ML-KEM part stripped from one grant -> 1 lock;
B4 after `pqRotate` the upgraded device's new grant is 1024 and its badge says 2 locks.
### C6 RESULT 2026-12-14
- main (RED): `§PQB-VERDICT FAIL judged=1 fails=1` (no badge module). branch: **`§PQB-VERDICT PASS judged=4 fails=0`**: B1 **5 of 5** devices (founder 1024, new 1024,
  old 768, none -> classical, key-after-grant -> classical with the admin note), F1 the stripped grant drops to 1 lock, B4 epoch 2 -> 2 locks.
- Unchanged and green afterwards (logs read): W-PQ-KEMKEY PASS judged=5 mutants 2/2; W-PQ (keygrant) PASS judged=11 mutants 2/2; join 12/0; opaque 17/0; rotation 6/0;
  relay_metadata FAIL 3 of 7 = its documented expected FAILs (C1, C2, C4 "are what D-1 must fix"), same rows as the lane log.
- Not witnessed: the panel rendering in a live team-mode page (the display reads `st.locks`; a page bench with two paired devices was not run here).
