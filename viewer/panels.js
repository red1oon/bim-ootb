/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 */
// panels.js — Panel collapse, storey/disc filters, building list, HUD, swipe
// ── S265 Phase 5: ICONS registry — single source of truth for all Lucide icons ──
// Implementing S265_UI_AESTHETICS.md §Implementation — Witness: W-PANEL
var ICONS = {
  clock:     { svg: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>', trl: 'ui_tt_tm', key: 'T', desc: 'Time Machine' },
  // S7 (TM_4D5D_VARIANCE_LANE §S7-DO item 4) — Lucide "calendar" verbatim, distinct from clock
  // (Time Machine) above: this pill is the data-gated indicator that THIS building carries a
  // persisted 4D schedule (hover/click already read it — see hover_name.js/find_erp_push.js).
  calendar:  { svg: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>', trl: null, key: null, desc: '4D Construction Window' },
  ruler:     { svg: '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/>', trl: 'ui_tt_measure', key: null, desc: 'Measure' },
  search:    { svg: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>', trl: 'ui_tt_find', key: null, desc: 'Find' },
  share:     { svg: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>', trl: 'ui_tt_share', key: null, desc: 'Share' },
  lifeBuoy:  { svg: '<circle cx="12" cy="12" r="10"/><path d="m4.93 4.93 4.24 4.24"/><path d="m14.83 9.17 4.24-4.24"/><path d="m14.83 14.83 4.24 4.24"/><path d="m9.17 14.83-4.24 4.24"/><circle cx="12" cy="12" r="4"/>', trl: 'ui_tt_help', key: 'F1', desc: 'Help' },
  messageCircle:{ svg: '<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />', trl: null, key: null, desc: 'Talk' },   // lucide-static 1.88.0 message-circle, verbatim (G18 (4))
  circleHelp:{ svg: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>', trl: 'ui_tt_help', key: 'F1', desc: 'Help' },
  moreVert:  { svg: '<circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>', trl: null, key: '.', desc: 'More' },
  moreHoriz: { svg: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>', trl: null, key: '.', desc: 'More' },  // FLAT kebab — mobile ⋯ trigger (differs from Android's vertical ⋮); parity with erp/icons.js
  scissors:  { svg: '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>', trl: 'ui_tt_section', key: null, desc: 'Section Cut' },
  // §OUTLINER_TAXONOMY_REDESIGN.md §6b: X-Ray moved to `bone` (below) — Eye freed, repurposed as
  // the Role/Profession view-filter toggle (id:'roleFilter' in _actions). trl/desc updated so a
  // stale X-Ray tooltip can't leak if A.icon('eye',...) is ever called directly.
  eye:       { svg: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="1"/><path d="M18.944 12.33a1 1 0 0 0 0-.66 7.5 7.5 0 0 0-13.888 0 1 1 0 0 0 0 .66 7.5 7.5 0 0 0 13.888 0"/>', trl: null, key: 'r', desc: 'Role View' },
  clipboard: { svg: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>', trl: 'ui_tt_issues', key: 'I', desc: 'Issues' },
  // §INSPECT_EARTH_ROAD: a person shovelling (Roadworks; Earthworks = excavator). 24x24 stroke icon, same convention as the rest.
  excavator: { svg: '<rect x="2" y="17" width="13" height="4" rx="2"/><path d="M4 17v-4h6v4"/><path d="M9 13l5-8"/><path d="M14 5l5 4"/><path d="M19 9l2 3.5-3.5.5z"/>', trl: null, key: 'u', desc: 'Earthworks' },
  shovelling: { svg: '<circle cx="8" cy="4" r="2"/><path d="M8 6.5l2 5.5"/><path d="M10 12l-3 7"/><path d="M10 12l3 7"/><path d="M8.6 8.6L13 11.5"/><path d="M5 9l12 9"/><path d="M17 18l3.2 1.8-1.6 2.4-3.2-1.8z"/><path d="M2 22h8"/>', trl: null, key: 'u', desc: 'Earthworks' },
  signpost:  { svg: '<path d="M12 13v8"/><path d="M12 3v3"/><path d="M2.354 10.354a1.207 1.207 0 0 1 0-1.708l2.06-2.06A2 2 0 0 1 5.828 6h12.344a2 2 0 0 1 1.414.586l2.06 2.06a1.207 1.207 0 0 1 0 1.708l-2.06 2.06a2 2 0 0 1-1.414.586H5.828a2 2 0 0 1-1.414-.586z"/>', trl: 'ui_tt_roadstd', key: 'J', desc: 'Road standards' },  // real Lucide v1.25.0 `signpost` (unpkg lucide-static@1.25.0)
  triangle:  { svg: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>', trl: 'ui_tt_clash', key: null, desc: 'Clash Matrix' },
  // STRUCTURAL_SANITY.md T4 — real Lucide v1.25.0 `shield-alert` path (unpkg.com/lucide-static@1.25.0), verified against the same version this file already cites elsewhere. Do not alter the path data.
  shieldAlert: { svg: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/>', trl: null, key: null, desc: 'Sanity' },
  // Real Lucide v1.25.0 "door-open" path, fetched and verified against the same lucide-static
  // version this file already cites elsewhere — do not alter the path data.
  doorOpen: { svg: '<path d="M11 20H2"/><path d="M11 4.562v16.157a1 1 0 0 0 1.242.97L19 20V5.562a2 2 0 0 0-1.515-1.94l-4-1A2 2 0 0 0 11 4.561z"/><path d="M11 4H8a2 2 0 0 0-2 2v14"/><path d="M14 12h.01"/><path d="M22 20h-3"/>', trl: null, key: null, desc: 'Egress' },
  plane:     { svg: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>', trl: 'ui_tt_fly', key: 'L', desc: 'Fly Tour' },
  layout:    { svg: '<rect width="18" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/>', trl: 'ui_tt_2d', key: '2', desc: '2D Plans' },
  palette:   { svg: '<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>', trl: 'ui_tt_sunglass', key: 'P', desc: 'Color Studio' },
  moon:      { svg: '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>', trl: 'ui_tt_night', key: 'N', desc: 'Night' },
  cloud:     { svg: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>', trl: 'ui_tt_shadow', key: 'H', desc: 'Shadow' },
  contrast:  { svg: '<circle cx="12" cy="12" r="10"/><path d="M12 18a6 6 0 0 0 0-12v12z"/>', trl: 'ui_tt_bg', key: 'B', desc: 'Background' },
  maximize:  { svg: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>', trl: 'ui_tt_fullscreen', key: null, desc: 'Fullscreen' },
  box:       { svg: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>', trl: 'ui_tt_bbox', key: 'Alt+Z', desc: 'Bounding Boxes' },
  camera:    { svg: '<path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"/><circle cx="12" cy="13" r="3"/>', trl: null, key: null, desc: 'Camera / View' },
  video:     { svg: '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>', trl: 'ui_tt_cinema', key: null, desc: 'Cinema Orbit' },
  // §CINEMA_ROW_ICONS (2026-07-18, user ask): Lucide, pulled verbatim (unpkg.com/lucide-static@1.25.0)
  aperture:  { svg: '<circle cx="12" cy="12" r="10" /><path d="m14.31 8 5.74 9.94" /><path d="M9.69 8h11.48" /><path d="m7.38 12 5.74-9.94" /><path d="M9.69 16 3.95 6.06" /><path d="M14.31 16H2.83" /><path d="m16.62 12-5.74 9.94" />', trl: null, key: 'Alt+S', desc: 'Still Refine' },
  footprints:{ svg: '<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z" /><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z" /><path d="M16 17h4" /><path d="M4 13h4" />', trl: null, key: 'Alt+P', desc: 'Populate' },
  // PILL_DRAWER_REORGANIZATION.md §NEW ICONS — Lucide, pulled verbatim 2026-07-05 (unpkg.com/lucide-static)
  bone:      { svg: '<path d="M17 10c.7-.7 1.69 0 2.5 0a2.5 2.5 0 1 0 0-5 .5.5 0 0 1-.5-.5 2.5 2.5 0 1 0-5 0c0 .81.7 1.8 0 2.5l-7 7c-.7.7-1.69 0-2.5 0a2.5 2.5 0 0 0 0 5c.28 0 .5.22.5.5a2.5 2.5 0 1 0 5 0c0-.81-.7-1.8 0-2.5Z" />', trl: 'ui_tt_xray', key: null, desc: 'X-Ray' },
  hardHat:   { svg: '<path d="M10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5" /><path d="M14 6a6 6 0 0 1 6 6v3" /><path d="M4 15v-3a6 6 0 0 1 6-6" /><rect x="2" y="15" width="20" height="4" rx="1" />', trl: null, key: null, desc: 'Inspect (unused, replaced by draftingCompass)' },
  draftingCompass: { svg: '<path d="m12.99 6.74 1.93 3.44" /><path d="M19.136 12a10 10 0 0 1-14.271 0" /><path d="m21 21-2.16-3.84" /><path d="m3 21 8.02-14.26" /><circle cx="12" cy="5" r="2" />', trl: null, key: null, desc: 'Inspect' },
  // ⚠ NOT the same thing as draftingCompass above, and the names are one letter apart in a list of
  // 68. `draftingCompass` is the DRAWING INSTRUMENT — a pair of legs and a pivot. `compass` is the
  // MAGNETIC ROSE — a ring and a needle. The sun-compass feature needs the rose; reusing the
  // instrument for it was considered and rejected as the wrong shape.
  compass:   { svg: '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"/>', trl: null, key: null, desc: 'Sun compass' },
  sailboat:  { svg: '<path d="M10 2v15" /><path d="M7 22a4 4 0 0 1-4-4 1 1 0 0 1 1-1h16a1 1 0 0 1 1 1 4 4 0 0 1-4 4z" /><path d="M9.159 2.46a1 1 0 0 1 1.521-.193l9.977 8.98A1 1 0 0 1 20 13H4a1 1 0 0 1-.824-1.567z" />', trl: null, key: null, desc: 'Navigate' },
  barChart:  { svg: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>', trl: 'ui_tt_export', key: null, desc: '4D/5D Export' },
  home:      { svg: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', trl: 'ui_tt_home', key: null, desc: 'Home' },
  // S266: Doc pill icons — New From Reference designer
  doc:       { svg: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>', trl: 'ui_tt_doc', key: 'D', desc: 'Document' },
  grid:      { svg: '<path d="M3 3h18v18H3z"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/>', trl: 'ui_tt_grid', key: null, desc: 'Grid' },
  table:     { svg: '<path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/>', trl: 'ui_tt_table', key: null, desc: 'Table' },
  next:      { svg: '<path d="m9 18 6-6-6-6"/>', trl: 'ui_tt_next', key: null, desc: 'Next Phase' },
  save:      { svg: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>', trl: 'ui_tt_save', key: null, desc: 'Save Design' },
  folderOpen: { svg: '<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>', trl: 'ui_tt_open', key: null, desc: 'Open Design' },
  // S266: MEP pipe icon (elbow pipe shape) + UBBL compliance checklist
  pipe:      { svg: '<path d="M12 2v6"/><path d="M12 8a4 4 0 0 1 4 4v0"/><path d="M16 12h6"/><path d="M10 8h4"/><path d="M16 10v4"/>', trl: 'ui_tt_mep', key: null, desc: 'MEP Routes' },
  checkList: { svg: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>', trl: 'ui_tt_ubbl', key: null, desc: 'UBBL Compliance' },
  // S266: Rosetta Stone — diamond gem icon (distinctive, calibration = precious)
  rosetta:   { svg: '<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/><path d="M12 21 6 9"/><path d="M12 21l6-12"/><path d="M8 3l4 6 4-6"/>', trl: 'ui_tt_rosetta', key: null, desc: 'Rosetta Stone' },
  // S266: Discipline selector — hub icon + per-discipline icons
  disciplines: { svg: '<circle cx="12" cy="12" r="3" fill="currentColor"/><circle cx="12" cy="4" r="2"/><circle cx="12" cy="20" r="2"/><circle cx="4" cy="12" r="2"/><circle cx="20" cy="12" r="2"/><circle cx="6.34" cy="6.34" r="2"/><circle cx="17.66" cy="6.34" r="2"/><circle cx="6.34" cy="17.66" r="2"/><circle cx="17.66" cy="17.66" r="2"/><line x1="12" y1="7" x2="12" y2="9"/><line x1="12" y1="15" x2="12" y2="17"/><line x1="7" y1="12" x2="9" y2="12"/><line x1="15" y1="12" x2="17" y2="12"/>', trl: 'ui_tt_disc', key: null, desc: 'Disciplines' },
  discSTR:   { svg: '<rect x="10" y="2" width="4" height="20"/><path d="M6 4h12"/><path d="M6 20h12"/>', trl: null, key: null, desc: 'Structural' },
  discARC:   { svg: '<path d="M3 21V8l9-6 9 6v13"/><path d="M9 21v-6h6v6"/>', trl: null, key: null, desc: 'Architectural' },
  discFP:    { svg: '<path d="M12 2v4"/><circle cx="12" cy="10" r="4"/><path d="M8 13l-2 6"/><path d="M16 13l2 6"/><path d="M12 14v5"/><circle cx="12" cy="10" r="1" fill="currentColor"/>', trl: null, key: null, desc: 'Fire Protection' },
  discACMV:  { svg: '<path d="M2 12c2-3 4-4 6-4s4 2 6 0 4-4 6-4"/><path d="M2 17c2-3 4-4 6-4s4 2 6 0 4-4 6-4"/><path d="M2 7c2-3 4-4 6-4s4 2 6 0 4-4 6-4"/>', trl: null, key: null, desc: 'ACMV' },
  discELEC:  { svg: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>', trl: null, key: null, desc: 'Electrical' },
  discPLMB:  { svg: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>', trl: null, key: null, desc: 'Plumbing' },
  discMEP:   { svg: '<path d="M12 2v6"/><path d="M12 8a4 4 0 0 1 4 4v0"/><path d="M16 12h6"/><path d="M10 8h4"/><path d="M16 10v4"/>', trl: null, key: null, desc: 'MEP General' },
  // P1 sunglass slider icons
  sun:       { svg: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>', trl: 'ui_sun', key: null, desc: 'Sun intensity' },
  sunDim:    { svg: '<circle cx="12" cy="12" r="4"/><path d="M12 4h.01"/><path d="M20 12h.01"/><path d="M12 20h.01"/><path d="M4 12h.01"/><path d="M17.66 6.34h.01"/><path d="M17.66 17.66h.01"/><path d="M6.34 17.66h.01"/><path d="M6.34 6.34h.01"/>', trl: 'ui_exposure', key: null, desc: 'Exposure' },
  lightbulb: { svg: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>', trl: 'ui_ambient', key: null, desc: 'Ambient' },
  sunrise:   { svg: '<path d="M12 2v8"/><path d="m4.93 10.93 1.41 1.41"/><path d="M2 18h2"/><path d="M20 18h2"/><path d="m19.07 10.93-1.41 1.41"/><path d="M22 22H2"/><path d="M16 18a4 4 0 0 0-8 0"/>', trl: 'ui_hemisphere', key: null, desc: 'Hemisphere' },
  // SPATIAL_PICKING_SPEC §S-3 — Lucide "route" verbatim (the warehouse pick-walk lens pill).
  route:     { svg: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>', trl: null, key: null, desc: 'Pick Walk' },
  // WH Walk UX §C-5 — switch-source mid-walk (Lucide rotateCcw, verbatim).
  rotateCcw: { svg: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>', trl: null, key: null, desc: 'Switch source' },
  // HISTORY_KNOB_DIAL.md rework: "W" = World history (cross-page) — two overlapping outline circles.
  worldHist: { svg: '<circle cx="9.5" cy="12" r="6.5"/><circle cx="14.5" cy="12" r="6.5"/>', trl: null, key: 'w', desc: 'World History' },
  // "Z" per-page timeline — three small overlapping dots, the MIDDLE one filled.
  docHist:   { svg: '<circle cx="8" cy="12" r="3"/><circle cx="12" cy="12" r="3" fill="currentColor"/><circle cx="16" cy="12" r="3"/>', trl: null, key: 'z', desc: 'Page history' },
  // Clear history (bomb) — Lucide bomb (lives in the W long-press drawer, NO keyboard shortcut).
  bomb:      { svg: '<circle cx="11" cy="13" r="9"/><path d="M14.35 4.65 16.3 2.7a2.41 2.41 0 0 1 3.4 0l1.6 1.6a2.4 2.4 0 0 1 0 3.4l-1.95 1.95"/><path d="m22 22-1.5-1.5"/><path d="m19 8 1-1"/>', trl: null, key: null, desc: 'Clear history' },
  // HR_BIM_Asset — ONE "FM / Operate" family icon (the 6 lenses now live in a drawer owned by hba_lens.js,
  // which carries its own per-lens icons). Lucide 'building-2' = the operate-phase / facilities cockpit.
  fmCockpit: { svg: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>', trl: null, key: null, desc: 'FM / Operate (unused, replaced by twoHeads)' },
  twoHeads:  { svg: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><path d="M16 3.128a4 4 0 0 1 0 7.744" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><circle cx="9" cy="7" r="4" />', trl: null, key: null, desc: 'Human-Asset' },
  barChart:  { svg: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>', trl: null, key: null, desc: 'Occupancy dashboard' },
  // PILLS_CONSOLIDATION_REVIEW_2026-07-03 §ICON MAP — one glyph = ONE meaning everywhere. These five
  // (Lucide, verbatim) break up the confirmed glyph collisions: checkList stays UBBL-only, maximize stays
  // Fullscreen-only, share stays Share-only, disciplines stays Disciplines-only, rotateCcw stays Switch-source-only.
  shieldCheck: { svg: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>', trl: null, key: null, desc: 'Verify Ledger' },
  scale:       { svg: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>', trl: null, key: null, desc: 'Business Rule' },
  locateFixed: { svg: '<line x1="2" x2="5" y1="12" y2="12"/><line x1="19" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="5"/><line x1="12" x2="12" y1="19" y2="22"/><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/>', trl: null, key: null, desc: 'Reset / Re-center View' },
  footprints:  { svg: '<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/><path d="M16 17h4"/><path d="M4 13h4"/>', trl: null, key: null, desc: 'Trace Lineage' },
  orbit:       { svg: '<circle cx="12" cy="12" r="3"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><path d="M10.4 21.9a10 10 0 0 0 9.941-15.416"/><path d="M13.5 2.1a10 10 0 0 0-9.841 15.416"/>', trl: null, key: null, desc: 'Gravity View' },
  waypoints:   { svg: '<circle cx="12" cy="4.5" r="2.5"/><path d="m10.2 6.3-3.9 3.9"/><circle cx="4.5" cy="12" r="2.5"/><path d="M7 12h10"/><circle cx="19.5" cy="12" r="2.5"/><path d="m13.8 17.7 3.9-3.9"/><circle cx="12" cy="19.5" r="2.5"/>', trl: null, key: null, desc: 'Untangle Graph' }
};

// §OUTLINER_TAXONOMY_REDESIGN.md §2 Layer 1: DISPLAY-ONLY word mapping for the raw discipline
// CODE (ACMV/ELEC/PLB/FP/MEP/STR/ARC) as stored in elements_meta.discipline / BOM discipline
// names. Every filter/query/DocCanvas.setActiveDisc still runs on the raw code — this only
// swaps rendered text. Fixed list, unmapped code falls back to itself (never blank/invented).
var DISC_LABELS = {
  ACMV: 'Air-Conditioning', ELEC: 'Electrical', PLB: 'Plumbing', PLMB: 'Plumbing',
  FP: 'Fire Protection', STR: 'Structure', ARC: 'Architecture', MEP: 'Mechanical & Electrical'
};
function friendlyDisc(code) { return DISC_LABELS[code] || code; }

// HISTORY_KNOB_DIAL.md — the W pill's long-press drawer.
//   §2026-07-06: Z (docHist) moved OUT to its own row in the Navigate drawer (see panels.js
//   _actions 'docHist') — only the dangerous bomb (clear history, warns first) stays hidden here.
function _histIconSvg(name, color) {
  var ic = ICONS[name];
  return '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" ' +
    'stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ic ? ic.svg : '') + '</svg>';
}
function _clearHistoryWithWarning() {
  // The timeline persists in localStorage (bim.hist.tree.<db>), NOT the SW cache — "clear cache" never
  // wiped it (this confused the user). The bomb is the one switch that does.
  // It must wipe BOTH stores: the per-page TIMELINE (bim.hist.tree.*) AND the cross-page WORLD log
  // (WholeHistory's bim.docHistory) — bug: the bomb only touched the timeline, so World History survived.
  if (window.confirm('Clear history for this page AND the world timeline?\nThis wipes the saved history (it lives in local storage, not the cache) and cannot be undone.')) {
    try { Object.keys(localStorage).filter(function (k) { return k.indexOf('bim.hist.tree') === 0; }).forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}
    if (window.UniversalHistory && UniversalHistory.clear) UniversalHistory.clear();
    // §HIST_CLEAR world: WholeHistory keeps its own bim.docHistory log — clear it too, then refresh the
    // overlay in place (if open) so it shows empty straight away rather than stale entries.
    var world = 'n/a';
    if (window.WholeHistory && WholeHistory.clear) {
      try { WholeHistory.clear(); world = 'cleared'; } catch (e) { world = 'err'; }
      try {
        var p = document.getElementById('whole-hist-panel');
        if (p && p.classList.contains('show') && WholeHistory.open) WholeHistory.open();  // re-render to empty
      } catch (e) {}
    }
    console.log('§HIST_CLEAR via=bomb confirmed world=' + world);
  } else { console.log('§HIST_CLEAR via=bomb cancelled'); }
}
function _worldHistDrawer(srcBtn) {
  var open = document.getElementById('whist-drawer');
  if (open) { open.remove(); return; }                 // long-press again toggles it shut
  if (!srcBtn) return;
  var r = srcBtn.getBoundingClientRect();
  var d = document.createElement('div'); d.id = 'whist-drawer';
  // PERPENDICULAR auto-layout — draw the drawer ACROSS the pill strip, never ALONG it (a parallel drawer
  // covers the neighbouring pills). Measure the strip container: a VERTICAL strip (viewer right-edge
  // #mobile-pill) → a ROW to the LEFT of W; a HORIZONTAL strip → a COLUMN ABOVE. Same dynamic rule as
  // erp idmp_pills/glassbowl_pills — self-correcting if a bar's orientation flips (the regression that bit
  // the ERP bar when it went vertical). Chip order (bomb, then Z): row → bomb left/far, Z right/adjacent.
  var _host = srcBtn.parentElement, _hr = _host ? _host.getBoundingClientRect() : r;
  var _vertical = _hr.height >= _hr.width;
  var _base = 'position:fixed;z-index:10000;display:flex;align-items:center;gap:6px;';
  if (_vertical) {
    d.style.cssText = _base + 'flex-direction:row;top:' + r.top + 'px;right:' +
      Math.max(8, Math.round(window.innerWidth - r.left + 6)) + 'px;';
  } else {
    d.style.cssText = _base + 'flex-direction:column;bottom:' + (window.innerHeight - r.top + 6) +
      'px;left:' + Math.max(8, r.left) + 'px;';
  }
  console.log('§PILL_DRAWER orient=' + (_vertical ? 'row(vertical-strip)' : 'col(horizontal-strip)'));
  function chip(name, title, color, onTap) {
    var b = document.createElement('button'); b.title = title; b.innerHTML = _histIconSvg(name, color);
    b.style.cssText = 'width:44px;height:44px;display:flex;align-items:center;justify-content:center;border:none;' +
      'border-radius:8px;background:rgba(20,20,40,0.85);color:' + color + ';cursor:pointer;' +
      'backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 2px 12px rgba(0,0,0,0.4);';
    b.addEventListener('pointerup', function (e) { e.stopPropagation(); onTap(); var dd = document.getElementById('whist-drawer'); if (dd) dd.remove(); });
    return b;
  }
  d.appendChild(chip('bomb', 'Clear history…', '#ff6b6b', _clearHistoryWithWarning));
  document.body.appendChild(d);
  setTimeout(function () {
    var off = function (ev) { var dd = document.getElementById('whist-drawer'); if (dd && !dd.contains(ev.target)) { dd.remove(); document.removeEventListener('pointerdown', off, true); } };
    document.addEventListener('pointerdown', off, true);
  }, 0);
  console.log('§PILL_DRAWER worldhist items=bomb');
}

function setupPanels(A) {
  // ── S265 Phase 5: A.icon() — standard icon button factory ──
  A.icon = function(name, opts) {
    opts = opts || {};
    var ic = ICONS[name];
    if (!ic) { console.warn('§ICON_MISS name=' + name); return document.createElement('button'); }
    var btn = document.createElement('button');
    var size = opts.size || 20;
    btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ic.svg + '</svg>';
    btn.title = (typeof _TRL !== 'undefined' && ic.trl && _TRL[ic.trl]) || opts.title || ic.desc || '';
    if (ic.trl) btn.setAttribute('data-trl-title', ic.trl);
    if (opts.active) btn.classList.add('active');
    if (opts.id) btn.id = opts.id;
    if (opts.onClick) btn.addEventListener('pointerup', function(e) { e.stopPropagation(); opts.onClick(e); });
    return btn;
  };

  // ── S265 Phase 5: A.createPanel() — reusable panel factory ──
  // §PANEL-ABSTRACTION (2026-07-06) — every caller of createPanel gets, for free:
  //   · draggable + close-by-× (pre-existing)
  //   · correct pill highlight even when THIS panel's own × closes it (common/pill_builder.js's
  //     MutationObserver auto-resyncs on any element add/remove — no manual call needed here)
  //   · Tab (native, real <button> rows) + Arrow-key row traversal (viewer/panel_nav.js, already
  //     built for the Find panel, now wired as every panel's default unless it opts out or brings
  //     its own richer opts.zones)
  //   · no-overlap desktop placement (A._placePanel) instead of every pane author hand-picking the
  //     next unused magic-number offset (see the row-of-hardcoded right:12/428/864 columns in
  //     hba_bom.js/hba_iot.js/hba_dashboard.js — that pattern silently collides the moment someone
  //     adds a 4th pane and forgets to bump the number)
  A.createPanel = function(id, opts) {
    opts = opts || {};
    var el = document.createElement('div');
    el.id = id;
    el.className = 'bim-panel';
    if (opts.style) Object.assign(el.style, opts.style);
    // Close button
    if (opts.closable !== false) {
      var closeBtn = document.createElement('span');
      closeBtn.className = 'bim-panel-close';
      closeBtn.innerHTML = '&times;';
      closeBtn.addEventListener('pointerup', function(e) {
        e.stopPropagation();
        el.style.display = 'none';
        if (opts.onClose) opts.onClose();
      });
      el.appendChild(closeBtn);
    }
    // Content
    if (opts.content) {
      if (typeof opts.content === 'string') { el.insertAdjacentHTML('beforeend', opts.content); }
      else { el.appendChild(opts.content); }
    }
    // §PANEL-NAV-AUTO: Arrow Up/Down through this panel's own <button> rows (Tab already reaches
    // them natively; Enter/Space already fire native <button> clicks). Opt out with opts.nav:false
    // (e.g. a panel with no row-shaped content), or supply opts.zones for accordion-style panels
    // (see navigate_find.js's own richer zones — this default only covers the common flat-list case).
    if (opts.nav !== false && window.PanelNav) {
      var _zones = opts.zones || [{ id: 'rows', items: function() { return el.querySelectorAll('button:not(.bim-panel-close)'); } }];
      window.PanelNav({ panel: el, zones: _zones, id: id, onClose: opts.onClose || function() { el.style.display = 'none'; } });
    }
    // Draggable
    if (opts.draggable !== false && A._makeDraggable) {
      A._makeDraggable(el);
    }
    // Pointer isolation (prevent canvas pick-through)
    el.addEventListener('pointerdown', function(e) { e.stopPropagation(); });
    // Register with focus system
    if (typeof _registerPanel === 'function') {
      var closeFn = opts.onClose || function() { el.style.display = 'none'; };
      _registerPanel(id.replace(/-/g, ''), el, null, closeFn);
    }
    el.style.display = 'none';
    document.body.appendChild(el);
    console.log('§PANEL_CREATE id=' + id);
    return el;
  };

  // §PANEL-PLACE (2026-07-06) — nearest free slot instead of a hardcoded magic-number column.
  // opts: { top, right, width, height } — width/height only need to be given when the panel is
  // still display:none at call time (can't measure a hidden element's real box); pass the same
  // numbers the panel's own inline style declares. Tries the default column, then cascades right→
  // left in (width+gap) steps against every OTHER currently-visible .bim-panel (from window._panels,
  // the existing panel-focus registry in scene.js — no new tracking list invented); falls back to
  // the default slot (stacked) if every column in range is occupied, never throws/loops forever.
  A._placePanel = function(el, opts) {
    opts = opts || {};
    var top = opts.top != null ? opts.top : 54;
    var right0 = opts.right != null ? opts.right : 12;
    var gap = 16;
    var width = opts.width || el.offsetWidth || 320;
    var height = opts.height || el.offsetHeight || 300;
    function rectAt(right) {
      var left = window.innerWidth - right - width;
      return { left: left, right: left + width, top: top, bottom: top + height };
    }
    function overlaps(a, b) { return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }
    var others = (window._panels || []).filter(function(p) {
      return p.el !== el && p.el.classList && p.el.classList.contains('bim-panel') &&
             p.el.style.display !== 'none' && p.el.offsetWidth > 0;
    }).map(function(p) { var r = p.el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; });
    for (var col = 0; col < 12; col++) {
      var right = right0 + col * (width + gap);
      var cand = rectAt(right);
      if (cand.left < 8) break;   // ran off the left edge of the viewport
      if (!others.some(function(o) { return overlaps(cand, o); })) {
        el.style.right = right + 'px'; el.style.left = 'auto'; el.style.top = top + 'px';
        console.log('§PANEL_PLACE id=' + el.id + ' col=' + col + ' right=' + right + ' others=' + others.length);
        return;
      }
    }
    el.style.right = right0 + 'px'; el.style.top = top + 'px';
    console.log('§PANEL_PLACE_FALLBACK id=' + el.id + ' (no free column in range, others=' + others.length + ')');
  };

  // §PANEL_FIT (bim-compiler MOBILE_PERF.md §P1 SPEC 4): on a phone, any .bim-panel opening is kept inside
  // the viewport — one generic rule instead of per-panel mobile positions (Settings opened at left:320,
  // the JSON editor at left:624, both partly off a ~400px phone). Desktop keeps A._placePanel.
  A._fitPanelToViewport = function(el) {
    var vw = window.innerWidth, vh = window.innerHeight, m = 8;
    var r = el.getBoundingClientRect();
    var from = Math.round(r.left) + ',' + Math.round(r.top) + ' w' + Math.round(r.width);
    if (r.width > vw - 2 * m) { el.style.width = (vw - 2 * m) + 'px'; el.style.boxSizing = 'border-box'; r = el.getBoundingClientRect(); }
    var left = Math.min(Math.max(r.left, m), vw - m - r.width);
    var top = Math.min(Math.max(r.top, m), Math.max(m, vh - m - Math.min(r.height, vh - 2 * m)));
    if (Math.round(left) !== Math.round(r.left) || Math.round(top) !== Math.round(r.top)) {
      el.style.right = 'auto'; el.style.bottom = 'auto'; el.style.left = left + 'px'; el.style.top = top + 'px';
    }
    if (r.height > vh - 2 * m) { el.style.maxHeight = (vh - 2 * m) + 'px'; el.style.overflowY = 'auto'; }
    console.log('§PANEL_FIT id=' + el.id + ' from=' + from + ' to=' + Math.round(left) + ',' + Math.round(top) + ' w' + Math.round(el.getBoundingClientRect().width) + ' vw=' + vw);
  };

  // §PEEK (bim-ootb NLP_GUIDED_CATEGORIES.md "M15 build spec"; owner: panels rest minimal so the building is seen in AR): the ONE
  // way a phone panel rests as a single line with a grab handle. o = { id, edge: 'top'|'bottom' (the side the handle is on),
  // hide: [selectors of the full content], line: () => html }. Tap the handle or line = the other state; a drag away from the
  // content's side = full. Returns el._peek { set(min), min() }. Phone only; a caller on desktop gets null.
  A.peekPanel = function(el, o) {
    if (!el || !(A.sheets && A.sheets.active)) return null;
    if (el._peek) return el._peek;
    if (!document.getElementById('bim-peek-style')) {
      var st = document.createElement('style'); st.id = 'bim-peek-style';
      st.textContent = '.bim-peek-line{display:none;touch-action:none;cursor:grab;font:13px/1.5 sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
        '.bim-peek-min>.bim-peek-line{display:block}.bim-peek-min [data-peek-full]{display:none!important}' +
        // Rail fold spec (NLP_GUIDED_CATEGORIES.md): a bottom SHEET resting as one line stops short of the ⋯ (it sits in the top layer, over the ⋯); --bim-peek-gap = set() below
        '.bim-sheet.bim-peek-min[popover]:popover-open{right:var(--bim-peek-gap,0px)!important;width:auto!important;border-top-right-radius:8px!important}' +
        '.bim-peek-handle{touch-action:none;cursor:grab;height:22px}.bim-peek-handle[data-edge=top]{position:absolute;left:0;right:0;top:0}' +
        '.bim-peek-handle[data-edge=bottom]{margin:2px -40px -8px -12px}' +
        '.bim-peek-handle[data-edge=bottom]::before{content:"";display:block;width:40px;height:4px;margin:0 auto;position:relative;top:9px;border-radius:2px;background:rgba(255,255,255,.45)}';
      document.head.appendChild(st);
    }
    var line = document.createElement('div'); line.className = 'bim-peek-line'; line.style.padding = o.edge === 'top' ? '4px 12px 8px' : '0';
    var grip = document.createElement('div'); grip.className = 'bim-peek-handle'; grip.setAttribute('data-edge', o.edge); grip.setAttribute('role', 'button'); grip.setAttribute('aria-label', 'Show more or less');
    var last = null, from = null;
    function paint() {
      (o.hide || []).forEach(function(s) { var n = el.querySelector(s); if (n && !n.hasAttribute('data-peek-full')) n.setAttribute('data-peek-full', ''); });
      var h = String(o.line() || ''); if (h !== last) { last = h; line.innerHTML = h; }
    }
    var api = { min: function() { return el.classList.contains('bim-peek-min'); },
      set: function(min) { paint(); if (api.min() === !!min) return;
        var t = document.getElementById('mobile-trigger'), tr = t && getComputedStyle(t).display !== 'none' ? t.getBoundingClientRect() : null, gap = tr && tr.width > 0 && tr.bottom > innerHeight - 80 ? Math.max(0, Math.round(innerWidth - tr.left + 6)) : 0;
        if (min) document.documentElement.style.setProperty('--bim-peek-gap', gap + 'px');
        el.classList.toggle('bim-peek-min', !!min); grip.setAttribute('aria-expanded', min ? 'false' : 'true');
        console.log('§PEEK id=' + o.id + ' state=' + (min ? 'min' : 'full') + ' h=' + Math.round(el.getBoundingClientRect().height) + ' vh=' + innerHeight + (min ? ' gap=' + gap : '')); } };
    [line, grip].forEach(function(t) {
      t.addEventListener('pointerdown', function(e) { e.stopPropagation();   // or CommonDrag arms on the panel and steals the pointer
        from = { id: e.pointerId, y: e.clientY }; try { t.setPointerCapture(e.pointerId); } catch (x) {} });
      t.addEventListener('pointerup', function(e) {
        if (!from || from.id !== e.pointerId) return;
        var dy = e.clientY - from.y; from = null;
        if (Math.abs(dy) < 8) api.set(!api.min());
        else if (Math.abs(dy) >= 20) api.set((o.edge === 'top') === (dy > 0));   // top handle: down = less; bottom handle: up = less
      });
    });
    if (o.edge === 'top') { el.insertBefore(line, el.firstChild); el.appendChild(grip); } else { el.appendChild(line); el.appendChild(grip); }
    new MutationObserver(paint).observe(el, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['style'] });
    return (el._peek = api);
  };

  // §SHEET (bim-compiler MOBILE_PERF §P2 SPEC): on a phone, ONE way to close any panel — Android Back, a tap on
  // the model, a swipe down, or its own ✕ — and only one panel open at a time. A "sheet" is every shown .bim-panel
  // (whoever made it) plus the panel systems that are not .bim-panels (ADAPTERS below). Selection card and
  // mode controls (walk / tour / section / precision) are deliberately NOT sheets. Desktop never enters this.
  A.sheets = (function() {
    var api = { active: false, open: [], disable: function() { api._off = true; } };
    if (!(window._caps && window._caps.phone)) return api;
    api.active = true;
    // §SHEET_TOPLAYER (bim-compiler MOBILE_PERF §P6 PANELS BUILD SPEC, owner-approved redesign): an open sheet goes into the
    // browser's TOP LAYER (Popover API, popover="manual") and sits as a BOTTOM SHEET. manual, not auto: auto's light dismiss
    // lets the closing tap fall through to the model (it would select) — the tap-close + swallow below stays. ?sheetpop=0 = off.
    var _pop = typeof HTMLElement.prototype.showPopover === 'function' && !/[?&]sheetpop=0/.test(location.search);
    if (_pop) {
      var st = document.createElement('style'); st.id = 'bim-sheet-style';
      st.textContent =
        // the browser's popover defaults, undone at zero specificity so each panel keeps its own look
        ':where(.bim-sheet[popover],.bim-sheet-modal[popover]){inset:auto;margin:0;border:0 none;padding:0;overflow:visible;color:inherit;background-color:transparent;width:auto;height:auto}' +
        // bottom sheet: beats the inline left/top/width the placers wrote; enters with translate+opacity only (compositor)
        '.bim-sheet[popover]:popover-open{position:fixed!important;left:0!important;right:0!important;top:auto!important;bottom:0!important;margin:0!important;' +
        'width:100%!important;min-width:0!important;max-width:none!important;max-height:70vh!important;overflow:auto!important;' +
        'box-sizing:border-box!important;border-radius:14px 14px 0 0!important;transform:none!important;padding-top:18px!important;pointer-events:auto!important;animation:bimSheetIn .16s ease-out}' +
        // the grab strip: the top 18 px of every sheet are free (whatever the panel's own layout) — where a swipe down starts
        '.bim-sheet[popover]:popover-open::before{content:"";position:absolute;left:50%;top:7px;width:40px;height:4px;margin-left:-20px;border-radius:2px;background:rgba(255,255,255,.35);pointer-events:none}' +
        '@keyframes bimSheetIn{from{translate:0 24px;opacity:.4}to{translate:0 0;opacity:1}}';
      document.head.appendChild(st);
    }
    console.log('§SHEET_TOPLAYER ' + (_pop ? 'on' : 'off'));
    // a panel that already IS a full-screen modal (its own backdrop, e.g. World History) keeps its layout: top layer only
    function _lift(el) {
      try { var r = el.getBoundingClientRect(), modal = r.width >= innerWidth * 0.95 && r.height >= innerHeight * 0.9;
        if (!el.hasAttribute('popover')) el.setAttribute('popover', 'manual'); el.classList.add(modal ? 'bim-sheet-modal' : 'bim-sheet');
        if (!el.matches(':popover-open')) el.showPopover(); return modal ? 'modal' : 'bottom'; }
      catch (e) { console.warn('§SHEET_TOPLAYER_ERR id=' + (el.id || '?') + ' ' + e.message); return false; }
    }
    function _drop(el) {
      if (!el.hasAttribute('popover')) return;
      try { if (el.matches(':popover-open')) el.hidePopover(); } catch (e) {}
      el.removeAttribute('popover'); el.classList.remove('bim-sheet', 'bim-sheet-modal');
    }
    var ADAPTERS = [
      { id: 'cmd-palette', get: function() { return document.getElementById('cmd-palette'); },
        close: function() { if (window.showCommandPalette) window.showCommandPalette(); } },
      { id: 'whole-hist-panel', get: function() { return document.getElementById('whole-hist-panel'); },
        close: function() { if (window.WholeHistory && WholeHistory.close) WholeHistory.close(); } },
      { id: 'clash-matrix', get: function() { return A._clashMatrixDiv || null; },
        close: function() { if (window._shortcuts && window._shortcuts.c) window._shortcuts.c(); } },
      // §SHEET_CLASH_LIST (bim-compiler MOBILE_PERF §2026-11-28 CHECKS, finding 1): the clash LIST a matrix cell opens was a floating
      // panel under the pill rail on a phone. As a sheet it replaces the matrix (the 'c' close removes the matrix only), sits in the
      // top layer, and closes by swipe / Back / a tap on the model; its close keeps the matrix code path (_dismissClashes(true)). ?sheetclashlist=0 = off.
      { id: 'clash-list', get: function() { return /[?&]sheetclashlist=0/.test(location.search) ? null : (A._clashListDiv || null); },
        close: function() { if (A._dismissClashes) A._dismissClashes(true); } },
      // the Issue Log (Send to HQ / Get from team live in it): a plain #issues-panel, opened by toggleIssues — one sheet like the rest
      { id: 'issues-panel', get: function() { return document.getElementById('issues-panel'); },
        close: function() { if (A.toggleIssues && document.getElementById('issues-panel').classList.contains('active')) A.toggleIssues(); } }
    ];
    api.adapters = ADAPTERS;   // a lazy module adds its own sheet (WO-24 task_mission.js)
    var CONTROL = /^(INPUT|BUTTON|SELECT|TEXTAREA|A|LABEL)$/;
    var _via = new Map(), _histPushed = false, _ignorePop = false, _queued = false, _swipe = null, _tap = null;
    // §SHEET_SWALLOW (owner 2026-11-27: "its closing has to be intuitive and not spill thru to the back icons"): a sheet that
    // closes while a finger is still down (swipe, or a close-on-pointerdown control) uncovers whatever lies beneath; the
    // lift would then fire THAT icon. The rest of such a gesture (its pointerup + click) is swallowed. ?sheetswallow=0 = off.
    var _down = null, _swallow = null, _swallowClickUntil = 0, _swallowOn = !/[?&]sheetswallow=0/.test(location.search);
    function _shown(el) {
      if (!el || !el.isConnected || el.offsetWidth === 0) return false;
      var cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden';
    }
    function _name(s) { return s.adapter ? s.adapter.id : (s.el.id || 'bim-panel'); }
    function _scan() {
      var out = [];
      document.querySelectorAll('.bim-panel').forEach(function(el) { if (_shown(el)) out.push({ el: el, adapter: null }); });
      ADAPTERS.forEach(function(a) { var el = a.get(); if (_shown(el) && !out.some(function(s) { return s.el === el; })) out.push({ el: el, adapter: a }); });
      return out;
    }
    function _close(s, via) {
      _via.set(s.el, via);
      if (s.adapter) { s.adapter.close(); }
      else {
        // the panel's own ✕, so its onClose runs. NOT bubbling: a bubbling synthetic pointerup reaches the orbit
        // controls' document listener and throws (no tracked pointer) — caught by W-MOBILE-P2.
        var x = s.el.querySelector('.bim-panel-close');
        if (x) { x.dispatchEvent(new PointerEvent('pointerup', { bubbles: false })); if (_shown(s.el)) x.click(); }
      }
      if (_shown(s.el)) s.el.style.display = 'none';   // a close that did not hide is still a close
    }
    function _sync() {
      _queued = false;
      if (api._off) return;
      if (_rowWatch) _rowLook();
      var now = _scan(), prev = api.open;
      var opened = now.filter(function(s) { return !prev.some(function(p) { return p.el === s.el; }); });
      var gone = prev.filter(function(p) { return !now.some(function(s) { return s.el === p.el; }); });
      if (gone.length && _down !== null && _swallowOn) { _swallow = _down; console.log('§SHEET_SWALLOW armed pointer=' + _down); }
      gone.forEach(function(p) {
        if (_pop) _drop(p.el);
        console.log('§SHEET_CLOSE id=' + _name(p) + ' via=' + (_via.get(p.el) || 'other'));
        _via.delete(p.el);
      });
      var kept = prev.filter(function(p) { return now.some(function(s) { return s.el === p.el; }); });
      opened.forEach(function(s) {
        // one at a time: the newcomer replaces whatever was open
        kept.slice().forEach(function(k) { _close(k, 'replace'); console.log('§SHEET_REPLACE closed=' + _name(k) + ' by=' + _name(s)); });
        kept = [];
        // above the pill rail: a low-z panel (World History z 61, Clash Matrix) had its ✕ under the right-edge pills (W-MOBILE-P2).
        // The top layer is above every z-index; the z bump stays ONLY for a browser without the Popover API.
        var how = _pop && _lift(s.el);
        if (how) console.log('§SHEET_OPEN id=' + _name(s) + ' n=1 layer=top sheet=' + how);
        else {
          var z = parseInt(getComputedStyle(s.el).zIndex, 10);
          if (!(z >= 1000)) s.el.style.zIndex = '1000';
          console.log('§SHEET_OPEN id=' + _name(s) + ' n=1 z=' + (z >= 1000 ? z : '1000(was ' + (isNaN(z) ? 'auto' : z) + ')'));
        }
        kept.push(s);
      });
      api.open = _scan();
      if (api.open.length && !_histPushed) {
        history.pushState({ bimSheet: 1 }, ''); _histPushed = true; console.log('§SHEET_HIST push');
      } else if (!api.open.length && _histPushed) {
        _histPushed = false;
        if (history.state && history.state.bimSheet) { _ignorePop = true; history.back(); setTimeout(function() { _ignorePop = false; }, 1000); console.log('§SHEET_HIST consume'); }
      }
    }
    function _queue() { if (!_queued) { _queued = true; requestAnimationFrame(_sync); } }
    api._sync = _sync;
    api.closeTop = function(via) { var top = api.open[api.open.length - 1]; if (top) _close(top, via || 'other'); _sync(); return !!top; };
    new MutationObserver(_queue).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
    window.addEventListener('popstate', function() {
      if (_ignorePop) { _ignorePop = false; return; }
      if (api._off || !_histPushed) return;
      _histPushed = false;          // this Back consumed our entry
      api.closeTop('back');
    });
    // Tap on the model: close the sheet; clearing the pick guard means no pick / measure point (picking.js §PICK_GUARD).
    // The event itself is NOT stopped, so the orbit controls still see their pointerup.
    // real fingers only: the manager closes a panel by sending its ✕ a SYNTHETIC pointerup, which must not end the gesture
    document.addEventListener('pointerdown', function(e) { if (e.isTrusted) { _down = e.pointerId; _swallow = null; } }, true);
    document.addEventListener('pointercancel', function(e) { if (e.isTrusted) _down = null; }, true);
    document.addEventListener('click', function(e) {
      if (performance.now() < _swallowClickUntil) { _swallowClickUntil = 0; e.stopImmediatePropagation(); e.preventDefault(); console.log('§SHEET_SWALLOW click'); }
    }, true);
    document.addEventListener('pointerdown', function(e) {
      if (api._off || !api.open.length) { _tap = null; _swipe = null; return; }
      _tap = (A.canvas && e.target === A.canvas) ? { x: e.clientX, y: e.clientY } : null;
      _swipe = null;
      if (CONTROL.test(e.target.tagName) || (e.target.closest && e.target.closest('button,input,select,textarea,a,[role=slider]'))) return;
      var s = api.open.find(function(o) { return o.el.contains(e.target); });
      if (!s) return;
      for (var n = e.target; n && n !== s.el.parentNode; n = n.parentNode) if (n.scrollTop > 0) return;   // scrolled content scrolls
      _swipe = { s: s, x: e.clientX, y: e.clientY };
    }, true);
    document.addEventListener('pointermove', function(e) {
      if (!_swipe) return;
      var dy = e.clientY - _swipe.y, dx = Math.abs(e.clientX - _swipe.x);
      if (dy >= 60 && dy > dx) { var s = _swipe.s; _swipe = null;
        if (s.el._peek && !s.el._peek.min()) { s.el._peek.set(true); return; }   // §PEEK: down on a full peek panel = its one line, not closed
        _close(s, 'swipe'); _sync(); }
    }, true);
    document.addEventListener('pointerup', function(e) {
      if (e.isTrusted && _swallow !== null && e.pointerId === _swallow) {
        _swallow = null; _down = null; _swipe = null; _tap = null; _swallowClickUntil = performance.now() + 600;
        e.stopImmediatePropagation(); e.preventDefault();
        console.log('§SHEET_SWALLOW pointerup on=' + ((e.target && (e.target.id || e.target.tagName)) || '?'));
        return;
      }
      if (e.isTrusted) _down = null;   // cleared BEFORE any close below, so a canvas-tap close never arms a swallow of the NEXT tap
      _swipe = null;
      if (!_tap || api._off || !api.open.length) { _tap = null; return; }
      var d = Math.hypot(e.clientX - _tap.x, e.clientY - _tap.y); _tap = null;
      if (d > 8) return;   // a drag orbits, it does not close
      var top = api.open[api.open.length - 1];
      if (top && top.el._peek && top.el._peek.min()) return;   // §PEEK: a resting one-line panel is not in the way; a tap on the model is for the model
      A._canvasPointerDown = false;
      api.closeTop('canvas');
    }, true);
    // §SHEET_ROW_PROMPT (owner 2026-11-27, phone: tapping Walk in the Navigate drawer opened the Walk prompt UNDER the drawer — its SET
    // button covered until the drawer was swiped away). Rule, generic (no per-row code): a drawer row whose action opens its OWN
    // prompt / dialog closes the drawer. The prompt (#walk-anchor-prompt and the like) is a plain fixed element, not a .bim-panel, so
    // the manager never saw it and the top-layer drawer sat above it. Detect it by effect: snapshot the prompts before the row's
    // action, look again once the action has run; a NEW prompt that overlaps the open sheet = close the sheet that held the row.
    // Prompt = a shown, position:fixed, top-level element (or open <dialog>) outside every sheet, with a control to answer it.
    // A toast or a HUD (no control) does not count. ?sheetrow=0 = off (the witness red control).
    var _rowOn = !/[?&]sheetrow=0/.test(location.search);
    function _prompts() {
      var out = [];
      Array.prototype.forEach.call(document.body.children, function(el) {
        if (el.classList.contains('bim-panel') || el.hasAttribute('popover') || !_shown(el)) return;
        if (getComputedStyle(el).position !== 'fixed' || !el.querySelector('button,input,select,textarea,a[href]')) return;
        if (api.open.some(function(s) { return s.el === el || s.el.contains(el); })) return;
        if (ADAPTERS.some(function(a) { return a.get() === el; })) return;   // a sheet through an adapter: the manager's own replace handles it
        out.push(el);
      });
      Array.prototype.forEach.call(document.querySelectorAll('dialog[open]'), function(el) { if (out.indexOf(el) < 0 && _shown(el)) out.push(el); });
      return out;
    }
    // The watch stays armed ROW_WATCH_MS after the tap: a prompt that opens a beat later (Fly's scrub bar) is the same row's prompt.
    // Looked at on every DOM change (_sync, driven by the observer below) and once more when the window ends.
    var _rowWatch = null, ROW_WATCH_MS = 3000;
    function _rowLook() {
      var w = _rowWatch; if (!w) return;
      if (!w.held.some(function(s) { return _shown(s.el); })) { _rowWatch = null; return; }   // the sheet is already gone (replaced / closed)
      var fresh = _prompts().filter(function(p) { return w.before.indexOf(p) < 0; });
      var hit = fresh.find(function(p) {
        var r = p.getBoundingClientRect();
        return w.held.some(function(s) { if (!_shown(s.el)) return false; var o = s.el.getBoundingClientRect();
          return r.left < o.right && o.left < r.right && r.top < o.bottom && o.top < r.bottom; });
      });
      if (hit) {
        _rowWatch = null;
        console.log('§SHEET_ROW_PROMPT row=' + w.rid + ' prompt=' + (hit.id || hit.tagName) + ' closes=' + w.held.map(_name).join(','));
        w.held.forEach(function(s) { if (_shown(s.el)) _close(s, 'row-prompt'); }); _sync();
      } else if (performance.now() > w.until) _rowWatch = null;
    }
    function _rowGuard(e) {
      if (api._off || !_rowOn || !api.open.length) return;
      var t = e.target, row = t && t.closest && t.closest('.bim-drawer-row');
      if (!row) return;
      var held = api.open.filter(function(s) { return s.el.contains(row); });
      if (!held.length) return;
      var w = _rowWatch = { held: held, before: _prompts(), rid: row.id || 'row', until: performance.now() + ROW_WATCH_MS };
      setTimeout(_rowLook, 0);   // after the row's own handler (same dispatch) has run
      setTimeout(function() { if (_rowWatch === w) { _rowLook(); _rowWatch = null; } }, ROW_WATCH_MS + 50);
    }
    document.addEventListener('pointerup', _rowGuard, true);
    document.addEventListener('click', function(e) { if (e.detail === 0) _rowGuard(e); }, true);   // keyboard activation
    console.log('§SHEET_READY adapters=' + ADAPTERS.map(function(a) { return a.id; }).join(','));
    return api;
  })();

  // §PANEL-AUTOPLACE — call A._placePanel automatically the instant ANY .bim-panel transitions from
  // hidden to visible, regardless of who created it or how. Only fires on that one transition (a
  // per-element _bimPanelVisible flag), so it never fights A._makeDraggable's own left/top writes
  // while a panel is already open and being dragged around.
  if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined' && document.body) {
    var _placeObserver = new MutationObserver(function(muts) {
      muts.forEach(function(m) {
        var pel = m.target;
        if (!pel.classList || !pel.classList.contains('bim-panel')) return;
        var visibleNow = pel.style.display !== 'none';
        if (visibleNow && !pel._bimPanelVisible) { if (window._isMobile) A._fitPanelToViewport(pel); else A._placePanel(pel); }
        pel._bimPanelVisible = visibleNow;
      });
    });
    _placeObserver.observe(document.body, { attributes: true, attributeFilter: ['style'], subtree: true });
  }

  // ── S265 Phase 5 P1: Build Color Palette slider panel ──
  A._buildSunglassPanel = function() {
    var existing = document.getElementById('sunglass-slider-panel');
    if (!existing) return;
    // Replace the placeholder with a proper bim-panel
    existing.className = 'bim-panel';
    // §PANEL-SPREAD: upper-left — was top:90/right:70, same spot as Settings/drawers/JSON editor.
    existing.style.cssText = 'display:none; top:70px; left:16px; min-width:220px; max-width:280px;';

    // Close button
    var closeBtn = document.createElement('span');
    closeBtn.className = 'bim-panel-close';
    closeBtn.innerHTML = '&times;';
    closeBtn.addEventListener('pointerup', function(e) {
      e.stopPropagation();
      if (typeof window.toggleSunglass === 'function') toggleSunglass();
    });
    existing.appendChild(closeBtn);

    // Slider row helper — icon + range + fade-value
    function sliderRow(iconName, sliderId, valId, min, max, val, step, onInput, ctl) {
      var row = document.createElement('div');
      row.className = 'bim-slider-row';
      // Icon button
      var btn = A.icon(iconName, { size: 18 });
      row.appendChild(btn);
      // Slider
      var inp = document.createElement('input');
      inp.type = 'range'; inp.id = sliderId;
      inp.min = String(min); inp.max = String(max); inp.step = String(step);
      inp.value = String(val);
      row.appendChild(inp);
      // Value label (hidden until drag)
      var valSpan = document.createElement('span');
      valSpan.className = 'bim-slider-val';
      valSpan.id = valId;
      valSpan.textContent = Number(val).toFixed(step < 1 ? 2 : 0);
      row.appendChild(valSpan);

      var fadeTimer = null;
      inp.addEventListener('input', function() {
        valSpan.classList.add('visible');
        if (fadeTimer) clearTimeout(fadeTimer);
        fadeTimer = setTimeout(function() { valSpan.classList.remove('visible'); }, 1000);
        if (onInput) onInput(inp.value);
        if (ctl && window.PanelControls) PanelControls.notify('palette', ctl.id);
      });
      if (ctl && window.PanelControls) PanelControls.declare('palette', { id: ctl.id, label: ctl.label, type: 'range', min: min, max: max, step: step, get: ctl.get,
        set: function(v) { inp.value = String(v); if (onInput) onInput(inp.value); } });
      // Show value on pointerdown too
      inp.addEventListener('pointerdown', function() { valSpan.classList.add('visible'); });
      return row;
    }

    // Row 1: Palette / Color Studio (ambience 0-100)
    existing.appendChild(sliderRow('palette', 'sunglass-slider', 'sunglass-val', 0, 100, 0, 1, function(v) {
      if (typeof updateAmbience === 'function') updateAmbience(v);
    }, { id: 'ambience', label: 'Ambience', get: function() { return Number(A._ambienceTick || 0); } }));

    // Separator
    var sep = document.createElement('hr');
    sep.style.cssText = 'border:none;border-top:1px solid rgba(255,255,255,0.1);margin:4px 0';
    existing.appendChild(sep);

    // Row 2: Sun (0-5.0)
    existing.appendChild(sliderRow('sun', 'sl-sun', 'sl-sun-val', 0, 5.0, 1.4, 0.05, function(v) {
      if (typeof updateLighting === 'function') updateLighting('sun', v);
    }, { id: 'sun', label: 'Sun', get: function() { return A.sun.intensity; } }));
    // Row 3: Aperture / Exposure (0.1-3.0)
    existing.appendChild(sliderRow('sunDim', 'sl-exposure', 'sl-exposure-val', 0.1, 3.0, 0.45, 0.05, function(v) {
      if (typeof updateLighting === 'function') updateLighting('exposure', v);
    }, { id: 'exposure', label: 'Exposure', get: function() { return A.renderer.toneMappingExposure; } }));
    // Row 4: Ambient (0-2.0)
    existing.appendChild(sliderRow('lightbulb', 'sl-ambient', 'sl-ambient-val', 0, 2.0, 0.25, 0.01, function(v) {
      if (typeof updateLighting === 'function') updateLighting('ambient', v);
    }, { id: 'ambient', label: 'Ambient', get: function() { return A.ambient.intensity; } }));
    // Row 5: Hemisphere (0-2.0)
    existing.appendChild(sliderRow('sunrise', 'sl-hemi', 'sl-hemi-val', 0, 2.0, 0.40, 0.01, function(v) {
      if (typeof updateLighting === 'function') updateLighting('hemi', v);
    }, { id: 'hemi', label: 'Hemisphere', get: function() { return A.hemi.intensity; } }));

    // §SHADOW-GROUND MERGE (PILL_DRAWER_REORGANIZATION.md): the old separate 4-button Ground
    // picker (None/Grass/Earth/Paved) is REMOVED here — replaced by the single Shadow+Ground
    // cycle swatch appended by _extendVisualFxPanel()/_buildShadowGroundRow() further down
    // (runs after _actions exists, reusing the 'shadow' action's real fn/isActive).

    // Separator
    var sepCinema = document.createElement('hr');
    sepCinema.style.cssText = 'border:none;border-top:1px solid rgba(255,255,255,0.1);margin:4px 0';
    // §P1 SPEC 3: the whole cinema row (Still Alt+S / Populate Alt+P / MaxQ Alt+C) is not shown on a phone — all three
    // live in the effects parts, which phones never build (fx_composer.js §EFFECTS_SKIP; maxq_start.js §MAXQ_FAIL;
    // A.togglePopulate is never defined there, W-MOBILE-P1 §P1_POPULATE).
    if (!window._caps.phone) existing.appendChild(sepCinema);

    // §CINEMA_ROW_ICONS (2026-07-18, user ask): Still Refine (Alt+S) / Populate (Alt+P) / Cinema
    // Orbit (Alt+C) — one icon-only row, no label text (dropped "Cinema Orbit (24s)" so all 3 fit
    // on a single line). Was 1 button + text; now 3 buttons, active-state highlighted via the
    // existing .bim-slider-row button.active CSS rule (viewer.html).
    var cinemaRow = document.createElement('div');
    cinemaRow.className = 'bim-slider-row';
    cinemaRow.style.cssText = 'gap:8px;align-items:center;justify-content:center';

    function _refreshCinemaRowIcons() {
      // §CINEMA_ROW_BUSY: busy (pulsing) takes priority over active (steady) — both flags can be
      // true at once (e.g. _stillRefineActive is true for the whole frozen-still lifetime, busy
      // only while it's still converging) so busy must be checked first to show the right state.
      stillBtn.classList.toggle('busy', !!A._stillRefineBusy);
      stillBtn.classList.toggle('active', !A._stillRefineBusy && !!A._stillRefineActive);
      var populateOn = !!(A.populateActive && A.populateActive());
      populateBtn.classList.toggle('busy', !!A._populateBusy);
      populateBtn.classList.toggle('active', !A._populateBusy && populateOn);
    }

    var stillBtn = A.icon('aperture', { size: 18, title: _trlD('ui_tt_still_refine', 'Still Refine (Alt+S)'), onClick: function() {
      if (typeof A.toggleStillRefineUI === 'function') A.toggleStillRefineUI();   // §STILL_STATUS_FIRST
      else if (typeof A.toggleStillRefine === 'function') A.toggleStillRefine();
      _refreshCinemaRowIcons();
    }});
    cinemaRow.appendChild(stillBtn);

    var populateBtn = A.icon('footprints', { size: 18, title: _trlD('ui_tt_populate', 'Populate (Alt+P)'), onClick: function() {
      if (typeof A.togglePopulate === 'function') A.togglePopulate();
      _refreshCinemaRowIcons();
    }});
    cinemaRow.appendChild(populateBtn);

    // §MAXQ: this icon now runs the Max-Quality Orbiter export (each frame a full Alt+S fold,
    // ~8 min for the 24s clip). Click while running = cancel (start() toggles), so the icon
    // stays CLICKABLE during the cook — no pointerEvents lock like the old live-capture orbit.
    // Old A.startCinemaOrbit stays console-callable as the quick live-capture fallback.
    var cinemaBtn = A.icon('video', { size: 18, title: _trlD('ui_tt_maxq', 'MaxQ Movie (Alt+C — press again to cancel)'), onClick: function() {
      if (typeof A.startMaxQualityOrbit !== 'function') {
        if (typeof A.startCinemaOrbit === 'function' && !A._stillRefineActive) A.startCinemaOrbit();
        return;
      }
      A.startMaxQualityOrbit();
      cinemaBtn.classList.add('active');
      var _checkDone = setInterval(function() {
        if (A._maxqActive || A._stillRefineActive) return;
        clearInterval(_checkDone);
        cinemaBtn.classList.remove('active');
        _refreshCinemaRowIcons();
      }, 500);
    }});
    cinemaRow.appendChild(cinemaBtn);
    stillBtn.id = 'pal-still'; populateBtn.id = 'pal-populate'; cinemaBtn.id = 'pal-maxq';   // stable ids (titles are localised)
    if (!window._caps.phone) existing.appendChild(cinemaRow);

    // Keep icon highlight honest against the Alt+S/Alt+P keyboard shortcuts too, not just this
    // row's own clicks — cheap poll (same 500ms cadence as the cinema-done check above), only
    // while the panel is actually visible.
    setInterval(function() { if (existing.style.display !== 'none') _refreshCinemaRowIcons(); }, 500);

    // Draggable + pointer isolation
    // §14.5.3a D2: this runs in setupPanels, before setupMeasure defines A._makeDraggable (so the old guarded call never ran);
    // call the one helper itself. common/drag.js loads before main.js (viewer.html), so it is always there.
    if (window.CommonDrag) window.CommonDrag.make(existing); else console.warn('§DRAG_MISSING sunglass panel: common/drag.js not loaded');
    existing.addEventListener('pointerdown', function(e) { e.stopPropagation(); });

    console.log('§COLOR_PALETTE built with bim-panel + icon slider rows');
  };

  // Build the sunglass panel immediately
  A._buildSunglassPanel();

  // §S265c: Reset overflow state — bfcache/SW can restore stale class from previous session
  var _sb = document.getElementById('search-box');
  if (_sb) _sb.classList.remove('overflow-open');
  var _sc = document.getElementById('overflow-scrim');
  if (_sc) _sc.classList.remove('active');

  // §FIND_VIS_TRACE (diagnostic, 2026-07-06): same "appears on its own" report could also be
  // THIS element (legacy id, today only hosts unrelated overflow buttons) rather than the real
  // Find panel — watch it too so the class-toggle path isn't ruled out by assumption.
  if (_sb) {
    var _sbLastVis = _sb.classList.contains('overflow-open');
    new MutationObserver(function () {
      var vis = _sb.classList.contains('overflow-open');
      if (vis === _sbLastVis) return;
      _sbLastVis = vis;
      console.log('§FIND_VIS_TRACE search-box overflow-open=' + vis + ' at=' + Date.now() +
        '\n' + (new Error().stack));
    }).observe(_sb, { attributes: true, attributeFilter: ['class'] });
  }

  // Prevent touch/click on floating panels from reaching canvas underneath
  // S265 Phase 4: storey-panel/disc-panel removed (inside HUD now)
  ['hud','search-box','info-panel','issues-panel','status'].forEach(function(pid) {
    var el = document.getElementById(pid);
    if (el) el.addEventListener('pointerdown', function(e) { e.stopPropagation(); });
  });

  // Panel collapse
  A.togglePanel = function(id) {
    const body = document.getElementById(id);
    body.classList.toggle('collapsed');
  };

  // ══════════════════════════════════════════════════════════════
  // S251 §8: ListKeyNav — universal keyboard navigator for list panels
  // Implementing S251_keyboard_modes.md — Witness: W-KBD
  // ══════════════════════════════════════════════════════════════
  function makeListKeyNav(getItems, onToggle, onActivate, onCursorMove) {
    var cursor = -1;
    var anchor = -1;
    var selected = new Set();
    var _taBuffer = '';
    var _taTimer = null;

    function scrollTo(i) {
      var items = getItems();
      if (items[i]) items[i].scrollIntoView({ block: 'nearest' });
    }

    function moveCursor(delta) {
      var items = getItems();
      if (!items.length) { console.log('§LISTNAV_MOVE empty list, no-op'); return; }
      var prev = cursor;
      cursor = Math.max(0, Math.min(items.length - 1, cursor + delta));
      scrollTo(cursor);
      // Visual highlight
      items.forEach(function(el, j) {
        el.style.outline = (j === cursor) ? '2px solid #4fc3f7' : '';
      });
      var label = items[cursor] ? (items[cursor].textContent || '').trim().slice(0, 20) : '?';
      console.log('§LISTNAV_MOVE prev=' + prev + ' now=' + cursor + ' label="' + label + '" total=' + items.length);
      if (onCursorMove) onCursorMove(cursor);
    }

    function extendRange(delta) {
      if (anchor < 0) anchor = cursor >= 0 ? cursor : 0;
      moveCursor(delta);
      var lo = Math.min(anchor, cursor), hi = Math.max(anchor, cursor);
      selected = new Set();
      for (var i = lo; i <= hi; i++) selected.add(i);
      console.log('§LISTNAV_RANGE anchor=' + anchor + ' cursor=' + cursor + ' lo=' + lo + ' hi=' + hi);
      _emit();
    }

    function _emit() {
      onToggle(Array.from(selected));
      console.log('§LISTNAV_SELECT count=' + selected.size + ' indices=[' + Array.from(selected).join(',') + ']');
    }

    return {
      onKey: function(e) {
        var items = getItems();
        // If cursor is on a slider, ←→ steps the slider value
        var curItem = items[cursor];
        if (curItem && curItem.tagName === 'INPUT' && curItem.type === 'range') {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            var step = parseFloat(curItem.step) || 1;
            var val = parseFloat(curItem.value) + (e.key === 'ArrowRight' ? step : -step);
            val = Math.max(parseFloat(curItem.min), Math.min(parseFloat(curItem.max), val));
            curItem.value = val;
            // Fire oninput handler
            curItem.dispatchEvent(new Event('input'));
            console.log('§LISTNAV_SLIDER val=' + val.toFixed(2));
            return;
          }
          // ↑↓ moves cursor off the slider to next/prev item
          if (e.key === 'ArrowUp') { moveCursor(-1); return; }
          if (e.key === 'ArrowDown') { moveCursor(+1); return; }
        }
        // Shift+Arrow must be checked BEFORE plain Arrow
        if (e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowLeft'))   { console.log('§LISTNAV_KEY shift+up'); extendRange(-1); return; }
        if (e.shiftKey && (e.key === 'ArrowDown' || e.key === 'ArrowRight')) { console.log('§LISTNAV_KEY shift+down'); extendRange(+1); return; }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft')   { moveCursor(-1); return; }
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { moveCursor(+1); return; }
        if (e.key === 'PageUp')    { console.log('§LISTNAV_KEY pageup'); moveCursor(-5); return; }
        if (e.key === 'PageDown')  { console.log('§LISTNAV_KEY pagedown'); moveCursor(+5); return; }
        if (e.key === 'Home')      { console.log('§LISTNAV_KEY home'); cursor = -1; moveCursor(1); return; }
        if (e.key === 'End')       { console.log('§LISTNAV_KEY end'); cursor = items.length; moveCursor(-1); return; }
        if (e.ctrlKey && e.key === 'a') {
          selected = new Set();
          items.forEach(function(_, i) { selected.add(i); });
          console.log('§LISTNAV_KEY ctrl+a selectAll=' + selected.size);
          _emit();
          return;
        }
        if (e.key === ' ' && !e.ctrlKey) {
          selected = new Set([cursor]); anchor = cursor;
          console.log('§LISTNAV_KEY space activate cursor=' + cursor);
          _emit();
          if (onActivate) onActivate(cursor);
          return;
        }
        if (e.ctrlKey && e.key === ' ') {
          var action = selected.has(cursor) ? 'remove' : 'add';
          if (selected.has(cursor)) selected.delete(cursor); else selected.add(cursor);
          anchor = cursor;
          console.log('§LISTNAV_KEY ctrl+space ' + action + ' cursor=' + cursor);
          _emit();
          return;
        }
        if (e.key === 'Enter' && onActivate) { console.log('§LISTNAV_KEY enter cursor=' + cursor); onActivate(cursor); return; }
      },
      onTypeahead: function(ch) {
        clearTimeout(_taTimer);
        _taBuffer += ch.toLowerCase();
        var items = getItems();
        var labels = [];
        items.forEach(function(el) { labels.push((el.textContent || '').trim().toLowerCase()); });
        var matches = [];
        labels.forEach(function(l, i) { if (l.indexOf(_taBuffer) === 0) matches.push(i); });
        if (matches.length) {
          var next = matches[0];
          var cycled = false;
          if (_taBuffer.length === 1 && matches.indexOf(cursor) >= 0) {
            next = matches[(matches.indexOf(cursor) + 1) % matches.length];
            cycled = true;
          }
          cursor = next;
          scrollTo(cursor);
          var items2 = getItems();
          items2.forEach(function(el, j) {
            el.style.outline = (j === cursor) ? '2px solid #4fc3f7' : '';
          });
          var label = items2[cursor] ? (items2[cursor].textContent || '').trim().slice(0, 20) : '?';
          console.log('§LISTNAV_TYPEAHEAD buf="' + _taBuffer + '" matches=[' + matches.join(',') + '] cursor=' + cursor + ' label="' + label + '" cycled=' + cycled);
        } else {
          console.log('§LISTNAV_TYPEAHEAD buf="' + _taBuffer + '" NO MATCH items=' + items.length);
        }
        _taTimer = setTimeout(function() { console.log('§LISTNAV_TYPEAHEAD_RESET'); _taBuffer = ''; }, 600);
      },
      onClick: function(index, e) {
        if (e.ctrlKey || e.metaKey) {
          if (selected.has(index)) selected.delete(index); else selected.add(index);
          anchor = index;
        } else if (e.shiftKey && anchor >= 0) {
          var lo = Math.min(anchor, index), hi = Math.max(anchor, index);
          selected = new Set();
          for (var i = lo; i <= hi; i++) selected.add(i);
        } else {
          selected = new Set([index]); anchor = index; cursor = index;
        }
        _emit();
      },
      getSelected: function() { return Array.from(selected); }
    };
  }

  // Expose for dynamic panel registration (clash matrix, etc.)
  window.makeListKeyNav = makeListKeyNav;

  // Wire ListKeyNav to storey + DISC panels after populate
  // §S280: _storeyNav/_discNav removed — storey/disc now in Find outliner
  A._wireListKeyNav = function() {
    // §S280: Old storey/disc HUD panels removed — now in Find outliner (navigate_find.js)

    // Toolbar — horizontal, ←→ traversal, Space/Enter clicks
    var toolbox = document.getElementById('search-box');
    if (toolbox && !A._toolbarNav) {
      A._toolbarNav = makeListKeyNav(
        function() { return Array.from(document.querySelectorAll('#search-body button')); },
        function() { /* no multi-select for toolbar */ },
        function(idx) {
          var btns = Array.from(document.querySelectorAll('#search-body button'));
          if (btns[idx]) btns[idx].click();
        }
      );
      if (typeof _registerPanel === 'function') _registerPanel('toolbar', toolbox, A._toolbarNav);
      console.log('§LISTNAV_WIRE panel=toolbar');
    }

    // Section slider panel — buttons, sliders, AND close toggle
    var secPanel = document.getElementById('section-slider-panel');
    if (secPanel && !A._sectionNav) {
      A._sectionNav = makeListKeyNav(
        function() { return Array.from(secPanel.querySelectorAll('button, input[type="range"], .panel-toggle')); },
        function() {},
        function(idx) {
          var items = Array.from(secPanel.querySelectorAll('button, input[type="range"], .panel-toggle'));
          if (items[idx]) items[idx].click();
        }
      );
      var secClose = function() { if (typeof window.toggleSection === 'function') window.toggleSection(); };
      if (typeof _registerPanel === 'function') _registerPanel('section', secPanel, A._sectionNav, secClose);
      console.log('§LISTNAV_WIRE panel=section');
    }

    // Sunglasses slider panel — register with close
    var sunPanel = document.getElementById('sunglass-slider-panel');
    if (sunPanel && !A._sunglassNav) {
      A._sunglassNav = makeListKeyNav(
        function() { return Array.from(sunPanel.querySelectorAll('button, input[type="range"], .panel-toggle')); },
        function() {},
        function(idx) {
          var items = Array.from(sunPanel.querySelectorAll('button, input[type="range"], .panel-toggle'));
          if (items[idx]) items[idx].click();
        }
      );
      var sunClose = function() { if (typeof window.toggleSunglass === 'function') window.toggleSunglass(); };
      if (typeof _registerPanel === 'function') _registerPanel('sunglass', sunPanel, A._sunglassNav, sunClose);
      console.log('§LISTNAV_WIRE panel=sunglass');
    }
  };

  // Storey isolator
  A.activeStoreyFilter = null;
  A.storeyMeshGroups = {};

  // §NAV_FIND_002: ONE storey-visibility predicate. activeStoreyFilter may be
  // null (all) | string (one) | Array<string> (multi). All appliers route here.
  A._storeyVisible = function(s) {
    var f = A.activeStoreyFilter;
    if (f === null || f === undefined) return true;
    if (Array.isArray(f)) return f.indexOf(s) >= 0;
    return s === f;
  };

  // §S280: HUD removed — storey/disc now in Find outliner
  A.populateStoreys = function() {};

  // §NAV_FIND_002: accepts null | string | Array<string>. Empty array → all.
  A.filterStorey = function(storey) {
    if (Array.isArray(storey)) storey = storey.length ? (storey.length === 1 ? storey[0] : storey.slice()) : null;
    A.activeStoreyFilter = storey;
    // S239: Regular meshes — show/hide by storey
    A.collectMeshes(o => o.isMesh && o.userData.storey !== undefined).forEach(obj => {
      obj.visible = A._storeyVisible(obj.userData.storey);
    });
    // S232/S239: InstancedMesh — per-instance storey filter via zero-scale matrix
    A.collectMeshes(o => o.isInstancedMesh).forEach(mesh => {
      A.filterInstancedMesh(mesh, meta => A._storeyVisible(meta.storey));
    });
    // §S260: BatchedMesh — per-element storey filter via setVisibleAt
    A.collectMeshes(o => o.isBatchedMesh).forEach(mesh => {
      A.filterBatchedMesh(mesh, meta => A._storeyVisible(meta.storey));
    });
    console.log(`[S200] §STOREY_FILTER ${Array.isArray(storey) ? '[' + storey.join(',') + ']' : (storey || 'ALL')}`);
    A._visibilityGen = (A._visibilityGen|0) + 1;  // §PHOTO_SHADOW_SKIP: shadow-reassert gate needs to see this
    if (A.markDirty) A.markDirty();
  };

  // Discipline toggle
  A.hiddenDiscs = new Set();

  A.populateDiscs = function() {};

  A.toggleDisc = function(disc) {
    if (A.hiddenDiscs.has(disc)) {
      A.hiddenDiscs.delete(disc);
    } else {
      A.hiddenDiscs.add(disc);
    }
    A._applyDiscVisibility();
  };

  // §S280d: Show only this discipline (null = show all). Counterpart to filterStorey.
  A.filterDisc = function(disc) {
    A.filterDiscs(disc === null ? null : [disc]);
  };

  // §NAV_FIND_002: Show ONLY the disciplines in `list` (empty/null → all). Multi-select.
  A.filterDiscs = function(list) {
    A.hiddenDiscs.clear();
    if (list && list.length) {
      var keep = new Set(list);
      // Build hiddenDiscs from scene — hide everything not in the keep set.
      // Must enumerate ALL three mesh representations (plain Mesh, InstancedMesh,
      // BatchedMesh), not just plain Mesh — a discipline that's ENTIRELY batched
      // (e.g. a large, uniform discipline like Architecture) was invisible here,
      // so it never got added to `keep`'s complement and stayed permanently hidden
      // the first time ANY isolate/multi-select ran, even after switching back to
      // "ALL" — because _applyDiscVisibility only re-applies whatever's already in
      // hiddenDiscs, it never rediscovers a wrongly-omitted discipline.
      A.collectMeshes(o => o.isMesh && o.userData.disc).forEach(obj => {
        if (!keep.has(obj.userData.disc)) A.hiddenDiscs.add(obj.userData.disc);
      });
      for (var _bmId in A._batchMeta) {
        A._batchMeta[_bmId].forEach(function(meta) {
          if (meta.disc && !keep.has(meta.disc)) A.hiddenDiscs.add(meta.disc);
        });
      }
      for (var _imId in A._instanceMeta) {
        A._instanceMeta[_imId].forEach(function(meta) {
          if (meta.disc && !keep.has(meta.disc)) A.hiddenDiscs.add(meta.disc);
        });
      }
    }
    A._applyDiscVisibility();
    console.log('[S200] §DISC_FILTER ' + (list && list.length ? '[' + list.join(',') + ']' : 'ALL'));
  };

  // §OUTLINER_TAXONOMY_REDESIGN.md §3/§6b — Role/profession VIEW FILTER. Convenience only, NOT
  // access control: no auth, no gating, anyone can cycle it, same as any other view toggle (xray,
  // section, night...). Reuses A.filterDiscs (§NAV_FIND_002) exclusively — the ONLY filtering
  // mechanism in this app; no new filter engine built here. Discipline codes limited to what was
  // actually confirmed present in elements_meta.discipline this session (ACMV/ELEC/PLB/FP/MEP/
  // STR/ARC) — no invented trade categories.
  // Cleaner: no discipline code represents "cleaning" — it's not an equipment trade, it's
  // whole-building access. Tagging a cleaner to one system code would misrepresent their scope,
  // so the honest preset is discs:[] (no filter — sees everything), distinguished from the plain
  // "All" state only by its label/console role key, not by different scene visibility.
  // S226 §R2 — labels resolve through the AD_Message dictionary (viewer/i18n); the English here is the in-code default.
  function _trlD(key, dflt, repl) { return (typeof _trl === 'function') ? _trl(key, repl || null, dflt) : dflt; }
  var ROLE_PRESETS = [
    { key: 'plumber',     label: 'Plumber',     discs: ['PLB', 'FP'] },
    { key: 'electrician', label: 'Electrician', discs: ['ELEC'] },
    { key: 'acmv',        label: 'ACMV Tech',   discs: ['ACMV'] },
    { key: 'structural',  label: 'Structural',  discs: ['STR'] },
    { key: 'cleaner',     label: 'Cleaner',     discs: [] }
  ];
  A._roleFilterIdx = -1;  // -1 = All (no role active)

  // Cycle: All -> Plumber -> Electrician -> ACMV Tech -> Structural -> Cleaner -> All ...
  A.cycleRoleFilter = function() {
    A._roleFilterIdx += 1;
    if (A._roleFilterIdx >= ROLE_PRESETS.length) A._roleFilterIdx = -1;
    var preset = A._roleFilterIdx === -1 ? null : ROLE_PRESETS[A._roleFilterIdx];
    var discs = preset ? preset.discs : [];
    A.filterDiscs(discs);
    console.log('[S200] §ROLE_FILTER role=' + (preset ? preset.key : 'all') + ' discs=[' + discs.join(',') + ']');
    return preset;
  };

  A._roleFilterLabel = function() {
    return A._roleFilterIdx === -1 ? _trlD('ui_all', 'All') : _trlD('role_' + ROLE_PRESETS[A._roleFilterIdx].key, ROLE_PRESETS[A._roleFilterIdx].label);
  };

  // §S280d: shared traversal for disc + storey combined visibility
  A._applyDiscVisibility = function() {
    A.collectMeshes(o => o.isMesh && o.userData.disc).forEach(obj => {
      const discVisible = !A.hiddenDiscs.has(obj.userData.disc);
      obj.visible = discVisible && A._storeyVisible(obj.userData.storey);
    });
    A.collectMeshes(o => o.isInstancedMesh).forEach(mesh => {
      A.filterInstancedMesh(mesh, meta => {
        return !A.hiddenDiscs.has(meta.disc) && A._storeyVisible(meta.storey);
      });
    });
    A.collectMeshes(o => o.isBatchedMesh).forEach(mesh => {
      A.filterBatchedMesh(mesh, meta => {
        return !A.hiddenDiscs.has(meta.disc) && A._storeyVisible(meta.storey);
      });
    });
    A._visibilityGen = (A._visibilityGen|0) + 1;  // §PHOTO_SHADOW_SKIP: shadow-reassert gate needs to see this
    if (A.markDirty) A.markDirty();
  };

  // §RevitParity A1 (W-FILTER-ISOLATE): Isolate an arbitrary element set by GUID.
  // guidSet = Set of guids to KEEP visible; null = restore all. Generic counterpart
  // to filterStorey/filterDisc — works across regular, instanced and batched meshes
  // because every element carries userData.guid / meta.guid. Mutually exclusive with
  // the storey/disc filters: callers clear those (filterStorey(null)/filterDisc(null))
  // before isolating so a single mechanism governs visibility.
  A.filterByGuids = function(guidSet) {
    A.activeGuidFilter = guidSet;
    const keep = g => guidSet === null || (g != null && guidSet.has(g));
    A.collectMeshes(o => o.isMesh && o.userData && o.userData.guid !== undefined).forEach(obj => {
      obj.visible = keep(obj.userData.guid);
    });
    A.collectMeshes(o => o.isInstancedMesh).forEach(mesh => {
      A.filterInstancedMesh(mesh, meta => keep(meta.guid));
    });
    A.collectMeshes(o => o.isBatchedMesh).forEach(mesh => {
      A.filterBatchedMesh(mesh, meta => keep(meta.guid));
    });
    // §MERGED_GUID: merged meshes are plain isMesh with no userData.guid — they matched NONE of the
    // three collectors above, so an isolate used to leave them fully visible. Fourth collector, same
    // keep() predicate, per-element via the index-range map.
    var _mgVis = 0, _mgMeshes = 0;
    A.collectMeshes(o => o.userData && o.userData.isMerged).forEach(mesh => {
      _mgMeshes++;
      A.filterMergedMesh(mesh, meta => { var k = keep(meta.guid); if (k) _mgVis++; return k; });
    });
    console.log('[RP-A1] §FILTER_GUIDS ' + (guidSet === null ? 'ALL' : ('isolate=' + guidSet.size)) +
      (_mgMeshes ? ' merged_meshes=' + _mgMeshes + ' merged_visible=' + _mgVis : ''));
    A._visibilityGen = (A._visibilityGen|0) + 1;  // §PHOTO_SHADOW_SKIP: shadow-reassert gate needs to see this
    if (A.markDirty) A.markDirty();
  };

  // §RevitParity A2 (room reuse of A1): rooms live in spatial_structure (IfcSpace),
  // NOT elements_meta. Both tables are optional — absent in DBs built before the
  // pipeline preserved them, so every accessor degrades to empty.
  A.listRooms = function() {
    if (!A.db) return [];
    try {
      var has = A.db.exec("SELECT 1 FROM sqlite_master WHERE type='table' AND name='spatial_structure'");
      if (!has.length) return [];
    } catch(e) { return []; }
    return A.dbQuery("SELECT guid, name FROM spatial_structure WHERE type='IfcSpace' AND name IS NOT NULL ORDER BY name")
      .map(function(r) { return { guid: r[0], name: r[1] }; });
  };

  // Isolate a room's CONTENTS — reuses filterByGuids with the GUID set from
  // rel_contained_in_space. Returns the contents count (0 = nothing to isolate, no-op).
  A.isolateRoom = function(spaceGuid) {
    if (!A.db || !A.filterByGuids) return 0;
    var rows = A.dbQuery("SELECT element_guid FROM rel_contained_in_space WHERE space_guid = ?", [spaceGuid]);
    var set = new Set(rows.map(function(r) { return r[0]; }));
    if (!set.size) { console.log('[RP-A1] §ROOM_ISOLATE space=' + spaceGuid + ' contents=0 noop'); return 0; }
    if (A.filterStorey) A.filterStorey(null);
    if (A.filterDisc) A.filterDisc(null);
    A.filterByGuids(set);
    console.log('[RP-A1] §ROOM_ISOLATE space=' + spaceGuid + ' contents=' + set.size);
    return set.size;
  };

  // Building list
  A.allBuildingCards = [];

  A.populateBuildingList = function() {
    const list = document.getElementById('building-list');
    // Dedupe: strip grid prefix (S0_0_, T0_, etc.) → group by archetype, keep first instance
    const seen = {};
    for (const [name, bc] of Object.entries(A.buildingCentres)) {
      const arch = name.replace(/^[ST]\d+_\d*_?/, '');
      if (!seen[arch] || bc.count > seen[arch].count) {
        seen[arch] = { name, count: bc.count };
      }
    }
    const sorted = Object.entries(seen)
      .sort((a, b) => b[1].count - a[1].count);
    A.allBuildingCards = [];
    list.innerHTML = '';
    for (const [arch, info] of sorted) {
      const card = document.createElement('div');
      card.className = 'bld-card';
      card.innerHTML = `<span>${arch}</span><span class="cnt">${info.count.toLocaleString()}</span>`;
      card.onclick = () => A.flyTo(info.name);
      list.appendChild(card);
      A.allBuildingCards.push({ name: arch.toLowerCase(), el: card });
    }
  };

  // §S280: Search filter — guard against missing #search (overflow removed)
  var searchInput = document.getElementById('search');
  if (searchInput) {
    searchInput.addEventListener('input', function() {
      var q = searchInput.value.trim().toLowerCase();
      for (var ci = 0; ci < (A.allBuildingCards || []).length; ci++) {
        var card = A.allBuildingCards[ci];
        card.el.style.display = (!q || card.name.includes(q)) ? '' : 'none';
      }
    });
  }

  // HUD
  A.updateHUD = function() {
    const barsEl = document.getElementById('disc-bars');
    const total = Object.values(A.discCounts).reduce((a, b) => a + b, 0);
    barsEl.innerHTML = Object.entries(A.discCounts).map(([disc, cnt]) => {
      const pct = (cnt / total * 100).toFixed(1);
      const color = '#' + (A.DISC_COLORS[disc] || A.DEFAULT_COLOR).toString(16).padStart(6, '0');
      return `<span class="disc-bar" style="background:${color};width:${Math.max(pct*1.5, 3)}px" title="${disc}: ${cnt.toLocaleString()} (${pct}%)"></span>`;
    }).join('') + '<br><small style="color:#888">' +
      Object.entries(A.discCounts).slice(0, 6).map(([d, c]) => `${d}:${c.toLocaleString()}`).join(' ') + '</small>';
  };

  // §PILL-AUDIT (WATCHDOG_SCALE_AND_UX_SWEEP.md / SCALE_AND_UX_SWEEP.md §3.6, 2026-07-05): the old
  // _registerOverflowIcons() below registered 7 InputReg `kind:'icon'` entries (xray/section/sunglass/fly/
  // shadow/bg/grid2d) keyed to a pre-§S280 overflow-menu's button ids (xray-btn, section-btn, sunglass-btn,
  // fly-btn, shadow-overflow-btn, bg-overflow-btn, grid-2d-btn). Audited every one against the live DOM:
  // #search-box (their container) is `display:none !important` in viewer.html (permanently retired), #more-btn
  // doesn't exist at all, and only #section-btn survives as an empty hidden stub — the other 6 ids don't exist
  // anywhere in the HTML or any createElement/innerHTML call (grepped clean). viewer/tour.js and
  // viewer/grid_overlay.js already carry their own "may be null (pill removed button)" defensive null-checks
  // for fly-btn/grid-2d-btn — the codebase already knows these are gone. The CANONICAL, live highlight path for
  // these exact same toggles is common/pill_builder.js's own _sync() over the `_actions` array below (ids
  // xray/section/shadow/fly/palette/background/2d, driving #pill-<id> buttons) — this stale registration was a
  // pure pre-consolidation leftover (PR #635's "ONE canonical pill_builder.js" pass missed it), never fixed
  // anything, and only risked shadowing a future InputReg._icons lookup with a dead entry. Deleted (not just
  // 'shadow' — all 7, since none of their DOM targets are live); the canonical _actions-array path is unchanged.
  // §PILL_AUDIT ids_checked=7 collisions=[xray,section,sunglass,fly,shadow,bg,grid2d] removed=[xray,section,sunglass,fly,shadow,bg,grid2d]
  console.log('§PILL_AUDIT ids_checked=7 collisions=[xray,section,sunglass,fly,shadow,bg,grid2d] removed=[xray,section,sunglass,fly,shadow,bg,grid2d] (dead overflow-menu registration removed — canonical path = pill_builder.js _actions/_sync)');

  // ── S265: Icon Pill overflow toggle + §-tags ──
  window.toggleOverflow = function() {
    var box = document.getElementById('search-box');
    var scrim = document.getElementById('overflow-scrim');
    var moreBtn = document.getElementById('more-btn');
    if (!box) return;
    var opening = !box.classList.contains('overflow-open');
    box.classList.toggle('overflow-open', opening);
    if (scrim) scrim.classList.toggle('active', opening);
    if (moreBtn) moreBtn.classList.toggle('active', opening);
    // §PILL-AUDIT: the legacy per-button _s() sync (and its InputReg _registerOverflowIcons() twin) targeted
    // the same retired #search-box overflow menu (see note above) — removed. #search-box is permanently
    // display:none, so this toggle is a harmless no-op today; kept only as the '.' shortcut's defensive
    // fallback when window.toggleMobilePill is somehow absent (scene.js).
    console.log('§UI_OVERFLOW ' + (opening ? 'open' : 'close'));
  };
  // §-tag: pill rendered
  var pill = document.getElementById('icon-pill');
  if (pill) {
    var pillBtns = pill.querySelectorAll('button');
    var visCount = 0;
    pillBtns.forEach(function(b) { if (b.offsetParent !== null) visCount++; });
    console.log('§UI_PILL rendered=true icons=' + visCount + ' total=' + pillBtns.length);
  }
  // Sync pill-measure active state with overflow measure-btn
  var pillMeasure = document.getElementById('pill-measure');
  if (pillMeasure) {
    var origToggleMeasure = window.toggleMeasure;
    if (origToggleMeasure) {
      window.toggleMeasure = function() {
        origToggleMeasure();
        var active = A.measureActive;
        pillMeasure.classList.toggle('active', !!active);
      };
    }
  }

  // ── S266: Doc Pill — swap icon-pill between main mode and doc (red) mode ──
  var _docMode = false;
  window._docMode = false; // §S281: exposed for InputReg isActive callback
  var _mainPillHTML = ''; // stash main pill innerHTML for restore
  window.toggleDocPill = function() {
    var pill = document.getElementById('mobile-pill');
    if (!pill) pill = document.getElementById('icon-pill'); // fallback
    if (!pill) return;
    if (_docMode) {
      // restore main pill via _buildPill + deactivate canvas
      if (window.DocCanvas) DocCanvas.deactivate(A);
      pill.classList.remove('doc-mode');
      if (A._buildPill) A._buildPill(); // rebuild _actions-based pill
      else pill.innerHTML = _mainPillHTML; // fallback
      _docMode = false; window._docMode = false;
      console.log('§DOC_PILL mode=main');
    } else {
      // stash and swap to doc mode
      _mainPillHTML = pill.innerHTML;
      pill.innerHTML = '';
      pill.classList.add('doc-mode');
      pill.style.display = 'block'; // ensure visible
      // 1. Home — return to main pill
      var btnHome = A.icon('home', { size: 24, title: 'Home', onClick: function() { toggleDocPill(); } });
      btnHome.id = 'doc-home-btn';
      pill.appendChild(btnHome);
      // 2. Grid — 2D grid + lengths + bubbles toggle
      var _gridOn = true;  // grid starts ON
      var btnGrid = A.icon('grid', { size: 24, title: 'Grid', onClick: function() {
        if (window.DocCanvas) _gridOn = DocCanvas.toggleGrid();
        else _gridOn = !_gridOn;
        btnGrid.classList.toggle('active', _gridOn);
      }});
      btnGrid.classList.add('active');  // starts ON
      btnGrid.id = 'doc-grid-btn';
      pill.appendChild(btnGrid);
      // §S273: TM removed from doc pill — timeline slider is permanent, TM goes back to main pill
      // 4. Next — advance one construction phase
      var btnNext = A.icon('next', { size: 24, title: 'Next Phase', onClick: function() {
        if (window.DocCanvas) DocCanvas.nextPhase(A);
      }});
      btnNext.id = 'doc-next-btn';
      pill.appendChild(btnNext);
      // 5. Discipline selector — replaces MEP icon. Hub icon opens popup with all
      //    disciplines in the building. Selected disc drives what Next reveals.
      //    Active disc shown in top-right status badge.
      var _discPopup = null;
      var _discIconMap = {
        STR: 'discSTR', ARC: 'discARC', MEP: 'discMEP',
        FP: 'discFP', ELEC: 'discELEC', ACMV: 'discACMV', PLMB: 'discPLMB'
      };
      var _discColorMap = {
        STR: '#e57373', ARC: '#64b5f6', MEP: '#81c784',
        FP: '#ff8a65', ELEC: '#fff176', ACMV: '#4dd0e1', PLMB: '#ba68c8'
      };
      var btnDisc = A.icon('disciplines', { size: 24, title: 'Disciplines', onClick: function() {
        if (_discPopup) { _discPopup.remove(); _discPopup = null; return; }
        // Build popup from BOM disciplines
        var discs = [];
        if (A._bom && A._bom.storeys) {
          var seen = {};
          for (var si = 0; si < A._bom.storeys.length; si++) {
            for (var di = 0; di < A._bom.storeys[si].disciplines.length; di++) {
              var dn = A._bom.storeys[si].disciplines[di].name;
              if (!seen[dn]) { seen[dn] = true; discs.push(dn); }
            }
          }
        }
        if (!discs.length) { APP.status.textContent = 'No disciplines found'; return; }
        _discPopup = document.createElement('div');
        _discPopup.className = 'bim-panel';
        _discPopup.style.cssText = 'position:fixed;top:60px;right:10px;z-index:1100;padding:8px;min-width:140px;';
        var activeDisc = window.DocCanvas ? DocCanvas.getActiveDisc() : 'ARC';
        for (var k = 0; k < discs.length; k++) {
          (function(d) {
            var row = document.createElement('div');
            row.style.cssText = 'display:flex;align-items:center;gap:6px;padding:6px 8px;cursor:pointer;border-radius:6px;' +
              (d === activeDisc ? 'background:rgba(255,255,255,0.15);' : '');
            // Discipline icon
            var ic = A.icon(_discIconMap[d] || 'discMEP', { size: 20 });
            ic.style.color = _discColorMap[d] || '#aaa';
            ic.style.minWidth = '24px';
            row.appendChild(ic);
            // Label
            var lbl = document.createElement('span');
            lbl.textContent = friendlyDisc(d);
            lbl.style.cssText = 'color:' + (_discColorMap[d] || '#ccc') + ';font:bold 13px monospace;';
            row.appendChild(lbl);
            // Active indicator
            if (d === activeDisc) {
              var dot = document.createElement('span');
              dot.textContent = ' \u25CF';
              dot.style.color = '#4caf50';
              row.appendChild(dot);
            }
            row.onpointerup = function() {
              if (window.DocCanvas) DocCanvas.setActiveDisc(d, A);
              btnDisc.style.color = _discColorMap[d] || '';
              _discPopup.remove(); _discPopup = null;
              console.log('§DOC_DISC selected=' + d);
            };
            _discPopup.appendChild(row);
          })(discs[k]);
        }
        document.body.appendChild(_discPopup);
        // Auto-close on outside tap
        setTimeout(function() {
          document.addEventListener('pointerup', function _closeDisc(ev) {
            if (_discPopup && !_discPopup.contains(ev.target) && ev.target !== btnDisc) {
              _discPopup.remove(); _discPopup = null;
              document.removeEventListener('pointerup', _closeDisc);
            }
          });
        }, 100);
      }});
      btnDisc.id = 'doc-disc-btn';
      btnDisc.style.color = _discColorMap['ARC'];  // default ARC color
      pill.appendChild(btnDisc);
      // 6. Open — list saved designs and restore selected
      var btnOpen = A.icon('folderOpen', { size: 24, title: 'Open Design', onClick: function() {
        if (!window.DocCanvas || !DocCanvas.listDesigns) return;
        DocCanvas.listDesigns(function(err, list) {
          if (err || !list.length) {
            if (window.APP && APP.status) {
              APP.status.textContent = err ? 'Error listing designs' : 'No saved designs found';
            }
            console.log('§DOC_OPEN ' + (err ? 'ERROR: ' + err : 'no_designs'));
            return;
          }
          // Show picker: most recent first
          list.sort(function(a, b) { return b.savedAt - a.savedAt; });
          var names = list.map(function(d, i) {
            var date = new Date(d.savedAt).toLocaleString();
            return (i + 1) + '. ' + d.key + ' (' + date + ', ' + d.ops + ' ops)';
          });
          var choice = prompt('Select design to open:\\n' + names.join('\\n') + '\\n\\nEnter number or name:');
          if (!choice) return;
          var idx = parseInt(choice) - 1;
          var key = (idx >= 0 && idx < list.length) ? list[idx].key : choice;
          DocCanvas.openDesign(A, key);
        });
      }});
      btnOpen.id = 'doc-open-btn';
      pill.appendChild(btnOpen);
      // 7. Save — serialize grid state + kernel_ops to IndexedDB
      var btnSave = A.icon('save', { size: 24, title: 'Save Design', onClick: function() {
        if (!window.DocCanvas || !DocCanvas.saveDesign) return;
        var key = prompt('Design name:', 'Design_' + new Date().toISOString().slice(0, 10));
        if (!key) return;
        DocCanvas.saveDesign(A, key);
      }});
      btnSave.id = 'doc-save-btn';
      pill.appendChild(btnSave);
      // 8. UBBL — compliance check
      var btnUBBL = A.icon('checkList', { size: 24, title: 'UBBL Compliance', onClick: function() {
        console.log('§DOC_UBBL compliance check');
        // TODO S266: wire to ubbl_rules.json checker
      }});
      btnUBBL.id = 'doc-ubbl-btn';
      pill.appendChild(btnUBBL);
      // 9. Rosetta Stone — grid calibration mode
      var _rosettaOn = false;
      var btnRosetta = A.icon('rosetta', { size: 24, title: 'Rosetta Stone', onClick: function() {
        _rosettaOn = !_rosettaOn;
        btnRosetta.classList.toggle('active', _rosettaOn);
        if (window.DocCanvas) DocCanvas.setCalibrationMode(_rosettaOn);
        console.log('§DOC_ROSETTA calibration=' + _rosettaOn);
      }});
      btnRosetta.id = 'doc-rosetta-btn';
      pill.appendChild(btnRosetta);
      _docMode = true; window._docMode = true;
      console.log('§DOC_PILL mode=doc icons=9');
      // S266: extract BOM on Doc pill entry, then activate canvas
      if (window.BOMExtract && A.db) {
        var bld = A.activeBuilding || 'unknown';
        BOMExtract.loadCached(bld, function(cached) {
          if (cached) {
            A._bom = cached;
            console.log('§DOC_BOM cached building=' + bld + ' storeys=' + cached.storeys.length);
          } else {
            A._bom = BOMExtract.extract(A);
            if (A._bom) BOMExtract.applySTDMEP(A._bom);
          }
          // Activate Doc canvas after BOM is ready
          if (A._bom && window.DocCanvas) DocCanvas.activate(A);
          // §S267: Lazy-fetch BOM.db for verb expansion (OOTB fleet only)
          _fetchBomDb(A, bld);
        });
      }
    }
  };

  // §S280: HUD removed — no-op stubs
  window.resetHudAutoCollapse = function() {};

  // S265 Phase 4: storey-panel/disc-panel removed (now inside HUD accordion)
  var panelIds = ['hud','search-box','icon-pill','info-panel',
                  'status-bar-wrap','grid-overlay-panel','dev-banner',
                  'section-slider-panel'];
  var panelsHidden = false;
  // §S280: toggleAllPanels = old +/- behavior, now triggered by double-tap []
  window.toggleAllPanels = function() {
    panelsHidden = !panelsHidden;
    panelIds.forEach(function(pid) {
      if (pid === 'status-bar-wrap' && panelsHidden && A._clashMatrixDiv) return;
      var el = document.getElementById(pid);
      if (el) el.classList.toggle('swipe-hidden', panelsHidden);
    });
    var extras = document.querySelectorAll('.glass-panel, #issues-panel, #find-panel, #nlp-bar, #nlp-chips, #nav-hud');
    extras.forEach(function(el) { el.classList.toggle('swipe-hidden', panelsHidden); });
    if (panelsHidden) {
      if (A._infoCardDiv) { A._infoCardDiv.remove(); A._infoCardDiv = null; }
      if (A._clashListDiv) { A._clashListDiv.remove(); A._clashListDiv = null; }
      if (A.measureLabels) A.measureLabels = A.measureLabels.filter(function(m) { return m.div === A._clashMatrixDiv; });
    }
    console.log('§PANEL_TOGGLE panelsHidden=' + panelsHidden);
  };

  // §S280: [] button — single tap = fullscreen (F11), double tap = close all except latest
  var _focusOnlyHidden = []; // stash panels hidden by double-tap, for restore
  window.focusOnlyLatest = function() {
    if (_focusOnlyHidden.length) {
      // Restore — show everything we hid
      _focusOnlyHidden.forEach(function(el) { el.classList.remove('swipe-hidden'); });
      console.log('§MINMAX_DBL restore count=' + _focusOnlyHidden.length);
      _focusOnlyHidden = [];
      return;
    }
    // Find the latest visible panel. §S281 P1: prefer the CURRENT focused panel
    // (InputReg.focusTop) — the prior bug walked _focusStack, which never holds the
    // currently-focused panel, so latestId came out wrong/null. Fall back to the old
    // stack walk only if the registry isn't loaded.
    var latestId = null;
    var _top = (window.InputReg && window.InputReg.focusTop()) || null;
    if (_top && _top.id) latestId = _top.id;
    if (!latestId && window._panels) {
      // Fallback: focus stack — last entry is the most recent
      var stack = window._focusStack || [];
      for (var si = stack.length - 1; si >= 0; si--) {
        for (var pi = 0; pi < window._panels.length; pi++) {
          if (window._panels[pi].id === stack[si] && window._panels[pi].el.style.display !== 'none') {
            latestId = stack[si]; break;
          }
        }
        if (latestId) break;
      }
    }
    // Hide all panels + HUD except the latest
    _focusOnlyHidden = [];
    panelIds.forEach(function(pid) {
      var el = document.getElementById(pid);
      if (!el) return;
      // §S282b: status bar persists in maxed mode — always visible for feedback
      if (pid === 'status-bar-wrap') return;
      // Don't hide if this is the latest panel's container
      if (latestId && el.querySelector && el.contains(document.getElementById(latestId))) return;
      if (el.style.display === 'none' || el.classList.contains('swipe-hidden')) return;
      el.classList.add('swipe-hidden');
      _focusOnlyHidden.push(el);
    });
    var extras = document.querySelectorAll('.glass-panel, #issues-panel, #find-panel, #nlp-bar, #nlp-chips, #nav-hud');
    extras.forEach(function(el) {
      if (el.style.display === 'none' || el.classList.contains('swipe-hidden')) return;
      // Check if this is the latest panel
      if (latestId && el.id === latestId) return;
      el.classList.add('swipe-hidden');
      _focusOnlyHidden.push(el);
    });
    console.log('§MINMAX_DBL focus-only latest=' + (latestId || 'none') + ' hidden=' + _focusOnlyHidden.length);
  };

  (function() {
    var mmBtn = document.getElementById('minmax-btn');
    if (!mmBtn) return;
    var _tapTimer = 0;
    var _DBL_MS = 300;
    mmBtn.addEventListener('pointerup', function(e) {
      e.stopPropagation();
      if (_tapTimer) {
        // Double tap — cancel pending fullscreen, focus on latest panel only
        clearTimeout(_tapTimer);
        _tapTimer = 0;
        window.focusOnlyLatest();
      } else {
        // First tap — wait for possible second
        _tapTimer = setTimeout(function() {
          _tapTimer = 0;
          // Single tap — fullscreen
          if (typeof A.toggleFullscreen === 'function') A.toggleFullscreen();
          else if (document.fullscreenElement) document.exitFullscreen();
          else document.documentElement.requestFullscreen();
          console.log('§MINMAX single-tap → fullscreen');
        }, _DBL_MS);
      }
    });
  })();

  // §S280: Mobile + Desktop — ESC cascades close, panels stack normally

  // §S281: Scrollable pill — uses PillBuilder for declarative icon+panel wiring
  (function() {
    var pill = document.getElementById('mobile-pill');
    var trigger = document.getElementById('mobile-trigger');
    if (!pill || !trigger) return;
    if (typeof PillBuilder !== 'function') { console.warn('§PILL pill_builder.js not loaded'); return; }
    // §S282: ONE list — icon + shortcut + Help description + Settings toggle.
    // Icons reference ICONS registry (no inline SVG duplication).
    // pill:false entries appear in Help/Settings but not in the pill strip.
    var I = ICONS; // shorthand
    var _actions = [
      // Document verbs — Save the open building / Open a saved one. Native OS dialogs, no card.
      // §VIEWER_EXPORT_MENU (bim-ootb prompts/VIEWER_IFC_EXPORT_BY_DISCIPLINE.md §(a)): ONE Export pill — Building (.db) = the old Save Building (A.saveModelDb), IFC, BCF. id/#pill-save/Ctrl+S unchanged;
      // trlKey = the dictionary key stem ('pill_export', 'pillc_export_<n>') so the saved-order id stays 'save'.
      { id: 'save', consequence: 'final',       name: 'Export',  key: 'Ctrl+S', trlKey: 'export', icon: I.save.svg,
        fn: function() { if (A.openExportMenu) A.openExportMenu(document.getElementById('pill-save')); else if (A.saveModelDb) A.saveModelDb(); },   // MOBILE_PERF WO-9: export_menu.js is not loaded on a phone; its one phone row was Building (.db) = A.saveModelDb (export_menu.js run('db')), so the pill saves directly
        children: [ { name: 'Building (.db): same as Save Building, Ctrl+S' }, { name: 'IFC (whole building): an .ifc file for other BIM tools' }, { name: 'BCF (issues): saved issues as a .bcfzip, greyed until one exists' }, { name: 'Schedule (MSP / PMXML / XER): the work schedule for MS Project or Primavera P6, greyed until the Time Machine has made one' }, { name: '5D cost: a cost workbook (.xlsx) from the 4D/5D page' } ] },
      // §LOD400 (bim-compiler prompts/LOD400_UPGRADER.md §H): auto-upgrader pill — step 1 weld+smooth on the open building's geometry tables.
      { id: 'lod400', consequence: 'changes',     name: 'LOD400 Upgrade', icon: I.box.svg,
        fn: function() { if (window.LOD400 && window.LOD400.openPanel) window.LOD400.openPanel(A); },
        children: [ { name: 'Weld duplicate vertices + smooth curved surfaces' }, { name: 'Same triangles, area and size; fewer vertices' }, { name: 'Counted, logged; Save to keep it' } ] },
      { id: 'open', consequence: 'final',       name: 'Open Building',  key: 'Ctrl+O', icon: I.folderOpen.svg,
        fn: function() { if (A.openModelDb) A.openModelDb(); },
        children: [ { name: 'Open a saved .db file' }, { name: 'Native Open… dialog' }, { name: 'Replaces the current scene' } ] },
      // PILL_DRAWER_REORGANIZATION.md §2 Navigate — absorbed into the Sailboat drawer below.
      // pill:false + keepOpen removed from rail; fn/isActive/hold/key wiring UNCHANGED (single
      // source of truth — the Navigate drawer rows call these SAME entries by id).
      { id: 'find', consequence: 'safe',       name: 'Find / Navigate', key: 'f', pill: false, icon: I.search.svg, fn: function() { if (A.openFindPanel) A.openFindPanel(''); },
        children: [ { name: 'Search by name/class' }, { name: 'Filter by storey/type' }, { name: 'Voice search (mic)' }, { name: 'Navigate to element' } ] },
      // §OUTLINER_TAXONOMY_REDESIGN.md §3/§6b: Eye icon freed by the bone/X-Ray swap, repurposed
      // as the Role/Profession view filter — cycles All -> Plumber -> Electrician -> ACMV Tech ->
      // Structural -> Cleaner -> All, each tap calling A.filterDiscs (§NAV_FIND_002), the ONLY
      // filtering mechanism reused here. Convenience view toggle, NOT access control (no auth).
      { id: 'roleFilter', consequence: 'safe', name: 'Role View',       key: 'd', pill: false, icon: I.eye.svg,
        fn: function() { if (typeof A.cycleRoleFilter === 'function') A.cycleRoleFilter(); },
        isActive: function() { return typeof A._roleFilterIdx === 'number' && A._roleFilterIdx !== -1; },
        stateLabel: function() { return typeof A._roleFilterLabel === 'function' ? A._roleFilterLabel() : 'All'; },
        children: [ { name: 'Cycle a profession preset (Plumber/Electrician/ACMV/Structural/Cleaner)' }, { name: 'Filters the 3D scene + Outliner to that role\'s disciplines' }, { name: 'Convenience filter only — not access control' } ] },
      { id: 'talk', consequence: 'safe',       name: 'Talk',            pill: false, icon: I.messageCircle.svg, fn: function() { if (A.openNlTalk) A.openNlTalk(); } },   // G18 (4) (prompts/NLP_GUIDED_CATEGORIES.md): the NL — a panel on a phone, the NL tab on a desktop
      { id: 'help', consequence: 'safe',       name: 'Help',            key: 'F1', icon: I.circleHelp.svg, fn: function() { if (typeof showCommandPalette === 'function') showCommandPalette(); } },
      // HISTORY_KNOB_DIAL.md rework: ONE "W" World-history pill replaces the old History pill.
      //   TAP        = open the cross-page overlay (which building/doc/page).
      //   LONG-PRESS = the bomb only now (clear history, warns first) — Z moved out, see 'docHist'
      //     below (2026-07-06, user: the dangerous action stays hidden, the safe one doesn't).
      // PILL_DRAWER_REORGANIZATION.md §2: absorbed into Navigate — own tap/long-press UNCHANGED per spec.
      { id: 'worldhist', consequence: 'safe',  name: 'World History',   key: 'w', pill: false, icon: I.worldHist.svg,
        fn: function() { if (window.WholeHistory && WholeHistory.toggleOpen) WholeHistory.toggleOpen(); },
        hold: function(btn) { _worldHistDrawer(btn); },
        isActive: function() { var p = document.getElementById('whole-hist-panel'); return !!(p && p.classList.contains('show')); },
        children: [ { name: 'History across ALL pages — viewer, iDempiere, Gravity' }, { name: 'Whole | This page toggle' }, { name: 'Day strip — step back/forward by day' }, { name: 'Tap a card to jump to that building/doc' }, { name: 'Long-press → clear (bomb), warns first' } ] },
      // §2026-07-06 (user): the Z page-timeline used to live ONLY behind World History's long-press
      // chip, alongside the bomb — buried next to a genuinely dangerous action for no reason (Z is
      // read-only). Promoted to its own visible row in the SAME panel (Navigate drawer), right next
      // to World History. Existing 'z' key (already wired in scene.js _shortcuts, ICONS.docHist.key)
      // is unchanged — now it's actually discoverable (shows in this row + Help) instead of hiding
      // inside a hold-only chip. Bomb stays long-press-only on 'worldhist' above, unchanged.
      { id: 'docHist', consequence: 'changes',    name: 'Page History',    key: 'z', pill: false, icon: I.docHist.svg,
        fn: function() { if (window.UniversalHistory && UniversalHistory.toggleOpen) UniversalHistory.toggleOpen(); },
        isActive: function() { var b = document.getElementById('universal-hist-btns'); return !!(b && b.style.display !== 'none'); },
        children: [ { name: 'This page\'s own dot timeline' }, { name: 'Step back/forward through your edits' } ] },
      // PILL_DRAWER_REORGANIZATION.md §2: absorbed into Navigate on mobile — still NEVER on desktop
      // (the Navigate drawer row-builder re-applies the same platform gate).
      { id: 'walk', consequence: 'safe',       name: 'Walk',            platform: 'mobile', pill: false, icon: '<ellipse cx="15" cy="5" rx="3" ry="4"/><ellipse cx="15" cy="11" rx="2" ry="1.5"/><ellipse cx="9" cy="13" rx="3" ry="4"/><ellipse cx="9" cy="19" rx="2" ry="1.5"/>', fn: function() { if (typeof toggleWalkMode === 'function') toggleWalkMode(); }, isActive: function() { return !!A._walkMode; } },
      // SPATIAL_PICKING_SPEC §S-3 — DATA-GATED (the pos-pill showWhen precedent): starts pill:false;
      // the boot gate below (§WH_GATE) flips it on + rebuilds ONLY when the loaded model carries locator-GUID bins (§S-1).
      // SHARD (prompts/NLP_GUIDED_CATEGORIES.md "SHARD"): the walk's code is the lazy row `warehouse`, loaded by this tap (or the Menu's yes: via='menu', scene.js A._pillRun)
      { id: 'whwalk', consequence: 'final',     name: 'Pick Walk',       pill: false, icon: I.route.svg,
        fn: function(via) { A.shard('warehouse', typeof via === 'string' ? via : 'pill').then(function() { WHWalk.toggle(); }).catch(function(e) { console.warn('§SHARD_ERR warehouse ' + e.message); }); },
        isActive: function() { return !!(window.WHWalk && WHWalk.isOpen && WHWalk.isOpen()); },
        children: [ { name: 'Route over locators (walk order)' }, { name: 'Fly-to next bin, FIND-lens depth' }, { name: 'Scan bin QR / type code' }, { name: 'Signed pick group per bin' } ] },
      { id: 'share', consequence: 'final',      name: 'Share',           key: '/', icon: I.share.svg, fn: function() { if (A.quickShare) A.quickShare(); } },
      // HR_BIM_Asset — ONE "Human-Asset" family pill (RESUME_HR_BIM_ASSET.md §FM-FAMILY + §P10a, user 2026-07-01
      // / renamed 2026-07-02). De-clutter: the HBA lenses+panes (Tenancy folded into Occupancy = de-conflate)
      // live under one pill that opens a wake-aware drawer. DATA-GATED like whwalk: pill:false until
      // viewer/hba_lens.js detects ≥1 lens with data in the loaded building. The drawer logic + per-lens greying
      // live in hba_lens.js (the additive HBA module) — panels.js carries ONLY this one entry, keeping the
      // shared bar (and the Teams-adjacent file) minimal. Inert if hr_bim_asset/* did not load. id stays `hbaFM`
      // (internal, unrenamed — 29+ witness files reference it); only the user-visible label changed.
      { id: 'hbaFM', consequence: 'safe',      name: 'Human-Asset',     pill: false, icon: I.twoHeads.svg,
        fn: function() { if (window.HBALens && HBALens.openFamilyDrawer) HBALens.openFamilyDrawer(A); },
        isActive: function() { return !!(window.HBALens && HBALens.familyActive && HBALens.familyActive()); },
        children: [ { name: 'Operate-phase (7D) cockpit — one model, lenses each answering ONE question' }, { name: 'Occupancy (incl. lease status) · Presence · Unit class · Assets/IoT · Dashboard' }, { name: 'Wake-aware: only lenses with data in THIS building are enabled (others greyed)' }, { name: 'All off one signed op-log; toggle a lens off restores the model' } ] },
      // PILL_DRAWER_REORGANIZATION.md §4 Inspect — absorbed into the HardHat drawer below.
      // Long-press→Clash chip UNCHANGED (clash entry itself untouched, still pill:false/chip-only).
      { id: 'measure', consequence: 'safe',    name: 'Measure',         key: 'm', pill: false, icon: I.ruler.svg,
        fn: function() { if (typeof A.toggleMeasure === 'function') A.toggleMeasure(); },
        hold: function(btn) { _revealChip(btn, 'clash', I.triangle.svg, function(){ if (window._shortcuts && window._shortcuts['c']) window._shortcuts['c'](); }); },
        isActive: function() { return !!A.measureActive; } },
      // §SIGN_CHECK (bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md): civil-only. A.isCivilModel() gates the row (drawer
      // build, see _buildMasterDrawer) AND A.showRoadStandards itself, so a building never reaches it.
      { id: 'roadstd', consequence: 'safe',    name: 'Road standards',  key: 'j', pill: false, icon: I.signpost.svg, platform: 'desktop', civilOnly: true,   // MOBILE_PERF WO-8: the four civil rows (this + roadreport / ew / rw) are office tools (owner 2026-11-28) and their files are not loaded on a phone — the drawer / rail / Help list / Pill Icons skip a platform:'desktop' row, civilOnly or not
        fn: function() { if (A.toggleRoadStandards) A.toggleRoadStandards(); }, isActive: function() { return !!(A.roadStandardsOpen && A.roadStandardsOpen()); },
        children: [ { name: 'Sign codes vs ATJ 2A/85' }, { name: 'OK / UNKNOWN / MISSING tree' }, { name: 'Click a sign: zoom + standard' } ] },
      // §ROAD_REPORT: civil-only, R (a building's R stays Room Cycle — scene.js)
      { id: 'roadreport', consequence: 'safe', name: 'Road report',     key: 'r', pill: false, icon: I.clipboard.svg, platform: 'desktop', civilOnly: true,
        fn: function() { if (A.toggleRoadReport) A.toggleRoadReport(); }, isActive: function() { return !!(A.roadReportOpen && A.roadReportOpen()); },
        children: [ { name: 'Alignment & Drift' }, { name: 'Earthworks' }, { name: 'Geometric Health' }, { name: 'Signs · Environment' }, { name: 'Copy / .txt / PDF' } ] },
      // §INSPECT_EARTH_ROAD (bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md E6): civil-only EW / RW panels; Cut & Fill is the one live feature.
      { id: 'ew', consequence: 'safe',         name: 'Earthworks',      key: 'u', pill: false, icon: I.excavator.svg, platform: 'desktop', civilOnly: true,
        fn: function() { if (A.toggleEarthworksPanel) A.toggleEarthworksPanel(); }, isActive: function() { return !!(A.earthworksPanelOpen && A.earthworksPanelOpen()); },
        children: [ { name: 'Cut & Fill overlay (inferred)' }, { name: 'Cost · duration · plant: pending' } ] },
      { id: 'rw', consequence: 'safe',         name: 'Roadworks',       key: 'k', pill: false, icon: I.shovelling.svg, platform: 'desktop', civilOnly: true,
        fn: function() { if (A.toggleRoadworksPanel) A.toggleRoadworksPanel(); }, isActive: function() { return !!(A.roadworksPanelOpen && A.roadworksPanelOpen()); },
        children: [ { name: 'Sight distance · radius · furniture: pending' } ] },
      { id: 'clash', consequence: 'changes',      name: 'Clash Matrix',    key: 'c', pill: false, icon: I.triangle.svg,
        fn: function() { if (window._shortcuts && window._shortcuts['c']) window._shortcuts['c'](); },
        children: [ { name: 'Discipline pair grid' }, { name: 'Tolerance 1–100mm' }, { name: 'Status: Review/Resolve/Accept' }, { name: 'HTML Report + CSV export' } ] },
      // STRUCTURAL_SANITY.md T4 — rule-based load-path sanity checklist (generic A.showRuleChecklist chassis, shared with Egress later).
      { id: 'sanity', consequence: 'safe',     name: 'Sanity',          key: 'y', pill: false, platform: 'desktop',   // MOBILE_PERF WO-2: its code (rule_checklist.js) is not loaded on a phone — same gate as gi-preview
        icon: I.shieldAlert.svg,
        fn: function() { if (A.showStructuralSanity) A.showStructuralSanity(); },
        children: [ { name: 'Floating Member (STR beams)' }, { name: 'Span/Depth (advisory)' }, { name: 'Column Continuity' } ] },
      // EGRESS_SANITY.md T4 — reuses the SAME generic A.showRuleChecklist chassis as Sanity, zero new panel code.
      { id: 'egress', consequence: 'safe',     name: 'Egress',          key: 'e', pill: false, platform: 'desktop',   // MOBILE_PERF WO-2: as Sanity above
        icon: I.doorOpen.svg,
        fn: function() { if (A.showEgressSanity) A.showEgressSanity(); },
        children: [ { name: 'Isolated Room (no measured route out)' }, { name: 'Circulation Distance (to real exit, falls back to spine)' }, { name: 'Door Width (advisory)' } ] },
      // PILL_DRAWER_REORGANIZATION.md §4: icon Eye→Bone (Eye freed, Bone = X-ray metaphor).
      // REVISED (user, 2026-07-06): Alt+X retired — this row is now a 3-state cycle
      // Off→X-Ray→Bbox→Off (A.cycleXrayBboxMode, tools.js), no more hold-to-reveal chip.
      { id: 'xray', consequence: 'safe',       name: 'X-Ray / Bbox',    key: 'Alt+Z', pill: false, icon: I.bone.svg,
        fn: function() { if (typeof A.cycleXrayBboxMode === 'function') A.cycleXrayBboxMode(); },
        isActive: function() { return !!A.xrayOn || (typeof window.ghostXrayOn === 'function' && window.ghostXrayOn()); },
        stateLabel: function() { return A.xrayOn ? 'X-Ray' : ((typeof window.ghostXrayOn === 'function' && window.ghostXrayOn()) ? 'Bbox' : 'Off'); } },
      // Bounding-box envelope ghost — absorbed into the 'xray' cycle above, key removed (was
      // Alt+X). Entry kept (pill:false) only so Settings' pill editor still has a stable id.
      { id: 'bbox', consequence: 'safe',       name: 'Bounding Boxes',  key: null, pill: false, icon: I.box.svg, fn: function() { if (typeof window.toggleGhostXray === 'function') window.toggleGhostXray(); }, isActive: function() { return typeof window.ghostXrayOn === 'function' && window.ghostXrayOn(); } },
      { id: 'tm', consequence: 'changes',         name: 'Time Machine',    key: 't', pill: false, platform: 'desktop', icon: I.clock.svg,   // MOBILE_PERF WO-5: the 4D files are not loaded on a phone (the task mission replaces them) — the drawer / rail / Help list skip a platform:'desktop' row
        fn: function() { if (typeof toggleTimeMachine === 'function') toggleTimeMachine(); }, isActive: function() { return !!A._tmOn; },
        children: [ { name: 'Gantt timeline' }, { name: 'Author 4D schedule (✎)' }, { name: 'What-if (slip a phase)' }, { name: 'Play / Pause sequence' }, { name: 'Phase slider' }, { name: 'Share ?tm=play link' } ] },
      // S7 (TM_4D5D_VARIANCE_LANE §S7-DO item 4) — DATA-GATED like whwalk/hbaFM above (starts
      // pill:false; a poll below flips it on ONLY when the 4D authoring engine is loaded — "no data
      // -> no icon, no clutter", same rule as hba_lens.js's family pill and S2's own §TM_VAR_GATE).
      // §S7-INJECT (2026-09-14) CHANGED WHAT "no data" MEANS HERE. Originally (§S7-DO item 4, PR
      // #1733) this gated on ScheduleAuthor.activeSchedule(A.db) resolving a REAL schedule, so the
      // icon stayed absent on every published building until ✎ Author had run (W-S7-GATE, then
      // correct). §S7-INJECT's whole point is that the user no longer has to find ✎ Author first —
      // so the icon must now be reachable BEFORE a schedule exists too, to offer the one-tap
      // "Generate programme" action. The gate below therefore checks ENGINE CAPABILITY (materializeZones
      // /activeSchedule/persistDb all present), not SCHEDULE PRESENCE — capability is what "no data ->
      // no icon" should have meant all along (a building this app opened always has elements_meta to
      // schedule from; the only true "no data" case is the engine module failing to load at all).
      // #info-4d's OWN gating (info_4d_panel.js render(), keyed on activeSchedule + windowForGuid) is
      // UNCHANGED — a schedule-less building still shows no window on hover/click, only the pill's
      // reachability changed. See viewer/tests/witness_s7_gate.js for the updated PART B assertions
      // this required (documented there, not silently changed).
      { id: 'sched4d', consequence: 'safe',    name: '4D Window',      pill: false, platform: 'desktop', icon: I.calendar.svg,   // MOBILE_PERF WO-5: as 'tm' above (its poll below may still set .pill; the platform gate wins)
        fn: function() {
          var SA = window.ScheduleAuthor;
          var sched = null;
          try { sched = SA && SA.activeSchedule ? SA.activeSchedule(A.db) : null; } catch (e) { sched = null; }
          if (sched && sched.id) {
            // Unchanged from pre-§S7-INJECT behaviour: a schedule already exists, so this tap is a
            // discoverability cue, not an action — surface whatever #info-4d already resolved, or a
            // one-line hint if nothing has been hovered/clicked yet (§S7-NOT-DOING rules out a
            // second pop-up panel).
            var box = document.getElementById('info-4d');
            if (box && box.style.display !== 'none') {
              var ipnl = document.getElementById('info-panel'); if (ipnl) ipnl.style.display = 'block';
            } else if (A.status) {
              A.status.textContent = 'Construction window: hover or click any element to see its scheduled task, dates and trade.';
            }
            console.log('§4D_PILL_TAP mode=hint shown=' + !!(box && box.style.display !== 'none'));
            return;
          }
          // No schedule yet — §S7-INJECT's "Generate programme" action.
          if (!window.ScheduleInject || !window.ScheduleInject.inject) {
            if (A.status) A.status.textContent = '4D authoring engine not loaded — cannot generate a programme.';
            console.log('§4D_PILL_TAP mode=generate skip reason=schedule_inject_not_loaded');
            return;
          }
          console.log('§4D_PILL_TAP mode=generate');
          window.ScheduleInject.inject(A).then(function (res) {
            // A successful generate flips this building into the "has schedule" state — rebuild so
            // the NEXT tap (and the gate's own title text) reflects that without waiting on the
            // one-shot poll (which has already fired and will not run again this session).
            if (res && res.ok) _syncSched4dTitle(true);
          });
        },
        children: [ { name: 'Task name + start→finish beside the picked element' }, { name: 'Trade + float, critical-path marker' }, { name: 'One extra line on hover' }, { name: 'No schedule yet? Tap to generate one on the fly' } ] },
      { id: 'section', consequence: 'safe',    name: 'Section Cut',     key: 'x', pill: false, platform: 'desktop', icon: I.scissors.svg,   // MOBILE_PERF WO-7: the section cut + scissors are office tools (owner 2026-11-28) and section_cut.js / grid_scissors.js are not loaded on a phone — the drawer / rail / Help list / Pill Icons skip a platform:'desktop' row (the same rule as 'tm' above)
        fn: function() { if (A.toggleSection) A.toggleSection(); }, isActive: function() { return !!A.sectionOn; },
        children: [ { name: 'Y axis (vertical)' }, { name: 'X axis (lateral)' }, { name: 'Z axis (depth)' }, { name: 'Slider 0–100%' }, { name: 'Bookmarks' } ] },
      // PILL_DRAWER_REORGANIZATION.md §1 Visual FX — absorbed into the Palette (sunglass) panel.
      // Screenshot hold-chip DELETED (§DELETIONS — screenshot itself removed below).
      { id: 'background', consequence: 'safe', name: 'Background',      key: 'b', pill: false, icon: I.contrast.svg,
        fn: function() { if (typeof window.toggleBackground === 'function') window.toggleBackground(); },
        isActive: function() { return !!A._whiteBg; } },
      { id: 'night', consequence: 'safe',      name: 'Night',           key: 'n', pill: false, icon: I.moon.svg, fn: function() { if (typeof toggleNightMode === 'function') toggleNightMode(); }, isActive: function() { return !!A._nightMode; } },
      { id: 'palette', consequence: 'safe',    name: 'Palette',         key: 'p', icon: I.palette.svg, fn: function() { if (typeof toggleSunglass === 'function') toggleSunglass(); }, isActive: function() { return !!A.sunglassOn; },
        children: [ { name: 'Ambience 0–100' }, { name: 'Sun 0–5' }, { name: 'Exposure 0.1–3' }, { name: 'Ambient 0–2' }, { name: 'Hemisphere 0–2' }, { name: 'Night' }, { name: 'Shadow + Ground (cycle)' }, { name: 'Reverse background' }, { name: 'Sound FX' } ] },
      // §SHADOW-GROUND MERGE: one 4-state cycle (Off→Grass→Earth→Paved→Off) — A.toggleShadow's
      // BODY changed in tools.js to do the cycling; this entry (id/key/fn UNCHANGED) still drives
      // the 'h' shortcut + Help listing. Row rendered specially (real texture-swatch) — see
      // _buildShadowGroundRow() below, not the generic drawer-row.
      { id: 'shadow', consequence: 'safe',     name: 'Shadow + Ground', key: 'h', pill: false, icon: I.cloud.svg, fn: function() { if (typeof A.toggleShadow === 'function') A.toggleShadow(); }, isActive: function() { return !!A._shadowOn; } },
      // effects_gi_poc.js §GI_POC: N8AO ambient-occlusion research spike, desktop-only (stubbed to
      // a no-op on mobile — extra full-res GPU render targets, real memory cost). Registered here
      // ONLY for desktop findability (2026-07-22 user: "i cant find it") — same fix shape as the
      // 'o'/dlodnav entry below (v1 shortcut existed but wasn't in any drawer id-list). Do NOT lift
      // the mobile stub via this entry; it stays hidden/no-op there by design.
      { id: 'gi-preview', consequence: 'safe', name: 'GI Preview (AO)', key: 'Alt+G', pill: false, platform: 'desktop',   // §P1: no-op stub on phones
        icon: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.287 1.287L3 12l5.8 1.9a2 2 0 0 1 1.287 1.287L12 21l1.9-5.8a2 2 0 0 1 1.287-1.287L21 12l-5.8-1.9a2 2 0 0 1-1.287-1.287Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/>',
        fn: function() { if (typeof A.toggleGIPreview === 'function') A.toggleGIPreview(); },
        isActive: function() { return !!A._giComposerActive; },
        children: [ { name: 'N8AO ambient occlusion (research spike)' }, { name: 'Desktop only — disabled on mobile (memory)' } ] },
      { id: 'fly', consequence: 'safe',        name: 'Fly Tour',        key: 'l', pill: false, icon: I.plane.svg, fn: function() { if (typeof toggleFlyAround === 'function') toggleFlyAround(); }, isActive: function() { return !!A.flyActive; } },
      // FLY_TOUR_DLOD_SCALE.md §9: nav-scope DLOD pill — sibling of Fly Tour (must be reachable
      // during tours/orbit, unlike TM's tm-lod which dies with the TM panel). Same box glyph as
      // tm-lod. Default OFF; no-ops with a toast on <50k-element buildings (§DLOD_NAV_GATE).
      // 2026-07-21 user feedback: key 'o' (bOx; 'b' is Background) + listed in Navigate drawer —
      // v1 registered the entry but put it in NO drawer id-list, so the icon rendered nowhere.
      { id: 'dlodnav', consequence: 'safe',    name: 'Nav LOD (large bldgs)', key: 'o', pill: false,
        icon: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
        fn: function() { if (typeof window.toggleDlodNav === 'function') window.toggleDlodNav(); },
        isActive: function() { return !!window._dlodNavOn; },
        children: [ { name: 'Boxes far/off-screen elements while you fly/orbit' }, { name: 'Real mesh within 50 m + in view' }, { name: 'Off during Time Machine, Find isolate, Cinema' } ] },
      { id: 'report', consequence: 'changes',     name: '4D / 5D',         key: '4', pill: false, icon: I.barChart.svg, fn: function() { if (A.export4D5D) A.export4D5D(); } },
      { id: 'issues', consequence: 'changes',     name: 'Issues',          key: 'i', pill: false, icon: I.clipboard.svg,
        fn: function() { if (typeof toggleIssues === 'function') toggleIssues(); },
        children: [ { name: 'Snag photo + annotation' }, { name: 'Fly to clash deep-link' }, { name: 'Export Excel' } ] },
      // MOBILE_PERF WO-26: the site missions HQ sent to this team. Phone only; its code (viewer/mission_inbox.js) loads on the first tap (APP.lazy 'missioninbox'), nothing of it at boot.
      { id: 'missions', consequence: 'safe',   name: 'Missions',        pill: false, platform: 'mobile', icon: I.signpost.svg,
        fn: function() { A.lazy('missioninbox').then(function() { A.openMissionInbox(); }).catch(function(e) { console.warn('§MISSION_INBOX_ERR ' + e.message); }); },
        isActive: function() { var e = document.getElementById('missions-sheet'); return !!(e && e.style.display !== 'none'); },
        children: [ { name: 'Get the missions HQ sent' }, { name: 'Open one to start the tasks' } ] },
      { id: 'fullscreen', consequence: 'safe', name: 'Fullscreen',      key: 'F11', pill: false, icon: I.maximize.svg,
        fn: function() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } },
      // PILL_DRAWER_REORGANIZATION.md §2 Camera/View — absorbed into the Camera drawer below.
      // §MASTER-ICON BEHAVIOR fix: Feather no longer dual-fires (old `hold` reveal-chip to
      // Reset/Pivot REMOVED — those are now their own rows inside the Camera/View drawer).
      { id: 'precision', consequence: 'safe',  name: 'Precision (Fine)', key: 'Caps Lock', pill: false, icon: '<path d="M12.67 19a2 2 0 0 0 1.416-.588l6.154-6.172a6 6 0 0 0-8.49-8.49L5.586 9.914A2 2 0 0 0 5 11.328V18a1 1 0 0 0 1 1z"/><path d="M16 8 2 22"/><path d="M17.5 15H9"/>',
        fn: function() { if (typeof window.togglePrecisionFine === 'function') window.togglePrecisionFine(); },
        isActive: function() { return !!window._precisionFine; } },
      { id: 'cam-reset', consequence: 'safe',  name: 'Reset Camera',    key: 'a', pill: false,
        icon: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="9"/><line x1="12" y1="1" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="23"/><line x1="1" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="23" y2="12"/>',
        fn: function() { if (typeof window.resetCamOrbit === 'function') window.resetCamOrbit(); } },
      { id: 'cam-pivot', consequence: 'safe',  name: 'Auto-Pivot',      key: 'q', pill: false,
        icon: '<path d="M20.341 6.484A10 10 0 0 1 10.266 21.85"/><path d="M3.659 17.516A10 10 0 0 1 13.74 2.152"/><circle cx="12" cy="12" r="3"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/>',
        fn: function() { if (typeof window.toggleCamPivot === 'function') window.toggleCamPivot(); },
        isActive: function() { return !!window._autoPivot; } },
      { id: 'home', consequence: 'safe',       name: 'Home',            pill: false, icon: I.home.svg, fn: function() {
          // §S283: Standalone PWA — open live hub only when online; fall back to cached index offline
          if ((window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) && navigator.onLine) {
            window.open('https://red1oon.github.io/bim-ootb/', '_blank');
            console.log('§PWA_HOME opened');
          } else {
            location.href = '../index.html';
          }
        } },
      { id: 'audio', consequence: 'safe',      name: 'Sound FX',        key: 'v', pill: false, platform: 'desktop',   // MOBILE_PERF WO-4: sfx.js is not loaded on a phone — same gate as Sanity / Egress / gi-preview
        icon: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>',
        fn: function() { if (typeof window.toggleSfx === 'function') window.toggleSfx(); },
        isActive: function() { return !!(window.__sfx && window.__sfx.isOn()); },
        children: [ { name: 'Time Machine: earcon per construction phase' }, { name: 'Fly Tour: positional waypoint cues' }, { name: 'UI: soft tap tick' }, { name: 'Synthesized — no audio files, default OFF' } ] },
      { id: 'settings', consequence: 'changes',   name: 'Settings',        key: '=', icon: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
        fn: function() { _openSettingsPanel(); },
        isActive: function() { var p = document.getElementById('settings-panel'); return p && p.style.display !== 'none'; } },
      // PILL_DRAWER_REORGANIZATION.md — the 4 real drawer masters. §MASTER-ICON BEHAVIOR: fn
      // ONLY opens/closes the panel below, NEVER fires a sub-action itself. No keyboard shortcut
      // (tap/click-only per spec). Toggle/isOpen closures come from _buildMasterDrawer() further
      // down (defined after _actions closes, so it can look up each absorbed sub-action's real
      // fn/isActive/hold by id) — safe because these are closures, only invoked on click, long
      // after _navigateDrawer/_inspectDrawer/_camviewDrawer are assigned.
      { id: 'navigate', consequence: 'safe',   name: 'Navigate',        icon: I.sailboat.svg,
        fn: function() { _navigateDrawer.toggle(); }, isActive: function() { return _navigateDrawer.isOpen(); } },
      { id: 'inspect', consequence: 'safe',    name: 'Inspect',         icon: I.draftingCompass.svg,
        fn: function() { _inspectDrawer.toggle(); }, isActive: function() { return _inspectDrawer.isOpen(); } },
      { id: 'camview', consequence: 'safe',    name: 'Camera / View',   icon: I.camera.svg,
        fn: function() { _camviewDrawer.toggle(); }, isActive: function() { return _camviewDrawer.isOpen(); } }
    ];
    // S226 §R2 — pill names through the AD_Message dictionary: key = 'pill_' + id (lower-case, '-' → '_'), the English
    // `name` above stays the in-code default (viewer/i18n/ad_message_base.csv msgtext). Labels land async on a cold
    // cache, so the rail is re-labelled + rebuilt on trl-ready (same rebuild verb _syncSched4dTitle already uses).
    function _pillKey(id) { return 'pill_' + String(id).toLowerCase().replace(/-/g, '_'); }   // id, or an entry's trlKey (§VIEWER_EXPORT_MENU)
    // S226 §R2d: the Help palette's expandable sub-rows (children) too — key 'pillc_' + id + '_' + (index+1); W-VIEWER-I18N (3c)
    // checks every child's English here == its CSV msgtext, so a reordered/edited child cannot silently show another row's text.
    function _relabelPill() { _actions.forEach(function(a) { if (a._nameEn == null) a._nameEn = a.name; a.name = _trlD(_pillKey(a.trlKey || a.id), a._nameEn);
      (a.children || []).forEach(function(c, i) { if (c._nameEn == null) c._nameEn = c.name; c.name = _trlD('pillc_' + String(a.trlKey || a.id).toLowerCase().replace(/-/g, '_') + '_' + (i + 1), c._nameEn); }); }); }
    _relabelPill();

    // ═══════════════════════════════════════════════════════════════════
    // PILL_DRAWER_REORGANIZATION.md §STEPS 3/5 — the drawer mechanism.
    // One reusable master-drawer builder: tap master → open/close panel ONLY, per
    // §MASTER-ICON BEHAVIOR (never fires a sub-action). Each row inside reuses the SAME
    // fn/isActive/hold a sub-action already carries in _actions — single source of truth,
    // no duplicated logic. Defined AFTER _actions closes so _actionById can find every id;
    // safe to reference from the master entries above because those are closures, only
    // invoked on click (well after this whole block has run).
    // ═══════════════════════════════════════════════════════════════════
    function _actionById(id) {
      for (var i = 0; i < _actions.length; i++) { if (_actions[i].id === id) return _actions[i]; }
      return null;
    }
    // prompts/Viewer/SAVE_DB_SCENE_STATE.md — the one generic hook the combined scene-state restore
    // needs: fire an action's own fn() by id, the same call its pill/drawer row already makes on tap.
    // No new open logic — reuses the single source of truth (_actions) this whole module already is.
    A.runPanelAction = function(id) {
      var act = _actionById(id);
      if (act && act.fn) { act.fn(); return true; }
      return false;
    };

    // One row = icon + label, reusing act.fn/isActive/hold verbatim. hold (Measure→Clash,
    // X-Ray→Bbox, World History→Z-drawer) replays the SAME long-press-then-tap mechanics as
    // the top-level rail (pill_builder.js _build()) so nested chip-reveals are UNCHANGED.
    function _buildDrawerActionRow(act) {
      var row = document.createElement('button');
      row.id = 'drawer-row-' + act.id;
      row.className = 'bim-drawer-row';
      row.title = act.name || act.id;
      var iconWrap = document.createElement('span');
      iconWrap.className = 'bim-drawer-row-icon';
      iconWrap.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (act.icon || '') + '</svg>';
      row.appendChild(iconWrap);
      var label = document.createElement('span');
      label.className = 'bim-drawer-row-label';
      label.textContent = act.name + (act.key ? '  ·  ' + act.key : '');
      row.appendChild(label);

      function _sync() {
        if (act.stateLabel) { try { label.textContent = act.name + '  ·  ' + act.stateLabel(); } catch (e) {} }
        if (!act.isActive) return;
        var on = false; try { on = !!act.isActive(); } catch (e) {}
        row.classList.toggle('active', on);
      }
      row._sync = _sync;

      function _fire() {
        act.fn(); _sync();
        setTimeout(_sync, 350);  // re-sync for actions that activate asynchronously (e.g. Time Machine op-log load)
        console.log('§DRAWER_ROW action=' + act.id);
      }

      if (act.hold) {
        var _holdTimer = 0, _held = false;
        row.addEventListener('pointerdown', function(e) {
          e.stopPropagation(); _held = false;
          _holdTimer = setTimeout(function() { _held = true; act.hold(row); }, 450);
        });
        var _cancelHold = function() { if (_holdTimer) { clearTimeout(_holdTimer); _holdTimer = 0; } };
        row.addEventListener('pointerup', function(e) {
          e.stopPropagation(); _cancelHold();
          if (_held) { _held = false; return; }
          _fire();
        });
        row.addEventListener('pointerleave', _cancelHold);
        row.addEventListener('pointercancel', _cancelHold);
      } else {
        row.addEventListener('pointerup', function(e) {
          e.stopPropagation();
          _fire();
        });
      }
      // §KEYBOARD-ACTIVATE (PILL_DRAWER_REORGANIZATION.md item 2, 2026-07-06): rows are real
      // <button> elements so Tab already reaches them natively; the browser's own Space/Enter
      // activation dispatches a synthetic 'click' with event.detail===0 (a real pointer click's
      // 'click' always has detail>=1), which nothing here listened for — so keyboard activation
      // silently did nothing. Listen for that synthetic click only, so a real pointer click can't
      // double-fire through both this and the pointerup handler above.
      row.addEventListener('click', function(e) {
        if (e.detail !== 0) return;
        e.stopPropagation();
        _fire();
        console.log('§DRAWER_ROW_KEY action=' + act.id);
      });
      return row;
    }

    // §SHADOW-GROUND MERGE: the one 4-state cycle row — real texture-swatch thumbnail (not an
    // abstract icon/text label), per spec. Reads the SAME 'shadow' action (id/key/fn unchanged;
    // A.toggleShadow's BODY now cycles Off→Grass→Earth→Paved→Off, see tools.js).
    function _sgSwatchSrc(key) {
      if (!key || key === 'off') return null;
      var cfg = (A._groundConfig || A._groundCfgDefault || { options: [] });
      var opt = (cfg.options || []).filter(function(o) { return o.key === key; })[0];
      return opt && opt.src;
    }
    // REVISED (user, 2026-07-06): no text label — Cloud icon + the 3 ground types as static
    // sample-image boxes, side by side. The boxes NEVER change image (each is a fixed real
    // texture sample — grass/earth/paved); only the Cloud click advances WHICH box is lit
    // (Off -> Grass -> Earth -> Paved -> Off). The boxes themselves aren't separately clickable.
    function _buildShadowGroundRow() {
      var act = _actionById('shadow');
      var row = document.createElement('div');
      row.id = 'drawer-row-shadow';
      row.className = 'bim-drawer-row';
      row.title = _trlD('ui_tt_shadow_ground_cycle', 'Shadow + Ground — cycle Off → Earth → Grass → Paved');

      var cloudBtn = document.createElement('button');
      cloudBtn.id = 'shadow-ground-cloud-btn';
      // §2026-07-06 FIX (item 3 root cause, live-confirmed): viewer.html's shared CSS rule
      // `.bim-drawer-row .bim-drawer-row-icon { pointer-events:none }` exists so the pure-decoration
      // icon spans in the generic _buildDrawerActionRow rows never steal clicks from their parent
      // <button>. This row reused that same class name for its ONE real interactive control —
      // silently disabling every click on the cloud icon. Distinct class, flex-shrink kept inline.
      cloudBtn.className = 'shadow-ground-cloud-icon';
      cloudBtn.style.cssText = 'border:none;background:transparent;padding:0;cursor:pointer;color:inherit;flex-shrink:0;display:flex;';
      cloudBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + I.cloud.svg + '</svg>';
      row.appendChild(cloudBtn);

      var _keys = ['earth', 'grass', 'paved'];  // §GROUND_EARTH_DEFAULT — matches _SG_CYCLE order
      var _boxes = {};
      _keys.forEach(function(key) {
        var box = document.createElement('span');
        box.id = 'shadow-ground-box-' + key;
        box.className = 'bim-drawer-swatch';
        box.title = _trlD('ui_ground_' + key, key.charAt(0).toUpperCase() + key.slice(1));
        row.appendChild(box);
        _boxes[key] = box;
      });
      // setupPanels() runs BEFORE setupTools() (main.js _mods order) — A._groundCfgDefault
      // doesn't exist yet at construction time. Defer one tick so tools.js has run, then set
      // each box's image ONCE (fixed per box, real sample — never re-painted after this).
      setTimeout(function() {
        _keys.forEach(function(key) {
          if (_boxes[key].style.backgroundImage) return;
          var src = _sgSwatchSrc(key);
          if (src) _boxes[key].style.backgroundImage = 'url(' + src + ')';
        });
      }, 0);

      if (window.PanelControls) PanelControls.declare('palette', { id: 'shadow', label: 'Shadow + Ground', type: 'choice', options: [{ value: 'off', label: 'Off' }, { value: 'earth', label: 'Earth' }, { value: 'grass', label: 'Grass' }, { value: 'paved', label: 'Paved' }],
        get: function() { return A._shadowGroundKey || 'off'; },
        set: function(v) { for (var i = 0; i < 4 && (A._shadowGroundKey || 'off') !== v; i++) act.fn(); _paint(); } });
      function _paint() {
        var cur = A._shadowGroundKey || 'off';
        _keys.forEach(function(key) {
          _boxes[key].style.border = (key === cur) ? '2px solid #4fc3f7' : '1px solid rgba(255,255,255,0.25)';
        });
        row.classList.toggle('active', cur !== 'off');
        console.log('§SHADOW_GROUND_SWATCH key=' + cur);
        if (window.PanelControls) PanelControls.notify('palette', 'shadow');
      }
      row._sync = _paint;
      // Re-paint whenever the ground texture actually changes (A._applyGroundTexture already
      // calls this hook — reused verbatim, no tools.js change needed beyond the cycle itself).
      A._refreshGroundBtns = _paint;

      cloudBtn.addEventListener('pointerup', function(e) {
        e.stopPropagation();
        if (act && act.fn) act.fn(); else if (typeof window.toggleShadow === 'function') window.toggleShadow();
        _paint();
        console.log('§DRAWER_ROW action=shadow-ground');
      });

      _paint();  // initial Off state
      return row;
    }

    // One master drawer: builds its panel lazily (first open), lists each absorbed sub-action
    // as its own row. §INTERACTION MODEL: stays open until the explicit ✕ (A.createPanel's
    // built-in bim-panel-close), never outside-tap/auto-collapse.
    function _buildMasterDrawer(masterId, title, subIds) {
      var panelId = masterId + '-drawer-panel';
      var panel = null, rows = [];
      function _ensure() {
        if (panel) return panel;
        var wrap = document.createElement('div');
        subIds.forEach(function(id) {
          var act = _actionById(id);
          if (!act) { console.warn('§DRAWER_MISSING id=' + id + ' master=' + masterId); return; }
          // Walk: platform-gated mobile-only, per spec "never appears on desktop" — omit the
          // row entirely on desktop (not just greyed) inside this drawer.
          var _onMobile = !!window._isMobile;
          if (act.platform === 'mobile' && !_onMobile) return;
          if (act.platform === 'desktop' && _onMobile) return;
          if (act.civilOnly && !(A.isCivilModel && A.isCivilModel())) return;   // §SIGN_CHECK: civil-only row
          var row = _buildDrawerActionRow(act);
          rows.push(row);
          wrap.appendChild(row);
        });
        // §PANEL-SPREAD: left side of screen, staggered per drawer — was hardcoded top:90/
        // right:70 for ALL 3 drawers (+ Palette/Settings/JSON-editor also clustered there),
        // stacking directly on top of each other and covering the pill rail. Fixed 2026-07-06.
        // Own dedicated column (left:928), stacked vertically — kept OUT of Settings'/JSON-
        // editor's columns since those run much taller (700px+) and would otherwise overlap
        // anything sharing their column further down the same column.
        // §MOBILE-DRAWER-FIX (2026-07-11): left:928 assumes a >=1158px-wide desktop viewport.
        // A.createPanel's §PANEL-AUTOPLACE MutationObserver would normally correct a bad
        // hardcoded position via A._placePanel — but that observer explicitly skips mobile
        // (`!window._isMobile`), so on a phone (~375-430px wide) these 3 drawers opened fully
        // off-screen: toggle()/isOpen() fired correctly (master icon lit "active") but nothing
        // was visible or reachable — witnessed via §NAV_DRAWER_RECT left=928 on a 390px viewport.
        // Mobile gets its own right-anchored column instead (same per-drawer vertical stagger,
        // width 230px fits any phone down to ~254px wide) — no autoplace dependency needed.
        var _onMobileDrawer = !!window._isMobile;
        var _pos = _onMobileDrawer
          ? { navigate: { top: '70px', right: '12px' }, inspect: { top: '250px', right: '12px' },
              camview: { top: '430px', right: '12px' } }[masterId] || { top: '70px', right: '12px' }
          : { navigate: { top: '70px', left: '928px' }, inspect: { top: '250px', left: '928px' },
              camview: { top: '640px', left: '928px' } }[masterId] || { top: '70px', left: '928px' };
        panel = A.createPanel(panelId, {
          closable: true,
          style: Object.assign({ position: 'fixed', zIndex: '1100', width: '230px', padding: '10px 8px' }, _pos),
          content: '<h3 style="margin:0 0 8px 6px;color:#4fc3f7;font-size:13px">' + title + '</h3>',
          onClose: function() { console.log('§DRAWER_CLOSE id=' + masterId); _syncPillHighlights(); }
        });
        panel.appendChild(wrap);
        if (window.InputReg) InputReg.register({ id: masterId + '-drawer', el: panel, kind: 'panel', release: function() { panel.style.display = 'none'; } });
        console.log('§DRAWER_BUILD id=' + masterId + ' rows=' + rows.length);
        return panel;
      }
      return {
        toggle: function() {
          var p = _ensure();
          var opening = p.style.display === 'none';
          p.style.display = opening ? '' : 'none';
          if (opening) rows.forEach(function(r) { if (r._sync) r._sync(); });
          console.log('§DRAWER toggle=' + masterId + ' open=' + opening);
        },
        isOpen: function() { return !!(panel && panel.style.display !== 'none'); }
      };
    }

    // §FLY_TO_NAVIGATE (2026-07-18, user ask): Fly Tour is camera navigation, not inspection — moved
    // from Inspect to Navigate. id/key/fn/isActive on the shared 'fly' entry above are unchanged;
    // this only changes which drawer lists it.
    var _drawerIds = { navigate: ['find', 'roleFilter', 'worldhist', 'docHist', 'home', 'walk', 'missions', 'fly', 'dlodnav'],
      inspect: ['measure', 'roadstd', 'roadreport', 'ew', 'rw', 'clash', 'xray', 'section', 'tm', 'report', 'issues'], camview: ['precision', 'cam-reset', 'cam-pivot', 'gi-preview'] };
    A.railMembers = function (id) { return (_drawerIds[id] || []).slice(); };   // Talk "Menu" (prompts/NLP_GUIDED_CATEGORIES.md "Menu opening round"): the features a drawer pill holds, so the second round does not offer a drawer whose items the opening round already offered
    var _navigateDrawer = _buildMasterDrawer('navigate', 'Navigate', _drawerIds.navigate);
    var _inspectDrawer  = _buildMasterDrawer('inspect',  'Inspect',  _drawerIds.inspect);
    var _camviewDrawer  = _buildMasterDrawer('camview',  'Camera / View', _drawerIds.camview);

    // §1 Visual FX — extend the EXISTING Palette/sunglass panel (built earlier at
    // A._buildSunglassPanel(), before _actions existed — this runs AFTER, so it can reuse the
    // absorbed actions' real fn/isActive by id). Appends Night, the merged Shadow+Ground
    // swatch, Reverse-background, Audio as rows — same ✕-close panel, nothing new to open.
    function _extendVisualFxPanel() {
      var panel = document.getElementById('sunglass-slider-panel');
      if (!panel) { console.warn('§VISUALFX_EXTEND panel missing'); return; }
      var sep = document.createElement('hr');
      sep.style.cssText = 'border:none;border-top:1px solid rgba(255,255,255,0.1);margin:6px 0';
      panel.appendChild(sep);

      var nightAct = _actionById('night');
      if (nightAct) panel.appendChild(_buildDrawerActionRow(nightAct));

      panel.appendChild(_buildShadowGroundRow());

      var bgAct = _actionById('background');
      if (bgAct) panel.appendChild(_buildDrawerActionRow(bgAct));

      var audioAct = _actionById('audio');
      if (audioAct) panel.appendChild(_buildDrawerActionRow(audioAct));

      if (window.PanelControls) [['night', 'Night'], ['background', 'Reverse background'], ['audio', 'Sound FX']].forEach(function(p) {
        var act = _actionById(p[0]); if (!act || (act.platform === 'desktop' && window._isMobile)) return;
        var on = function() { try { return !!act.isActive(); } catch (e) { return false; } };
        PanelControls.declare('palette', { id: p[0], label: p[1], type: 'toggle', get: on, set: function(v) { if (on() !== !!v) act.fn(); } });
      });
      console.log('§VISUALFX_EXTEND rows=4');
    }
    _extendVisualFxPanel();

    // §S282: Settings property sheet — accordion sections → rows → fields
    function _openSettingsPanel() {
      var p = document.getElementById('settings-panel');
      if (p) { p.style.display = p.style.display === 'none' ? '' : 'none'; return; }

      // Build property sheet content
      var content = document.createElement('div');
      content.style.cssText = 'font-size:13px;color:#ccc;';

      // ── Section: Pill Icons — rendered by the shared SettingsEditor ──
      var pillBox = document.createElement('div');
      content.appendChild(pillBox);
      _renderPillEditor(pillBox);

      // ── JSON registry hub: open ANY registered project JSON in the same editor ──
      _buildJsonHub(content);

      // ── §5D Rate Pack (BIM→Project TASK A, docs/BIMtoProject.md §A): pick the active cost pack ──
      content.appendChild(_buildSection(_trlD('ui_rate_pack_5d', '5D Rate Pack'), false, _rate5dBody));

      // ── §9 Cache Info: per-store size + clear (history-clear keeps the signed kernel) ──
      content.appendChild(_buildSection(_trlD('ui_cache_info', 'Cache Info'), false, _cacheInfoBody));

      // ── Reset button (Pill Icons defaults) ──
      var resetBtn = document.createElement('button');
      resetBtn.textContent = _trlD('ui_reset_pill_icons', 'Reset Pill Icons');
      resetBtn.style.cssText = 'margin:12px 0 0;padding:8px 16px;border:1px solid rgba(108,159,255,0.2);border-radius:8px;background:transparent;color:#6c9fff;font-size:12px;cursor:pointer;width:100%;';
      resetBtn.addEventListener('pointerup', function(e) {
        e.stopPropagation();
        if (!_mainPill) return;
        _mainPill.resetConfig();
        _renderPillEditor(pillBox);   // rebuild schema from fresh config
        if (A.status) A.status.textContent = _trlD('ui_defaults_restored', 'Defaults restored');
      });
      content.appendChild(resetBtn);

      // §PANEL-SPREAD: top row (tall content needs headroom) — was top:60/right:60, same
      // cluster as Palette/drawers/JSON editor, all stacking on the pill rail.
      p = A.createPanel('settings-panel', { closable: true, style: { position:'fixed', top:'70px', left:'320px', zIndex:'1100', width:'300px', padding:'0' },
        content: content,
        onClose: function() { _syncPillHighlights(); } });
      document.body.appendChild(p);
      p.style.display = '';   // createPanel returns hidden — reveal on first open (matches _openJsonEditor)
      if (window.InputReg) InputReg.register({ id: 'settings', el: p, kind: 'panel', release: function() { p.style.display = 'none'; } });
      // §S282b: PanelNav for Settings — arrows traverse pill rows, Enter toggles visibility
      if (typeof window.PanelNav === 'function') {
        PanelNav({
          id: 'settings',
          panel: p,
          zones: [
            { id: 'pillRows',
              items: function() { return p.querySelectorAll('[data-row-id]'); },
              onSelect: function(el) {
                var tog = el.querySelector('button');
                if (tog) tog.click();
              }
            }
          ],
          onClose: function() { p.style.display = 'none'; _syncPillHighlights(); }
        });
      }
      console.log('§SETTINGS_PANEL created');
    }
    // §S281 fix: expose so the '=' shortcut calls the action directly (pill buttons
    // wire pointerup, not click — a synthetic btn.click() never fired this). Idiomatic
    // window export like _revealChip / toggleDocPill.
    window._openSettingsPanel = _openSettingsPanel;

    // §9 Cache Info — three deliberately-separate storage tiers (HISTORY_SCRUB_FIX §9):
    //   kernel log (signed, tiny, KEPT) · history view cache (derived, safe to clear, rebuildable)
    //   · imported building DBs (IndexedDB) · offline app cache (SW). Each row shows a size + Clear.
    //   ☠ Clearing the history view cache MUST NOT touch kernel_ops — we verifyChain after to prove it.
    function _fmtBytes(b) {
      if (b == null || isNaN(b)) return '—';
      if (b < 1024) return b + ' B';
      if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
      return (b / 1048576).toFixed(1) + ' MB';
    }
    function _lsBytes() {
      var n = 0, b = 0;
      try { for (var k in localStorage) { if (!Object.prototype.hasOwnProperty.call(localStorage, k)) continue; n++; b += k.length + (localStorage.getItem(k) || '').length; } } catch (e) {}
      return { n: n, b: b };
    }
    function _idbInfo() {
      if (!window.indexedDB || !indexedDB.databases) return Promise.resolve('n/a');
      return indexedDB.databases().then(function (dbs) { return (dbs ? dbs.length : 0) + ' DB(s)'; }).catch(function () { return '—'; });
    }
    function _estimate() {
      if (!navigator.storage || !navigator.storage.estimate) return Promise.resolve(null);
      return navigator.storage.estimate().then(function (e) { return e.usage || 0; }).catch(function () { return null; });
    }
    function _swCacheInfo() {
      if (!window.caches) return Promise.resolve('n/a');
      return caches.keys().then(function (keys) { return keys.length + ' cache(s)'; }).catch(function () { return '—'; });
    }
    function _clearSwCaches() {
      if (!window.caches) return Promise.resolve();
      return caches.keys().then(function (keys) { return Promise.all(keys.map(function (k) { return caches.delete(k); })); })
        .then(function () { console.log('§CACHE_CLEAR sw caches purged'); });
    }
    function _clearImportedDbs() {
      if (!window.indexedDB || !indexedDB.databases) return Promise.resolve();
      return indexedDB.databases().then(function (dbs) {
        return Promise.all((dbs || []).map(function (d) { return new Promise(function (res) { try { var r = indexedDB.deleteDatabase(d.name); r.onsuccess = r.onerror = r.onblocked = function () { res(); }; } catch (e) { res(); } }); }));
      }).then(function () { console.log('§CACHE_CLEAR imported IndexedDB purged'); });
    }
    // Proof: clearing the history view cache leaves the signed kernel chain intact.
    function _verifyKernelAfterHistClear() {
      if (!A.db || !window.KernelOps || !KernelOps.verifyChain) return;
      KernelOps.verifyChain(A.db).then(function (res) {
        console.log('§CACHE_CLEAR_CHAIN_OK history-cleared kernel ok=' + (res && res.ok) + ' len=' + (res ? res.len : '?'));
      }).catch(function (e) { console.warn('§CACHE_CLEAR_CHAIN_ERR ' + (e && e.message)); });
    }
    function _cacheInfoBody() {
      var box = document.createElement('div');
      box.style.cssText = 'padding:6px 14px 14px;font-size:12px;color:#bbb;';
      var note = document.createElement('div');
      note.style.cssText = 'color:#888;font-size:11px;margin-bottom:8px;line-height:1.4;';
      note.textContent = 'Browser storage used by BIM OOTB. Clearing the history view cache or SW/imported caches is safe — the signed kernel log is kept.';
      box.appendChild(note);
      var rows = [];
      function addRow(label, sizeFn, clearFn, danger) {
        var row = document.createElement('div');
        row.style.cssText = 'display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.05);';
        var l = document.createElement('span'); l.textContent = label; l.style.cssText = 'flex:1;color:#cfe;';
        var sz = document.createElement('span'); sz.textContent = '…'; sz.style.cssText = 'color:#8ab4ff;min-width:64px;text-align:right;';
        row.appendChild(l); row.appendChild(sz);
        if (clearFn) {
          var btn = document.createElement('button');
          btn.textContent = 'Clear';
          btn.style.cssText = 'padding:3px 10px;border:1px solid rgba(255,138,101,' + (danger ? '0.5' : '0.25') + ');border-radius:6px;background:transparent;color:' + (danger ? '#ff8a65' : '#6c9fff') + ';font-size:11px;cursor:pointer;';
          btn.addEventListener('pointerup', function (e) { e.stopPropagation(); Promise.resolve(clearFn()).then(refresh); });
          row.appendChild(btn);
        }
        box.appendChild(row);
        rows.push({ set: function (v) { sz.textContent = v; }, fn: sizeFn });
        return row;
      }
      addRow('Kernel log (signed)', function () { try { var r = A.db && A.db.exec('SELECT COUNT(*) FROM kernel_ops'); return (r && r.length ? r[0].values[0][0] : 0) + ' ops'; } catch (e) { return '—'; } }, null);
      addRow('History view cache', function () { return (window.UniversalHistory ? UniversalHistory.list().length : 0) + ' steps'; },
        function () { if (window.UniversalHistory) UniversalHistory.clear(); _verifyKernelAfterHistClear(); });
      addRow('Settings (localStorage)', function () { var x = _lsBytes(); return x.n + ' keys · ' + _fmtBytes(x.b); }, null);
      addRow('Imported buildings (IndexedDB)', _idbInfo, _clearImportedDbs, true);
      addRow('Offline app cache (SW)', _swCacheInfo, _clearSwCaches, true);

      // §OFFLINE_SURFACE: "Make available offline" row — honest status from GET_OFFLINE_STATUS
      (function() {
        var offRow = document.createElement('div');
        offRow.style.cssText = 'display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.05);';
        var offL = document.createElement('span'); offL.textContent = 'Make available offline'; offL.style.cssText = 'flex:1;color:#cfe;';
        var offSt = document.createElement('span'); offSt.textContent = '…'; offSt.style.cssText = 'color:#8ab4ff;font-size:11px;';
        var offBtn = document.createElement('button');
        offBtn.textContent = 'Download';
        offBtn.style.cssText = 'padding:3px 10px;border:1px solid rgba(108,159,255,0.4);border-radius:6px;background:transparent;color:#6c9fff;font-size:11px;cursor:pointer;';
        offBtn.addEventListener('pointerup', function(e) { e.stopPropagation(); if (typeof A !== 'undefined' && A.startOfflineDownload) A.startOfflineDownload(); });
        offRow.appendChild(offL); offRow.appendChild(offSt); offRow.appendChild(offBtn);
        box.appendChild(offRow);
        function _refreshOfflineStatus() {
          if (!navigator.serviceWorker) { offSt.textContent = 'SW not supported'; offBtn.style.display = 'none'; return; }
          navigator.serviceWorker.ready.then(function(reg) {
            var ctrl = navigator.serviceWorker.controller || reg.active;
            if (!ctrl) { offSt.textContent = 'SW not active'; return; }
            var ch = new MessageChannel();
            ch.port1.onmessage = function(ev) {
              var d = ev.data;
              if (d.allDeferred) {
                offSt.textContent = '✓ Fully offline ready'; offSt.style.color = '#4caf50'; offBtn.style.display = 'none';
                console.log('§OFFLINE-SURFACE row=Y button=wired status=full');
              } else {
                offSt.textContent = 'Core: ✓ cached · Full libs: not yet'; offSt.style.color = '#8ab4ff'; offBtn.style.display = '';
                console.log('§OFFLINE-SURFACE row=Y button=wired status=core');
              }
            };
            ctrl.postMessage({ type: 'GET_OFFLINE_STATUS' }, [ch.port2]);
          });
        }
        _refreshOfflineStatus();
        offBtn.addEventListener('pointerup', function() { setTimeout(_refreshOfflineStatus, 3000); });
        console.log('§OFFLINE-SURFACE-RESULT PASS');
      })();

      var foot = document.createElement('div');
      foot.style.cssText = 'color:#777;font-size:11px;margin-top:8px;';
      box.appendChild(foot);
      function refresh() {
        rows.forEach(function (r) { try { Promise.resolve(r.fn()).then(function (v) { r.set(v); }); } catch (e) { r.set('—'); } });
        _estimate().then(function (u) { foot.textContent = u != null ? ('Total origin storage ≈ ' + _fmtBytes(u)) : ''; });
      }
      refresh();
      console.log('§CACHE_INFO panel built rows=' + rows.length);
      return box;
    }

    // §5D Rate Pack body (BIM→Project TASK A) — picks the active cost pack, persisted to
    // localStorage[bim_5d_pack] (read with priority by rates.js initRateTemplate). On change it
    // loads the pack LIVE (loadRateTemplate → RATES + _TRL.cur), so the Find-panel cost + future
    // BIM→ERP export bill from the chosen pack. The 4D sequence is edited via the JSON registry hub.
    function _rate5dBody() {
      var box = document.createElement('div');
      box.style.cssText = 'padding:8px 14px 14px;font-size:12px;color:#bbb;';
      var note = document.createElement('div');
      note.style.cssText = 'color:#888;font-size:11px;margin-bottom:8px;line-height:1.4;';
      note.textContent = 'Currency + unit rates for the Find-panel cost and BIM→ERP export. Editing the 4D sequence: use the JSON registry above (sequence_rules).';
      box.appendChild(note);
      // The shipped locale packs (rates/<id>.json). Value = file id; the pack carries its own currency.
      var PACKS = ['cidb2024_my', 'bcis2024_uk', 'rsmeans2024_us', 'rawlinsons2024_au', 'bki2024_de',
        'untec2024_fr', 'cype2024_es', 'gb50500_cn', 'dpt2024_th', 'jbci2024_jp', 'kict2024_kr',
        'aramco2024_sa', 'sinapi2024_br', 'sni2024_id', 'asaqs2024_za', 'pwd2024_bd'];
      var active = (function () { try { return localStorage.getItem('bim_5d_pack'); } catch (e) { return null; } })()
        || (window.RATE_TEMPLATE_NAME) || 'cidb2024_my';
      var sel = document.createElement('select');
      sel.style.cssText = 'width:100%;padding:6px 8px;border:1px solid rgba(108,159,255,0.3);border-radius:6px;background:#1a1a1a;color:#cfe;font-size:12px;';
      PACKS.forEach(function (id) {
        var o = document.createElement('option'); o.value = id; o.textContent = id;
        if (id === active) o.selected = true; sel.appendChild(o);
      });
      var status = document.createElement('div');
      status.style.cssText = 'color:#8ab4ff;font-size:11px;margin-top:8px;min-height:14px;';
      var curNow = (window._TRL && window._TRL.cur) || '';
      status.textContent = 'Active: ' + active + (curNow ? (' (' + curNow + ')') : '');
      sel.addEventListener('change', function () {
        var name = sel.value;
        try { localStorage.setItem('bim_5d_pack', name); } catch (e) {}
        if (typeof window.loadRateTemplate === 'function') {
          window.loadRateTemplate(name).then(function () {
            var cur = (window._TRL && window._TRL.cur) || '';
            status.textContent = 'Active: ' + (window.RATE_TEMPLATE_NAME || name) + (cur ? (' (' + cur + ')') : '');
            console.log('§FIND_COST_PACK set=' + name + ' active=' + (window.RATE_TEMPLATE_NAME || name) + ' cur=' + cur);
            if (A.status) A.status.textContent = '5D pack: ' + name;
          });
        }
      });
      box.appendChild(sel); box.appendChild(status);
      return box;
    }

    // §S282: Accordion section — ERP .acc pattern (chevron, expand/collapse)
    function _buildSection(title, startOpen, buildContent) {
      var sec = document.createElement('div');
      sec.style.cssText = 'margin:0;border-radius:0;overflow:hidden;background:transparent;';

      // Header
      var hd = document.createElement('div');
      hd.style.cssText = 'padding:14px 18px;display:flex;justify-content:space-between;align-items:center;cursor:pointer;background:rgba(108,159,255,0.03);transition:background 150ms;';
      var chv = document.createElement('span');
      chv.textContent = '\u25B6';
      chv.style.cssText = 'font-size:11px;color:#6c9fff;margin-right:8px;display:inline-block;transition:transform 250ms;';
      if (startOpen) chv.style.transform = 'rotate(90deg)';
      var lbl = document.createElement('span');
      lbl.style.cssText = 'font-weight:600;color:#8ab4ff;font-size:13px;';
      lbl.textContent = title;
      var left = document.createElement('span');
      left.appendChild(chv); left.appendChild(lbl);
      hd.appendChild(left);
      sec.appendChild(hd);

      // Body
      var bd = document.createElement('div');
      bd.className = 'settings-bd';
      bd.style.cssText = 'max-height:' + (startOpen ? '70vh' : '0') + ';overflow:hidden;transition:max-height 300ms ease;padding:0 4px;';
      if (startOpen) { bd.style.overflowY = 'auto'; bd.appendChild(buildContent()); }
      sec.appendChild(bd);

      // Toggle
      hd.addEventListener('pointerup', function(e) {
        e.stopPropagation();
        var open = bd.style.maxHeight !== '0px' && bd.style.maxHeight !== '0';
        if (open) {
          bd.style.maxHeight = '0'; bd.style.overflowY = 'hidden';
          chv.style.transform = 'rotate(0deg)';
        } else {
          if (!bd.children.length) bd.appendChild(buildContent());
          bd.style.maxHeight = '70vh'; bd.style.overflowY = 'auto';
          chv.style.transform = 'rotate(90deg)';
        }
      });
      return sec;
    }

    // §S282c: Pill Icons as a SettingsEditor SCHEMA (reorderable rows, visible
    // toggle + readonly shortcut). Replaces the bespoke _buildPillRows/_renderPillRow.
    function _pillIconSchema() {
      if (!_mainPill) return [];
      var cfg = _mainPill.getConfig();
      var order = cfg.order, hidden = cfg.hidden || [];
      var sorted = _actions.filter(function(a) { return !(a.platform === 'desktop' && window._isMobile); }).slice().sort(function(a, b) {   // MOBILE_PERF WO-5: the drawer's and the rail's own platform rule — a pill a phone does not have is not offered a visibility toggle (Time Machine, 4D Window, and the earlier groups' Sanity / Egress / Sound FX)
        var ai = order.indexOf(a.id), bi = order.indexOf(b.id);
        if (ai < 0) ai = 9999; if (bi < 0) bi = 9999;
        return ai - bi;
      });
      var rows = sorted.map(function(act) {
      var icon = act.img ? '<img src="' + act.img + '" width="16" height="16">'
        : act.icon ? '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + act.icon + '</svg>'
        : '';
      var fields = [ { key: 'visible', type: 'toggle', value: hidden.indexOf(act.id) < 0 } ];
      if (act.key) fields.push({ key: 'shortcut', type: 'readonly', value: act.key.toUpperCase() });
      return { id: act.id, label: act.name || (act.id.charAt(0).toUpperCase() + act.id.slice(1)),
        icon: icon, fields: fields };
      });
      return [ { section: 'Pill Icons', reorderable: true, _key: 'pill', _array: true, rows: rows } ];
    }

    // Render Pill Icons into a box via SettingsEditor. persist:false \u2014 the pill's
    // own setConfig is the source of truth; onChange maps edits back to it.
    function _renderPillEditor(box) {
      box.innerHTML = '';
      if (typeof window.SettingsEditor !== 'function') { box.textContent = 'editor unavailable'; return null; }
      return SettingsEditor({
        container: box,
        schema: _pillIconSchema(),
        persist: false,
        onChange: function(rowId, key, value) {
          if (!_mainPill) return;
          var c = _mainPill.getConfig();
          if (rowId === '(order)') {
            c.order = String(value).split(',');
          } else if (key === 'visible') {
            var h = c.hidden || [];
            var idx = h.indexOf(rowId);
            if (value && idx >= 0) h.splice(idx, 1);
            else if (!value && idx < 0) h.push(rowId);
            c.hidden = h;
          } else { return; }
          _mainPill.setConfig(c);
          console.log('\u00A7SETTINGS_SAVE pill ' + rowId + '.' + key + '=' + value);
        }
      });
    }

    // \u00A7SETTINGS_JSON: CAPTURED provider \u2014 project the active building's native IFC
    // IfcWorkSchedule (tasks/task_elements tables in A.db) into the schedule_instance
    // contract shape (internal/schedule_instance.template.json): Project + Phases[].
    // Phases collapse Ceiling/TOS into their Level; each span = its own structural span
    // (min start\u2192max finish of its tasks). source='captured' (IFC verbatim). The generated
    // provider (rules session) emits the SAME shape for elements IFC has no 4D for.
    // Returns null when the building carries no native 4D \u2192 caller shows a fallback note.
    function _projectSchedule() {
      var db = A.db;
      if (!db) return null;
      function rows(sql) {
        var r; try { r = db.exec(sql); } catch (e) { return []; }
        if (!r.length) return [];
        var cols = r[0].columns, out = [];
        r[0].values.forEach(function(v) { var o = {}; cols.forEach(function(c, i) { o[c] = v[i]; }); out.push(o); });
        return out;
      }
      function meta(k, d) { var r = rows("SELECT value FROM project_metadata WHERE key='" + k + "'"); return r.length ? r[0].value : d; }
      function day(iso) { return (iso || '').slice(0, 10); }
      function weeksBetween(s, e) { return Math.max(1, Math.round((Date.parse(e) - Date.parse(s)) / (7 * 86400000))); }
      function collapseLevel(name) { var m = /^(Level\s*\S+?)(?:\s+(?:Ceiling|TOS|Top of Steel))?$/i.exec(name || ''); return m ? m[1] : name; }

      var tasks = rows("SELECT task_id,wbs_parent,name,is_summary,schedule_start,schedule_finish FROM tasks");
      // no native IFC tasks table → fall through to the generated (kernel_ops) path below
      var byId = {}; tasks.forEach(function(t) { byId[t.task_id] = t; });
      function phaseOf(t) {
        var cur = t, levelName = null, rootName = null, guard = 0;
        while (cur && guard++ < 64) {
          if (/^Level\b/i.test(cur.name)) levelName = collapseLevel(cur.name);
          rootName = cur.name;
          if (!cur.wbs_parent || !byId[cur.wbs_parent]) break;
          cur = byId[cur.wbs_parent];
        }
        if (levelName) return levelName;
        if (/site/i.test(rootName)) return 'Site Works';
        if (/structure/i.test(rootName)) return 'Substructure';
        return rootName || 'Other';
      }
      var teCount = {};
      rows("SELECT task_id, COUNT(*) n FROM task_elements GROUP BY task_id").forEach(function(r) { teCount[r.task_id] = r.n; });

      var ph = {};
      tasks.forEach(function(t) {
        if (t.is_summary || !t.schedule_start || !t.schedule_finish) return;
        var name = phaseOf(t);
        var p = ph[name] || (ph[name] = { phase: name, start: t.schedule_start, finish: t.schedule_finish, elements: 0 });
        if (t.schedule_start < p.start) p.start = t.schedule_start;
        if (t.schedule_finish > p.finish) p.finish = t.schedule_finish;
        p.elements += (teCount[t.task_id] || 0);
      });
      var ordered = Object.keys(ph).map(function(k) { return ph[k]; })
        .sort(function(a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });
      if (!ordered.length) return _projectGenerated();   // no captured phases → try the TM-generated schedule
      var phases = ordered.map(function(p, i) {
        return { id: 'p' + i, phase: p.phase, start: day(p.start), weeks: weeksBetween(p.start, p.finish), elements: p.elements, source: 'captured' };
      });
      var cal = rows("SELECT name FROM calendars LIMIT 1")[0] || {};
      var out = {
        Project: { building: meta('building_name', meta('project_name', '?')), start: day(ordered[0].start), calendar: cal.name || '', source: 'captured' },
        Phases: phases
      };
      var totalEl = phases.reduce(function(s, p) { return s + p.elements; }, 0);
      console.log('\u00A7SCHEDULE_INSTANCE building=' + out.Project.building + ' provider=captured phases=' +
        phases.length + ' captured=' + totalEl + ' generated=0 start=' + out.Project.start);
      return out;

      // GENERATED provider: no native IFC 4D, but TM ran \u2192 project the runtime kernel_ops
      // schedule (generative bands grouped by storey; captured-overlaid rows flagged). Same
      // contract shape (Project + Phases[]) so the same read-only viewer renders it.
      function _projectGenerated() {
        var ke = rows("SELECT timestamp, parameters FROM kernel_ops WHERE op_type = 'ELEMENT_PLACE' AND undone = 0");
        if (!ke.length) return null;                 // no schedule at all (Time Machine not run yet)
        function dayMs(ms) { try { return new Date(Number(ms)).toISOString().slice(0, 10); } catch (e) { return ''; } }
        function weeksMs(s, e) { return Math.max(1, Math.round((Number(e) - Number(s)) / (7 * 86400000))); }
        var g = {};
        ke.forEach(function(op) {
          var p; try { p = JSON.parse(op.parameters); } catch (e) { p = {}; }
          var key = collapseLevel(p.storey || p.phase || 'Unspecified');   // storey-banded, Ceiling/TOS collapsed
          var s = Number(op.timestamp), e = Number(p._end_ts != null ? p._end_ts : op.timestamp);
          if (!isFinite(s)) return;
          if (!isFinite(e) || e < s) e = s;
          var b = g[key] || (g[key] = { phase: key, start: s, finish: e, elements: 0, cap: 0 });
          if (s < b.start) b.start = s;
          if (e > b.finish) b.finish = e;
          b.elements++;
          if (p._captured) b.cap++;
        });
        var ord = Object.keys(g).map(function(k) { return g[k]; }).sort(function(a, b) { return a.start - b.start; });
        if (!ord.length) return null;
        var gphases = ord.map(function(b, i) {
          var src = b.cap === 0 ? 'generated' : (b.cap === b.elements ? 'captured' : 'mixed');
          return { id: 'p' + i, phase: b.phase, start: dayMs(b.start), weeks: weeksMs(b.start, b.finish), elements: b.elements, source: src };
        });
        var capTot = ord.reduce(function(s, b) { return s + b.cap; }, 0);
        var elTot = ord.reduce(function(s, b) { return s + b.elements; }, 0);
        var projSrc = capTot === 0 ? 'generated' : (capTot === elTot ? 'captured' : 'mixed');
        var cal = rows("SELECT name FROM calendars LIMIT 1")[0] || {};
        var gout = {
          Project: { building: meta('building_name', meta('project_name', '?')), start: dayMs(ord[0].start), calendar: cal.name || '', source: projSrc },
          Phases: gphases
        };
        console.log('\u00A7SCHEDULE_INSTANCE building=' + gout.Project.building + ' provider=' + projSrc + ' phases=' +
          gphases.length + ' captured=' + capTot + ' generated=' + (elTot - capTot) + ' start=' + gout.Project.start);
        return gout;
      }
    }

    // \u00A7S282c: registry of project JSONs editable from Settings (pure data).
    // overrides refine auto-inferred field types per file. manifest.json is
    // EXCLUDED (254KB machine-generated AD compile \u2014 not hand-editable).
    // schedule = source:'db' READ-ONLY (Phase 1): projects the captured 4D for viewing.
    // the pack rates.js loaded (RATE_TEMPLATE_NAME); its built-in fallback has no file, so the default pack is named instead
    function _activePack() { var n = window.RATE_TEMPLATE_NAME; return n && !/^hardcoded/.test(n) ? n : 'cidb2024_my'; }
    var _jsonRegistry = [
      { id: 'corporate',   label: 'Corporate / Branding', url: 'corporate.json',   storageKey: 'json_corporate' },
      { id: 'grid_rules',  label: 'Grid Rules',           url: 'grid_rules.json',  storageKey: 'json_grid_rules' },
      { id: 'clash_rules', label: 'Clash Rules',          url: 'clash_rules.json', storageKey: 'json_clash_rules' },
      { id: 'std_values',  label: 'Road Standards (ATJ sign table)', url: 'std_values.json', storageKey: 'json_std_values' },
      { id: 'civil_labels', label: 'Civil Labels (road route / stops)', url: 'civil_labels.json', storageKey: 'json_civil_labels' },
      { id: 'initbubble',  label: 'ERP Globe Bubbles',    url: '../erp/initbubble.json',  storageKey: 'json_initbubble',
        overrides: { color: { type: 'color' } } },
      { id: 'sfx',         label: 'Sound Effects',        url: 'sfx.json',         storageKey: 'json_sfx' },
      // 4D / 5D references a user edits to their own (the loaders read these keys: rates.js loadRateTemplate json_rates_<pack>,
      // tm_sched_xray.js json_4d_template, rates.js loadSequenceRules json_sequence_rules). The rate pack entry follows the active pack.
      { get id() { return 'rates_' + _activePack(); }, get label() { return '5D Rate Pack (' + _activePack() + ')'; },
        get url() { return 'rates/' + _activePack() + '.json'; }, get storageKey() { return 'json_rates_' + _activePack(); } },
      { id: '4d_template', label: '4D Schedule Template (phases, durations)', url: 'rates/4D_template.json', storageKey: 'json_4d_template' },
      { id: 'sequence_rules', label: '4D Sequence & Labour Rules', url: 'rates/sequence_rules.json', storageKey: 'json_sequence_rules' },
      { id: 'schedule',    label: '4D Schedule (this building)', source: 'db', storageKey: 'json_schedule',
        readonly: true, project: _projectSchedule,
        // compact read-only view: phase name as row label + one "start · Nwk · elements" line
        overrides: { __labelKey: 'phase', __summary: ['start', 'weeks', 'elements'] } }
    ];

    // Build the "Edit project JSON" hub: a picker that opens any registered file
    // in the SAME SettingsEditor (auto-inferred schema), with Download + Reset.
    function _buildJsonHub(content) {
      var hub = _buildSection('Edit Project JSON', false, function() {
        var box = document.createElement('div');
        box.style.cssText = 'padding:4px 0;';
        _jsonRegistry.forEach(function(entry) {
          var row = document.createElement('div');
          row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:8px 12px;border-bottom:1px solid rgba(255,255,255,0.04);cursor:pointer;';
          var lbl = document.createElement('span');
          lbl.textContent = entry.label;
          lbl.style.cssText = 'font-size:12px;color:#ccc;';
          var arrow = document.createElement('span');
          arrow.textContent = '\u270E';
          arrow.style.cssText = 'font-size:12px;color:#6c9fff;';
          row.appendChild(lbl); row.appendChild(arrow);
          row.addEventListener('pointerup', function(e) {
            e.stopPropagation();
            _openJsonEditor(entry);
          });
          box.appendChild(row);
        });
        return box;
      });
      content.appendChild(hub);
    }

    // §CLASH_TOL_SOURCING (MEP_CLASH_REVEAL_MOVIE.md §PENDING.4) — exposed so a caller outside this
    // closure (the Clash panel's own header, measure.js) can jump straight into the SAME editor this
    // hub already uses, instead of a user hunting through Settings to find it. Not a new editor.
    A._jsonRegistry = _jsonRegistry;

    // Open one registered JSON in a SettingsEditor sub-panel.
    // source:'url' (default) -> fetch + localStorage override (editable).
    // source:'db'           -> entry.project() returns the JSON (e.g. captured 4D).
    // readonly:true         -> whole-file viewer: no Download / no Reset, fields display-only.
    function _openJsonEditor(entry) {
      var id = 'json-editor-' + entry.id;
      var existing = document.getElementById(id);
      if (existing) { existing.style.display = ''; return; }

      // resolve the raw JSON by source (db = projected, url = fetched+override)
      var rawP;
      if (entry.source === 'db') {
        if (typeof entry.project !== 'function') return;
        try { rawP = Promise.resolve(entry.project()); } catch (e) { rawP = Promise.reject(e); }
      } else {
        if (typeof window.loadJsonWithOverrides !== 'function') return;
        rawP = loadJsonWithOverrides(entry.url, entry.storageKey);
      }

      rawP.then(function(raw) {
        var content = document.createElement('div');
        content.style.cssText = 'font-size:13px;color:#ccc;';

        var hdr = document.createElement('h3');
        hdr.textContent = entry.label + (entry.url ? ' — ' + entry.url : '');
        hdr.style.cssText = 'margin:0 0 10px;color:#4fc3f7;font-size:14px;';
        content.appendChild(hdr);

        if (raw == null) {                            // building carries no native 4D
          var note = document.createElement('div');
          note.textContent = 'No 4D schedule captured for this building. Open Time Machine to generate one, or import an IFC IfcWorkSchedule / MS Project export.';
          note.style.cssText = 'font-size:12px;color:#999;padding:8px 0;';
          content.appendChild(note);
          console.log('§JSON_EDITOR_EMPTY ' + entry.id);
        } else {
          var schema = SettingsEditor.jsonToSchema(raw, entry.overrides || {});
          var box = document.createElement('div');
          content.appendChild(box);
          var editor = SettingsEditor({
            container: box, schema: schema, storageKey: entry.storageKey,
            readonly: !!entry.readonly,
            persist: !entry.readonly,                 // read-only view never writes localStorage
            onChange: function() {}
          });

          if (!entry.readonly) {
            // Download edited JSON (so the user can commit it back to the repo)
            var dl = document.createElement('button');
            dl.textContent = '⬇ Download ' + entry.url;
            dl.style.cssText = 'margin:12px 0 0;padding:8px 16px;border:1px solid rgba(108,159,255,0.2);border-radius:8px;background:transparent;color:#6c9fff;font-size:12px;cursor:pointer;width:100%;';
            dl.addEventListener('pointerup', function(e) {
              e.stopPropagation();
              var blob = new Blob([JSON.stringify(editor.getState(), null, 2)], { type: 'application/json' });
              var a = document.createElement('a');
              a.href = URL.createObjectURL(blob); a.download = entry.url.split('/').pop();
              a.click(); URL.revokeObjectURL(a.href);
              console.log('§JSON_DOWNLOAD ' + entry.url);
            });
            content.appendChild(dl);

            // Reset this file's overrides
            var rs = document.createElement('button');
            rs.textContent = 'Reset ' + entry.label;
            rs.style.cssText = 'margin:8px 0 0;padding:8px 16px;border:1px solid rgba(255,255,255,0.1);border-radius:8px;background:transparent;color:#999;font-size:12px;cursor:pointer;width:100%;';
            rs.addEventListener('pointerup', function(e) { e.stopPropagation(); editor.reset(); });
            content.appendChild(rs);
          }
        }

        // §PANEL-SPREAD: own dedicated column (tall content) — was top:80/right:80, same
        // cluster as the rest.
        var p = A.createPanel(id, { closable: true,
          style: { position:'fixed', top:'70px', left:'624px', zIndex:'1101', width:'320px', padding:'16px' },
          content: content });
        document.body.appendChild(p);
        p.style.display = '';   // createPanel returns hidden; reveal this fresh panel
        if (window.InputReg) InputReg.register({ id: 'json-editor', el: p, kind: 'panel', release: function() { p.style.display = 'none'; } });
        console.log('§JSON_EDITOR_OPEN ' + entry.id);
      }).catch(function(err) {
        console.warn('§JSON_EDITOR_FAIL ' + entry.id + ' ' + err);
      });
    }
    A._openJsonEditor = _openJsonEditor;
    // §D92 (DXF2BIM_FOUNDATION_LANE.md, W-EDIT-RATES-LINK): ?edit=rates opens the active rate pack's editor once that pack is loaded, so the Modeller's "Edit rates" lands on the
    // rows its cost came from (with ?rates=<pack>, the pack the Modeller priced with). The SAME editor the hub opens; nothing new is edited here.
    try { if (new URLSearchParams(location.search).get('edit') === 'rates') (function wait(n) {
      var pk = window.RATE_TEMPLATE_NAME, want = new URLSearchParams(location.search).get('rates');
      if (!pk || (want && pk !== want)) { if (n < 240) setTimeout(function () { wait(n + 1); }, 250); else console.warn('§EDIT_RATES_LINK no pack loaded in 60 s (want ' + want + ')'); return; }
      var e = _jsonRegistry.filter(function (x) { return /^rates_/.test(x.id); })[0];
      if (!e) { console.warn('§EDIT_RATES_LINK no rate-pack entry'); return; }
      _openJsonEditor(e); console.log('§EDIT_RATES_LINK opened pack=' + pk + ' entry=' + e.id + ' storage=' + e.storageKey);
    })(0); } catch (err) { console.warn('§EDIT_RATES_LINK ' + err); }

    // PILL_DRAWER_REORGANIZATION.md §FINAL RAIL ORDER: Document(Save,Open) → Navigate → Inspect
    // → Visual FX → Camera/View → Share → Settings, Help. 9 visible icons (rest are pill:false,
    // absorbed into a drawer or Help/Settings-only — still present here so Settings' pill editor
    // and any localStorage-order migration have a stable position for them).
    var _defaultOrder = ['save','open','navigate','inspect','palette','camview','share','settings','help',
      'audio','report','fly','shadow','night','background','tm','section','xray','measure','walk','find','roleFilter','worldhist','docHist','precision','home','cam-reset','cam-pivot','clash','bbox','issues','fullscreen','hbaFM','whwalk','sched4d','missions'];

    // §S281: All pill infrastructure now in pill_builder.js — one PillBuilder call.
    var _mainPill = PillBuilder({
      pill: pill, trigger: trigger, APP: A,
      actions: _actions, order: _defaultOrder,
      storageKey: 'bim_pill_config',
      layout: 'rail'   // L-PATH position:fixed rail — viewer.html CSS declares the buttons fixed
    });

    window.addEventListener('trl-ready', function() { _relabelPill(); if (_sched4dHas !== null) _syncSched4dTitle(_sched4dHas); if (_mainPill && _mainPill.build) _mainPill.build(); console.log('§TRL_PILL relabelled n=' + _actions.length); });   // S226 §R2c: the 4D pill's state-dependent title is re-resolved too (it was cached in the first language)

    // Expose for toggleDocPill restore + keyboard shortcut
    A._buildPill = _mainPill.build;
    window._syncPillHighlights = _mainPill.sync;
    window.toggleMobilePill = _mainPill.toggle;
    window._mainPillActions = _mainPill.actions; // §S281: exposed for Help panel dynamic merge
    A.railOnScreen = function () { return _mainPill.onScreen(); };   // Talk "Menu": the pills the rail shows now, in the order it shows them (saved order, else _defaultOrder)
    // Rail fold (prompts/NLP_GUIDED_CATEGORIES.md "Rail fold build spec"): the same close the ⋯ press does, for a mode that takes the screen (phone walk there). The ⋯ stays; it opens the rail again.
    A.foldRail = function (why) { var was = _mainPill.isOpen(), n = 0; if (was) _mainPill.close();
      [_navigateDrawer, _inspectDrawer, _camviewDrawer].forEach(function (d) { if (d && d.isOpen()) { d.toggle(); n++; } });   // P2: the rail's own drawers fold with it
      console.log('§RAIL_FOLD why=' + (why || '') + ' was=' + (was ? 'open' : 'closed') + ' drawers=' + n); return was || n > 0; };

    // §S7-INJECT — keep the 'sched4d' pill's hover title in step with which of its two states is
    // live, without waiting on the (one-shot) gate poll below: called once right after that poll
    // resolves, and again the instant a tap generates a programme (panels.js's own fn, above), so
    // the tooltip never lies about which tap behaviour is currently wired.
    var _sched4dHas = null;   // last state, so an in-place language switch (trl-ready) can re-resolve the title
    function _syncSched4dTitle(hasSchedule) {
      _sched4dHas = !!hasSchedule;
      var acts = window._mainPillActions || [];
      for (var i = 0; i < acts.length; i++) {
        if (acts[i].id !== 'sched4d') continue;
        acts[i].title = hasSchedule ? _trlD('pill_sched4d', '4D Window') : _trlD('pill_sched4d_gen', '4D Window — tap to generate a programme');
      }
      if (A._buildPill) A._buildPill();
    }

    // S7 (TM_4D5D_VARIANCE_LANE §S7-DO item 4) — DATA-GATE poll for the 'sched4d' pill, mirroring
    // wh_walk.js's own poll (both eager-loaded modules, both flip `.pill` on window._mainPillActions
    // then call A._buildPill()). Unlike wh_walk/hba_lens this does NOT need to wait on guidMap/
    // streaming — ScheduleAuthor.activeSchedule() is a single query against the sql.js db the
    // building already loaded with, so it can resolve as soon as A.db exists. One-shot (matches the
    // existing convention): evaluated once at the FIRST building this session loads, same limitation
    // wh_walk/hba_lens already carry (a mid-session building switch does not re-probe — §S7-INJECT
    // leaves this known limitation as-is, see the spec note by the same name).
    //
    // §S7-INJECT (2026-09-14) CHANGED THE CONDITION, not just the mechanism — see the long comment
    // on the 'sched4d' action above for why: CAPABLE (the authoring engine is loaded) replaces HAS A
    // SCHEDULE ALREADY as the pill-VISIBILITY gate, because the pill's new second state ("Generate
    // programme") must be reachable precisely when there is NO schedule yet. `has` is still computed
    // and still logged — it now only drives the tooltip text (_syncSched4dTitle) and is otherwise
    // informational, kept so this log line stays a superset of what it reported before, not a
    // narrower one.
    (function () {
      var _tries = 0, _poll = setInterval(function () {
        _tries++;
        if (!A || !A.db) { if (_tries > 240) clearInterval(_poll); return; }
        clearInterval(_poll);
        var SA = window.ScheduleAuthor;
        var capable = !!(SA && SA.materializeZones && SA.activeSchedule && SA.persistDb);
        var has = false;
        try { has = !!(capable && SA.activeSchedule(A.db) && SA.activeSchedule(A.db).id); } catch (e) { has = false; }
        var acts = window._mainPillActions || [];
        for (var i = 0; i < acts.length; i++) { if (acts[i].id === 'sched4d') acts[i].pill = capable ? undefined : false; }
        _syncSched4dTitle(has);
        console.log('§4D_PILL_GATE capable=' + capable + ' has_schedule=' + has);
      }, 500);
    })();

    // SHARD (prompts/NLP_GUIDED_CATEGORIES.md "SHARD", owner 2026-12-09): the warehouse walk's BOOT part is only this data gate — ONE query: the model carries BIN lines in its walk
    // BOM AND locator-GUID bin elements (the rule wh_walk.js's own gate held, unchanged; SPATIAL_PICKING_SPEC §S-1). It shows the Pick Walk pill; the walk's code (`warehouse` lazy row) loads only on
    // its tap / a pick mission / the Menu's yes. A._whGate = the answer the shard's init reads (no second query). Same one-shot limitation as the 4D gate above.
    (function () {
      var _tries = 0, _poll = setInterval(function () {
        _tries++;
        if (!A || !A.db) { if (_tries > 240) clearInterval(_poll); return; }
        clearInterval(_poll);
        var bins = 0;
        try { var r = A.dbQuery("SELECT (SELECT COUNT(*) FROM m_bom_line WHERE role='BIN') * (SELECT COUNT(*) FROM elements_meta WHERE ifc_class='IfcBuildingElementProxy' AND guid GLOB '[0-9]*')"); bins = r.length ? Number(r[0][0]) || 0 : 0; } catch (e) { bins = 0; }   // no m_bom_line table (any non-warehouse model) = 0
        A._whGate = bins > 0;
        var acts = window._mainPillActions || [];
        for (var i = 0; i < acts.length; i++) { if (acts[i].id === 'whwalk') acts[i].pill = A._whGate ? undefined : false; }
        if (A._whGate && A._buildPill) A._buildPill();
        console.log('§WH_GATE pill=' + (A._whGate ? 'on' : 'off') + ' (locator-GUID bins ' + (A._whGate ? 'present' : 'absent') + '; the warehouse shard is not loaded until it is asked for)');
      }, 500);
    })();

    // §S282: Shortcut audit — cross-check key props vs scene.js _shortcuts at init
    setTimeout(function() {
      var sc = window._shortcuts;
      if (!sc) { console.log('§SHORTCUT_AUDIT skipped — _shortcuts not available'); return; }
      var ok = 0, miss = 0;
      _actions.forEach(function(act) {
        if (!act.key) return;
        if (sc[act.key]) ok++;
        else { miss++; console.warn('§SHORTCUT_AUDIT MISS action=' + act.id + ' key=' + act.key + ' — no scene.js shortcut'); }
      });
      console.log('§SHORTCUT_AUDIT matched=' + ok + ' missing=' + miss);
    }, 2000);

    // §S280: Undo via kernel_ops
    var _redoBtn = null;
    function _doUndo() {
      if (!window.KernelOps || !A.db) { A.status.textContent = 'No ops to undo'; return; }
      var op = KernelOps.undoOp(A.db);
      if (!op) { A.status.textContent = 'Nothing to undo'; return; }
      A.status.textContent = 'Undo: ' + op.op_type;
      // Replay scene from clean state
      if (op.op_type === 'VIEW_FILTER' || op.op_type === 'ELEMENT_PICK') {
        // Replay all non-undone VIEW_FILTER ops to restore visibility
        var vfOps = KernelOps.replayOps(A.db, 'VIEW_FILTER');
        if (vfOps.length === 0 && A._resetAllVisibility) A._resetAllVisibility();
        else if (A._applyViewFilter) A._applyViewFilter(vfOps[vfOps.length - 1].parameters);
      }
      // Show redo button in pill
      if (!_redoBtn) {
        _redoBtn = document.createElement('button');
        _redoBtn.title = 'redo';
        _redoBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 7v6h-6"/><path d="M21 13a9 9 0 0 0-3-6.36A8.97 8.97 0 0 0 12 4c-5 0-9 4-9 9s4 9 9 9a9 9 0 0 0 7.74-4.41"/></svg>';
        _redoBtn.style.color = '#4fc3f7';
        _redoBtn.addEventListener('pointerup', function(e) {
          e.stopPropagation();
          _doRedo();
        });
      }
      // Insert redo after undo in the pill scroll
      var undoBtn = scroll.querySelector('[title="undo"]');
      if (undoBtn && !_redoBtn.parentNode) {
        undoBtn.parentNode.insertBefore(_redoBtn, undoBtn.nextSibling);
      }
      console.log('§MOBILE_UNDO type=' + op.op_type + ' id=' + op.id);
    }
    function _doRedo() {
      if (!window.KernelOps || !A.db) return;
      var op = KernelOps.redoOp(A.db);
      if (!op) {
        A.status.textContent = 'Nothing to redo';
        if (_redoBtn && _redoBtn.parentNode) _redoBtn.parentNode.removeChild(_redoBtn);
        return;
      }
      A.status.textContent = 'Redo: ' + op.op_type;
      // Re-apply the op
      if (op.op_type === 'VIEW_FILTER' && A._applyViewFilter) {
        A._applyViewFilter(op.parameters);
      }
      // Check if more redos available
      var nextRedo = A.db.exec('SELECT id FROM kernel_ops WHERE undone = 1 ORDER BY id ASC LIMIT 1');
      if (!nextRedo.length || !nextRedo[0].values.length) {
        if (_redoBtn && _redoBtn.parentNode) _redoBtn.parentNode.removeChild(_redoBtn);
      }
      console.log('§MOBILE_REDO type=' + op.op_type + ' id=' + op.id);
    }

    console.log('§MOBILE_BAR_READY actions=' + _actions.length);
  })();

  // Register static panels immediately (don't wait for building to load)
  // §S267: Lazy-fetch BOM.db for OOTB fleet buildings (verb expansion)
  // BOM.db lives at buildings/{PREFIX}_BOM.db alongside the extracted DB.
  // Fetched once on Red Pill press, opened via sql.js, stored on A._bomDb.
  // IFC Drop buildings won't have BOM.db — 404 is expected, silently ignored.
  var BOM_IDB_STORE = 'bim_ootb_bomdb';
  function _fetchBomDb(A, buildingName) {
    if (A._bomDb) return; // already loaded
    if (!buildingName || !window.initSqlJs) return;

    // Derive BOM name: strip IFC schema prefix + _extracted/_meta suffixes
    // Ifc2x3_SampleCastle → SampleCastle, HITOS_extracted → HITOS
    var bomName = buildingName
      .replace(/^Ifc2x3_/i, '').replace(/^Ifc4_/i, '')
      .replace(/_extracted$/, '').replace(/_meta$/, '');

    // Try IndexedDB cache first
    _idbGet(BOM_IDB_STORE, bomName + '_BOM', function(cached) {
      if (cached) {
        _openBomDb(A, cached, bomName, 'cache');
        return;
      }
      // Resolve URL: same base as building DB, replace _extracted.db → _BOM.db
      var dbUrl = A.DB_URL || '';
      var bomUrl = '';
      if (dbUrl.indexOf('_extracted.db') !== -1) {
        // Direct replacement: SampleCastle_extracted.db → SampleCastle_BOM.db
        bomUrl = dbUrl.replace(/_extracted\.db.*$/, '_BOM.db');
      } else if (dbUrl.indexOf('buildings/') !== -1) {
        bomUrl = dbUrl.replace(/\/[^/]+$/, '/' + bomName + '_BOM.db');
      } else {
        bomUrl = 'buildings/' + bomName + '_BOM.db';
      }
      console.log('§BOM_DB_FETCH url=' + bomUrl);
      fetch(bomUrl).then(function(resp) {
        if (!resp.ok) {
          console.log('§BOM_DB_FETCH 404 — no BOM.db for ' + prefix + ' (IFC Drop path)');
          return;
        }
        return resp.arrayBuffer();
      }).then(function(buf) {
        if (!buf) return;
        // Cache in IndexedDB
        _idbPut(BOM_IDB_STORE, bomName + '_BOM', new Uint8Array(buf));
        _openBomDb(A, new Uint8Array(buf), bomName, 'fetch');
      }).catch(function(e) {
        console.log('§BOM_DB_FETCH err=' + e.message);
      });
    });
  }

  function _openBomDb(A, buf, bomName, source) {
    initSqlJs({ locateFile: function(f) { return (f === 'sql-wasm.wasm' ? '../common/lib/' : 'lib/') + f; } }).then(function(SQL) {
      A._bomDb = new SQL.Database(buf);
      console.log('§BOM_DB_READY name=' + bomName + ' source=' + source +
        ' size=' + (buf.byteLength / 1024).toFixed(0) + 'KB');
      // §S267: BOM.db loaded after Doc canvas activated — reload phases
      if (window.DocCanvas && DocCanvas.isActive()) {
        // Deactivate and reactivate to rebuild envelope + phases from BOM
        DocCanvas.deactivate(A);
        DocCanvas.activate(A);
        console.log('§BOM_DB_RELOAD reactivated Doc canvas with BOM.db');
      }
    }).catch(function(e) {
      console.warn('§BOM_DB_OPEN err=' + e.message);
    });
  }

  // Minimal IndexedDB get/put for BOM.db cache
  function _idbGet(store, key, cb) {
    try {
      var req = indexedDB.open(store, 1);
      req.onupgradeneeded = function(e) { e.target.result.createObjectStore('data'); };
      req.onsuccess = function(e) {
        var tx = e.target.result.transaction('data', 'readonly');
        var get = tx.objectStore('data').get(key);
        get.onsuccess = function() { cb(get.result || null); };
        get.onerror = function() { cb(null); };
      };
      req.onerror = function() { cb(null); };
    } catch(e) { cb(null); }
  }
  function _idbPut(store, key, val) {
    try {
      var req = indexedDB.open(store, 1);
      req.onupgradeneeded = function(e) { e.target.result.createObjectStore('data'); };
      req.onsuccess = function(e) {
        var tx = e.target.result.transaction('data', 'readwrite');
        tx.objectStore('data').put(val, key);
      };
    } catch(e) { /* ignore */ }
  }

  // §WH-HOME — if the viewer was opened with ?home=<url>, render a back button in the top-left HUD.
  if (A.HOME_URL) {
    var whHomeBtn = A.icon('home', { size: 22, title: 'Back to iDempiere',
      onClick: function () { location.href = A.HOME_URL; }
    });
    whHomeBtn.style.cssText = 'position:fixed;top:10px;left:10px;z-index:900;' +
      'background:rgba(0,0,0,0.45);border-radius:8px;padding:5px;cursor:pointer';
    document.body.appendChild(whHomeBtn);
    console.log('§WH-HOME rendered href=' + A.HOME_URL);
  }

  // These exist in HTML from page load — section, sunglasses, toolbar
  setTimeout(function() {
    if (A._wireListKeyNav) A._wireListKeyNav();
    // S265 Phase 4: make info-panel draggable so it doesn't obscure pill
    var infoP = document.getElementById('info-panel');
    if (infoP && A._makeDraggable && !infoP._draggableWired) { A._makeDraggable(infoP); infoP._draggableWired = true; }
    console.log('§PANELS_INIT static panels registered');
  }, 500);
}

