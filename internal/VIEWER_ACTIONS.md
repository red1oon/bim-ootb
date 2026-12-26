# Viewer actions — generated inventory

> **Generated. Do not hand-edit.** `node scripts/gen_viewer_actions.js`
> Spec: bim-compiler `prompts/NEURO_SYMBOLIC_ORDER_CONTRACT.md` §19.1 (W-VIEWER-ACTIONS). Witness: `tests/witness_viewer_actions.js`.

Every key and pill button a person can press in the Viewer, from the app's own tables, the functions each calls, and a harm class by rule. The denominator for "X of N Viewer actions are offered as verbs" (§19.0). A **view** row means no gpu/writes/leaves callee was found at the handler's top level; it never means safe.

| | |
|---|---:|
| entry points (N_entry) | 103 |
| — `_shortcuts` keys (viewer/scene.js) | 35 |
| — direct keydown branches | 20 |
| — pill entries incl. long-press (viewer/panels.js `_actions`) | 48 |
| distinct actions (N_actions) | 66 |
| actions offered as verbs (X) | 1 |
| verbs offered (viewer/tools/viewer_verbs.js) | 2 |
| class view | 76 |
| class leaves | 10 |
| class writes | 11 |
| class gpu | 6 |
| callees with no definition (PHANTOM) | 0 |
| pill key conflicts | 0 |
| keydown listener files (scanned 4, excluded 12, unaccounted 5) | 21 |

**Rules:** a key row joins a pill's action when the pill shows that key and they share a callee, or the pill delegates to that key; otherwise it is its own action. Class = the highest of its callees in the CLASS table of the generator (gpu > writes > leaves > view), each callee cited there. Out of N: keys inside a focused panel (Tab, Space, PageUp/Down, Enter, typeahead) and the listeners excluded below.

## Entry points

