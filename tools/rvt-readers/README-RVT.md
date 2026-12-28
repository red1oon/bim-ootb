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
| **rvt-rs** (Griffin Long) | Rust | Apache-2.0 | `ba1790f9fa7a` (v0.31.0 + 73 commits) | READ: in the browser tab (compiled to WebAssembly, `viewer/lib/rvt-0.29.0/`) and in the local instrument |
| **RvtIO** (mahach666) | C# / .NET | MIT | `14db78c024f4` | WRITE: the only engine that writes a `.rvt`; also our second, independent reader |
| **NwcIO** (IOExtend / mahach666) | C# / .NET | MIT | `421d248c1b3a` | Navisworks `.nwc` / `.nwd` (`tools/nwd2db/`) |

(Our builds of rvt-rs carry eleven small patches: see "Patched reader" below.) Credit all of them wherever their work is shown: guide, film, page.

## Patched reader: the changes we carry on rvt-rs (2026-12-26)

**A note from the author (red1):** AI assisted. My domain is not BIM but ERP.

We pin rvt-rs and do not fork it: the pin is upstream `ba1790f9f` (v0.31.0 + 73 commits; `prompts/RVT_LANE.md` §RVT-PIN-CAEB7008E), and our builds carry three small patches on it, **each dropped when upstream covers it**. "Right" below = the element agrees with Revit's own IFC export of the same model, within the bar of its own thickness. The per-patch figures were measured at upstream `e7d741a94`, four commits before the pin: its plain build -> the same build with all three patches. **At the pin itself, with the three patches, 19 models (seven of a team, twelve Autodesk samples), 2026-12-26:** 49,924 of 56,088 elements right; plain upstream 49,675; the reader before this move 48,017. Against that earlier reader 1,935 are won and 28 lost: 24 walls, 2 stair supports, 1 floor, 1 room. 26 of the 28 are the same on plain upstream; most keep Revit's outer size and volume and differ by 2 to 14 cm on a face inside it. The 2 stair supports come with patch 0009 (its row below).

