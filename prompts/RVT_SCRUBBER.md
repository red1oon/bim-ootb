<!-- Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com> · SPDX-License-Identifier: MIT -->
# ⚠ DO NOT REMOVE — RVT SCRUBBER: spec and results

```
SCOPE: a tool that takes a Revit .rvt, writes a cleaned COPY (never the source) and proves what is left in it.
       Lane: prompts/RVT_LANE.md. Code: tools/rvt-scrub/.
READ THE LOG AFTER EVERY RUN. An exit code is not evidence.
PRIVACY: a team's .rvt is private. This file, the code, commits and logs in the repo carry COUNTS ONLY for such a file: no file name,
       firm, person, place, project number, path or coordinate. Values go to ~/.cache/rvt_bridge/runs/scrub/ and stay there.
       Named examples come from the public sample only (2024_Core_Interior.rvt, MIT, magnetar-io/revit-test-datasets).
LEGAL: the format is read through open clean-room readers (RvtIO, rvt-rs) and by observing files we may hold. No Autodesk code, no SDK.
ORDER: spec section first, then code, then witness, then the result table under the spec.
```

Owner, 2026-12-22: *"i mean to scrub a rvt file from bloat and markings"*.

| layer | what | where it sits |
|---|---|---|
| L1 | markings in the container's small streams | `BasicFileInfo`, `TransmissionData`, `RevitPreview4.0`, `PartAtom`, `ProjectInformation` |
| L2 | markings inside the model | Project Information element, links, site, view / sheet names, text values |
| L3 | bloat | superseded element copies, unused families, views, sheets |

## §SCRUB-1 THE LEAK CHECK — SPEC (2026-12-22, before any code)

**Issue it proves or disproves:** "this .rvt holds nothing that names its people, firm, project, place or machines". Today nobody can say so:
the text sits in compressed pages that a plain search does not see.

**Tool:** `tools/rvt-scrub/leak_check.py <file.rvt> [--words words.txt] [--values private.txt] [--rvt-info <rvt-rs rvt-info>] [--label x]`. Read-only.

