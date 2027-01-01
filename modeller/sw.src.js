/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 */
// sw.js — Service Worker for the MODELLER app (its own top-level folder, trilogy viewer/·erp/·modeller/).
// Mirrors viewer/sw.js + erp/sw.js: network-first for .html/.js (fresh on deploy), cache-first for
// heavy/immutable assets (.wasm, libs). DB files skip the SW (the modeller caches them in IndexedDB).
// Its caches are PREFIX-SCOPED ('bim-modeller-') so it never deletes the viewer's ('bim-ootb-') or the
// ERP app's ('erp-ootb-') caches — each app owns its own (docs/ERP_FOLDER_HOME.md precedent).
//
// DEPLOY: bump CACHE_VERSION on every deploy. Old caches are purged on activate.
// v212 (2026-11-03) §SEAM-W2 F15: str_walker_outliner.js?v=25 drops superseded <base>?v=M / bare <base> resident DBs when caching <base>?v=N (§RESIDENT_STALE_DROP)
// v231 (2026-11-07) §SCHED-SOURCE: complex class reads room schedules from a named set, disc_walker.js?v=14, walk_rules.js?v=2 (prompts/DISC_WALK_SCHEDULE_SOURCE.md).
// v230 (2026-11-07) §SPACE-TYPE-WORDS: disc_walker.js types a space from the words of its name (prompts/DISC_WALK_SPACE_TYPE_WORDS.md).
// v213 (2026-11-03) §SEAM-W3C F8/F18: common/walk_rules.js (ONE rules-DB/class owner, modeller _dwRules delegates) + disc_walker.js?v=12 dwRulesKey; rules-cache bust keys via dwRulesKey, logs §RULES_BUST deleted=true|false
// v214 (2026-11-03) §ONE_LIB: shared libs (sql-wasm, OrbitControls, web-ifc, planegcs) load from ../common/lib/ (modeller/lib copies kept as compat mirrors); SHELL/DEFERRED lists re-pointed, deferred stays off the install path.
// v215 (2026-11-03) §THREE_ONE_BUILD: importmap 'three' -> three.module.min.js (one wrapper; the 638 KB webgpu wrapper is no longer evaluated on load nor precached on install; still cache-on-use).
// v245 (2026-11-08) §4.2a IFC-GRID: an opened IFC keeps its stated grid (ifc_grid_axis) via ../common/ifc_grid_read.js in the open worker (prompts/DISC_WALK_DRAWN_MAINS.md §4.2a)
// v246 (2026-11-08) §ONE-FRAME: an opened IFC lands in the Viewer import's local frame (local origin + recorded georef_offset_*) via ../common/georef_frame.js in the open worker + dxf export (prompts/MODELLER_ONE_FRAME.md §2, W-ONE-FRAME)
// v247 (2026-11-08) §ONE-FRAME §2a: ifc_extract_core.js + georef_frame.js pass the pin ONE input (GeorefFrame.pinInput)
// v248 (2026-11-08) §DRAWN-WALK: drawn services enter the walk: disc_walker.js?v=16 (drawn runs, heights, terminals), modeller.html (line ops + lines), bonsai_ifc.js?v=8 (HeightBasis in the walk set), ifc_extract_core.js (federation merge, HeightBasis read) (prompts/DISC_WALK_DRAWN_INTEGRATION.md)
// v252 (2026-11-08) point items (terminals, equipment) take their position from the transformed block geometry, not the INSERT point (drawn_mains.js insertCentre)
// v253 (2026-11-09) §ON-ROOF-SURFACE: a drawn run or terminal over a roof surface with nothing above sits on its top face (owner 2026-11-08, drawn_mains_rules.json roof_surface_height row; prompts/DISC_WALK_DRAWN_INTEGRATION.md §11)
// v254 (2026-11-09) §11a on-roof surface = the highest roof-classified element on the deck (disc_walker.js?v=18)
// v255 (2026-11-09) drawn services reach the film: viewer_db_export.js?v=3 writes drawn_walk_line / drawn_walk_marker
// v257 (2026-11-09) §NARROW_BUILD the overlap row's real-shape check: common/lib/three-mesh-bvh.module.js + viewer/clash_narrow.js stored for offline; modeller.html?, edit_report.js?v=4, edit_report_panel.js?v=3, edit_shapes.js
// v283 (2026-11-17) §19.4 (bim-compiler VOCAB_MESSAGE_CATALOG.md): the help panel searches through the shared query core — help_panel.js?v=4, common/help/help_query.js?v=1, help/index/<locale>.json
// v284 (2026-11-17) §19.5 (bim-compiler VOCAB_MESSAGE_CATALOG.md): the help panel's "Did you mean" line — help_panel.js?v=5, common/help/help_dym.js?v=1, common/door/assist_core.js?v=1
// v285 (2026-11-17) §19.6 (bim-compiler VOCAB_MESSAGE_CATALOG.md): `#<GlobalId prefix>` in the help panel — help_panel.js?v=6, common/help/help_grammar.js?v=1, help_guid.js?v=1, Bonsai.selectByGuid
// v286 (2026-11-18) §S-G2 (prompts/DXF2BIM_MODELLER_LANE.md): the ARC seed draws element_parts children of any discipline + generated: parts and not a host whose parts are present — arc_editable.js?v=9, §MOD_PARTS_VIEW
// v287 (2026-11-18) §19.7 (bim-compiler VOCAB_MESSAGE_CATALOG.md): legacy's label order inside the help core's tiers 1 and 2 — common/help/help_query.js?v=2
// v288 (2026-11-18) LOD Upgrade pill P1 (prompts/MODELLER_LOD_UPGRADE_PILL.md): lazy lod/*.js (rules engine, registry, rebar pack, op builder, reader, dialog) + lod/packs.json + lod/rules/rebar_defaults.json — modeller.html
// v289 (2026-11-18) LOD Upgrade pill P2 (prompts/MODELLER_LOD_UPGRADE_PILL.md §P2 SPEC): lod/weld_pack.js (Truss welds) + lod/rules/weld_defaults.json + lod/packs.json + lod_ops.js?v=2 (attached_to) — modeller.html
// v290 (2026-11-18) LOD Upgrade pill P3 (prompts/MODELLER_LOD_UPGRADE_PILL.md §P3 SPEC): lod/layer_pack.js (Layers) + lod/rules/layer_defaults.json + lod/packs.json + lod_reader.js?v=2 (layer-set inputs) — modeller.html
// v291 (2026-11-18) LOD Upgrade pill P3 fix (prompts/MODELLER_LOD_UPGRADE_PILL.md §P3 FIX SPEC): live host hide, lod_reader.js?v=3 (base_geometries + rotation), appliesTo = what the run judges (lod_registry.js?v=2, lod_ui.js?v=2) — modeller.html
// v292 (2026-11-18) LOD Upgrade pill P3 fix 2 (prompts/MODELLER_LOD_UPGRADE_PILL.md §P3 FIX SPEC 2): Truss welds judge steel-to-steel pairs only (weld_material_gate row, lod_reader.js?v=4 meta.mat, lod_ui.js?v=3 pack loader) — modeller.html
// v293 (2026-11-18) §14.5.3a (bim-compiler VOCAB_MESSAGE_CATALOG.md): the drag helper drops a pure translation on the first move — common/drag.js?v=2
// v294 (2026-11-18) LOD Upgrade pill P4 (prompts/MODELLER_LOD_UPGRADE_PILL.md §P4 SPEC): lod/joint_pack.js (Steel joints) + lod/rules/joint_defaults.json + lod/packs.json + lod_reader.js?v=5 (indexed mesh, true boxes) — modeller.html
// v295 (2026-11-18) B1 (bim-compiler CODE_ARCHITECTURE_DESIGN.md Part B; bim-ootb #3244): the modeller's module lists are written from modeller/modules.json — +2 marker lines here and in modeller.html, no list changed
// v296 (2026-11-18) LOD Upgrade pill P5 (prompts/MODELLER_LOD_UPGRADE_PILL.md §P5 SPEC): lod/gusset_pack.js (Bracing gussets) + lod/rules/gusset_defaults.json + lod/packs.json; joint_pack.js exposes the shared kit (no ?v= literal: packs load through packs.json, precacheOrder in modules.json) — modeller.html
// v300 (2026-11-18) LOD Upgrade P4 FIX (prompts/MODELLER_LOD_UPGRADE_PILL.md §P4 FIX SPEC): lod/joint_pack.js fin-plate weld beads wound outward and consistently (no URL change; this bump re-fetches it)
// v301 (2026-11-18) LOD Upgrade P7 NAME FIX (prompts/MODELLER_LOD_UPGRADE_PILL.md): lod/lod_ui.js?v=6, the download names drop the opened file's .db
// v303 (2026-11-18) LOD Upgrade P8 (v302 was taken by a concurrent main change) (prompts/MODELLER_LOD_UPGRADE_PILL.md §P8 SPEC): lod/lod_schedule.js + lod/rules/schedule_formats.json; beambar_pack join from the format; lod_ui.js?v=7 (Formats link, Load schedule reads a .dxf), lod_registry.js?v=5
// v304 (2026-11-18) LOD Upgrade EXPORT NAME (prompts/MODELLER_LOD_UPGRADE_PILL.md): lod_ui.js?v=8, the button is "Export (IFC)" with the tip "Exports out what was added from this upgrade"; file <model>_upgrade_<schema>.ifc
// v316 (2026-11-23) B4-HASH (bim-compiler CODE_ARCHITECTURE_DESIGN.md Part B, "B4-HASH BUILD SPEC"; bim-ootb #3397): every ?v= is now the first 8 hex of the file's SHA-256, written by scripts/bump.js from the app's modules.json.
const CACHE_VERSION = 'v0';   // J6-L3 (bim-ootb #4243): 'v0' in sw.src.js is the slot; sw.js is WRITTEN from sw.src.js by node scripts/gen_manifest.js --sw with 'v' + 8 hex of the SHA-256 of the files this worker serves. Edit sw.src.js, never sw.js.
const CACHE_PREFIX = 'bim-modeller-';
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;