| patch | what it is for | measured at `e7d741a94` | whose work |
|---|---|---|---|
| `rvt-rs-0005-hermite-shapes.patch` | rvt-rs's own experimental saved-mesh recovery is ON, where upstream ships it off for its own reasons; a railing whose mesh needed it keeps its stop. An element whose saved shape needs the recovery is drawn as that shape, not as a box | a structure model: 28 beams won; a public sample: 18 proxies and 1 column won | the recovery is rvt-rs's; switching it on is our local choice, at our own risk. §RVT-HERMITE-ON-PIN |
| `rvt-rs-0006-beam-curved-saved-shape.patch` | a beam the reader draws as a plain rectangle along its line is drawn from the shape Revit saved for it, where that shape decodes whole and has a face that is not a plane; a beam with a section of its own is left alone | two public samples: 25 and 13 beams won; a structure model: 8 | ours, inside rvt-rs's beam code. §RVT-BEAM-SHAPE |
| `rvt-rs-0009-level-slot.patch` | a Level is read when the last slot before its name holds -3, as well as unset; one such Level left the whole file without storeys | a public sample: storeys 0 -> 14 of Revit's 14, grid axes 0 -> 219; 21 elements won and 2 lost (two stair supports: with the storeys read, upstream's own rule repeats their stair on each storey). -3 is seen on this one file only; what it means is not known | ours, inside rvt-rs's Level reader |
| `rvt-rs-0012-ruled-open-edge.patch` | a body with a curved (ruled) face whose edge names one face only is drawn from its saved shape; it was dropped whole | at `ba1790f9f`: a roof that was a 2,876 m3 box reads 191.336 of Revit's 191.340 m3; five walls of a public sample, four now equal to the volume Revit states (one was 91.17 for 22.83 m3), the fifth closer; nothing else moves on 19 models | ours, carrying on rvt-rs's own step for flat faces (#1683). §RVT-RULED-OPEN-EDGE |
| `rvt-rs-0013-plane-edge-limit.patch` | a body is no longer dropped because a saved edge point of a curved face lies a few thousandths of a millimetre off the flat face beside it (the limit was 0.00003 mm; it is now 0.0076 mm, a tenth of the reader's own chord bar) | at `ba1790f9f`, 19 models read: 12 sanitary fixtures of two public samples (Golden Nugget) leave their stand-in box and are right against Revit's export (surface 2.0117 of 2.0066 m2); 2 roofs of a private model right (19.338 of 19.338 m2); one railing of Snowdon Towers gets a body, not yet within its bar; no other body moves | ours. §RVT-PLANE-EDGE-LIMIT |
| `rvt-rs-0014-point-normals.patch` | a saved faceted mesh that carries one normal for each point (not one for each triangle) is drawn; it was refused and the element shown as a box. The reader's own safeguard is kept, fitted to points: the normals must lie on the side the triangles wind to | at `ba1790f9f`, 19 models read: two bodies of a public sample (Snowdon Towers Facades) leave their box and equal Revit's export (0.8132 of 0.8132 m2); 24 elements of a private signage model right, 61 -> 85 of 121; no other body moves | ours. §RVT-POINT-NORMALS |
| `rvt-rs-0015-ring-wide.patch` | a shape whose outline pieces end up to 0.3 mm apart is drawn; it was refused ("disconnected UV boundary") and the element shown as a box. The reader's two stricter joins come first and are untouched; a wall keeps its own solid | at `ba1790f9f`, 19 models read: 92 boxes drawn, 88 elements newly right, each with Revit's surface area within 1 % (all with open edges: counted unproven); none lost; ten models unchanged. Cost: two terrain surfaces of a public sample take 51,262 and 178,629 triangles | ours. The idea of a wider join behind a check was seen in Rodeo (rodeobuild/rodeo, AGPL-3.0): credit to them, no code of theirs is used. §RVT-RING-WIDE |
| `rvt-rs-0016-envelope-slack.patch` | a body is no longer dropped because the edge of a ruled face crosses the flat face beside it a thousandth of a millimetre past the ruled face's saved range (the limit was 1e-9 of the parameter; across the rail of a ruled surface it is now 0.0076 mm, the limit of patch 0013) | at `ba1790f9f`, 19 models read: 24 elements of one family shape in two private models leave their stand-in box and are right on their own bar, surface 1.003 of Revit's (open edges: counted unproven); a pilaster of a public sample (Snowdon Towers Facades) leaves a box 220 mm off for a body Revit's own lies on within 0.2 mm, not claimed right (its saved shape runs on into the wall behind it); no other body moves, 16 models identical | ours, in rvt-rs's surface code. `prompts/RVT_LANE_LOG.md` §RVT-ENVELOPE-SLACK, W-RVT-ENVELOPE-SLACK |
| `rvt-rs-0017-shared-edge-wide.patch` | a body is no longer dropped because a curved face and the flat face beside it name their shared edge up to 0.3 mm apart (the limit was 1e-7 ft); such a body is kept only where its mesh closes, else the element keeps what it had; a wall keeps its own solid | at `ba1790f9f`, 19 models read: 13 elements of a private signage model leave their stand-in box, every one closed, surface 1.0000 to 1.0001 and volume 0.9997 to 1.0000 of Revit's; lost 0; no drawing changes on any other model (8 elements pass at the wide limit, do not close, and keep their box: 6 of them on two public samples). Cost: about 116,000 triangles a body (the face grid) | ours, in rvt-rs's shared-edge code; the closed-mesh test is rvt-rs's own. `prompts/RVT_LANE_LOG.md` §RVT-SAMPLES-WIDE, W-RVT-SAMPLES-WIDE |
| `rvt-rs-0018-ruled-v-grid.patch` | fewer triangles for the same shape: a ruled face (a straight line across its rail) is cut across only as its twist asks, where the older grid branch cut it as finely across as along. The edge band of a sign letter, 1 mm across, had 18 rows | at `ba1790f9f`, 19 models read: 459 bodies on 16 models take fewer triangles, 42.5 -> 38.0 million on those models (a private signage model 4.10 -> 1.18 million, Revit's 0.71; Snowdon Towers Architectural 7.70 -> 6.73 million); no element right before is not right after, none lies farther from Revit's body, each surface its own before to 0.004 %; 11 elements that upstream's closed-mesh rule held back now close and are right | ours, in rvt-rs's grid code, after its own newer branch (#1683). `prompts/RVT_LANE_LOG.md` §RVT-RULED-V-GRID, W-RVT-RULED-V-GRID |
| `rvt-rs-0019-cylinder-v-rows.patch` | fewer triangles for the same shape: a cylinder face is no longer cut into a row every foot along its axis, where it is straight; its rows there are its outline's own points. A round cable tray run of 31.8 m held 13,532 triangles where Revit's own body has 108 | at `ba1790f9f`, 19 models read: 7,392 bodies on 18 models take fewer triangles, 41.6 -> 37.2 million on those models (Revit's 27.1); each is the same surface as before, corner for corner, within the rounding of the file's coordinates (0.0014 mm); no element appears, goes or is newly refused. The board's count is the same on 17 models and one lower on a public sample (Snowdon Towers Architectural): a railing whose surface did not change and which 400,000 points show 0.2 mm over its bar before the patch too; the board's 400 points had missed it | ours, in rvt-rs's cylinder code; its strip path already holds the same rule. `prompts/RVT_LANE_LOG.md` §RVT-CYL-V-ROWS, W-RVT-CYL-V-ROWS |

### Dropped, with thanks

Each of these is covered by rvt-rs's own later work (credit: DrunkOnJava/rvt-rs):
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
