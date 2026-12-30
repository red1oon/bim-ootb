# ⚠ DO NOT REMOVE — SPEC: BCF IMPORT (a consultant's issues come back in). Witness: viewer/tests/witness_bcf_import.js (W-BCF-IMPORT)
# Scope: common/bcf_read.js (pure reader) · viewer/bcf_import.js (lazy glue) · viewer/issues.js (card + click) · viewer/bcf_export.js (frame fix)
#        · viewer/universal_history.js ('cam' field takes an optional fov) · viewer/main.js (lazy row) · viewer/viewer.html (button) · i18n batch · fixtures.
# Read the log after every run (viewer/tests/logs/w_bcf_import.log): the §W-BCF-IMPORT lines are the result, the exit code is not.
# INCONCLUSIVE, never PASS, when nothing was judged (no Duplex DB, no fixture, no topic, no page).

## 2026-12-11 — SPEC (written before the code)

### The issue
Both apps EXPORT BCF 2.1 only (`viewer/bcf_export.js`, `modeller/bcf_export.js`, each header "EXPORT-ONLY";
W-E2E-BCF). A consultant's issues therefore cannot come back in.

### What is already there (one owner per responsibility, reused, never a second copy)
| Question | Owner (file) | Used how |
|---|---|---|
| unzip (STORE + DEFLATE, CRC-checked, refuses a damaged zip) | `erp/ad_attachment.js` `zipParse` (already lazy in the Viewer, row `reply`) | at call time |
| XML to a tree (the ONE reader, W-XML-DROP N3) | `pdf/invoice_xml.js` `xmlTree` (UMD, node + browser) | at call time |
| where issues live | `viewer/issues.js` IndexedDB `bim_ootb_issues`/`issues`, `_getAllIssues`, `_renderIssueList`, `_showIssueDetail` | an imported topic is ONE row of that store, `kind:'bcf'` |
| camera restore | `viewer/universal_history.js` HistoryTap field `cam` (`HistoryTap.applyView({cam:{p,t}})`) | the click calls applyView; the field gains an optional `f` (fov) |
| selection | `viewer/nf_panel_search.js` `A.focusElement(guids,{frame:false})` (state `A.focusedGuids`) / `A.clearFocusElement` | the click calls it |
| visibility (isolate / hide) | `viewer/panels.js` `A.filterByGuids(set|null)` (state `A.activeGuidFilter`) | the click calls it |
| IFC <-> three.js frame | `viewer/scene.js` `A.ifc2three` / `A.three2ifc` | positions AND directions (a direction = the difference of two converted points: the maps are affine) |