// Libs — stored at install, like the page's own files (§L34: one visit and the Modeller works with no network; about 9.8 MB gzip including the library).
const LOCAL_LIBS = [
  'lib/three.module.min.js',
  'lib/three.core.min.js',
  '../common/lib/OrbitControls.module.js',
  '../common/lib/three-mesh-bvh.module.js',   // §NARROW_BUILD vendored BVH for the shape check (offline)
  '../viewer/clash_narrow.js',
  '../common/lib/sql-wasm.js',
  '../common/lib/sql-wasm.wasm',
  'lib/dxf-parser.js',
  '../common/lib/web-ifc-api-iife.js',
  '../common/lib/web-ifc.wasm',
  // the 3D kernel: the worker imports all of it
  'lib/kernel/index.js', 'lib/kernel/occt-wasm.js', 'lib/kernel/occt-wasm.wasm', 'lib/kernel/raw-types.js', 'lib/kernel/svg.js', 'lib/kernel/types.js', 'lib/kernel/xcaf-document.js',
  // the sketch solver
  '../common/lib/planegcs/index.js',
  '../common/lib/planegcs/planegcs_dist/constraint_param_index.js', '../common/lib/planegcs/planegcs_dist/constraints.js', '../common/lib/planegcs/planegcs_dist/enums.js', '../common/lib/planegcs/planegcs_dist/gcs_system.js', '../common/lib/planegcs/planegcs_dist/gcs_system_mock.js', '../common/lib/planegcs/planegcs_dist/id.js', '../common/lib/planegcs/planegcs_dist/planegcs.js', '../common/lib/planegcs/planegcs_dist/planegcs.wasm',
  '../common/lib/planegcs/sketch/emsc_vectors.js', '../common/lib/planegcs/sketch/gcs_wrapper.js', '../common/lib/planegcs/sketch/geom_params.js', '../common/lib/planegcs/sketch/sketch_index.js',
];
// The LOD400 library: immutable per sha, so its own cache that a deploy keeps (§L34)
const LIB_BASE = 'https://objectstorage.ap-kulai-2.oraclecloud.com/n/ax3cp6tzwuy2/b/bim-ootb/o/dxf2bim/library/';
const LIB_PREFIX = CACHE_PREFIX + 'lib-';

