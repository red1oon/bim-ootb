# ⚠ DO NOT REMOVE — SPEC_PALETTE_LIBRARY: a curated type library, free-library imports, and more parts for the Palette

```
SCOPE: the Modeller's Palette grows from "the types of the model you opened" (SPEC_DESIGNER_PARITY §5, built #3976/#3977) into
(1) a SHIPPED library pre-harvested from admitted source models, (2) types the USER brings in from free online libraries
(NBS, BIMobject, BIM&CO, manufacturers) under their own account and licence, (3) a fitness badge and a data sheet per entry,
and (4) more kinds of parts than walls, doors and windows. The state of each phase is in its own RESULT line. Every phase names its witness;
numbers come from app state, never pixels. Read the log after every run (Log Mandate).
Parent: BIMCompiler prompts/MODELLER_MASTER.md §PALETTE-LIBRARY (owner decisions + measurements, 2026-12-13).
Builds on: SPEC_DESIGNER_PARITY.md §5 (store keyed by content hash, entry = type params + mesh + source, GEOM_TYPE on first use).
```

## §0 Decision basis (owner, 2026-12-13, verbatim) and what is fixed

- *"Can we instead pre harvest good architecture and maintain a well organised library with meshes included?"*
- *"Terminal is own team work. Hospital is a common available used by many developers as sample. We may qualify by checking that there is
  no peculiar design other than common standards in BIM. And disclaim that we are owners and can replace if claimed so by others."*
  Read as: a source is admitted when its types are common-standard build-ups with nothing project-peculiar; a visible notice says any entry
  is replaced on a rights holder's claim. (If the owner meant something else by "disclaim that we are owners", only §2.4's wording changes.)
- *"Can we then incorporate from those free libraries partly for very useful artifacts, and or work with them online as when needed by our
  Modeller? Craft this out in our specs proper, and review the roadmap to get things progressing towards more parts."*

**Fixed by what was read (2026-12-13; sources in §8):**
1. **Free-library objects are NOT ours to redistribute.** BIMobject's Developer Terms: a developer may let *registered BIMobject users* view,
   search and download objects, and must not download objects into its application or let users copy / upload BIMobject content. Manufacturer
   licences seen (e.g. Pam Building, Fort) forbid republishing objects on another library. NBS objects are free to download and use in your
   projects; their redistribution terms were not found, so they are treated as NOT redistributable. ⇒ **Nothing from a third-party library
   enters the shipped library.** The user brings their own downloaded file; it stays in their browser (§3).
2. **Open-licence IFC object libraries:** none curated was found (an OSArch thread asks for one; CC0 favoured there). A future CC0 source may be
   admitted under §2 like any other.
3. **Prior art:** taking types from another model exists (Revit *Transfer Project Standards*; Bonsai *Project Library*: any IFC as a library).
   Organised libraries exist (NBS BIM Library, certified to the NBS BIM Object Standard and built on IFC class + Psets; BIMobject; BIM&CO).
   Standards: **ISO 22014:2024** (library objects; level of information need; replaces BS 8541) and **ISO 23387:2025** (data templates). Ours
   differs in HOW (harvested from real buildings, in a browser tab, offline, signed first use, the source type GlobalId kept on export) — the
   film and the guide say exactly that, never "first" or "only".
4. **Measured (bim-ootb main 8cf4c8911, 2026-12-13; MODELLER_MASTER §PALETTE-LIBRARY):** Add on Duplex 27 types in 68 ms; on Hospital 79 types
   in **58,022 ms**, 57 of 57 door/window types greyed `entry-no-opening`, 9 wall types `layers-absent`, 76 stored after merge, 267,288 mesh bytes.
