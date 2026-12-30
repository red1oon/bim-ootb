// SPDX-License-Identifier: MIT
// import_tables.js — the tables of a model database and what a merge does with each. Beside the schema (import_db_builder.js creates them); its own
// file because a merge runs on every device and the builder is not loaded on a phone.
// §MERGE_TABLES (W-RVT-FILM-READY M1): the ONE declaration of what Open→Merge (scene.js) does with each table, kept beside the CREATEs of import_db_builder.js.
// Every table this builder can create is listed; the merge names any table of an incoming model that is not (`undeclared=[…]`, must be empty).
//   carry   = its rows are folded into the open model (INSERT OR IGNORE on `key`; guidRows: no key, so only the rows of elements new to it)
//   rebuild = not folded: derived again after the merge by the named routine     skip = left out, for the reason given
var IMPORT_TABLE_MERGE = {
  elements_meta:        { how: 'carry', key: 'guid' },
  element_transforms:   { how: 'carry', key: 'guid' },
  element_instances:    { how: 'carry', key: 'guid' },
  element_surfaces:     { how: 'carry', key: 'guid,part' },
  element_psets:        { how: 'carry', key: '', guidRows: true },
  element_curves:       { how: 'carry', key: '', guidRows: true },
  element_pset_common:  { how: 'carry', key: 'guid,pset,name' },
  ifc_spaces:           { how: 'carry', key: 'guid' },
  storey_elevation:     { how: 'carry', key: 'guid' },
  rel_fills_host:       { how: 'carry', key: 'opening_guid' },
  bom_tree:             { how: 'carry', key: 'parent_guid,child_guid' },
  schedules:            { how: 'carry', key: 'schedule_id' },
  tasks:                { how: 'carry', key: 'task_id' },
  task_sequences:       { how: 'carry', key: 'predecessor_id,successor_id' },
  task_elements:        { how: 'carry', key: 'task_id,guid' },
  rel_contained_in_space: { how: 'carry', key: '' },       // not written here: server-extracted and saved DBs
  spatial_structure:    { how: 'carry', key: '' },         // not written here: server-extracted and saved DBs
  component_geometries: { how: 'carry', key: 'geometry_hash', geo: true },
  base_geometries:      { how: 'carry', key: 'geometry_hash', geo: true },   // the name a server-split geo DB uses
  kernel_ops:           { how: 'rebuild', by: 'Time Machine injectGantt (tm_gantt_build.js)' },
  rooms_meta:           { how: 'rebuild', by: 'the room walker (lib/room_walker.js)' },
  project_metadata:     { how: 'skip', why: 'the open model keeps its own: its georef pins the frame' },
  calendars:            { how: 'skip', why: 'no key: a second merge would duplicate the rows' },
  ifc_grid_axis:        { how: 'skip', why: 'no key, and each file states its grid in its own frame' }
};