| # | source | key | pill | label (the app's own words) | calls → defined at | class | basis | verb |
|---:|---|---|---|---|---|---|---|---|
| 1 | `viewer/scene.js:2842` | `+` |  | zoom in | `_zoomStep` `viewer/scene.js:2604` | view | no gpu/writes/leaves callee found |  |
| 2 | `viewer/scene.js:2843` | `-` |  | zoom out | `_zoomStep` `viewer/scene.js:2604` | view | no gpu/writes/leaves callee found |  |
| 3 | `viewer/scene.js:2844` | `2` |  |  | `open2DPlans` `viewer/main.js:398` | view | no gpu/writes/leaves callee found |  |
| 4 | `viewer/scene.js:2850` | `x` |  | Section Cut *(pill section)* | `A.toggleSection` `viewer/tools.js:506` | view | no gpu/writes/leaves callee found |  |
| 5 | `viewer/scene.js:2861` | `4` |  | 4D / 5D *(pill report)* | `A.export4D5D` `viewer/tools.js:614` | leaves | A.export4D5D: opens boq_charts.html in a new tab (tools.js A.export4D5D, window.open) |  |
| 6 | `viewer/scene.js:2862` | `f` |  | Find / Navigate *(pill find)* | `A.openFindPanel` `viewer/main.js:305`<br>`A.loadNavigate` `viewer/main.js:157` | view | no gpu/writes/leaves callee found | viewer_counts, viewer_clashes |
| 7 | `viewer/scene.js:2863` | `j` |  | Road standards *(pill roadstd)* | `A._pillRun` `viewer/scene.js:2839` | view | no gpu/writes/leaves callee found |  |
| 8 | `viewer/scene.js:2864` | `p` |  | Palette *(pill palette)* | `toggleSunglass` `viewer/tools.js:699` | view | no gpu/writes/leaves callee found |  |
| 9 | `viewer/scene.js:2865` | `t` |  | Time Machine *(pill tm)* | `A._pillRun` `viewer/scene.js:2839` | view | no gpu/writes/leaves callee found |  |
| 10 | `viewer/scene.js:2866` | `z` |  | Page History *(pill docHist)* | `UniversalHistory.toggleOpen` `viewer/universal_history.js:447` | view | no gpu/writes/leaves callee found |  |
| 11 | `viewer/scene.js:2867` | `w` |  | World History *(pill worldhist)* | `WholeHistory.toggleOpen` `common/whole_history.js:424` | view | no gpu/writes/leaves callee found |  |
| 12 | `viewer/scene.js:2868` | `l` |  | Fly Tour *(pill fly)* | `toggleFlyAround` `viewer/tour.js:8` | view | no gpu/writes/leaves callee found |  |
| 13 | `viewer/scene.js:2869` | `o` |  | Nav LOD (large bldgs) *(pill dlodnav)* | `toggleDlodNav` `viewer/dlod_nav.js:1999` | view | no gpu/writes/leaves callee found |  |
| 14 | `viewer/scene.js:2870` | `v` |  | Sound FX *(pill audio)* | `A._pillRun` `viewer/scene.js:2839` | view | no gpu/writes/leaves callee found |  |
| 15 | `viewer/scene.js:2871` | `s` |  |  | `A.screenshot` `viewer/tools.js:632` | writes | A.screenshot: downloads a PNG to the user's disk (tools.js A.screenshot, link.download) |  |
| 16 | `viewer/scene.js:2872` | `n` |  | Night *(pill night)* | `toggleNightMode` `viewer/tools.js:2131` | view | no gpu/writes/leaves callee found |  |
| 17 | `viewer/scene.js:2873` | `b` |  | Background *(pill background)* | `toggleBackground` `viewer/tools.js:1208` | view | no gpu/writes/leaves callee found |  |
| 18 | `viewer/scene.js:2874` | `i` |  | Issues *(pill issues)* | `toggleIssues` `viewer/issues.js:268` | view | no gpu/writes/leaves callee found |  |
| 19 | `viewer/scene.js:2875` | `h` |  | Shadow + Ground *(pill shadow)* | `toggleShadow` `viewer/tools.js:1052` | view | no gpu/writes/leaves callee found |  |
| 20 | `viewer/scene.js:2876` | `c` |  | Clash Matrix *(pill clash)* | `_blurPanel` `viewer/scene.js:3693`<br>`A._loadClashRules` `viewer/measure.js:20` | view | no gpu/writes/leaves callee found |  |
| 21 | `viewer/scene.js:3039` | `m` |  | Measure *(pill measure)* | `A.toggleMeasure` `viewer/measure.js:1117` | view | no gpu/writes/leaves callee found |  |
| 22 | `viewer/scene.js:3053` | `r` |  | Road report *(pill roadreport)* | `A.isCivilModel` `viewer/streaming.js:337`<br>`A.toggleRoadReport` `viewer/road_report.js:153`<br>`_cycleRoom` `viewer/scene.js:2767` | view | no gpu/writes/leaves callee found |  |
| 23 | `viewer/scene.js:3054` | `a` |  | Reset Camera *(pill cam-reset)* | `resetCamOrbit` `viewer/precision_cam.js:286` | view | no gpu/writes/leaves callee found |  |
| 24 | `viewer/scene.js:3055` | `q` |  | Auto-Pivot *(pill cam-pivot)* | `toggleCamPivot` `viewer/precision_cam.js:344` | view | no gpu/writes/leaves callee found |  |
| 25 | `viewer/scene.js:3056` | `Ctrl+S` |  | Export *(pill save)* | `A.saveModelDb` `viewer/scene.js:1040` | writes | A.saveModelDb: writes a .db file (pill save: "Save the open building to a .db file") |  |
| 26 | `viewer/scene.js:3057` | `Ctrl+O` |  | Open Building *(pill open)* | `A.openModelDb` `viewer/scene.js:1782` | leaves | A.openModelDb: native Open dialog, replaces the current scene (pill open) |  |
| 27 | `viewer/scene.js:3058` | `=` |  | Settings *(pill settings)* | `_openSettingsPanel` `viewer/panels.js:1984` | view | no gpu/writes/leaves callee found |  |
| 28 | `viewer/scene.js:3063` | `/` |  | Share *(pill share)* | `A.quickShare` `viewer/share.js:636` | leaves | A.quickShare: native share sheet / clipboard (share.js A.quickShare) |  |
| 29 | `viewer/scene.js:3067` | `'` |  |  | `A.toggleHoverName` `viewer/hover_name.js:198` | view | no gpu/writes/leaves callee found |  |
| 30 | `viewer/scene.js:3068` | `.` |  | §S281 P2: ⋯ toggle — prefer the live mobile pill, fall back to legacy overflow | `toggleMobilePill` `viewer/panels.js:2591`<br>`toggleOverflow` `viewer/panels.js:1284` | view | no gpu/writes/leaves callee found |  |
| 31 | `viewer/scene.js:3072` | `y` |  | Sanity *(pill sanity)* | `A._pillRun` `viewer/scene.js:2839` | view | no gpu/writes/leaves callee found |  |
| 32 | `viewer/scene.js:3073` | `e` |  | Egress *(pill egress)* | `A._pillRun` `viewer/scene.js:2839` | view | no gpu/writes/leaves callee found |  |
| 33 | `viewer/scene.js:3074` | `d` |  | Role View *(pill roleFilter)* | `A._pillRun` `viewer/scene.js:2839` | view | no gpu/writes/leaves callee found |  |
| 34 | `viewer/scene.js:3075` | `u` |  | Earthworks *(pill ew)* | `A._pillRun` `viewer/scene.js:2839` | view | no gpu/writes/leaves callee found |  |
| 35 | `viewer/scene.js:3076` | `k` |  | Roadworks *(pill rw)* | `A._pillRun` `viewer/scene.js:2839` | view | no gpu/writes/leaves callee found |  |
| 36 | `viewer/scene.js:3767` | `Alt+Z` |  | X-Ray / Bbox *(pill xray)* | `A.cycleXrayBboxMode` `viewer/tools.js:454`<br>`S` `common/comm/comm_opaque_pipe.js:25` | view | no gpu/writes/leaves callee found |  |
| 37 | `viewer/scene.js:3770` | `Alt+S` |  |  | `A.toggleStillRefineUI` `viewer/fx_still_refine.js:1359`<br>`A.toggleStillRefine` `viewer/fx_still_refine.js:1279` | gpu | A.toggleStillRefineUI: Alt+S still: progressive TAA supersample (scene.js Alt+S comment); §19.0 item 4; A.toggleStillRefine: Alt+S still fallback, same pass |  |
| 38 | `viewer/scene.js:3772` | `Alt+G` |  | GI Preview (AO) *(pill gi-preview)* | `A.toggleGIPreview` `viewer/effects_gi_poc.js:15` | gpu | A.toggleGIPreview: panels.js gi-preview: extra full-res GPU render targets |  |
| 39 | `viewer/scene.js:3773` | `Alt+J` |  |  | `A.toggleSSGIPreview` `viewer/effects_gi_poc.js:487` | gpu | A.toggleSSGIPreview: Alt+J SSGI spike, same GPU class as Alt+G |  |
| 40 | `viewer/scene.js:3778` | `Alt+C` |  |  | `A.startMaxQualityOrbit` `viewer/maxq_start.js:2707`<br>`A.startCinemaOrbit` `viewer/fx_cinema_orbit.js:339` | gpu | A.startMaxQualityOrbit: Alt+C MaxQ movie bake; §19.0 item 4; A.startCinemaOrbit: Alt+C fallback, same bake |  |
| 41 | `viewer/scene.js:3781` | `Alt+P` |  |  | `A.togglePopulate` `viewer/fx_props_staffage.js:1624` | view | no gpu/writes/leaves callee found |  |
| 42 | `viewer/scene.js:3782` | `F1` |  | Help *(pill help)* | `showCommandPalette` `viewer/scene.js:3165` | view | no gpu/writes/leaves callee found |  |
| 43 | `viewer/scene.js:3783` | `F11` |  | Fullscreen *(pill fullscreen)* | `A.toggleFullscreen` `viewer/tools.js:654` | leaves | A.toggleFullscreen: needs a user gesture (tools.js §FULLSCREEN) |  |
| 44 | `viewer/scene.js:3786` | `Ctrl+S` |  | Export *(pill save)* | `A.saveModelDb` `viewer/scene.js:1040` | writes | A.saveModelDb: writes a .db file (pill save: "Save the open building to a .db file") |  |
| 45 | `viewer/scene.js:3787` | `Ctrl+O` |  | Open Building *(pill open)* | `A.openModelDb` `viewer/scene.js:1782` | leaves | A.openModelDb: native Open dialog, replaces the current scene (pill open) |  |
| 46 | `viewer/scene.js:3794` | `Backspace` |  |  | `UniversalHistory.open` `viewer/universal_history.js:447`<br>`UniversalHistory.undo` `viewer/universal_history.js:447`<br>`_doSceneUndo` `viewer/scene.js:3959` | writes | UniversalHistory.undo: steps the model's edit history back; _doSceneUndo: legacy scene undo |  |
| 47 | `viewer/scene.js:3800` | `\` |  |  | `UniversalHistory.open` `viewer/universal_history.js:447`<br>`UniversalHistory.redo` `viewer/universal_history.js:447`<br>`_doSceneRedo` `viewer/scene.js:3971` | writes | UniversalHistory.redo: steps the model's edit history forward; _doSceneRedo: legacy scene redo |  |
| 48 | `viewer/scene.js:3849` | `Home` |  |  | `_homeResetAndFrame` `viewer/scene.js:2831` | view | no gpu/writes/leaves callee found |  |
| 49 | `viewer/scene.js:3874` | `?` |  |  | `showCommandPalette` `viewer/scene.js:3165` | view | no gpu/writes/leaves callee found |  |
| 50 | `viewer/scene.js:3875` | `Escape` |  |  | `toggleMobilePill` `viewer/panels.js:2591` | view | no gpu/writes/leaves callee found |  |
| 51 | `viewer/gi_still.js:1226` | `Alt+S` |  |  | `giSupported` `viewer/gi_still.js:1216`<br>`plainStill` `viewer/gi_still.js:1422` | gpu | giSupported: gi_still.js Alt+S: gates the WebGPU light-bounce pass rendered after the still (§GI_LIVE) |  |
| 52 | `viewer/gi_still.js:1242` | `Alt+Shift+S` |  |  | `release` `viewer/gi_still.js:180`<br>`toast` `viewer/gi_still.js:64` | view | no gpu/writes/leaves callee found |  |
| 53 | `viewer/precision_cam.js:182` | `CapsLock` |  | Precision (Fine) *(pill precision)* | `toggleFine` `viewer/precision_cam.js:50` | view | no gpu/writes/leaves callee found |  |
| 54 | `common/history_bar.js:845` | `Ctrl+Z` |  |  | `open` `common/history_bar.js:579`<br>`undo` `common/history_bar.js:247` | writes | undo: history_bar.js undo |  |
| 55 | `common/history_bar.js:846` | `Ctrl+Shift+Z / Ctrl+Y` |  |  | `open` `common/history_bar.js:579`<br>`redo` `common/history_bar.js:259` | writes | redo: history_bar.js redo |  |
| 56 | `viewer/panels.js:1441` | `Ctrl+S` | `save` | Export — Building (.db): same as Save Building, Ctrl+S · IFC (whole building): an .ifc file for other BIM tools · BCF (issues): saved issues as a .bcfzip, greyed until one exists · Schedule (MSP / PMXML / XER): the work schedule for MS Project or Primavera P6, greyed until the Time Machine has made one · 5D cost: a cost workbook (.xlsx) from the 4D/5D page | `A.openExportMenu` `viewer/export_menu.js:110`<br>`A.saveModelDb` `viewer/scene.js:1040` | writes | A.saveModelDb: writes a .db file (pill save: "Save the open building to a .db file") |  |
| 57 | `viewer/panels.js:1445` |  | `lod400` | LOD400 Upgrade — Weld duplicate vertices + smooth curved surfaces · Same triangles, area and size; fewer vertices · Counted, logged; Save to keep it | `LOD400.openPanel` `viewer/lod400_upgrade.js:91` | writes | LOD400.openPanel: welds + smooths the open building's geometry tables (pill lod400) |  |
| 58 | `viewer/panels.js:1448` | `Ctrl+O` | `open` | Open Building — Open a saved .db file · Native Open… dialog · Replaces the current scene | `A.openModelDb` `viewer/scene.js:1782` | leaves | A.openModelDb: native Open dialog, replaces the current scene (pill open) |  |
| 59 | `viewer/panels.js:1454` | `f` | `find` | Find / Navigate — Search by name/class · Filter by storey/type · Voice search (mic) · Navigate to element | `A.openFindPanel` `viewer/main.js:305` | view | no gpu/writes/leaves callee found | viewer_counts, viewer_clashes |
| 60 | `viewer/panels.js:1460` | `d` | `roleFilter` | Role View — Cycle a profession preset (Plumber/Electrician/ACMV/Structural/Cleaner) · Filters the 3D scene + Outliner to that role's disciplines · Convenience filter only — not access control | `A.cycleRoleFilter` `viewer/panels.js:1122` | view | no gpu/writes/leaves callee found |  |
| 61 | `viewer/panels.js:1465` |  | `talk` | Talk | `A.openNlTalk` `viewer/nlp.js:1053` | view | no gpu/writes/leaves callee found |  |
| 62 | `viewer/panels.js:1466` | `F1` | `help` | Help | `showCommandPalette` `viewer/scene.js:3165` | view | no gpu/writes/leaves callee found |  |
| 63 | `viewer/panels.js:1472` | `w` | `worldhist` | World History — History across ALL pages — viewer, iDempiere, Gravity · Whole \| This page toggle · Day strip — step back/forward by day · Tap a card to jump to that building/doc · Long-press → clear (bomb), warns first | `WholeHistory.toggleOpen` `common/whole_history.js:424` | view | no gpu/writes/leaves callee found |  |
| 64 | `viewer/panels.js:1474` |  | `worldhist (long-press)` | World History — long-press | `_worldHistDrawer` `viewer/panels.js:155` | writes | _worldHistDrawer: long-press = the bomb, clear history (pill worldhist comment) |  |
| 65 | `viewer/panels.js:1483` | `z` | `docHist` | Page History — This page's own dot timeline · Step back/forward through your edits | `UniversalHistory.toggleOpen` `viewer/universal_history.js:447` | view | no gpu/writes/leaves callee found |  |
| 66 | `viewer/panels.js:1489` |  | `walk` *(mobile only)* | Walk | `toggleWalkMode` `viewer/walk.js:54` | view | no gpu/writes/leaves callee found |  |
| 67 | `viewer/panels.js:1493` |  | `whwalk` | Pick Walk — Route over locators (walk order) · Fly-to next bin, FIND-lens depth · Scan bin QR / type code · Signed pick group per bin | `A.shard` `viewer/main.js:1615` | view | no gpu/writes/leaves callee found |  |
| 68 | `viewer/panels.js:1497` | `/` | `share` | Share | `A.quickShare` `viewer/share.js:636` | leaves | A.quickShare: native share sheet / clipboard (share.js A.quickShare) |  |
| 69 | `viewer/panels.js:1505` |  | `hbaFM` | Human-Asset — Operate-phase (7D) cockpit — one model, lenses each answering ONE question · Occupancy (incl. lease status) · Presence · Unit class · Assets/IoT · Dashboard · Wake-aware: only lenses with data in THIS building are enabled (others greyed) · All off one signed op-log; toggle a lens off restores the model | `HBALens.openFamilyDrawer` `viewer/hba_lens.js:1085` | view | no gpu/writes/leaves callee found |  |
| 70 | `viewer/panels.js:1511` | `m` | `measure` | Measure | `A.toggleMeasure` `viewer/measure.js:1117` | view | no gpu/writes/leaves callee found |  |
| 71 | `viewer/panels.js:1513` |  | `measure (long-press)` | Measure — long-press | `_revealChip` `common/pill_builder.js:154`<br>`→key c` | view | no gpu/writes/leaves callee found |  |
| 72 | `viewer/panels.js:1517` | `j` | `roadstd` *(desktop only, civil model only)* | Road standards — Sign codes vs ATJ 2A/85 · OK / UNKNOWN / MISSING tree · Click a sign: zoom + standard | `A.toggleRoadStandards` `viewer/road_standards.js:127` | view | no gpu/writes/leaves callee found |  |
| 73 | `viewer/panels.js:1521` | `r` | `roadreport` *(desktop only, civil model only)* | Road report — Alignment & Drift · Earthworks · Geometric Health · Signs · Environment · Copy / .txt / PDF | `A.toggleRoadReport` `viewer/road_report.js:153` | view | no gpu/writes/leaves callee found |  |
| 74 | `viewer/panels.js:1525` | `u` | `ew` *(desktop only, civil model only)* | Earthworks — Cut & Fill overlay (inferred) · Cost · duration · plant: pending | `A.toggleEarthworksPanel` `viewer/earthworks_overlay.js:184` | view | no gpu/writes/leaves callee found |  |
| 75 | `viewer/panels.js:1528` | `k` | `rw` *(desktop only, civil model only)* | Roadworks — Sight distance · radius · furniture: pending | `A.toggleRoadworksPanel` `viewer/earthworks_overlay.js:192` | view | no gpu/writes/leaves callee found |  |
| 76 | `viewer/panels.js:1531` | `c` | `clash` | Clash Matrix — Discipline pair grid · Tolerance 1–100mm · Status: Review/Resolve/Accept · HTML Report + CSV export | `→key c` | view | no gpu/writes/leaves callee found |  |
| 77 | `viewer/panels.js:1535` | `y` | `sanity` *(desktop only)* | Sanity — Floating Member (STR beams) · Span/Depth (advisory) · Column Continuity | `A.showStructuralSanity` `viewer/rule_checklist.js:812` | view | no gpu/writes/leaves callee found |  |
| 78 | `viewer/panels.js:1540` | `e` | `egress` *(desktop only)* | Egress — Isolated Room (no measured route out) · Circulation Distance (to real exit, falls back to spine) · Door Width (advisory) | `A.showEgressSanity` `viewer/rule_checklist.js:852` | view | no gpu/writes/leaves callee found |  |
| 79 | `viewer/panels.js:1547` | `Alt+Z` | `xray` | X-Ray / Bbox | `A.cycleXrayBboxMode` `viewer/tools.js:454` | view | no gpu/writes/leaves callee found |  |
| 80 | `viewer/panels.js:1553` |  | `bbox` | Bounding Boxes | `toggleGhostXray` `viewer/nf_highlight_cost.js:384` | view | no gpu/writes/leaves callee found |  |
| 81 | `viewer/panels.js:1554` | `t` | `tm` *(desktop only)* | Time Machine — Gantt timeline · Author 4D schedule (✎) · What-if (slip a phase) · Play / Pause sequence · Phase slider · Share ?tm=play link | `toggleTimeMachine` `viewer/tm_lifecycle_api.js:787` | view | no gpu/writes/leaves callee found |  |
| 82 | `viewer/panels.js:1573` |  | `sched4d` *(desktop only)* | 4D Window — Task name + start→finish beside the picked element · Trade + float, critical-path marker · One extra line on hover · No schedule yet? Tap to generate one on the fly | `SA.activeSchedule` `viewer/panels.js:1575`<br>`ScheduleInject.inject` `viewer/schedule_inject.js:258` | writes | ScheduleInject.inject: generates a 4D programme into the open DB (pill sched4d, §S7-INJECT) |  |
| 83 | `viewer/panels.js:1607` | `x` | `section` | Section Cut — Y axis (vertical) · X axis (lateral) · Z axis (depth) · Slider 0–100% · Bookmarks | `A.toggleSection` `viewer/tools.js:506` | view | no gpu/writes/leaves callee found |  |
| 84 | `viewer/panels.js:1612` | `b` | `background` | Background | `toggleBackground` `viewer/tools.js:1208` | view | no gpu/writes/leaves callee found |  |
| 85 | `viewer/panels.js:1615` | `n` | `night` | Night | `toggleNightMode` `viewer/tools.js:2131` | view | no gpu/writes/leaves callee found |  |
| 86 | `viewer/panels.js:1616` | `p` | `palette` | Palette — Ambience 0–100 · Sun 0–5 · Exposure 0.1–3 · Ambient 0–2 · Hemisphere 0–2 · Night · Shadow + Ground (cycle) · Reverse background · Sound FX | `toggleSunglass` `viewer/tools.js:699` | view | no gpu/writes/leaves callee found |  |
| 87 | `viewer/panels.js:1622` | `h` | `shadow` | Shadow + Ground | `A.toggleShadow` `viewer/tools.js:1052` | view | no gpu/writes/leaves callee found |  |
| 88 | `viewer/panels.js:1628` | `Alt+G` | `gi-preview` *(desktop only)* | GI Preview (AO) — N8AO ambient occlusion (research spike) · Desktop only — disabled on mobile (memory) | `A.toggleGIPreview` `viewer/effects_gi_poc.js:15` | gpu | A.toggleGIPreview: panels.js gi-preview: extra full-res GPU render targets |  |
| 89 | `viewer/panels.js:1633` | `l` | `fly` | Fly Tour | `toggleFlyAround` `viewer/tour.js:8` | view | no gpu/writes/leaves callee found |  |
| 90 | `viewer/panels.js:1639` | `o` | `dlodnav` | Nav LOD (large bldgs) — Boxes far/off-screen elements while you fly/orbit · Real mesh within 50 m + in view · Off during Time Machine, Find isolate, Cinema | `toggleDlodNav` `viewer/dlod_nav.js:1999` | view | no gpu/writes/leaves callee found |  |
| 91 | `viewer/panels.js:1644` | `4` | `report` | 4D / 5D | `A.export4D5D` `viewer/tools.js:614` | leaves | A.export4D5D: opens boq_charts.html in a new tab (tools.js A.export4D5D, window.open) |  |
| 92 | `viewer/panels.js:1645` | `i` | `issues` | Issues — Snag photo + annotation · Fly to clash deep-link · Export Excel | `toggleIssues` `viewer/issues.js:268` | view | no gpu/writes/leaves callee found |  |
| 93 | `viewer/panels.js:1649` |  | `missions` *(mobile only)* | Missions — Get the missions HQ sent · Open one to start the tasks | `A.lazy` `viewer/main.js:1592` | view | no gpu/writes/leaves callee found |  |
| 94 | `viewer/panels.js:1653` | `F11` | `fullscreen` | Fullscreen | `document.exitFullscreen`<br>`document.requestFullscreen` | leaves | document.exitFullscreen: needs a user gesture; document.requestFullscreen: needs a user gesture |  |
| 95 | `viewer/panels.js:1658` | `Caps Lock` | `precision` | Precision (Fine) | `togglePrecisionFine` `viewer/precision_cam.js:290` | view | no gpu/writes/leaves callee found |  |
| 96 | `viewer/panels.js:1661` | `a` | `cam-reset` | Reset Camera | `resetCamOrbit` `viewer/precision_cam.js:286` | view | no gpu/writes/leaves callee found |  |
| 97 | `viewer/panels.js:1664` | `q` | `cam-pivot` | Auto-Pivot | `toggleCamPivot` `viewer/precision_cam.js:344` | view | no gpu/writes/leaves callee found |  |
| 98 | `viewer/panels.js:1668` |  | `home` | Home | `window.open` | leaves | window.open: opens another page or tab |  |
| 99 | `viewer/panels.js:1677` | `v` | `audio` | Sound FX — Time Machine: earcon per construction phase · Fly Tour: positional waypoint cues · UI: soft tap tick · Synthesized — no audio files, default OFF | `toggleSfx` `viewer/sfx.js:529` | view | no gpu/writes/leaves callee found |  |
| 100 | `viewer/panels.js:1682` | `=` | `settings` | Settings | `_openSettingsPanel` `viewer/panels.js:1984` | view | no gpu/writes/leaves callee found |  |
| 101 | `viewer/panels.js:1691` |  | `navigate` | Navigate | `_navigateDrawer.toggle` `viewer/panels.js:1948` | view | no gpu/writes/leaves callee found |  |
| 102 | `viewer/panels.js:1693` |  | `inspect` | Inspect | `_inspectDrawer.toggle` `viewer/panels.js:1949` | view | no gpu/writes/leaves callee found |  |
| 103 | `viewer/panels.js:1695` |  | `camview` | Camera / View | `_camviewDrawer.toggle` `viewer/panels.js:1950` | view | no gpu/writes/leaves callee found |  |

## Keydown listener files (R4)

| file | treatment |
|---|---|
| `common/comm/team_people_ui.js` | excluded: Enter/Space on a person row inside the Team panel (panel-local) |
| `common/help/help_panel.js` | excluded: Escape/F1 close, arrows move, Enter runs the highlighted entry, inside the help panel's own search box (panel-local) |
| `common/history_bar.js` | scanned |
| `common/rvt_affirm.js` | **UNACCOUNTED** |
| `viewer/cinema_path_editor.js` | excluded: keys while the Cinema Path Editor is open (mode-local, capture listener) |
| `viewer/cpe_walk.js` | excluded: walk keys while a CPE walk is active (mode-local) |
| `viewer/export_menu.js` | **UNACCOUNTED** |
| `viewer/find_erp_push.js` | **UNACCOUNTED** |
| `viewer/find_talk.js` | **UNACCOUNTED** |
| `viewer/fx_still_refine.js` | excluded: Escape cancels a still in progress (mode-local lock) |
| `viewer/gi_still.js` | scanned |
| `viewer/main.js` | excluded: any key restarts the render loop (_startLoop); no action |
| `viewer/navigate_controls.js` | excluded: Escape closes the Navigate panel (panel-local) |
| `viewer/navigate_engine.js` | excluded: keys while corridor navigation is active (mode-local) |
| `viewer/nf_panel_search.js` | excluded: Enter/Escape/arrows inside the Find input (panel-local) |
| `viewer/nlp.js` | excluded: Enter/Escape/ArrowDown inside the typed-query input (panel-local) |
| `viewer/precision_cam.js` | scanned |
| `viewer/print_sheet.js` | excluded: Escape closes the print overlay (panel-local) |
| `viewer/scene.js` | scanned |
| `viewer/sfx.js` | excluded: plays a tick for a pressed key; no action |
| `viewer/walk.js` | **UNACCOUNTED** |

Ignored modifier lines inside a scanned file (panel navigation, not app actions):

- `viewer/scene.js:3744` panel navigation: Ctrl+Space inside a focused panel
- `viewer/scene.js:3748` panel navigation: Ctrl+A select-all inside a focused panel
- `viewer/panels.js:888` list navigation (makeListKeyNav): Ctrl+A selects every row of a focused list
- `viewer/panels.js:902` list navigation (makeListKeyNav): Ctrl+Space toggles one row of a focused list