// Local files to precache on install — the modeller works offline after first visit.
// DB files are NOT here — the resident *_extracted.db / terminal_rules.db are cached in IndexedDB.
const PRECACHE_ASSETS = [
  // §MANIFEST:BEGIN precache (entries here are written by scripts/gen_manifest.js from modeller/modules.json; comments are yours)
  'modeller.html',
  'index.html',
  '../common/sw_backfill.js',
  'first_step.js',
  'rules_editor.js',                 // prompts/MODELLER_RULES_EDITOR.md (lazy, first click of #b-rules)
  '../common/joint_walk.js',         // bim-compiler prompts/datacentre_cabling.md §B5 (lazy, first click of Cabling in the Walk list)
  '../common/cable_route.js',
  '../common/cabling_model.js',
  'cable_elements.js',
  'cable_walker.js',
  '../common/drag.js',               // §14.5 THE drag helper (shared with the Viewer)
  '../common/help/help_panel.js',    // §14.5 THE help panel (shared with the Viewer); ? and Guide open it
  '../common/help/help_query.js',    // §19.4 the shared query core (the panel's search); help/index/<locale>.json is cached on first use, like the i18n packs
  '../common/help/help_grammar.js',  // §19.6 the ONE reading of the leading ? # @
  '../common/help/help_guid.js',     // §19.6 #<GlobalId prefix>
  '../common/help/help_dym.js',      // §19.5 the "Did you mean" line (shared with the ERP box)
  '../common/door/assist_core.js',   // the ONE suggester AssistCore.nearest (loaded by the page for §19.5)
  '../common/settings_editor.js',    // the project's ONE JSON editor (moved from viewer/)
  // Modeller engine (the bonsai_* kernel + outliners + walkers)
  'bonsai_kernel.js',
  'bonsai_kernel_worker.js',
  'bonsai_sketch.js',
  'bonsai_oplog.js',
  'dxf2ifc.js',
  'props_panel.js',   // U1 the Properties panel (what the selected part's IFC carries)
  'tool_rail.js',
  'open_building_db.js',   // U7 the one reader of the open building's DB (Properties panel, edit deltas, project order)
  'ifc_open_worker.js',
  'dxf2bim/native_maps.json',
  '../common/dict_save.js',
  '../common/file_store.js',   // §FILESTORE-OPEN: loaded on ?open=store: only (BIMDOC_OPEN_FILE_STORE.md)
  'patches/duplex_rules.db.sql',     // §BAND-MIX (bim-compiler MODELLER_MASTER.md): the mesh mix of the residential band rows + their 26 device meshes (1.9 MB text, 326 KB gzipped)
  'patches/terminal_rules.db.sql',   // §12 (DISC_WALK_BAND_NO_HOST.md): borrowed-band source floors, self-heal rules patch
  '../common/georef_frame.js',   // §ONE-FRAME the one rebase rule + site facts (open worker, dxf export; shared with the Viewer import)
  '../common/ifc_grid_read.js',   // §4.2a the one IFC grid reader (open worker + Viewer import)   // P-X a raw .ifc opened: the shared extractor in a worker
  '../common/ifc_curve_read.js',   // §IFC-CURVES a site drawing's lines, read by the open worker
  '../common/grid_axes.js',   // §GRID-OWN: the file's stated grid
  '../common/ifc_storey_of.js',
  'ifc_open_db.js',   // P-X the residents' rule over the extractor's DB (the one owner of IFC -> building DB)
  'source_shape.js',
  'bonsai_ifc.js',
  '../common/bcf_write.js',
  'bcf_export.js',
  '../common/history_bar.js',
  '../common/whole_history.js',
  'modeller_history.js',
  'cut_move.js',
  'bonsai_grid.js',
  'draw_together.js',
  'grid_carry.js',
  'model_now.js',
  'bonsai_gridmove.js',
  'bonsai_outliner.js',
  'bonsai_library.js',
  'bom_tree.js',
  'bom_tree_outliner.js',
  'cross_edges.js',
  'arc_editable.js',
  '../viewer/standin_box.js',
  '../viewer/site_lines.js',   // §RVT-SITE-LINES-MODELLER draws them
  'sdg_cascade.js',
  'sdg_gate.js',
  'proj_order_ui.js',   // §S9 ERP Project Order panel (lazy-loads the Viewer-side ERP owners on first click)
  'edit_delta_ui.js',   // §S8 hover/click Δ display (lazy-loads the Viewer-side owners on first use)
  'disc_walker.js',
  'native_props.js',
  '../common/walk_rules.js',   // §SEAM-W3C: the one building-class -> rules-DB owner
  'dw_instances_outliner.js',   // §I5 Walked Fixtures per-instance rows (W-E2E-INSTHIDE)
  'teams_embed.js',   // §TEAMS-EMBED — gated Teams overlay (off by default = inert; lazy-loads teams/ when ON)
  '../common/comm/team_trust.js',    // TEAMWORK_FRAMEWORK §32 — the trust anchor list for signed team plans (empty by default)
  '../common/comm/team_scope.js',    // TEAMWORK_FRAMEWORK §25.1 — the one reader of the compiled plan (both hosts)
  '../common/comm/op_versions.js',   // TEAMWORK_FRAMEWORK §16.30 — the shape-version registry (signed declarative upcasters, parking)
  '../common/comm/team_versions.js', // TEAMWORK_FRAMEWORK §16.32 — host glue for it (TEAM_SHAPE_V, TEAM_UPCASTERS, trust = TEAM_PLAN_TRUST)
  'team_plan.js',     // TEAMWORK_FRAMEWORK §24 — the scriptor's compiled plan (GENERATED); team_sync.js derives its shared-op list from it
  'team_sync.js',     // TEAMWORK_FRAMEWORK §15 — the Modeller's team-mode adapter (written into modeller.html only with ?team=1 / teamMode; inert otherwise)
  '../common/comm/team_people.js',    // TEAMWORK_FRAMEWORK §13.12.G.1 — the people strip's pure maths
  '../common/comm/team_focus.js',     // §13.12.G.1 — the signed focus board over the pipe
  '../common/comm/team_people_ui.js', // §13.12.G.1 — the people strip DOM shared with the ERP Team panel
  '../common/comm/team_locks.js',
  '../common/comm/team_avatars.js',   // §15.15.2 — the built-in avatar set
  '../common/comm/team_panel.js',     // §15.15.1 — the Team panel (shared with the ERP pill), opened by the ONE Team icon
  '../common/comm/team_defaults.js',  // the system-default setup the panel offers
  'seed_trunk.js',
  'str_walker.js',
  'str_walker_bridge.js',
  'grid_span_gate.js',
  'edit_report.js',
  'edit_report_panel.js',
  'edit_shapes.js',   // §NARROW_BUILD the real-shape check glue (lazy-loaded; stored so it works offline)
  'edit_rooms.js',
  'edit_report_coverage.json',
  'str_walker_outliner.js',
  'walker_confidence.js',
  'kernel_ops.js',
  'real_placement_resolver.js',   // WalkerDoctrine.md §10 — shared real-placement gate (routewalker.js's first call site)
  'bonsai_roommove.js',           // ROOM_MOVE_AND_ITEM_DRAG_SPEC.md §2 — whole-room move (GEOM_ROOM_MOVE)
  'bonsai_itemdrag.js',           // ROOM_MOVE_AND_ITEM_DRAG_SPEC.md §3 — free single-item drag (gated by the line above)
  'routewalker.js',
  // §DXF-IMPORT (DXF2BIM lane L3): Open 2D drawings → canvas → Convert; the verbatim BIMCompiler reader modules (dxf2bim/SOURCE.md)
  'dxf_import_ui.js',
  // §PDF2DXF (lane L39): Open 2D drawings from PDF drawing: the reader, the rules, the type's JSONs, pdf.js. Lazy in the page, cached for the air gap
  'lib/pdfjs/pdf.min.js', 'lib/pdfjs/pdf.worker.min.js',
  'pdf2dxf/pdf_reader.js', 'pdf2dxf/py_rt.js', 'pdf2dxf/type_template.js', 'pdf2dxf/tag_reader.js', 'pdf2dxf/fill_blanks.js', 'pdf2dxf/infer_type.js', 'pdf2dxf/emit_dxf_p1.js', 'pdf2dxf/read_rooms.js', 'pdf2dxf/add_plan_marks.js', 'pdf2dxf/elev_emit.js', 'pdf2dxf/to_std.js', 'pdf2dxf/section_emit.js', 'pdf2dxf/roof_emit.js', 'pdf2dxf/index.js',
  'pdf2dxf/types/low_cost_house_rosetta.json', 'pdf2dxf/types/low_cost_single_storey_unit.json', 'pdf2dxf/types/low_cost_house_tag_glyphs.json',
  'real_geometry.js', 'dagevu_engine.js', 'sdg_save.js', 'save_catalog.js', 'building_parts_outliner.js',   // §L33 air gap: page script tags that were never cached
  'dxf2bim_import.js',
  'dxf2prep.js',
  'dxf2pair.js',
  'dxf2defaults.js',
  'dxf2typology.js',
  'element_defaults.json',
  'help/guide.json',
  'load_summary.js',
  'dxf2analytical.js',   // §D103 Export ▸ Analytical model (STAAD)… (lazy)
  'reg_report.js', 'reg_report_ui.js',   // RR.6 Export ▸ Regulatory Report…
  'ids_check_ui.js',
  '../common/ids_check.js',
  '../pdf/invoice_xml.js',
  'dxf2impact.js',   // §D99 P2 Element defaults ▸ Measure impact (lazy)
  'load_summary.html',
  'dxf2hatch.js',
  'dxf2panels.js',
  'dxf2profile.js',
  'dxf2section.js',
  'dxf2doors.js',
  'dxf2beams.js',
  'dxf2walls.js',
  'dxf2slabs.js',
  'dxf2steel.js',
  'dxf2doortags.js',
  'dxf2stairs.js',
  'dxf2roofspots.js',
  'dxf2gapguide.js',
  'dxf2synth.js',
  'dxf2notes.js',
  'dxf2ledger.js',
  'dxf2bill.js',
  'dxf2markrefs.js',   // §D102 a type mark checked across tags, details and bodies
  'synthetic_ref.json',
  'dxf2bodies.js',
  'dxf2suggest.js',
  'dxf2structure.js',
  'dxf2bim/dxf2bim.js',
  'dxf2bim/dxf2marks.js',
  'dxf2bim/dxf2elev.js',
  'dxf2bim/dxf2mesh.js',
  'dxf2bim/dxf2types.js',
  'dxf2bim/dxf2shell.js',
  'dxf2bim/dxf2shell_config.js',
  'dxf2bim/dxf2qualify.js',
  'dxf2bim/dxf2stair.js',   // §L43 a stair from the sheet
  'dxf_meta_editor.js',   // §DXF-META (lane L4): the Drawing metadata editor
  'dxf_sheet_frame.js',   // §D82 the full-frame marked sheet view
  'bay_add.js',          // §D89 add a bay (the planner)
  'designer_wall.js',
  'wall_geom.js',
  'roof_geom.js',
  'level_geom.js',
  'section_geom.js',
  'stair_geom.js',
  'designer_param.js',
  '../viewer/bom_engine/bom_strategies.js',
  'family_flex.js',
  'file_services.js',   // §RVT-FILE-SERVICES the opened file's own services, seen beside the model
  'family_ladder.js',
  'family_conventions.json',
  'host_hole.js',
  'designer_palette.js',   // §PALETTE (SPEC_DESIGNER_PARITY.md §5): the palette panel + store (lazy: Palette / Wall click)
  'schedule_category.js',
  'schedule_panel.js',
  'section_plane.js',
  'structural_mark.js',
  'wall_opening.js',
  'door_flip.js',
  'measure_tool.js',
  'copy_row.js',
  'clipboard.js',        // the ONE copy path (Ctrl+C / Ctrl+V, the bay copy)
  '../viewer/dxf_sheet_view.js',   // §D82 its renderer (shared with the Viewer's 2D wing)
  'lod/lod_rules.js', 'lod/lod_registry.js', 'lod/lod_ops.js', 'lod/lod_reader.js', 'lod/lod_ui.js', 'lod/lod_ifc.js', 'lod/lod_schedule.js', 'lod/rebar_pack.js', 'lod/weld_pack.js', 'lod/layer_pack.js', 'lod/joint_pack.js', 'lod/gusset_pack.js', 'lod/beambar_pack.js', 'lod/packs.json', 'lod/rules/rebar_defaults.json',   // LOD Upgrade pill (lazy, first press)
  'lod/rules/weld_defaults.json',
  'lod/rules/layer_defaults.json',
  'lod/rules/joint_defaults.json',
  'lod/rules/gusset_defaults.json',
  'lod/rules/beambar_defaults.json',
  'dxf_export_ui.js',   // §DXF-EXPORT (lane L5): Export ▸ 2D drawings (DXF)
  'sheet_compose.js',
  'sheet_pdf.js',
  'viewer_db_export.js',   // §D43: Export ▸ Viewer database (.db)
  'dxf2bim/ifc_extract_core.js',
  'dxf2bim/std2d.js', 'dxf2bim/std2d_scopes.js', 'dxf2bim/std2d_geom.js', 'dxf2bim/std2d_dxf.js', 'dxf2bim/std2d_marks.js', 'dxf2bim/polygon-clipping.js', 'dxf2bim/ifc_extract_core.js',
  // Cross-surface broker — lives in viewer/ (shared), precache for offline Connect.
  '../viewer/connect_scene.js',
  '../common/i18n/lang_choice.js',
  '../viewer/locale_loader.js',  // S226 §R3 — the Modeller's UI language (shared loader; i18n/<code>.json cache on first use)
  '../viewer/lib/room_walker.js',  // §MODELLER-ROOM-INJECT — shared RoomWalker (same file the Viewer's ensureRooms uses)
  '../viewer/dagevu_catalog.json',  // §CATALOG-PATH — bonsai_library.js catalog (shared with the Viewer)
  // §GEOMAP-WIRE — IFC→BOM classifier + bridge + mined artifacts (audit channel; offline parity with online).
  '../geomapping/classify_geom.js',
  '../geomapping/geomap_bridge.js',
  '../geomapping/data/geomap_rules.json',
  '../geomapping/data/relations_SH.json',
  '../geomapping/data/relations_DX.json',
  '../geomapping/data/relations_SC.json',
  '../geomapping/data/alias_map.json',
  // §MANIFEST:END precache
];

