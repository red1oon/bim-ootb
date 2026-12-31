# Reading and writing Revit files: a study note

Written 2026-12-20 for the owner and for any developer who wants to understand this part of the stack, not only use it.
State, decisions and every measured result live in `prompts/RVT_LANE.md` (and `prompts/LargeRVT.md`, `prompts/NWD_PRIOR_ART.md`). This
note is the map and the points to keep in mind. Where the two disagree, the lane file wins.

## Why this matters

Most of the industry's building models sit in Revit files that only Revit can open. Here a browser tab opens one with nothing
installed, and a small local program writes a change back into a copy that Revit accepts. Authoring stays in Revit; we read, assemble,
add value, and hand back. The reading and writing is done by three open-source libraries written by other people. Our own code is the
thin part around them: when to call them, what to refuse, and how to prove the result.

## First: get the source

```
bash tools/rvt-readers/fetch.sh
```
It clones the three libraries, at the exact commits our code is pinned to, into `tools/rvt-readers/src/` (not committed: together
they are about 96 MB at the pins, with their history; we keep no fork). It checks each commit and licence and prints
`§RVT_READERS_FETCH … verdict=PASS`.

| Library | Language | Licence | Pinned at | What we use it for |
|---|---|---|---|---|
| **rvt-rs** (Griffin Long) | Rust | Apache-2.0 | `1778255ea91b` (v0.31.0 + 95 commits) | READ: in the browser tab (compiled to WebAssembly, `viewer/lib/rvt-0.29.0/`) and in the local instrument |
| **RvtIO** (mahach666) | C# / .NET | MIT | `6494e1514f85` (0.11.0) | WRITE: the only engine that writes a `.rvt`; also our second, independent reader |
| **NwcIO** (IOExtend / mahach666) | C# / .NET | MIT | `421d248c1b3a` | Navisworks `.nwc` / `.nwd` (`tools/nwd2db/`) |

(Our builds of rvt-rs carry twenty small patches: see "Patched reader" below.) Credit all of them wherever their work is shown: guide, film, page.

## Patched reader: the changes we carry on rvt-rs (2026-12-30)

**A note from the author (red1):** AI assisted. My domain is not BIM but ERP.

We pin rvt-rs and do not fork it: the pin is upstream `1778255e` (v0.31.0 + 95 commits; `prompts/RVT_LANE_LOG.md` §RVT-PIN-1778255E), and our builds carry twenty small patches on it, **each dropped when upstream covers it**. "Right" below = the element agrees with Revit's own IFC export of the same model, within the bar of its own thickness. **At this pin, 19 models (seven of a team, twelve Autodesk samples):** 50,239 of 56,088 elements right; the reader before this pin 50,099, none of them lost. **Eight more public samples, saved by Revit 2023, which no patch was shaped on:** 31,716 of 32,899; before 31,337, none lost.