**How it reads.** Container with olefile (the library the lane's earlier header script used). One stream at a time, a page at a time:
- pages of 65,249 stored bytes = 64,896 payload + 353 check bytes, on the streams rvt-rs lists (`rvt-rs src/compression.rs`, `is_checksum_paged_stream`);
- then each gzip member in file order (`RvtIO src/RvtIO/Parsing/PartitionFraming.cs`, header comment: one gzip member per segment); its CRC is checked;
- bytes outside the members are searched as they lie;
- `ProjectInformation` is a ZIP (`rvt-rs src/project_information.rs`); its entry NAME is a temp path that holds the Windows user folder, so it is searched too;
- the container's own leftovers: free sectors, and the slack after each stream's last byte.

**What it lists.** Per stream, counts: drive paths, UNC paths, server / cloud paths (`scheme://` other than http), home-folder paths, e-mail addresses,
web addresses. Per field: every `Key: value` of `BasicFileInfo` (`rvt-rs src/basic_file_info.rs`, `KNOWN_KEYS`), the link targets of
`TransmissionData` (`RvtIO src/RvtIO/Parsing/TransmissionDataReader.cs`), the fields of `ProjectInformation` / `PartAtom`, the preview picture, the site
(through rvt-rs `rvt-info --site`). Values found in user, path and project fields are searched again in every stream ("harvested words").
`--words` adds a list of words. UTF-8 and UTF-16LE, letters in either case.

**What the log may hold:** counts and stream names only. Values go only to the `--values` file.

| claim | log line | RED control |
|---|---|---|
| S1 every stream was opened, or is named as not read | `§SCRUB_STREAM` one per stream, `§SCRUB_BLIND` | a copy with one stream's bytes damaged → INCONCLUSIVE, stream named |
| S2 a word in a small stream is found | `§SCRUB_WORD` | planted name in `BasicFileInfo` → FAIL, stream named |
| S3 a word inside a compressed partition is found | `§SCRUB_WORD` | a name written into an element by RvtIO `set-parameter` → FAIL, `Partitions/<n>` named |
| S4 fields are listed | `§SCRUB_FIELD` | compared with RvtIO `info` on the same file |
| S5 it streams | `§SCRUB_COST` peak memory, seconds | on the largest file |

**Verdict rule (`§SCRUB_VERDICT`).** FAIL when any of: a word hit; a path, user, link or cloud field that is not empty; a path or e-mail in any stream;
a project field that is not empty; a preview picture. Paths of the installed product (`Program Files`, `ProgramData\Autodesk`) are counted, not judged.
INCONCLUSIVE when nothing failed and a stream was not fully read, or no stream was read. PASS otherwise. A FAIL also prints its blind count.
The line also carries `review=`: things listed and not judged, because a value alone does not say whether it identifies (save count, sharing flag,
document id, site coordinates, web addresses). **PASS is not "anonymous": pictures inside the model are counted, their pixels are not read.**

**Short words.** A UTF-8 hit of 4 or 5 letters appears by chance in gigabytes of binary; it counts only inside a run of 8 printable characters,
otherwise it is printed as `weak`. Words under 4 letters are searched in UTF-16LE only, and the log says so.

### Results (2026-12-22)

Witness `node tools/rvt-scrub/witness_rvt_scrub_leak.js`: `§W_RVT_SCRUB_LEAK_VERDICT PASS judged=11 failed=0`.

| claim | measured | verdict |
|---|---|---|
| S1 a stream not read is named | sample: 1,652 gzip members, 1,652 CRC right, 20 of 20 streams read. 64 bytes damaged → `Partitions/51` named. First run of this control was RED: a damaged member inflated to another length and passed as "no CRC trailer"; such a member now counts as not read | PASS |
| S2 a word in a small stream | planted in `BasicFileInfo` → FAIL, `BasicFileInfo:1`; untouched sample 0 hits | PASS |
| S3 a word inside a partition | written by RvtIO into window 20898's Mark → FAIL, `Partitions/46:1` | PASS |
| S4 fields | 6 of 6 equal RvtIO `info`; 2 of 2 references; 20 of 20 streams | PASS |
| S5 streaming | sample 33.7 MB: 25 MB peak, about 10 s; largest file: see the table below | PASS |
| verdict rule | clean file PASS, one unreadable stream INCONCLUSIVE, one path inside gzip FAIL | PASS |

**What the public sample itself still says** (a file published on purpose, saved by its authors): 1 user name in every row of the save history
(`Global/DocumentIncrementTable`, 132 texts; neither RvtIO `info` nor rvt-rs `rvt-info` prints it), 4 user names in home-folder paths
(102 texts, most of them material thumbnails in a Temp folder), 5 office-server folders, 13 other drive folders, a site latitude / longitude,
a preview picture, the last save path. `FAIL kinds=9`.

**Four private team files (counts only; all four FAIL):**

| | team 1 | team 2 | team 3 | team 4 |
|---|---|---|---|---|
| size, MB | 64 | 123 | 167 | 1,152 |
| kinds of marking judged (own fields and text, no word list) | 11 | 13 | 12 | 13 |
| texts in the save history (user, comment) / distinct | 1,106 / 6 | 396 / 4 | 1,962 / 17 | 3,344 / 16 |
| home-folder paths / distinct user names in them | 305 / 27 | 1,095 / 51 | 764 / 49 | 2,317 / 127 |
| drive paths, office-server paths | 98, 25 | 445, 124 | 2,643, 544 | 2,597, 1,620 |
| e-mail addresses | 94 | 68 | 0 | 405 |
| link paths, project fields | 6, 24 | 45, 12 | 33, 14 | 24, 14 |
| pictures not looked into | 465 | 414 | 443 | 1,412 |

**Found on the way:** on team 3 and team 4 `Contents` was first named as not read. It has the same 65,249-byte pages as the other streams once it is longer
than one page (171 kB and 199 kB; its gzip CRC is right only with the check bytes taken out). rvt-rs's list of paged streams does not hold it.
Fixed in the tool; the check had said "not read" and not "clean".

So L1 is not enough: most of the hits are inside `Partitions/<n>` (L2), and the save history is a stream the L1 list did not have.

## §SCRUB-2 WHY THE WRITE ENGINE REFUSES SHARED FILES (2026-12-22)

*(Order kept honestly: the measuring scripts of this step were run before this section was written.)*

**Issue it settles:** is the refusal a known technical limit of a shared file, or a boundary the author drew?

**The refusal in the source** (RvtIO @ `14db78c`): `src/RvtIO/Writing/RvtWriter.cs:676-679`, `EvaluateBaseEligibility`; it looks at the text of
`BasicFileInfo` only: `ParseWorksharingState` (`Central`, `Local`, `Enabled` → shared) and `IsCloudCentralPath` (`:1216`: a central path that starts
`Autodesk Docs://`, `BIM 360://` or `CLD://`).

**The reason stated:** none beyond the scope. The code says *"Workshared Revit models are outside the supported non-workshared local-file write
scope."* The docs repeat the scope (`docs/writing.md:1106`, `:1158-1159`). The change that brought it (#188) lists it among what it *"explicitly
refuses"*, and its review only asks that a file with unknown sharing state be refused too (*"This bypasses the stated local/non-workshared capability
gate"*). The one remark on a shared file's behaviour is in #188 and is about links: setting `isTransmitted="true"` *"marks the file as an unfinalized
transmitted package and detaches workshared models"*. #29 says to extend to worksharing *"only after their conversion behavior is established"*
(about `downgrade`). The tests (`tests/RvtIO.Tests/RvtWriterTests.cs:438-463`) check the refusal on synthetic files, not a failure.
`downgrade` has no such check (no `workshar` / `cloud` test in `src/RvtIO/Writing/Downgrade*.cs`) and says it *"keeps its worksharing data"* (`README.md`).

| claim | measured (`save-as --check`, writes nothing) | verdict |
|---|---|---|
| the label alone makes it refuse | public sample, supported; the same file with `Not enabled` → `Central` in `BasicFileInfo` and nothing else → refused, `workshared-model` | PASS |
| nothing else in a shared file fails its checks | 2 shared cloud files, refused `cloud-model`; a private copy with `BasicFileInfo` worded as a local file → all three operations supported (page parity, framing and record checksums of 135 and 547 partitions pass) | PASS (2 of 2 files) |
| the third shared file | the largest; not run in this experiment. From the leak check's log: 12 streams outside `Partitions/`, 877 partition streams, 1,671 saves, 2,461 distinct texts in the workset table | not measured |

**What differs in a shared file** (counts, 2 not shared / 2 shared):

| | public | team 1 | team 2 (shared) | team 3 (shared) |
|---|---|---|---|---|
| streams outside `Partitions/` | 12 | 12 | 12, same names | 12, same names |
| partition streams | 8 | 20 | 135 | 547 |
| save-history rows | 66 | 553 | 198 | 981 |
| distinct names / comments in the history | 1 | 6 | 4 | 17 |
| texts in `Global/PartitionTable` (worksets) | 1 | 1 | 887 | 1,313 |
| size of that table, bytes | 87 | 87 | 202,813 | 1,071,993 |
| known keys in `BasicFileInfo` | 19 | 19 | 17 (two worded differently) | 17 (same) |

**Reading:** the refusal is a boundary, not a found failure. That does NOT say Revit would open a shared file we rewrote: nobody has tried, RvtIO's
author has not claimed it, and we have no Revit here. Relabelling is an experiment on a private copy, not a feature of the tool.
Inference, not measured: the risk sits in the workset table and in element ownership (class `BorrowInfo` in the file's own schema), which a plain rewrite leaves
pointing at a central model.

## §SCRUB-3 THE L1 SCRUB, WHAT RvtIO's PUBLIC WRITER ALLOWS — SPEC (2026-12-22, before its code)

**Issue it proves or disproves:** "RvtIO, unchanged, can write a copy of a .rvt with its small streams blanked".

**What the public API offers** (read at the pin): `RvtWriter.Rewrite` takes edits of `Formats/Latest`, `Global/<name>` and partition records only
(`RvtWriter.cs:1185`, `IsSupportedPagedStreamTarget`; anything else → `invalid-stream-target`). `SetParameter` writes six Project Information fields
and their copy in the `ProjectInformation` ZIP. The function that replaces ANY stream exists, `ContainerRewriter.Rewrite`
(`src/RvtIO/Writing/ContainerRewriter.cs:68`), and is `internal`.

| stream | public way in RvtIO | in this step |
|---|---|---|
| `BasicFileInfo` | none | blocked: `invalid-stream-target`, asserted by a run |
| `TransmissionData` | none | blocked, the same |
| `RevitPreview4.0` | none | blocked, the same |
| `PartAtom` (families) | none | blocked, the same |
| `ProjectInformation` | six fields through `SetParameter`; the title and the ZIP entry name (user folder) stay (`ParameterWriter.cs:698` copies the name) | tried |
| `Global/DocumentIncrementTable` (user name and comment per save) | `RvtPagedStreamEdit` | BUILT |

**Tool:** `tools/rvt-scrub/scrub_history.py <in.rvt> <out.rvt> --rvtmove <program>`: inflates the table, replaces every stored text (user name → `user`,
one word for all), hands the new content to the lane's own `tools/rvt-vault/rvtmove` (it calls `RvtWriter.Rewrite`; its `streams` entry takes any `Global/<name>`). It stops when the texts are
not 2 per save (the table holds each save twice: `m_increments`, `m_localIncrements`) or 2 more where a save has a comment: it never edits a table it did not account for.

| claim | log line | control |
|---|---|---|
| H1 the names are gone | leak check: `history_user_or_comment` counts only the neutral word; the old names as `--words` give 0 hits in every stream | the source gives 132 |
| H2 RvtIO re-reads it | `info`, `save-as --check`; element count of a full read equal to the source's | — |
| H3 rvt-rs reads it | `rvt-elements` the same elements as the source | a file whose table is cut → a difference or a refusal |
| H4 nothing else changed | every other stream byte-equal | `streams_changed=1` |
| H5 the blocked streams are blocked | `rvtmove` asked for each → `invalid-stream-target` | — |

**Verdict:** PASS for the step only if the leak check says PASS on the copy. With four streams blocked it cannot: the expected verdict of the step is
"blocked", with H1..H5 judged one by one. **A real Revit open is not done here.**

### Results (2026-12-22)

Witness `node tools/rvt-scrub/witness_rvt_scrub_history.js`: `§W_RVT_SCRUB_HISTORY_VERDICT PASS judged=6 failed=0 l1_scrub=BLOCKED`, public sample.

| claim | measured | verdict |
|---|---|---|
| H1 names gone | 1 name: 132 hits before, 0 after, 20 of 20 streams read | PASS |
| H2 RvtIO | 3 of 3 operations supported on the copy; 26,562 of 26,562 elements | PASS |
| H3 rvt-rs | 1,056 of 1,056 elements, output identical; RED: one changed Mark is seen | PASS |
| H4 the rest | 20 streams, 1 changed | PASS |
| H5 blocked streams | `BasicFileInfo`, `TransmissionData`, `RevitPreview4.0`, `PartAtom`, `ProjectInformation` → refused, *"not a supported single-member paged stream"* | PASS (they are blocked) |
| the L1 scrub | leak check on the copy: FAIL, 7 kinds left. 33,718,272 → 33,669,120 bytes | **BLOCKED** |
| project fields | `set-parameter CLIENT_NAME` refused on both public files (`unverified-parameter-storage`: record not read exactly / more than one project record); both have the six fields empty | not proven |
| Revit opens the copy | not done | not measured |

**What blocks it, in one line:** RvtIO has the function that replaces any stream (`ContainerRewriter.Rewrite`) and does not offer it publicly.
**Ways past it, none taken** (each is a decision, not a detail):
- ask RvtIO's author for a public "replace these streams" call: fits decision 1 (no fork, report upstream); the owner reads the message first;
- rvt-rs has it in public already: `rvt::writer::write_with_patches`, program `rvt-write`, framing `Verbatim` (`rvt-rs src/writer.rs`). It has no refusal for
  shared files. It is a second writer beside RvtIO, and its own text says the container layout can differ from Revit's;
- RvtIO names an assembly `RvtIO.RootProbe` a friend (`src/RvtIO/RvtIO.csproj:30`), so a program of that name can call the internal function. It is not a public promise;
- a container writer of our own: directory, sector table, small-stream table, sector sizes 512 / 4,096, read-back. Two libraries already do it; not proposed.

## §SCRUB-4 PLAN FOR L2 AND L3 (nothing built)

| | needs | exists | missing | the one measurement that sizes it |
|---|---|---|---|---|
| **L2** markings inside the model | a map from each leak-check hit to its record: partition, element, class, field; then a same-shape replacement of that text | the hits per stream (this tool); RvtIO `RvtPartitionRecordEdit` replaces one record body in a public call; six Project Information fields through `set-parameter` (`docs/writing.md:46`), refused on both public files; rvt-rs reads the site | which class and field holds each path or name; a writer for site, link, view and sheet names; anything at all on shared files | group the hits by class and field on the public sample: if a few fields hold most of them, L2 is a short list of text replacements |
| **L3** old copies | drop superseded element copies and renumber nothing | RvtIO's reader keeps only the current copy (`README.md`, `--keep-all-copies` shows the rest); `downgrade` rewrites whole projects and reports omitted records | a "same release, current copies only" write. RvtIO's public record edits replace a record, they do not remove one | bytes of superseded records / bytes of all records, per file |
| **L3** unused families, views, sheets | what refers to what, or a removal breaks the file | `tools/rvt-vault/rvtrefs` (what names an instance); the delete path of `rvtmove` for instances | the same census for families, views and sheets; a delete for them | how many loaded families have no instance, and their bytes |

**Order proposed:** the L1 decision above, then the L2 grouping (read-only), then a Revit open of one scrubbed public copy BEFORE any L3 work: L3 changes the
most and proves nothing if Revit refuses the smaller change.

## §SCRUB-5 THE STRANGER TEST AND THE OWNER'S ORDER (2026-12-22, by the coordinator)

**Owner, verbatim, on offering this to the RvtIO author:** *"Yes to explain but let's test ours first. Then see if others can fetch it as intended. After some
maturity then offer but from our repo since it is ours."* So: (1) test ours, (2) a stranger can fetch and run it, (3) maturity, (4) offer it FROM OUR REPO.
Nothing goes to an upstream tracker before that; the drafted question to RvtIO's author (a public replace-these-streams call) stays a draft.

**Issue it proves or disproves:** "a person with nothing of ours on their machine can fetch `leak_check.py` from the public repo, install what the README names, and get
the same verdict line on the public sample."

| claim | measured | verdict |
|---|---|---|
| fetch | the raw file from the pushed branch over HTTPS: 40,067 bytes, HTTP 200 (after the merge the same path on `main`, as the README now says) | PASS |
| install | a new virtual environment, `pip install olefile` and nothing else | PASS |
| run, clean environment (empty home folder, a minimal PATH, Python's isolated mode) | `2024_Core_Interior.rvt`: `FAIL kinds=9 … history_user_or_comment:132 … streams_read=20/20`, 13 s, 25 MB; `Revit_IFC5_Einhoven.rvt`: `FAIL kinds=8 … streams_read=19/19`, 0.2 s | PASS: the same lines as §SCRUB-1 |
| leaves nothing behind | the empty home folder is still empty | PASS |
| no path of ours in the tool | a search of the folder for a home folder or cache path: none | PASS |

**Found as a stranger, fixed in the README the same day:** it did not say how to get the file, which Python, or where the public sample is.
**Found, NOT fixed (the first items of "maturity"):** (a) a plain run can never say `PASS`: the site needs rvt-rs's `rvt-info`, a program a stranger must build, and both
public samples hold 4,096 bytes outside any stream that count as not understood; what a truly clean file scores is NOT known, because no clean file exists yet
(the first one will be the cut-down copy made in Revit); (b) only two public files, both Revit 2024, were run: other releases, families (`.rfa`) and templates are
not measured; (c) the witnesses need Node and RvtIO built, so a stranger can run the check but not its witnesses.