// §GUARANTEE (bim-compiler prompts/OFFLINE_HUB_SW_SCOPE_GAP.md; SPEC_FIRST_STEP.md §3): the whole set a chosen offline device holds; the list is written here by gen_manifest --sw.
const OFFLINE_SET = [];
const CDN_ASSETS = [];   // the Modeller loads nothing from another site
importScripts('../common/sw_backfill.js');

self.addEventListener('install', (event) => {
  const _installSet = [...PRECACHE_ASSETS, ...LOCAL_LIBS];
  console.log('§MODELLER-SW install set=' + _installSet.length);
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.all(
        _installSet.map(url =>
          cache.add(url).catch(err => console.warn('§SW_PRECACHE_SKIP', url, err.message))
        )
      )
    ).then(() => cacheLibrary().catch(err => console.warn('§MODELLER-SW library not stored: ' + err.message + ' (online still works; the next install tries again)')))
     .then(() => self.OfflineSet.onInstall(_installSet)).then(() => self.skipWaiting())
  );
});

// §L34 the whole library, once per sha. A complete copy is kept across deploys; a new sha replaces it only when complete.
async function cacheLibrary() {
  const rl = await fetch(LIB_BASE + 'latest.json', { cache: 'no-store' }); if (!rl.ok) throw new Error('latest.json HTTP ' + rl.status);
  const latest = await rl.clone().json(), name = LIB_PREFIX + latest.library_sha256.slice(0, 12), c = await caches.open(name), DONE = LIB_BASE + '__complete';
  await c.put(LIB_BASE + 'latest.json', rl);
  if (await c.match(DONE)) { console.log('§MODELLER-SW library kept ' + name); return; }
  const dir = latest.index.replace(/index\.json$/, ''), iu = LIB_BASE + latest.index; if (!(await c.match(iu))) await c.add(iu);
  const index = await (await c.match(iu)).json(); let failed = 0;
  await Promise.all(index.shards.map(async sh => { const u = LIB_BASE + dir + sh.name + '.json'; if (await c.match(u)) return; try { await c.add(u); } catch (e) { failed++; } }));
  console.log('§MODELLER-SW library ' + name + ' shards=' + index.shards.length + ' failed=' + failed);
  if (failed) return;
  await c.put(DONE, new Response('1'));
  for (const k of await caches.keys()) if (k.indexOf(LIB_PREFIX) === 0 && k !== name) await caches.delete(k);
}