| patch | what it is for | measured (at `ba1790f9f` or earlier where it says so) | whose work |
|---|---|---|---|
| `rvt-rs-0005-hermite-shapes.patch` | rvt-rs's own experimental saved-mesh recovery is ON, where upstream ships it off for its own reasons; a railing whose mesh needed it keeps its stop. An element whose saved shape needs the recovery is drawn as that shape, not as a box | a structure model: 28 beams won; a public sample: 18 proxies and 1 column won | the recovery is rvt-rs's; switching it on is our local choice, at our own risk. §RVT-HERMITE-ON-PIN |
| `rvt-rs-0006-beam-curved-saved-shape.patch` | a beam the reader draws as a plain rectangle along its line is drawn from the shape Revit saved for it, where that shape decodes whole and has a face that is not a plane; a beam with a section of its own takes upstream's path. Re-cut at this pin: upstream now names two reasons to keep the drawn beam, and this rule is asked before them | at `1778255e`: 38 beams of two public samples (25 and 13) right that are 1.03 to 12 times too large without it; no other element of 19 models moves | ours, inside rvt-rs's beam code. Upstream takes the idea in with two more checks (#2547): dropped here when that lands. §RVT-BEAM-SHAPE |
| `rvt-rs-0009-level-slot.patch` | a Level is read when the last slot before its name holds -3, as well as unset; one such Level left the whole file without storeys | a public sample: storeys 0 -> 14 of Revit's 14, grid axes 0 -> 219; 21 elements won and 2 lost (two stair supports: with the storeys read, upstream's own rule repeats their stair on each storey). -3 is seen on this one file only; what it means is not known | ours, inside rvt-rs's Level reader |
| `rvt-rs-0012-ruled-open-edge.patch` | a body with a curved (ruled) face whose edge names one face only is drawn from its saved shape; it was dropped whole | at `ba1790f9f`: a roof that was a 2,876 m3 box reads 191.336 of Revit's 191.340 m3; five walls of a public sample, four now equal to the volume Revit states (one was 91.17 for 22.83 m3), the fifth closer; nothing else moves on 19 models | ours, carrying on rvt-rs's own step for flat faces (#1683). §RVT-RULED-OPEN-EDGE |
| `rvt-rs-0014-point-normals.patch` | a saved faceted mesh of a later class that carries one normal for each point is drawn; it was refused and the element shown as a box. Upstream now reads such meshes itself for the oldest class (#2611); this patch lets the later classes take the same path, with at most one facet in a hundred turned over | at `1778255e`: 27 elements leave that stop; two bodies of a public sample (Snowdon Towers Facades) equal Revit's export (0.8132 of 0.8132 m2) | ours, on upstream's own reading. §RVT-POINT-NORMALS |
| `rvt-rs-0017-shared-edge-wide.patch` | a body is no longer dropped because a curved face and the flat face beside it name their shared edge 0.16 to 0.3 mm apart (up to 0.16 mm upstream takes it itself, #2622); such a body is kept only where its mesh closes, else the element keeps what it had; a wall keeps its own solid | at `1778255e`: 24 elements of a private signage model right that are boxes without it; lost 0; on the public samples no body moves | ours, in rvt-rs's shared-edge code; the closed-mesh test is rvt-rs's own. `prompts/RVT_LANE_LOG.md` §RVT-SAMPLES-WIDE |
| `rvt-rs-0019-cylinder-v-rows.patch` | fewer triangles for the same shape: a cylinder face is no longer cut into a row every foot along its axis, where it is straight; its rows there are its outline's own points. A round cable tray run of 31.8 m held 13,532 triangles where Revit's own body has 108 | at `ba1790f9f`, 19 models read: 7,392 bodies on 18 models take fewer triangles, 41.6 -> 37.2 million on those models (Revit's 27.1); each is the same surface as before, corner for corner, within the rounding of the file's coordinates (0.0014 mm); no element appears, goes or is newly refused. The board's count is the same on 17 models and one lower on a public sample (Snowdon Towers Architectural): a railing whose surface did not change and which 400,000 points show 0.2 mm over its bar before the patch too; the board's 400 points had missed it | ours, in rvt-rs's cylinder code; its strip path already holds the same rule. `prompts/RVT_LANE_LOG.md` §RVT-CYL-V-ROWS, W-RVT-CYL-V-ROWS |
| `rvt-rs-0021-face-regions-with-opening.patch` | a flat face with an opening in it, whose area Revit saved in several regions, is drawn; it was refused for having a second loop. The regions must still tile the face less its opening, by upstream's own four tests | at `1778255e`: 22 elements of two public samples leave their box and lie within Revit's body; lost 0 on 19 models; 21 more of one family stay refused, since a region reaches outside its face | ours, on the maintainer's own rule (RE-329). `prompts/RVT_LANE_LOG.md` §RVT-BOX-REGIONS-HOLES |
| `rvt-rs-0022-column-trimmed-beam-box.patch` | on files saved by Revit 2015 to 2023, a beam's box cut back at its column gives way to the shape Revit saved for the beam; that shape was never looked at | at `1778255e`, eight public samples saved by Revit 2023, which no patch was shaped on: 371 beams won, lost 0 (one structural sample 600 -> 928 right of 933); no such beam on the 19 newer models | ours, one entry in rvt-rs's own list. `prompts/RVT_LANE_LOG.md` §RVT-BEAM-COLUMN-CUT |
| `rvt-rs-0023-tab-graph-limit.patch` | the browser's reader may read as large a saved shape as the native one; it stopped at an eighth of it and dropped the shape | at `1778255e`: of 17 public models read by both, a site's terrain and 14 light fixtures were drawn natively and not in the tab; now no element is decided differently on five models, one of 160 MB; peak memory unchanged (2,497 MB of a tab's 4,096 at most) | ours, one number in rvt-rs. W-RVT-TAB-NATIVE. `prompts/RVT_LANE_LOG.md` §RVT-DECISION-LOG |
| `rvt-rs-0024-material-first-of-a-name.patch` | a face takes the colour of the model's own material where a loaded family has one of the same name; floors and roofs came out bright green and glass panes pure blue | at `1778255e`, colour against Revit's own export on 27 models: 98 elements won, lost 0 of 49,360; no shape changes. Every case is on two private models | ours, one lookup in rvt-rs's `saved_meshes.rs`; the sister lookup in its `body_styles.rs` already did so |
| `rvt-rs-0025-banded-hermite-face.patch` | a large curved (Hermite) face with a finely drawn outline is cut into its own cells and a band along the outline; each outline point used to be a cut across the whole face | at `1778255e`: one great roof 63.7 million triangles -> 989,967, so it is drawn at all: volume and surface within 0.08 % of Revit's, Revit's corner points within 1.1 mm of ours; no other element of 27 models takes the path | ours, on rvt-rs's own surface and knots; triangulated with the `earcut` crate it already uses |
| `rvt-rs-0026-pointed-ruled-face.patch` | a ruled face that runs to a point is drawn whatever curve lies opposite the point, on any category; it had to be an arc, a range of exactly 0 to 1, and a duct fitting | at `1778255e`: 15 elements of public samples right that were not (seven bicycles, two bathtubs, four urinals, a road, a turf roof), and a 40 m tower in two private models that a sliver of 9 by 98 mm held back | ours, carrying on rvt-rs's own reading of such faces (RE-443) |
| `rvt-rs-0027-one-knot.patch` | a curved face whose corners lie a millionth of a millimetre apart is drawn: two cut lines that close are one, and a point that near a line lies on it. Such a face dropped its whole body | at `1778255e`: 34 elements of four public samples and two private models right that were not (24 of them in one sample; an upper floor's enclosure 45 m long), lost 0 on 27 models | ours, inside rvt-rs's own cells of a trimmed face. `prompts/RVT_LANE_LOG.md` §RVT-ONE-KNOT |
| `rvt-rs-0028-balanced-spline-body.patch` | a body with a B-spline face is drawn where its face areas cancel out, as any closed surface's do, though its seams are cut at different points; or where the file itself saves it open. It had to close edge by edge | at `1778255e`: 24 elements of two private models right, 8 more within 2 mm, none drawn wrong, lost 0 on 27 models | ours, on rvt-rs's rule of #2565, which came from our report #2547. `prompts/RVT_LANE_LOG.md` §RVT-BALANCED-SPLINE |
| `rvt-rs-0029-imported-drawing.patch` | a CAD drawing imported into the model (a site's roads, bays, planting) is written: its solid patches, its lines in their own colours, its hatches by the pattern the file holds. Revit shows it and leaves it out of its IFC export | at `1778255e`, a private site: 13,444 of its 13,444 curves read; against Revit's own pictures 95.7 % of the site's ink covered (0 before), 96.4 % of ours on it; none on the 23 models without one | ours, on rvt-rs's walk of saved graphics and its site lines (#2424). `prompts/RVT_LANE_LOG.md` §RVT-IMPORT-DRAW |
| `rvt-rs-0030-default-grey.patch` | a generic body with no material is in Revit's default grey, and says so; viewers flagged it in a loud colour | Revit's own pictures: 0.49 to 0.57 of white on four such bodies | ours, a display choice. `prompts/RVT_LANE_LOG.md` §RVT-DEFAULT-GREY |
| `rvt-rs-0031-holder-colour.patch` | a part with no colour of its own takes the category material of what holds it: a glazed roof's mullions and panes, a stair's parts, a curtain wall's doors | 244 more parts of one private model with a colour, all of them Revit's own; none changed | ours; not reported upstream yet. `prompts/RVT_LANE_LOG.md` §RVT-HOLDER-COLOUR |
| `rvt-rs-0032-edge-other-way.patch` | where the search for an edge's middle point lands on the other branch of the intersection, it is made along the face's other parameter | one loudspeaker drawn, right by the board; it runs only where the reader refused | ours; not reported upstream yet. §RVT-EDGE-OTHER-WAY |
| `rvt-rs-0033-plain-wall.patch` | a wall of one layer made from its centreline, its arc or its trimmed box is drawn from the shape Revit saved | against Revit's own volume and surface on four public samples: 31 walls become equal, 1 stops being | ours; not reported upstream yet. §RVT-PLAIN-WALL |

### Dropped, with thanks

Each of these is covered by rvt-rs's own later work (credit: DrunkOnJava/rvt-rs):
- At `1778255e`: `0013-plane-edge-limit`, `0015-ring-wide`, `0016-envelope-slack` (a saved outline is joined, and an edge taken, at Revit's own vertex tolerance: #2622); each one's public witness passes without the patch. `0018-ruled-v-grid` (a ruled face is cut across only as its twist asks: #2609, written on our report #2547): no element of 19 models is lost without it.
- 0020, written and never shipped (coarser steps round a cylinder): it opened bodies that were closed.
- `rvt-rs-0004-door-hole-symbol-outline.patch` (a door's hole cut as wide as the box of its open leaf): a wall takes its cuts from the shape Revit saved, pull request #2506 (`f9c387d7`), and a door or window cuts the second wall too, #2479 (`fc0bbeff`).
- `rvt-rs-0007-spline-profile-upstream-2101.patch` (the text of rvt-rs's own draft #2101, a spline profile): merged in pull request #2565 (`5e4d8021`).
- `rvt-rs-0008-spline-profile-closed-only.patch` (such a mesh is drawn only when it closes): upstream holds the same rule in #2565.
- 0010, written and never shipped (a roof of sloped glazing as its panels and mullions): #2468 / #2475 (`2e729446`).
- 0011, written and never shipped (two device categories and a rule for nested devices): the categories in #2561 (`caeb7008`), the nested devices in #2569 (`5e1eb023`).
- Also written and never shipped, two storeys at one elevation: #2500 / #2514 (`cab16840`).

Dropped at earlier pin moves, merged upstream from our reports: 0001 `GFlipControl` (#2373 -> #2379, `ac16c88a`), 0002 the limit on the field values of one saved-graphics graph and 0003 unscaled flagged instances with `GText` skipped (#2410, `c696cd4d`). Upstream keeps the 1,000,000 limit for a 32-bit build, which is the browser tab's.

### Upstream trail

- The report: https://github.com/DrunkOnJava/rvt-rs/issues/2547
- Pull request #2561, whose summary credits that report.
- Pull requests #2565 (spline bodies), #2569 (nested devices), #2570 (grid lines in no grid are counted) and #2571 (a saved mesh of any class).
- The contributor `puzzbobb` found the cause of the missing electrical fixtures.
- Adithya S (India) and Syafiee MF (Malaysia), BIM engineers, for sharing valuable project work experience.

Every build that compiles rvt-rs goes through the patched tree, which one script makes from the pin:
```
bash tools/rvt-readers/patch_rvt_rs.sh        # fetch.sh rvt-rs, then src/rvt-rs-patched = the pin + the patches (idempotent)
```
| Build | How the patch reaches it |
|---|---|
| the local instrument `tools/rvt-vault` | `Cargo.toml` `[patch."https://github.com/DrunkOnJava/rvt-rs"]` points at `src/rvt-rs-patched`; run `patch_rvt_rs.sh` BEFORE `cargo build` (without it cargo stops: an unpatched build never passes silently). The release workflow runs it too. |
| the tab's wasm `viewer/lib/rvt-0.29.0/` | `bash tools/rvt-readers/build_wasm.sh` (patch, `cargo build --locked -p rvt-wasm --target wasm32-unknown-unknown`, `wasm-bindgen 0.2.118`); it records the new hash AND the patch set it was built from in `patches/rvt_bg.wasm.sha256` (W-RVT-BLOCKS F2a refuses a wasm not rebuilt from today's patches); the served `viewer/sw.js` cache version is derived from the files since #4243, so no hand bump. |
| the reader's own command line `rvt-ifc` (probes, witnesses) | `cd src/rvt-rs-patched && cargo build --release --locked --bin rvt-ifc` |

To move the pin or drop a patch: edit `fetch.sh` (pin), delete the patch file (all of them: also the `[patch]` block of `tools/rvt-vault/Cargo.toml`
then `cargo update -p rvt` rewrites the lock), rebuild the wasm, re-run W-RVT-FLIP-DOORS and W-RVT-BLOCKS (their F3 then needs the unpatched build to pass on its own).

### After every patch: one command
`python3 tools/rvt-readers/after_patch.py --rows DIR --set A_x,S_x,... --base A_v,S_v,...` (the top of the script lists the options; each is also an environment variable) reads KEPT files only: the parity board's
rows, the reader's IFC and diagnostics, the witness logs. It prints, in counts: what is still a block and the reason the reader writes on it, whose error each wrong body is, one row per use of the model, what is not
a shape gap, and with `--base` the difference between two reader outputs. `--selftest` runs the controls that must fail. `after_patch_lists.json` holds its data (labels and counts, never an id): the "not in the file" list, and the kept totals.

## The picture to hold in your head

A `.rvt` is not one document. It is a **container of streams** (the old Microsoft compound-file format, the same idea as a `.doc`),
most of them compressed. The ones that matter:

| Stream | Think of it as |
|---|---|
| `BasicFileInfo` | the label on the box: Revit release, worksharing, who saved it last |
| `Formats/Latest` | **the dictionary**: every class and field Revit used when it saved this file (about 3,500 to 4,800 classes, by release, as rvt-rs's own docs count them) |
| `Global/ElemTable` | **the index**: one row per element id, with when it was created and last changed |
| `Partitions/NN` | **the data**: the element records themselves, in pages, each page sealed with a check value |
| `Global/Latest`, `Global/History`, `Global/DocumentIncrementTable`, `Global/PartitionTable` | the document's own bookkeeping: registries, save history, what changed in which save |

If you know iDempiere, this will feel familiar: the file carries its own Application Dictionary (`Formats/Latest`), and the records
can only be read through it. That is the insight the whole lane stands on, and it is why a reader is possible at all.

## Where our code calls them

| What happens | File |
|---|---|
| A `.rvt` is picked: size is checked, small files go to the tab, big ones to the instrument at `127.0.0.1:47800` | `viewer/rvt_open.js` |
| The tab reads it (a worker loads the WebAssembly reader) | `viewer/rvt_worker.js`, `viewer/rvt_saved_params.js` (`convertInTab`) |
| The local instrument: hello, convert, identity, apply, progress | `tools/rvt-vault/src/main.rs`, `twin.rs`, `geom.rs` |
| The instrument calls RvtIO to write (always through the no-network wrapper) | `tools/rvt-vault/src/apply.rs` |
| Move, change type, delete, add a copy, find references: small C# programs on RvtIO's public API | `tools/rvt-vault/rvtmove/`, `rvtclone/`, `rvtrefs/` |
| The Modeller's "Save back to Revit…" | `modeller/rvt_params.js` (`saveBack`) |
| What may be written, per kind of edit and Revit release: a TABLE, not code | `modeller/rvt_write_capability.json`, `modeller/rvt_capability.js` |
| Navisworks files | `tools/nwd2db/nwd2db.js` |

## The points to keep in mind

1. **Opening a file is not understanding it.** A reader can open the container and still recover only part of the elements or their
   shapes. Every claim here is a count against Revit's own IFC export of the same file ("X of N walls"), never "it opens".
2. **The format moves with every Revit release.** A class's number changes between releases; Revit 2021 changed the layout a lot; a
   rule learned on 2024 files must be measured again on 2025. Every rule carries the release it was measured on.
3. **Two independent programs judge every written file.** RvtIO writes; our own page code and the other reader check. A file one
   program wrote and the same program approved proves nothing.
4. **Writing is narrow on purpose.** Parameters (Mark, Comments), wall offsets, a move, a change to a type the file already has, a
   delete, and a copy of a fixture the file already holds. A family the file does not hold is never invented.
5. **The original is never touched.** Every write goes into a copy; the original's checksum is the same afterwards.
6. **Cloud and workshared models are read-only.** The writer refuses them. The user saves a standalone local copy in Revit first.
7. **The hardest open question is Revit's own bookkeeping.** When Revit adds an element it also updates lists we do not fully know
   (per view, per level, per family, the registries). A file can pass both readers and still surprise Revit. The way in: inside every
   Revit-made file, the records changed in the same save as a new element are that bookkeeping. This is the lane's "hard part 1".
8. **Hosted elements are the next hard part.** A basin sits on a wall. The copy carries its original's host inside its bytes, and the
   wall may list what it hosts. Hosted copies are refused until that is solved.
9. **Size.** A browser tab stops at 4 GB of memory. Two limits, both in `viewer/rvt_open.js`: up to **100 MB** the tab reads the file
   with no question asked; up to **167,362,560 bytes (about 160 MB)** the tab is still offered, because that is the largest file
   measured to pass (its tab peaked at 2.2 GB; a 1.1 GB file failed at the 4 GB ceiling); above that, only the local instrument.
10. **What Revit says back is data.** When a real Revit opens one of our files, the result goes into the capability table as a row.
    No code is changed to record a verdict.
11. **IFC-only buildings must not change.** Anything learned from a `.rvt` reaches other buildings only as a rule tested on a
    building it was not tuned on.
12. **No network.** RvtIO runs only through the wrapper that gives it none; the instrument listens on this computer only.

## The lines we do not cross

- Formats are read only through independent, clean-room readers. Read rvt-rs's `CLEANROOM.md` and `NOTICE` first: they state the
  basis (reading the bytes of files you are licensed to hold, for interoperability).
- We never take Autodesk's programs apart, and never use its SDK outside a user's own Revit.
- The team's Revit files are private. They live in `RVT/` (not committed). Only counts ever appear in a commit, guide or film.

## How the format was opened, and why an attempt without this method fails

From rvt-rs's own `CLEANROOM.md`, `NOTICE` and `docs/format.md` (read 2026-12-20). Kept here because the same method applies to the
next closed format we meet (Navisworks is one), and because an earlier attempt of ours, before these projects existed, did not get
through.

**The fact everything rests on:** the file explains itself. `Formats/Latest` lists every class, every field and each field's type.
What kinds of things exist never had to be guessed; only how each field is laid out in bytes.

**The method, using public things only:**
1. **Start from the published parts.** The container is Microsoft's compound-file format and the streams are gzip; both are public.
2. **Know the one trap.** Revit leaves the closing check bytes off its gzip streams, so every ordinary tool refuses them. It looks
   like encryption and is not.
3. **Compare the same thing across many releases.** Sample files saved by eleven Revit releases: bytes that never change are
   structure, bytes that change are version detail.
4. **Count.** A class's number appears in the data about 340 times more often than noise would put it there (rvt-rs `docs/format.md`):
   that showed the dictionary indexes the records.
5. **Cross-check names against a public list:** the names Autodesk's publicly shipped `RevitAPI.dll` exports (its name list, never
   its code).
6. **Let Revit be the judge.** Revit's own IFC export of the same file says what is right, element by element. A decoder is accepted
   only when it matches that, on files anyone can fetch.
7. **Write down the source of every finding,** so an outsider can check the chain; a finding from a forbidden source is removed.

**Allowed:** the bytes of files you are entitled to hold · the DLL's exported names · earlier published research, cited · the IFC
standard · Autodesk's open-source IFC exporter, read and never copied. **Forbidden:** Autodesk's SDK source beyond its documented API ·
disassembling its programs · the Open Design Alliance's commercial code · leaked documents · anything under an NDA.

**Why trying harder is not enough (the lesson for our own sessions):**
- **Without a judge, a guess cannot be told from a wrong guess,** and a model will produce confident guesses. No oracle, no progress.
- **One file shows nothing.** The structure appears only when the same thing is compared across releases.
- **It is hundreds of small measured steps, kept.** rvt-rs's findings are numbered into the hundreds, and even its author was misled
  for a time (an early scan read only the first 64 KB of the dictionary and concluded a class was missing). A session that keeps
  nothing restarts from zero; a prompt file with dated, measured results does not.
- **The public map is recent.** The findings that make reading possible date from April 2026. Before that the public state was the
  file's label only (release, creator, preview), in published work since at least 2014 (Apache Tika's metadata extractor and others,
  `CLEANROOM.md`).
- **So the order for the next format is:** a corpus across versions → a judge (the vendor's own export) → the published parts first →
  one measured finding at a time, each with its source → refuse what is not proven. That is this lane's own rule set, and it is why
  the lane file records counts and verdicts, not opinions.

**What the same method says about our own layer (reviewed 2026-12-20; rows R15 to R21 in `prompts/RVT_LANE.md` §RVT-REVIEW).** The readers
are honest about what they leave out; our code around them must pass that on. Three things it does not do yet: the reader's own report of
a partial read is logged on the instrument path but acted on nowhere (no warning on the card, no gate), so a thinned model can open looking
normal; the instrument does not check the Revit release before a write, though the index layout differs before and after 2024; and no
check of this lane runs in CI. Until those are closed, trust a count only with its diagnostics beside it, and a write only on a release
the capability table marks proven.

## A study path (about a week of evenings)

Do each step with the source open; write the answer down before moving on.

| Step | Open | Answer for yourself |
|---|---|---|
| 1 | rvt-rs `README.md` "Start here", `CLEANROOM.md` | What does the project promise, and what does it say it cannot do? |
| 2 | rvt-rs `docs/format.md` | Name the five streams above from memory. Which one is the dictionary? |
| 3 | rvt-rs `src/lib.rs`, `src/reader.rs`, `src/streams.rs`, `src/compression.rs` | How does a file become a list of streams? |
| 4 | rvt-rs `src/formats.rs`, `src/elem_table.rs`, `src/partitions.rs`, `src/walker.rs` | How is one element found: from its id to its record? |
| 5 | rvt-rs `src/elements/`, `src/ifc/` | How does a record become a wall with a type and a storey? What is approximated? |
| 6 | our `viewer/rvt_open.js`, `viewer/rvt_worker.js` | Where is the size decision? What crosses from the worker to the page? |
| 7 | RvtIO `docs/getting-started.md`, `docs/writing.md`, `docs/public-api.md` | What exactly may be written, on which files? |
| 8 | RvtIO `src/RvtIO/RvtFileReader.cs`, `RvtDocument.cs`, `Writing/RvtWriter.cs` | What does "rewrite one record" change besides the record (page seals, the index)? |
| 9 | our `tools/rvt-vault/src/apply.rs`, `rvtmove/Program.cs`, `rvtclone/Program.cs` | Follow one "move" from the Modeller's button to the bytes written. |
| 10 | `modeller/rvt_write_capability.json` and `prompts/RVT_LANE.md` "HARD PARTS" | Which edits are proven, on which release? What is still unknown? |

Run something at each stage: rvt-rs's `rvt-info` and `rvt-elements` on the public sample file, RvtIO's `save-as <file> --check`
(through the wrapper). The lane file's "Tools and caches" section lists where the built programs are.

## When something goes wrong: what the source says (read 2026-12-20 at the pinned commits)

**Start from the message.** Both libraries refuse with a stated reason; neither guesses. Find the words below, then the file.

| What you see | What it means | Where to look |
|---|---|---|
| `Not a Revit file (magic bytes did not match CFB/OLE)` | not a compound file at all: a renamed download, an HTML error page, a cut-off copy | rvt-rs `src/error.rs`, `src/reader.rs` |
| `… is N bytes, over the limit of …` | a built-in ceiling, not a broken file: whole file 2 GB, one stream 256 MB, one inflated block 256 MB, one inflated stream 1 GB by default | rvt-rs `src/reader.rs` (`DEFAULT_MAX_FILE_BYTES`, `DEFAULT_MAX_STREAM_BYTES`), `src/compression.rs`; the command-line tools raise them for large models (`src/cli.rs` `LARGE_MODEL_*`) |
| `Decompression failed` / `output limit exceeded` | Revit's streams are gzip WITHOUT the closing check bytes; an ordinary gzip tool refuses them. A real failure here means a damaged stream | rvt-rs `src/compression.rs` (its first paragraph explains the cut-off gzip) |
| `Stream not found: …` | the container opened but a stream is absent: a family file where a project was expected, or a very old release | rvt-rs `src/streams.rs` (the 13 known stream names) |
| `the schema declares no <class> class` / `no typed decoder for class …` | the file's own dictionary does not hold that class (another release), or nobody has written the decoder yet: a gap, not corruption | rvt-rs `src/formats.rs`, `src/elements/` |
| `<decoder> decoder received the schema of <other>` | a rule learned on one release was applied to another | rvt-rs `src/walker.rs` |
| elements open but have no storey | Levels were not recovered, so storey binding fails closed on purpose | rvt-rs `src/level_bind.rs` |
| an export "worked" but is thinner than expected | best-effort mode returns partial results WITH diagnostics; read the diagnostics file beside the export before trusting a count | rvt-rs `src/parse_mode.rs` (strict versus best-effort), `src/budget.rs` (work budgets that stop a reader are reported, never silent) |
| RvtIO refuses: `cloud-model`, `workshared-model` | by design; the user saves a standalone local copy first | RvtIO `src/RvtIO/Writing/RvtWriter.cs` |
| RvtIO refuses: `unsupported-release` | writing covers local Revit 2020 to 2027 files only | RvtIO `docs/writing.md` |
| RvtIO refuses: `unsupported-parameter…`, `unverified-parameter-storage`, `missing-parameter-definition` | that parameter on that element is not one whose storage RvtIO has verified; most refusals in practice are these | RvtIO `Writing/ParameterWriter.cs`, `docs/writing.md` (the capability table) |
| RvtIO refuses: `missing-element`, `missing-record`, `ambiguous-class` | the element id has no single readable record in this file | RvtIO `Writing/PartitionStreamEditor.cs` |
| the instrument answers `no_rvtio`, `not_applied_here`, `no_template_id`, `workshared`, `cloud` | our own refusals, one per edit, each with its reason | `tools/rvt-vault/src/apply.rs`, `main.rs` |

**Facts from the source worth knowing before you debug.**
- **The index changed shape in Revit 2024.** `Global/ElemTable` rows are 28 bytes with 32-bit ids up to Revit 2023 and 40 bytes with
  64-bit ids from 2024 (rvt-rs `src/elem_table.rs`, with the layout as a table). A tool that reads one as the other gives nonsense ids,
  not an error.
- **The lowest element id is not fixed.** It depends on the template the file started from and what was deleted. Never assume id 0 or 1.
- **One data stream per file, numbered by release.** `Partitions/NN`: 58 for 2016, 60 to 69 for 2018 to 2026, 59 is skipped (rvt-rs
  `src/partitions.rs`). Inside: a short header, then several gzip blocks one after another.
- **A class's number is its position in that file's dictionary**, so it moves between releases. Compare classes by NAME across files.
- **Some streams carry a wrapper** that a writer must keep: an 8-byte prefix on `Global/*`, Revit's own wrapper on the preview and
  `Contents` (rvt-rs `src/writer.rs`, "framing"). A write that drops it makes a file Revit rejects though the bytes inside are right.
- **rvt-rs can copy a file and replace whole streams, but does not edit a field's meaning** (`src/writer.rs` "What does not work
  yet"). That is why RvtIO is the write engine. RvtIO writes at three levels: a lossless copy, a rewrite of a paged stream, a rewrite
  of chosen records inside the data stream (the enum `RvtWriteOperation` names the operations), and it fixes the save bookkeeping itself
  (`Writing/DocumentIncrementFixup.cs`, `PageCodec.cs`, `PagedStreamCodec.cs`).
- **Ask before you write.** `RvtWriter.InspectCapabilities(file)` (command line: `save-as <file> --check`) says what is supported on
  that file and gives a stable refusal code when it is not. Run it first on any file that misbehaves.
- **A file carries personal data.** The path it was saved from and the creator's name are in `BasicFileInfo` and `Contents`; rvt-rs has
  a redaction switch (`src/redact.rs`). Never paste raw reader output from a team file into a commit, an issue or a film.
- **The reader's own honesty table** is `docs/support-matrix.json` with `docs/supported-profile.md` and `docs/evidence.md`: what is read,
  on which release, measured on which model. Check a "missing" class there before calling it our bug.
- **Largest files in each source**, so you know where the weight is: rvt-rs `src/ifc/export_content.rs` (9,231 lines, the IFC writer),
  `src/research/native_saved_mesh.rs` (5,525, recovering stored shapes), `src/walker.rs` (2,557, the record reader); RvtIO
  `Ifc/IfcExporter.cs` (69,814), `Parsing/ElementBuilder.cs` (10,220), `Parsing/TfBlockDeserializer.cs` (9,632),
  `Parsing/GRepParserV2.cs` (7,708, geometry), `RvtFileReader.cs` (4,689).

**The order to work a problem.** (1) Which release and kind of file: `rvt-info`. (2) Does the writer accept the file at all:
`save-as --check`. (3) Is the class in the support table for that release. (4) Read the diagnostics beside the export. (5) Only then
our code: the size gate, the instrument's log (`§VAULT_…` lines), the capability table. Our part is small; most surprises are one of
the first four.

## Which editor tools help

- **Our JavaScript** (the call sites above) is in the JASAD dictionary like any other file:
  `code-facts q @functions-of viewer/rvt_open.js`, `@outline`, `@callers`, `impact`.
- **The Rust and C# sources are outside it.** Use the ordinary VS Code support: *rust-analyzer* for rvt-rs and `tools/rvt-vault`, the
  *C# Dev Kit* for RvtIO and the three small programs. Go to Definition and Find All References work across the fetched source.
- No special editor is needed for this part of the stack.

## Where the detail lives

`prompts/RVT_LANE.md`: owner decisions (top), the resume block, "Where the detail lives" (a table from topic to section), "Tools and
caches", "HARD PARTS" · `tools/rvt-vault/README.md` (the instrument, for users) · `RVT/README.md` (the private files) ·
the BIM User Guide (bim-compiler) for users.

## The concept map (rooms, storeys, grids end to end)

`concepts.json` ties one concept across the route: Revit's category, the reader's rule, the IFC class, the Viewer's tables, the derived layer, the witnesses. `python3 tools/rvt-readers/concept_map.py --show room` prints the chain (a table's writers come live from the Code Dictionary: pass `--dict <file>` or set `CODE_FACTS_DICT`); `--touched <files>` names the concepts a change belongs to; `--check` is its witness (W-CONCEPT-MAP). Spec: `prompts/RVT_LANE.md` §RVT-CONCEPT-MAP.