4b. **Add on every resident (same probe, 2026-12-13):** Duplex 196 elements → 27 types, 68 ms · Clinic 1,950 → 29, 2,242 ms (20 greyed, all its
   doors/windows) · SampleCastle 3,290 → 132, 6,510 ms (97 `layers-absent`, 25 `entry-no-opening`) · Hospital 7,362 → 79, 58,022 ms · **Terminal
   35,552 → REFUSED `no-types-in-model`: its patch carries no `element_type_def` section** (the #3976 generator did not cover it). The time follows
   the model's size, not its type count (SampleCastle: most types, 6.5 s). Only Duplex's doors have authored openings.
5. **Already extracted, not yet in the Palette** (type rows in the shipped `modeller/patches/*_ARC.db.sql`, counted 2026-12-13):
   Hospital plate 598 · column 349 · proxy 92 · furniture 12 · curtain wall 7 · Garage column 131 · Clinic member 274 · plate 102 ·
   furniture 71 · sanitary terminal 13 · electric appliance 1 · SampleCastle covering 50 · beam 31 · slab 29 · wall 26 · column 5 ·
   railing 4 · pipe segment 1 · SampleHouse furniture 9 · curtain wall 1 · HHS member 254 · plate 202. The Palette lists only
   `DRAWN = {IfcWallType, IfcSlabType, IfcCoveringType, IfcRoofType}` and `COMP = {IfcDoorType, IfcWindowType}` (`designer_palette.js:30`).

**What stays true in every phase:** LOD400 or refuse (no stand-in box); an unstated value is never invented — where a method gives a best guess
it is shown YELLOW and the user can switch it (owner rule 2026-12-09); offline first, online is optional and never required; no binary DB in
git (library content ships as generated text + the self-heal loader, or via OCI); the palette store stays the ONE store (no second library engine).

## §1 L0 — prerequisites (before any library claim)

**L0a Add on a big model is O(types), not O(model).** Hospital 58 s → target ≤ 1 s for 79 types (Duplex 68 ms for 27 is the pace).
Step 0 = measure where the 58 s goes (a `§PALETTE-ADD-PHASE` line per phase: drawnEntries / componentTypes / commonHeight / mesh copy / store write),
then fix the slow phase only. Witness **W-PALETTE-SCALE**: Add on Hospital, Clinic, SampleCastle, Terminal — entries and ms per building, RED on main
(Hospital > 10 s), green ≤ 1 s each; the entries unchanged (same keys before and after the fix).
*Step 0 measured 2026-12-25 (node, real page modules, Hospital: 6,929 rows, 57 door / window types, 571 occurrences):* drawnEntries 36 ms, componentTypes
38 ms, `sourceRecordAt` **101 ms per occurrence** (every mesh's bounding box 75 ms + every insert row parsed 23 ms, thrown away and built again 571 times)
= 57.8 s, the whole cost. *Fix:* `itemdrag.sourceReader()` builds the planner's context ONCE and answers per occurrence; `sourceRecordAt(f)` is that reader
asked once (one implementation). The context is a snapshot: a reader lives inside one synchronous Add and is never kept. `§PALETTE-ADD-PHASE` logs each phase.
*Witness* `modeller/tests/witness_palette_scale.js` (node; the store's IndexedDB is stood in, so its disk time is NOT measured): per building
P1 Add ≤ 1 s · P2 every occurrence's record from the shared context = the record from a context built for it alone (Hospital: every 20th) ·
P3 the context is built once per Add, whatever the occurrence count · P4 the phase line is there. Red control: `MODELLER_SRC=<main>/modeller`.
**L0a RESULT 2026-12-25: DONE.** Hospital 59,067 → 216 ms (79 entries), SampleCastle 7,736 → 95 (132), Clinic 2,903 → 37 (29), Duplex 81 → 21 (27); the stored
entries are byte-identical before and after (same sha per building). Real page, headless, real IndexedDB: Hospital 246 ms
(drawnEntries 42, componentEntries 187, store 12). Terminal is not timed: Add refuses it, it states no types (§0 point 4).
**L0b The work plane follows the level.** Walls stand on z = 0 (`designer_wall.js` `_ground`, Plane z = 0); Hospital's Level 1 is ~165 m up. Owner
already listed it as an order item. Needed before the library is used on Hospital-class models. Witness: W-WALL-SNAP on Hospital with the drawn wall's
base = the snapped wall's base (≤1e-3 m).

## §2 L1 — the shipped library v1 (pre-harvested, admitted sources only)

**§2.1 Sources.** Admitted by the owner: **Terminal** (own team work), **Hospital** (common developer sample, under the §0 rule). **Terminal first needs its type section** (§0.4b: Add refuses `no-types-in-model`): generate it with the #3976 resident-patch generator, then W-PALETTE Q1g covers it. Pending one owner
word each: Duplex, SampleHouse (their licence is not recorded in `IFC/README.md`). Every other resident: not admitted until ruled.
**§2.2 Harvest** = the same `addModelTypes()` the user's click runs, driven offline over each admitted resident by a node/puppeteer script
(`modeller/tools/harvest_library.js`), never a second extractor. Output: `modeller/library/palette_library.json` (generated text: entries as the store
holds them, meshes as arrays; expected size from the probe: Hospital 267 KB of mesh, Duplex 2,534 vertices) + `palette_library.sha256`.
**§2.3 Admission checks per entry** (each a logged reason, an entry failing any is LEFT OUT and listed, never edited to pass):
- **peculiarity:** the type name carries no firm / project / person mark (a reviewed deny-list + a regex for codes like project numbers); its build-up is
  a common one (layer materials named, Σ layers within the source's own range); a flagged entry goes to a review list in the PR, the owner admits or drops;
- **real:** a component entry has a real mesh (vertex count > 0) and an opening box from an authored opening (`entry-no-opening` stays out of v1);
  a drawn entry has its layers (`layers-absent` stays out);
- **merge:** entries with the same content hash across sources become one entry listing every source.
**§2.4 Provenance on every entry:** source model, source type GlobalId, the source's basis (`own team work` / `common developer sample, standard
build-up`), harvest date + commit, and the notice shown in the panel and on the data sheet: *"Harvested from sample models for reuse. If you hold rights
in any entry and object, tell us at the contact address on the page and we replace it."*
**§2.5 Loading:** on first Palette open the store seeds from `palette_library.json` if its sha differs from the seeded one (the self-heal loader
pattern); library entries carry `origin:'library'` and show in their own group ("Library", then by kind); the user's own harvested entries keep
`origin:'mine'`. Precache: the JSON is LAZY (fetched on first Palette open, then cached by the service worker) — "one visit = whole Modeller
offline" holds after the first Palette open; the guide says so.
**Witness W-PALETTE-LIBRARY:** (a) the harvest is reproducible: two runs give the same file sha; (b) every entry has §2.4 provenance and passes §2.3,
the left-out list printed with reasons; (c) a fresh profile, Palette open → the library group shows N entries = the file's; (d) offline after one open:
the library is there with the network cut; (e) one library wall type drawn + one library door placed, with the source named on the GEOM_TYPE row.

### §2a L1 REFINED 2026-12-30, before the build (owner, verbatim: *"But why isn't our library organised to give doors when we go so many embedded models to draw from??"*)
**Sources:** Duplex, SampleHouse and Hospital (the owner's yes is given for all). Terminal states no types (§0.4b): it gives nothing until its type section exists, and the harvest says so.
**A. The opening is READ from the wall's own mesh, not taken from the frame box.** Hospital says which wall each door stands in (`rel_fills_host`, 665 rows) and gives no opening box: 57 types were
refused `entry-no-opening`. Its wall meshes were exported with the holes in them, so the hole is measured (`modeller/host_hole.js`), in the wall's own direction (Hospital's walls are turned against the page).
*Measured 2026-12-30:*
| | occurrences | read | against the authored opening | against the size in the type's name |
|---|---|---|---|---|
| Duplex (its walls as the file baked them, not our own cut) | 38 | 36 (the other two walls are not in the scene) | 36 of 36 equal, 0.0000 m | 36 of 36 equal |
| SampleHouse | 7 | 7 | 2 of 2 equal | 7 of 7 equal |
| Hospital | 571 | 426 in 60 ms | none stated | 418 within 5 mm; the other 8 are 0.930 for a name of 0.915: the hole IS wider |
The frame box of §3, measured beside it: 5 to 16 cm too wide on doors (it holds the trim). It stays the method for a product file, which has no wall. A reading that is not one clean rectangle through the wall is
refused by name (`no-hole`, `hole-not-a-rectangle`, `hole-larger-than-part`, `hole-smaller-than-part`): Hospital's window bands and glass-wall doors stay out of v1. The entry says `opening.method: 'host-hole'`; it is
a measurement, so it is not yellow. It serves "Add this model's types" on any model too, not only the harvest: one reader. The type's occurrence is the first upright one whose hole has the commonest size.
**B. The shipped entries are read beside the user's store, not copied into it** (changes §2.5). `ready()` reads the store and the library file; `cached()` stays the user's own entries, `library()` is the shipped ones,
`get(key)` finds either. An entry the user added himself hides the shipped one of the same key. *Why:* an entry replaced on a claim (§0) is then gone for every user at the next update, with no copy left in a store.
A part once placed keeps its mesh in the model's own log, so it draws without the library.
**C. The file:** `modeller/library/palette_library.json`, written by `modeller/tools/harvest_library.js` (node, `node_page.js`, the page's own `addModelTypes()`), meshes as base64 of the store's arrays. Not in the
precache: fetched at the first opening of the Palette or a drawing tool, then kept by the service worker. Without a network before that: the user's own entries only, said in the log.
**D. In the panel:** "Your types" (when there are any), then "Library", each kind a heading that opens and closes with its count; doors and windows open. The notice of §2.4 stands under it.
**E. The height kept is the one above the part's own FLOOR** (`storey_elevation`), not above the foot of its wall; the foot where the model states no level. *Found by L4 before the first run was green:* a Hospital door copied
from the upper floor of a wall two storeys high stood 6.000 m up, and Duplex's `0864 x 2032mm` 0.488 m up: that one was in "Add this model's types" already.
**F. One entry per shape** (the harvest only): a file writes a type for each way a door faces. The same part turned round is one entry, its mirror image is kept as "(other hand)"; 129 entries became 102 with (G).
What stays apart under one name differs in its frame's depth: the row says the wall it comes from ("from a 0.183 m wall"). **G. Made for one project, left out** (§0's rule, reviewed by name): three nurse stations (23 to 25 m long), the entry desk, the donor wall, the water wall.
**Witness W-HOST-HOLE** (`modeller/tests/witness_host_hole.js`, node): H1 Duplex against its authored boxes, on the baked walls · H2 the sizes the names state (Duplex, SampleHouse, Hospital) · H3 the refusals each on a
made wall (no hole, L-shaped hole, hole larger than the part) and a wall turned 33.7 degrees read true. **Witness W-PALETTE-LIBRARY** (`modeller/tests/witness_palette_library.js`, node): L1 two harvests give one sha = the shipped file's ·
L2 every entry has its provenance and is usable; the left-out list with reasons · L3 an EMPTY page with an empty store lists the file's N entries, doors among them (RED on main: 0) · L4 EVERY shipped door and window goes into a drawn wall in one
gesture, and the wall's loss of volume = the opening x its thickness, a door's foot on the floor · L5 a Hospital door into a wall at 90 degrees · L6 its own copy hides the shipped one; undo, save, reopen without the library · L7 the IFC file names the type.
The click, and offline after one opening: `witness_palette.js` PART=library (page).

### §2a RESULT 2026-12-30: BUILT
- **The file:** 102 entries, 1.79 MB: 21 doors, 8 windows, 32 pieces of furniture, 14 wall, 9 slab, 5 covering and 1 roof build-ups, 10 column and 2 beam sections. From Duplex 42, SampleHouse 14, Hospital 46; Terminal: `no-types-in-model`. Left out 47, each with its reason in the file: 26 `entry-no-opening`
  (glass-wall doors, window bands, a roof window), 11 `layers-absent`, 4 `section-not-closed`, 6 `made-for-one-project`.
- **W-HOST-HOLE** 9 / 0; `HOLE_BREAK=1` (read in the page's directions) reads 0 of Hospital's 571. It found its own reader's fault first: a solid wall with no hole read as a hole of the wall's whole size.
- **W-PALETTE-LIBRARY** 7 / 0; main 0 / 1 (L3: an empty Palette). **`witness_palette.js` PART=library** (page): the button, the headings, a row, a click on a wall; then a new browser with the network cut.
- **"Add this model's types" gains by the same reader:** Hospital 29 door and window types can be placed (0 before), Clinic 12 (0 before); SampleCastle none (its walls have no holes there). W-PALETTE-SCALE 16 / 0: Hospital 0.6 s, Clinic 0.18 s on a quiet machine (limit 1 s).
- **Not built:** Terminal's type section · turning a placed door to open the other way · Insert's catalogue still lists its own doors and windows, placed loose with no hole.

## §3 L2 — bring your own from free libraries (the user's account, the user's browser)

**User-visible.** Palette ▸ **Add types from a file…** (new row beside "Add this model's types"): the user picks an `.ifc` they downloaded from NBS,
BIMobject, BIM&CO or a manufacturer. Its types are harvested into THEIR palette without replacing the open model. The entry shows
`origin:'imported'`, the file name and *"licence: the terms you accepted where you downloaded it"*. Nothing is uploaded, shared or shipped.
**Mechanics (one extractor):** the file goes through the same browser extractor (`ifc_open_db.js` → `ifc_extract_core.js`) into a throw-away DB
held only for the harvest, then `addModelTypes()` reads it. Two product-file realities, both seen in the wild:
- **Geometry on the occurrence, not the type** (BIMobject files, OSArch thread): our extractor takes the mesh from the occurrence
  (`element_instances.geometry_hash`), so it works where Bonsai's Project Library shows "No Geometry". Witness it on a real downloaded file.
- **A product door has no wall, so no authored opening.** Today that greys it (`entry-no-opening`). L2 adds a METHOD: the opening = the door's own
  frame box (the mesh's box in its wall-normal frame), shown YELLOW "opening from the frame size (no authored opening)", switchable to a typed size.
  Never silent: the GEOM_TYPE row records `opening.method:'frame-box'`.
**The ARC-only rule:** a product file is not a building; it is never "opened" as the model. Classes outside the Palette's kinds are listed as
"not placeable yet" with their class.
**Witness W-PALETTE-IMPORT:** a door product IFC (a real free download, kept OUT of git; the witness reads it from a local path and is INCONCLUSIVE when
it is absent) → 1 entry `origin:'imported'`, mesh vertex count = the file's occurrence mesh, opening YELLOW frame-box; placed into a drawn wall →
TYPE + INSERT + CUT + LINK; the open model unchanged; nothing sent out (outside requests 0).

### §3a L2 MEASURED 2026-12-14 — public sample files for "Add types from a file…" (not built yet; read before the build)
IfcOpenShell (the dev venv, `pyenv.js`) on three public files (licences read from each repository's LICENSE):
| file | licence | what it states |
|---|---|---|
| buildingSMART Sample-Test-Files `IFC 4.0.2.1/Simple-Scene/Building-Architecture.ifc` (142 KB) | CC BY 4.0 (repo LICENSE) | IfcWallType 4, IfcSlabType 3, IfcRoofType 1, each with 1 occurrence; NO material layer set on any type; no door / window |
| buildingSMART Sample-Test-Files `IFC 4.0.2.1/ISO Spec - ReferenceView_V1.2/wall-with-opening-and-window.ifc` (12 KB) | CC BY 4.0 | IfcWindowType 1 with 1 occurrence filling an authored IfcOpeningElement (so: an AUTHORED opening, not the frame-box case) |
| IfcOpenShell `src/bonsai/bonsai/bim/data/libraries/IFC4 Demo Library.ifc` (85 KB, tag v0.9.0) | LGPL-3.0 (repo) | IfcDoorType 1 + IfcWindowType 1 with geometry on the TYPE (RepresentationMaps) and NO occurrence; wall / slab / covering types with layer sets, no occurrence |
**Consequences for the build:** (1) the extractor takes meshes from OCCURRENCES (`element_instances.geometry_hash`): a type-only library file
(Bonsai's) yields no door mesh — either the extractor learns RepresentationMaps or such an entry is refused `entry-no-real-mesh` (said, never a
box); (2) `componentEntries` reads the OPENED scene (fids, `itemdrag.sourceRecordAt`, registered meshes): an imported file needs a DB-only twin
(mesh from `component_geometries`, the opening as the frame box of that mesh, YELLOW, `opening.method:'frame-box'`) and a placement record the
planner (`itemdrag.planInsertWithOpeningFrom`) accepts; (3) a file's licence is rarely stated inside it (none of the three does): the entry's
licence field stays empty and the panel says "the terms you accepted where you downloaded it" — never filled in by us.

## §4 L3 — online when needed (optional, link-out first)

**L3a Link-out (no account handling by us):** Palette ▸ "Find on…" opens the provider's own search page in a new tab with the user's query (kind +
size), e.g. NBS Source BIM Library, BIMobject, BIM&CO. The user downloads with their own account and comes back through §3. No API key, no scraping,
nothing fetched by the Modeller. Offline: the row is hidden.
**L3b Provider APIs (owner decision per provider, not started):** BIMobject allows an integration that lets *registered BIMobject users* view, search
and download through the provider's API (approval needed; the objects must not be stored by the app beyond the user's own download). bimstore
publishes an API (terms not read). Each provider = one decision record: terms read and quoted, what is stored where, a kill switch.
**Witness W-PALETTE-LINKOUT:** the "Find on…" URLs are built from the entry kind and size only (no user data), open in a new tab, and the page makes 0
requests to the provider itself (the user's tab does).

### §4a L3a REFINED 2026-12-14 — "Find on…", what the providers' own terms allow (spec before the build; owner 2026-12-14: "pursue more easy targets")
**Read 2026-12-14 (each site's terms page, cited):**
- **NBS Source** — governed by the Hubexo / NBS *Website Terms and Conditions* (https://www.thenbs.com/legal/website-terms-and-conditions, names
  https://source.thenbs.com): *"You may link to our home page, provided you do so in a way that is fair and legal … Our sites must not be framed on any
  other site, nor may you create a link to any part of our sites other than the home page."* ⇒ **the home page only** (https://source.thenbs.com/);
  its category pages (doors `…/category/bim/doors-windows-and-hatches/doors/ttbMzLaXfLrUgshcVzi3Yu`, windows `…/windows-and-glazing/bG89sxAQGhHeyr3oFcDNgV`,
  indexed) are NOT linked: their terms say so.
- **BIMobject** — *Terms of service* (https://business.bimobject.com/terms-of-service-eula): no clause on links TO bimobject.com; §4.7(a) forbids
  accessing the Services *"by any means other than through the interfaces of Bim.com"* — a link the user opens IS their interface, and we fetch
  nothing. Doors → https://www.bimobject.com/en/categories/doors/interior-doors (a category page, indexed 2026-12-14); windows and wall types → the
  home page https://www.bimobject.com/en (no windows category URL could be confirmed: not guessed).
- **BIM&CO** — no page of theirs could be confirmed (search returned none): not listed until one is (said).
**Rule:** Palette ▸ **Find on…**: a kind (door / window / wall type) and an optional size typed by the user (w × h, mm) make the query text
`"<kind> <w> × <h> mm"` — nothing else (no model name, no GlobalId, no user data). A provider button opens that provider's page above in a NEW tab
(`window.open(url, '_blank', 'noopener')`), and puts the query text on the user's clipboard to paste into the provider's own search box (no
provider takes a query in its link: NBS forbids deep links, BIMobject's search URL could not be confirmed). The Modeller fetches nothing from any
provider. Offline: the row is hidden. A file downloaded there comes back through §3 ("Add types from a file…").
**Witness W-PALETTE-LINKOUT** (`modeller/tests/witness_palette_linkout.js`; issue: *"the palette holds only the open model's types: there is no way
from it to the free libraries"*): F1 the row exists in the Palette panel (RED on main: none); F2 door + "900 x 2100" + NBS → one `window.open` of
exactly `https://source.thenbs.com/` with `_blank` + `noopener`, the query `door 900 × 2100 mm` (§PALETTE-FIND line); F3 door + BIMobject → the
interior-doors category, window + BIMobject → the home page; F4 the page made 0 requests to any provider host (puppeteer request log); F5 the query
holds only kind and size (a typed `x' OR 1` or a model name is refused: size must match `<n> x <n>`); F6 offline (network emulated off) → the row is
hidden, back online → shown.

## §5 L4 — fitness badge and data sheet per entry (compliance help)

**Badge = measured, never claimed.** Per entry, computed when it enters the store and shown as chips in the panel:
`schema` (a one-type IFC export of the entry is read back by our own writer/reader round-trip in the page; IfcOpenShell `validate` at harvest time for
library entries) · `ids` (the entry's export checked against `standards/ids/palette-entry.ids`: type has GlobalId, Name, PredefinedType; a wall type
has an IfcMaterialLayerSet whose Σ = its thickness; a door type relates to its occurrences) · `units` (SI after the file's own unit scale) · `mesh`
(vertex count, real) · `opening` (authored / frame-box YELLOW / none) · `classification` (only when the SOURCE states one: Uniclass / OmniClass /
bSDD URI; otherwise blank YELLOW "not stated by the source") · `LOIN` declared per ISO 22014 (geometry: the mesh's detail as measured; information:
which Psets the source carried; documentation: the data sheet exists).
**Data sheet** per entry (the /pdf light tier): name, kind, layers table (material, thickness), sizes, opening, the badge results, provenance + notice,
where it was used (source model + count). Library-wide: a signed change log (an entry added / replaced / removed, with reason).
**NBS BIM Object Standard:** its object naming and property rules are checked where they are public; an entry gets a `nbs-naming` chip only when
it passes; otherwise the chip is absent (never "non-compliant" for a standard the entry never claimed).
**Witness W-PALETTE-FITNESS:** for every library entry, each chip's value = an independent re-computation in the witness (IfcOpenShell on the
one-type export; SQL Σ layers; vertex count); a deliberately broken fixture entry shows the failing chip (the witness can say WRONG).

## §6 L5 — more parts (the Palette's kinds, ordered by what is already extracted and what the tools can take)

| step | kind | already extracted (§0.5) | the tool that takes it | size [E] | witness |
|---|---|---|---|---|---|
| P1 ✅ §6a | slab / roof / covering types into the Slab and Roof tools | slab 29+, covering 50+, roof (Duplex) | Slab / Roof | S–M | W-SLAB-TYPE |
| P2 | windows placed from the palette (same path as doors; witness it) | window 17 (Hospital), 4 (Garage) | palette placing | S | W-PALETTE window arm |
| P3 | product doors / windows (frame-box opening, YELLOW) | — (from §3 files) | palette placing | M | W-PALETTE-IMPORT |
| P4 | furniture and fixtures placed on a surface | furniture 71 (Clinic), 25 (Duplex), 12 (Hospital) | Item Drag surface rules (wall / floor / ceiling) | M | new W-PALETTE-FURNITURE |
| P5 | columns and beams by type (click a point / two points) | column 349 (Hospital), 131 (Garage); beam 31 | a new axis tool (spec first: storey, profile from the type's mesh) | M–L | new |
| P6 | MEP types feeding the walkers (the user's own terminals, fittings and sizes; rules stay per building class, Walker Doctrine) | sanitary 13, appliance 1, pipe segment 1 (resident ARC); a user's MEP file via §3 | disc_walker seats the palette mesh where it refuses today ("no real mesh") | M–L | W-DISC-WALK arm |
| P7 | curtain walls, railings, stairs (parametric) | curtain wall 7 (Hospital), railing 4 | a new parametric tool each | L | new |
Plates / members / proxies (thousands of rows) are NOT palette kinds: they are parts of assemblies; listed, not placeable.

### §6b P4 — FURNITURE AND FIXTURES FROM THE PALETTE (spec 2026-12-25, before the build; MODELLER_MASTER sweep row 28)
**Issue:** a model's furniture types are in its database, but the Palette does not list them, so a chair cannot be placed by type: only doors and windows can.
**Measured 2026-12-25 (node, the opened scene):** furniture types / occurrences: Duplex 25 / 61, Clinic 71 / 118, Hospital 12 / 201, SampleHouse 9 / 14; **every occurrence is in the scene with its real mesh**; 3, 29, 0 and 3 of
them are tilted. Sanitary (Clinic 13 / 101) and appliance types (1 / 1) are NOT in the ARC scene: no mesh to place. Columns (Hospital 349 types for 349 columns, one type per length) are not in it either: see P5.
**What it does.** The Palette lists "Furniture types" (and "Fixture types" where a mesh exists). Pick one, click a level surface (a floor, a table top) or empty ground: it stands there, its underside on the point clicked
(empty ground = the active level). R turns it 90 degrees before the click. Esc stops.
- **Entry:** the first occurrence (by guid) that is upright and has a registered real mesh gives the mesh, colour and occurrence class. None in the scene: greyed `type-not-in-scene`; only tilted ones: greyed `entry-tilted`. Never a box.
- **Name:** a type is often named by its size alone (`800 mm`); when its parts' own names state the family before it (`M_Tall Cabinet:800 mm:157200`) the entry is `M_Tall Cabinet:800 mm`.
- **Rows, one gesture, one Ctrl+Z:** `GEOM_INSERT {typeRef}` + the `GEOM_TYPE` row on first use; a second one of the type is one row. The mesh goes into the log's own store, so a reload draws it with the source closed.
- **Refused:** `not-a-level-surface` (a click on a wall face or a slope: wall-hung parts are a later step, said).
- **Export:** `IfcFurnitureType` with its placed parts related to it, each with the class its source had.
**Witness W-PALETTE-FURNITURE** (`modeller/tests/witness_palette_furniture.js`, node): U1 entries = the types SQL counts, greyed by reason, on Duplex, Clinic, Hospital, SampleHouse · U2 placed on a floor: underside on the point
(1e-6), mesh = the source's (vertex count, sorted box) · U3 second one, one row · U4 turned 90 degrees · U5 undo, save, reopen on an EMPTY model · U6 the refusal, 0 rows · U7 the IFC file. Red on main: no furniture entry.
**Out of scope:** wall-hung and ceiling parts, snapping to a wall, an array of chairs.
**RESULT 2026-12-25: BUILT.** W-PALETTE-FURNITURE `pass=24 fail=0 inconclusive=0 verdict=PASS` on the four models. Usable entries: Clinic 51, Hospital 12, Duplex 21, SampleHouse 9; greyed: Clinic 1 tilted, 7 not in the scene.
The writer has always written IfcFurniture as IfcFurnishingElement (`bonsai_ifc.js` class map); unchanged here.

### §6a P1 — SLAB, COVERING AND ROOF TYPES INTO THEIR TOOLS (spec 2026-12-22, before the build; MODELLER_MASTER sweep row 24)
**Measured on main `f904b89cd`:** the Palette lists slab, covering and roof types; a click on one says "drawing a slab type with a type is not built yet"
(`designer_palette.js` list handler). The Slab / Roof tools read a typed thickness only and never write `typeRef`. The model half exists: `designer_param.js`
`INHERIT` gives a `GEOM_SLAB` / `GEOM_ROOF` row its type's thickness and layers, "Edit type" and the IFC writer take them.
**Rule — the Wall tool's own type list serves all three tools, one mechanism:**
- The type list (`#dim-wall-type`) shows for Slab (not Room) and Roof with the types of the class being drawn: floor, flat roof → `IfcSlabType`; ceiling → `IfcCoveringType`;
  roof → `IfcRoofType`: this model's types, the palette's unused ones, "+ new type…". With a type chosen the thickness field hides.
- The row is written with `typeRef` and no thickness; a palette or new type is written in the same gesture, after its element (one Ctrl+Z). Pitch, overhang and heights stay
  typed: they are the instance's.
- A click on a slab / covering / roof entry in the Palette opens the Slab tool (Floor / Ceiling) or the Roof tool with that type.
**Witness W-SLAB-TYPE** (`modeller/tests/witness_slab_type.js`, node, `node_page.js`; the tool's fields stood in by plain objects, its own functions run; types from
the open Clinic / Duplex / HHS model's layer sets through `DesignerPalette.drawnEntries`): **S1** a floor by a palette slab type: 2 rows, 1 gid, `typeRef`, no
thickness on the row; solid thickness = Σ layers from the database · **S2** a second floor of it writes no second type · **S3** a ceiling takes a covering type, a floor is not
offered one · **S4** a roof by a new roof type: volume = area × t / cos(pitch) · **S5** Edit type moves both floors, one row; undo; reopen · **S6** refusals: a palette type
without layers and no typed thickness `no-thickness`, 0 rows; a room is offered no type · **S7** IFC: one IfcSlabType with its layer set, related to both floors. **RED:** main writes no `typeRef`.

### §6a RESULT 2026-12-22 — BUILT
- W-SLAB-TYPE (node, Duplex) `pass=8 fail=0 inconclusive=0 verdict=PASS`; RED on main: `FAIL S1 … ok=false reason=no-thickness rows=` `verdict=FAIL`.
- Floor by "Floor:127mm Slab on Grade": 20 m² x 0.127 = 2.540000 m³, a second floor writes no second type; Edit type moves both (4.5400 / 1.3620), undo and reopen restore them; ceiling by a covering type
  2.500 to 2.557 m; a roof by a typed type = area x t / cos(pitch); the IFC file holds one IfcSlabType with its layer set and both floors.
- Not run in a browser: the fields' show / hide and the click on a Palette entry (page wiring), and the browser witnesses W-PALETTE, W-CLASSED-OPS, W-TYPE-EDIT.

## §7 Order (proposed; owner orders)

L0a (Add perf) → L1 library v1 (Terminal + Hospital, + Duplex / SampleHouse if admitted) → L4 badges on the library → P1 → P2 → L2 import + P3 →
L3a link-out → P4 → L0b work plane (or earlier if Hospital drawing is wanted first) → P5 → P6 → P7. L3b only per provider decision.
Each step: spec section refined → RED on main → build → witness green → guide section → PR.

## §8 Sources read 2026-12-13

BIMobject Developer Terms https://business.bimobject.com/developer-agreement · BIMobject terms of service https://business.bimobject.com/terms-of-service-eula ·
NBS BIM Library https://source.thenbs.com/en/gb/bimlibrary · NBS BIM Object Standard https://www.thenbs.com/our-tools/nbs-bim-object-standard ·
NBS and open standards https://www.thenbs.com/knowledge/nbs-and-open-standards-for-bim · Pam Building BIM licence https://www.pambuilding.com/licence-agreement ·
OSArch open IFC repository thread https://community.osarch.org/discussion/685 · Bonsai project library / geometry on instance
https://community.osarch.org/discussion/comment/28818/ · Revit Transfer Project Standards
https://help.autodesk.com/cloudhelp/2024/ENU/Revit-Customize/files/GUID-2A49FE80-1B07-4C95-A0FE-42CE2001F3C2.htm · ISO 22014:2024
https://www.iso.org/standard/84473.html · bimstore API https://www.bimstore.co/resources/bimstore-api-launched (terms not read).

## §9 NO LOD-200 BOX: an insert shows its real mesh or is refused (coordinator's guide review 2026-12-14; owner decision 2026-09-27, BIMCompiler MODELLER_MASTER §STRATEGY-ASSEMBLE-HANDOFF + §VISION-REVIEW C1 / C2, row 14)
**Measured (code, 2026-12-14):** Insert still starts every catalog component as a LOD-200 BOX that "lazily refines": `bonsai_library.js` `lodFor(…, '200')`
(the default), `meshArrays` `if (!g) return boxArrays(c.bbox)` (a component with no mesh silently becomes a box), `foldInsert` draws `boxArrays` unless the
row says `lod:'300'`; every insert gesture writes `lod:'200'` (`modeller.html` Insert, assembly, the place-column path); the toolbar's `#b-lod` toggles
200 ⇄ 300. The catalog (`viewer/dagevu_catalog.json`) holds 837 products: **794 carry a real mesh** (`gh` in `dagevu_geometries.json`), **43 do not** (role
placeholders such as ROLE__HARDWARE / ROLE__FAN / ROLE__OUTLET).
**Rule (the owner's):** the 200 state is retired. An insert draws the component's real mesh at once; a component with no real mesh is REFUSED at the gesture
(`§INSERT-REFUSE reason=entry-no-real-mesh`, nothing written). A saved log whose rows say `lod:'200'` re-opens with the real mesh where one exists (the row
is not rewritten: `lod` is no longer read); where none exists the insert is refused at fold (`§LOD400-REFUSE`, counted in one `§INSERT-NO-MESH n=` line),
never a box. `meshArrays` throws instead of returning a box; `lodFor` and `#b-lod` are removed. The uncommitted GHOST preview stays a box (a cursor, not an
element; nothing is written or exported from it).
**Witness W-INSERT-NO-BOX** (`modeller/tests/witness_insert_no_box.js`; issue: *"an inserted catalog component lands as a box and only
refines on a toggle: the banned silent box fallback"*), an empty model:
- **N1** a catalog component with a mesh, inserted by the real Insert gesture → its scene mesh has the asset's vertex count (the `dagevu_geometries.json`
  entry's), not the box (RED on main: the 8-vertex box).
- **N2** a component with no mesh → refused `entry-no-real-mesh`, 0 rows (RED on main: a box is placed).
- **N3** an old-shaped row `GEOM_INSERT {hash, placement, lod:'200'}` (the shape every saved log holds) folds with the real mesh; one naming a no-mesh
  component → no mesh drawn and `§INSERT-NO-MESH n=1` (never a box).
- **N4** no `#b-lod` control.
Re-run: W-E2E-INSERT, W-BONSAI-INSERT, W-E2E-INSERT-OPENING.
**§9 RESULT 2026-12-14 (bim-ootb `fix/yl-insert-no-box`):** `bonsai_library.js` `meshArrays` refuses instead of boxing; `foldInsert` draws a catalog component's
real mesh whatever its row's `lod` says (the ARC raw-bbox path, a MEASURED box of an opened element with no catalog hash, is not touched); `lodFor` / `setLod`
answer '300' / nothing (read API of older callers); `bonsai_kernel.js` `_needCatalogMeshes` loads the mesh store before a fold that holds a catalog insert and
logs `§INSERT-NO-MESH n=`; `modeller.html` Insert waits for the mesh (prefetched as the panel opens) and refuses `entry-no-real-mesh`, rows carry no `lod`,
the refine pass and the `#b-lod` toggle are gone; the in-page insert demo (W-BONSAI-INSERT) expects the real mesh at once. Cache v417.
**W-INSERT-NO-BOX: main 1 / 4 → branch 5 / 0** — N1 Door D1 drawn FIRST with 452 vertices (main: 8, the box), N2 "Hardware" (no mesh, listed by the panel's
search) refused, 0 rows (main: placed as a box), N3 an old `lod:'200'` row → 452 vertices (main 8) and the no-mesh one counted `§INSERT-NO-MESH n=1`, nothing
drawn (main: a box), N4 no `#b-lod` (main: shown). **Re-run:** W-E2E-INSERT 6 / 1 on BOTH builds (I5 VISIBLE: the framebuffer checksum does not change,
pre-existing) · W-E2E-INSERT-OPENING 7 / 0 both · W-BONSAI-INSERT FAIL on BOTH (`timeout waiting for __insertDone`: the in-page demo never reports, a
pre-existing harness red; its expectation was updated to the real mesh). Logs: `~/.cache/author_feas/designer/yellow/logs/D*`.