self.addEventListener('activate', (event) => {
  // Purge ONLY this app's old caches (prefix-scoped) — never the viewer/ERP caches.
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys
        .filter(k => k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_NAME && k.indexOf(LIB_PREFIX) !== 0)
        .map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

const _PRECACHE_SET = new Set(PRECACHE_ASSETS.map(p => p.split('/').pop()));

function isNetworkFirst(url) {
  var base = url.split('?')[0];
  if (base.includes('/dxf2bim/local/')) return true;   // §L3.2 locally generated library subset: regenerated in place, never served stale
  if (base.endsWith('/dxf2bim/library/latest.json')) return true;   // §L3.4 the ONE mutable library object (names the current library sha)
  if (/\/dxf2bim\/library\/[0-9a-f]{12}\//.test(base)) return false;   // §L3.4 OCI library index/shards, versioned by library sha: immutable → cache-first
  if (base.includes('/lib/')) return false;            // versioned/immutable → cache-first
  var filename = base.split('/').pop();
  if (_PRECACHE_SET.has(filename)) return false;       // precached → cache-first (version bump refreshes)
  if (base.endsWith('.html') || base.endsWith('.js')) return true;  // unknown → network-first
  return false;
}

self.addEventListener('fetch', (event) => {
  const url = event.request.url;
  if (event.request.method !== 'GET') return;
  // TEAMWORK_FRAMEWORK §15 (found by W-TEAM-MODELLER; same fix as erp/sw.js §13.1): a request that says cache:'no-store'/'reload' (the comm layer's pipe reads, and GitHub's
  // api reads) must never be answered from a cache — cacheFirst keys on the URL WITHOUT its query, so every list?prefix=… read got the FIRST list's answer.
  if (url.split('?')[0].endsWith('/dxf2bim/library/latest.json')) { event.respondWith(networkFirst(event.request)); return; }   // §L33 air gap: no-store online, the last copy when there is no network
  if (event.request.cache === 'no-store' || event.request.cache === 'reload') return;
  if (url.split('?')[0].endsWith('.db')) return;       // DBs → IndexedDB, skip SW
  if (event.request.mode === 'navigate') { event.respondWith(networkFirst(event.request)); return; }
  if (isNetworkFirst(url)) { event.respondWith(networkFirst(event.request)); return; }
  event.respondWith(cacheFirst(event.request));
});

function networkFirst(request) {
  var cacheUrl = request.url.split('?')[0];
  return fetch(request)
    .then(resp => {
      if (resp && resp.status === 200) { const clone = resp.clone(); caches.open(CACHE_NAME).then(c => c.put(cacheUrl, clone)); }
      return resp;
    })
    .catch(() => caches.match(cacheUrl.endsWith('/modeller/') ? cacheUrl + 'index.html' : cacheUrl).then(r => {
      if (r) return r;
      if (cacheUrl.endsWith('.js')) return new Response('', { status: 503 });
      return new Response('<h1>Offline</h1><p>Open a resident you viewed before.</p>',
        { headers: { 'Content-Type': 'text/html' } });
    }));
}

function cacheFirst(request) {
  var cacheUrl = request.url.split('?')[0];
  return caches.match(cacheUrl).then(cached => cached || caches.match(request)).then(cached => {
    if (cached) return cached;
    return fetch(request).then(resp => {
      if (!resp || resp.status !== 200) return resp;
      const clone = resp.clone(); caches.open(CACHE_NAME).then(c => c.put(cacheUrl, clone));
      return resp;
    }).catch(() => new Response('', { status: 503, statusText: 'Offline' }));
  });
}

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data && event.data.type === 'GET_PRECACHE') {
    event.ports[0].postMessage({ assets: PRECACHE_ASSETS, libs: LOCAL_LIBS, version: CACHE_VERSION });
  }
});