### Frame (a contradiction found while reading, fixed here)
BCF coordinates are the model's world coordinates (IFC, Z up, metres). `viewer/bcf_export.js` wrote the issue's
`camera_pos`/`camera_target` as stored by `clash_snag.js`, i.e. three.js scene space (Y up, minus `A.modelOffset`), while
declaring `CameraUpVector (0,0,1)`. A file it wrote put the camera in the wrong place in any other tool, and could never
agree with a third-party file. Fix: the export converts with `A.three2ifc` (the persisted-in-IFC-space rule of scene.js).
Its isometric fallback queried `element_transforms(cx,cy,cz)`, columns that do not exist (`center_x/y/z`): fixed to the real names.
`modeller/bcf_export.js` also writes raw three.js coordinates (W-E2E-BCF B4 asserts exactly that): NOT changed here (the
Modeller's scene frame is its own question); reported, not fixed. The Modeller has no issue store, so the import UI is the Viewer's.

### The reader — `common/bcf_read.js` (pure, UMD, `window.BcfRead` / `module.exports`)
`read(entries)` with `entries = [{name, data:Uint8Array}]` (what `zipParse` returns) ->
`{ version, topics:[Topic], problems:[{name, why}] }`. Reads BCF 2.0, 2.1 and 3.0:
- Topic folder = the folder of each `*/markup.bcf`. `Topic@Guid`, `@TopicType`, `@TopicStatus`, `Title`, `Priority`, `CreationDate`,
  `CreationAuthor`, `ModifiedDate`, `ModifiedAuthor`, `AssignedTo`, `DueDate`, `Description`, `Labels` (2.1: repeated `<Labels>text`; 3.0 and our
  own export: `<Labels><Label>`). Leaf text is kept exactly as written (entities decoded), never trimmed or guessed.
- Comments: 2.1 `Markup/Comment`, 3.0 `Topic/Comments/Comment`; each `{guid, date, author, text, viewpointGuid, modifiedDate, modifiedAuthor}`, file order.
- Viewpoints: 2.1 repeated `Markup/Viewpoints` (each with `Viewpoint`, `Snapshot`, `Index`); 3.0 `Topic/Viewpoints/ViewPoint`. A 2.0 topic with no
  reference but a `viewpoint.bcfv` / `snapshot.png` in its folder uses those (the 2.0 default names).
- Each `.bcfv`: `PerspectiveCamera` (`CameraViewPoint`, `CameraDirection`, `CameraUpVector`, `FieldOfView`, 3.0 `AspectRatio`) or
  `OrthogonalCamera` (`ViewToWorldScale` instead of the fov). A camera with a missing or non-numeric coordinate is `null` + a problem line, never zero.
  Selection = `Components/Selection/Component@IfcGuid`; visibility = `Components/Visibility@DefaultVisibility` (default true) + `Exceptions/Component@IfcGuid`;
  2.0 `Components/Component@Selected/@Visible` read into the same two lists.
- Primary viewpoint (the one a click restores): the reference whose file is `viewpoint.bcfv`; else the lowest `Index`; else the first in the markup.
  The topic's snapshot = the primary viewpoint's snapshot entry (bytes + `image/png`|`image/jpeg` from its extension); none = null.
- Nothing is defaulted: an absent field is `null` (an absent list is `[]`).
`resolve(guids, have)` -> `{resolved:[], unresolved:[]}`: exact string equality against the open building's `elements_meta.guid` only.
No case folding, no prefix match, no "nearest": a GUID that is not there is UNRESOLVED and counted.

### The Viewer glue — `viewer/bcf_import.js` (lazy row `bcfimport`; never at boot)
- Entry: the Issues toolbar button "Import BCF" (next to Export BCF) opens a file input (`.bcf,.bcfzip`). Refuses a file over 64 MB (PERF BUDGET) and a damaged zip, with the reason on the status line.
- `A.importBcfBytes(u8, name)`: zipParse -> read -> per topic resolve its primary viewpoint's selection and visibility exceptions against the open building
  (`SELECT guid FROM elements_meta WHERE guid IN (...)`, chunks of 500), then write ONE issue row per topic (`kind:'bcf'`): `bcf` = the topic as read, plus
  the fields the list already shows (`timestamp` = CreationDate, `notes` = Description, `element_guid/class/name/storey/discipline` = the first RESOLVED selected
  element's own row, `building` = the open building, `status` 'fixed' for BCF Closed/Resolved else 'open', `jpeg_blob` = the snapshot). A topic already imported
  for this building (same Topic Guid) is REPLACED (same row id), never duplicated.
- Log: `§BCF_IMPORT file= version= topics= comments= viewpoints= persp= ortho= nocam= snapshots= sel=<total> sel_resolved= sel_unresolved= vis_exc= vis_exc_resolved= problems= replaced=`,
  one `§BCF_IMPORT_UNRESOLVED topic= guid=` per unresolved GUID (first 50, then a count), one `§BCF_IMPORT_PROBLEM` per problem.
- `A.bcfRestoreIssue(iss)` (the card click, through `_showIssueDetail`): visibility first (`DefaultVisibility=false` -> `filterByGuids(resolved exceptions)`;
  true with resolved exceptions -> `filterByGuids(all guids minus them)`; otherwise clear an active filter). `DefaultVisibility=false` whose exceptions ALL fail to
  resolve is NOT applied (it would hide the whole building because the file names another model): logged `vis=skipped_unresolved`. Then selection (`focusElement(resolved, {frame:false})`, or
  `clearFocusElement` when nothing resolves), then the camera through `HistoryTap.applyView({cam:{p, t, f}})`: `p = ifc2three(CameraViewPoint)`, direction =
  `ifc2three(P+D) - ifc2three(P)`, `f` = FieldOfView (perspective). CameraUpVector is not applied: the Viewer's orbit camera has no roll (its up axis stays). The orbit pivot `t = p + dir * dist`: BCF carries no pivot, so dist = the projection on the view ray of the
  resolved selection's centre (element_transforms, IFC), else of the building's centre, when that projection is > 0.1 m; else 1 m (logged `pivot=fallback`).
  Orthogonal: the Viewer's camera is perspective (the only orthographic camera is the 2D grid views' own mode), so the eye and direction are restored and the
  pivot is put where the perspective frustum is as tall as the BCF view: dist = ViewToWorldScale / (2 tan(fov/2)) (`pivot=ortho_scale`). Logged:
  `§BCF_RESTORE topic= cam=persp|ortho pos_ifc= dir_ifc= fov= pivot= dist= sel=<resolved>/<total> vis=<default>:<resolved exc>/<exc>`.

### Witness design — W-BCF-IMPORT (`viewer/tests/witness_bcf_import.js`)
Node arms run the REAL modules (bcf_export.js in a vm with a stand-in A, modeller/bcf_export.js via require, zipParse, xmlTree, bcf_read.js); Duplex = the public
resident `buildings/Duplex_extracted.db` (worktree, else `~/bim-ootb/buildings`, env BLD_DIR) read with sql.js. No Duplex DB -> INCONCLUSIVE.
- **RT (round trip, own export -> import).** Viewer: 3 issues on real Duplex GUIDs (a Resolved clash with a note + snapshot, an Accepted clash, a site note with no
  camera of its own -> the isometric fallback); Modeller: one `buildBcfzip` topic with 2 components (one with no IfcGuid, which must not appear). Per topic N = 7 fields:
  title, status, author, date, comments, camera (position <= 1 mm AND direction <= 0.01 deg; the expected IFC camera is computed by the witness from the issue's own
  three.js numbers with the scene.js formula, not taken from the exporter), component GUID set. Claim: X of N equal for every topic. Also: snapshot bytes equal.
- **TP (third-party).** buildingSMART BCF-XML `Test Cases/v2.1/Markup/MaximumInformation/MaximumInformation.bcf` (2 topics, 4 comments, 3 viewpoints, visibility
  exceptions) and `Test Cases/v2.1/Visualization/OrthogonalCamera/OrthogonalCamera.bcf`, commit bc48611d, written by the iabi.BCF library (not us). Licence: CC BY-ND 4.0
  (c) buildingSMART International Ltd. — verbatim redistribution with attribution is allowed, so the two files are committed UNMODIFIED under
  `viewer/tests/fixtures/bcf/` with `NOTICE.md`; sha256 checked before use (a changed fixture = INCONCLUSIVE). The oracle is independent of the reader: Info-ZIP `unzip -Z1/-p`
  + plain text counts (`<Comment Guid=`, `Viewpoint>` references, `IfcGuid="…"` inside `<Selection>` / `<Exceptions>`, the camera element name). Claims: X of N topics parsed
  with title/author/date, comment count, viewpoint count, camera kind and numbers (<= 1e-9), selection and exception GUID sets, snapshot byte length equal to the oracle;
  resolved against Duplex = |set ∩ Duplex guids| computed independently (expect 0: a different model; every one is reported UNRESOLVED, none matched).
- **RED (controls; each must turn its claim red, else the witness FAILS).** R1 one `<Comment>` removed from one exported markup (re-zipped with the exporter's own
  zipStore) -> RT comments field red. R2 `CameraViewPoint/X` moved by 2 mm -> RT camera field red. R3 a third-party GUID added to the Duplex set (a fake match) -> TP
  resolution claim red.
- **PAGE (end of chain).** Real `viewer/viewer.html?db=buildings/Duplex_extracted.db`, headless chromium with swiftshader (as e2e_harness.js), under the shared
  browser lock. One issue with a known camera (three.js numbers) and two real Duplex GUIDs is exported by the real `APP.exportBcf`, the store is cleared, the file is
  given to the real `#issues-import-bcf-file` input, the Issues panel is opened and the imported card is CLICKED (DOM click). Read from page state as numbers:
  `APP.camera.position` vs the original camera (<= 1 mm), view direction vs the original (<= 0.01 deg), `APP.focusedGuids` == the two GUIDs, the stored row's
  title/status/comments/snapshot size. Then the third-party MaximumInformation.bcf: the log reports sel_resolved=0 of its 5 selected GUIDs; clicking its card puts
  the camera at the BCF numbers (read back with `APP.three2ifc`, <= 1 mm) with nothing selected. No screenshot anywhere.

## 2026-12-11 — RESULT (W-BCF-IMPORT, log viewer/tests/logs/w_bcf_import.log; run under the shared browser lock)
`§W-BCF-IMPORT VERDICT PASS pass=15 fail=0 inconclusive=0`
- RT1 viewer export -> import: **21 of 21** fields equal over 3 topics (Resolved / Closed / Open; a comment with `<b>&amp;</b>` and a newline; the isometric fallback camera 0.0004 mm).
- RT2 modeller export -> import: **7 of 7** (the component with no IfcGuid is not invented). RT3 snapshot bytes equal (viewer 1 of 1, modeller).
- TP MaximumInformation.bcf **2 of 2** topics, every field equal to the Info-ZIP oracle (4 comments, 3 viewpoints, primary = Index 0, 5 selected + 5 exceptions);
  OrthogonalCamera.bcf **1 of 1** (orthogonal, 0,0,100). TP-RES **0 of 7** third-party GUIDs resolved in Duplex, 7 UNRESOLVED (independent intersection 0).
- RED R1 comment dropped -> 20 of 21 (comments red) · R2 camera +2 mm -> 20 of 21 (camera red, 2.0000 mm) · R3 match-everything resolver -> 7 "resolved" vs 0: all three turned red.
- PAGE (real viewer.html, Duplex, real file input + real card click): P1 import `topics=1 sel=2 sel_resolved=2`; P2 camera back **0.0003 mm / 2.78e-5 deg** after being moved
  10.05 m away, fov 60; P3 `focusedGuids` = the 2 walls; P4 stored row title/status/author/date/comment/snapshot equal; P5 third-party `sel=5 sel_resolved=0 sel_unresolved=5
  vis_exc=5 vis_exc_resolved=0`, 10 UNRESOLVED lines; P6 click -> camera at the file's numbers **0.0000 mm** (three2ifc read-back), nothing selected, `vis=false:0/5:skipped_unresolved`.
- Regressions green: poc_bcf_export 20/20, W-LAZY-ROWS PASS, W-ISSUES-EMPTY-ROUTE PASS, W-VIEWER-EXPORT-MENU 15 of 15. `gen_manifest --check` verdict=PASS (unreviewed=0, review_sha=same: no order-forcing edge).
- Not done here (follow-ups): re-EXPORT of an imported topic keeps the Viewer's own title/comment shape (bcf_export.js `_issueToTopic` knows nothing of `kind:'bcf'`);
  the Modeller's export still writes three.js coordinates (see "Frame"); BCF Coloring, ClippingPlanes, Lines and Bitmaps are read by nobody.
